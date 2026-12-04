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
  append(...children) { this.children.push(...children); }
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
  capture({ricePressDesk,ricePressObjective,riceMealChoices,serveRiceMeal,openRiceMeal,openRicePress,openRiceFlowLedger,restoreWorld, get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,updateHud,
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,getSnow:()=>({stone:snowStepStone,frost:snowStepFrost,board:snowStepBoard,axis:snowStepAxis,fallback:stoneGateway}),
    groundAt,getFlow:()=>({posts:riceFlowPosts,read:riceFlowLevel,set:riceFlowSet,check:riceFlowBalanced,used:riceFlowUsed,tryTake:finishRiceFlow,adjust:adjustRiceFlow}),getNewRoad:()=>({north:riceRainRice,south:riceRainRain,mid:riceRainBoard,axis:riceRainAxis,riceGateway,rainGateway,grainTeaEntry,trailRainEntry}),getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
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









const g=boot(new Map(),true),q=g.getNewRoad(),f=g.getFlow(),d=()=>g.district(),el=id=>g.document.getElementById(id);
const ledger=()=>{moveTo(g,q.mid);interact(g,'石渠南徑');g.choose('讀三眼渠分水簿');};
const gate=(index,level)=>{
 const p=f.posts[index];moveTo(g,p);interact(g,p.name);g.choose(level+' 籌');
};
assert.equal(g.serveRiceMeal('congee'),false);
ledger();assert.ok(!el('jobChoices').children.some(n=>n.textContent.includes('阿月')));
g.choose('接分水簿');gate(1,1);gate(2,3);ledger();g.choose('驗水同交簿');
assert.equal(d().riceFlowDone,true);
const phase=g.state.phase,silver=g.townState.silver,xp=g.state.xp,riceWork=d().ricePressPaidDay,beforeTrack=d().tracking;
ledger();g.choose('讀阿月手記');assert.match(el('jobCopy').textContent,/你留咗兩籌/);g.choose('收下阿月口信');
assert.equal(d().tracking,beforeTrack);
assert.equal(d().riceMeal.invited,true);
assert.equal(g.serveRiceMeal('congee'),false);
ledger();g.choose('重讀阿月手記');g.choose('沿渠指路去舂米棚');
assert.equal(d().tracking,'ricePress');
const startZ=g.player.z;
let frames=0,worst=0;
for(;frames<950&&Math.hypot(g.ricePressDesk.x-g.player.x,g.ricePressDesk.z-g.player.z)>1.35;frames++){
 const now=g.ricePressObjective(),dx=now.x-g.player.x,dz=now.z-g.player.z,l=Math.max(.04,Math.hypot(dx,dz));
 const before=g.player.y;
 g.player.vx=5.8*dx/l;g.player.vz=5.8*dz/l;
 g.moveActor(g.player,.03,g.playerBody);
 worst=Math.max(worst,Math.abs(g.player.y-before));
}
assert.ok(frames<950,`ground route stuck at ${g.player.x},${g.player.z}`);
assert.ok(g.player.z-startZ>20&&worst<.24);
interact(g,'石渠舂米棚');
assert.ok(el('jobChoices').children.some(n=>n.textContent.includes('開工 · 慢拍')));
g.choose('岑叔 · 一鍋新米');
assert.ok(el('jobChoices').children.find(n=>n.textContent==='暖米粥').disabled);
g.player.hp=g.player.maxHp-48;g.player.qi=g.player.maxQi-50;
g.openRiceMeal();g.choose('暖米粥');
assert.equal(g.player.hp,g.player.maxHp-13);assert.equal(g.player.qi,g.player.maxQi-50);
assert.match(el('jobCopy').textContent,/鍋巴.*35 氣血/);
assert.equal(g.serveRiceMeal('tea'),false);
assert.equal(d().ricePressPaidDay,riceWork);
assert.equal(g.townState.silver,silver);assert.equal(g.state.xp,xp);assert.equal(g.state.phase,phase);
const loaded=boot(g.store,true);assert.equal(loaded.district().riceMeal.last,'congee');
assert.equal(loaded.district().riceMeal.servedDay,loaded.district().day);
moveTo(loaded,loaded.ricePressDesk);loaded.openRiceMeal();assert.match(loaded.document.getElementById('jobCopy').textContent,/啱啱食咗/);
assert.equal(loaded.serveRiceMeal('tea'),false);
loaded.district().day++;loaded.player.qi=10;
loaded.openRiceMeal();assert.match(loaded.document.getElementById('jobCopy').textContent,/上次你揀咗暖米粥/);
loaded.choose('米香清茶');assert.equal(loaded.player.qi,40);
assert.equal(loaded.district().riceMeal.last,'tea');
assert.equal(loaded.restoreWorld({riceMeal:{invited:true,last:'congee',servedDay:0}}).riceMeal,null);
console.log('PASS real sluice quest→local note→physical path to mill; rice rest choices affect real resources, same-day/reload limits and new-day replay validated');
