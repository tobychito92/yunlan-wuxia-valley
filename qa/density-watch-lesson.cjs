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
  capture({ patrolLessonDay,patrolLessonState,patrolLessonProof,restorePatrolLesson,southPatrolPrompt,patrolLessonObjective,beginPatrolLesson,finishPatrolLesson,southPatrolBoard,pressure,reviveOrdinaryPatrol, normalPatrolWindup,startBowReposition,isReturningPatrol,patrolCanReturn,patrolStrikeDamage,stepPatrolReturns,patrolRestMs,restorePatrolLog,setPatrolClock:t=>worldTime=t,clayTerraceAxis,clayTerraceHeight,clayTrail,clayOldPath,clayGate,clayClues,clayKilnCourt,clayCourtyardColliders,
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
    Date: class extends Date { static now(){ return store.wallClock??1800000000000; } },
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













const g=boot(),runs=[
 ['road-scout','parry'],['bamboo-south','break'],['road-bow','parry']
];
const st=()=>g.patrolLessonState(),board=g.southPatrolBoard,day=86400000;
g.store.wallClock=21000*day;
moveTo(g,board);
assert.equal(g.beginPatrolLesson(),false,'first side patrol clear unlocks lessons');
g.district().southPatrol.visits=1;
const story=g.state.phase;
for(let index=0;index<3;index++){
  g.store.wallClock=(21000+index)*day;
  moveTo(g,board);interact(g,'南道巡防臺');g.choose('睇輪值巡防課');g.choose('接巡防課');
  assert.equal(st().day,21000+index);
  const [id,rule]=runs[index],enemy=g.enemies.find(e=>e.id===id);
  assert.match(g.patrolLessonObjective().task,new RegExp(enemy.name));
  moveTo(g,enemy);g.player.z+=2;
  assert.equal(g.finishPatrolLesson(),false,'return to the board must be physical');
  if(index===0){
    enemy.hp=1;
    g.damageEnemy(enemy,999,0,true,0,true);
    assert.equal(st().finished,false,'plain kill by itself is not enough');
    g.reviveOrdinaryPatrol(enemy);
  }
  assert.equal(g.patrolLessonProof(enemy,rule==='break'?'parry':'break'),false);
  if(rule==='break') g.pressure(enemy,enemy.maxPoise+2);
  else {g.player.parryWindow=.18;g.hurtPlayer(14,enemy);}
  assert.match(g.patrolLessonObjective().task,/動作合格/);
  if(index===2){
    g.reviveOrdinaryPatrol(enemy);
    assert.doesNotMatch(g.patrolLessonObjective().task,/動作合格/);
    assert.equal(g.patrolLessonProof(enemy,'parry'),true);
  }
  enemy.hp=1;
  g.damageEnemy(enemy,999,0,true,0,true);
  assert.equal(st().finished,true);
  assert.match(g.patrolLessonObjective().task,/交課/);
  assert.equal(g.finishPatrolLesson(),false,'cannot claim remotely');
  g.saveAdventure();const snapshot=g.snapshot();
  const actual=JSON.parse(JSON.stringify(snapshot.adventure.world.patrolLesson));
  assert.equal(actual.finished,true);
  g.store.wallClock=(21000+index+1)*day;
  moveTo(g,board);
  assert.equal(g.finishPatrolLesson(),true,'can hand in after midnight');
  assert.equal(g.finishPatrolLesson(),false,'no duplicated hand-in');
  assert.equal(st().last,21000+index);
}
assert.equal(st().day,-1);
assert.equal(g.state.phase,story);
assert.equal(g.restorePatrolLesson({last:10,day:9,finished:true}).day,-1);
assert.equal(g.restorePatrolLesson({}).last,-1);
console.log('PASS first-clear unlock, no credit for light spam, real parry and posture proof across three rotating lessons, local hand-in and stable old saves');
