const assert = require('node:assert/strict');
const fs = require('node:fs');

class Element {
  constructor() {
    this.hidden = false;
    this.disabled = false;
    this.open = false;
    this.value = '';
    this.textContent = '';
    this.innerHTML = '';
    this.style = { setProperty(name,value) { this[name]=value; } };
    this.children = [];
    this.events = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
    this.clientWidth = 900;
    this.clientHeight = 620;
  }
  appendChild(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name,value) { this[name]=value; }
  addEventListener(name, fn) { (this.events[name] ??= []).push(fn); }
  click() { if (!this.disabled) for (const fn of this.events.click ?? []) fn({}); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  select() {}
  setPointerCapture(id) { (this.pointers ??= new Set()).add(id); }
  releasePointerCapture(id) { this.pointers?.delete(id); }
  hasPointerCapture(id) { return this.pointers?.has(id) ?? false; }
  fire(name, args = {}) { for (const fn of this.events[name] ?? []) fn({ button: 0, preventDefault() {}, ...args }); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 104, height: 104 }; }
}
function dummyContext() {
  const symbols = new Map();
  return new Proxy({}, {
    get(_, name) {
      if (symbols.has(name)) return symbols.get(name);
      let val;
      if (name === 'getParameter') val = () => 4096;
      else if (name === 'checkFramebufferStatus') val = () => symbols.get('FRAMEBUFFER_COMPLETE');
      else if (name === 'getProgramParameter' || name === 'getShaderParameter') val = () => true;
      else if (name === 'measureText') val = () => ({ width: 48 });
      else if (name === 'getImageData' || name === 'createImageData') val = (a, b, c, d) => ({ data: new Uint8ClampedArray((c ?? a) * (d ?? b) * 4) });
      else if (name.startsWith('create') || name === 'getUniformLocation') val = () => ({});
      else if (name.toUpperCase() === name) val = symbols.size + 1;
      else val = () => {};
      symbols.set(name, val);
      return val;
    }
  });
}
const gl = dummyContext();
class Canvas extends Element {
  getContext(type) { return type === 'webgl2' ? gl : dummyContext(); }
}
const compiled = fs.readFileSync(process.argv[2] || 'index.html', 'utf8').split('<script>', 2)[1].split('</script>', 1)[0];
const probeSource = compiled.replace('  startButton.disabled = false;\n}', `  startButton.disabled = false;
  capture({ templeEchoX,templeEchoZ,templeEchoDesk,templeEchoAt,templeEchoPrompt,templeEchoReady,templeEchoWave,templeEchoModes,stepTempleEcho,takeTempleEcho,waterLevel,
    captureChimes:(log)=>{sfx.templeLongEcho=(...args)=>log.push(args);},getEcho:()=>templeEchoRun,getEchoArt:()=>templeEchoMeshes,
    nearbyTrailLeads,journeyLocalTraces,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,
    drawEcho:()=>{const original=draw,log=[];
      try{draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawTempleEcho();}finally{draw=original;}
      return log;},
    get state() { return adventure; },get enemies() { return enemies; },
    player,townState,trackedObjective,terrainHeight,outlandRegion,district,questPrompt,moveActor,playerBody,loadAdventure,safeSpawn,blockedAt,restoreWorld
  });
}`);
function boot(store = new Map(), touch = false) {
  const elements = new Map();
  let queued,clock=100;
  const window = new Element();
  const document = Object.assign(new Element(), {
    body: new Element(),
    readyState: 'complete',
    createElement(tag) { return tag === 'canvas' ? new Canvas() : new Element(); },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, ['world', 'mapImage'].includes(id) ? new Canvas() : new Element());
      return elements.get(id);
    }
  });
  const context = {
    document, window, innerWidth: touch ? 390 : 900, devicePixelRatio: 1, navigator: { maxTouchPoints: touch ? 5 : 0 },
    performance: { now: () => clock }, location: { reload() {} }, btoa: s => Buffer.from(s, 'binary').toString('base64'),
    matchMedia: () => ({ matches: touch }),
    requestAnimationFrame: fn => { queued = fn; },
    setTimeout: () => 0, clearTimeout() {}, console, HTMLButtonElement: Element,
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    localStorage: { getItem: k => store.get(k), setItem: (k, v) => { if (store.full) throw Error('quota'); store.set(k, v); } }
  };
  document.getElementById('failure').hidden = true;
  document.getElementById('hud').inert = true;
  new Function(...Object.keys(context), 'capture', probeSource)(...Object.values(context), value => { context.probe = value; });
  assert.equal(document.getElementById('failure').textContent, '');
  assert.ok(context.probe, 'game must initialize');
  const advanceFrame = (milliseconds = 16) => queued(clock += milliseconds);
  document.getElementById('startBtn').click();
  advanceFrame();
  assert.equal(document.getElementById('startOverlay').hidden, true);
  assert.equal(document.getElementById('hud').inert, false);
  const choose = label => {
    const choice = document.getElementById('jobChoices').children.find(button => button.textContent.includes(label));
    assert.ok(choice, `expected job choice ${label}`);
    choice.click();
  };
  return { ...context.probe, get state() { return context.probe.state; }, get enemies() { return context.probe.enemies; }, document, choose, store, advanceFrame, tick:ms=>{clock+=ms;}, window };
}
function moveTo(g, target, dx = 0, dz = 0) {
  const pos = dx || dz ? g.safeSpawn(target.x + dx, target.z + dz) : { x: target.x, y: target.y, z: target.z };
  Object.assign(g.player, pos, { grounded: true, vx: 0, vy: 0, vz: 0 });
}
function interact(g, label) {
  const prompt = g.questPrompt();
  assert.ok(prompt?.[0].includes(label), `Expected ${label}, got ${prompt?.[0]}`);
  prompt[1]();
}

