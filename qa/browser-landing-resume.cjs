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
    console.log("EV",mobile,String(expression).slice(0,90));const {result,exceptionDetails} = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  const photoCheck=!mobile&&Boolean(process.env.YUNLAN_PHOTO_QA);
  const viewport=mobile?(process.env.YUNLAN_WIDE_UI?[740,360]:[360,800]):photoCheck?[540,380]:[960,620];
  await send('Emulation.setDeviceMetricsOverride',{width:viewport[0],height:viewport[1],deviceScaleFactor:1,mobile});
  if (mobile) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  const site=/^https?:[/][/]/.test(file)?file:pathToFileURL(path.resolve(file)).href;
  {
    await send('Page.addScriptToEvaluateOnNewDocument',{source:
      "localStorage.setItem('yunlan-wuxia-options-v1', JSON.stringify({graphics:'low'}))"});
  }
  async function navigate() {
    const navigation=await send('Page.navigate',{url:site});
    assert.ok(!navigation.errorText,navigation.errorText);
    for (let i=0;i<100;i++) {
      if (await evaluate("document.querySelector('#startBtn')?.disabled === false")) break;
      await wait(220);
    }
    assert.equal(await evaluate("document.querySelector('#failure')?.textContent"),'');
    assert.equal(await evaluate("document.querySelector('#startBtn')?.disabled"),false);
  }
  async function tap(sel) {
    const box=await evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];})()`);
    const [x,y]=box;
    if(mobile){
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
    }
  }
  await navigate();
  assert.equal(await evaluate("document.querySelector('#landingResume')?.hidden"),true,'no bookmark for a fresh game');
  assert.equal(await evaluate("document.querySelector('#newStory').hidden"),true);
  await tap('#startBtn');
  const jsave="localStorage.getItem('yunlan_wuxia_save_v1')";
  for(let i=0;i<35&&!await evaluate(jsave);i++)await wait(250);
  assert.ok(await evaluate(jsave));
  await evaluate(`(()=>{
    const key='yunlan_wuxia_save_v1',j=JSON.parse(localStorage.getItem(key));
    const snap=j.slots[j.active];snap.adventure.level=6;snap.grainPosition=[936,65,0];snap.pages[0].collected=true;snap.pages[1].collected=true;
    j.slots=[null,snap,null];j.active=1;localStorage.setItem(key,JSON.stringify(j));
  })()`);
  const before=await evaluate(jsave);
  await navigate();
  const state=await evaluate(`(()=>{
    const a=document.querySelector('#landingResume'),b=a.getBoundingClientRect(),start=document.querySelector('#startBtn');
    const controls=['#startBtn','#newStory','#landingOptions','#landingTrials'].map(id=>{
      const button=document.querySelector(id),r=button.getBoundingClientRect();
      return r.width>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===button;
    });
    return {summary:!a.hidden,wh:b.width>0&&b.height>0&&b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth,
      controls,description:start.getAttribute('aria-describedby'),label:start.textContent,
      place:document.querySelector('#landingResumePlace').textContent,progress:document.querySelector('#landingResumeProgress').textContent};
  })()`);
  assert.deepEqual(state,{summary:true,wh:true,controls:[true,true,true,true],description:'landingResume',label:'繼續江湖',place:'存檔 2 · 穗茶驛道',progress:'修為 Lv.6　劍譜 2／8'});
  assert.equal(await evaluate(jsave),before,'read-only UI never alters snapshot');
  if(process.env.YUNLAN_TITLE_PNG){
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    fs.writeFileSync(process.env.YUNLAN_TITLE_PNG,Buffer.from(shot.data,'base64'));
  }
  await tap('#startBtn');
  for(let i=0;i<25&&!await evaluate("document.querySelector('#startOverlay').hidden");i++)await wait(260);
  assert.equal(await evaluate("document.querySelector('#startOverlay').hidden"),true);
  assert.equal(await evaluate("document.querySelector('#place').textContent"),'穗茶驛道 · 茶與稻');
  assert.equal(await evaluate("document.querySelector('canvas').getContext('webgl2').getError()"),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',viewport.join('x'),'real cold reload and resume card, all four title buttons in frame');
  await run('Target.disposeBrowserContext',{browserContextId});
}
(async()=>{for(const file of process.argv.slice(2)){if(!process.env.ONLY_TOUCH)await check(file,false);if(!process.env.LANTERN_PHOTO&&!process.env.ONLY_DESKTOP)await check(file,true);}})()
.catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>chrome.kill('SIGKILL'));
