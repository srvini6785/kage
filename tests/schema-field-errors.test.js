import test from 'node:test';
import assert from 'node:assert/strict';
import {z} from 'zod';
import {parse} from '../bot-shared/schemas.js';

test('SCHEMA_INVALID identifica campo e motivo, preserva fieldErrors e não vaza valores',()=>{
  const schema=z.object({name:z.string().min(1),nested:z.object({count:z.number().int()}).strict()}).strict();
  const secret='TOP-SECRET-VALUE';
  let caught;
  try { parse(schema,{name:'',nested:{count:1.5,extra:secret},unknown:secret}); assert.fail('deveria lançar'); }
  catch(e) { caught=e; }
  assert.equal(caught.code,'SCHEMA_INVALID');
  assert.equal(caught.status,400);
  assert.match(caught.message,/Revise os campos indicados\./); // prefixo estável preservado
  assert.ok(Array.isArray(caught.fieldErrors)&&caught.fieldErrors.length>0);
  assert.ok(caught.fieldErrors.some(f=>f.field==='name')); // campo exato
  assert.ok(caught.fieldErrors.some(f=>f.field==='nested.count')); // campo aninhado
  assert.ok(caught.message.includes('name')); // motivo legível no texto
  assert.ok(caught.fieldErrors.every(f=>!String(f.message).includes(secret))); // sem vazar valor
  assert.ok(!caught.message.includes(secret)); // sem vazar valor no texto
});
