const groups = {categories:'Categoria', channels:'Canal', roles:'Cargo', embeds:'Mensagem', rules:'Regra', security:'Segurança'};
const steps = {categories:1, channels:1, roles:2, embeds:3, rules:3, security:4};
const labels = {tickets:'Tickets',categoryId:'Categoria',supportRoleId:'Cargo de atendimento',logChannelId:'Canal de logs',name:'Nome', key:'Chave', parentKey:'Categoria', topic:'Tópico', type:'Tipo', private:'Privacidade', format:'Formato', schemaVersion:'Versão do formato', color:'Cor', position:'Posição', channelId:'Canal de destino'};

function pathParts(field) {
  return String(field || '').replace(/^draft\./,'').split('.').filter(Boolean);
}

export function fieldCaption(field) {
  const [group,index,...rest] = pathParts(field);
  if (groups[group] && /^\d+$/.test(index)) {
    return [groups[group]+' '+(Number(index)+1),...rest.map(key=>labels[key] || key)].join(' · ');
  }
  return pathParts(field).map(key=>labels[key] || groups[key] || key).join(' · ');
}

function matchingControl(root,field) {
  const [group,index,key,...tail] = pathParts(field);
  return Array.from(root.querySelectorAll('input, select, textarea')).find(input=>{
    const d=input.dataset;
    return (group && d.structureKind===group && d.structureIndex===index && d.structureField===(key || 'name')) ||
      (group==='roles' && d.brIndex===index && d.brField===key) ||
      (group==='embeds' && d.bmIndex===index && d.bmField===(key==='message'?tail[0]:key)) ||
      (group==='embeds' && key==='target' && d.bmTarget===index) ||
      (group==='rules' && d.ruleIndex===index) ||
      (group==='security' && index==='policy' && d.bsPath===[key,...tail].join('.')) ||
      (group==='style' && d.structureStyle===index) ||
      (input.name && input.name===pathParts(field).at(-1));
  });
}

export function clearFeedback(box) {
  if (!box) return;
  for (const input of box.ownerDocument.querySelectorAll('[aria-invalid="true"]')) {
    const ids=(input.getAttribute('aria-describedby') || '').split(/\s+/);
    if (!ids.includes(box.id)) continue;
    const remaining=ids.filter(id=>id && id!==box.id);
    if (remaining.length) input.setAttribute('aria-describedby',remaining.join(' '));
    else input.removeAttribute('aria-describedby');
    if (!remaining.some(id=>box.ownerDocument.getElementById(id)?.classList.contains('validation-feedback'))) input.removeAttribute('aria-invalid');
  }
  box.replaceChildren();
}

export function showFeedback(box,error,{file,root=box?.ownerDocument,focus=false}={}) {
  if (!box) return;
  clearFeedback(box);
  const doc=box.ownerDocument;
  const title=doc.createElement('strong');
  title.textContent=file?'Confira o arquivo JSON':'Confira os campos abaixo';
  const list=doc.createElement('ul');
  const issues=error.fieldErrors?.length?error.fieldErrors:[{field:'',message:error.message}];
  let first;
  for (const {field,message} of issues) {
    const item=doc.createElement('li');
    const input=file || (field && matchingControl(root,field));
    const step=!file && !input && steps[pathParts(field)[0]];
    item.textContent=(field?fieldCaption(field)+' — ':'')+message+(file && field?' ['+field+']':'')+(step?' (etapa '+step+')':'');
    if (input) {
      first ||= input;
      const ids=new Set((input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
      input.setAttribute('aria-describedby',[...ids.add(box.id)].join(' '));
      input.setAttribute('aria-invalid','true');
      if (!file) {
        const link=doc.createElement('button');
        link.type='button';
        link.className='feedback-link';
        link.textContent=item.textContent;
        link.addEventListener('click',()=>input.focus());
        item.replaceChildren(link);
      }
    }
    list.append(item);
  }
  box.append(title,list);
  if (focus) (first || box).focus();
}
