import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlatformMonitor,isPlatformOwner,platformStatus,statusPage} from '../backend/platform-status.js';

test('Somente a conta configurada recebe a central global',()=>{
  const id='123456789012345678';
  assert.equal(isPlatformOwner(id,id),true);
  assert.equal(isPlatformOwner(id,undefined),false);
  assert.equal(isPlatformOwner('234567890123456789',id),false);
});
test('Status distingue atraso de falha e omite a fila e a versão no resumo público',async()=>{
  let time=0;
  const monitor=createPlatformMonitor(()=>time);
  monitor.mark('audit','ok');
  time=46000;
  assert.equal(monitor.snapshot().audit.state,'stale');
  const data=await platformStatus({isReady:()=>false},monitor,{ready:()=>false});
  assert.equal(data.queue,null);
  assert.equal(data.connectedGuilds,null);
  assert.match(statusPage(data),/Central do proprietário/);
  const page=statusPage({gateway:data.gateway,workers:data.workers,database:data.database});
  assert.doesNotMatch(page,/Versão|Servidores conectados|Latência/);
  assert.match(page,/Desconectado/);
});
