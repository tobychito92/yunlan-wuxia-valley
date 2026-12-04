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
    getBasin:()=>({basinDoor,basinHut,basinStart,basinRocks,basinCrossings,basinFinish,basinRoad,saltBasinFloodBand,saltBasinAxis,saltBasinHighRoad,inSaltBasin,canUseBasin,stepBasinCourse,startBasinCourse,basinSips,tideBasinPhase,basinCross,estuaryGate,saltBasinGates,canalGateway}),getRun:()=>basinRun,
    getSpring:()=>({cloudSpringSouth,cloudSpringEntry,cloudSpringCourt,cloudSpringBath,cloudSpringCabinet,cloudSpringReadings,cloudSpringRoad,cloudSpringPools,frostGateway,frostOffice,inCloudSpring,cloudSpringWet,cloudSpringRho,cloudSpringObjective,cloudSpringChoice:finishCloudSpring,chooseCloudSupply}),groundAt,caveRoadAxis:stoneGrottoAxis,caveRoadInside:inStoneGrotto,getCliff:()=>({west:stoneGrottoStone,east:stoneGrottoCave,board:stoneGrottoBoard,westOld:stoneGateway,eastOld:grottoGateway}),getHarborVow:()=>({receipt:canalReceipt,lamps:harborVowLanterns,rack:harborVowRack,medic:harborVowMedic,lights:harborVowLampPole,bridge:canalBridgeNorth,syncHarborVowLights,pickHarborVow,turnHarborLamp,buyHarborVowTonic,giveHarborParcel}),villageActivityObjective,renderShortActivityBoard,getReplay:()=>({active:duelRematch,getRules:duelReplays,useSupply,canTravel,safeToSave,beginDuel,endSparring,stepEnemies}),getNewRoad:()=>({north:riceRainRice,south:riceRainRain,mid:riceRainBoard,axis:riceRainAxis,riceGateway,rainGateway,grainTeaEntry,trailRainEntry}),getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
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









const g=boot(), b=g.getBasin(),p=g.player;
function walk(target,limit=2200,doRun=false,guide=false){
 for(let j=0;j<limit;j++){
  const goal=guide?g.visibleRouteObjective():target;
  const d=Math.hypot(p.x-target.x,p.z-target.z);if(d<1.45)return j;
  const dx=goal.x-p.x,dz=goal.z-p.z,dist=Math.max(.12,Math.hypot(dx,dz)),y=p.y;
  p.vx=6.1*dx/dist;p.vz=6.1*dz/dist;
  g.moveActor(p,.03,g.playerBody);
  if(doRun)b.stepBasinCourse(.03);
  if(!doRun)assert.ok(Math.abs(p.y-y)<.38,JSON.stringify({y,p:[p.x,p.y,p.z]}));
 }
 assert.fail(JSON.stringify({target,at:[p.x,p.y,p.z],where:g.outlandRegion(p.x,p.z),instruction:g.visibleRouteObjective()?.task}));
}
moveTo(g,b.estuaryGate);
g.district().tracking='saltBasin';
const thru=walk(b.basinHut,1700,false,true);
assert.equal(g.outlandRegion(p.x,p.z),'saltBasin');
interact(g,'問姚掌盤');g.choose('準備 · 慢潮');
assert.equal(g.district().tracking,'saltBasinStart');
const down=walk(b.basinStart,1200,false,true);
interact(g,'起步');g.choose('開步 · 慢潮');
assert.equal(g.getRun().key,'calm');assert.equal(g.saveAdventure(),false);
const warm=g.player.hp,original=g.townState.silver;
for(const i of [0,1,2]){
 const q=b.basinCrossings[i],r=g.getRun();
 walk(q.enter,400,true);
 let t=b.tideBasinPhase(i,r.elapsed,r.calm);
 if(i===0){
   for(let k=0;k<380&&t.step!=='wet';k++){b.stepBasinCourse(.03);t=b.tideBasinPhase(i,r.elapsed,r.calm);}
   assert.equal(t.step,'wet');
   for(let k=0;k<48&&r.hits===0;k++){
     p.vx=6.1;p.vz=0;g.moveActor(p,.03,g.playerBody);b.stepBasinCourse(.03);
   }
   assert.equal(r.hits,1);assert.equal(g.player.hp,warm);assert.ok(Math.abs(p.x-b.basinRocks[0].x)<.3);
   walk(q.enter,400,true);
 }
 for(let k=0;k<450&&(t.step!=='dry'||t.remaining<2.75);k++){b.stepBasinCourse(.03);t=b.tideBasinPhase(i,r.elapsed,r.calm);}
 assert.equal(t.step,'dry');assert.ok(t.remaining>=2.75,JSON.stringify(t));
 walk(q.leave,240,true);
 const bank=walk(b.basinRocks[i+1],285,true);
 assert.equal(g.getRun()?.gate??3,i+1,JSON.stringify({i,bank,where:[p.x,p.z],run:g.getRun()}));
}
assert.equal(g.getRun(),null);assert.equal(g.townState.silver,original+24);
assert.ok(g.district().saltBasinBests.calm);assert.equal(g.district().saltBasinBests.fast,undefined);
g.document.getElementById('jobDialog').close();
g.district().tracking='saltBasinVisit';
const toMarket=walk(b.basinFinish,1750,false,true);
assert.ok(g.saveAdventure());const snap=g.snapshot();
assert.deepEqual(snap.position.slice(0,2),[b.canalGateway.x,b.canalGateway.z]);assert.ok(snap.saltBasinPosition);
moveTo(g,b.estuaryGate);assert.ok(g.loadAdventure());
assert.equal(g.outlandRegion(p.x,p.z),'saltBasin');
assert.equal(p.x,snap.saltBasinPosition[0]);
g.player.qi=1;interact(g,'睇潮盤');g.choose('暖茶');
assert.ok(g.player.qi>1);assert.equal(b.basinSips(),false);
g.district().tracking='saltBasinExit';
const returning=walk(b.basinDoor,2500,false,true);
assert.equal(g.outlandRegion(p.x,p.z),'estuaryMarket');
console.log('PASS physical estuary connection and return, slow tide crosses three actual planes, wave recovery, persistence and daily tea',{thru,down,toMarket,returning});

