import {libraryPanel,bindLibrary} from './template-library.js';
import {showFeedback,clearFeedback} from './validation-feedback.js';
import {templateMigration} from './template-migration.js';
import {channelTypes,channelEmojis,channelName,categoryName,structureOf,moveItem,removeCategory} from './channel-layout.js';
import {templates,newWizard} from './catalog.js';
import {MAX_TEMPLATE_BYTES,portableTemplate,parseTemplateFile} from './template-file.js';
let migration;
const imports=new WeakMap();
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const action=(name,value,disabled=false)=>'<button class="button" type="button" data-structure-action="'+value+'"'+(disabled?' disabled':'')+'>'+name+'</button>';
const emojiSelect=(kind,i,current)=>'<label for="structure-'+kind+'-emoji-'+i+'">Emoji individual</label><select id="structure-'+kind+'-emoji-'+i+'" data-structure-kind="'+kind+'" data-structure-index="'+i+'" data-structure-field="emoji"><option value="auto"'+(current===undefined?' selected':'')+'>Automático</option>'+channelEmojis.map(e=>'<option value="'+esc(e)+'"'+(e===current?' selected':'')+'>'+esc(e||'Sem emoji')+'</option>').join('')+'</select>';
const input=(kind,i,key,label,value,attrs='')=>'<div class="field"><label for="structure-'+kind+'-'+key+'-'+i+'">'+label+'</label><input id="structure-'+kind+'-'+key+'-'+i+'" data-structure-kind="'+kind+'" data-structure-index="'+i+'" data-structure-field="'+key+'" value="'+esc(value)+'" '+attrs+'></div>';
const controls=(kind,i,count)=>'<div class="structure-actions">'+action('Subir',kind+':up:'+i,i===0)+action('Descer',kind+':down:'+i,i===count-1)+action(kind==='categories'?'Excluir ramo do rascunho':'Excluir do rascunho',kind+':remove:'+i)+'</div>';
export function structurePreview(draft){const layout=structureOf(draft),list=parentKey=>layout.channels.filter(c=>(c.parentKey||'')===parentKey).map(c=>'<li><strong>'+esc(channelName(c,draft.style))+'</strong> <span>'+esc(channelTypes[c.type])+' · '+(c.private?'exceção privada':'herdado')+'</span></li>').join('');return '<h3>Prévia da estrutura</h3><p>Apenas os novos itens seguem esta ordem. O Discord agrupa tipos; canais existentes mantêm sua posição. A aplicação considera somente objetos acessíveis ao Kage.</p>'+layout.categories.map(c=>'<section><h4>'+esc(categoryName(c,draft.style))+' · '+(c.private?'privada':'permissões da guilda')+'</h4><ul>'+list(c.key)+'</ul></section>').join('')+(layout.channels.some(c=>!c.parentKey)?'<section><h4>Sem categoria</h4><ul>'+list('')+'</ul></section>':'')+(!layout.channels.length?'<p>Nenhum canal no rascunho.</p>':'');}
function importPanel(session){
 const pending=imports.get(session);
 return '<section class="template-import"><h3>Importar estrutura</h3><p>Escolha um arquivo do Kage ou cole o JSON. Confira a árvore antes de substituir as categorias e os canais do rascunho.</p><div class="field"><label for="structure-file">Arquivo JSON · até 256 KiB</label><input id="structure-file" type="file" accept="application/json,.json"></div><div class="field"><label for="template-source">Conteúdo JSON editável</label><textarea id="template-source" rows="5" maxlength="262144" spellcheck="false">'+esc(pending?.text||'')+'</textarea></div><div class="structure-actions">'+action('Conferir JSON','import')+action('Baixar exemplo JSON','example')+'</div><div id="template-import-feedback" class="validation-feedback" role="alert" tabindex="-1"></div>'+(pending?.template?'<div id="import-review" tabindex="-1"><h4>'+esc(pending.template.name)+'</h4>'+structurePreview({...pending.template,templateId:pending.template.id})+'<p>Somente a estrutura deste rascunho será substituída. Cargos, mensagens e módulos serão preservados.</p>'+action('Usar esta estrutura no rascunho','apply-import')+'</div>':'')+'</section>';
}
export function structureEditor(draft,session){const categories=draft.categories||[];return libraryPanel+'<p>Template salvo: '+esc(draft.templateId)+' · v'+draft.templateVersion+'. Escolher outro template substitui apenas a árvore. Rascunhos antigos mantêm seus canais até uma escolha explícita.</p><div class="structure-actions">'+action('Criar do zero','fresh')+(templates.some(t=>t.id===draft.templateId&&t.version!==draft.templateVersion)?action('Comparar versão atual do template','refresh-template'):'')+action('Desfazer','undo',!session.undoStack.length)+action('Refazer','redo',!session.redoStack.length)+action('Exportar JSON','export')+'</div>'+(migration&&migration.before===JSON.stringify(draft)?'<section class="notice"><h3>Atualização aditiva</h3><p>Suas edições e estilo serão preservados. Confira inclusões; desfazer continua disponível.</p><ul>'+migration.diff.map(d=>'<li>'+esc(d.name)+' · '+(d.action==='add'?'incluir':'preservar')+'</li>').join('')+'</ul>'+action('Atualizar somente o rascunho','confirm-migration')+'</section>':'')+importPanel(session)+'<fieldset class="structure-style"><legend>Decoração dos nomes</legend><label><input type="checkbox" data-structure-style="emoji"'+(draft.style.emoji?' checked':'')+'> Usar emoji</label><label><input type="checkbox" data-structure-style="separator"'+(draft.style.separator?' checked':'')+'> Usar separador ・</label><p>Nome base em minúsculas e hífens. Emoji é decorativo; o texto permanece. Máximo final de 100 caracteres.</p></fieldset><div id="structure-validation" class="validation-feedback" role="status" tabindex="-1"></div><div class="structure-layout"><div><h3>Categorias</h3>'+categories.map((c,i)=>'<article class="structure-card">'+input('categories',i,'name','Nome da categoria '+(i+1),c.name,'maxlength="100" required')+'<div class="field">'+emojiSelect('categories',i,c.emoji)+'</div><label><input type="checkbox" data-structure-kind="categories" data-structure-index="'+i+'" data-structure-field="private"'+(c.private?' checked':'')+'> Privada para operador e Kage</label>'+controls('categories',i,categories.length)+'</article>').join('')+action('Adicionar categoria','add-category',categories.length>=10)+'<h3>Canais</h3>'+draft.channels.map((c,i)=>'<article class="structure-card">'+input('channels',i,'name','Nome base do canal '+(i+1),c.name,'maxlength="100" required')+'<div class="field"><label for="structure-channel-type-'+i+'">Tipo</label><select id="structure-channel-type-'+i+'" data-structure-kind="channels" data-structure-index="'+i+'" data-structure-field="type">'+Object.entries(channelTypes).map(([type,label])=>'<option value="'+type+'"'+(+type===c.type?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></div><div class="field"><label for="structure-channel-parent-'+i+'">Categoria</label><select id="structure-channel-parent-'+i+'" data-structure-kind="channels" data-structure-index="'+i+'" data-structure-field="parentKey"><option value="">'+(categories.length?'Sem categoria':'Categoria legada automática')+'</option>'+categories.map(category=>'<option value="'+category.key+'"'+(category.key===c.parentKey?' selected':'')+'>'+esc(category.name)+'</option>').join('')+'</select></div><div class="field">'+emojiSelect('channels',i,c.emoji)+'</div>'+input('channels',i,'topic','Tópico',c.topic||'','maxlength="1024"'+(c.type===2?' disabled':''))+'<label><input type="checkbox" data-structure-kind="channels" data-structure-index="'+i+'" data-structure-field="private"'+(c.private?' checked':'')+'> Exceção privada para operador e Kage</label>'+controls('channels',i,draft.channels.length)+'</article>').join('')+action('Adicionar canal','add-channel',draft.channels.length>=40)+'<p>Excluir um ramo remove somente itens deste rascunho. Nenhum canal real é apagado. Privado exige permissões extras; Administrator pode acessar.</p><p>Anúncios e fóruns exigem Community. Configure eventos em Agendamentos e boas-vindas em Segurança; cada automação tem sua própria prévia e permissão.</p></div><aside id="structure-preview" class="structure-preview" aria-label="Prévia dos canais">'+structurePreview(draft)+'</aside></div>';}
export function bindStructure({draft,session,host,change,redraw,undo,redo}){
 bindLibrary({draft,session,host,review(target,template){
   if(session()!==target)return;
   imports.set(target,{text:JSON.stringify(template,null,2),template,revision:target.revision});
   redraw();document.getElementById('import-review')?.focus();
 }});
 const preview=()=>{const current=draft();if(!current)return;const el=document.querySelector('#structure-preview');if(el)el.innerHTML=structurePreview(current);for(const key of ['undo','redo']){const b=document.querySelector('[data-structure-action=\"'+key+'\"]');if(b)b.disabled=!session()[key+'Stack'].length;}const error=document.querySelector('#structure-validation');if(error){try{parseTemplateFile(JSON.stringify(portableTemplate(current)));clearFeedback(error);}catch(e){showFeedback(error,e);}}};
 document.addEventListener('input',e=>{const t=e.target;if(t.id==='template-source'){
   imports.set(session(),{text:t.value});document.querySelector('[data-structure-action="import"]').disabled=false;document.getElementById('import-review')?.remove();clearFeedback(document.getElementById('template-import-feedback'));return;
 }if(!t.dataset.structureField||t.tagName!=='INPUT'||t.type==='checkbox')return;const kind=t.dataset.structureKind,index=+t.dataset.structureIndex,key=t.dataset.structureField;if(!['name','topic'].includes(key))return;change(d=>d[kind][index][key]=t.value);preview();});
 document.addEventListener('change',async e=>{const t=e.target;if(t.id==='structure-file'){
   const target=session(),file=t.files?.[0],source=document.getElementById('template-source');
   const check = document.querySelector('[data-structure-action="import"]');
   check.disabled=true;
   const pending={text:source.value,loading:true};imports.set(target,pending);document.getElementById('import-review')?.remove();
   clearFeedback(document.getElementById('template-import-feedback'));
   try{
     if(!file)return;
     if(file.size>MAX_TEMPLATE_BYTES)throw new Error('Template excede 256 KiB.');
     const text=await file.text();if(session()!==target||imports.get(target)!==pending)return;
     pending.text=text;source.value=text;
   }catch(error){if(session()===target&&imports.get(target)===pending)showFeedback(document.getElementById('template-import-feedback'),error,{file:t,focus:true});}
   finally{pending.loading=false;if(imports.get(target)===pending)check.disabled=false;}
   return;
 }if(t.dataset.structureStyle){change(d=>d.style[t.dataset.structureStyle]=t.checked);preview();return;}if(!t.dataset.structureField||t.tagName==='INPUT'&&t.type!=='checkbox')return;const kind=t.dataset.structureKind,index=+t.dataset.structureIndex,key=t.dataset.structureField;change(d=>{const item=d[kind][index];if(key==='emoji'&&t.value==='auto')delete item.emoji;else item[key]=t.type==='checkbox'?t.checked:key==='type'?+t.value:t.value;if(key==='type'&&item.type===2)item.topic='';});if(key==='type')redraw();else preview();});
 document.addEventListener('click',async e=>{const button=e.target.closest('[data-structure-action]');if(!button)return;const owner=host(),value=button.dataset.structureAction;button.disabled=true;try{
  if(value==='undo'){undo();return;}if(value==='redo'){redo();return;}
  if(value==='example'){owner.download('exemplo-kage.json',JSON.stringify(portableTemplate(newWizard()),null,2),'application/json');return;}
  if(value==='export'){const current=structuredClone(draft()),template=owner.api.mode==='demo'?parseTemplateFile(JSON.stringify(portableTemplate(current))):(await owner.api.request('guilds/'+owner.id+'/templates/export','POST',{draft:current})).template;owner.download('kage-template.json',JSON.stringify(template,null,2),'application/json');return;}
  if(value==='import'){
    const target=session(),revision=target.revision;
    if(imports.get(target)?.loading)throw new Error('Aguarde a leitura do arquivo e confira o JSON.');
    const source=document.getElementById('template-source'),text=source.value;
    if(!text.trim())throw new Error('Selecione um arquivo ou cole o JSON para conferir.');
    const pending={text};imports.set(target,pending);
    const template=owner.api.mode==='demo'?parseTemplateFile(text):(await owner.api.request('guilds/'+owner.id+'/templates/import','POST',{json:text})).template;
    if(session()!==target||imports.get(target)!==pending)return;
    if(target.revision!==revision)throw new Error('O rascunho mudou. Confira o JSON novamente.');
    Object.assign(pending,{template,revision});redraw();document.getElementById('import-review')?.focus();return;
  }
  if(value==='apply-import'){
    const target=session(),pending=imports.get(target);
    if(!pending?.template||pending.revision!==target.revision)throw new Error('O rascunho mudou. Confira o JSON novamente.');
    const t=pending.template;
    change(d=>Object.assign(d,{templateId:t.id,templateVersion:t.version,style:t.style,categories:t.categories,channels:t.channels}));
    imports.delete(target);owner.toast('Estrutura importada no rascunho.');redraw();return;
  }
  if(value==='refresh-template'){const t=templates.find(t=>t.id===draft().templateId);if(t)migration={...templateMigration(draft(),t),before:JSON.stringify(draft())};redraw();return;}
  if(value==='confirm-migration'){if(!migration||migration.before!==JSON.stringify(draft()))throw new Error('O rascunho mudou. Compare as versões novamente.');change(d=>Object.assign(d,migration.next));migration=null;}
  else if(value==='fresh')change(d=>Object.assign(d,{templateId:'custom',templateVersion:1,style:{emoji:false,separator:false},categories:[{key:'custom-root',name:'comunidade',private:false}],channels:[]}));
  else if(value==='add-category')change(d=>{d.categories||=[];d.categories.push({key:'category-'+crypto.randomUUID().slice(0,8),name:'categoria-'+(d.categories.length+1),private:false});});
  else if(value==='add-channel')change(d=>d.channels.push({key:'channel-'+crypto.randomUUID().slice(0,8),name:'novo-canal-'+(d.channels.length+1),type:0,topic:'',private:false,parentKey:d.categories?.[0]?.key||''}));
  else{const [kind,action,indexText]=value.split(':'),index=+indexText;if(!['categories','channels'].includes(kind))return;change(d=>{if(action==='remove'){if(kind==='categories')removeCategory(d,d.categories[index].key);else d.channels.splice(index,1);}else moveItem(d[kind],index,action==='up'?-1:1);});}
  redraw();
 }catch(err){if(value==='import'||value==='apply-import')showFeedback(document.getElementById('template-import-feedback'),err,{file:document.getElementById('template-source'),focus:true});else owner.toast(err.message);}finally{button.disabled=false;}});
}
