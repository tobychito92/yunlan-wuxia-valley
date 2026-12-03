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
    chapterGuardsCleared, currentObjective, trackedObjective, stepBridgeGuide, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
function stone(g,index) {
  const [x,z,y]=g.bridgeStones[index];
  return {x,y,z};
}
function expectPoint(g,target) {
  const o=g.trackedObjective();
  assert.ok(Math.hypot(target.x-o.x,target.z-o.z)<.05,JSON.stringify(o));
  return o;
}
const game=boot();
moveTo(game,game.contacts.inn);
interact(game,'何掌櫃');game.choose('接下委託');
assert.equal(game.state.phase,'bridge');
moveTo(game,game.bridgeEntrance);
expectPoint(game,game.bridgeEntrance);
interact(game,'查看回龍橋路線');game.choose('追蹤橋西');
assert.equal(game.state.phase,'bridge');
assert.equal(game.state.route,'');
assert.match(expectPoint(game,stone(game,0)).task,/石徑 1／4/);
for(let i=0;i<3;i++){
  const target=stone(game,i);
  const actor={...target,y:target.y+2,vx:0,vy:0,vz:0,grounded:false};
  for(let frame=0;frame<75;frame++)game.moveActor(actor,.014,game.playerBody);
  assert.equal(actor.grounded,true);
  moveTo(game,actor);
  game.stepBridgeGuide();
  assert.match(expectPoint(game,stone(game,i+1)).task,new RegExp('石徑 '+(i+2)+'／4'));
  game.player.grounded=false;
  game.player.y+=1.1;
  expectPoint(game,stone(game,i+1));
}
game.player.y=-.2;
game.stepBridgeGuide();
expectPoint(game,stone(game,0));
moveTo(game,game.bridgeEntrance);
game.saveAdventure();
const reloaded=boot(game.store,true);
assert.equal(reloaded.state.phase,'bridge');
expectPoint(reloaded,stone(reloaded,0));
interact(reloaded,'查看回龍橋路線');reloaded.choose('追蹤正橋');
const guards=reloaded.enemies.filter(e=>e.group===1&&e.alive);
assert.equal(guards.length,2);
assert.ok(guards.some(e=>Math.hypot(e.x-reloaded.trackedObjective().x,e.z-reloaded.trackedObjective().z)<.05));
for(const e of guards){e.stunTimer=1;reloaded.damageEnemy(e,e.maxHp+1);}
assert.match(expectPoint(reloaded,reloaded.bridgeEntrance).task,/搜查/);
interact(reloaded,'搜查橋頭');
assert.equal(reloaded.state.route,'combat');
assert.equal(reloaded.state.phase,'search');
const alternate=boot();
moveTo(alternate,alternate.contacts.inn);
interact(alternate,'何掌櫃');alternate.choose('接下委託');
moveTo(alternate,alternate.bridgeEntrance);
interact(alternate,'查看回龍橋路線');alternate.choose('追蹤正橋');
moveTo(alternate,alternate.bridgeLanding);
interact(alternate,'沿橋側石徑潛入');
assert.equal(alternate.state.route,'qinggong');
assert.equal(alternate.state.phase,'search');
console.log('PASS optional compass choice, actual four stone landings, air and water, touch reload, live guard marker, and free route change');
