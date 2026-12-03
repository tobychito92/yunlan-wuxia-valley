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
  setAttribute(key,value) { (this.attrs??={})[key]=value; }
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
    saltScaleSite,saltScaleBase,saltScaleRead,restoreWorld,openJob,
    saltRoadAxis, saltRoadHalf, saltRoadBounds, inSaltRoad, saltRoadHeight, terrainHeight,
    saltMineMouth,saltFrontMouth,saltMineGuide,saltFrontGuide,saltNoticeSites,mineArrival,mineGateway,mineRoadZ,frontierArrival,frontierGateway,
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,
    canalGateway,canalArrival,canalDispatch,canalReceipt,canalSeals,jobStage,moveByRoute,district,
    grottoGateway,grottoArrival,grottoTablet,grottoMirrors,grottoBell,grottoBarrier,inGrottoLane,grottoChannel,
    inWetTrail,wetTrailAxis,wetTrailRegion,wetTrailHeight,visibleRouteObjective,waterLevel,setAtlasLayer,trailBoard,trailRainEntry,trailCanalEntry,rainArrival,rainGateway,canCrossWorld,outlandRegion,groundAt,canalFerryX,canalFerryZ, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
  return { ...context.probe, get state() { return context.probe.state; }, document, choose, store, advanceFrame, window };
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







const g=boot(new Map(),true),el=id=>g.document.getElementById(id);
const state=()=>[g.district().saltScaleRound,g.district().saltScaleMask];
const equal=(round,mask)=>assert.deepEqual(state(),[round,mask]);
const choice=label=>el('jobChoices').children.find(n=>n.textContent.includes(label));
const assertSealDisabled=(value)=>assert.equal(choice('落印').disabled,value);
const wallet=g.townState.silver;
moveTo(g,g.saltScaleSite,0,.83);
interact(g,'試舊秤');
equal(0,0);assertSealDisabled(true);
assert.equal(el('jobScaleVisual').hidden,false);
assert.equal(el('jobScaleVisual').attrs['data-scale-state'],'light');
assert.equal(el('jobCrestKind').textContent,'白鹽對秤');
assert.match(el('jobScaleVisual').innerHTML,/<svg/);
assert.match(el('jobCopy').textContent,/鹽袋嗰邊較重/);
g.choose('放上銅');g.choose('放上鐵');
equal(0,6);assertSealDisabled(true);
assert.equal(el('jobScaleVisual').attrs['data-scale-state'],'heavy');
assert.match(el('jobCopy').textContent,/砝碼嗰邊較重/);
g.choose('拎走銅');g.choose('放上木');
assertSealDisabled(false);
assert.equal(el('jobScaleVisual').attrs['data-scale-state'],'level');
assert.match(el('jobCopy').textContent,/兩邊平衡/);
g.choose('落印');equal(1,0);
g.choose('放上鐵');equal(1,4);
assert.ok(g.saveAdventure());moveTo(g,g.saltMineMouth);assert.ok(g.loadAdventure());
equal(1,4);
interact(g,'試舊秤');g.choose('放上銅');g.choose('落印');equal(2,0);
g.choose('放上木');g.choose('放上銅');g.choose('落印');equal(3,0);
assert.equal(g.townState.silver,wallet+24);
interact(g,'看舊貨單');assert.equal(el('jobChoices').children.length,0);
assert.equal(g.townState.silver,wallet+24);
assert.equal(el('jobScaleVisual').attrs['data-scale-state'],'closed');
assert.equal((el('jobScaleVisual').innerHTML.match(/data-stamped="true"/g)||[]).length,3);
g.openJob('普通路牌','返舊谷',[],'','routes');
assert.equal(el('jobScaleVisual').hidden,true);
assert.equal(el('jobScaleVisual').innerHTML,'');
assert.ok(g.loadAdventure());
equal(3,0);assert.equal(g.townState.silver,wallet+24);
assert.equal(g.restoreWorld({saltScaleRound:2,saltScaleMask:99}).saltScaleMask,0);
assert.equal(g.restoreWorld({saltScaleRound:'3'}).saltScaleRound,0);
const old=g.restoreWorld({});assert.equal(old.saltScaleRound,0);assert.equal(old.saltScaleMask,0);
console.log('PASS actual scale prompts, missed and level choices, three physical rounds, illustrated pan states, receipt marks, dialog reset and one-time prize');
