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
  append(...kids){this.children.push(...kids);}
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
    getEstuary:()=>({cord:estuaryCord,path:estuaryTrack,net:estuaryNetShed,exit:estuaryGate,center:estuaryCenter,shore:estuaryMarketShore,inside:estuaryMarketInside,old:canalGateway,objective:estuaryMarketObjective,readout:estuaryNetReadout,turn:estuaryNetTurnCode,defaultCode:estuaryNetDefault}),groundAt,caveRoadAxis:stoneGrottoAxis,caveRoadInside:inStoneGrotto,getCliff:()=>({west:stoneGrottoStone,east:stoneGrottoCave,board:stoneGrottoBoard,westOld:stoneGateway,eastOld:grottoGateway}),getHarborVow:()=>({receipt:canalReceipt,lamps:harborVowLanterns,rack:harborVowRack,medic:harborVowMedic,lights:harborVowLampPole,bridge:canalBridgeNorth,syncHarborVowLights,pickHarborVow,turnHarborLamp,buyHarborVowTonic,giveHarborParcel}),villageActivityObjective,renderShortActivityBoard,getReplay:()=>({active:duelRematch,getRules:duelReplays,useSupply,canTravel,safeToSave,beginDuel,endSparring,stepEnemies}),getNewRoad:()=>({north:riceRainRice,south:riceRainRain,mid:riceRainBoard,axis:riceRainAxis,riceGateway,rainGateway,grainTeaEntry,trailRainEntry}),getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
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









const g=boot(),p=g.player,m=g.getEstuary();
function walk(to){
 for(let i=0;i<1250;i++){
   const dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz);
   if(d<.30)return i;
   const tur=6.1/Math.max(d,.17),y=p.y;
   p.vx=dx*tur;p.vz=dz*tur;g.moveActor(p,.030,g.playerBody);
   assert.ok(Math.abs(p.y-y)<.20,JSON.stringify([p.x,p.z,p.y-y]));
 }
 assert.fail(JSON.stringify({to,x:p.x,z:p.z}));
}
moveTo(g,m.cord);interact(g,'竹雨漁墟');g.choose('追蹤竹雨漁墟');let steps=0;
for(const k of m.path){steps+=walk(k);}
assert.equal(g.outlandRegion(p.x,p.z),'estuaryMarket'); assert.ok(steps>850);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/本地圖只作步行指引/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/竹雨漁墟/);
assert.deepEqual(g.snapshot().estuaryMarketPosition.slice(0,2),[p.x,p.z]);
assert.deepEqual(g.snapshot().position.slice(0,2),[m.old.x,m.old.z]);
assert.ok(g.saveAdventure());moveTo(g,m.cord);assert.ok(g.loadAdventure());assert.equal(g.outlandRegion(p.x,p.z),'estuaryMarket');
interact(g,'東岸界牌');g.choose('沿南岸返滄瀾外埠');
assert.ok(g.visibleRouteObjective()?.estuaryMarketLeg);
let back=0;for(const k of m.path.slice().reverse())back+=walk(k);
assert.equal(g.outlandRegion(p.x,p.z),'canal');
console.log('PASS actual terrain and path physics reach the eastern market and return to the original Harbor',steps,back);
const cells=new Set();
for(let x=1110;x<1310;x+=8)for(let z=758;z<884;z+=8){
 const y=g.terrainHeight(x,z);
 if(!m.inside(x,z)||y<=.24||g.blockedAt(x,y,z,g.playerBody))continue;
 cells.add(x+','+z);
}
const conn=new Set(['1110,790']),queue=[[1110,790]];
assert.ok(cells.has('1110,790'));
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i];
 for(const [dx,dz] of [[-8,0],[8,0],[0,-8],[0,8]]){
   const a=x+dx,b=z+dz,id=a+','+b;
   if(conn.has(id)||!cells.has(id)||Math.abs(g.terrainHeight(a,b)-g.terrainHeight(x,z))/8>.60)continue;
   conn.add(id);queue.push([a,b]);
 }
}
assert.ok(conn.size>=145,JSON.stringify({connected:conn.size,total:cells.size}));
console.log('PASS connected dry proxy + corridor on a real 8-unit nonoverlap grid',{connected:conn.size,area:conn.size*64,total:cells.size});
assert.equal(m.readout(m.defaultCode).sealed,false);
assert.equal(m.readout(0).sealed,true);assert.equal(m.readout(0).connected,9);
assert.equal(m.readout(m.turn(0,4)).sealed,false);
let solutions=0;
for(let x=0;x<262144;x++)solutions+=Number(m.readout(x).sealed);
assert.equal(solutions,32,'five symmetric straight tiles yield 32 equivalent encodings');
// Follow the actual compass from the old district to the side of the occupied net stall.
g.district().tracking='estuaryMarket';
let ticks=0;
for(;ticks<1000&&Math.hypot(p.x-m.net.x,p.z-m.net.z)>1.8;ticks++){
 const q=g.visibleRouteObjective();assert.ok(q?.estuaryMarketLeg);
 const dx=q.x-p.x,dz=q.z-p.z,span=Math.max(.16,Math.hypot(dx,dz));
 p.vx=6.15*dx/span;p.vz=6.15*dz/span;
 g.moveActor(p,.030,g.playerBody);
}
assert.ok(ticks<1000,JSON.stringify({ticks,x:p.x,z:p.z,goal:m.net}));
interact(g,'幫手補魚網');const d=g.district();
assert.equal(d.estuaryNetDone,false);const silver=g.townState.silver;
g.choose('拉緊驗網');assert.match(g.document.getElementById('jobCopy').textContent,/仲未連通/);assert.equal(g.townState.silver,silver);
const el=g.document.getElementById('jobScaleVisual');
el.children.at(-2).children[0].click();
assert.equal(d.estuaryNetCode,m.turn(m.defaultCode,0));
assert.ok(g.saveAdventure());moveTo(g,m.cord);assert.ok(g.loadAdventure());assert.equal(g.district().estuaryNetCode,m.turn(m.defaultCode,0));
interact(g,'幫手補魚網');g.choose('重新放鬆九扣');assert.equal(g.district().estuaryNetCode,m.defaultCode);
for(let i=0;i<9;i++)for(let r=0;r<4&&((g.district().estuaryNetCode>>(i*2))&3);r++)el.children.at(-2).children[i].click();
assert.equal(g.district().estuaryNetCode,0);g.choose('拉緊驗網');
assert.equal(g.district().estuaryNetDone,true);assert.equal(g.townState.silver,silver+24);
assert.ok(g.loadAdventure());assert.equal(g.district().estuaryNetDone,true);assert.equal(g.townState.silver,silver+24);
interact(g,'睇新補魚網');assert.match(g.document.getElementById('jobCopy').textContent,/新繩/);
assert.equal(g.document.getElementById('jobChoices').children.length,0);
console.log('PASS all 262,144 net encodings, non-punitive wrong attempt, actual button turns, correct reset and save, state and payout once');
