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
  const {targetId} = await run('Target.createTarget',{url:'about:blank'});
  const {sessionId} = await run('Target.attachToTarget',{targetId,flatten:true});
  await run('Target.activateTarget',{targetId});
  const send = (m,p) => run(m,p,sessionId);
  await send('Runtime.enable');
  const evaluate = async expression => {
    const {result,exceptionDetails} = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  const scenic=Boolean(process.env.YUNLAN_SCENIC_QA);
  const photoCheck=!mobile&&Boolean(process.env.YUNLAN_PHOTO_QA||scenic);
  const viewport=mobile?[390,844]:photoCheck?[540,380]:[960,620];
  await send('Emulation.setDeviceMetricsOverride',{width:viewport[0],height:viewport[1],deviceScaleFactor:mobile?2:1,mobile});
  if (mobile) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  const site=/^https?:[/][/]/.test(file)?file:pathToFileURL(path.resolve(file)).href;
  if(photoCheck) {
    await send('Page.addScriptToEvaluateOnNewDocument',{source:
      "localStorage.setItem('yunlan-wuxia-options-v1', JSON.stringify({graphics:'low'}))"});
  }
  if(process.env.YUNLAN_OFFLINE){
    assert.ok(site.startsWith('file:'),'offline QA requires a downloaded HTML file');
    await send('Network.enable');
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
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
  if (!mobile && (process.env.YUNLAN_INSPECT_QA||scenic)) {
    await evaluate("document.getElementById('inspect').click()");
    assert.equal(await evaluate("document.getElementById('inspectModes')?.hidden"),false,'weapon inspection toolbar');
    for (const mode of ['hand','back','portrait',...(scenic?['scenery']:[])]) {
      const result=await evaluate(`(async () => {
        const button = document.querySelector('#inspectModes [data-view="${mode}"]');
        button.click();
        await new Promise(requestAnimationFrame);
        return [button.getAttribute('aria-pressed'),Array.from(window.yunlanCharacters.socketMatrix('hand')).every(Number.isFinite),
          document.getElementById('world').getContext('webgl2').getError()];
      })()`);
      assert.deepEqual(result,['true',true,0]);
    }
    if(scenic)assert.match(await evaluate("document.getElementById('inspectGear').textContent"),/山水留影/);
    if(photoCheck) {
      const directory=fs.mkdtempSync(path.join(os.tmpdir(),'yunlan-photo-'));
      try {
        await run('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:directory});
        assert.equal(await evaluate("!!document.getElementById('inspectPhoto')"),true,'portrait capture button');
        const button=await evaluate(`(() => {
          const r=document.getElementById('inspectPhoto').getBoundingClientRect();
          return {x:r.x+r.width/2,y:r.y+r.height/2,button:'left',clickCount:1};
        })()`);
        const hit=await evaluate(`document.elementFromPoint(${button.x},${button.y})?.closest('button')?.id`);
        assert.equal(hit,'inspectPhoto','photo button not clipped or covered');
        await send('Input.dispatchMouseEvent',{...button,type:'mousePressed'});
        await send('Input.dispatchMouseEvent',{...button,type:'mouseReleased'});
        console.log('Photo pending:',await evaluate("document.getElementById('inspectPhoto').disabled"));
        let png;
        for(let i=0;i<185;i++) {
          png=fs.readdirSync(directory).find(file=>file.endsWith('.png'));
          if(png) break;
          await wait(500);
        }
        assert.ok(png,JSON.stringify({message:'game downloaded the screenshot',dirs:fs.readdirSync(directory),errors,pending:await evaluate("document.getElementById('inspectPhoto').disabled")}));
        const data=fs.readFileSync(path.join(directory,png));
        assert.equal(data.subarray(1,4).toString(),'PNG');
        assert.ok(data.length>10000,'PNG has rendered game pixels');
        assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],
          await evaluate("[document.querySelector('canvas').width,document.querySelector('canvas').height]"));
        if(scenic&&process.env.YUNLAN_SCENIC_OUTPUT)fs.writeFileSync(process.env.YUNLAN_SCENIC_OUTPUT,data);
        console.log(scenic?'PASS: native scenic PNG download, canvas dimensions and location label':'PASS: clean PNG download of the live WebGL2 scene');
      } finally {
        fs.rmSync(directory,{recursive:true,force:true});
      }
    }
    await evaluate("document.getElementById('inspect').click()");
    assert.equal(await evaluate("document.getElementById('inspectModes').hidden"),true);
    console.log('PASS: in-game portrait, hand and back views and live weapon sockets');
  }
  if(mobile&&scenic){
    const tap=async id=>{
      const [x,y]=await evaluate(`(()=>{const r=document.getElementById('${id}').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    await tap('inspect');await tap('inspectScenery');
    assert.equal(await evaluate("document.getElementById('inspectScenery').getAttribute('aria-pressed')"),'true');
    assert.ok(await evaluate(`['inspectModes','inspectScenery','inspectPhoto'].every(k=>{const r=document.getElementById(k).getBoundingClientRect();return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight})`));
    await tap('inspect');
    assert.equal(await evaluate("document.getElementById('inspectModes').hidden"),true);
    console.log('PASS: phone-sized scenic toolbar fits and exits via real touch');
  }
  const measure = await evaluate(`new Promise(resolve => {
    const frames=[]; let last;
    function frame(now) {
      if(last) frames.push(now-last); last=now;
      if(frames.length < 9) requestAnimationFrame(frame);
      else { frames.sort((a,b)=>a-b); resolve({p50:frames[4],p95:frames[8]}); }
    }
    requestAnimationFrame(frame);
  })`);
  console.log(file,mobile ? 'simulated touch portrait' : 'desktop','WebGL2',gfx,measure);
  if (mobile) {
    const hit = await evaluate(`Object.fromEntries(['stick','jump','tAttack','tGuard'].map(id=>{
      const {x,y,width,height}=document.getElementById(id).getBoundingClientRect(); return [id,{x:Math.round(x+width/2),y:Math.round(y+height/2)}];
    }))`);
    await evaluate("window.touches=[]; for (const id of ['stick','jump','tAttack','tGuard']) for (const type of ['pointerdown','pointerup','pointercancel']) document.getElementById(id).addEventListener(type,e=>touches.push([id,type,e.pointerId]));");
    const touch = (type, points) => send('Input.dispatchTouchEvent',{type,touchPoints:points});
    const left = { ...hit.stick, x:hit.stick.x+24, id:1 };
    await touch('touchStart',[left]);
    await touch('touchStart',[left,{...hit.jump,id:2}]);
    await touch('touchStart',[left,{...hit.jump,id:2},{...hit.tAttack,id:3}]);
    await touch('touchEnd',[]);
    const events=await evaluate('window.touches');
    assert.equal(events.filter(e=>e[1]==='pointerdown').length,3,JSON.stringify(events));
    assert.equal(new Set(events.filter(e=>e[1]==='pointerdown').map(e=>e[2])).size,3);
    console.log('PASS: browser delivered three concurrent touch pointer IDs across move, jump and attack');
    if (await evaluate("!!document.querySelector('#openOptions')")) {
      const options = await evaluate(`(() => {
        document.getElementById('guideBtn').click(); document.getElementById('openOptions').click();
        const field=document.getElementById('graphicsMode'); field.value='low'; field.dispatchEvent(new Event('change'));
        document.getElementById('closeGuide').click();
        return JSON.parse(localStorage.getItem('yunlan-wuxia-options-v1')).graphics;
      })()`);
      assert.equal(options,'low');
      await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true});
      const safe = await evaluate(`['stick','tAttack','tGuard'].every(id=>{
        const rect=document.getElementById(id).getBoundingClientRect();
        return rect.left>=0 && rect.top>=0 && rect.right<=innerWidth && rect.bottom<=innerHeight;
      })`);
      assert.equal(safe,true);
      console.log('PASS: touch controls remain inside viewport after landscape rotation');

    }
  }
  assert.deepEqual(errors,[]);
  if(process.env.YUNLAN_OFFLINE)console.log('PASS: downloaded single HTML boots with network offline',mobile?'touch':'desktop');
  await run('Target.closeTarget',{targetId});
}
(async()=>{
  for(const file of process.argv.slice(2)) { await check(file,false); await check(file,true); }
})().catch(e=>{console.error(e); process.exitCode=1;}).finally(()=>chrome.kill('SIGKILL'));
