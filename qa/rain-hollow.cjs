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
  setAttribute(key,value) { (this.attrs ??= {})[key]=value; }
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
    rainWalkPrompt: typeof rainWalkPrompt==='function'?rainWalkPrompt:null,
    rainCanopyPrompt: typeof rainCanopyPrompt==='function'?rainCanopyPrompt:null,
    rainCanopyDecks: typeof rainCanopyDecks==='undefined'?null:rainCanopyDecks,
    stepRainCanopy: typeof stepRainCanopy==='function'?stepRainCanopy:null,
    terrainHeight,

    rainGateway: typeof rainGateway==='undefined'?null:rainGateway,
    rainArrival: typeof rainArrival==='undefined'?null:rainArrival,
    rainShelter: typeof rainShelter==='undefined'?null:rainShelter,
    rainPlants: typeof rainPlants==='undefined'?null:rainPlants,
    chapterGuardsCleared, stoneEchoPrompt, stoneGateway, stoneArrival, stoneClue, stoneGongs, stoneDoor, teaGateway, teaRoadPrompt, teaSign, outlandRegion, visibleRouteObjective, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
  const notes=[];
  const audioParam={setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}};
  window.AudioContext=class {
    constructor(){this.currentTime=2;this.state='running';this.sampleRate=8000;}
    createGain(){return {connect(){},gain:{...audioParam}};}
    createOscillator(){return {connect(){},start(){},stop(){},frequency:{...audioParam,setValueAtTime(f,time){notes.push([f,time]);}}};}
    createBuffer(channels,count){return {getChannelData:()=>new Float32Array(count)};}
    createBufferSource(){return {connect(){},start(){},stop(){}};}
    createBiquadFilter(){return {connect(){},frequency:{...audioParam}};}
  };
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
  return { ...context.probe, get state() { return context.probe.state; }, document, choose, store, advanceFrame, window, notes };
}
function moveTo(g, target, dx = 0, dz = 0) {
  const pos = dx || dz ? g.safeSpawn(target.x + dx, target.z + dz) : { x: target.x, y: target.y, z: target.z };
  Object.assign(g.player, pos, { grounded: true, vx: 0, vy: 0, vz: 0 });
}

const store=new Map(),g=boot(store,true);
assert.ok(g.rainGateway&&g.rainWalkPrompt,'rainforest pilot has a real entry');
const prompt=(game,target)=>{moveTo(game,target);const action=game.rainWalkPrompt();assert.ok(action,target.name);return action;};
const pick=(game,n=0)=>game.document.getElementById('jobChoices').children[n].click();
const walk=(game,point)=>{
  for(let i=0;i<1200;i++){
    const dx=point.x-game.player.x,dz=point.z-game.player.z,d=Math.hypot(dx,dz);
    if(d<.39){game.player.vx=game.player.vz=0;return;}
    const v=Math.min(7,d/.04);game.player.vx=dx/d*v;game.player.vz=dz/d*v;
    game.moveActor(game.player,.04,game.playerBody);
  }
  assert.fail('cannot walk to '+point.name);
};
prompt(g,g.rainGateway)[1]();pick(g);assert.equal(g.outlandRegion(g.player.x,g.player.z),'rain');
walk(g,g.rainShelter);prompt(g,g.rainShelter)[1]();pick(g);assert.equal(g.state.world.jobs.rainWalk,'find');
assert.equal(g.visibleRouteObjective().name,g.rainPlants[0].name);
g.document.getElementById('mapBtn').click();
assert.match(g.document.getElementById('mapNote').textContent,/目標.*月紋葉.*不設傳送/);
g.document.getElementById('closeMap').click();
walk(g,g.rainPlants[1]);prompt(g,g.rainPlants[1])[1]();assert.equal(g.state.world.rainHerbs,2,'can gather either first');
assert.equal(g.rainWalkPrompt(),null,'flora cannot be collected repeatedly');
walk(g,g.rainPlants[0]);prompt(g,g.rainPlants[0])[1]();assert.equal(g.state.world.jobs.rainWalk,'return');
assert.equal(g.visibleRouteObjective().name,g.rainShelter.name);
const saved=g.snapshot();assert.ok(saved.position[0]<780&&saved.rainPosition[0]>840);
const resumed=boot(store,true);assert.equal(resumed.outlandRegion(resumed.player.x,resumed.player.z),'rain');
assert.equal(resumed.state.world.rainHerbs,3);
walk(resumed,resumed.rainShelter);
const before=resumed.townState.silver;
prompt(resumed,resumed.rainShelter)[1]();pick(resumed);
assert.equal(resumed.state.world.jobs.rainWalk,'done');assert.equal(resumed.townState.silver,before+38);
assert.equal(resumed.rainWalkPrompt(),null);
assert.ok(resumed.rainCanopyPrompt(),'completed herbal route unlocks distinct vertical gameplay');
resumed.rainCanopyPrompt()[1]();pick(resumed);
assert.equal(resumed.state.world.jobs.rainCanopy,'first');
const decks=resumed.rainCanopyDecks;
assert.equal(decks.length,3);
const first=decks[0];
Object.assign(resumed.player,{x:first.x,y:resumed.terrainHeight(first.x,first.z),z:first.z,grounded:true,vx:0,vy:0,vz:0});
resumed.stepRainCanopy();
assert.equal(resumed.state.world.jobs.rainCanopy,'first','same ground coordinates do not clear an overhead mark');
const line=resumed.safeSpawn(first.x-3.15,first.z);
Object.assign(resumed.player,{...line,grounded:true,vx:0,vy:0,vz:0});
function jumpTo(point){
  const actor=resumed.player;
  actor.grounded=false;actor.vy=8.1;
  for(let i=0;i<105;i++){
    const dx=point.x-actor.x,dz=point.z-actor.z,d=Math.hypot(dx,dz);
    if(d<.15)actor.vx=actor.vz=0;
    else {const speed=Math.min(7.4,d/.025);actor.vx=dx/d*speed;actor.vz=dz/d*speed;}
    resumed.moveActor(actor,.025,resumed.playerBody);
    if(actor.grounded&&Math.abs(actor.y-point.y)<.12&&d<1.0)return;
  }
  assert.fail('Jump could not land on '+JSON.stringify([point,actor.x,actor.y,actor.z]));
}
for(const [i,deck] of decks.entries()){
  assert.equal(resumed.visibleRouteObjective().name,deck.name);
  jumpTo(deck);
  resumed.stepRainCanopy();
  assert.equal(resumed.state.world.jobs.rainCanopy,['second','third','return'][i]);
}
walk(resumed,resumed.rainShelter);
resumed.rainCanopyPrompt()[1]();pick(resumed);
assert.equal(resumed.state.world.jobs.rainCanopy,'done');
assert.equal(resumed.townState.silver,before+38+24);
assert.equal(resumed.rainCanopyPrompt(),null);
console.log('PASS physical three-platform jumping, reject under-deck bypass, crown route compass and once-only summit reward');

walk(resumed,resumed.rainArrival);prompt(resumed,resumed.rainArrival)[1]();
assert.equal(resumed.outlandRegion(resumed.player.x,resumed.player.z),'');
console.log('PASS rainforest gateway, real paths both directions, any-order identification, no duplicates, legacy fallback, reload and return');
