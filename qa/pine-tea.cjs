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
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,
    groundAt,getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
    renderWorldGuide, getPine:()=>({west:pineWest,east:pineEast,board:pineBoard,drop:pineCourierDrop,inn:teaInn,south:pineSouth,north:pineNorth,approach:pineApproach,track:pineTrack,gate:teaGateway}),outlandRegion,canCrossWorld,visibleRouteObjective,setAtlasLayer, introTarget, introTargetFlex:()=>typeof introTargetFlex==="function"?introTargetFlex():0,introPostArt:()=>typeof introTargetPost==="object"?introTargetPost.count:0,
    canalGateway,canalArrival,canalDispatch,canalReceipt,canalSeals,jobStage,moveByRoute,district,restoreWorld,pineTeaSample,buyPineTeaSupply,openPineTeaInn,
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








const g=boot(),q=g.getPine(),dom=id=>g.document.getElementById(id),silver=()=>g.snapshot().wallet.silver;
const option=txt=>dom('jobChoices').children.find(b=>b.textContent.includes(txt));
const title=()=>dom('jobTitle').textContent;
moveTo(g,q.inn);
assert.equal(g.pineTeaSample(),null);
assert.ok(g.questPrompt()[0].includes('歇腳'));
g.player.hp=3;g.player.maxQi=141;g.player.qi=122;
interact(g,'歇腳');assert.equal(g.player.hp,g.player.maxHp);assert.equal(g.player.qi,141);
assert.equal(g.buyPineTeaSupply(),false);
const oldStock=g.state.bag.tonic;
for(const branch of ['direct','wrapped']){
 const direct=branch==='direct';
 const W=g.district();W.pineCourierEnding=branch;W.pineTasting=false;W.pineTeaDay=-1;W.jobs.pineCourier='done';
 W.jobs.teaRoad='deliver';
 assert.ok(g.questPrompt()[0].includes('交送驛信'),'original Tea Road quest takes priority');
 W.jobs.teaRoad='open';
 assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());moveTo(g,q.inn);
 assert.equal(g.pineTeaSample().name,direct?'西口焙香':'亭封嫩芽');
 const tonic=g.state.bag.tonic,stash=silver();
 assert.equal(g.district().pineTasting,false);
 interact(g,'試茶同歇腳');g.choose('試泡「');
 assert.match(title(),/先揀水/);
 assert.match(dom('jobScaleVisual').innerHTML,direct?/西口焙香/:/亭封嫩芽/);
 g.choose(direct?'等大泡停':'大泡熱水');
 assert.match(title(),/先揀水/);
 assert.equal(silver(),stash);
 assert.equal(g.state.bag.tonic,tonic);
 g.choose(direct?'大泡熱水':'等大泡停');
 assert.match(title(),/再揀茶器/);
 g.choose('公杯');
 assert.match(title(),/再揀茶器/);
 assert.equal(g.state.bag.tonic,tonic);
 g.choose(direct?'厚陶壺':'薄瓷盞');
 assert.match(title(),/茶席/);
 assert.equal(g.district().pineTasting,true);
 assert.equal(g.state.bag.tonic,tonic+1);
 g.choose('重泡一盞');
 g.choose(direct?'大泡熱水':'等大泡停');
 g.choose(direct?'厚陶壺':'薄瓷盞');
 assert.equal(g.state.bag.tonic,tonic+1);
 g.townState.silver=0;g.openPineTeaInn();
 assert.equal(option('買回氣丸').disabled,true);
 assert.equal(g.buyPineTeaSupply(),false);
 g.townState.silver=stash+32;g.openPineTeaInn();
 const funded=silver();
 g.choose('買回氣丸');
 assert.equal(g.state.bag.tonic,tonic+2);
 assert.equal(silver(),funded-12);
 assert.equal(option('今日已售').disabled,true);
 assert.ok(g.loadAdventure());moveTo(g,q.inn);
 assert.equal(g.district().pineTasting,true);assert.equal(g.buyPineTeaSupply(),false);
 moveTo(g,q.board);g.district().day++;assert.equal(g.buyPineTeaSupply(),false);
 moveTo(g,q.inn);assert.equal(g.buyPineTeaSupply(),true);assert.equal(g.state.bag.tonic,tonic+3);
}
assert.equal(g.state.bag.tonic,oldStock+6);
assert.deepEqual([g.restoreWorld({pineTasting:true,pineCourierEnding:'wrapped',pineTeaDay:0}).pineTasting,g.restoreWorld({jobs:{pineCourier:'done'},pineTasting:true,pineCourierEnding:'wrapped',pineTeaDay:999}).pineTeaDay],[false,-1]);
console.log('PASS both persisted courier endings give different water and vessel challenges, safe retries and repeat tasting, one daily purchase with reload and main-quest priority');
