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
  capture({ get state() { return adventure; }, get enemies() { return enemies; },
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









const g=boot(),p=g.player;
const start=g.safeSpawn(1882,g.jadeLakeRoad(1882));
moveTo(g,start);
assert.equal(g.outlandRegion(p.x,p.z),'jadeLake');
let peak=0,seen=new Set();
function to(x,z){
 for(let i=0;i<4500;i++){
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   if(d<.44)return;
   const y=p.y;p.vx=dx*6.2/d;p.vz=dz*6.2/d;g.moveActor(p,.032,g.playerBody);g.stepReedDelta();
   peak=Math.max(peak,Math.abs(p.y-y));seen.add(g.outlandRegion(p.x,p.z));
   assert.ok(Math.abs(p.y-y)<.43,JSON.stringify({target:[x,z],p:[p.x,p.y,p.z],y})); 
 }
 assert.fail(JSON.stringify({target:[x,z],p:[p.x,p.y,p.z],where:g.outlandRegion(p.x,p.z)}));
}
const go=p=>to(p.x,p.z),before=g.townState.silver;
for(const [j,q] of g.reedDeltaCross.entries()){
 for(const p of g.reedWayWest)go(p);
 interact(g,'問過埠法');g.choose(q.id==='high'?'走高廊橋':'走低木棧');
 assert.equal(g.district().reedDeltaLeg,1);assert.equal(g.finishReedDelta(),false);
 const proof=g.reedDeltaProofs[q.id],line=g.reedDeltaPaths[q.id];
 go(line[0]);go(line[1]);go(proof);
 assert.equal(g.reedBridgeAt(p.x,p.z)?.id,q.id);assert.equal(g.reedDeltaWet(p.x,p.z),true);
 assert.equal(g.district().reedDeltaLeg,2);
 const place=[p.x,p.y,p.z];assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());
 assert.ok(Math.hypot(p.x-place[0],p.y-place[1],p.z-place[2])<.039);
 for(const w of line.slice(3))go(w);
 interact(g,'睇下埠木簿');g.choose('交下埠木簿');
 assert.equal(g.district().reedDeltaLeg,0);assert.equal(g.townState.silver,before+30);assert.equal(g.district().reedDeltaSeen,j?3:1);
 if(j===1){
   g.warmReedDelta(true);assert.ok(g.getReed()?.ground&&g.getReed()?.wood&&g.getReed()?.liquid);
   g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/金線高廊橋/);
   g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/白鷺汊/);
 }
 for(const w of [...line].reverse())go(w);
 for(const w of [...g.reedWayWest].reverse())go(w);
 go(start);
}
assert.ok(seen.has('jadeLake')&&seen.has('reedDelta'));assert.equal(g.outlandRegion(p.x,p.z),'jadeLake');
assert.equal(g.canCrossWorld(g.reedRunX(g.reedDeltaCross[0].z+11),g.reedDeltaCross[0].z+11),false);
const land=new Set();
for(let x=1896;x<2240;x+=8)for(let z=704;z<=1136;z+=8)
 if(g.outlandRegion(x,z)==='reedDelta'&&!g.reedDeltaWet(x,z)&&!g.reedBridgeAt(x,z)&&!g.blockedAt(x,g.terrainHeight(x,z)+.03,z,g.playerBody))land.add(x+','+z);
const roots=[1920,2176].map(x=>[x,Math.round(g.reedDeltaAxis(x)/8)*8]);
for(const [x,z] of roots)assert.ok(land.has(x+','+z));
const visited=new Set(roots.map(p=>p.join(',')));
for(let i=0;i<roots.length;i++){
 const [x,z]=roots[i],y=g.terrainHeight(x,z);
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
   const u=x+dx,v=z+dz,k=u+','+v;
   if(land.has(k)&&!visited.has(k)&&Math.abs(g.terrainHeight(u,v)-y)<4.30){roots.push([u,v]);visited.add(k);}
 }
}
assert.ok(visited.size>605,visited.size);
console.log('PASS actual high/low bridge proof, physical return, exact deck save, once reward and new dry grid',{cells:visited.size,dry:64*visited.size,peak,total:land.size});
