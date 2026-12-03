import test from 'node:test';
import assert from 'node:assert/strict';
import {createPool} from '../backend/operation-pool.js';
import {runBatch} from '../backend/batch.js';

test('Ocupação de uma guilda não bloqueia outra e o encerramento aguarda o trabalho ativo',async()=>{
  const pool=createPool(2);
  let finish;
  const hold=new Promise(resolve=>{finish=resolve;});
  const a=pool.run('a',()=>hold);
  assert.equal(await pool.run('a',()=>assert.fail('duplicada')),false);
  assert.equal(await pool.run('b',async()=>true),true);
  const b=pool.run('b',()=>hold);
  assert.equal(await pool.run('c',()=>assert.fail('limite')),false);
  const drained=pool.drain();
  finish(true);
  await Promise.all([a,b,drained]);
  assert.deepEqual(pool.busyGuilds(),[]);
  assert.equal(await pool.run('d',()=>assert.fail('encerrado')),false);
});

test('Cancelamento durante a espera por 429 impede repetir o efeito',async()=>{
  let cancelled=false,calls=0;
  const result=await runBatch([1],{authorize:async()=>{},checkpoint:async()=>{},
    effect:async()=>{calls++;throw Object.assign(new Error(),{status:429,retry_after:1});},
    sleep:async()=>{cancelled=true;},cancelled:async()=>cancelled});
  assert.equal(result.state,'cancelled');
  assert.equal(calls,1);
});
