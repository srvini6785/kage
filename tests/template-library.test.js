import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryModel} from './helpers/memory.js';
import {templateLibrary} from '../backend/template-library.js';
import {demoLibrary} from '../public/demo-library.js';
import {routeScope} from '../backend/access.js';
import {portableTemplate} from '../public/template-file.js';
import {newWizard} from '../public/catalog.js';
const input={name:'Comunidade',category:'Público',template:portableTemplate(newWizard())};
const ctx=id=>({guild:{id},actor:{id:'operator'}});
function model(){
 const m=memoryModel([['guildId','slot'],['guildId','id']]);m.deleteOne=q=>m.deleteMany(q);return m;
}
test('Biblioteca valida, isola por servidor, mantém dez versões e restaura com CAS',async()=>{
 const m=model(),events=[],lib=templateLibrary(m,async(...args)=>events.push(args.slice(1)));
 assert.equal(routeScope('/templates/library'),'structure');
 const initial=await lib.create(ctx('a'),input),id=initial.id;
 assert.equal(initial.template.name,'Comunidade');
 assert.deepEqual(await lib.list(ctx('b')),[]);
 await assert.rejects(lib.get(ctx('b'),id),{status:404});
 await assert.rejects(lib.edit(ctx('b'),id,{name:'Outro',version:1}),{status:404});
 let current=initial;
 for(let i=0;i<12;i++)current=await lib.edit(ctx('a'),id,{version:current.version,name:'Modelo '+i});
 assert.equal(current.version,13);
 assert.equal(current.history.length,10);
 await assert.rejects(lib.revision(ctx('a'),id,1),{status:404});
 assert.equal((await lib.revision(ctx('a'),id,3)).name,'Modelo 1');
 await assert.rejects(lib.restore(ctx('a'),id,{version:1,revision:3}),{status:409});
 const restored=await lib.restore(ctx('a'),id,{version:13,revision:3});
 assert.equal(restored.version,14);assert.equal(restored.template.name,'Modelo 1');
 assert.equal((await lib.list(ctx('a')))[0].template,undefined);
 await assert.rejects(lib.delete(ctx('a'),id,{version:14,confirm:false}));
 await assert.rejects(lib.delete(ctx('b'),id,{version:14,confirm:true}));
 await lib.delete(ctx('a'),id,{version:14,confirm:true});
 assert.equal((await lib.list(ctx('a'))).length,0);assert.deepEqual(events.at(-1),['template.library.delete','confirmed']);
});
test('Biblioteca recusa estrutura inválida e reserva no máximo 40 posições mesmo em paralelo',async()=>{
 const lib=templateLibrary(model(),async()=>{});
 await assert.rejects(lib.create(ctx('a'),{...input,template:{}}));
 const results=await Promise.allSettled(Array.from({length:42},()=>lib.create(ctx('a'),input)));
 assert.equal(results.filter(x=>x.status==='fulfilled').length,40);
 assert.ok(results.filter(x=>x.status==='rejected').every(x=>x.reason.code==='KAGE-TEMPLATE-LIMIT'));
 assert.equal((await lib.list(ctx('a'))).length,40);
 assert.equal((await lib.create(ctx('b'),input)).version,1);
});
test('Demonstração persiste modelos, histórico e exclusão sem compartilhar guildas',()=>{
 const map=new Map(),s={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
 const run=(path,method,body)=>demoLibrary(s,'a',path,method,body);
 const {id}=run('','POST',input);
 assert.deepEqual(demoLibrary(s,'b'),[]);run(id,'PATCH',{version:1,name:'Outro'});
 assert.throws(()=>run(id,'PATCH',{version:1,name:'Atrasado'}));
 assert.equal(run(id+'/versions/1').name,'Comunidade');
 assert.equal(run(id+'/restore','POST',{version:2,revision:1}).version,3);
 assert.throws(()=>run(id,'DELETE',{version:3,confirm:false}));
 run(id,'DELETE',{version:3,confirm:true});assert.deepEqual(run(''),[]);
});