const settled=g.townState.silver,calm=g.district().saltBasinBests.calm;
moveTo(g,b.basinStart);assert.equal(b.startBasinCourse('fast'),true);
for(let i=0;i<3;i++){
 const q=b.basinCrossings[i],r=g.getRun();
 walk(q.enter,400,true);
 for(let t=0;t<360;t++){
   const phase=b.tideBasinPhase(i,r.elapsed,false);
   if(phase.step==='dry'&&phase.remaining>=2.75)break;
   b.stepBasinCourse(.03);
 }
 walk(q.leave,240,true);walk(b.basinRocks[i+1],285,true);
 assert.equal(g.getRun()?.gate??3,i+1);
}
assert.ok(g.district().saltBasinBests.fast);assert.equal(g.townState.silver,settled);assert.equal(g.district().saltBasinBests.calm,calm);
console.log('PASS fast course keeps separate best and never pays a second first reward');
const dry=new Set(),wet=new Set();
for(let x=1312;x<1565;x+=8)for(let z=721;z<1002;z+=8){
 if(!b.inSaltBasin(x,z))continue;
 const id=x+','+z,y=g.terrainHeight(x,z);
 if(b.saltBasinFloodBand(x,z)>=0||y<.60){wet.add(id);continue;}
 if(g.blockedAt(x,y+.03,z,g.playerBody))continue;
 dry.add(id);
}
const q=[[1312,825]],seen=new Set(['1312,825']);
assert.ok(dry.has('1312,825'));
for(let i=0;i<q.length;i++){
 const [x,z]=q[i];const y=g.terrainHeight(x,z);
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
  const a=x+dx,b=z+dz,k=a+','+b;
  if(!seen.has(k)&&dry.has(k)&&Math.abs(g.terrainHeight(a,b)-y)<=8*.60){seen.add(k);q.push([a,b]);}
 }
}
assert.ok(seen.size>=325,JSON.stringify({seen:seen.size,dry:dry.size}));
assert.ok(wet.size>0);
console.log('PASS surveyed navigable dry world after excluding tide and colliders',{cells:seen.size,area:seen.size*64,wet:wet.size});