function walk(g,x,z) {
  for(let i=0;i<550;i++){
    const dx=x-g.player.x,dz=z-g.player.z,d=Math.hypot(dx,dz);
    if(d<.09){g.player.vx=g.player.vz=0;return;}
    const speed=Math.min(3.8,d/.025);
    g.player.vx=dx/d*speed;g.player.vz=dz/d*speed;
    g.moveActor(g.player,.025,g.playerBody);
  }
  assert.fail('Ground route blocked at '+[g.player.x.toFixed(2),g.player.z.toFixed(2)]+' heading '+[x,z]);
}











const g=boot(new Map(),true),d=()=>g.district(),desk=g.templeEchoDesk,near=g.templeEchoAt('near'),far=g.templeEchoAt('far');
g.state.tutorial.step=5;
moveTo(g,g.safeSpawn(173.4,-77.0));
walk(g,176.8,-81);
for(let z=-82;z>=-92;z--)walk(g,176.8,z);
walk(g,desk.x,desk.z);
assert.ok(g.player.grounded&&g.player.y>g.waterLevel+.4);
assert.ok(g.nearbyTrailLeads('',d()).some(q=>q.key==='templeEcho'));
d().tracking='templeEcho';assert.equal(g.trackedObjective().name,desk.name);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,desk.x,desk.y,desk.z),desk.x,desk.y,desk.z);
assert.ok(cover>.99);
const postX=g.templeEchoX-2.28,postZ=g.templeEchoZ+1.77;
assert.ok(g.blockedAt(postX,g.terrainHeight(postX,postZ),postZ,g.playerBody));
g.drawEcho();const a=g.getEchoArt(),draws=()=>g.drawEcho(), visible=m=>draws().filter(v=>v.mesh===m);
assert.ok(visible(a.base).length&&visible(a.details).length&&visible(a.bell).length);
console.log('Temple echo authored triangles (structure and courts / weights / bronze bell):',a.base.count/3,a.details.count/3,a.bell.count/3);
assert.ok(a.base.count>2000&&a.details.count>500&&a.bell.count>1000);
g.player.grounded=false;assert.equal(g.templeEchoPrompt(),null);g.player.grounded=true;
const snapshot=()=>[g.state.phase,g.state.xp,g.townState.silver,JSON.stringify(d().grottoAngles??d().grottoTurns)];
const before=snapshot();
d().tracking='main';const sound=[];g.captureChimes(sound);
const menu=()=>interact(g,'迴鐘廊');
const tick=frames=>{for(let i=0;i<frames;i++)g.stepTempleEcho(.10);};
const stand=p=>{walk(g,p.x,p.z);assert.ok(g.player.grounded&&g.player.y>g.waterLevel+.4);};
menu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'templeEcho');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'迴聲');
g.choose('擊鐘 · 近壁餘聲');let r=g.getEcho();assert.deepEqual(sound,[[]]);
assert.equal(g.trackedObjective().name,near.name);assert.ok(visible(a.direct).length&&!visible(a.returned).length);
const initialWave=visible(a.direct)[0].matrix, initialBell=visible(a.bell)[0].matrix;
tick(3);assert.notDeepEqual(visible(a.direct)[0].matrix,initialWave);assert.notDeepEqual(visible(a.bell)[0].matrix,initialBell);
g.takeTempleEcho('near');assert.equal(d().templeEchoBits,0,'remote damping impossible');
stand(near);interact(g,'等金紋');assert.equal(d().templeEchoBits,0,'too early unchanged');
stand(far);tick(27);assert.equal(g.templeEchoReady(r),true);assert.deepEqual(sound.at(-1),[true,false]);
interact(g,'唔係揀嗰塊');assert.equal(d().templeEchoBits,0,'wrong damper cannot count even inside the correct time window');
stand(near);assert.ok(visible(a.returned).length>=2,'reflected wave and pad are rendered');
tick(12);interact(g,'等下一圈');assert.equal(d().templeEchoBits,0,'late damping does not count');
tick(37);assert.equal(g.templeEchoReady(r),true,'another circle comes automatically without returning to the bell');
interact(g,'接回聲');assert.equal(g.getEcho(),null);assert.equal(d().templeEchoBits,1);assert.equal(d().tracking,'main');
assert.equal(visible(a.chime.near).length,1);assert.equal(visible(a.chime.far).length,0);
assert.match(g.journeyLocalTraces('',d()).join(' '),/近壁餘聲/);
g.document.getElementById('jobDialog').close();
stand(desk);menu();g.choose('擊鐘 · 古階迴聲');r=g.getEcho();
stand(far);tick(33);assert.equal(g.templeEchoReady(r),false);
tick(10);assert.equal(g.templeEchoReady(r),true);assert.deepEqual(sound.at(-1),[true,true]);
interact(g,'接回聲');assert.equal(d().templeEchoBits,3);
assert.equal(visible(a.chime.far).length,1);
assert.deepEqual(snapshot(),before);
assert.equal(g.loadAdventure(),true);assert.equal(d().templeEchoBits,3);
moveTo(g,desk);menu();g.choose('擊鐘 · 古階迴聲');menu();g.choose('收起今圈');
assert.equal(g.getEcho(),null);assert.equal(d().templeEchoBits,3);
assert.equal(g.restoreWorld({templeEchoBits:8}).templeEchoBits,0);
assert.equal(g.restoreWorld({}).templeEchoBits,0);
moveTo(g,g.safeSpawn(1,26));assert.equal(draws().length,0);
console.log('PASS 雲隱迴鐘廊: real dry approach and two dampers, roof/solid posts, moving wave, muted-readable early/late/wrong checks and next cycle, two permanent chimes and journal/save, old progression untouched, local culling');
