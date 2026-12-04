// The browser preview and the Discord payload use the same single-pass expansion.
export const variableCatalog=Object.freeze([
  {key:'usuario',label:'Usuário',description:'Nome da pessoa no contexto da mensagem.',example:'Marcos'},
  {key:'servidor',label:'Servidor',description:'Nome do servidor onde a mensagem será publicada.',example:'Comunidade SVR'},
  {key:'contagem',label:'Total de membros',description:'Quantidade de membros no momento da publicação.',example:'128'}
]);
const allowed=new Set(variableCatalog.map(v=>v.key));
export function unknownVariables(value){
  return [...new Set(Array.from(String(value??'').matchAll(/\{([^{}]+)\}/g),m=>m[1]).filter(k=>!allowed.has(k)))];
}
export function expandVariables(value,context){
  return String(value??'').replace(/\{(usuario|servidor|contagem)\}/g,(_,k)=>String(context[k]??'').replace(/@/g,'@\u200b')).replace(/@(everyone|here)/g,'@\u200b$1');
}
export function messageContext(host){
  return {usuario:host?.api?.user?.username||'Membro',servidor:host?.data?.guild?.name||'Servidor',contagem:host?.data?.guild?.memberCount??0};
}
export function variableIssues(message){
  const issues=[];
  const add=(field,value)=>{for(const key of unknownVariables(value))issues.push({field,message:'Variável desconhecida: {'+key+'}.'});};
  for(const field of message.mode==='v2'?['text']:['title','description','author','footer'])add(field,message[field]);
  if(message.mode==='v1')for(const [i,row] of (message.fields||[]).entries()){add('fields.'+i+'.name',row?.name);add('fields.'+i+'.value',row?.value);}
  if(message.mode==='v2')for(const [i,row] of (message.sections||[]).entries())add('sections.'+i+'.text',row?.text);
  return issues;
}
export function searchVariables(term){
  const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return variableCatalog.filter(v=>norm([v.key,v.label,v.description].join(' ')).includes(norm(term.trim())));
}
