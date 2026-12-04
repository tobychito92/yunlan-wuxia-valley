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
  capture({saltCargoX,saltCargoZ,saltCargoDesk,saltCargoStock,saltCargoPrompt,saltCargoActive,saltBasinAxis,restoreWorld,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
    get state() { return adventure; }, get enemies() { return enemies; },
    player,townState,trackedObjective,terrainHeight,outlandRegion,district,questPrompt,moveActor,playerBody,loadAdventure,safeSpawn,blockedAt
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
const d=g.district(), desk=g.saltCargoDesk;
const roadX=1438,roadZ=g.saltBasinAxis(roadX)+4;
moveTo(g,g.safeSpawn(roadX,roadZ));
assert.equal(g.outlandRegion(g.player.x,g.player.z),'saltBasin');
for(let x=1440;x<g.saltCargoX;x+=2)walk(g,x,g.saltBasinAxis(x)+4);
walk(g,g.saltCargoX,g.saltBasinAxis(g.saltCargoX)+4);
walk(g,desk.x,desk.z);
assert.equal(g.player.grounded,true);
assert.equal(g.nearbyTrailLeads('saltBasin',d)[0].key,'saltBasinCargo');
d.tracking='saltBasinCargo';
assert.equal(g.trackedObjective().name,desk.name);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,desk.x,desk.y,desk.z),desk.x,desk.y,desk.z);
assert.ok(cover>.99,'stock bay blocks rain');
const postx=g.saltCargoX-3.28,postz=g.saltCargoZ-1.78;
assert.ok(g.blockedAt(postx,g.terrainHeight(postx,postz),postz,g.playerBody),'timber posts physically block the player');
g.player.grounded=false;
assert.equal(g.saltCargoPrompt(),null);
g.player.grounded=true;
const silver=g.townState.silver, xp=g.state.xp;
assert.equal(d.saltCargoDay,-1);
const menu=()=>interact(g,'青篷鹽棧');
const present=label=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes(label));
const copy=()=>g.document.getElementById('jobCopy').textContent;
const pair=(a,b)=>{
  g.choose('放上 '+g.saltCargoStock[a].name);
  assert.equal(present(g.saltCargoStock[a].name).disabled,true);
  g.choose('放上 '+g.saltCargoStock[b].name);
  assert.equal(present('過秤封箱').disabled,false);
  g.choose('過秤封箱');
};
menu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'saltCargo');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'驗貨');
g.choose('接今日貨單');
assert.equal(present('過秤封箱').disabled,true,'no packing before two sacks');
pair(1,2);assert.match(copy(),/只要乾貨/);assert.equal(d.saltCargoDay,-1);
pair(0,2);assert.match(copy(),/秤得 6 斤/);
assert.equal(g.townState.silver,silver);
pair(0,3);assert.match(copy(),/貨箱已封/);
assert.deepEqual(d.saltCargoBests,{clinic:2});
assert.equal(d.saltCargoDay,0);
assert.equal(g.townState.silver,silver+14);assert.equal(g.state.xp,xp+10);
g.choose('再睇貨簿');assert.equal(present('接今日貨單'),undefined);
g.choose('演練 · 青湖藥舖');g.choose('放上 白繩細鹽');g.choose('卸袋重揀');
assert.equal(g.saltCargoActive().picks.length,0);
pair(0,3);assert.equal(d.saltCargoBests.clinic,0,'zero mistakes records as a valid best');
assert.equal(g.townState.silver,silver+14,'practice cannot farm daily payment');
d.day=1;g.choose('再睇貨簿');g.choose('接今日貨單');assert.match(copy(),/染缸/);
pair(0,3);assert.match(copy(),/欠微潮/);pair(1,2);
assert.equal(d.saltCargoBests.dye,1);assert.equal(d.saltCargoDay,1);
d.day=2;g.choose('再睇貨簿');g.choose('接今日貨單');assert.match(copy(),/共 5 斤/);pair(0,1);
assert.equal(d.saltCargoBests.inn,0);assert.equal(d.saltCargoDay,2);
assert.equal(g.townState.silver,silver+42);assert.equal(g.state.xp,xp+30);
g.choose('再睇貨簿');g.choose('演練 · 青湖藥舖');g.choose('放上 白繩細鹽');
d.day=3;assert.equal(g.saltCargoActive(),null,'yesterday draft expires');
assert.equal(g.loadAdventure(),true);
assert.deepEqual(g.district().saltCargoBests,{clinic:0,dye:1,inn:0});
assert.equal(g.district().saltCargoDay,2);
assert.deepEqual(g.restoreWorld({}).saltCargoBests,{});
assert.deepEqual(g.restoreWorld({day:1,saltCargoDay:2,saltCargoBests:{clinic:0,dye:-2,inn:1.2,arbitrary:99}}).saltCargoBests,{clinic:0});
assert.equal(g.restoreWorld({day:1,saltCargoDay:2}).saltCargoDay,-1);
console.log('PASS 青篷鹽棧: walk-in dry road, atlas/guide objective, solid/rain-cover geometry, themed touch menu, unique weight/moisture decisions, daily rotating payouts, replay records and save guards');
