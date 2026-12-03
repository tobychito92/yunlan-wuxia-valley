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





const h=boot(new Map(),true);
const el=id=>h.document.getElementById(id);
h.district().jobs.rainWalk='done';
h.district().jobs.canalCargo='inspect';
moveTo(h,h.trailCanalEntry);
h.setAtlasLayer(true);
const cards=el('mapOverviewRoutes').children;
assert.equal(cards.length,9);
const card=name=>cards.find(c=>c.attrs['aria-label'].startsWith('追蹤'+name));
assert.equal(card('雨林苔谷').attrs['data-progress'],'done');
assert.equal(card('滄瀾外埠').attrs['data-progress'],'active');
assert.equal(card('滄瀾外埠').attrs['data-current'],'true');
assert.equal(card('茶馬古道').attrs['data-progress'],'open');
assert.match(card('西南礦谷').attrs['aria-label'],/扳道運礦.*未接案/);
assert.match(card('紅沙邊城').attrs['aria-label'],/風障送燈.*未接案/);
assert.equal(card('茶馬古道').attrs['data-current'],'false');
assert.match(card('茶馬古道').attrs['aria-label'],/山道護運/);
assert.match(card('雨林苔谷').attrs['aria-label'],/已交卷/);
assert.match(card('滄瀾外埠').attrs['aria-label'],/查辦中.*身處此地/);
assert.equal(el('mapOverviewTally').textContent,'已交卷 1／9');
assert.ok(cards.every(c=>c.children[0].innerHTML.includes('<svg')));
const before=h.snapshot();
card('雨林苔谷').click();
const after=h.snapshot();
assert.equal(h.district().tracking,'rainWalk');
assert.equal(card('雨林苔谷').attrs['aria-pressed'],'true');
assert.equal(card('雨林苔谷').attrs['data-progress'],'done');
assert.deepEqual(before.position,after.position);
assert.deepEqual(before.canalPosition,after.canalPosition);
assert.equal(h.townState.silver,before.wallet.silver);
assert.match(el('mapOverviewStatus').textContent,/由南澗棧道直行/);
assert.equal(el('mapOverviewTally').textContent,'已交卷 1／9');
h.setAtlasLayer(false);
assert.ok(el('mapOverviewLayer').hidden);
console.log('PASS nine illustrated routes; actual job stages and current region; selected route points to wet trail without position or reward mutation');

h.district().tracking='frontierTorch';
el('guideTab-quest').click();
const journal=el('worldJournal');
const ledger=journal.children.find(node=>node.className==='outland-ledger');
assert.ok(ledger);
assert.equal(ledger.children.length,9);
assert.ok(ledger.children.every(c=>c.children[0].innerHTML.includes('<svg')));
const frontierCard=ledger.children.find(c=>c.className.includes('frontier'));
const mineCard=ledger.children.find(c=>c.className.includes('mine'));
assert.match(frontierCard.children[2].textContent,/避風/);
assert.match(mineCard.children[2].textContent,/青旗/);
assert.equal(frontierCard.children[3].attrs['aria-pressed'],'true');
const selector=journal.children.find(node=>node.attrs?.['aria-label']==='羅盤追蹤');
assert.equal(selector.value,'frontierTorch');
assert.equal(selector.children.filter(node=>node.value==='canalCargo').length,1);
assert.equal(selector.children.filter(node=>node.value==='frontierTorch').length,1);
assert.ok(selector.children.some(node=>node.value==='rainWalk'));
mineCard.children[3].click();
assert.equal(h.district().tracking,'mineCart');
console.log('PASS actual journal tab opens with all nine illustrated entries and keeps tracking before accepting a job');

h.district().tracking='canalCargo';
h.setAtlasLayer(true);
const plate=el('overviewSketchPins');
assert.equal(plate.children.length,10,'nine route pins plus old valley');
const pin=name=>plate.children.find(c=>c.attrs['data-key']===name);
assert.ok(pin('main').textContent.includes('舊谷')||pin('main').children.some(n=>n.textContent==='舊谷'));
assert.equal(pin('canalCargo').attrs['aria-current'],'location');
assert.equal(pin('canalCargo').attrs['aria-pressed'],'true');
assert.equal(pin('frostPass').attrs['aria-pressed'],'false');
assert.ok(parseFloat(pin('frontierTorch').style['--pin-x'])<parseFloat(pin('riceCanal').style['--pin-x']));
assert.ok(parseFloat(pin('frostPass').style['--pin-y'])<parseFloat(pin('rainWalk').style['--pin-y']));
const at={x:h.player.x,z:h.player.z};
const wallet=h.townState.silver;
pin('frontierTorch').click();
assert.equal(h.district().tracking,'frontierTorch');
assert.equal(pin('frontierTorch').attrs['aria-pressed'],'true');
assert.equal(pin('canalCargo').attrs['aria-current'],'location');
assert.equal(pin('canalCargo').attrs['aria-pressed'],'false');
assert.deepEqual(at,{x:h.player.x,z:h.player.z});
assert.equal(h.townState.silver,wallet);
assert.equal(el('mapOverviewRoutes').children.find(c=>c.attrs['aria-label'].startsWith('追蹤紅沙邊城')).attrs['aria-pressed'],'true');
assert.match(el('mapOverviewStatus').textContent,/紅沙邊城/);
console.log('PASS overview positions, current-location and selected-route semantics, map/card sync, no teleport or reward');
