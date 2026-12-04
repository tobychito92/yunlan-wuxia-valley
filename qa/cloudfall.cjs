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
  capture({ cloudfallSafeTrack,cloudfallMain,cloudfallGuideSegment,get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,updateHud,
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,getSnow:()=>({stone:snowStepStone,frost:snowStepFrost,board:snowStepBoard,axis:snowStepAxis,fallback:stoneGateway}),
    mistTeaCamp,mistTeaFinish,mistTeaStops,mistTeaGate,mistTeaPlateau,mistTeaWay,stepMistTeaCarry,finishMistTeaCarry,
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











const g=boot(),p=g.player;
const before=356,start=g.cloudfallLip(g.cloudfallTrack(before))-5.6;
const from={x:g.cloudfallTrack(start),z:start};from.y=g.terrainHeight(from.x,from.z);
moveTo(g,from);
assert.equal(g.outlandRegion(p.x,p.z),'mistTea');
function walk(goal,region){
  let delta=0,maxGrade=0,c=0;
  for(let i=0;i<4900;i++){
    const dz=goal-p.z;
    if(Math.abs(dz)<.68){assert.equal(g.outlandRegion(p.x,p.z),region);return {ticks:c,maxGrade,delta};}
    const tz=p.z+Math.min(1.86,Math.abs(dz))*Math.sign(dz),dx=g.cloudfallSafeTrack(tz)-p.x,r=Math.hypot(dx,tz-p.z);
    const old=p.y;p.vx=6.2*dx/r;p.vz=6.2*(tz-p.z)/r;g.moveActor(p,.03,g.playerBody);
    const dy=p.y-old;
    assert.ok(Math.abs(dy)<.52,JSON.stringify({x:p.x,z:p.z,y:p.y,goal}));
    delta+=dy;maxGrade=Math.max(maxGrade,Math.abs(dy));c++;
  }
  assert.fail(JSON.stringify({goal,here:[p.x,p.y,p.z]}));
}
const out=walk(648,'cloudfall'),back=walk(start,'mistTea');
assert.ok(g.cloudfallSafeTrack(584)-g.cloudfallTrack(584)>6);
assert.ok(g.cloudfallMain.some(q=>q.z===584&&q.x===g.cloudfallSafeTrack(584)));
// Every marked section is clear in both directions, not just a usable set
// of isolated points. The former center line intersects the leap platforms.
const bypassGuide=g.cloudfallMain.filter(q=>q.z>=558&&q.z<=612);
assert.ok(bypassGuide.length>=7);
for(let i=1;i<bypassGuide.length;i++){
 const a=bypassGuide[i-1],b=bypassGuide[i];
 assert.ok(g.cloudfallGuideSegment(a.x,a.z,b),'blocked forward compass segment '+a.z+' → '+b.z);
 assert.ok(g.cloudfallGuideSegment(b.x,b.z,a),'blocked reverse compass segment '+b.z+' → '+a.z);
}
assert.equal(g.cloudfallGuideSegment(g.cloudfallTrack(570),570,{x:g.cloudfallTrack(593),z:593}),false);

assert.ok(out.delta>3&&Math.abs(back.delta+out.delta)<1.1);

function to(target){
 for(let i=0;i<4400;i++){
   const dx=target.x-p.x,dz=target.z-p.z,r=Math.hypot(dx,dz);
   if(r<.7)return;
   const y=p.y;p.vx=6.2*dx/r;p.vz=6.2*dz/r;g.moveActor(p,.03,g.playerBody);g.stepCloudfallRoute();
   assert.ok(Math.abs(p.y-y)<.47,{target,y,p:[p.x,p.y,p.z]});
 }
 assert.fail(JSON.stringify({target,p:[p.x,p.y,p.z]}));
}
const pos=(z,offset=0)=>({x:g.cloudfallTrack(z)+offset,z,y:g.terrainHeight(g.cloudfallTrack(z)+offset,z)});
const coins=g.townState.silver;
walk(g.cloudfallStart.z,'cloudfall');to(g.cloudfallStart);
for(const mode of ['span','shore']){
 interact(g,'揀過瀑法');g.choose(mode==='span'?'踩木棧':'東岸乾石');
 assert.equal(g.district().cloudfallLeg,1);
 assert.equal(g.finishCloudfall(),false);
 const board=g.cloudfallSpan;
 if(mode==='span'){
   to(pos(479));to(pos(494));to(pos(502));to(board);
   assert.equal(g.cloudfallDeck(p.x,p.z),true);
   assert.ok(g.saveAdventure());const old=p.y;assert.ok(g.loadAdventure());assert.ok(Math.abs(p.y-old)<.07);
   to(pos(514));to(pos(528));
 }else{
   for(const [z,q] of [[477,10],[495,26],[505,27]])to(pos(z,q));
   to(g.cloudfallRing);assert.equal(g.cloudfallWet(p.x,p.z),false);
   for(const [z,q] of [[520,27],[528,22],[538,11],[548,0]])to(pos(z,q));
 }
 assert.equal(g.district().cloudfallLeg,2);
 walk(g.cloudfallArrival.z,'cloudfall');to(g.cloudfallArrival);
 interact(g,'睇路記');g.choose('掛路記');
 assert.equal(g.townState.silver,coins+23);assert.equal(g.district().cloudfallLast,mode);
 if(mode==='span'){walk(g.cloudfallStart.z,'cloudfall');to(g.cloudfallStart);}
}
assert.ok(g.district().cloudfallDone);
assert.equal(g.canCrossWorld(g.cloudfallTrack(510.4)+8,510.4),false);
assert.equal(g.canCrossWorld(g.cloudfallTrack(510.4),510.4),true);
const land=new Set(),pts=[];
for(let x=-1840;x<=-1630;x+=8)for(let z=306;z<=675;z+=8)
 if(g.inCloudfall(x,z)&&!g.cloudfallWet(x,z)&&!g.blockedAt(x,g.cloudfallHeight(x,z)+.03,z,g.playerBody)){land.add(x+','+z);pts.push([x,z]);}
const origin=pts.find(([x,z])=>z>=314&&z<338&&Math.abs(x-g.cloudfallTrack(z))<6);
assert.ok(origin);
const reached=new Set([origin.join(',')]),queue=[origin];
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i];
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
  const a=x+dx,b=z+dz,k=a+','+b;
  if(land.has(k)&&!reached.has(k)&&Math.abs(g.cloudfallHeight(a,b)-g.cloudfallHeight(x,z))<4.3){
   reached.add(k);queue.push([a,b]);
  }
 }
}
assert.ok(queue.length>=460,queue.length);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/乾路/);
console.log('PASS physical return, walked bridge and dry detour, wet block, real proof markers, exact deck save, one reward and measured connected dry cells',JSON.stringify({out,back,cells:queue.length}));
