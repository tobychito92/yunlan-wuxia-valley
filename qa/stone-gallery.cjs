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
    chapterGuardsCleared, stoneEchoPrompt, stoneGalleryPanel, stoneGalleryClaim, stoneGalleryGate, stoneGround, jobStage, district, stoneGateway, stoneArrival, stoneClue, stoneGongs, stoneDoor, teaGateway, teaRoadPrompt, teaSign, outlandRegion, visibleRouteObjective, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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

const g=boot(new Map(),true),el=id=>g.document.getElementById(id),k=g.stoneGround;
function point(x,z){return {x,z,y:g.walkY(x,z)};}
const outside=point(k.gateX,k.gateZ+3.4),inner=point(k.gateX,k.gateZ-3.4);
const doorBlocked=()=>g.blockedAt(k.gateX,k.gateY+.17,k.gateZ,g.playerBody,false);
const stock=()=>g.state.rpg.owned.filter(v=>v.startsWith('stone')&&v.endsWith('Seal'));
function moveTight(target,limit){
  for(let i=0;i<limit;i++){
    const dx=target.x-g.player.x,dz=target.z-g.player.z,l=Math.hypot(dx,dz);
    if(l<.19)return;
    g.player.vx=6.3*dx/l;g.player.vz=6.3*dz/l;g.moveActor(g.player,.029,g.playerBody);
  }
}
moveTo(g,outside);assert.equal(doorBlocked(),true);
moveTight(inner,90);assert.ok(g.player.z>k.gateZ,'sealed threshold must stop normal walking');
moveTo(g,inner);assert.equal(doorBlocked(),false,'older saves behind decorative leaf are not trapped');
moveTo(g,g.stoneGalleryPanel);assert.equal(g.stoneGalleryClaim('stoneClearSeal'),false,'never early claim, even from an old inside save');
moveTo(g,g.stoneDoor);g.district().jobs.stoneEcho='return';const cash=g.townState.silver;
g.stoneEchoPrompt()[1]();g.choose('收下守谷牌');
assert.equal(g.jobStage('stoneEcho'),'done');assert.equal(g.townState.silver,cash+34);
moveTo(g,outside);assert.equal(doorBlocked(),false);
assert.ok(g.visibleRouteObjective().name.includes('碑廊'));
moveTight(g.stoneGalleryPanel,160);assert.ok(Math.hypot(g.player.x-g.stoneGalleryPanel.x,g.player.z-g.stoneGalleryPanel.z)<.25,JSON.stringify([g.player.x,g.player.y,g.player.z,g.stoneGalleryPanel,g.stoneGalleryGate.isOpen()]));
assert.ok(g.stoneEchoPrompt()?.[0].includes('碑廊'));
const save=g.snapshot(),slot=g.store;
g.stoneEchoPrompt()[1]();g.choose('取清音行旅印');assert.deepEqual(stock(),['stoneClearSeal']);
assert.equal(g.district().stoneGallerySeal,'stoneClearSeal');
assert.equal(g.stoneGalleryClaim('stoneSolidSeal'),false);
assert.equal(g.state.rpg.equipped.charm,'reedKnot','does not overwrite current gear');
const qi=g.player.maxQi;
assert.match(g.changeGear('stoneClearSeal'),/已穿戴/);assert.equal(g.player.maxQi-qi,14);
assert.ok(g.saveAdventure());const reload=boot(slot,true);
assert.equal(reload.state.world.stoneGallerySeal,'stoneClearSeal');
assert.equal(reload.state.rpg.equipped.charm,'stoneClearSeal');
assert.equal(reload.stoneGalleryClaim('stoneSolidSeal'),false);
const alternative=boot(new Map([['yunlan_wuxia_save_v1',JSON.stringify({version:3,active:0,slots:[save,null,null],backups:[null,null,null]})]]),true);
assert.ok(alternative.stoneGalleryClaim('stoneSolidSeal'));
assert.equal(alternative.state.world.stoneGallerySeal,'stoneSolidSeal');
const stamina=alternative.combat.maxStamina;
alternative.changeGear('stoneSolidSeal');
assert.equal(alternative.combat.maxStamina-stamina,9);
assert.equal(alternative.itemCatalog.stoneSolidSeal.stats.break,4);
console.log('PASS stone gate physical before/after, old-inside escape, real walk to the gallery, mutually exclusive stat rewards, replay lock and reload');
