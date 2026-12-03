import test from 'node:test';
import assert from 'node:assert/strict';
import {readComponentFields} from '../public/component-fields.js';

test('Salvar impede JSON inválido, abre o detalhe e mantém o rascunho anterior', () => {
  const field = {dataset:{messageJson:'fields'},value:'{',setCustomValidity(msg){this.error=msg;},
    setAttribute(){},removeAttribute(){},closest(){return {setAttribute(){}};},
    focus(){this.focused=true;},reportValidity(){}};
  const root = {querySelectorAll:()=>[field]};
  const message = {fields:[]};
  assert.equal(readComponentFields(root,message),false);
  assert.equal(field.focused,true);
  assert.deepEqual(message.fields,[]);
  field.value = '[{"name":"Título","value":"Texto"}]';
  assert.equal(readComponentFields(root,message),true);
  assert.deepEqual(message.fields,[{name:'Título',value:'Texto'}]);
});
