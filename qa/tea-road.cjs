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
    chapterGuardsCleared, teaRoadPrompt, stepTeaSprint: typeof stepTeaSprint==='function'?stepTeaSprint:null, teaGateway, teaArrival, teaSign, teaRidge, teaGardens, teaInn, teaGround, terrainHeight, inTeaRegion, canCrossWorld, visibleRouteObjective, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
const assertTea=(game)=>{
  assert.ok(game.player.x>840&&game.inTeaRegion(game.player.x,game.player.z));
  assert.ok(Number.isFinite(game.terrainHeight(game.player.x,game.player.z)));
};
const prompt=(game,at)=>{moveTo(game,at);const a=game.teaRoadPrompt();assert.ok(a,at.name);return a;};
const pick=(game,n)=>game.document.getElementById('jobChoices').children[n].click();
const walkTo=(g,x,z)=>{
  for(let i=0;i<1000;i++){
    const dx=x-g.player.x,dz=z-g.player.z,d=Math.hypot(dx,dz);
    if(d<.38){g.player.vx=g.player.vz=0;return;}
    const v=Math.min(7,d/.04);
    g.player.vx=dx/d*v;g.player.vz=dz/d*v;g.moveActor(g.player,.04,g.playerBody);
  }
  assert.fail('cannot walk to '+JSON.stringify({x,z,player:[g.player.x,g.player.y,g.player.z]}));
};
for(const branch of ['ridge','gardens']){
  const store=new Map(),g=boot(store,true);
  const original=g.player.x;
  prompt(g,g.teaGateway)[1]();pick(g,0);assertTea(g);
  const packing=g.teaGround.packing;
  assert.ok(packing,'the real trail model includes a caravan packing shelter');
  const artistVerts=packing.mesh.tiles.reduce((n,chunk)=>n+chunk.count,0);
  assert.ok(artistVerts>5600&&artistVerts<24000,'detailed but bounded geometry');
  assert.ok(packing.mesh.tiles.every(tile=>tile.min[0]>978&&tile.max[0]<997),'new model stays away from both trails');
  const {x:counterX,z:counterZ}=packing.counter;
  assert.ok(g.blockedAt(counterX,g.terrainHeight(counterX,counterZ),counterZ,g.playerBody),
    'the visible packing counter is a real obstacle');
  assert.equal(g.blockedAt(974,g.terrainHeight(974,-73),-73,g.playerBody),false,'existing courier finish remains unblocked');

  const x=g.player.x,z=g.player.z;
  g.player.vx=5;g.moveActor(g.player,.1,g.playerBody);
  assert.ok(g.player.x>x&&g.player.x>840,'new engine coordinates must accept walk, not just teleport');
  prompt(g,g.teaSign)[1]();pick(g,branch==='ridge'?0:1);
  assert.equal(g.state.world.jobs.teaRoad,branch);
  assert.equal(g.visibleRouteObjective().name,(branch==='ridge'?g.teaRidge:g.teaGardens).name);
  for(const [x,z] of (branch==='ridge'?[[901,-69],[931,-79]]:[[905,-39],[933,-21]]))walkTo(g,x,z);
  assert.ok(Math.hypot(g.player.x-(branch==='ridge'?931:933),g.player.z-(branch==='ridge'?-79:-21))<.40);

  moveTo(g,branch==='ridge'?g.teaGardens:g.teaRidge);assert.equal(g.teaRoadPrompt(),null,'other route should not stamp');
  prompt(g,branch==='ridge'?g.teaRidge:g.teaGardens)[1]();
  assert.equal(g.state.world.jobs.teaRoad,'deliver');
  const snapshot=g.snapshot();
  assert.ok(snapshot.position[0]<780,'older build receives an in-bounds fallback');
  assert.ok(g.inTeaRegion(snapshot.teaPosition[0],snapshot.teaPosition[1]),'new build restores exact region bookmark');
  const reload=boot(store,true);assertTea(reload);assert.equal(reload.state.world.jobs.teaRoad,'deliver');
  const silver=reload.townState.silver;
  prompt(reload,reload.teaInn)[1]();pick(reload,0);
  assert.equal(reload.state.world.jobs.teaRoad,'done');assert.equal(reload.townState.silver,silver+32);
  prompt(reload,reload.teaInn)[1]();assert.equal(reload.townState.silver,silver+32,'rest stop is not a reward repeat');
  const stamp=branch==='ridge'?reload.teaRidge:reload.teaGardens;
  const wrong=branch==='ridge'?reload.teaGardens:reload.teaRidge;
  prompt(reload,reload.teaSign)[1]();pick(reload,branch==='ridge'?0:1);
  assert.equal(reload.visibleRouteObjective().name,stamp.name);
  const from=reload.teaSign, arrive=reload.teaInn;
  moveTo(reload,wrong);reload.stepTeaSprint(.4);
  assert.equal(reload.visibleRouteObjective().name,stamp.name,'other marker cannot satisfy the timed run');
  moveTo(reload,from);
  for(const [x,z] of (branch==='ridge'?[[901,-69],[931,-79]]:[[905,-39],[933,-21]]))walkTo(reload,x,z);
  reload.stepTeaSprint(8.2);
  assert.equal(reload.visibleRouteObjective().name,arrive.name);
  walkTo(reload,arrive.x,arrive.z);reload.stepTeaSprint(6.5);
  assert.equal(reload.state.world.teaSprintBests[branch],15100);
  assert.equal(reload.townState.silver,silver+32,'no repeat money from a time record');
  const another=boot(store,true);
  assert.equal(another.state.world.teaSprintBests[branch],15100);
  assert.doesNotMatch(another.visibleRouteObjective().task,/急腳.*秒/,'cover marker active run is not persisted');
  prompt(reload,reload.teaSign)[1]();pick(reload,0);
  reload.stepTeaSprint(42);
  assert.doesNotMatch(reload.visibleRouteObjective().task,/急腳.*秒/,'timeout clears the compass timer');
  assert.equal(reload.state.world.teaSprintBests[branch],15100,'timeouts cannot overwrite a success');
  prompt(reload,reload.teaSign)[1]();pick(reload,0);
  prompt(reload,reload.teaSign)[1]();pick(reload,1);
  assert.doesNotMatch(reload.visibleRouteObjective().task,/急腳.*秒/,'explicit cancel stops only the attempt');
  console.log('PASS courier',branch,'chosen waypoint, walk to inn, record reload, timeout/cancel and no repeat silver');

  prompt(reload,reload.teaArrival)[1]();
  assert.ok(reload.player.x<780);assert.equal(reload.state.world.jobs.teaRoad,'done');
  assert.equal(reload.canCrossWorld(849,z),true,'East Road now connects the original western gate by foot');
  assert.equal(reload.canCrossWorld(849,z-25),false,'adjacent land outside the marked connector remains blocked');
  assert.equal(reload.canCrossWorld(901,-59),true);
  assert.equal(reload.canCrossWorld(998,-59),false);
}
console.log('PASS tea-ridge slice: travel in/out, walk beyond old bounds, branch choice, once-only reward and save/reload');
