import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {newWizard} from '../public/catalog.js';
import {parseTemplateFile,portableTemplate} from '../public/template-file.js';
import {importTemplate} from '../bot-shared/templates.js';
import {parse,wizardSchema} from '../bot-shared/schemas.js';
import {fieldCaption,showFeedback,clearFeedback} from '../public/validation-feedback.js';
import {getConfig} from '../src/db.js';
import {commitSettings} from '../backend/config-outbox.js';
import {settingsSchema} from '../src/core/settings.js';
import {describeModules,savedModeMessage} from '../public/module-status.js';

test('Arquivo com BOM é aceito no navegador e no servidor e pode ser salvo como rascunho',()=>{
  const draft=newWizard();
  const text='\uFEFF'+JSON.stringify(portableTemplate(draft));
  const template=importTemplate(text);
  assert.deepEqual(parseTemplateFile(text),template);
  assert.equal(parse(wizardSchema,{...draft,channels:template.channels}).channels.length,template.channels.length);
});

test('Nome incorreto aponta o segundo canal no arquivo e no editor, mas voz aceita espaços',()=>{
  const draft=newWizard();
  draft.channels[1].name='Sala Principal';
  const text=JSON.stringify(portableTemplate(draft));
  for(const validate of [parseTemplateFile,importTemplate]){
    assert.throws(()=>validate(text),error=>error.fieldErrors.some(issue=>issue.field==='channels.1.name'));
  }
  draft.channels[1].type=2;
  assert.equal(parse(wizardSchema,draft).channels[1].name,'Sala Principal');
});

test('Erros do rascunho ligam o resumo ao campo e preservam as instruções de acessibilidade',()=>{
  const {document}=parseHTML('<main><input data-structure-kind="channels" data-structure-index="1" data-structure-field="name" aria-describedby="hint"><small id="hint">Nome</small><div id="errors" class="validation-feedback"></div></main>');
  const input=document.querySelector('input');
  const box=document.getElementById('errors');
  const field='draft.channels.1.name';
  let focused=false;
  input.focus=()=>{focused=true;};
  showFeedback(box,{fieldErrors:[{field,message:'Escolha outro nome.'}]});
  assert.equal(fieldCaption(field),'Canal 2 · Nome');
  assert.equal(input.getAttribute('aria-invalid'),'true');
  assert.equal(input.getAttribute('aria-describedby'),'hint errors');
  box.querySelector('button').click();
  assert.equal(focused,true);
  clearFeedback(box);
  assert.equal(input.getAttribute('aria-invalid'),null);
  assert.equal(input.getAttribute('aria-describedby'),'hint');
});

test('Erros de importação destacam o arquivo e mostram o caminho JSON sem alterar o formulário manual',()=>{
  const {document}=parseHTML('<main><input type="file"><input data-structure-kind="channels" data-structure-index="1" data-structure-field="name"><div id="errors"></div></main>');
  const [file,input]=document.querySelectorAll('input');
  const box=document.getElementById('errors');
  showFeedback(box,{fieldErrors:[{field:'channels.1.name',message:'Nome inválido.'}]},{file});
  assert.match(box.textContent,/channels\.1\.name/);
  assert.equal(file.getAttribute('aria-invalid'),'true');
  assert.equal(input.getAttribute('aria-invalid'),null);
});

test('Configuração antiga pode ativar um módulo e a leitura seguinte do bot confirma a mesma versão',async()=>{
  let row={guildId:'guild',version:7,settings:{modules:{levels:'observe'},paused:true},auditOutbox:[]};
  const configs={
    findOne(filter){ assert.equal(filter.guildId,row.guildId); return {lean:async()=>structuredClone(row)}; },
    findOneAndUpdate(filter,update){
      assert.equal(filter.guildId,row.guildId);
      if(update.$set){
        assert.equal(filter.version,row.version);
        row={...row,version:row.version+1,settings:structuredClone(update.$set.settings),auditOutbox:[update.$push.auditOutbox]};
      }
      return {lean:async()=>structuredClone(row)};
    },
    async updateOne(){row.auditOutbox=[];}
  };
  const before=await getConfig(row.guildId,configs);
  assert.equal(before.settings.modules.tickets,'disabled');
  before.settings.modules.tickets='enforce';
  const settings=settingsSchema.parse(before.settings);
  const saved=await commitSettings({guild:{id:'guild'},actor:{id:'admin'}},before.version,settings,{configs,audits:{async create(){}}});
  const after=await getConfig(row.guildId,configs);
  assert.equal(after.settings.modules.levels,'observe');
  assert.match(describeModules(after),/Configuração v8 · ações pausadas/);
  assert.match(describeModules(after),/Tickets · Execução/);
  assert.match(savedModeMessage({config:after,discordReady:true},'tickets','enforce',saved.version),/pausadas/);
  after.settings.paused=false;
  assert.match(savedModeMessage({config:after,discordReady:false},'tickets','enforce',8),/conexão/);
  assert.match(savedModeMessage({config:after,discordReady:true},'tickets','enforce',8),/\/kage/);
  assert.match(savedModeMessage({config:after,discordReady:true},'tickets','disabled',8),/mudou/);
});

test('Importador do painel mantém o rascunho em erro e aceita a correção do arquivo',async t=>{
  const {bindStructure,structureEditor}=await import('../public/structure-editor.js');
  const {document,window}=parseHTML('<main></main>');
  const session={undoStack:[],redoStack:[],revision:0};
  const draft=newWizard();
  const main=document.querySelector('main');
  main.innerHTML=structureEditor(draft,session);
  const original=structuredClone(draft);
  const previous=globalThis.document;
  globalThis.document=document;
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  let requests=0;
  const host={id:'guild',toast(){},api:{mode:'live',async request(path,method,{json}){
    assert.equal(path,'guilds/guild/templates/import');
    assert.equal(method,'POST');
    requests++;
    return {template:importTemplate(json)};
  }}};
  bindStructure({draft:()=>draft,session:()=>session,host:()=>host,change:change=>change(draft),redraw:()=>{main.innerHTML=structureEditor(draft,session);}});
  const file=document.getElementById('structure-file');
  const button=document.querySelector('[data-structure-action="import"]');
  const template=portableTemplate(draft);
  async function submit(){
    const text=JSON.stringify(template);
    Object.defineProperty(file,'files',{configurable:true,value:[{size:text.length,text:async()=>text}]});
    file.dispatchEvent(new window.Event('change',{bubbles:true}));
    await new Promise(setImmediate);
    button.click();
    await new Promise(setImmediate);
  }
  template.channels[0].name='Nome Inválido';
  await submit();
  assert.deepEqual(draft,original);
  assert.match(document.getElementById('template-import-feedback').textContent,/channels\.0\.name/);
  template.channels[0].name='entrada';
  await submit();
  assert.equal(requests,2);
  assert.deepEqual(draft,original);
  document.querySelector('[data-structure-action="apply-import"]').click();
  await new Promise(setImmediate);
  assert.equal(draft.channels[0].name,'entrada');
  assert.equal(document.getElementById('template-import-feedback').textContent,'');
});
