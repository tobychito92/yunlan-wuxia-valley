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
  const viewport=mobile?[390,844]:photoCheck?[540,380]:[960,620];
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

  const measurements=await evaluate(`Object.fromEntries(['valley','tea','rice','stone','nightTea','nightValley'].map(key=>{
    const n=key.startsWith('night'); const region=n?key.slice(5).toLowerCase():key;
    return [key,atmosphereQA(region,n?1:0)];
  }))`);
  const {valley,tea,rice,stone,nightTea,nightValley}=measurements;
  assert.ok(valley.world,'native world shader must receive the atmosphere palette');
  assert.deepEqual(valley.world,[0,0,0,0],'main world color grade must not change');
  for(const r of Object.values(measurements)) {
    assert.equal(r.err,0);
    assert.deepEqual(r.world,r.sky,'sky and terrain share one palette');
    assert.equal(r.pixel[3],255);
  }
  assert.ok(tea.pixel[0]>valley.pixel[0]+5,'tea has visibly warmer air');
  assert.ok(rice.pixel[1]>valley.pixel[1]+5,'terraces have a lighter green distance');
  assert.ok(stone.pixel[2]>valley.pixel[2]+5&&stone.pixel[0]<valley.pixel[0]-3,'stone has cooler haze');
  assert.ok(nightTea.pixel[0]>nightValley.pixel[0]&&nightTea.pixel[0]<tea.pixel[0]-50,'warm local shade remains subtle after dark');
  assert.deepEqual(errors,[]);
  console.log('PASS',mobile?'emulated touch portrait':'desktop','matching shader palettes and actual day/night horizon pixels',JSON.stringify(Object.fromEntries(Object.entries(measurements).map(([k,v])=>[k,v.pixel]))));
  const dry=await evaluate("paddyQA('open')");
  const wet=await evaluate("paddyQA('flow')");
  const one=await evaluate("paddyQA('east')");
  assert.deepEqual(dry.seen,[['bed',0],['crops',0]]);
  assert.deepEqual(one.seen,dry.seen);
  assert.deepEqual(wet.seen,[['bed',21],['crops',0]]);
  for(const i of [dry,wet,one]) assert.equal(i.err,0);
  const dp=Buffer.from(dry.bytes,'base64'),wp=Buffer.from(wet.bytes,'base64');
  let visibleChanges=0;
  for(let i=0;i<dp.length;i+=4)if(Math.abs(dp[i]-wp[i])+Math.abs(dp[i+1]-wp[i+1])+Math.abs(dp[i+2]-wp[i+2])>18)visibleChanges++;
  assert.ok(visibleChanges>dry.w*dry.h*.18,'paddy fill should be visible in real shader pixels: '+visibleChanges);
  if(process.env.YUNLAN_ART_QA_DIR)for(const [label,result] of [['dry',dry],['wet',wet]]){
    const pixels=Buffer.from(result.bytes,'base64'), rgb=Buffer.alloc(result.w*result.h*3);
    for(let y=0;y<result.h;y++) for(let x=0;x<result.w;x++){
      const src=((result.h-1-y)*result.w+x)*4,dst=(y*result.w+x)*3;
      pixels.copy(rgb,dst,src,src+3);
    }
    fs.writeFileSync(path.join(process.env.YUNLAN_ART_QA_DIR,'paddies-'+(mobile?'mobile':'desktop')+'-'+label+'.ppm'),Buffer.concat([Buffer.from(`P6\n${result.w} ${result.h}\n255\n`),rgb]));
  }
  console.log('PASS',mobile?'emulated touch portrait':'desktop','dry ground, ordered wet surface and crop geometry in WebGL;',visibleChanges,'changed pixels');
  await run('Target.disposeBrowserContext',{browserContextId});
}
const geometryProbe="  startButton.disabled = false;\n  window.atmosphereQA=(region,nightTime)=>{\n    const points={valley:teaGateway,tea:teaArrival,rice:riceArrival,stone:stoneArrival};\n    const point=points[region];\n    // A fixed direction and simulation time remove the normal camera differences from the color probe.\n    Object.assign(player,{...point,grounded:true,vx:0,vy:0,vz:0});\n    const oldNight=night,oldTime=worldTime, target=renderTarget(24,24,false,false,false);\n    night=nightTime;worldTime=5;\n    try {\n      gl.bindFramebuffer(gl.FRAMEBUFFER,target.framebuffer);\n      beginView([point.x,point.y+1.8,point.z],[0,0,-1],[1,0,0],[0,1,0],identity,.32,.22,24,24,true);\n      const pixel=new Uint8Array(4);gl.readPixels(12,12,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);\n      const w=gl.getUniformLocation(world,'uOutlandAir'), s=gl.getUniformLocation(sky,'uOutlandAir');\n      return {world:w&&Array.from(gl.getUniform(world,w)),sky:s&&Array.from(gl.getUniform(sky,s)),pixel:Array.from(pixel),err:gl.getError()};\n    } finally {\n      night=oldNight;worldTime=oldTime;\n      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(target.framebuffer);gl.deleteTexture(target.texture);\n    }\n  };\n  window.paddyQA=(stage)=>{\n    const w=160,h=96,target=renderTarget(w,h,false,false,true);\n    const pose=safeSpawn(947,175),old={...player};\n    const oldNight=night,oldTime=worldTime,oldQuality=playOptions.graphics;\n    const state=district().jobs, saved=state.riceCanal;\n    const seen=[],render=draw;\n    const eye=[947,19.8,184.5];\n    const forward=norm(sub([947,pose.y,175],eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);\n    const a=.54,b=a*h/w,near=.1,far=180;\n    const proj=new Float32Array([1/a,0,0,0,0,1/b,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);\n    Object.assign(player,pose);\n    night=0;worldTime=9;playOptions.graphics=touchMode?'low':'high';state.riceCanal=stage;\n    const data=new Uint8Array(w*h*4);\n    try {\n      draw=(mesh,mode,...args)=>{\n        if(mesh===riceArt.fieldBeds||mesh===riceArt.crops)seen.push([mesh===riceArt.fieldBeds?'bed':'crops',mode]);\n        return render(mesh,mode,...args);\n      };\n      gl.bindFramebuffer(gl.FRAMEBUFFER,target.framebuffer);\n      beginView(eye,forward,right,up,proj,a,b,w,h,true);\n      drawLandscape(false);\n      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);\n      const err=gl.getError();\n      return {seen,err,w,h,bytes:btoa(String.fromCharCode(...data))};\n    } finally {\n      draw=render;Object.assign(player,old);\n      state.riceCanal=saved;night=oldNight;worldTime=oldTime;playOptions.graphics=oldQuality;\n      gl.bindFramebuffer(gl.FRAMEBUFFER,null);releaseTarget(target);\n    }\n  };\n}";
(async()=>{
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'yunlan-appearance-'));
  try {
    const source=fs.readFileSync(process.argv[2]||'index.html','utf8');
    const marker='  startButton.disabled = false;\n}';
    assert.equal(source.split(marker).length,2,'game initialization hook');
    const file=path.join(folder,'index.html');
    fs.writeFileSync(file,source.replace(marker,geometryProbe));
    if(process.env.YUNLAN_ART_QA_DIR)fs.mkdirSync(process.env.YUNLAN_ART_QA_DIR,{recursive:true});
    await check(file,false);
    await check(file,true);
  } finally {fs.rmSync(folder,{recursive:true,force:true});}
})().catch(e=>{console.error(e); process.exitCode=1;}).finally(()=>chrome.kill('SIGKILL'));
