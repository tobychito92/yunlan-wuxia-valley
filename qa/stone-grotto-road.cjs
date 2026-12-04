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
    groundAt,caveRoadAxis:stoneGrottoAxis,caveRoadInside:inStoneGrotto,getCliff:()=>({west:stoneGrottoStone,east:stoneGrottoCave,board:stoneGrottoBoard,westOld:stoneGateway,eastOld:grottoGateway}),getHarborVow:()=>({receipt:canalReceipt,lamps:harborVowLanterns,rack:harborVowRack,medic:harborVowMedic,lights:harborVowLampPole,bridge:canalBridgeNorth,syncHarborVowLights,pickHarborVow,turnHarborLamp,buyHarborVowTonic,giveHarborParcel}),villageActivityObjective,renderShortActivityBoard,getReplay:()=>({active:duelRematch,getRules:duelReplays,useSupply,canTravel,safeToSave,beginDuel,endSparring,stepEnemies}),getNewRoad:()=>({north:riceRainRice,south:riceRainRain,mid:riceRainBoard,axis:riceRainAxis,riceGateway,rainGateway,grainTeaEntry,trailRainEntry}),getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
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









const g=boot(),p=g.player,q=g.getCliff();
function go(x,z,limited=330,ymax=.19){
 for(let i=0;i<limited;i++){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),old=p.y;if(d<.24)return true;
  p.vx=6.35*dx/d;p.vz=6.35*dz/d;g.moveActor(p,.028,g.playerBody);
  if(Math.abs(p.y-old)>ymax||!Number.isFinite(p.y))return false;
 }
 return false;
}
for(const [dir,start,end,key,expected] of [[1,q.west,q.east,'stoneGrottoEast',['stone','stoneGrotto','grotto']],[-1,q.east,q.west,'stoneGrottoWest',['grotto','stoneGrotto','stone']]]){
 moveTo(g,start);interact(g,'風磐斷徑');g.choose(dir>0?'步行入梵影石窟':'步行返石林裂谷');
 assert.equal(g.district().tracking,key);
 const seen=new Set([g.outlandRegion(p.x,p.z)]);let n=0;
 for(;n<2000&&g.outlandRegion(p.x,p.z)!==expected[2];n++){
  const v=g.visibleRouteObjective();assert.ok(v?.stoneGrottoLeg,JSON.stringify([p.x,p.z,v]));
  const dx=v.x-p.x,dz=v.z-p.z,d=Math.max(.18,Math.hypot(dx,dz)),y=p.y;
  p.vx=6.2*dx/d;p.vz=6.2*dz/d;g.moveActor(p,.029,g.playerBody);
  assert.ok(Math.abs(p.y-y)<.19);seen.add(g.outlandRegion(p.x,p.z));
 }
 assert.ok(n<2000,JSON.stringify([p.x,p.z,n]));
 assert.deepEqual([...seen],expected);assert.ok(go(end.x,end.z));
 console.log('PASS real compass and collision through both Cliff path seams',dir,n);
}
moveTo(g,q.board);g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/東面梵影石窟，西面石林裂谷/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/風磐斷徑/);
assert.deepEqual(g.snapshot().stoneGrottoPosition.slice(0,2),[p.x,p.z]);
assert.deepEqual(g.snapshot().position.slice(0,2),[q.eastOld.x,q.eastOld.z]);
assert.ok(g.saveAdventure());moveTo(g,q.west);assert.ok(g.loadAdventure());assert.deepEqual([p.x,p.z],[q.board.x,q.board.z]);
g.district().tracking='off';assert.equal(g.visibleRouteObjective(),null);
g.district().tracking='storyHome';assert.ok(g.visibleRouteObjective().returnStory);
moveTo(g,q.west);g.district().tracking='grottoLight';assert.ok(g.visibleRouteObjective().stoneGrottoLeg);
moveTo(g,q.east);g.district().tracking='stoneEcho';assert.ok(g.visibleRouteObjective().stoneGrottoLeg);
let dry=0,eligible=0;
for(let x=998;x<=1166;x+=8)for(let z=-242;z<=-102;z+=8){
 if(![-4,4].every(dx=>[-4,4].every(dz=>g.caveRoadInside(x+dx,z+dz))))continue;
 eligible++;
 const y=g.terrainHeight(x,z);if(y<=g.waterLevel+.17)continue;
 let linked=false;
 for(const dx of [0,2.5,-2.5,4,-4]){
  const a=x+dx;if(!g.caveRoadInside(a,g.caveRoadAxis(a)))continue;
  const b=g.caveRoadAxis(a);moveTo(g,g.safeSpawn(a,b));
  if(go(x,z,180)&&go(a,b,180)){linked=true;break;}
 }
 if(linked)dry++;
}
assert.ok(dry>=55&&dry/eligible>.60,JSON.stringify({dry,eligible}));console.log('PASS new local and global guide, old-position fallback, saved tracker, strict new reachable dry mesh',{dry,eligible,area:dry*64});
