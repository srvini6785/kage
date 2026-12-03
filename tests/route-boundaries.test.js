import test from 'node:test';
import assert from 'node:assert/strict';
import {routeScope} from '../backend/access.js';
import {taskScope} from '../backend/operations.js';

test('O painel restringe rotas desconhecidas e escopos semelhantes', () => {
  for (const path of ['/access','/novo','/settings-extra','/%73tate','/state/%2e'])
    assert.equal(routeScope(path),'owner');
  assert.equal(routeScope('//SECURITY/'),'security');
  assert.equal(routeScope('/state'),'view');
  assert.equal(routeScope('/operations/ref'),'view');
});

test('Cada efeito sensível consulta seu domínio e tipos desconhecidos são recusados', () => {
  for (const [kind,scope] of [['member-automation','security'],['access-config','owner'],['settings-restore','settings'],['logging-policy','audit'],['guild-invites','security']])
    assert.equal(routeScope(taskScope({kind})),scope);
  assert.throws(()=>taskScope({kind:'unknown'}),{code:'PERMISSION_MISSING'});
});
