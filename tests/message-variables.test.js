import test from 'node:test';
import assert from 'node:assert/strict';
import {searchVariables,expandVariables,variableIssues} from '../public/message-variables.js';
import {messagePayload} from '../backend/operations.js';
import {variablePicker} from '../public/variable-picker.js';
const record={usuario:'Marcos',servidor:'Comunidade',contagem:18};
test('Editor e publicação exibem os mesmos valores e recusam variáveis desconhecidas',()=>{
 const input={mode:'v1',title:'Olá {usuario}',description:'{contagem} em {servidor}',color:'#F26A21'};
 const [sent]=messagePayload(input,record).embeds;
 for(const k of ['title','description'])assert.equal(sent[k],expandVariables(input[k],record));
 const invalid={...input,fields:[{name:'teste',value:'{inexistente}'}]};
 assert.equal(variableIssues(invalid)[0].field,'fields.0.value');
 assert.throws(()=>messagePayload(invalid,record));
 assert.equal(variableIssues({mode:'v2',text:'{invalida}'}).length,1);
 assert.deepEqual(searchVariables('usuário').map(v=>v.key),['usuario']);
 assert.match(variablePicker({...record,servidor:'A&B'}),/A&amp;B/);
});
test('Expansão é de passagem única e menções ficam inertes',()=>{
 assert.equal(expandVariables('{usuario} @everyone',{...record,usuario:'{servidor} @here'}),'{servidor} @\u200bhere @\u200beveryone');
});
