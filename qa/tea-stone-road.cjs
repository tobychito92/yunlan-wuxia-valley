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
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,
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








const g=boot(),q=g.getTeaStone();
const walk=(to,limit=1400)=>{
  let tick=0,air=0,r=new Set();
  while(Math.hypot(g.player.x-to.x,g.player.z-to.z)>.28&&tick++<limit){
    const d=Math.hypot(g.player.x-to.x,g.player.z-to.z),old=g.player.y;
    g.player.vx=(to.x-g.player.x)/d*6.4;g.player.vz=(to.z-g.player.z)/d*6.4;
    g.moveActor(g.player,.031,g.playerBody);r.add(g.outlandRegion(g.player.x,g.player.z));
    assert.ok(Math.abs(g.player.y-old)<.26,JSON.stringify([g.player.x,g.player.y,g.player.z,to]));
    if(!g.player.grounded)air++;
  }
  assert.ok(tick<limit,JSON.stringify([to,g.player.x,g.player.y,g.player.z]));
  assert.ok(air<65,JSON.stringify([air,to]));
  return r;
};
moveTo(g,q.teaRidge);walk(q.tea);
interact(g,'峽徑');g.choose('步行去石林');
assert.equal(g.district().tracking,'teaStoneNorth');
const guide=(direction)=>{
  const region=direction===1?'tea':'stone',target=direction===1?'stone':'tea';
  const bins=new Set([region]);
  let ticks=0,hang=0;
  while(g.outlandRegion(g.player.x,g.player.z)!==target&&ticks++<1700){
    const p=g.visibleRouteObjective();assert.ok(p?.teaStoneLeg,JSON.stringify([p,g.player.x,g.player.z]));
    const dx=p.x-g.player.x,dz=p.z-g.player.z,len=Math.hypot(dx,dz);
    const ax=g.player.x,az=g.player.z;
    g.player.vx=6.4*dx/Math.max(.12,len);g.player.vz=6.4*dz/Math.max(.12,len);
    g.moveActor(g.player,.030,g.playerBody);bins.add(g.outlandRegion(g.player.x,g.player.z));
    const d=Math.hypot(g.player.x-ax,g.player.z-az);
    hang=d<.04?hang+1:0;
    assert.ok(hang<55,JSON.stringify([p,g.player.x,g.player.y,g.player.z]));
  }
  assert.ok(ticks<1700);
  assert.deepEqual([...bins],[region,'teaStone',target]);return ticks;
};
const up=guide(1);walk(q.stone);interact(g,'峽徑');g.choose('步行返茶馬');
const down=guide(-1);
assert.equal(g.district().tracking,'teaStoneSouth');
walk(q.teaRidge);
console.log('PASS physically followed real compass across new Tea–Stone route both ways, including old Teahill approach and both mouth signs',{up,down});
moveTo(g,q.board);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/北往石林/);
g.renderWorldGuide();assert.equal(g.district().tracking,'teaStoneSouth');
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/茶石峽徑/);
const p=[g.player.x,g.player.z],record=g.snapshot();assert.deepEqual(record.teaStonePosition.slice(0,2),p);
assert.deepEqual(record.position.slice(0,2),[g.getPine().gate.x,g.getPine().gate.z]);
assert.ok(g.saveAdventure());moveTo(g,q.tea);assert.ok(g.loadAdventure());assert.deepEqual([g.player.x,g.player.z],p);
assert.ok(g.visibleRouteObjective().teaStoneLeg);
for(const where of ['tea','stone']){
 moveTo(g,q[where]);g.district().tracking=where==='tea'?'stoneEcho':'teaRoad';
 assert.ok(g.visibleRouteObjective().teaStoneLeg,where+' neighboring journal tracking follows actual path');
}
assert.equal(g.canCrossWorld(956,-132),false);
assert.equal(g.canCrossWorld(908,-133),false);
let dry=0;
for(let x=916;x<=948;x+=8)for(let z=-154;z<=-114;z+=8){
  assert.equal(g.outlandRegion(x,z),'teaStone');assert.ok(g.terrainHeight(x,z)>g.waterLevel+.2);
  moveTo(g,{x,y:g.terrainHeight(x,z),z});
  // The east-bank skill course may break a straight line, but must not isolate land.
  const route=x>=948&&z>=-138&&z<=-122?
    [{x,z:-117.7},{x:q.axis(-117.7),z:-117.7},{x:q.axis(z),z}]:
    [{x:q.axis(z),z}];
  for(const point of route)walk(point,390);
  for(const point of [...route.slice(0,-1).reverse(),{x,z}])walk(point,390);
  dry++;
}
console.log('PASS new local atlas, legacy and present save positions, contact from existing journal missions, boundary retained and area proxy',{cells:dry,area:dry*64});
// The decorated doorway is playable in both directions, not scenery that blocks the route.
const gz=-165.8,gx=q.axis(gz);
const gy=g.terrainHeight(gx,gz);
assert.ok(!g.blockedAt(gx,gy+.10,gz,g.playerBody,false),'center open on foot');
assert.ok(g.blockedAt(gx+3.58,g.terrainHeight(gx+3.58,gz)+.1,gz,g.playerBody,false),'stone pier has real collision');
const a={x:gx,y:g.walkY(gx,gz+4),z:gz+4};
const b={x:gx,y:g.walkY(gx,gz-4),z:gz-4};
moveTo(g,a);walk(b);walk(a);
for(const direction of [-1,1]){
  moveTo(g,direction<0?a:b);g.player.grounded=false;g.player.vy=8.1;
  let peak=g.player.y;
  for(let i=0;i<65;i++){
    g.player.vx=0;g.player.vz=direction*6.7;g.moveActor(g.player,.028,g.playerBody);
    peak=Math.max(g.player.y,peak);
  }
  assert.ok(direction*(g.player.z-gz)>3&&peak>gy+.8&&g.player.grounded,'jump crosses and lands without hitting the lintel');
}
moveTo(g,q.stone);
const unchanged=[g.player.x,g.player.z,g.district().tracking,g.jobStage('stoneEcho')];
interact(g,'峽徑');g.choose('讀石門碑刻');
assert.match(g.document.getElementById('jobCopy').textContent,/清聲探路.*厚聲定步.*遠聲尋門/);
g.choose('唔改而家追蹤');
assert.deepEqual([g.player.x,g.player.z,g.district().tracking,g.jobStage('stoneEcho')],unchanged);
interact(g,'峽徑');g.choose('讀石門碑刻');g.choose('追蹤石林回音碑');
assert.equal(g.district().tracking,'stoneEcho');
assert.equal(g.jobStage('stoneEcho'),'open');
assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());assert.equal(g.district().tracking,'stoneEcho');
console.log('PASS Stone Forest gate blocks piers, not walkers or jumps; stele only changes tracking when asked, without starting the quest');
