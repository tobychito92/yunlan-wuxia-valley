const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const assert = require('node:assert/strict');
const chrome = spawn(process.env.YUNLAN_CHROME || 'chrome-headless-shell', [
  '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--remote-debugging-pipe','--disable-background-networking','--allow-file-access-from-files'
], { stdio: ['ignore','ignore','ignore','pipe','pipe'] });
let buffer = '';
let sequence = 0;
const pending = new Map();
const errors = [];
chrome.stdio[4].on('data', chunk => {
  buffer += chunk;
  let end;
  while ((end = buffer.indexOf('\0')) >= 0) {
    const message = JSON.parse(buffer.slice(0,end));
    buffer = buffer.slice(end+1);
    const fn = pending.get(message.id);
    if (fn) { pending.delete(message.id); fn(message); }
    else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text + ' ' + message.params.exceptionDetails.exception?.description);
  }
});
function run(method, params = {}, sessionId) {
  const id = ++sequence;
  return new Promise((resolve,reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(Error('Timeout ' + method)); },100000);
    pending.set(id, m => { clearTimeout(timer); m.error ? reject(Error(JSON.stringify(m.error))) : resolve(m.result); });
    chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
  });
}
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
async function check(file, mobile) {
  const {browserContextId}=await run('Target.createBrowserContext');
  const {targetId} = await run('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId} = await run('Target.attachToTarget',{targetId,flatten:true});
  await run('Target.activateTarget',{targetId});
  const send = (m,p) => run(m,p,sessionId);
  await send('Runtime.enable');
  const evaluate = async expression => {
    const {result,exceptionDetails} = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  const photoCheck=!mobile&&Boolean(process.env.YUNLAN_PHOTO_QA);
  const viewport=mobile?[360,800]:photoCheck?[540,380]:[960,620];
  await send('Emulation.setDeviceMetricsOverride',{width:viewport[0],height:viewport[1],deviceScaleFactor:mobile?2:1,mobile});
  if (mobile) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  const site=/^https?:[/][/]/.test(file)?file:pathToFileURL(path.resolve(file)).href;
  {
    await send('Page.addScriptToEvaluateOnNewDocument',{source:
      "localStorage.setItem('yunlan-wuxia-options-v1', JSON.stringify({graphics:'low'}))"});
  }
  const navigation=await send('Page.navigate',{url:site});
  assert.ok(!navigation.errorText,navigation.errorText);
  for (let i=0;i<80;i++) {
    if (await evaluate("document.querySelector('#startBtn')?.disabled === false")) break;
    await wait(250);
  }
  const initial = await evaluate("({failure:document.querySelector('#failure')?.textContent,disabled:document.querySelector('#startBtn')?.disabled})");
  assert.deepEqual(initial,{failure:'',disabled:false}, JSON.stringify(errors));
  await evaluate("document.querySelector('#startBtn').click()");
  for (let i=0;i<20 && !await evaluate("document.querySelector('#startOverlay').hidden");i++) await wait(400);
  assert.equal(await evaluate("document.querySelector('#startOverlay').hidden"),true);
  const gfx = await evaluate("({width:document.querySelector('canvas').width, height:document.querySelector('canvas').height,touch:document.body.classList.contains('touchmode')})");
  assert.equal(gfx.touch,mobile);
  assert.ok(gfx.width > 0 && gfx.height > 0);
  assert.equal(await evaluate("document.querySelector('canvas').getContext('webgl2').getError()"),0,'WebGL error after entering the world');

  const click=sel=>evaluate(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const metrics=()=>evaluate(`(() => {
    const visible=sel=>{const a=document.querySelector(sel);return a&&!a.hidden&&getComputedStyle(a).display!=='none'&&a.getBoundingClientRect().height>0;};
    const brand=document.querySelector('.brand').getBoundingClientRect();
    return {brand:brand.height,vitals:visible('.vitals'),objective:visible('#objectiveText'),keys:visible('.keys'),
      compass:visible('#compass'),menu:visible('#guideBtn'),map:visible('#mapBtn'),touch:visible('#jump'),
      mode:document.body.classList.contains('compact-hud')};
  })()`);
  const full=await metrics();
  assert.ok(full.vitals&&full.compass&&full.objective&&full.menu&&full.map);
  await click('#guideBtn');await click('#openOptions');
  assert.equal(await evaluate("!!document.querySelector('#compactHud')"),true,'real options checkbox exposes compact appearance');
  await click('#compactHud');await click('#closeGuide');
  const compact=await metrics();
  assert.ok(compact.mode&&compact.vitals&&compact.compass&&compact.menu&&compact.map&&!compact.objective&&!compact.keys);
  assert.equal(compact.touch,full.touch);
  assert.ok(compact.brand<full.brand*.81,JSON.stringify([full,compact]));
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('yunlan-wuxia-options-v1')).compactHud"),true);
  await click('#guideBtn');await click('#openOptions');await click('#compactHud');await click('#closeGuide');
  assert.deepEqual(await metrics(),full);
  assert.deepEqual(errors,[]);
  console.log('PASS',mobile?'360px touch portrait':'desktop','compact controls, reduced chrome, essential info and reversible persisted option');
  await run('Target.disposeBrowserContext',{browserContextId});
}
(async()=>{
  for(const file of process.argv.slice(2)) { await check(file,false); await check(file,true); }
})().catch(e=>{console.error(e); process.exitCode=1;}).finally(()=>chrome.kill('SIGKILL'));
