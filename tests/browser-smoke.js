import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';

const chrome = process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const server = spawn(process.execPath,['scripts/preview.js'],{
  env:{...process.env,PORT:'0'}, windowsHide:true, stdio:['ignore','pipe','inherit']
});
const profile = await mkdtemp(join(tmpdir(),'kage-demo-'));
try {
  const [line] = await once(server.stdout,'data',{signal:AbortSignal.timeout(15000)});
  const origin = String(line).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(origin);
  const cases = [[320,'overview','.overview-metrics'],[768,'builder','#template-source'],[1440,'composer','#rich-preview']];
  for (const [width,page,selector] of cases) {
    const args = ['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      '--user-data-dir='+profile,'--window-size='+width+',900','--virtual-time-budget=3500',
      '--dump-dom',origin+'/#'+page];
    const {stdout} = await promisify(execFile)(chrome,args,{windowsHide:true,timeout:30000,maxBuffer:4000000});
    const {document} = parseHTML(stdout);
    assert.ok(document.querySelector(selector),page+' · '+width+'px · '+document.querySelector('#main')?.textContent.slice(0,130));
    assert.match(document.querySelector('#mode-pill').textContent,/Demonstração/);
    console.log('Chrome · '+page+' · '+width+'px');
  }
} finally {
  server.kill();
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:300});
}
