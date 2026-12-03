import test from 'node:test';
import assert from 'node:assert/strict';
import {Config,Audit,getConfig} from '../src/db.js';
import {updateSettings} from '../src/services.js';
import {createConfigRuntime} from '../src/core/config-runtime.js';
import {defaults,needsMessageContentChange} from '../src/core/settings.js';
import {assertModule} from '../src/core/policy.js';
import {savedModeMessage} from '../public/module-status.js';
import {syncSummary} from '../public/overview-ui.js';

test('Painel → gravação → leitura do bot → diagnóstico, conflito e desativação',async t=>{
  const id='100000000000000001';
  let row={guildId:id,settings:defaults(),version:1};
  const audit=[];
  t.mock.method(Audit,'create',async event=>audit.push(event));
  t.mock.method(Config,'findOne',({guildId})=>({lean:async()=>guildId===id?structuredClone(row):null}));
  t.mock.method(Config,'findOneAndUpdate',(filter,update)=>({lean:async()=>{
    if(filter.guildId!==id || filter.version!==row.version)return null;
    row={...row,...update.$set,version:row.version+update.$inc.version,auditOutbox:[update.$push.auditOutbox]};
    return structuredClone(row);
  }}));
  t.mock.method(Config,'updateOne',async()=>{row.auditOutbox=[];});
  const client={isReady:()=>true,guilds:{cache:new Map([[id,{}]])}};
  const runtime=createConfigRuntime(client,getConfig);
  const ctx={guild:{id,ownerId:'owner'},actor:{id:'owner'},config:await runtime.read(id)};
  const settings=structuredClone(ctx.config.settings);
  settings.modules.tickets='enforce';
  const config=await updateSettings(ctx,{version:1,settings});
  assert.equal(config.version,2);
  assert.equal(config.auditOutbox,undefined);
  const sync=await runtime.check(id,config.version);
  const state={config,sync,discordReady:true};
  assert.match(syncSummary(state).title,/2 sincronizada/);
  assertModule((await runtime.read(id)).settings,'tickets',{effect:true});
  sync.issues={tickets:[{message:'Selecione um cargo de atendimento.'}]};
  assert.match(savedModeMessage(state,'tickets','enforce',2),/Selecione um cargo/);
  assert.doesNotMatch(savedModeMessage({...state,sync:{...sync,appliedVersion:1}},'tickets','enforce',2),/confirmou/);
  await assert.rejects(updateSettings(ctx,{version:1,settings:defaults()}),{code:'KAGE-CONFLICT'});
  ctx.config=await runtime.read(id);
  await updateSettings(ctx,{version:2,settings:defaults()});
  const next=await runtime.read(id);
  assert.equal(next.version,3);
  assert.throws(()=>assertModule(next.settings,'tickets',{effect:true}),{code:'KAGE-MODULE-DISABLED'});
  assert.deepEqual(audit.filter(e=>e.result==='confirmed').map(e=>e.configVersion),[2,3]);
});

test('Sem intent, um modo já salvo não impede corrigir outro módulo',()=>{
  const current=defaults();
  current.modules.automod='observe';
  const next=structuredClone(current);
  next.modules.tickets='observe';
  assert.equal(needsMessageContentChange(current,next),false);
  next.modules.automod='enforce';
  assert.equal(needsMessageContentChange(current,next),true);
  next.modules.automod='disabled';
  assert.equal(needsMessageContentChange(current,next),false);
  next.modules.levels='observe';
  assert.equal(needsMessageContentChange(current,next),true);
});
