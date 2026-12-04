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
  capture({ danGardenX,danGardenZ,danGardenDesk,danGardenGrowth,danGardenPrompt,danGardenArt,danshaSpine,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
    get state() { return adventure; },get enemies() { return enemies; },get night() { return targetNight; },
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
  return { ...context.probe, get state() { return context.probe.state; }, get enemies() { return context.probe.enemies; }, get night() { return context.probe.night; }, document, choose, store, advanceFrame, tick:ms=>{clock+=ms;}, window };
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
const d=g.district(), garden=g.danGardenDesk;
moveTo(g,g.safeSpawn(g.danshaSpine(-188),-188));
for(let z=-186;z<=g.danGardenZ;z++)walk(g,g.danshaSpine(z),z);
walk(g,garden.x,garden.z);
assert.equal(g.player.grounded,true);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'dansha');
assert.equal(g.nearbyTrailLeads('dansha',d)[0].key,'danshaGarden');
d.tracking='danshaGarden';
assert.match(g.trackedObjective().task,/石暖藥圃/);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,garden.x,garden.y,garden.z),garden.x,garden.y,garden.z);
assert.ok(cover>.99);
const sx=g.danGardenX,sz=g.danGardenZ+2.32;
assert.ok(g.blockedAt(sx,g.terrainHeight(sx,sz),sz,g.playerBody),'stone sides physically block');
assert.ok(g.danGardenArt.base.count>1000);
assert.ok(Object.values(g.danGardenArt).every(mesh=>mesh.count>0));
assert.ok(g.danGardenArt.herbRipe.count>g.danGardenArt.herbGrow.count);
g.player.grounded=false;
assert.equal(g.danGardenPrompt(),null);
g.player.grounded=true;
const beforeStage=g.state.phase,beforeSilver=g.townState.silver,beforeXp=g.state.xp;
const menu=()=>interact(g,'石暖藥圃');
const present=label=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes(label));
const copy=()=>g.document.getElementById('jobCopy').textContent;
menu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'danGarden');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'藏暖');
// Two-day cultivar has a visible intermediate state, persists, and does not change story or heal.
g.state.bag.herb=0;g.state.bag.frost=0;
menu();assert.ok(present('灰土暖種').disabled);
g.choose('種寒泉草');assert.equal(g.danGardenGrowth().remaining,2);
g.player.hp=35;g.player.qi=18;
assert.equal(present('收成'),undefined);
g.choose('歇到下一個清晨');assert.match(copy(),/1 個遊戲日/);
assert.equal(d.day,1);assert.equal(Boolean(g.night),false);assert.equal(g.player.hp,35);assert.equal(g.player.qi,18);
g.choose('歇到下一個清晨');assert.equal(d.day,2);
assert.equal(present('歇到'),undefined);assert.match(copy(),/已熟/);
g.choose('收成入行囊');assert.equal(g.state.bag.frost,3);assert.equal(d.danGardenPlot,null);
assert.equal(g.state.xp,beforeXp);assert.equal(g.townState.silver,beforeSilver);assert.equal(g.state.phase,beforeStage);
g.choose('睇返藥床');g.choose('種止血草');assert.equal(g.danGardenGrowth().remaining,1);
g.choose('歇到下一個清晨');g.choose('收成入行囊');assert.equal(g.state.bag.herb,3);
g.choose('睇返藥床');g.choose('用灰土暖種寒泉草');assert.equal(g.state.bag.herb,2);
assert.equal(g.danGardenGrowth().remaining,1);
assert.deepEqual(d.danGardenPlot,{key:'ash',start:3});assert.equal(g.loadAdventure(),true);
assert.deepEqual(g.district().danGardenPlot,{key:'ash',start:3});
assert.equal(g.danGardenGrowth().remaining,1);moveTo(g,garden);menu();
g.choose('歇到下一個清晨');g.choose('收成入行囊');
assert.equal(g.state.bag.frost,5);assert.equal(g.state.bag.herb,2);
assert.equal(g.district().danGardenPlot,null);
assert.equal(g.restoreWorld({}).danGardenPlot,null);
assert.equal(g.restoreWorld({day:2,danGardenPlot:{key:'cold',start:3}}).danGardenPlot,null);
assert.equal(g.restoreWorld({day:2,danGardenPlot:{key:'fake',start:1}}).danGardenPlot,null);
assert.deepEqual(g.restoreWorld({day:2,danGardenPlot:{key:'cold',start:1,secret:1}}).danGardenPlot,{key:'cold',start:1});
console.log('PASS 石暖藥圃: swept Dansha road approach, solid arched shelter and weather, foliage growth meshes, authored dialogue, three cultivation branches and replays, persisted plots and supplies, no unwanted stat/story changes');
