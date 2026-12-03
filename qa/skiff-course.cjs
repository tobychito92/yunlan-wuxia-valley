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
  setAttribute(key,value) { (this.attrs??={})[key]=value; }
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
    grottoGateway,grottoArrival,grottoTablet,grottoMirrors,grottoBell,grottoBarrier,inGrottoLane,grottoChannel,
    skiffDrillStart,skiffDrillFinish,skiffDrillPierZ,canalChannel,skiffDrillEntryX,skiffDrillExitX,skiffDrillBuoys,skiffDrillBoatPose,beginSkiffDrill,finishSkiffDrill,canTravel, keys,get skiffDrill(){return skiffDrill;},mineSiteData,inMineRegion,mineArt,mineRoadZ,mineLandHeight,mineRegion,mineGateway,mineArrival,mineForeman,mineSwitch,mineKiln,mineRailAt,mineCartState,stepMineCart,dispatchMineCart,waterLevel,inWetTrail,wetTrailAxis,wetTrailRegion,wetTrailHeight,visibleRouteObjective,waterLevel,setAtlasLayer,trailBoard,trailRainEntry,trailCanalEntry,rainArrival,rainGateway,canCrossWorld,outlandRegion,groundAt,canalFerryX,canalFerryZ, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
  return { ...context.probe, get skiffDrill() { return context.probe.skiffDrill; }, get state() { return context.probe.state; }, document, choose, store, advanceFrame, window };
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





const g=boot(new Map(),true);
const doc=id=>g.document.getElementById(id);
moveTo(g,g.skiffDrillStart);
assert.equal(g.district().skiffDrillBest,0);
assert.equal(g.canTravel(),true);
interact(g,'操舵過浮標');g.choose('上船試舵');
assert.equal(g.canTravel(),false);
assert.ok(g.skiffDrill&&g.skiffDrill.phase==='board');
assert.equal(doc('skiffHud').hidden,false);
g.triggerAttack();assert.equal(g.player.attackTimer,0);
for(let i=0;i<30;i++)g.stepPlayer(.032);
assert.equal(g.skiffDrill.phase,'slide');
const boarding=g.snapshot();
assert.deepEqual(boarding.canalPosition.slice(0,2),[g.skiffDrillStart.x,g.skiffDrillStart.z]);
assert.equal(g.player.grounded,true);
assert.ok(Math.abs(g.player.y-(g.skiffDrillBoatPose().y+.538))<.09);
g.controls.jump=true;g.stepPlayer(.032);
assert.equal(g.player.grounded,true);assert.ok(!g.controls.jump);
const silver=g.townState.silver;
for(let i=0;i<650&&g.skiffDrill;i++)g.stepPlayer(.032);
assert.equal(g.skiffDrill,null);assert.equal(g.district().skiffDrillBest,0);
assert.equal(g.townState.silver,silver);
assert.ok(Math.hypot(g.player.x-g.skiffDrillFinish.x,g.player.z-g.skiffDrillFinish.z)<.13);
assert.equal(doc('skiffHud').hidden,true);
assert.equal(g.canTravel(),true);
assert.equal(g.skiffDrillBoatPose().x,g.skiffDrillFinish.x);
moveTo(g,g.skiffDrillStart);
assert.equal(g.beginSkiffDrill(),true);
for(let i=0;i<650&&g.skiffDrill;i++){
  const {lane,steer,buoy}=g.skiffDrill.motion;const target=g.skiffDrillBuoys[buoy];
  g.controls.dx=target?Math.max(-1,Math.min(1,(target.zOff-lane)*.84-steer*.105)):0;
  g.stepPlayer(.032);
}
assert.equal(g.district().skiffDrillBest,4);assert.equal(g.townState.silver,silver);
const saved=g.snapshot();
assert.equal(saved.adventure.world.skiffDrillBest,4);
assert.ok(g.saveAdventure());
moveTo(g,g.skiffDrillStart);g.beginSkiffDrill();
doc('skiffLeave').click();
assert.equal(g.skiffDrill,null);
assert.equal(doc('skiffHud').hidden,true);
assert.ok(Math.hypot(g.player.x-g.skiffDrillStart.x,g.player.z-g.skiffDrillStart.z)<.12);
assert.ok(g.townState.silver===silver&&g.district().skiffDrillBest===4);
console.log('PASS all four slalom gates, zero-hit finish, safe abort/arrival/snapshot, steer and combat lock, no rewards; old skiff ferry independent');
for(const p of [g.skiffDrillStart,g.skiffDrillFinish]){
  const land=g.safeSpawn(p.x,g.skiffDrillPierZ(p.x)+8);
  moveTo(g,land);
  for(let i=0;i<120;i++){
    const distance=Math.hypot(g.player.x-p.x,g.player.z-p.z);
    if(distance<.3)break;
    g.player.vx=(p.x-g.player.x)/distance*4.9;g.player.vz=(p.z-g.player.z)/distance*4.9;
    g.moveActor(g.player,.029,g.playerBody);
  }
  assert.ok(Math.hypot(g.player.x-p.x,g.player.z-p.z)<.41,JSON.stringify({p,land,player:g.player}));
}
console.log('PASS new skiff ramps both physically accessible from the existing dry bank');
