import test from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindow, redactSecrets } from '../src/core/policy.js';
import { spamWindowKey, countsAuditEntry } from '../src/core/event-windows.js';

test('Anti-nuke conserva janelas por servidor sem modificar a duração padrão', () => {
  const w = new SlidingWindow({windowMs: 300000});
  w.hit('guild-a:user', '1', 0, 10000);
  w.hit('guild-b:user', '1', 0, 300000);
  assert.equal(w.hit('guild-a:user', '2', 12000, 10000).count, 1);
  assert.equal(w.hit('guild-b:user', '2', 12000, 300000).count, 2);
});

test('AutoMod soma mensagens do mesmo membro e separa servidores e autores', () => {
  const w = new SlidingWindow({limit: 1});
  w.hit(spamWindowKey('a', 'u'), 'msg1', 0);
  assert.equal(w.hit(spamWindowKey('a', 'u'), 'msg2', 1).exceeded, true);
  assert.equal(w.hit(spamWindowKey('b', 'u'), 'msg3', 2).count, 1);
  assert.equal(w.hit(spamWindowKey('a', 'v'), 'msg4', 3).count, 1);
});

test('Anti-nuke considera permissões alteradas e descarta renomeação e eventos próprios', () => {
  const entry = {action: 31, executorId: 'operator', targetId: 'role'};
  const count = (changes, executorId = entry.executorId) => countsAuditEntry({...entry, changes, executorId}, 'bot', 31);
  assert.equal(count([{key:'name', old:'a', new:'b'}]), false);
  assert.equal(count([{key:'permissions', old:'32', new:'64'}]), true);
  assert.equal(count([{key:'permissions', old:'32', new:'32'}]), false);
  assert.equal(count([{key:'permissions', old:'32', new:'64'}], 'bot'), false);
});
test('Redação conserva texto extenso e cobre credencial no fim da mensagem', () => {
  const prefix = 'x'.repeat(4000) + ' ';
  const value = prefix + 't'.repeat(21) + '.' + 'z'.repeat(6) + '.' + 's'.repeat(26);
  for (let i = 0; i < 100; i++) assert.equal(redactSecrets(value), prefix + '[credencial ocultada]');
});
