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
  setAttribute() {}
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
  capture({ get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,
    canalGateway,canalArrival,canalDispatch,canalReceipt,canalSeals,jobStage,moveByRoute,district,
    canalMoorings,requestCanalFerry,canalFerryPose,stepCanalFerry,canTravel,canalFerryX,canalFerryZ, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
    collectScroll, saveAdventure, walkY, blockedAt, reachable, nearbyTownInteraction,
    stepPlayer, stepEnemies, stepEscort, earnXp, triggerDodge, triggerAttack, hurtPlayer,
    damageEnemy, triggerQiWave, resetGame, teleportToSpot, temperSteel, collectMaterial,
    useSupply, toggleGuide, craftSupply, learnt, maxJumps, activateSkill, stepCombat, skillReady, skillRank, assignSkill, changeGear, setGuard, pressure, shootArrow, resetPatrols, masteryPoints, releaseGuard, compass: byId('compassHint')
  });
}`);
function boot(store = new Map(), touch = false) {
  const elements = new Map();
  let queued;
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
    performance: { now: () => 100 }, location: { reload() {} }, btoa: s => Buffer.from(s, 'binary').toString('base64'),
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
  let clock = 100;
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
  return { ...context.probe, get state() { return context.probe.state; }, document, choose, store, advanceFrame, window };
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


const g=boot(),[south,north]=g.canalMoorings;
assert.ok(north.z<south.z-35);
for(const [side,point] of [[1,south],[-1,north]]){
  const origin=g.safeSpawn(g.canalFerryX,g.canalFerryZ+side*39.1);
  const walker={...origin,vx:0,vy:0,vz:0,grounded:true};
  for(let i=0;i<450&&Math.abs(walker.z-point.z)>.35;i++){
    walker.vz=-side*4.9;
    g.moveActor(walker,.022,g.playerBody);
    assert.ok(walker.y>1.25,JSON.stringify(walker));
  }
  assert.ok(Math.hypot(walker.x-point.x,walker.z-point.z)<.45,'reachable mooring from dry quay');
}
assert.equal(g.requestCanalFerry(99),false);
assert.equal(g.canalFerryPose().bank,0);
let boat=g.canalFerryPose();
assert.ok(Math.hypot(boat.x-south.x,boat.z-south.z)<4);
moveTo(g,north);
interact(g,'招渡船');
assert.equal(g.canalFerryPose().mode,'summon');
const z=g.player.z;
for(let i=0;i<52;i++)g.stepCanalFerry(.1);
assert.equal(g.canalFerryPose().bank,1);
assert.equal(g.canalFerryPose().mode,'docked');
assert.equal(g.player.z,z,'empty call must not move player');
const coins=g.townState.silver;
interact(g,'搭船過埠');
assert.equal(g.canalFerryPose().mode,'riding');
assert.equal(g.canTravel(),false);
const before=g.player.z;
g.stepCanalFerry(.14);
assert.ok(Math.abs(g.player.z-before)<1.5);
for(let i=0;i<36;i++)g.stepCanalFerry(.115);
boat=g.canalFerryPose();
assert.equal(boat.mode,'riding');
assert.ok(boat.z>north.z+11&&boat.z<south.z-10,JSON.stringify(boat));
assert.ok(Math.abs(g.player.z-boat.z)<.26);
assert.ok(g.player.y>1.1&&g.player.grounded);
assert.ok(Math.abs(g.snapshot().canalPosition[1]-north.z)<.26,'midcross reload returns to safe departure');
for(let i=0;i<57;i++)g.stepCanalFerry(.105);
assert.equal(g.canalFerryPose().bank,0);
assert.equal(g.canalFerryPose().mode,'docked');
assert.equal(g.canTravel(),true);
assert.ok(Math.abs(g.player.z-south.z)<.26);
assert.equal(g.townState.silver,coins);
assert.equal(g.jobStage('canalCargo'),'open');
assert.ok(Math.abs(g.snapshot().canalPosition[1]-south.z)<.26);
const reloaded=boot(g.store,true);
assert.ok(Math.abs(reloaded.player.z-south.z)<.26);
moveTo(reloaded,reloaded.canalMoorings[0]);
interact(reloaded,'搭船過埠');
for(let i=0;i<93;i++)reloaded.stepCanalFerry(.105);
assert.equal(reloaded.canalFerryPose().bank,1);
console.log('PASS real passage interpolation, empty call, two-way ferry, intact quests and deterministic mid-cross save fallback');
