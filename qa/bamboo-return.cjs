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
    cloudfallStart,cloudfallArrival,cloudfallSpan,cloudfallRing,cloudfallDeck,cloudfallWet,stepCloudfallRoute,finishCloudfall,
    bambooReturnAxis,bambooReturnWidth,inBambooReturn,bambooReturnHeight,bambooWest,bambooEast,bambooKilns,bambooRouteObjective,finishBambooReturn,prepareBambooReturn,getBambooArt:()=>bambooReturnArt,cloudfallLip,cloudfallTrack,inCloudfall,cloudfallHeight,mistTeaRoad,mistTeaLine,inMistTea,mistTeaHeight,plateauSafeRoad,redPlateauHeight,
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











const g=boot(), p=g.player;
const x0=-1747,x1=-1053,z0=g.bambooReturnAxis(x0);
const start=g.safeSpawn(x0,z0);moveTo(g,start);
assert.equal(g.outlandRegion(p.x,p.z),'cloudfall');
function walk(x1,key){
 const visited=new Set();let max=0,seconds=0;
 for(let i=0;i<6500;i++){
  const dx=x1-p.x;visited.add(g.outlandRegion(p.x,p.z));
  if(Math.abs(dx)<.45){assert.equal(g.outlandRegion(p.x,p.z),key);return {visited:[...visited],max,seconds};}
  const nx=p.x+Math.sign(dx)*Math.min(2.05,Math.abs(dx)),nz=g.bambooReturnAxis(nx),r=Math.hypot(nx-p.x,nz-p.z),y=p.y;
  p.vx=(nx-p.x)*6.8/r;p.vz=(nz-p.z)*6.8/r;g.moveActor(p,.03,g.playerBody);
  max=Math.max(max,Math.abs(p.y-y));seconds+=.03;
  assert.ok(Math.abs(p.y-y)<.32,JSON.stringify({x:p.x,z:p.z,old:y,new:p.y}));
 }
 assert.fail(JSON.stringify({target:[x1,key],p:[p.x,p.y,p.z],where:g.outlandRegion(p.x,p.z),visited:[...visited]}));
}
const coins=g.townState.silver;
function ramble(tx,tz){
 for(let i=0;i<7300;i++){
   const dx=tx-p.x,dz=tz-p.z,r=Math.hypot(dx,dz);
   if(r<.45)return;
   const y=p.y;p.vx=6.5*dx/r;p.vz=6.5*dz/r;g.moveActor(p,.03,g.playerBody);
   assert.ok(Math.abs(y-p.y)<.35);
 }
 assert.fail(JSON.stringify({target:[tx,tz],p:[p.x,p.y,p.z],area:g.outlandRegion(p.x,p.z)}));
}
ramble(g.bambooWest.x,g.bambooWest.z);
interact(g,'睇回路牌');g.choose('追蹤舊窯手札');
assert.equal(g.district().tracking,'bambooReturn');
assert.equal(g.finishBambooReturn(g.bambooWest),false);
for(let i=0;i<2;i++){
 const k=g.bambooKilns[i];
 walk(k.x,'bambooReturn');ramble(k.x,k.z);
 interact(g,k.name);g.choose('拓印入手札');
 assert.equal(g.district().bambooRunMask,i===0?1:3);
 const old={x:p.x,y:p.y,z:p.z};
 assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());
 assert.ok(Math.hypot(p.x-old.x,p.y-old.y,p.z-old.z)<.05);
 assert.equal(g.district().tracking,'bambooReturn');
 ramble(k.x,g.bambooReturnAxis(k.x));
}
g.prepareBambooReturn(true);assert.ok(g.getBambooArt()?.land&&g.getBambooArt()?.leaves&&g.getBambooArt()?.props);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/西去雲瀑，東返青砂/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/墨竹/);
walk(g.bambooEast.x,'mine');
interact(g,'睇回路牌');g.choose('交舊窯手札');
assert.equal(g.district().bambooRunDone,true);assert.equal(g.townState.silver,coins+27);
const b=walk(x0,'cloudfall'),a=walk(x1,'mine');
assert.equal(g.finishBambooReturn(g.bambooEast),false);assert.equal(g.townState.silver,coins+27);
assert.deepEqual(a.visited,['cloudfall','bambooReturn','mine']);
assert.deepEqual(b.visited,['mine','bambooReturn','cloudfall']);
const nodes=new Set(),xA=-1512,zA=Math.round(g.bambooReturnAxis(xA)/8)*8;
for(let x=-1752;x<=-1048;x+=8)for(let z=336;z<=712;z+=8)
 if(g.outlandRegion(x,z)==='bambooReturn'&&!g.blockedAt(x,g.terrainHeight(x,z)+.03,z,g.playerBody))nodes.add(x+','+z);
const queue=[[xA,zA]],reached=new Set([xA+','+zA]);assert.ok(nodes.has(xA+','+zA));
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i],y=g.terrainHeight(x,z);
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
   const nx=x+dx,nz=z+dz,k=nx+','+nz;
   if(nodes.has(k)&&!reached.has(k)&&Math.abs(g.terrainHeight(nx,nz)-y)<4.3){queue.push([nx,nz]);reached.add(k);}
 }
}
assert.ok(queue.length>620,queue.length);
console.log('PASS both continuous return seams roundtrip without teleport, connected non-overlapping dry cells',{a,b,cells:queue.length,dry:64*queue.length,totalSample:nodes.size});
