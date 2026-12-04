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
  setAttribute(key,value) { (this.attributes??={})[key]=value; }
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
  capture({ clayTerraceAxis,clayTerraceHeight,clayTrail,clayOldPath,clayGate,clayClues,clayKilnCourt,clayCourtyardColliders,
    clayTerraceObjective,clayTerracePrompt,beginClayBook,noteClayClue,fireClayVerdict,warmClayTerrace,getClay:()=>clayTerraceArt,get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,updateHud,
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,getSnow:()=>({stone:snowStepStone,frost:snowStepFrost,board:snowStepBoard,axis:snowStepAxis,fallback:stoneGateway}),
    reedDeltaWest,reedDeltaEast,reedDeltaDispatch,reedDeltaProofs,reedDeltaPaths,reedWayWest,reedWayEast,stepReedDelta,finishReedDelta,warmReedDelta,getReed:()=>reedDeltaArt,
    reedDeltaBounds,reedDeltaAxis,reedDeltaWet,reedRunX,reedDeltaHeight,reedDeltaWidths,inReedDelta,reedDeltaCross,reedBridgeAt,jadeLakeRoad,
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










const g=boot(),p=g.player,seen=new Set();
let peak=0;
function walk(x,z){
 for(let i=0;i<3900;i++){
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   if(d<.39){p.vx=0;p.vz=0;return;}
   const y=p.y;p.vx=dx*6.12/d;p.vz=dz*6.12/d;g.moveActor(p,.031,g.playerBody);
   const g0=Math.abs(p.y-y);peak=Math.max(peak,g0);seen.add(g.outlandRegion(p.x,p.z));
   assert.ok(g0<.41,JSON.stringify({step:g0,target:[x,z],p:[p.x,p.y,p.z]}));
 }
 assert.fail(JSON.stringify({target:[x,z],p:[p.x,p.y,p.z],zone:g.outlandRegion(p.x,p.z)}));
}
const to=p=>walk(p.x,p.z);
moveTo(g,g.clayOldPath[0]);assert.equal(g.outlandRegion(p.x,p.z),'reedDelta');
assert.ok(g.clayTerraceObjective().task.includes('陶嶺'));
for(const a of g.clayOldPath.slice(1))to(a);
to(g.clayTrail[0]);assert.equal(g.outlandRegion(p.x,p.z),'clayTerrace');
to(g.clayGate);interact(g,'翻窯札');g.choose('接兩印窯札');
assert.equal(g.district().tracking,'clayTerrace');assert.equal(g.district().clayStarted,true);
for(const a of g.clayTrail.slice(1,4))to(a);
to(g.clayClues[0]);assert.ok(g.noteClayClue(0));assert.ok(!g.noteClayClue(0));
const save=[p.x,p.y,p.z];assert.ok(g.saveAdventure()&&g.loadAdventure());
assert.ok(Math.hypot(p.x-save[0],p.y-save[1],p.z-save[2])<.07);
assert.equal(g.district().clayClues,1);
for(const a of g.clayTrail.slice(4,10))to(a);
to(g.clayClues[1]);assert.ok(g.noteClayClue(1));
for(const a of [...g.clayTrail.slice(7,10)].reverse())to(a);
to(g.clayKilnCourt);
const b=g.townState.silver;
assert.equal(g.fireClayVerdict('tea','ochre'),false);
assert.ok(g.fireClayVerdict('tea','teal'));assert.equal(g.district().clayFired,'teal');
assert.equal(g.townState.silver,b+28);assert.equal(g.fireClayVerdict('lamp','ochre'),false);
assert.ok(g.saveAdventure()&&g.loadAdventure());assert.equal(g.district().clayFired,'teal');
g.warmClayTerrace(true);
assert.ok(g.getClay()?.ground&&g.getClay()?.structures&&g.getClay()?.teal?.count>0&&g.getClay()?.ochre?.count>0);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/淺色土徑/);
for(const a of [...g.clayTrail.slice(0,9)].reverse())to(a);
for(const a of [...g.clayOldPath].reverse())to(a);
assert.equal(g.outlandRegion(p.x,p.z),'reedDelta');
assert.ok(seen.has('reedDelta')&&seen.has('clayTerrace'));
const bounds=new Set();
for(let x=2240;x<=2490;x+=8)for(let z=712;z<=1120;z+=8){
 let y=g.terrainHeight(x,z);
 if(g.outlandRegion(x,z)==='clayTerrace'&&g.canCrossWorld(x,z)&&!g.blockedAt(x,y+.03,z,g.playerBody))bounds.add(x+','+z);
}
const start=[2240,Math.round(g.clayTerraceAxis(2240)/8)*8],q=[start],included=new Set([start.join(',')]);
assert.ok(bounds.has(start.join(',')));
for(let i=0;i<q.length;i++){
 const [x,z]=q[i],y=g.terrainHeight(x,z);
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
   const a=x+dx,b=z+dz,k=a+','+b;
   if(bounds.has(k)&&!included.has(k)&&Math.abs(g.terrainHeight(a,b)-y)<4.3){included.add(k);q.push([a,b]);}
 }
}
assert.ok(included.size>275);
console.log('PASS physical two-way terrain seam, clue order, wrong-color retry, permanent jars, exact old/extra-region saves and local atlas',JSON.stringify({cells:included.size,dry:included.size*64,peak,total:bounds.size}));
