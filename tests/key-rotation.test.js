import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {oauthKeyring} from '../backend/key-rotation.js';
import {seal,subkey} from '../backend/guards.js';
import {signedPlan,validPlanSignature} from '../src/core/plan-signature.js';

test('Rotação lê o formato anterior e só grava com a chave ativa',()=>{
 const a=randomBytes(32).toString('hex'),b=randomBytes(32).toString('hex');
 const old=oauthKeyring(a),next=oauthKeyring(b,a),current=oauthKeyring(b);
 const token=old.write('fixture'),rotated=next.write('fixture');
 assert.equal(next.read(token),'fixture');assert.equal(current.read(rotated),'fixture');
 assert.throws(()=>current.read(token));assert.throws(()=>old.read(rotated));
 assert.equal(next.read(seal('fixture',subkey(a,'oauth-token'))),'fixture');
});
test('Assinatura é canônica e vincula a prévia a servidor, ator e prazo',()=>{
 const plan=signedPlan({id:'plan',kind:'preview',actorId:'actor',guildId:'guild',configVersion:2,expiresAt:new Date(10000),payload:{b:2,a:{x:1}}});
 assert.ok(validPlanSignature({...plan,payload:{a:{x:1},b:2}}));
 for(const fields of [{sig:undefined},{actorId:'other'},{guildId:'other'},{expiresAt:new Date(20000)},{configVersion:3},{payload:{a:{x:2},b:2}}])
   assert.equal(validPlanSignature({...plan,...fields}),false);
});
