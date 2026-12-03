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
    frostPassPrompt: typeof frostPassPrompt==='function'?frostPassPrompt:null,
    frostGateway: typeof frostGateway==='undefined'?null:frostGateway,
    frostArrival: typeof frostArrival==='undefined'?null:frostArrival,
    frostNotice: typeof frostNotice==='undefined'?null:frostNotice,
    frostSignals: typeof frostSignals==='undefined'?null:frostSignals,
    frostOffice: typeof frostOffice==='undefined'?null:frostOffice,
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


const pick=(g,n=0)=>g.document.getElementById('jobChoices').children[n].click();
const prompt=(g,p)=>{moveTo(g,p);const result=g.frostPassPrompt();assert.ok(result,p.name);return result;};
const walk=(g,p)=>{
  for(let n=0;n<1200;n++){
    const dx=p.x-g.player.x,dz=p.z-g.player.z,d=Math.hypot(dx,dz);
    if(d<.39){g.player.vx=g.player.vz=0;return;}
    const v=Math.min(6.9,d/.04);
    g.player.vx=dx/d*v;g.player.vz=dz/d*v;g.moveActor(g.player,.04,g.playerBody);
  }
  assert.fail('path to snow marker '+JSON.stringify([p,g.player.x,g.player.y,g.player.z]));
};
for(const [i,key] of ['ridge','sheltered'].entries()){
  const store=new Map(),g=boot(store,true);
  assert.ok(g.frostGateway&&g.frostPassPrompt,'White Snow Pass must have a real reachable entrance');
  prompt(g,g.frostGateway)[1]();pick(g);
  assert.equal(g.outlandRegion(g.player.x,g.player.z),'frost');
  walk(g,g.frostNotice);prompt(g,g.frostNotice)[1]();pick(g,i);
  assert.equal(g.state.world.jobs.frostPass,key);
  moveTo(g,g.frostSignals[1-i]);assert.equal(g.frostPassPrompt(),null,'wrong signal will not clear the route');
  moveTo(g,g.frostNotice);walk(g,g.frostSignals[i]);
  assert.equal(g.visibleRouteObjective().name,g.frostSignals[i].name);
  prompt(g,g.frostSignals[i])[1]();assert.equal(g.state.world.jobs.frostPass,'office');
  assert.equal(g.state.world.frostRoute,key);
  const saved=g.snapshot();
  assert.ok(saved.position[0]<780&&saved.frostPosition[0]>840);
  const resumed=boot(store,true);
  assert.equal(resumed.outlandRegion(resumed.player.x,resumed.player.z),'frost');
  assert.equal(resumed.state.world.frostRoute,key);
  assert.equal(resumed.visibleRouteObjective().name,resumed.frostOffice.name);
  walk(resumed,resumed.frostOffice);
  const stock=resumed.townState.silver;
  prompt(resumed,resumed.frostOffice)[1]();pick(resumed);
  assert.equal(resumed.townState.silver,stock+42);
  assert.equal(resumed.state.world.jobs.frostPass,'done');
  assert.equal(resumed.frostPassPrompt(),null);
  moveTo(resumed,resumed.frostArrival);resumed.frostPassPrompt()[1]();
  assert.equal(resumed.outlandRegion(resumed.player.x,resumed.player.z),'');
  console.log('PASS White Snow Pass',key,'physical path, correct/wrong signal, visible saved choice, reward and exit');
}
