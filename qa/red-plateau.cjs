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









for(const pick of ['ridge','lee']){
 const g=boot(),m=g.getPlateau(),p=g.player;
 function nav(t,label,n=3250){
  for(let i=0;i<n;i++){
   if(Math.hypot(p.x-t.x,p.z-t.z)<1.31)return i;
   const q=g.visibleRouteObjective(),dx=q.x-p.x,dz=q.z-p.z,r=Math.max(.14,Math.hypot(dx,dz)),y=p.y;
   p.vx=6.21*dx/r;p.vz=6.21*dz/r;g.moveActor(p,.03,g.playerBody);
   assert.ok(Math.abs(p.y-y)<.48,JSON.stringify({label,at:[p.x,p.y,p.z],q}));
  }
  assert.fail(JSON.stringify({label,t,q:g.visibleRouteObjective(),at:[p.x,p.y,p.z]}));
 }
 moveTo(g,g.safeSpawn(-1105,m.mineRoadZ(-1105)));g.district().tracking='redPlateau';
 const into=nav(m.plateauCamp,'from old kiln');
 assert.equal(g.outlandRegion(p.x,p.z),'redPlateau');
 interact(g,'問阿慎');g.choose(pick==='ridge'?'行石脊':'落背坡');
 assert.equal(g.district().plateauPath,pick);
 const mark=nav(pick==='ridge'?m.plateauNorth:m.plateauSouth,'branch '+pick);
 interact(g,'察風');g.choose('記入雲向簿');
 assert.equal(g.district().plateauLeg,3);
 assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());
 const to=nav(m.plateauView,'danxia upper track');const before=g.townState.silver;
 interact(g,'交雲向簿');g.choose('把簿交畀阿慎');
 assert.equal(g.townState.silver,before+23);assert.equal(g.district().plateauLeg,4);
 assert.ok(g.loadAdventure());assert.equal(g.district().plateauLeg,4);
 assert.equal(m.finishPlateau(),false);
 moveTo(g,m.plateauRest);
 if(pick==='ridge'){const n=g.state.bag.tonic;assert.equal(m.plateauBenefit(),true);assert.equal(g.state.bag.tonic,n+1);}
 else {g.player.hp=2;assert.equal(m.plateauBenefit(),true);assert.ok(g.player.hp>2);}
 assert.equal(m.plateauBenefit(),false);
 const data=g.snapshot();assert.ok(data.redPlateauPosition);assert.deepEqual(data.position.slice(0,2),[m.mineGateway.x,m.mineGateway.z]);
 g.district().tracking='redPlateauExit';const back=nav(m.plateauGate,'old mine exit');
 assert.equal(g.outlandRegion(p.x,p.z),'mine');
 console.log('PASS actual western seam and branch walk, persistent outcome/reward and exact save',pick,{into,mark,to,back});
 if(pick==='ridge'){
  const dry=new Set();
  for(let x=-1512;x<=-1160;x+=8)for(let z=137;z<561;z+=8){
   if(x>=-1160||!m.inRedPlateau(x,z))continue;
   const y=g.terrainHeight(x,z);
   if(g.blockedAt(x,y+.03,z,g.playerBody))continue;
   dry.add(x+','+z);
  }
  const from=[-1168, Math.round((m.plateauEast.z-1)/8)*8+1],id=from.join(',');
  assert.ok(dry.has(id),JSON.stringify({from,nearby:[...dry].filter(id=>id.startsWith('-1168,')).slice(0,20)}));
  const q=[from],seen=new Set([id]);
  for(let i=0;i<q.length;i++){
   const [x,z]=q[i];const y=g.terrainHeight(x,z);
   for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
    const a=x+dx,b=z+dz,k=a+','+b;if(!seen.has(k)&&dry.has(k)&&Math.abs(g.terrainHeight(a,b)-y)<=8*.60){seen.add(k);q.push([a,b]);}
   }
  }
  assert.ok(seen.size>=570,JSON.stringify({seen:seen.size,dry:dry.size}));
  console.log('PASS connected dry plateau count excludes existing mine, remote geometry and collision',{cells:seen.size,area:seen.size*64});
 }
}
