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
    mistTeaCamp,mistTeaFinish,mistTeaStops,mistTeaGate,mistTeaPlateau,mistTeaWay,stepMistTeaCarry,finishMistTeaCarry,
    mistTeaRoad,mistTeaLine,inMistTea,mistTeaHeight,plateauSafeRoad,redPlateauHeight,
    getPlateau:()=>({plateauGate,plateauEast,plateauCamp,plateauNorth,plateauSouth,plateauView,plateauRest,plateauMainRoad,mineRoadZ,mineGateway,inRedPlateau,finishPlateau,plateauBenefit}),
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
const road=x=>x>-1516?g.plateauSafeRoad(x):g.mistTeaRoad(x);
const q=(x,z)=>({x,z,y:g.terrainHeight(x,z)});
function walk(goal,expect){
 let count=0,change=0;
 for(let i=0;i<5900;i++){
  const dir=Math.sign(goal-p.x),target=p.x+dir*1.9,px=Math.abs(target-goal)<1.9?goal:target,z=road(px);
  const dx=px-p.x,dz=z-p.z,r=Math.hypot(dx,dz);
  if(Math.abs(goal-p.x)<.65&&Math.abs(road(goal)-p.z)<1.6){assert.equal(g.outlandRegion(p.x,p.z),expect);return [count,change];}
  const from=p.y;p.vx=6.4*dx/r;p.vz=6.4*dz/r;g.moveActor(p,.03,g.playerBody);
  assert.ok(Math.abs(from-p.y)<.55,{p:[p.x,p.y,p.z],goal,from});change=Math.max(change,Math.abs(from-p.y));count++;
 }
 assert.fail(JSON.stringify({goal,p:[p.x,p.y,p.z]}));
}
moveTo(g,q(-1508,road(-1508)));const out=walk(-1826,'mistTea'),home=walk(-1508,'redPlateau');
const wet=new Set(),dry=[];
for(let x=-1520;x>=-1840;x-=8)for(let z=131;z<412;z+=8){
 if(!g.inMistTea(x,z))continue;const yy=g.terrainHeight(x,z);
 if(g.blockedAt(x,yy+.04,z,g.playerBody))continue;
 dry.push([x,z]);wet.add(x+','+z);
}
const seed=dry.find(([x,z])=>x===-1520&&Math.abs(z-road(x))<5),seen=new Set([seed.join(',')]),reach=[seed];
for(let j=0;j<reach.length;j++){
 const [x,z]=reach[j];
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
   const a=x+dx,b=z+dz,k=a+','+b;
   if(wet.has(k)&&!seen.has(k)&&Math.abs(g.terrainHeight(a,b)-g.terrainHeight(x,z))<4.2){seen.add(k);reach.push([a,b]);}
 }
}
assert.ok(reach.length>500);
console.log('PASS physical two-way entry and connected dry area',JSON.stringify({out,home,cells:reach.length}));

function to(target){
  for(let i=0;i<3000;i++){
    const dx=target.x-p.x,dz=target.z-p.z,r=Math.hypot(dx,dz);
    if(r<.7){p.vx=0;p.vz=0;return;}
    p.vx=6.1*dx/r;p.vz=6.1*dz/r;
    const y=p.y;g.moveActor(p,.03,g.playerBody);
    assert.ok(Math.abs(p.y-y)<.45,{i,p:[p.x,p.y,p.z],target});
    g.stepMistTeaCarry(.03);
  }
  assert.fail(JSON.stringify({target,p:[p.x,p.y,p.z]}));
}
function followRoad(x){
  const dir=Math.sign(x-p.x),center=q(p.x,road(p.x));
  if(Math.abs(p.z-center.z)>2)to(center);
  while(Math.abs(x-p.x)>7){
    const px=p.x+dir*6.5;
    to(q(px,road(px)));
  }
  to(q(x,road(x)));
}
const coins=g.townState.silver;
followRoad(g.mistTeaCamp.x);to(g.mistTeaCamp);
for(const path of ['ridge','shade']){
  interact(g,'問送茶');g.choose(path==='ridge'?'開盞':'裹盞');
  assert.equal(g.district().mistTeaLeg,1);
  assert.equal(g.district().mistTeaHeat,100);
  assert.equal(g.finishMistTeaCarry(),false);
  g.stepMistTeaCarry(1.0);assert.equal(g.district().mistTeaHeat,100);
  const mid=g.mistTeaStops[path];
  followRoad(mid.x);to(mid);
  const before=g.district().mistTeaHeat;
  assert.ok(before<100&&before>=25,before);
  interact(g,path==='ridge'?'聞香':'驗棉套');g.choose('驗茶繼續送');
  assert.equal(g.district().mistTeaLeg,2);
  assert.equal(Math.round(g.district().mistTeaHeat),Math.round(path==='shade'?Math.min(100,before+18):before));
  assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());
  assert.equal(g.district().mistTeaPath,path);assert.equal(g.district().mistTeaLeg,2);
  assert.ok(Math.hypot(mid.x-p.x,mid.z-p.z)<2.0);
  followRoad(g.mistTeaFinish.x);to(g.mistTeaFinish);
  assert.ok(g.district().mistTeaHeat>=25,g.district().mistTeaHeat);
  const earnedHeat=g.district().mistTeaHeat;
  g.district().mistTeaHeat=19;
  assert.equal(g.finishMistTeaCarry(),false);
  g.district().mistTeaHeat=earnedHeat;
  interact(g,'問交茶');g.choose('把暖茶交俾山家');
  assert.equal(g.townState.silver,coins+26);
  assert.ok(g.district().mistTeaBest[path]>=25);
  assert.equal(g.district().mistTeaLeg,0);
  if(path==='ridge'){followRoad(g.mistTeaCamp.x);to(g.mistTeaCamp);}
}
assert.ok(g.district().mistTeaDone);
g.setAtlasLayer(false);
assert.match(g.document.getElementById('mapNote').textContent,/步行返赤雲台地/);
console.log('PASS both true tea walks, motion-only cooling, separate waypoints, exact local resume, no repeated payout, local atlas',g.district().mistTeaBest);

followRoad(g.mistTeaCamp.x);to(g.mistTeaCamp);
interact(g,'問送茶');g.choose('睇暖茶紀錄');
const report=g.document.getElementById('jobCopy').textContent;
assert.ok(report.includes(g.district().mistTeaBest.ridge+' 度')&&report.includes(g.district().mistTeaBest.shade+' 度'),report);
console.log('PASS first rewards are guarded for a cold arrival and the kettle records report both confirmed routes');
