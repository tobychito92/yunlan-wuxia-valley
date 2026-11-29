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
    serviceEntrance, townState, clearControls, particles, projectiles, rings, flares, stepProjectilesAndVfx, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
function defeat(g, enemy) {
  enemy.stunTimer = 1;
  g.damageEnemy(enemy, enemy.maxHp + 1);
  assert.equal(enemy.alive, false);
}
function finishEscort(g, path, kind, record) {
  for (let i = 0; i < path.length; i++) {
    const goal = path[i];
    const npc = kind === 'apprentice' ? g.contacts.apprentice : g.contacts.merchant;
    moveTo(g, goal);
    if (Math.hypot(npc.x - g.player.x, npc.z - g.player.z) >= 13) {
      moveTo(g, npc);
      for (let step = 0; step < 165; step++) g.stepEscort(.04);
      moveTo(g, goal);
    }
    for (let step = 0; step < 260; step++) {
      if (record() !== i) break;
      g.stepEscort(.04);
    }
    assert.notEqual(record(), i, `escort leg ${i} should complete`);
  }
}
function finishChapter(g) {
  moveTo(g, g.contacts.inn);
  interact(g, '交還委託');
  g.choose('領取藥方');
  assert.equal(g.state.phase, 'done');
  assert.equal(g.learnt(1), true);
  assert.equal(g.state.points > 0, true);
  moveTo(g, g.enemies[0]);
  g.player.parryWindow = .22;
  g.hurtPlayer(14, g.enemies[0]);
  g.triggerAttack();
  assert.equal(g.player.counterCut, true);
}
function startChapter(g) {
  g.teleportToSpot(8);
  moveTo(g, g.contacts.inn);
  interact(g, '回龍橋失蹤案');
  g.choose('接下委託');
  assert.equal(g.state.phase, 'bridge');
}

const game = boot(new Map(), true);
game.state.phase = 'done';
game.collectScroll(game.scrolls[1]);
const readouts = [];
for (let circuit=0; circuit<12; circuit++) {
  moveTo(game,game.serviceEntrance(game.teaHouse));
  for (let i=0;i<625;i++) { game.stepPlayer(.04); game.stepEnemies(.04); game.stepCombat(.04); game.stepProjectilesAndVfx(.04); }
  moveTo(game,game.contacts.dojo);
  game.beginDuel();
  for (let i=0;i<1250;i++) {
    if (i%20===0) game.triggerAttack(i%40===0);
    if (i%37===0) game.activateSkill(0);
    game.stepPlayer(.04); game.stepEnemies(.04); game.stepCombat(.04); game.stepProjectilesAndVfx(.04);
    const job = game.document.getElementById('jobDialog');
    if (job.open) job.close();
  }
  game.state.duel='waiting';
  game.toggleGuide();
  assert.equal(game.document.getElementById('guideDialog').open,true);
  game.toggleGuide();
  moveTo(game,game.contacts.inn);
  for (let i=0;i<625;i++) { game.stepPlayer(.04); game.stepEnemies(.04); game.stepCombat(.04); game.stepProjectilesAndVfx(.04); }
  assert.ok(game.saveAdventure());
  assert.ok(game.particles.length<=190);
  assert.ok(game.combat.fx.length<15);
  readouts.push([game.particles.length,game.projectiles.length,game.rings.length,game.flares.length]);
}
assert.deepEqual(readouts.at(-1),[0,0,0,0]);
console.log('PASS: 1200 simulated gameplay seconds, city / sparring / menus / inn, empty residual combat FX', readouts.at(-1));
