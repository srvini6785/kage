import test from 'node:test';
import assert from 'node:assert/strict';
import {syncSummary} from '../public/overview-ui.js';
import {searchDestinations} from '../public/navigation.js';
import {resourceSelect} from '../public/resource-picker.js';
import {parseJsonInput} from '../public/json-input.js';

test('Painel exige confirmação da versão e distingue desconexão, pausa e mudança', () => {
  const data = {discordReady:true, config:{version:4,settings:{paused:false}}};
  assert.match(syncSummary(data).title,/Aguardando/);
  data.sync = {status:'applied',appliedVersion:3};
  assert.match(syncSummary(data).title,/Aguardando/);
  data.sync.appliedVersion = 4;
  assert.match(syncSummary(data).title,/4 sincronizada/);
  data.config.settings.paused = true;
  assert.match(syncSummary(data).title,/pausadas/);
  data.discordReady = false;
  assert.match(syncSummary(data).title,/desconectado/);
});

test('Busca encontra seções permitidas e o seletor preserva referência indisponível', () => {
  assert.ok(searchDestinations(['structure'],'permissoes canais').some(([key])=>key==='builder'));
  assert.ok(!searchDestinations(['view'],'canais').some(([key])=>key==='builder'));
  const result = resourceSelect({options:[],label:'Categoria',kind:'category',selected:'100',name:'categoryId'});
  assert.match(result,/selected value="100"/);
  assert.match(result,/Indisponível/);
});

test('Importador reconhece BOM e explica erros sem reproduzir o conteúdo', () => {
  assert.deepEqual(parseJsonInput('\uFEFF{"version":1}'),{version:1});
  assert.throws(()=>parseJsonInput('{\n  "nome": "rascunho",\n}'), error=>
    error.code==='SCHEMA_INVALID' && /linha 3/.test(error.message) && !error.message.includes('rascunho'));
});
