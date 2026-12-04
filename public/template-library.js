import {demoLibrary} from './demo-library.js';
import {portableTemplate} from './template-file.js';

export const libraryPanel='<details id="template-library" class="builder-current"><summary>Biblioteca de modelos do servidor</summary><p>Salve a estrutura, organize por categoria e consulte as últimas dez revisões. Abrir um modelo não modifica o servidor.</p><div data-library-body></div></details>';

function node(tag,text,attrs={}) {
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
}
const button=(text,fn)=>{const b=node('button',text,{type:'button',class:'button'});b.addEventListener('click',fn);return b;};
function input(label,cap){
  const el=node('input',undefined,{maxlength:String(cap)});
  const wrap=node('label',label,{class:'field'});wrap.append(el);
  return [wrap,el];
}
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

export function bindLibrary({draft,session,host,review}){
  document.addEventListener('toggle',event=>{
    const root=event.target;
    if(root.id!=='template-library'||!root.open||root.dataset.started)return;
    root.dataset.started='1';
    const target=session(),owner=host(),panel=root.querySelector('[data-library-body]');
    const active=()=>root.isConnected&&session()===target&&host().id===owner.id;
    const request=(path='',method='GET',body)=>owner.api.mode==='demo'
      ?demoLibrary(localStorage,owner.id,path,method,body)
      :owner.api.request('guilds/'+owner.id+'/templates/library'+(path?'/'+path:''),method,body);
    const status=node('p','',{role:'status','aria-live':'polite'});
    const [nameWrap,name]=input('Nome do modelo',80),[catWrap,category]=input('Categoria (opcional)',40),[searchWrap,search]=input('Pesquisar por nome ou categoria',120);
    const toolbar=node('div',undefined,{class:'structure-actions'}),list=node('ul'),editor=node('section'),confirmation=node('div');
    let selected,preview,rows=[],busy=false;
    const run=fn=>async()=>{
      if(busy||!active())return;
      busy=true;panel.setAttribute('aria-busy','true');confirmation.replaceChildren();
      try{await fn();}catch(e){if(active())status.textContent=e.message;}
      finally{busy=false;panel.removeAttribute('aria-busy');}
    };
    async function refresh(){
      const data=await request();
      if(!active())return;
      rows=data;renderList();
    }
    function renderList(){
      list.replaceChildren();
      const found=rows.filter(r=>norm(r.name+' '+r.category).includes(norm(search.value)));
      for(const r of found){
        const item=node('li');
        item.append(button(r.name+' · v'+r.version+(r.category?' · '+r.category:''),run(async()=>{
          const data=await request(r.id);if(active())select(data);
        })));
        list.append(item);
      }
      if(!found.length)list.append(node('li',rows.length?'Nenhum modelo encontrado.':'A biblioteca está vazia.'));
    }
    function ask(message,label,fn){
      const yes=button(label,run(fn));
      confirmation.replaceChildren(node('p',message),yes,button('Cancelar',()=>{confirmation.replaceChildren();status.textContent='Alteração cancelada.';}));
      yes.focus();
    }
    async function saved(result,message){
      if(!active())return;
      await refresh();if(!active())return;
      select(result);status.textContent=message;
    }
    function select(data){
      selected=data;preview=data;name.value=data.name;category.value=data.category;renderEditor();
    }
    function renderEditor(){
      editor.replaceChildren();if(!selected)return;
      const atCurrent=preview.version===selected.version;
      editor.append(node('h4',selected.name+' · v'+preview.version),
        node('p',(atCurrent?'Versão atual. ':'Revisão anterior. ')+preview.template.categories.length+' categorias e '+preview.template.channels.length+' canais.'),
        button('Revisar estrutura no construtor',run(async()=>review(target,preview.template))),
        button('Exportar esta versão',run(async()=>owner.download('modelo-kage-v'+preview.version+'.json',JSON.stringify(preview.template,null,2),'application/json'))));
      const history=node('select',undefined,{'aria-label':'Versão para pré-visualizar'});
      for(const v of [selected,...[...selected.history].reverse()]){
        const o=node('option','v'+v.version+' · '+v.name,{value:String(v.version)});
        o.selected=v.version===preview.version;history.append(o);
      }
      editor.append(history,button('Consultar versão',run(async()=>{
        const data=await request(selected.id+'/versions/'+history.value);
        if(!active())return;preview=data;renderEditor();
      })));
      if(!atCurrent)editor.append(button('Restaurar esta versão',()=>ask('A revisão escolhida será salva como uma nova versão. O servidor Discord permanece inalterado.','Confirmar restauração',async()=>{
        const data=await request(selected.id+'/restore','POST',{version:selected.version,revision:preview.version});
        await saved(data,'Versão restaurada na biblioteca.');
      })));
      else editor.append(button('Salvar nome e categoria',run(async()=>{
        await saved(await request(selected.id,'PATCH',{version:selected.version,name:name.value,category:category.value}),'Dados atualizados.');
      })),button('Atualizar com o rascunho',()=>ask('Substituir a estrutura deste modelo pelo rascunho aberto? A versão atual ficará no histórico.','Confirmar atualização',async()=>{
        await saved(await request(selected.id,'PATCH',{version:selected.version,name:name.value,category:category.value,template:portableTemplate(draft())}),'Nova versão salva.');
      })));
      editor.append(button('Duplicar esta versão',run(async()=>{
        await saved(await request('','POST',{name:(preview.name.slice(0,70)+' (cópia)'),category:preview.category,template:preview.template}),'Cópia criada.');
      })),button('Excluir modelo',()=>ask('Excluir “'+selected.name+'” e seu histórico da biblioteca deste servidor?','Confirmar exclusão',async()=>{
        await request(selected.id,'DELETE',{version:selected.version,confirm:true});if(!active())return;
        selected=preview=null;name.value=category.value='';renderEditor();await refresh();if(active())status.textContent='Modelo excluído.';
      })));
    }
    toolbar.append(button('Salvar rascunho como novo modelo',run(async()=>{
      if(!name.value.trim()){name.focus();throw new Error('Informe um nome para o modelo.');}
      await saved(await request('','POST',{name:name.value,category:category.value,template:portableTemplate(draft())}),'Modelo salvo na biblioteca.');
    })),button('Atualizar lista',run(async()=>{selected=preview=null;renderEditor();await refresh();if(active())status.textContent='Lista atualizada.';})));
    search.addEventListener('input',renderList);
    panel.append(nameWrap,catWrap,toolbar,searchWrap,list,editor,confirmation,status);
    void run(refresh)();
  },true);
}
