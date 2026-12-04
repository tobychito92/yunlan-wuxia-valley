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
  capture({ quaySignalLook,quaySignalStations,quaySignalHere,quaySignalPrompt,quaySignalCases,replyQuaySignal,readQuaySignal,canalChannel,waterLevel,jobStage,
    camera,getQuay:()=>activeQuaySignals(),getQuayArt:()=>quaySignalMeshes,getFerry:()=>canalFerry.trip,
    nearbyTrailLeads,journeyLocalTraces,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,
    drawQuay:()=>{const original=draw,log=[];
      try{draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawQuaySignals();}finally{draw=original;}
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










const g=boot(new Map(),true), d=()=>g.district(), look=g.quaySignalLook, stations=g.quaySignalStations;
g.state.tutorial.step=5;
const oldRoad=x=>g.canalChannel(x)-(x<=1054?51:47.25);
moveTo(g,g.safeSpawn(1047,oldRoad(1047)));
for(let x=1048;x<=1054;x++)walk(g,x,oldRoad(x));
walk(g,1054,g.canalChannel(1054)-47.25);
for(let x=1055;x<=1073;x++)walk(g,x,oldRoad(x));
for(let x=1074;x<=1077;x++)walk(g,x,g.canalChannel(x)-49.5);
walk(g,look.x,look.z);
assert.ok(g.player.grounded&&g.player.y>g.waterLevel+.40);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'canal');
assert.ok(g.nearbyTrailLeads('canal',d()).some(v=>v.key==='quaySignals'));
d().tracking='quaySignals';assert.ok(g.trackedObjective().name.includes('望桅臺'));
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,look.x,look.y,look.z),look.x,look.y,look.z);
assert.ok(cover>.99);
const postX=1077.8-2.41,postZ=g.canalChannel(1077.8)-45.54-1.46;
assert.ok(g.blockedAt(postX,g.terrainHeight(postX,postZ),postZ,g.playerBody));
g.drawQuay();const a=g.getQuayArt(),draws=()=>g.drawQuay(), visible=m=>draws().filter(v=>v.mesh===m);
assert.ok(visible(a.ground).length&&visible(a.work).length&&visible(a.boat).length);
console.log('Quay authored triangles (lookout/path/reply yard / creels and tools / skiff):',a.ground.count/3,a.work.count/3,a.boat.count/3);
assert.ok(a.ground.count>2500&&a.work.count>150&&a.boat.count>100);
g.player.grounded=false;assert.equal(g.quaySignalPrompt(),null);g.player.grounded=true;
const before=[g.state.phase,g.state.xp,g.townState.silver,g.jobStage('canalCargo'),g.jobStage('canalVow'),g.getFerry()];
const menu=()=>interact(g,'望桅臺');
const copy=()=>g.document.getElementById('jobCopy').textContent;
const present=label=>g.document.getElementById('jobChoices').children.find(m=>m.textContent.includes(label));
const passAlong=(x0,end)=>{
  let from=Math.round(x0)+Math.sign(end-x0),delta=Math.sign(end-x0);
  for(let x=from;(end-x)*delta>=0;x+=delta)walk(g,x,g.canalChannel(x)-47.2);
};
function toReply(i){
  const p=stations[i];
  walk(g,look.x,g.canalChannel(look.x)-47.2);passAlong(look.x,p.x);
  walk(g,p.x,p.z);assert.ok(g.player.grounded&&g.player.y>g.waterLevel+.40);
}
function toLook(i){
  const p=stations[i];
  walk(g,p.x,g.canalChannel(p.x)-47.2);passAlong(p.x,look.x);
  walk(g,look.x,look.z);
}
d().tracking='canalCargo';
menu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'quaySignals');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'來旗');
g.choose('開一輪來旗');assert.ok(g.getQuay());
assert.equal(visible(a.flags.ring).length,2);assert.equal(visible(a.flags.tail).length,2);
const right=[Math.cos(g.camera.yaw),-Math.sin(g.camera.yaw)];
const screenOrder=mesh=>visible(mesh)[0].matrix[12]*right[0]+visible(mesh)[0].matrix[14]*right[1];
assert.ok(screenOrder(a.flags.ring)<screenOrder(a.flags.tail),'the written left-to-right order matches the rendered quay view');

g.document.getElementById('jobDialog').close();toReply(0);
interact(g,'回旗樁');assert.equal(present('拉起'),undefined);
g.replyQuaySignal('ringTail');assert.equal(d().quaySignalBits,0,'unread calls do not accept even the correct response');
g.document.getElementById('jobDialog').close();toLook(0);
menu();g.choose('讀遠桅旗');assert.match(copy(),/青圓，黃燕/);
g.choose('記低來旗');assert.ok(g.trackedObjective().name.includes('回旗樁'));
g.replyQuaySignal('ringTail');assert.equal(d().quaySignalBits,0,'cannot submit remotely from the observation platform');
toReply(1);interact(g,'回旗樁');g.choose('拉起');assert.match(copy(),/次序唔啱/);
assert.equal(d().quaySignalTally,0);assert.equal(g.getQuay().read,true);
g.document.getElementById('jobDialog').close();walk(g,stations[0].x,stations[0].z);interact(g,'回旗樁');g.choose('拉起');
assert.equal(d().quaySignalBits,1);assert.equal(d().quaySignalLast,'herbs');assert.equal(d().tracking,'canalCargo');
assert.equal(visible(a.flags.tail).length,2,'last response continues to fly at the yard');
assert.match(g.journeyLocalTraces('canal',d()).join(' '),/水巷藥舟/);
g.document.getElementById('jobDialog').close();toLook(0);
for(let i=1;i<=2;i++){
  menu();g.choose('開一輪來旗');assert.equal(g.getQuay().index,i);
  g.choose('讀遠桅旗');g.choose('記低來旗');
  toReply(i);interact(g,'回旗樁');g.choose('拉起');
  g.document.getElementById('jobDialog').close();toLook(i);
}
assert.equal(d().quaySignalBits,7);assert.equal(d().quaySignalTally,3);assert.equal(d().quaySignalLast,'net');
assert.deepEqual([g.state.phase,g.state.xp,g.townState.silver,g.jobStage('canalCargo'),g.jobStage('canalVow'),g.getFerry()],before);
assert.ok(g.loadAdventure());assert.equal(d().quaySignalTally,3);assert.equal(d().quaySignalLast,'net');
moveTo(g,look);menu();g.choose('開一輪來旗');assert.equal(g.getQuay().index,0);
g.choose('收起今輪');assert.equal(g.getQuay(),null);assert.equal(d().quaySignalTally,3);
assert.equal(g.restoreWorld({quaySignalBits:8,quaySignalLast:'net'}).quaySignalBits,0);
assert.equal(g.restoreWorld({quaySignalBits:1,quaySignalLast:'net'}).quaySignalLast,'');
assert.equal(g.restoreWorld({}).quaySignalTally,0);
moveTo(g,g.safeSpawn(1,26));assert.equal(draws().length,0,'local scene not submitted outside harbor');
console.log('PASS 潮牌信旗場: original north shore and real dry two-way approach, solid sheltered yard, moving vessel flags and answer mast, three physical replies and retries/cancel, preserved ferry/cargo/vow state, save/replay and local culling');
