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
  capture({ get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,updateHud,
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,getSnow:()=>({stone:snowStepStone,frost:snowStepFrost,board:snowStepBoard,axis:snowStepAxis,fallback:stoneGateway}),
    danshaSpine,danshaWidth,inDansha,danshaGround,danshaNorth,danshaSouth,danshaKnots,danshaFlagWind,warmDansha,getArt:()=>danshaArt,finishDansha,nearbyTrailLeads,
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
const z0=269,z1=-295;
moveTo(g,g.safeSpawn(g.danshaSpine(z0),z0));
assert.equal(g.outlandRegion(p.x,p.z),'redPlateau');
function walk(end,key){
 const visited=new Set();let peak=0,seconds=0;
 for(let i=0;i<5700;i++){
  const delta=end-p.z;visited.add(g.outlandRegion(p.x,p.z));
  if(Math.abs(delta)<.47){assert.equal(g.outlandRegion(p.x,p.z),key);return {visited:[...visited],peak,seconds};}
  const nz=p.z+Math.sign(delta)*Math.min(2.06,Math.abs(delta)),nx=g.danshaSpine(nz),r=Math.hypot(nx-p.x,nz-p.z),y=p.y;
  p.vx=(nx-p.x)*6.6/r;p.vz=(nz-p.z)*6.6/r;g.moveActor(p,.03,g.playerBody);
  peak=Math.max(peak,Math.abs(p.y-y));seconds+=.03;
  assert.ok(Math.abs(p.y-y)<.32,JSON.stringify({x:p.x,z:p.z,old:y,new:p.y,to:end}));
 }
 assert.fail(JSON.stringify({target:[end,key],p:[p.x,p.y,p.z],where:g.outlandRegion(p.x,p.z),visited:[...visited]}));
}
function direct(target){
 for(let i=0;i<1120;i++){
  const dx=target.x-p.x,dz=target.z-p.z,r=Math.hypot(dx,dz);
  if(r<.51)return;
  const y=p.y;p.vx=dx*5.5/r;p.vz=dz*5.5/r;g.moveActor(p,.028,g.playerBody);
  assert.ok(Math.abs(y-p.y)<.34);
 }
 assert.fail(JSON.stringify({target,p:[p.x,p.y,p.z]}));
}
const cash=g.townState.silver;walk(g.danshaSouth.z,'redPlateau');
interact(g,'睇風記牌');g.choose('追蹤三風記');
assert.equal(g.district().tracking,'dansha');assert.equal(g.finishDansha(g.danshaSouth),false);
for(const i of [2,1,0]){
 const sign=g.danshaKnots[i];
 walk(sign.z,'dansha');direct(sign);
 interact(g,sign.name);g.choose(i===0?'記：向東':'記：向西');
 assert.equal(g.district().danshaMask&(1<<i),0);
 interact(g,sign.name);g.choose(i===1?'記：風布垂下':'記：向'+sign.answer);
 assert.equal(g.district().danshaMask&(1<<i),1<<i);
 let pos=[p.x,p.y,p.z];
 assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());
 assert.ok(Math.hypot(p.x-pos[0],p.y-pos[1],p.z-pos[2])<.04);
 direct({x:g.danshaSpine(p.z),z:p.z});
}
g.warmDansha(true);assert.ok(g.getArt()?.land&&g.getArt()?.walls&&g.getArt()?.posts);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/北去紅沙，南入赤雲/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/丹沙/);
walk(g.danshaNorth.z,'frontier');
interact(g,'睇風記牌');g.choose('交三風記');
assert.equal(g.district().danshaDone,true);
assert.equal(g.townState.silver,cash+34);
const b=walk(z0,'redPlateau'),a=walk(z1,'frontier');
assert.ok(g.loadAdventure());assert.equal(g.district().danshaDone,true);
assert.equal(g.finishDansha(g.danshaNorth),false);assert.equal(g.townState.silver,cash+34);
const t=17.2;assert.ok(g.danshaFlagWind(-1,t)<-.80&&g.danshaFlagWind(1,t)>.80&&Math.abs(g.danshaFlagWind(0,t))<.08);
assert.deepEqual(a.visited,['redPlateau','dansha','frontier']);
assert.deepEqual(b.visited,['frontier','dansha','redPlateau']);
const nodes=new Set(),z0grid=-40,x0grid=Math.round(g.danshaSpine(z0grid)/8)*8;
for(let x=-1576;x<=-1328;x+=8)for(let z=-312;z<=288;z+=8)
 if(g.outlandRegion(x,z)==='dansha'&&!g.blockedAt(x,g.terrainHeight(x,z)+.03,z,g.playerBody))nodes.add(x+','+z);
const queue=[[x0grid,z0grid]],seen=new Set([x0grid+','+z0grid]);assert.ok(nodes.has(x0grid+','+z0grid));
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i],y=g.terrainHeight(x,z);
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]){
  const xx=x+dx,zz=z+dz,k=xx+','+zz;
  if(nodes.has(k)&&!seen.has(k)&&Math.abs(g.terrainHeight(xx,zz)-y)<=4.3){queue.push([xx,zz]);seen.add(k);}
 }
}
assert.ok(queue.length>550,queue.length);
console.log('PASS Red Plateau to frontier and return through physical Danxia canyon and connected dry grid',{a,b,cells:queue.length,dry:64*queue.length,totalSample:nodes.size});
