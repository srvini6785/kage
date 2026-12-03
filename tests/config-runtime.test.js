import test from 'node:test';
import assert from 'node:assert/strict';
import {createConfigRuntime} from '../src/core/config-runtime.js';
import {defaults} from '../src/core/settings.js';

test('O bot confirma a versão de cada servidor e recarrega após reinício', async () => {
  let connected = true;
  const client = {isReady:()=>connected, guilds:{cache:new Map([['a',{}],['b',{}]])}};
  const saved = new Map(['a','b'].map(id=>[id,{guildId:id,version:1,settings:defaults()}]));
  const start = () => createConfigRuntime(client,async id=>structuredClone(saved.get(id)));
  const runtime = start();
  assert.equal((await runtime.read('a')).version,1);
  saved.get('a').settings.modules.tickets = 'enforce';
  saved.get('a').version++;
  assert.equal((await runtime.check('a',2)).status,'applied');
  assert.equal((await runtime.read('b')).settings.modules.tickets,'disabled');
  assert.equal((await start().read('a')).settings.modules.tickets,'enforce');
  connected = false;
  assert.deepEqual(await runtime.check('a',2),{status:'offline',savedVersion:2,appliedVersion:null});
});

test('Uma leitura atrasada não reverte a versão já recebida', async () => {
  let resolveOld;
  const delayed = new Promise(resolve=>{resolveOld=resolve;});
  let first = true;
  const record = version=>({guildId:'a',version,settings:defaults()});
  const runtime = createConfigRuntime({isReady:()=>true,guilds:{cache:new Map([['a',{}]])}},async()=>{
    if (first) { first=false; return delayed; }
    return record(4);
  });
  const old = runtime.read('a');
  assert.equal((await runtime.read('a')).version,4);
  resolveOld(record(3));
  assert.equal((await old).version,4);
});

test('Uma leitura não altera a configuração que o bot confirmou',async()=>{
  const client={isReady:()=>true,guilds:{cache:new Map([['a',{}]])}};
  const runtime=createConfigRuntime(client,async guildId=>({guildId,version:1,settings:defaults()}));
  (await runtime.read('a')).settings.modules.tickets='enforce';
  assert.equal((await runtime.read('a')).settings.modules.tickets,'disabled');
});
