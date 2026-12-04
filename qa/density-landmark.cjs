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
  capture({springStation,springPlaques,springPavilionPrompt,restoreWorld,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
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
const [pine,brass,cinnabar]=g.springPlaques,station=g.springStation;
const startedPhase=g.state.phase;
g.district().tracking='main';
moveTo(g,{...g.safeSpawn(17,85)});
walk(g,25,85);
assert.equal(g.player.grounded,true);
assert.equal(g.nearbyTrailLeads('',g.district())[0].key,'springPavilion');
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,station.x,station.y,station.z),station.x,station.y,station.z);
assert.ok(cover>.99,'the pavilion roof should block weather');
assert.equal(g.blockedAt(23.12,g.terrainHeight(23.12,83.64),83.64,g.playerBody),true,'columns must collide');
g.player.grounded=false;assert.equal(g.springPavilionPrompt(),null);
g.player.grounded=true;
const patrol=g.enemies.find(e=>e.kind!=='tutorial'&&e.alive);
assert.ok(patrol);
const former={x:patrol.x,y:patrol.y,z:patrol.z,state:patrol.state};
Object.assign(patrol,{x:station.x+.4,y:station.y,z:station.z,state:'attack'});
assert.equal(g.springPavilionPrompt(),null,'enemy combat disables the prompt');
Object.assign(patrol,former);

function stationMenu(){
  interact(g,'聽泉驛亭');
  assert.equal(g.document.getElementById('jobDialog')['data-kind'],'springPavilion');
  assert.equal(g.document.getElementById('jobRouteStamp').textContent,'三印');
}
function stamp(target,n,ordered=true){
  interact(g,'讀'+target.name);
  if(!ordered){
    assert.equal(g.document.getElementById('jobChoices').children.length,0,'out-of-order plaque cannot mark');
    g.document.getElementById('jobDialog').close();
  }else g.choose('蓋下第 '+n+' 印');
}
const silver=g.townState.silver,xp=g.state.xp;
stationMenu();
g.choose('走松風線');
assert.equal(g.trackedObjective().name,pine.name);
walk(g,29.0,85);walk(g,brass.x,brass.z);stamp(brass,0,false);
walk(g,29.0,82.5);walk(g,29,79.1);walk(g,pine.x,pine.z);stamp(pine,1);
walk(g,29.0,82.5);walk(g,brass.x,brass.z);stamp(brass,2);
walk(g,29,89.2);walk(g,cinnabar.x,cinnabar.z);stamp(cinnabar,3);
assert.match(g.trackedObjective().task,/三印/);
walk(g,25,85);stationMenu();g.tick(18600);g.choose('交簿記時');
assert.equal(g.district().springPostBests.pine,18.6);
assert.equal(g.state.xp,xp+12);
assert.equal(g.townState.silver,silver+12);
assert.equal(g.district().tracking,'main');
assert.equal(g.state.phase,startedPhase);
g.choose('翻看巡印簿');g.choose('走泉影線');
walk(g,cinnabar.x,cinnabar.z);stamp(cinnabar,1);
walk(g,29,89.2);walk(g,brass.x,brass.z);stamp(brass,2);
walk(g,29,82.5);walk(g,29,79.1);walk(g,pine.x,pine.z);stamp(pine,3);
walk(g,29,79.1);walk(g,29,82.5);walk(g,29,85);walk(g,25,85);stationMenu();g.tick(19900);g.choose('交簿記時');
assert.equal(g.district().springPostBests.spring,19.9);
assert.equal(g.townState.silver,silver+24);
g.choose('翻看巡印簿');g.choose('走泉影線');
walk(g,cinnabar.x,cinnabar.z);stamp(cinnabar,1);
walk(g,29,89.2);walk(g,brass.x,brass.z);stamp(brass,2);
walk(g,29,82.5);walk(g,29,79.1);walk(g,pine.x,pine.z);stamp(pine,3);
walk(g,29,79.1);walk(g,29,82.5);walk(g,29,85);walk(g,25,85);stationMenu();g.tick(16100);g.choose('交簿記時');
assert.equal(g.district().springPostBests.spring,16.1);
assert.equal(g.townState.silver,silver+24,'repeats update best time but cannot farm silver');
g.choose('翻看巡印簿');g.choose('走松風線');stationMenu();g.choose('收起路簿');
assert.equal(g.district().tracking,'main');
assert.equal(g.district().springPostBests.pine,18.6);
assert.deepEqual(g.restoreWorld({springPostBests:{pine:123.456,spring:-2,arbitrary:12}}).springPostBests,{pine:123.5});
assert.deepEqual(g.restoreWorld({}).springPostBests,{});
assert.equal(g.loadAdventure(),true);
assert.deepEqual(g.district().springPostBests,{pine:18.6,spring:16.1});
console.log('PASS 聽泉驛亭: ground approaches and both physical circuits, order, weather/solid columns, dialogue, touch-mode, combat/airborne gating, one-time awards, replay bests and save compatibility');
