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
    cloudfallCave,insideCloudfallCave,cloudfallCaveMouth,cloudfallCaveSteles,cloudfallCaveSeal,finishSoundCave,
    cloudfallStart,cloudfallArrival,cloudfallSpan,cloudfallRing,cloudfallDeck,cloudfallWet,stepCloudfallRoute,finishCloudfall,
    cloudfallLip,cloudfallTrack,inCloudfall,cloudfallHeight,mistTeaRoad,mistTeaLine,inMistTea,mistTeaHeight,plateauSafeRoad,redPlateauHeight,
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












const g=boot(),p=g.player,mark=g.cloudfallCaveMouth;
let maxDy=0;
function walk(target){
 for(let i=0;i<2700;i++){
  const dx=target.x-p.x,dz=target.z-p.z,r=Math.hypot(dx,dz);
  if(r<.66)return i;
  const yy=p.y;p.vx=5.6*dx/r;p.vz=5.6*dz/r;g.moveActor(p,.035,g.playerBody);
  maxDy=Math.max(maxDy,Math.abs(p.y-yy));
 }
 assert.fail(JSON.stringify({target,p:[p.x,p.y,p.z]}));
}
const outside=g.safeSpawn(mark.x,mark.z-2);
moveTo(g,outside);assert.equal(g.insideCloudfallCave(p.x,p.z),false);
walk(mark);interact(g,'睇洞口');g.choose('追蹤石音窟');
const mid={x:g.cloudfallCave.x,y:g.terrainHeight(g.cloudfallCave.x,g.cloudfallCave.z),z:g.cloudfallCave.z};
const into=walk(mid);assert.ok(g.insideCloudfallCave(p.x,p.z));
const cash=g.townState.silver,[a,b]=g.cloudfallCaveSteles;
walk(a);interact(g,'聽水');g.choose('轉向南');
walk(b);interact(g,'見日');g.choose('轉向東');
walk(g.cloudfallCaveSeal);interact(g,'睇回音');g.choose('試聽石匣');
assert.equal(g.district().soundCaveDone,false);assert.equal(g.townState.silver,cash);
walk(a);interact(g,'聽水');g.choose('轉向北');
assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());
assert.ok(g.insideCloudfallCave(p.x,p.z));assert.deepEqual(Array.from(g.district().soundCaveTurns),[0,1]);
walk(mid);walk(g.cloudfallCaveSeal);interact(g,'睇回音');g.choose('試聽石匣');
assert.equal(g.district().soundCaveDone,true);assert.equal(g.townState.silver,cash+18);
assert.ok(g.loadAdventure());assert.equal(g.district().soundCaveDone,true);
assert.equal(g.finishSoundCave(),false);assert.equal(g.townState.silver,cash+18);
walk(mid);const out=walk(outside);assert.equal(g.insideCloudfallCave(p.x,p.z),false);
assert.ok(maxDy<.53,maxDy);
console.log('PASS continuous physical cave entry and return, two inscriptions, wrong retry, exact interior resume and once-only reward',{into,out,maxDy});
