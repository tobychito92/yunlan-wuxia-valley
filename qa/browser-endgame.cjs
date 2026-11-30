const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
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
    const timer = setTimeout(() => { pending.delete(id); reject(Error('Timeout ' + method)); },90000);
    pending.set(id, m => { clearTimeout(timer); m.error ? reject(Error(JSON.stringify(m.error))) : resolve(m.result); });
    chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
  });
}
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));

const fs = require('node:fs');
const input=process.argv[2] || 'index.html';
const site=/^https?:[/][/]/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const saveKey = 'yunlan_wuxia_save_v1';
const code=(()=> {
  const payload='YL1-CGP-00OCOV9';
  let hash=2166136261;
  for(const ch of payload)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return payload+'-'+(hash>>>0).toString(36).toUpperCase().slice(-5).padStart(5,'0');
})();

async function openPage(mobile=false) {
  const {browserContextId}=await run('Target.createBrowserContext');
  const {targetId}=await run('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await run('Target.attachToTarget',{targetId,flatten:true});
  await run('Target.activateTarget',{targetId});
  const send=(m,p)=>run(m,p,sessionId);
  const evaluate=async expression=>{
    const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:false});
    if(exceptionDetails) throw Error(exceptionDetails.exception?.description||exceptionDetails.text);
    return result.value;
  };
  const until=async expression=>{
    for(let n=0;n<100;n++) {
      if(await evaluate(expression))return;
      await wait(200);
    }
    throw Error(expression+' '+await evaluate("document.getElementById('failure')?.textContent+' '+document.getElementById('interactPrompt')?.textContent"));
  };
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:mobile?390:800,height:mobile?780:540,deviceScaleFactor:1,mobile});
  if(mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  const navigation=await send('Page.navigate',{url:site});
  assert.ok(!navigation.errorText,navigation.errorText);
  await until("document.getElementById('startBtn')?.disabled===false");
  assert.equal(await evaluate("document.getElementById('failure').textContent"),'');
  return {send,evaluate,until,browserContextId};
}

const click=(p,id)=>p.evaluate(`document.getElementById(${JSON.stringify(id)}).click()`);
const read=(p,id)=>p.evaluate(`document.getElementById(${JSON.stringify(id)}).textContent`);
const choose=(p,label)=>p.evaluate(`[...document.querySelectorAll('#jobChoices button')].find(b=>b.textContent.includes(${JSON.stringify(label)})).click()`);
const storage=p=>p.evaluate(`localStorage.getItem(${JSON.stringify(saveKey)})`);
const setCode=(p,value)=>p.evaluate(`document.getElementById('trialCode').value=${JSON.stringify(value)}`);
async function start(page) {
  await click(page,'startBtn');
  await page.until("document.getElementById('startOverlay').hidden");
}

async function guestRun(mobile, includeFail) {
  const page=await openPage(mobile);
  await page.send('Network.setBlockedURLs',{urls:['http://*','https://*']});
  const previous=await storage(page);
  await click(page,'landingTrials');
  assert.equal(await page.evaluate("document.getElementById('trialDialog').open"),true);
  if(includeFail){
    await setCode(page,'壞碼');
    await click(page,'startTrial');
    assert.match(await read(page,'trialStatus'),/格式/);
  }
  await setCode(page,code);
  await click(page,'startTrial');
  await page.until("document.getElementById('startOverlay').hidden && document.getElementById('place').textContent==='南道鏢場'");
  assert.match(await read(page,'compassHint'),/鏢場/);
  assert.equal(await storage(page),previous);
  assert.equal(await page.evaluate("document.getElementById('tAttack').textContent"),'刺');
  const opening=await read(page,'compassHint');
  if(process.env.YUNLAN_SHOTS) {
    const shot=await page.send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(process.env.YUNLAN_SHOTS,mobile?'trial-mobile.png':'trial-desktop.png'),Buffer.from(shot.data,'base64'));
  }
  await click(page,'trialExitBar');
  await choose(page,'離開試煉');
  await page.until("!document.getElementById('startOverlay').hidden");
  assert.equal(await storage(page),previous);
  await run('Target.disposeBrowserContext',{browserContextId:page.browserContextId});
  return opening.replace(/sd+丈$/,'');
}

