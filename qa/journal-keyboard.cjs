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
  const navigation=await send('Page.navigate',{url:site});
  assert.ok(!navigation.errorText,navigation.errorText);
  for (let i=0;i<80;i++) {
    if (await evaluate("document.querySelector('#startBtn')?.disabled === false")) break;
    await wait(250);
  }
  const initial = await evaluate("({failure:document.querySelector('#failure')?.textContent,disabled:document.querySelector('#startBtn')?.disabled})");
  assert.deepEqual(initial,{failure:'',disabled:false}, JSON.stringify(errors));
  if(!mobile){
    await evaluate("document.querySelector('#landingOptions').focus()");
    await send('Input.dispatchKeyEvent',{type:'keyDown',code:'Enter',key:'Enter',windowsVirtualKeyCode:13,text:'\r'});
    await send('Input.dispatchKeyEvent',{type:'keyUp',code:'Enter',key:'Enter',windowsVirtualKeyCode:13});
    assert.equal(await evaluate("document.querySelector('#guideDialog').open&&!document.querySelector('#optionsPanel').hidden&&!document.querySelector('#startOverlay').hidden"),true,'Enter on landing settings opens settings rather than starting');
    await send('Input.dispatchKeyEvent',{type:'keyDown',code:'Escape',key:'Escape',windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent',{type:'keyUp',code:'Escape',key:'Escape',windowsVirtualKeyCode:27});
    assert.equal(await evaluate("document.querySelector('#guideDialog').open"),false);
    await evaluate("document.querySelector('#startBtn').focus()");
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code:'Space',key:' ',windowsVirtualKeyCode:32});
  }else await evaluate("document.querySelector('#startBtn').click()");
  for (let i=0;i<20 && !await evaluate("document.querySelector('#startOverlay').hidden");i++) await wait(400);
  assert.equal(await evaluate("document.querySelector('#startOverlay').hidden"),true);
  const gfx = await evaluate("({width:document.querySelector('canvas').width, height:document.querySelector('canvas').height,touch:document.body.classList.contains('touchmode')})");
  assert.equal(gfx.touch,mobile);
  assert.ok(gfx.width > 0 && gfx.height > 0);
  assert.equal(await evaluate("document.querySelector('canvas').getContext('webgl2').getError()"),0,'WebGL error after entering the world');

  async function tap(sel) {
    const box=await evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,b.width,b.height];})()`);
    assert.ok(box[2]>0&&box[3]>0,'visible '+sel);
    const [x,y]=box;
    if(mobile){
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
    }
  }
  const check=()=>evaluate(`(()=>{
    const d=document.getElementById('guideDialog');
    const tabs=[...document.querySelectorAll('#guideTabs button')];
    return {open:d.open, options:!document.getElementById('optionsPanel').hidden, list:document.getElementById('guideTabs').getAttribute('role'), focused:document.activeElement.id,
      tabs:tabs.map(t=>[t.id,t.getAttribute('role'),t.getAttribute('aria-selected'),t.tabIndex,!document.getElementById(t.id.replace('Tab-','Pane-')).hidden,
        t.getAttribute('aria-controls'),document.getElementById(t.id.replace('Tab-','Pane-')).getAttribute('aria-labelledby')])};
  })()`);
  async function key(code,windowsVirtualKeyCode,name=code) {
    for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,code,key:name,windowsVirtualKeyCode});
  }
  function expectTab(info,id) {
    assert.equal(info.list,'tablist');
    for(const [t,role,selected,idx,visible,controls,label] of info.tabs){
      assert.equal(role,'tab');assert.equal(selected,String(t===id));assert.equal(idx,t===id?0:-1);assert.equal(visible,t===id);
      assert.equal(controls,t.replace('Tab-','Pane-'));assert.equal(label,t);
    }
  }
  await tap('#guideBtn');
  const opened=await check();
  assert.equal(opened.open,true);expectTab(opened,'guideTab-quest');
  if(!mobile){
    assert.equal(opened.focused,'closeGuide');
    await key('Tab',9);assert.equal((await check()).focused,'guideTab-quest');
    await key('ArrowLeft',37);expectTab(await check(),'guideTab-skills');assert.equal((await check()).focused,'guideTab-skills');
    await key('Home',36);expectTab(await check(),'guideTab-quest');
    await key('ArrowRight',39);expectTab(await check(),'guideTab-person');
    await key('End',35);expectTab(await check(),'guideTab-skills');
    await key('Tab',9);assert.equal((await check()).focused,'guideScroll');
    await key('Escape',27);assert.equal((await check()).open,false,'Escape dismisses the journal, not settings');
    await key('Escape',27);assert.equal((await check()).options,true,'Escape outside opens settings');
    assert.equal((await check()).open,true);
    await key('Escape',27);assert.equal((await check()).open,false);
  }else{
    await tap('#guideTab-bag');expectTab(await check(),'guideTab-bag');
    await tap('#guideTab-quest');expectTab(await check(),'guideTab-quest');
    await tap('#closeGuide');assert.equal((await check()).open,false);
  }
  assert.equal(await evaluate("document.querySelector('canvas').getContext('webgl2').getError()"),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',mobile?'360px touch':'desktop keyboard','journal semantic tabs, selection, focus, and clean dismissal');
  await run('Target.disposeBrowserContext',{browserContextId});
}
(async()=>{for(const file of process.argv.slice(2)){if(!process.env.ONLY_TOUCH)await check(file,false);if(!process.env.LANTERN_PHOTO&&!process.env.ONLY_DESKTOP)await check(file,true);}})()
.catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>chrome.kill('SIGKILL'));
