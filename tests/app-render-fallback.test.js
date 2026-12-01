import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {api} from '../public/api.js';
import {extension} from '../public/extended.js';
import {demoDefaults,demoGuilds} from '../public/data.js';

const tick=async()=>{for(let n=0;n<6;n++)await new Promise(setImmediate);};
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};};

test('Erro ao renderizar uma seção cai em fallback seguro sem quebrar o painel',async t=>{
  const {document,window}=parseHTML(await readFile(new URL('../public/index.html',import.meta.url),'utf8'));
  const timers=new Set(),originalTimeout=globalThis.setTimeout;globalThis.setTimeout=(fn,ms,...args)=>{const id=originalTimeout(fn,ms,...args);timers.add(id);return id;};
  const globals=['document','window','location','localStorage','sessionStorage'],before=Object.fromEntries(globals.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  Object.assign(globalThis,{document,window,location:new URL('http://127.0.0.1/#automod'),localStorage:storage(),sessionStorage:storage()});window.scrollTo=()=>{};
  const methods={init:api.init,guilds:api.guilds,state:api.state};
  const state=demoDefaults(demoGuilds[0].id);state.config.settings.automod=null; // dado inconsistente dispara erro no renderizador
  api.init=async()=>{api.mode='demo';api.user={username:'Marcos Vinicius'};};api.guilds=async()=>structuredClone(demoGuilds);api.state=async()=>structuredClone(state);
  t.after(()=>{extension.reset();for(const id of timers)clearTimeout(id);globalThis.setTimeout=originalTimeout;Object.assign(api,methods);for(const k of globals){if(before[k])Object.defineProperty(globalThis,k,before[k]);else delete globalThis[k];}});
  await import('../public/app.js');await tick();
  const main=document.querySelector('#main');
  assert.match(main.textContent,/Não foi possível exibir esta seção/);
  assert.ok(!main.textContent.includes('undefined'));
  assert.ok(!main.textContent.includes('null'));
  assert.ok(document.querySelector('#navigation a[href="#overview"]'));
  assert.equal(main.querySelector('[role="alert"]').tagName,'SECTION');
});