async function vaultRun() {
  const page=await openPage();
  await start(page);
  const old=JSON.parse(await storage(page));
  old.slots[0].adventure.verdict='protected';
  old.slots[0].adventure.followUp=true;
  old.slots[0].adventure.phase='done';
  old.slots[0].adventure.palace='done';
  old.slots[0].position=[-26,462,0];
  await page.evaluate(`localStorage.setItem(${JSON.stringify(saveKey)},${JSON.stringify(JSON.stringify(old))})`);
  await page.send('Page.reload');
  await wait(950);
  await page.until("document.getElementById('startBtn')?.disabled===false");
  await start(page);
  await page.until("document.getElementById('interactPrompt').textContent.includes('廢藥庫')");
  await click(page,'interactPrompt');
  await choose(page,'沿搬運暗道');
  await page.until("document.getElementById('place').textContent==='廢藥庫' && document.getElementById('compassHint').textContent.includes('搬運道')");
  assert.match(await read(page,'compassHint'),/搬運道/);
  if(process.env.YUNLAN_SHOTS){
    const shot=await page.send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(process.env.YUNLAN_SHOTS,'vault.png'),Buffer.from(shot.data,'base64'));
  }
  await run('Target.disposeBrowserContext',{browserContextId:page.browserContextId});
}

async function tideRun() {
  const page=await openPage(true);
  await start(page);
  const previous=JSON.parse(await storage(page));
  const slot=previous.slots[0];
  slot.adventure.verdict='protected';
  slot.adventure.followUp=true;
  slot.adventure.tutorial.step=5;
  slot.position=[-52,455,0];
  delete slot.adventure.tide;
  await page.evaluate(`localStorage.setItem(${JSON.stringify(saveKey)},${JSON.stringify(JSON.stringify(previous))})`);
  await page.send('Page.reload');
  await page.until("document.getElementById('startBtn')?.disabled===false");
  await start(page);
  await page.until("document.getElementById('interactPrompt').textContent.includes('失鏢告示')");
  await click(page,'interactPrompt');
  await choose(page,'接下失鏢案');
  const resumed=JSON.parse(await storage(page));
  assert.equal(resumed.slots[0].adventure.tide.stage,'quay');
  resumed.slots[0].position=[-78,450,0];
  await page.evaluate(`localStorage.setItem(${JSON.stringify(saveKey)},${JSON.stringify(JSON.stringify(resumed))})`);
  await page.send('Page.reload');
  await page.until("document.getElementById('startBtn')?.disabled===false");
  await start(page);
  await page.until("document.getElementById('interactPrompt').textContent.includes('問入灣方法')");
  await click(page,'interactPrompt');
  await choose(page,'落船護船');
  await page.until("document.getElementById('compassHint').textContent.includes('船伕')");
  assert.equal(JSON.parse(await storage(page)).slots[0].adventure.tide.stage,'boat');
  if(process.env.YUNLAN_SHOTS){
    const shot=await page.send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(process.env.YUNLAN_SHOTS,'tide-boat.png'),Buffer.from(shot.data,'base64'));
  }
  await run('Target.disposeBrowserContext',{browserContextId:page.browserContextId});
}

(async()=>{
  const desktop=await guestRun(false,true);
  const phone=await guestRun(true,false);
  assert.equal(desktop,phone);
  console.log('PASS WebGL2: same challenge from two fresh isolated offline browser contexts, one with phone viewport; no main save changed');
  await vaultRun();
  console.log('PASS WebGL2: a prior v3 save opened the western-city vault and entered the side route normally');
  await tideRun();
  assert.deepEqual(errors,[]);
  console.log('PASS WebGL2: a previous save accepted the tide chapter and boarded the rainy boat in a simulated phone viewport');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>chrome.kill('SIGKILL'));
