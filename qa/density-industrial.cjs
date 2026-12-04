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
  capture({ mineFoundryX,mineFoundryZ,mineFoundryArt,mineFoundryScale,mineFoundryFire,mineFoundryPrompt,fireMineFoundry,mineRoadZ,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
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

const g=boot(new Map(),true);
g.state.tutorial.step=5;
const scale=g.mineFoundryScale,fire=g.mineFoundryFire,d=()=>g.district(), mats=()=>g.state.economy.materials;
g.state.bag.ore=3;mats().copper=5;mats().stone=3;g.townState.silver=40;
moveTo(g,g.safeSpawn(-990,g.mineRoadZ(-990)));
for(let x=-992;x>-1004;x--)walk(g,x,g.mineRoadZ(x));
walk(g,scale.x,g.mineRoadZ(scale.x)-.25);
walk(g,scale.x,scale.z);
assert.equal(g.player.grounded,true);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'mine');
assert.equal(g.nearbyTrailLeads('mine',d())[0].key,'mineFoundry');
d().tracking='mineFoundry';
assert.equal(g.trackedObjective().name,scale.name);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,scale.x,scale.y,scale.z),scale.x,scale.y,scale.z);
assert.ok(cover>.99);
const stackx=g.mineFoundryX-2.57,stackz=g.mineFoundryZ-.65;
assert.ok(g.blockedAt(stackx,g.terrainHeight(stackx,stackz),stackz,g.playerBody));
assert.ok(g.mineFoundryArt.base.count>1000);
assert.ok(g.mineFoundryArt.ember.count>0);
g.player.grounded=false;
assert.equal(g.mineFoundryPrompt(),null);
g.player.grounded=true;

const xp=g.state.xp,phase=g.state.phase;
const stock=()=>[g.state.bag.ore,mats().copper,mats().stone,g.townState.silver];
const present=label=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes(label));
const scaleMenu=()=>interact(g,'配料秤');
const fireMenu=()=>interact(g,'回爐火口');
const walkScale=()=>walk(g,scale.x,scale.z);
const walkFire=()=>walk(g,fire.x,fire.z);
scaleMenu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'mineFoundry');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'回爐');
g.choose('排單 · 拆收赤銅');
assert.equal(g.trackedObjective().name,fire.name);
assert.equal(d().mineFoundryPlan,'salvage');
assert.deepEqual(stock(),[3,5,3,40]);
g.fireMineFoundry();assert.deepEqual(stock(),[3,5,3,40],'cannot skip by firing at the scale');
g.choose('排單 · 重聚玄鐵');assert.equal(d().mineFoundryPlan,'refine');
walkFire();fireMenu();g.choose('取消排單');assert.equal(d().mineFoundryPlan,'');
assert.deepEqual(stock(),[3,5,3,40],'staging, switching and cancelling never debits material');
walkScale();scaleMenu();g.choose('排單 · 拆收赤銅');
assert.equal(g.loadAdventure(),true);
assert.equal(d().mineFoundryPlan,'salvage');
assert.deepEqual(stock(),[3,5,3,40],'legacy save machinery persists the plan without escrow damage');
// Save restores a safe spawn, so reposition to the known interaction point and walk to the other work station.
moveTo(g,scale);walkFire();fireMenu();g.choose('確認開爐');assert.deepEqual(stock(),[2,7,3,32]);
g.fireMineFoundry();assert.deepEqual(stock(),[2,7,3,32],'confirmed recipe must never double grant');
walkScale();scaleMenu();g.choose('排單 · 重聚玄鐵');
walkFire();fireMenu();g.choose('確認開爐');assert.deepEqual(stock(),[3,4,3,20]);
walkScale();scaleMenu();g.choose('排單 · 壓磨刀石');
walkFire();fireMenu();g.choose('確認開爐');assert.deepEqual(stock(),[3,3,5,15]);
walkScale();scaleMenu();g.choose('排單 · 回收石芯');
walkFire();fireMenu();g.choose('確認開爐');assert.deepEqual(stock(),[3,4,2,11]);
walkScale();scaleMenu();g.choose('排單 · 拆收赤銅');
g.townState.silver=0;walkFire();fireMenu();
assert.equal(present('確認開爐').disabled,true,'must recheck money at the fire');
g.fireMineFoundry();assert.deepEqual(stock(),[3,4,2,0]);
g.choose('取消排單');assert.equal(d().mineFoundryPlan,'');
assert.equal(g.state.phase,phase);
assert.equal(g.state.xp,xp);
assert.equal(g.restoreWorld({}).mineFoundryPlan,'');
assert.equal(g.restoreWorld({mineFoundryPlan:'fake'}).mineFoundryPlan,'');
assert.equal(g.restoreWorld({mineFoundryPlan:'refine'}).mineFoundryPlan,'refine');
console.log('PASS 青砂回爐場: walk-in mine road and both work spots, solid kiln/cover geometry, native touch dialogue, persistent reversible plans, atomic costs and outputs, no double or remote grant, unchanged story and legacy saves');
