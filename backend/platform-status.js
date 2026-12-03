import {escapeHtml} from '../src/core/policy.js';
import { readFileSync } from 'node:fs';
import { Operation, databaseReady } from '../src/db.js';

const {version} = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const workers = ['operations', 'schedules', 'audit'];

export function isPlatformOwner(userId, configuredId) {
  return typeof configuredId === 'string' && /^\d{17,20}$/.test(configuredId) && userId === configuredId;
}

export function createPlatformMonitor(now = Date.now) {
  const ticks = new Map();
  return {
    mark(name, state) {
      if (workers.includes(name)) ticks.set(name, {state, at: now()});
    },
    snapshot() {
      return Object.fromEntries(workers.map(name => {
        const tick = ticks.get(name);
        return [name, tick ? {
          state: now() - tick.at > 45000 ? 'stale' : tick.state,
          lastTickAt: new Date(tick.at).toISOString()
        } : {state: 'unknown', lastTickAt: null}];
      }));
    }
  };
}

export async function platformStatus(client, monitor, {ready = databaseReady, operations = Operation, now = Date.now} = {}) {
  const online = client.isReady();
  const ping = client.ws?.ping;
  const dbConnected = ready();
  let queue = null;
  if (dbConnected) {
    const states = ['queued', 'running', 'unknown', 'failed', 'partial'];
    try {
      const totals = await Promise.all(states.map(status =>
        operations.countDocuments({kind: 'dashboard-v2', status}).maxTimeMS(1500)
      ));
      queue = Object.fromEntries(states.map((state, i) => [state, totals[i]]));
    } catch { /* A leitura da fila é independente dos demais sinais. */ }
  }
  return {
    observedAt: new Date(now()).toISOString(), version,
    gateway: {online, pingMs: online && Number.isFinite(ping) && ping >= 0 ? Math.round(ping) : null},
    connectedGuilds: online ? client.guilds.cache.size : null,
    database: dbConnected ? 'connected' : 'unavailable',
    workers: monitor.snapshot(), queue
  };
}

const states = {ok:'Em dia',running:'Em execução',error:'Erro no último ciclo',stale:'Sem atualização recente',unknown:'Aguardando primeiro ciclo'};
export function statusPage(snapshot) {
  const owner = Boolean(snapshot.version);
  const rows = [
    ['API','Disponível'],
    ['Discord Gateway',snapshot.gateway.online?'Conectado':'Desconectado'],
    ['MongoDB',snapshot.database==='connected'?'Conectado':'Indisponível'],
    ...Object.entries({operations:'Operações',schedules:'Agendamentos',audit:'Auditoria'}).map(([key,label])=>
      [label,states[snapshot.workers[key]?.state] || 'Sem dados'])
  ];
  if (owner) {
    rows.push(['Versão',snapshot.version],['Servidores conectados',snapshot.connectedGuilds ?? 'Sem dados'],
      ['Latência do Gateway',snapshot.gateway.pingMs == null ? 'Sem amostra' : snapshot.gateway.pingMs+' ms']);
    if (snapshot.queue) {
      for (const [key,label] of Object.entries({queued:'Na fila',running:'Em andamento',unknown:'Resultado incerto',failed:'Falhas',partial:'Parciais'}))
        rows.push([label,snapshot.queue[key]]);
    } else rows.push(['Fila','Consulta indisponível']);
  }
  const title = owner ? 'Central do proprietário' : 'Estado dos serviços';
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+title+' · Kage</title><link rel="stylesheet" href="/status.css"></head><body><main><a href="/">← Kage</a><h1>'+title+'</h1>'+
    '<p>Consulta em '+escapeHtml(new Date(snapshot.observedAt || Date.now()).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}))+' · Brasília</p>'+
    '<dl>'+rows.map(([label,value])=>'<div><dt>'+escapeHtml(label)+'</dt><dd>'+escapeHtml(value)+'</dd></div>').join('')+'</dl>'+
    '<a class="refresh" href="'+(owner?'/owner':'/status')+'">Atualizar estado</a></main></body></html>';
}
