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
    letter:()=>({springLetterFork,springLetterBridge,springLetterShore,springLetterBorder,springLetterWatch,confirmSpringLetter,pickSpringLetter,startSpringLetter,collectSpringLetterSupply,springLetterObjective,onCloudSpringSpan}),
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









const result=[];
function nav(g,goal,label,limit=2750){
 const p=g.player;
 for(let i=0;i<limit;i++){
  const d=Math.hypot(goal.x-p.x,goal.z-p.z); if(d<1.4){result.push([label,i]);return;}
  const q=g.visibleRouteObjective();
  const dx=q.x-p.x,dz=q.z-p.z,r=Math.max(.18,Math.hypot(dx,dz)),y=p.y;
  g.player.vx=6.25*dx/r;g.player.vz=6.25*dz/r;g.moveActor(p,.03,g.playerBody);
  assert.ok(Math.abs(y-p.y)<.49,JSON.stringify({at:[p.x,p.y,p.z],goal,q,label}));
  if(i===limit-1)assert.fail(JSON.stringify({at:[p.x,p.y,p.z],goal,q,label,region:g.outlandRegion(p.x,p.z)}));
 }
}
function unlock(g,heating){
 const m=g.getSpring();moveTo(g,m.cloudSpringCourt);
 assert.equal(g.letter().startSpringLetter(),false);
 assert.equal(g.letter().confirmSpringLetter(5),false);
 g.district().cloudSpringStarted=true;g.district().cloudSpringBits=7;
 assert.equal(m.cloudSpringChoice(heating),true);
 interact(g,'問阿葵');g.choose('幫阿葵送泉簿');
}
function checkReload(g,leg,path){
 const pos=[g.player.x,g.player.z];
 assert.ok(g.saveAdventure());
 const u=g;assert.ok(u.loadAdventure());
 assert.equal(u.district().tracking,'springLetter');
 assert.equal(u.district().springLetterLeg,leg);assert.equal(u.district().springLetterPath,path);
 assert.ok(Math.hypot(u.player.x-pos[0],u.player.z-pos[1])<.2,JSON.stringify({pos,restored:[u.player.x,u.player.z]}));
 return u;
}
for(const [path,heating] of [['bridge','tea'],['shore','pool']]){
 let g=boot(),m=g.letter();unlock(g,heating);
 const before=g.townState.silver,priorJob=g.district().jobs.frostPass;
 assert.equal(g.letter().pickSpringLetter(path),false);
 nav(g,m.springLetterFork,'封信桌');
 assert.equal(m.pickSpringLetter('toString'),false);
 interact(g,'封信桌');g.choose(path==='bridge'?'疊泉橋':'玉磺東岸');
 g=checkReload(g,3,path);m=g.letter();
 assert.equal(m.confirmSpringLetter(4),false);
 const mark=path==='bridge'?m.springLetterBridge:m.springLetterShore;
 nav(g,mark,path);
 if(path==='bridge')assert.ok(m.onCloudSpringSpan(g.player.x,g.player.z));
 interact(g,path==='bridge'?'橋脊':'竹棚');g.choose(path==='bridge'?'束繩押風印':'換紙押暖印');
 g=checkReload(g,4,path);m=g.letter();
 nav(g,m.springLetterBorder,'驗印');
 interact(g,'驗泉簿');g.choose('按石驗印');
 g=checkReload(g,5,path);m=g.letter();
 nav(g,m.springLetterWatch,'望旗臺');
 assert.equal(g.outlandRegion(g.player.x,g.player.z),'frost');
 g=checkReload(g,5,path);m=g.letter();
 interact(g,'交阿葵');g.choose('交付泉簿');
 assert.equal(g.district().springLetterLeg,6);assert.equal(g.district().tracking,'off');
 assert.equal(g.townState.silver,before+25);assert.equal(g.district().jobs.frostPass,priorJob);
 assert.equal(m.confirmSpringLetter(5),false);
 const k=path==='bridge'?'tonic':'bandage',prior=g.state.bag[k];
 interact(g,path==='bridge'?'青旗補給':'遮雪補給');g.choose(path==='bridge'?'回氣丸':'繃帶');
 assert.equal(g.state.bag[k],prior+1);assert.equal(m.collectSpringLetterSupply(),false);
 const complete=boot(g.store);assert.ok(complete.loadAdventure());
 assert.equal(complete.district().springLetterLeg,6);
 assert.equal(complete.district().springLetterPath,path);
 assert.equal(complete.letter().collectSpringLetterSupply(),false);
 complete.district().day++;
 assert.equal(complete.letter().collectSpringLetterSupply(),true);
 assert.equal(complete.state.bag[k],prior+2);
 console.log('PASS native physical journey',path,result.splice(0));
}
