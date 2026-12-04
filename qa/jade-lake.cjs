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
    getLake:()=>({lakeWest,lakeEntry,lakeSteward,lakeTurn,lakeSeals,lakeRoad,jadeLakeWet,inJadeLake,jadeLakeHeight,jadeLakeRoad,jadeLakeDepth,chooseLakePrint,finishLakePrint,basinFinish,canalGateway}),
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









const g=boot(),m=g.getLake(),p=g.player;
function nav(target,label,limit=2400){
 for(let i=0;i<limit;i++){
  const d=Math.hypot(target.x-p.x,target.z-p.z);if(d<1.32)return i;
  const q=g.visibleRouteObjective();assert.ok(q?.jadeLakeLeg,JSON.stringify({q,at:[p.x,p.z],label}));
  const dx=q.x-p.x,dz=q.z-p.z,r=Math.max(.14,Math.hypot(dx,dz)),y=p.y;
  p.vx=6.20*dx/r;p.vz=6.20*dz/r;g.moveActor(p,.03,g.playerBody);
  assert.ok(Math.abs(p.y-y)<.46,JSON.stringify({q,at:[p.x,p.y,p.z],y,label}));
 }
 assert.fail(JSON.stringify({at:[p.x,p.y,p.z],region:g.outlandRegion(p.x,p.z),target,q:g.visibleRouteObjective(),label}));
}
moveTo(g,m.basinFinish);g.district().tracking='jadeLake';
const into=nav(m.lakeSteward,'seam to tea shed');
assert.equal(g.outlandRegion(p.x,p.z),'jadeLake');
interact(g,'問梁姨');g.choose('接三紋摹紙');
let steps=[];
for(let i=0;i<3;i++){
 const dirs=m.lakeSeals.filter((_,i)=>(g.district().lakeBits&(1<<i))===0);
 const q=dirs.reduce((a,b)=>!a||Math.abs(p.x-b.x)<Math.abs(p.x-a.x)?b:a,null);
 steps.push(nav(q,q.name));
 interact(g,'睇石紋');g.choose('摹低');
 const atX=p.x;assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());assert.equal(p.x,atX);
}
assert.equal(g.district().lakeBits,7);
const toYard=nav(m.lakeTurn,'arrive court');
const prior=g.townState.silver;
interact(g,'睇石屏');g.choose('水 · 書 · 葉');assert.equal(g.district().lakeDone,false);
interact(g,'睇石屏');g.choose('葉 · 水 · 書');assert.equal(g.district().lakeDone,true);
assert.equal(g.townState.silver,prior+27);assert.equal(m.finishLakePrint('leaf-water-book'),false);
const saved=g.snapshot();assert.deepEqual(saved.position.slice(0,2),[m.canalGateway.x,m.canalGateway.z]);
assert.ok(saved.jadeLakePosition);assert.ok(g.loadAdventure());assert.ok(g.district().lakeDone);
g.district().tracking='jadeLakeExit';
const returned=nav(m.lakeWest,'return to salt dike',2600);
assert.equal(g.outlandRegion(p.x,p.z),'saltBasin');
console.log('PASS physical salt dike both ways, full actual seal journey, wrong order retriable, once payout and exact save/reload',{into,steps,toYard,returned});
const dry=new Set(),wet=new Set();
for(let x=1568;x<1888;x+=8)for(let z=705;z<1135;z+=8){
 if(!m.inJadeLake(x,z))continue;
 const id=x+','+z,y=g.terrainHeight(x,z);
 if(m.jadeLakeWet(x,z)||m.jadeLakeDepth(x,z)>.62&&y<2.27){wet.add(id);continue;}
 if(g.blockedAt(x,y+.03,z,g.playerBody))continue;
 dry.add(id);
}
const start=[1568,857],id=start.join(','),q=[start],seen=new Set([id]);
assert.ok(dry.has(id));
for(let i=0;i<q.length;i++){
 const [x,z]=q[i];const y=g.terrainHeight(x,z);
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
  const a=x+dx,b=z+dz,k=a+','+b;
  if(!seen.has(k)&&dry.has(k)&&Math.abs(g.terrainHeight(a,b)-y)<=8*.60){seen.add(k);q.push([a,b]);}
 }
}
assert.ok(seen.size>=300,JSON.stringify({seen:seen.size,dry:dry.size}));
assert.ok(wet.size>70);
console.log('PASS new dry connected geometry excludes lake water and blocked tile cells',{cells:seen.size,area:seen.size*64,wet:wet.size});
