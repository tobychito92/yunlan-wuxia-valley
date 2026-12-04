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
    groundAt,getNewRoad:()=>({north:riceRainRice,south:riceRainRain,mid:riceRainBoard,axis:riceRainAxis,riceGateway,rainGateway,grainTeaEntry,trailRainEntry}),getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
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









const g=boot(),q=g.getNewRoad(),el=id=>g.document.getElementById(id);
function go(p,limit=970,maxY=.32){
 for(let j=0;j<limit;j++){
  const dx=p.x-g.player.x,dz=p.z-g.player.z,l=Math.hypot(dx,dz),y=g.player.y;
  if(l<.21)return true;
  g.player.vx=6.2*dx/l;g.player.vz=6.2*dz/l;
  g.moveActor(g.player,.03,g.playerBody);
  if(!Number.isFinite(g.player.y)||Math.abs(g.player.y-y)>maxY)return false;
 }
 return false;
}
function guided(direction){
 const initial=direction>0?'rice':'rain',target=direction>0?'rain':'rice';
 const all=new Set([initial]);let n=0,worst=0;
 for(;n<1430&&g.outlandRegion(g.player.x,g.player.z)!==target;n++){
  const p=g.visibleRouteObjective();assert.ok(p?.riceRainLeg,JSON.stringify([p,g.player.x,g.player.z]));
  const x=p.x-g.player.x,z=p.z-g.player.z,l=Math.max(.1,Math.hypot(x,z)),y=g.player.y;
  g.player.vx=6.25*x/l;g.player.vz=6.25*z/l;
  g.moveActor(g.player,.029,g.playerBody);all.add(g.outlandRegion(g.player.x,g.player.z));worst=Math.max(worst,Math.abs(g.player.y-y));
 }
 assert.ok(n<1430);assert.deepEqual([...all],[initial,'riceRain',target]);assert.ok(worst<.12);
 assert.ok(go(direction>0?q.south:q.north));return n;
}
moveTo(g,q.north);interact(g,'石渠南徑');g.choose('步行去雨林');assert.equal(g.district().tracking,'riceRainSouth');const down=guided(1);
interact(g,'石渠南徑');g.choose('步行返梯田');assert.equal(g.district().tracking,'riceRainNorth');const up=guided(-1);
console.log('PASS actual compass and collision through both district seams',{down,up});
moveTo(g,q.mid);g.setAtlasLayer(false);assert.match(el('mapNote').textContent,/北面梯田河寨，南面雨林苔谷/);
g.setAtlasLayer(true);assert.match(el('mapOverviewHere').textContent,/石渠南徑/);
const pos=[g.player.x,g.player.z],saved=g.snapshot();assert.deepEqual(saved.riceRainPosition.slice(0,2),pos);assert.deepEqual(saved.position.slice(0,2),[q.rainGateway.x,q.rainGateway.z]);
assert.ok(g.saveAdventure());moveTo(g,q.north);assert.ok(g.loadAdventure());assert.deepEqual([g.player.x,g.player.z],pos);
g.district().tracking='off';assert.equal(g.visibleRouteObjective(),null);
g.district().tracking='storyHome';assert.ok(g.visibleRouteObjective()?.returnStory);
const deleted=structuredClone(saved);delete deleted.riceRainPosition;
const oldStore=new Map([['yunlan-wuxia-adventure-v1',JSON.stringify(deleted)]]);const old=boot(oldStore);
assert.deepEqual([old.player.x,old.player.z],[q.rainGateway.x,q.rainGateway.z]);
moveTo(g,q.north);g.district().tracking='canalCargo';assert.ok(g.visibleRouteObjective().riceRainLeg);
moveTo(g,q.south);assert.ok(g.visibleRouteObjective().trailLeg);
g.district().tracking='teaRoad';assert.ok(g.visibleRouteObjective().riceRainLeg);
moveTo(g,q.north);assert.ok(g.visibleRouteObjective().grainLeg);
moveTo(g,q.grainTeaEntry);g.district().tracking='rainWalk';assert.ok(g.visibleRouteObjective().grainLeg);
assert.equal(g.canCrossWorld(907,319),false);assert.equal(g.canCrossWorld(960.2,319),false);
let dry=0;
for(let x=914;x<=954;x+=8)for(let z=262;z<=386;z+=8){
 const y=g.terrainHeight(x,z);
 assert.equal(g.outlandRegion(x,z),'riceRain');assert.ok(y>g.waterLevel+.17);
 let linked=false;
 for(const d of [0,2.2,-2.2,4,-4]){
  if(z+d<=258||z+d>=390)continue;
  const center={x:q.axis(z+d),z:z+d,y:g.terrainHeight(q.axis(z+d),z+d)};
  moveTo(g,center);
  if(go({x,z},175)&&go(center,175)){linked=true;break;}
 }
 if(linked)dry++;
}
assert.ok(dry>=82,dry);
console.log('PASS mapped north/south choices, old/new bookmark, off/story route, compatible multi-hop tracking, strict connected dry samples',{dry,area:dry*64});
