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
  capture({ shadowCourtX,shadowCourtZ,shadowCourtDesk,shadowCourtDoor,shadowCourtPad,shadowCourtPrompt,shadowCourtScenes,grottoChannel,insideShadowCourt,
    stepShadowCourt,finishShadowCourt,nearbyTrailLeads,journeyLocalTraces,camera,
    getCourt:()=>shadowCourtRun,getCourtArt:()=>shadowCourtArt,getGate:()=>grottoGateOpen,
    drawCourt:()=>{const original=draw,log=[];
      try{draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawShadowCourt();}finally{draw=original;}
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









const g=boot(new Map(),true),d=()=>g.district(),desk=g.shadowCourtDesk,entrance=g.shadowCourtDoor,x=g.shadowCourtX,z=g.shadowCourtZ;
g.state.tutorial.step=5;
const main=(a,b)=>{
  const step=Math.sign(b-a);
  for(let x=a;(b-x)*step>=0;x+=step)walk(g,x,g.grottoChannel(x));
};
moveTo(g,g.safeSpawn(1186,g.grottoChannel(1186)));
main(1187,1239);main(1238,1211);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'grotto');
assert.ok(g.nearbyTrailLeads('grotto',d()).some(v=>v.key==='shadowCourt'));
d().tracking='shadowCourt';assert.equal(g.trackedObjective().name,entrance.name);
const draws=()=>g.drawCourt(), visible=m=>draws().filter(v=>v.mesh===m);
draws();const a=g.getCourtArt();
assert.ok(visible(a.roof).length,'hood reads as an enclosed building from the main cavern');
walk(g,x,g.grottoChannel(x));walk(g,entrance.x,entrance.z);walk(g,desk.x,desk.z);
assert.ok(g.player.grounded&&g.insideShadowCourt(g.player.x,g.player.z));
assert.equal(g.trackedObjective().name,desk.name);
const wallX=x+3.45,wallZ=z-.7;
assert.ok(g.blockedAt(wallX,g.terrainHeight(wallX,wallZ),wallZ,g.playerBody));
assert.ok(!g.blockedAt(entrance.x,g.terrainHeight(entrance.x,entrance.z),entrance.z,g.playerBody),'door opening stays walkable');
assert.equal(visible(a.roof).length,0,'roof cutaway preserves interior camera');
assert.ok(visible(a.walls).length&&visible(a.marks).length&&visible(a.paper).length);
console.log('Shadow room authored triangles (stone/timber room / exterior hood / screen + floor marks):',a.walls.count/3,a.roof.count/3,(a.paper.count+a.marks.count)/3);
assert.ok(a.walls.count>2500&&a.roof.count>100&&a.paper.count>50);
g.player.grounded=false;assert.equal(g.shadowCourtPrompt(),null);g.player.grounded=true;
const phase=g.state.phase,xp=g.state.xp,silver=g.townState.silver,gate=g.getGate(),
  turns=JSON.stringify(d().grottoAngles??d().grottoTurns);
d().tracking='grottoLight';
const menu=()=>interact(g,'聽舊事');
const present=label=>g.document.getElementById('jobChoices').children.find(m=>m.textContent.includes(label));
const settle=(frames=10)=>{for(let i=0;i<frames;i++)g.stepShadowCourt(.1);};
const toSlot=slot=>{const p=g.shadowCourtPad(slot);walk(g,p.x,p.z);};
menu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'grottoShadow');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'合影');
g.choose('演 · 沙渡白鷺');
let r=g.getCourt();assert.equal(r.at,0);
assert.equal(g.camera.yaw,Math.PI);
assert.equal(g.trackedObjective().name,'左位（一紋）');
assert.equal(visible(a.puppets.boat).length,1);
const boat=visible(a.puppets.boat)[0].matrix;
toSlot(1);settle();assert.equal(r.hold,0,'wrong floor slot cannot perform');
assert.notDeepEqual(visible(a.puppets.boat)[0].matrix,boat,'body motion physically moves the scrim shadow');
toSlot(-1);settle(5);assert.ok(r.hold>.44&&r.hold<.60);
g.player.vx=1;settle(1);assert.equal(r.hold,0,'movement breaks the alignment');
g.player.vx=0;settle();
assert.equal(r.at,1);assert.equal(g.trackedObjective().name,'右位（三紋）');
g.finishShadowCourt(r);assert.equal(d().shadowCourtBits,0);
toSlot(1);settle();assert.equal(g.getCourt(),null);
assert.equal(d().shadowCourtBits,1);assert.equal(d().shadowCourtLast,'river');
assert.equal(d().tracking,'grottoLight');
assert.equal(visible(a.puppets.boat).length,1);assert.equal(visible(a.puppets.egret).length,1);
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'grottoShadowRiver');
assert.match(g.journeyLocalTraces('grotto',d()).join(' '),/沙渡白鷺/);
g.document.getElementById('jobDialog').close();walk(g,desk.x,desk.z);menu();g.choose('演 · 擔籮引燈');
r=g.getCourt();toSlot(1);settle();assert.equal(r.at,1);
toSlot(0);settle();assert.equal(d().shadowCourtBits,3);assert.equal(d().shadowCourtLast,'pack');
assert.equal(visible(a.puppets.pack).length,1);assert.equal(visible(a.puppets.lamp).length,1);
g.choose('睇其他舊事'); // Centre pad is within the small desk-open radius.
assert.ok(present('換幕 · 擔籮引燈').disabled);
g.choose('換幕 · 沙渡白鷺');assert.equal(d().shadowCourtLast,'river');
assert.equal(g.state.phase,phase);assert.equal(g.state.xp,xp);assert.equal(g.townState.silver,silver);
assert.equal(g.getGate(),gate);assert.equal(JSON.stringify(d().grottoAngles??d().grottoTurns),turns);
assert.equal(g.loadAdventure(),true);assert.equal(d().shadowCourtBits,3);
assert.equal(d().shadowCourtLast,'river');moveTo(g,desk);menu();g.choose('演 · 擔籮引燈');assert.ok(g.getCourt());
menu();g.choose('收起影偶');assert.equal(g.getCourt(),null);
assert.equal(d().shadowCourtBits,3);
assert.equal(g.restoreWorld({shadowCourtBits:1,shadowCourtLast:'pack'}).shadowCourtLast,'');
assert.equal(g.restoreWorld({shadowCourtBits:6,shadowCourtLast:'river'}).shadowCourtBits,0);
assert.equal(g.restoreWorld({}).shadowCourtLast,'');
moveTo(g,g.safeSpawn(1,26));assert.equal(draws().length,0);
console.log('PASS 梵影紙幕房: existing cave center survives, physically walk-in stone room with camera cutaway, body-driven paper shadows/two plays, actual grounded slots and stillness, permanent replay displays/journal/saves, mirrors and progression unchanged');
