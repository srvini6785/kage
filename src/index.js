import {configurePlanSigning} from './core/plan-signature.js';
import 'dotenv/config';
import mongoose from 'mongoose';
import {createPlatformMonitor} from '../backend/platform-status.js';
import { connect, Ticket } from './db.js';
import {createAIAdapter} from '../backend/ai-provider.js';
import {createScheduleRunner} from '../backend/schedules.js';
import {startOperationWorker} from '../backend/operations.js';
import {createAuditFlusher} from '../backend/config-outbox.js';
import { createBot } from './bot.js';
import { createWeb } from './web.js';
import { subkey } from '../backend/guards.js';
import { auditEnvironment } from './core/environment.js';
const env = process.env;
const configuration = auditEnvironment(env);
if (!configuration.ok) {
  for (const check of configuration.checks.filter(check => check.level === 'fail')) console.error(check.message);
  process.exit(1);
}
try {
  configurePlanSigning(env.SESSION_ENCRYPTION_KEY||env.SESSION_SECRET);
  await connect(env.MONGO_URI);
  const bot = createBot({ token: env.DISCORD_TOKEN, messageContent: env.ENABLE_MESSAGE_CONTENT === 'true',guildMembers:env.ENABLE_GUILD_MEMBERS==='true',reactions:env.ENABLE_REACTIONS==='true',nativeEvents:env.ENABLE_NATIVE_AUTOMOD_EVENTS==='true',assessAI:createAIAdapter(env),messageEvents:env.ENABLE_MESSAGE_EVENTS==='true',logMaskKey:subkey(env.SESSION_SECRET,'log-mask') });
  await bot.login();
  const monitor = createPlatformMonitor();
  const worker = startOperationWorker(bot.client,{monitor});
  const scheduleTick = createScheduleRunner(bot.client);
  const flushAudit = createAuditFlusher();
  async function observe(name,run) {
    monitor.mark(name,'running');
    try {
      await run();
      monitor.mark(name,'ok');
    } catch {
      monitor.mark(name,'error');
      console.error('Kage',name,'DATABASE_UNAVAILABLE');
    }
  }
  let ticking = false;
  const scheduleTimer = setInterval(async()=>{
    if (ticking) return;
    ticking = true;
    try {
      await Promise.all([observe('schedules',scheduleTick),observe('audit',flushAudit)]);
    } finally { ticking = false; }
  },15000);
  const app = createWeb({client:bot.client, configRuntime:bot.configRuntime, env, monitor});
  const server = app.listen(Number(env.PORT || 3040), () => console.log('Painel Kage iniciado na porta ' + (env.PORT || 3040)));
  let cleaning = false;
  // Somente canais pertencentes a tickets fechados/expirados; conserva registro se falhar.
  const cleanup = setInterval(async () => {
    if (cleaning) return; cleaning = true;
    try {
      const expired = await Ticket.find({ state: 'closed', expiresAt: { $lt: new Date() } }).limit(20).lean();
      for (const ticket of expired) {
        const guild = bot.client.guilds.cache.get(ticket.guildId);
        if (!guild) continue;
        const channel = await guild.channels.fetch(ticket.channelId).catch(e => { if (e.code === 10003) return null; throw e; });
        if (channel) {
          if (!channel.topic?.includes(ticket.id)) continue;
          await channel.delete('Prazo de retenção do ticket Kage encerrado');
        }
        await Ticket.deleteOne({ id: ticket.id, state: 'closed' });
      }
    } catch { console.error('KAGE-RETENTION: limpeza pendente; registros preservados para revisão.'); }
    finally { cleaning = false; }
  }, 60000);
  let closing = false;
  async function shutdown(code) {
    if (closing) return;
    closing = true;
    clearInterval(cleanup);
    clearInterval(scheduleTimer);
    const drained = worker.stop();
    const timeout = setTimeout(()=>process.exit(1),10000);
    try {
      await Promise.all([drained,new Promise(resolve=>server.close(resolve))]);
      await bot.client.destroy();
      await mongoose.disconnect();
      clearTimeout(timeout);
      process.exitCode = code;
    } catch {
      console.error('KAGE-SHUTDOWN');
      process.exit(1);
    }
  }
  for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>void shutdown(0));
  for (const event of ['uncaughtException','unhandledRejection']) {
    process.once(event,()=>{
      console.error('KAGE-PROCESS',event);
      void shutdown(1);
    });
  }
} catch (error) {
  console.error('KAGE-STARTUP', error instanceof Error ? error.constructor.name : 'Error');
  process.exit(1);
}
