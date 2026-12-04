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
  capture({ ricePressX,ricePressZ,ricePressArt,ricePressDesk,ricePressPad,ricePressPrompt,ricePressState,ricePressStroke,stepRicePress,riceRainAxis,
    getRicePress:()=>ricePressRun, weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
    drawRiceActivity:()=>{ const original=draw, log=[];
      try { draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawRicePress(); }
      finally { draw=original; }
      return log;
    },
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
const desk=g.ricePressDesk,pad=g.ricePressPad,art=g.ricePressArt,d=()=>g.district();
function mainRoad(from,to){
  const sign=to>=from?1:-1;
  for(let z=from;(to-z)*sign>=0;z+=sign)walk(g,g.riceRainAxis(z),z);
}
moveTo(g,g.safeSpawn(g.riceRainAxis(340),340));mainRoad(341,357); // original north/south path remains passable.
mainRoad(356,352);
walk(g,g.ricePressX+2.28,g.ricePressZ+2.51);
walk(g,desk.x,g.ricePressZ+2.67);walk(g,desk.x,desk.z);
assert.ok(g.player.grounded);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'riceRain');
assert.equal(g.nearbyTrailLeads('riceRain',d())[0].key,'ricePress');
d().tracking='ricePress';assert.equal(g.trackedObjective().name,desk.name);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,desk.x,desk.y,desk.z),desk.x,desk.y,desk.z);
assert.ok(cover>.99);
const fulcrumx=g.ricePressX+1.25,fulcrumz=g.ricePressZ+.91;
assert.ok(g.blockedAt(fulcrumx,g.terrainHeight(fulcrumx,fulcrumz),fulcrumz,g.playerBody));
assert.ok(art.base.count>1000&&art.lever.count>0&&art.strike.count>0);
assert.ok(g.drawRiceActivity().some(e=>e.mesh===art.dormant));
g.player.grounded=false;assert.equal(g.ricePressPrompt(),null);g.player.grounded=true;

const initialXP=g.state.xp,initialSilver=g.townState.silver,initialPhase=g.state.phase;
const menu=()=>interact(g,'睇舂米牌');
function toPad(){
  walk(g,desk.x,g.ricePressZ+2.65);
  walk(g,pad.x,pad.z);
}
function toDesk(){
  walk(g,pad.x,g.ricePressZ+2.67);
  walk(g,desk.x,g.ricePressZ+2.67);walk(g,desk.x,desk.z);
}
menu();
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'ricePress');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'踏碓');
g.choose('開工 · 慢拍');
assert.equal(g.trackedObjective().name,pad.name);
assert.match(g.questPrompt()[0],/收工離開/);
toPad();
let q=g.getRicePress();
const countIn=g.ricePressState({time:-.66,rules:{gap:1.32,from:.3,to:.85}});assert.equal(countIn.good,false,"warm-up must not show the gold action cue");
g.stepRicePress(2.68);
assert.equal(q.lastBeat,0,'early actual treadle entry consumes the first beat');
assert.equal(q.score,0);
assert.match(g.questPrompt()[0],/呢拍已踩/);
walk(g,pad.x-1.08,pad.z);g.stepRicePress(.03);
q.time=(1+.55)*q.rules.gap;
assert.ok(g.drawRiceActivity().some(e=>e.mesh===art.strike));
walk(g,pad.x,pad.z);g.stepRicePress(.001);
assert.equal(q.lastBeat,1);assert.equal(q.score,1,'actual swept movement scores when entering during a gold window');
assert.equal(g.ricePressStroke(),false,'can only score once per beat');
const lever=()=>g.drawRiceActivity().find(e=>e.mesh===art.lever).matrix;
const rest=lever();g.advanceFrame(50);g.advanceFrame(40);
assert.notDeepEqual(lever(),rest,'press moves the lever around its modeled fulcrum');
for(let i=2;i<6;i++){
  q.time=(i+.56)*q.rules.gap;
  interact(g,'可以踩');assert.equal(q.score,i);
}
q.time=6*q.rules.gap;g.stepRicePress(.002);
assert.equal(g.getRicePress(),null);
assert.equal(d().ricePressBest.easy,5);assert.equal(d().ricePressPaidDay,d().day);
assert.equal(g.townState.silver,initialSilver+8);
assert.equal(g.state.xp,initialXP);
assert.equal(g.state.phase,initialPhase);
g.document.getElementById('jobDialog').close();
toDesk();menu();g.choose('開工 · 快拍');toPad();q=g.getRicePress();
for(let i=0;i<6;i++){q.time=(i+.57)*q.rules.gap;interact(g,'可以踩');}
q.time=6*q.rules.gap;g.stepRicePress(.002);
assert.equal(d().ricePressBest.quick,6);
assert.equal(g.townState.silver,initialSilver+8,'both speeds share one daily payment');
g.document.getElementById('jobDialog').close();
toDesk();menu();g.choose('開工 · 慢拍');
interact(g,'收工離開');assert.equal(g.getRicePress(),null);
menu();g.choose('開工 · 慢拍');
moveTo(g,g.safeSpawn(g.riceRainAxis(366),366));g.stepRicePress(.05);assert.equal(g.getRicePress(),null);
assert.equal(g.loadAdventure(),true);
assert.deepEqual(d().ricePressBest,{easy:5,quick:6});assert.equal(d().ricePressPaidDay,0);
d().day=1;moveTo(g,desk);menu();g.choose('開工 · 快拍');toPad();q=g.getRicePress();
for(let i=0;i<6;i++){q.time=(i+.55)*q.rules.gap;interact(g,'可以踩');}
q.time=6*q.rules.gap;g.stepRicePress(.002);
assert.equal(d().ricePressPaidDay,1);assert.equal(g.townState.silver,initialSilver+16);

assert.deepEqual(g.restoreWorld({ricePressBest:{easy:7,quick:1,arbitrary:1},ricePressPaidDay:2}).ricePressBest,{quick:1});
assert.equal(g.restoreWorld({}).ricePressPaidDay,-1);
assert.equal(g.restoreWorld({day:0,ricePressPaidDay:2}).ricePressPaidDay,-1);
console.log('PASS 石渠舂米棚: old road and swept treadle route, unique visible gold cue and lever pose, physical step/F gameplay, one stroke per beat, separate slow/quick records, daily pay once, abort and compatible saves');
