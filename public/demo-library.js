import {parseTemplateFile} from './template-file.js';
const fail=m=>{throw new Error(m);};
const summary=r=>({id:r.id,name:r.name,category:r.category,version:r.version,updatedAt:r.updatedAt});
const snapshot=r=>({version:r.version,name:r.name,category:r.category,at:r.updatedAt,template:r.template});
export function demoLibrary(storage,guildId,path='',method='GET',body) {
  const key='kage:demo:templates:v1:'+guildId;
  const rows=JSON.parse(storage.getItem(key)||'[]'),[id,action,n]=path.split('/');
  const row=id&&rows.find(r=>r.id===id);
  if(id&&!row)fail('Modelo indisponível.');
  if(method==='GET'){
    if(!id)return rows.map(summary).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    if(action==='versions')return [snapshot(row),...row.history].find(h=>h.version===Number(n))||fail('Versão indisponível.');
    return {...summary(row),template:row.template,history:row.history.map(({template,...h})=>h)};
  }
  if(row&&row.version!==body.version)fail('O modelo mudou. Atualize a biblioteca.');
  if(method==='DELETE'){
    if(body.confirm!==true)fail('Confirme a exclusão.');
    rows.splice(rows.indexOf(row),1);
  }else{
    if(!row&&rows.length>=40)fail('Limite de 40 modelos por servidor.');
    const data=action==='restore'?(row.history.find(h=>h.version===body.revision)||fail('Versão indisponível.')):body;
    const name=(data.name??row?.name??'').trim(),category=(data.category??row?.category??'').trim();
    if(!name||name.length>80||category.length>40)fail('Confira o nome e a categoria.');
    const template=parseTemplateFile(JSON.stringify({...data.template??row?.template,name}));
    const changes={name,category,template,updatedAt:new Date().toISOString()};
    if(row){row.history=[...row.history,snapshot(row)].slice(-10);Object.assign(row,changes,{version:row.version+1});}
    else rows.push({...changes,id:crypto.randomUUID(),version:1,history:[]});
  }
  storage.setItem(key,JSON.stringify(rows));
  if(method==='DELETE')return {deleted:true};
  return demoLibrary(storage,guildId,row?.id||rows.at(-1).id);
}
