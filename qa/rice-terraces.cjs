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
    chapterGuardsCleared, riceCanalPrompt, riceGateway, riceArrival, riceBoard, riceWeir, riceFork, riceHall, riceRegion, riceArt, grainRoadAxis,canCrossWorld,ricePaddySurface: typeof ricePaddySurface==='function'?ricePaddySurface:null, inRiceRegion, outlandRegion, visibleRouteObjective, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
const store=new Map(),g=boot(store,true);
const prompt=(game,point)=>{moveTo(game,point);const a=game.riceCanalPrompt();assert.ok(a,point.name);return a;};
const go=(game,n)=>game.document.getElementById('jobChoices').children[n].click();
function walkTo(game,x,z){
  for(let i=0;i<1200;i++){
    const dx=x-game.player.x,dz=z-game.player.z,d=Math.hypot(dx,dz);
    if(d<.37){game.player.vx=0;game.player.vz=0;return;}
    const v=Math.min(6,d/.04);
    game.player.vx=dx/d*v;game.player.vz=dz/d*v;game.moveActor(game.player,.04,game.playerBody);
  }
  assert.fail('did not reach '+JSON.stringify({x,z,current:[game.player.x,game.player.y,game.player.z]}));
}
prompt(g,g.riceGateway)[1]();go(g,0);
assert.ok(g.inRiceRegion(g.player.x,g.player.z));assert.equal(g.outlandRegion(g.player.x,g.player.z),'rice');
const cropTiles=g.riceArt.crops?.tiles||[],bedTiles=g.riceArt.fieldBeds?.tiles||[];
const scenicTiles=g.riceArt.foothills?.tiles??[];
assert.ok(scenicTiles.length>0&&scenicTiles.length<140,'scenic slopes remain a lightweight visual layer');
assert.equal(g.canCrossWorld(887,126),false,'scenic north slope is not an expanded walking zone');
assert.equal(g.canCrossWorld(1008,151),false,'scenic east slope is not an expanded walking zone');
assert.equal(g.canCrossWorld(g.grainRoadAxis(126),126),true,'existing Grain Road remains walkable');
console.log('PASS rice foothills are visual only; normal Grain Road crossing is preserved');

const count=tiles=>tiles.reduce((total,chunk)=>total+chunk.count,0);
assert.ok(count(cropTiles)>6200&&count(cropTiles)<18500,'need visible but bounded rice crop mesh');
assert.ok(count(bedTiles)>650&&count(bedTiles)<2400,'need geometric shallow paddy plots');
assert.ok(cropTiles.every(tile=>tile.min[0]>920&&tile.max[0]<979),'keep crop geometry off the main path');
assert.equal(g.ricePaddySurface()?.mode,0,'the unsolved paddy is dry');

walkTo(g,g.riceBoard.x,g.riceBoard.z);
prompt(g,g.riceBoard)[1]();go(g,0);
assert.equal(g.state.world.jobs.riceCanal,'learned');
prompt(g,g.riceFork)[1]();
assert.equal(g.state.world.jobs.riceCanal,'learned','out-of-order valve should not open dry channels');
moveTo(g,g.riceBoard);
walkTo(g,g.riceWeir.x,g.riceWeir.z);
prompt(g,g.riceWeir)[1]();
assert.equal(g.state.world.jobs.riceCanal,'east');
assert.equal(g.ricePaddySurface()?.mode,0,'one valve cannot flood the plots');
assert.equal(g.visibleRouteObjective().name,g.riceFork.name);
walkTo(g,g.riceFork.x,g.riceFork.z);
prompt(g,g.riceFork)[1]();
assert.equal(g.state.world.jobs.riceCanal,'flow');
assert.equal(g.ricePaddySurface()?.mode,21,'both valves flood the same plots');
const snapshot=g.snapshot();
assert.ok(snapshot.position[0]<780);
assert.ok(g.inRiceRegion(snapshot.ricePosition[0],snapshot.ricePosition[1]));
const reload=boot(store,true);assert.ok(reload.inRiceRegion(reload.player.x,reload.player.z));assert.equal(reload.state.world.jobs.riceCanal,'flow');
assert.equal(reload.ricePaddySurface()?.mode,21,'saved water stays visible');
walkTo(reload,reload.riceHall.x,reload.riceHall.z);
const silver=reload.townState.silver;
prompt(reload,reload.riceHall)[1]();go(reload,0);
assert.equal(reload.state.world.jobs.riceCanal,'done');assert.equal(reload.townState.silver,silver+36);
assert.equal(reload.riceCanalPrompt(),null);
assert.equal(reload.ricePaddySurface()?.mode,21,'finishing the quest does not drain the fields');
prompt(reload,reload.riceArrival)[1]();assert.ok(reload.player.x<780);
console.log('PASS terrace entry/return, physical ramps, two-valve order/timing, crop water state, saved region bookmark and reward once');
