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









const g=boot(),p=g.player,m=g.getSpring();
function walk(x,z,lim=625){
 for(let i=0;i<lim;i++){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  if(d<.31)return i;
  const y=p.y;p.vx=6.30*dx/d;p.vz=6.30*dz/d;g.moveActor(p,.030,g.playerBody);
  assert.ok(Math.abs(y-p.y)<.21,JSON.stringify({x:p.x,z:p.z,dy:p.y-y}));
 }
 assert.fail(JSON.stringify({x,z,at:[p.x,p.z]}));
}
function nav(until,key,lim=1800){
 let i=0;
 for(;i<lim&&!until();i++){
    const t=g.visibleRouteObjective();assert.ok(t?.cloudSpringLeg,JSON.stringify(t));
    const dx=t.x-p.x,dz=t.z-p.z,d=Math.max(.18,Math.hypot(dx,dz)),y=p.y;
    p.vx=6.3*dx/d;p.vz=6.3*dz/d;
    g.moveActor(p,.030,g.playerBody);
    assert.ok(Math.abs(y-p.y)<.43,JSON.stringify({key,i,y,at:[p.x,p.y,p.z],t}));
 }
 assert.ok(i<lim,JSON.stringify({key,t:g.visibleRouteObjective(),at:[p.x,p.z],i}));
 return i;
}
moveTo(g,m.frostOffice);g.district().tracking='cloudSpring';
const toPavilion=nav(()=>Math.hypot(p.x-m.cloudSpringCourt.x,p.z-m.cloudSpringCourt.z)<1.7,'enter');
assert.equal(g.outlandRegion(p.x,p.z),'cloudSpring');
interact(g,'問阿葵');g.choose('接驗泉簿');
for(let j=0;j<3;j++){
 const missing=m.cloudSpringReadings.filter((_,i)=>!(g.district().cloudSpringBits&(1<<i)));
 nav(()=>missing.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.55),'reading');
 interact(g,'探溫');g.choose('記入泉簿');
}
assert.equal(g.district().cloudSpringBits,7);
nav(()=>Math.hypot(p.x-m.cloudSpringCourt.x,p.z-m.cloudSpringCourt.z)<1.65,'return court');
const baseline=g.snapshot();assert.deepEqual(baseline.position.slice(0,2),[m.frostGateway.x,m.frostGateway.z]);
assert.deepEqual(baseline.cloudSpringPosition.slice(0,2),[p.x,p.z]);
assert.ok(g.saveAdventure());moveTo(g,m.cloudSpringSouth);assert.ok(g.loadAdventure());assert.equal(g.outlandRegion(p.x,p.z),'cloudSpring');
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/岸上步行/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/玄雪暖谷/);
const silver=g.townState.silver;
interact(g,'問阿葵');g.choose('松木櫃');
assert.equal(g.district().cloudSpringChoice,'tea');assert.equal(g.townState.silver,silver+22);
assert.equal(m.cloudSpringChoice('pool'),false);
moveTo(g,m.cloudSpringCabinet);const dose=g.state.bag.tonic;
interact(g,'睇暖藥');g.choose('攞一粒回氣丸');
assert.equal(g.state.bag.tonic,dose+1);assert.equal(m.chooseCloudSupply('tea'),false);
g.district().day++;assert.equal(m.chooseCloudSupply('tea'),true);assert.equal(g.state.bag.tonic,dose+2);
const alternate=boot(),m2=alternate.getSpring();
moveTo(alternate,m2.cloudSpringCourt);alternate.district().cloudSpringStarted=true;alternate.district().cloudSpringBits=7;
assert.equal(m2.cloudSpringChoice('pool'),true);
moveTo(alternate,m2.cloudSpringBath);alternate.player.hp=3;alternate.player.qi=1;
assert.equal(m2.chooseCloudSupply('pool'),true);assert.ok(alternate.player.hp>3&&alternate.player.qi>1);
assert.equal(m2.chooseCloudSupply('pool'),false);assert.equal(m2.chooseCloudSupply('tea'),false);
g.district().tracking='cloudSpringExit';
const out=nav(()=>g.outlandRegion(p.x,p.z)==='frost','return',2200);
assert.equal(g.outlandRegion(p.x,p.z),'frost');
console.log('PASS compass hits physically connected spa trail both ways, all three readings and both single daily outcomes',toPavilion,out);
const dry=new Set(),wet=new Set();
for(let x=832;x<1129;x+=8)for(let z=-743;z<-490;z+=8){
 if(!m.inCloudSpring(x,z))continue;
 const id=x+','+z,y=g.terrainHeight(x,z);
 if(m.cloudSpringWet(x,z)||m.cloudSpringPools.some(q=>m.cloudSpringRho(q,x,z)<.84&&y<=q.y+.04)){wet.add(id);continue;}
 if(g.blockedAt(x,y+.030,z,g.playerBody))continue;
 dry.add(id);
}
// Use original map grid alignment (X multiple of 8, Z offset −7) and the same collision allowance.
const q=[[984,-495]],seen=new Set(['984,-495']);
assert.ok(dry.has('984,-495'));
for(let i=0;i<q.length;i++){
 const [x,z]=q[i];const y=g.terrainHeight(x,z);
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
  const a=x+dx,b=z+dz,k=a+','+b;
  if(!seen.has(k)&&dry.has(k)&&Math.abs(g.terrainHeight(a,b)-y)<=8*.60){seen.add(k);q.push([a,b]);}
 }
}
assert.ok(seen.size>=570,JSON.stringify({seen:seen.size,dry:dry.size}));
assert.ok(wet.size>35);
console.log('PASS 8-unit linked dry-world area, separately excludes hot ponds and collisions',{seen:seen.size,area:seen.size*64,dry:dry.size,wet:wet.size});
