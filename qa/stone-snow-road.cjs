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
    chapterGuardsCleared, currentObjective, trackedObjective,updateHud,
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,getSnow:()=>({stone:snowStepStone,frost:snowStepFrost,board:snowStepBoard,axis:snowStepAxis,fallback:stoneGateway}),
    groundAt,getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
    renderWorldGuide, getPine:()=>({west:pineWest,east:pineEast,board:pineBoard,drop:pineCourierDrop,inn:teaInn,south:pineSouth,north:pineNorth,approach:pineApproach,track:pineTrack,gate:teaGateway}),outlandRegion,canCrossWorld,visibleRouteObjective,setAtlasLayer, introTarget, introTargetFlex:()=>typeof introTargetFlex==="function"?introTargetFlex():0,introPostArt:()=>typeof introTargetPost==="object"?introTargetPost.count:0,
    canalGateway,canalArrival,canalDispatch,canalReceipt,canalSeals,jobStage,moveByRoute,district,teaStoneObjective,getTeaStone:()=>({tea:teaStoneTea,stone:teaStoneStone,board:teaStoneBoard,stops:teaStoneStops,axis:teaStoneAxis,teaRidge,stoneClue}),
    cityNpcs,townAppearances,crowdMotion,portTradePose,canalChannel, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
  return { ...context.probe, get state() { return context.probe.state; }, get enemies() { return context.probe.enemies; }, document, choose, store, advanceFrame, window };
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









const g=boot(),q=g.getSnow(),el=id=>g.document.getElementById(id);
function walk(p,limit=710){
  for(let i=0;i<limit;i++){
    const dx=p.x-g.player.x,dz=p.z-g.player.z,d=Math.hypot(dx,dz);
    if(d<.23)return true;
    g.player.vx=6.4*dx/d;g.player.vz=6.4*dz/d;const y=g.player.y;
    g.moveActor(g.player,.029,g.playerBody);
    assert.ok(Number.isFinite(g.player.y)&&Math.abs(g.player.y-y)<.32);
  }
  return false;
}
function guide(direction){
  const region=direction===1?'stone':'frost',target=direction===1?'frost':'stone';
  const seen=new Set([region]);let ticks=0,hang=0;
  while(g.outlandRegion(g.player.x,g.player.z)!==target&&ticks++<1800){
    const p=g.visibleRouteObjective();assert.ok(p?.snowStepLeg,JSON.stringify([p,g.player.x,g.player.z]));
    const dx=p.x-g.player.x,dz=p.z-g.player.z,len=Math.hypot(dx,dz),x=g.player.x,z=g.player.z;
    g.player.vx=6.4*dx/Math.max(.1,len);g.player.vz=6.4*dz/Math.max(.1,len);
    g.moveActor(g.player,.030,g.playerBody);seen.add(g.outlandRegion(g.player.x,g.player.z));
    hang=Math.hypot(g.player.x-x,g.player.z-z)<.035?hang+1:0;
    assert.ok(hang<50,JSON.stringify([p,g.player.x,g.player.y,g.player.z]));
  }
  assert.ok(ticks<1800);assert.deepEqual([...seen],[region,'snowStep',target]);return ticks;
}
moveTo(g,q.stone);interact(g,'霜脊古道');g.choose('步行上白雪');
assert.equal(g.district().tracking,'snowStepNorth');const north=guide(1);assert.ok(walk(q.frost));
interact(g,'霜脊古道');g.choose('步行返石林');
assert.equal(g.district().tracking,'snowStepSouth');const south=guide(-1);
console.log('PASS real north/south compass across continuous stone–snow seams',{north,south});
moveTo(g,q.board);
g.setAtlasLayer(false);assert.match(el('mapNote').textContent,/只作步行指引/);
g.renderWorldGuide();assert.equal(g.district().tracking,'snowStepSouth');
g.setAtlasLayer(true);assert.match(el('mapOverviewHere').textContent,/霜脊古道/);
const at=[g.player.x,g.player.z],book=g.snapshot();
assert.deepEqual(book.snowStepPosition.slice(0,2),at);assert.deepEqual(book.position.slice(0,2),[q.fallback.x,q.fallback.z]);
assert.ok(g.saveAdventure());moveTo(g,q.stone);assert.ok(g.loadAdventure());assert.deepEqual([g.player.x,g.player.z],at);
for(const [gate,track] of [[q.stone,'frostPass'],[q.frost,'stoneEcho']]){
 moveTo(g,gate);g.district().tracking=track;assert.ok(g.visibleRouteObjective().snowStepLeg);
}
assert.equal(g.canCrossWorld(908,-323),false);assert.equal(g.canCrossWorld(965,-323),false);
let dry=0;
for(let x=916;x<=956;x+=8)for(let z=-358;z<=-294;z+=8){
  const p={x,y:g.terrainHeight(x,z),z},axis={x:q.axis(z),z};
  assert.equal(g.outlandRegion(x,z),'snowStep');assert.ok(p.y>g.waterLevel+.2);
  let linked=false;
  for(const dz of [0,2.3,-2.3,4.0,-4.0]){
    moveTo(g,p);
    const route=dz?[{x,z:z+dz},{x:q.axis(z+dz),z:z+dz},axis]:[axis];
    if(route.every(t=>walk(t,226))&&[...route.slice(0,-1).reverse(),p].every(t=>walk(t,240))){linked=true;break;}
  }
  assert.ok(linked,JSON.stringify({p,axis,x:g.player.x,z:g.player.z}));
  dry++;
}
console.log('PASS local/overland charts, preserved story and quest tracking, exact saves and old fallback, total connected dry sampling',{cells:dry,area:dry*64});
