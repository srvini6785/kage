import {searchVariables,variableCatalog,expandVariables,variableIssues} from './message-variables.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eligible=['title','description','author','footer','text'];
export function variablePicker(context){
  return '<details id="message-variables"><summary>Inserir variável na mensagem</summary><label for="variable-search">Pesquisar variáveis</label><input id="variable-search" type="search" placeholder="Nome, servidor ou membros"><p>Posicione o cursor no campo desejado. Sem seleção, a variável entra no texto principal.</p><ul>'+variableCatalog.map(v=>'<li data-variable-row="'+v.key+'"><button class="button" type="button" data-variable="'+v.key+'">{'+v.key+'}</button> '+v.description+' Exemplo: '+escape(expandVariables('{'+v.key+'}',context))+'</li>').join('')+'</ul><p id="variable-count" aria-live="polite"></p></details><p id="variable-error" class="validation-feedback" role="alert"></p>';
}
export function validateMessageVariables(root,message,focus=false){
  const issues=variableIssues(message),box=root.querySelector('#variable-error');
  if(box)box.textContent=issues.map(i=>i.field+' · '+i.message).join(' ');
  let first;
  for(const field of root.querySelectorAll('[data-edit], [data-message-json]')){
    const key=field.dataset.edit||field.dataset.messageJson;
    if(!eligible.includes(key)&&key!=='fields'&&key!=='sections')continue;
    const issue=issues.find(i=>i.field.split('.')[0]===key);
    if(issue){field.setAttribute('aria-invalid','true');first??=field;}
    else if(!field.validity?.customError)field.removeAttribute('aria-invalid');
  }
  if(first&&focus){first.closest('details')?.setAttribute('open','');first.focus();}
  return !issues.length;
}
export function bindVariablePicker(){
  let last;
  document.addEventListener('focusin',e=>{if(eligible.includes(e.target.dataset?.edit))last=e.target;});
  document.addEventListener('input',e=>{
    if(e.target.id!=='variable-search')return;
    const matches=searchVariables(e.target.value);
    for(const li of document.querySelectorAll('[data-variable-row]'))li.hidden=!matches.some(v=>v.key===li.dataset.variableRow);
    document.querySelector('#variable-count').textContent=matches.length?matches.length+' disponíveis.':'Nenhuma variável encontrada.';
  });
  document.addEventListener('click',e=>{
    const key=e.target.closest('[data-variable]')?.dataset.variable;
    if(!variableCatalog.some(v=>v.key===key))return;
    const input=last?.isConnected?last:document.querySelector('#message-description, #message-text');
    if(!input)return;
    const text='{'+key+'}';
    input.setRangeText(text,input.selectionStart??input.value.length,input.selectionEnd??input.value.length,'end');
    input.focus();input.dispatchEvent(new window.Event('input',{bubbles:true}));
  });
}
