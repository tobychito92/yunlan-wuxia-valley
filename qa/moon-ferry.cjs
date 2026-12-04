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
    getMoon:()=>({moonBanks,moonBoatPosition,moonIslandRho,moonOverlook,moonPierY,moonPierFoot,jadeLakeRoad,moonFerry,moonFerryStart,cancelMoonFerry,stepMoonFerry,moonObjective,jadeLakeWet,canalGateway}),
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









const g=boot(),m=g.getMoon(),p=g.player,[shore,isle]=m.moonBanks;
function walk(t,cap=1300){
 for(let i=0;i<cap;i++){
  const dx=t.x-p.x,dz=t.z-p.z,r=Math.max(.12,Math.hypot(dx,dz));
  if(r<.28&&Math.abs(p.y-t.y)<.42)return i;
  const y=p.y;p.vx=4.61*dx/r;p.vz=4.61*dz/r;g.moveActor(p,.03,g.playerBody);
  assert.ok(Math.abs(y-p.y)<.54,JSON.stringify({t,y,p:[p.x,p.y,p.z],i}));
 }
 assert.fail(JSON.stringify({t,p:[p.x,p.y,p.z],where:g.outlandRegion(p.x,p.z)}));
}
function sail(to,rider){
 let start=m.moonBoatPosition().z,side=m.moonFerry.bank;
 assert.notEqual(side,to);
 const q=m.moonFerry.trip;assert.equal(q.rider,rider);
 for(let j=0;j<100;j++)assert.equal(m.stepMoonFerry(.03),rider);
 const mid=m.moonBoatPosition().z;
 assert.ok(Math.abs(mid-start)>7.2,JSON.stringify({mid,start}));
 if(rider){
  assert.equal(p.z,mid);assert.equal(g.saveAdventure(),false);
  assert.ok(m.jadeLakeWet(p.x,p.z));assert.equal(g.canCrossWorld(p.x,p.z),false);
 }
 for(let j=0;j<130&&m.moonFerry.trip;j++)m.stepMoonFerry(.031);
 assert.equal(m.moonFerry.trip,null);assert.equal(m.moonFerry.bank,to);
 if(rider)assert.ok(Math.abs(p.y-m.moonBanks[to].y)<.01);
}
const st=g.safeSpawn(shore.x,m.jadeLakeRoad(shore.x)+.7);moveTo(g,st);
const down=walk(shore);
interact(g,'問渡');g.choose('上船');assert.ok(m.moonFerry.trip?.rider);
for(let j=0;j<43;j++)m.stepMoonFerry(.032);
assert.equal(m.cancelMoonFerry(),true);assert.ok(Math.abs(p.z-shore.z)<.02);
interact(g,'問渡');g.choose('上船');sail(1,true);
const dry=g.safeSpawn(isle.x,875.82);const islandWalk=walk({x:isle.x,z:877.15,y:m.moonPierY(877.15)})+walk(dry)+walk(m.moonOverlook);
assert.ok(m.moonIslandRho(p.x,p.z)<.66);interact(g,'歇腳睇湖');g.choose('指路去島頭返城');
assert.ok(g.saveAdventure());const snap=g.snapshot();assert.ok(snap.jadeLakePosition);assert.deepEqual(snap.position.slice(0,2),[m.canalGateway.x,m.canalGateway.z]);
const u=boot(g.store);assert.ok(u.loadAdventure());assert.ok(m.moonIslandRho(u.player.x,u.player.z)<.66);
const dock=walk(dry)+walk({x:isle.x,z:877.15,y:m.moonPierY(877.15)})+walk(isle);assert.ok(g.saveAdventure());
assert.ok(g.snapshot().savedMoonPierY);assert.ok(g.loadAdventure());assert.ok(Math.abs(p.y-isle.y)<.09);
// New worlds and reloads start the boat on the town bank; call it from island.
m.moonFerry.bank=0;
interact(g,'問渡');g.choose('叫木船');sail(1,false);
interact(g,'問渡');g.choose('上船');sail(0,true);
assert.ok(Math.abs(p.z-shore.z)<.02);assert.equal(g.canCrossWorld(shore.x,(shore.z+isle.z)*.5),false);
console.log('PASS physical gangplanks, moving ferry in both directions, cancel/call and valid island/pier saves while water is still blocked on foot',{down,islandWalk,dock});
