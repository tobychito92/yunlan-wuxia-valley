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
    player, scrolls, combat, skillCatalog, innerUnlocked, pickInner, describeLoadout, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,
    assignSkill, skillRank, changeGuideTab, renderSkills, techniqueForm, techniqueMetrics, chooseTechniqueForm, restoreRpg, saveLoadout, applyLoadout, currentSkillCost, projectiles, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
const g=boot(new Map(),true);
const rpg=g.state.rpg;
assert.equal(g.innerUnlocked('breath'),false);
assert.match(g.pickInner('breath'),/先|完成/);
assert.equal(g.restoreRpg({defeated:[],rpg:{inner:'breath'}}).inner,'none');
assert.equal(g.restoreRpg({defeated:[],rpg:{inner:'pursuit'}}).inner,'pursuit');
rpg.practice=['pine','mist'];
assert.equal(g.innerUnlocked('breath'),true);
assert.match(g.pickInner('breath'),/已運行抱元息/);
g.saveLoadout(0);assert.match(g.describeLoadout(rpg.loadouts[0]).innerUtility,/8 體力換 12 內力/);
const attacker=g.enemies.find(enemy=>enemy.wild);
const before={hp:g.player.hp, maxQi:g.player.maxQi};
const block=({qi=10,stamina=100,perfect=false,behind=false,unblockable=false}={})=>{
  Object.assign(attacker,{x:g.player.x,z:g.player.z+(behind?2:-2)});
  Object.assign(g.player,{hp:before.hp,facing:0,qi,invuln:0,attackTimer:0,parryWindow:0});
  Object.assign(g.combat,{guard:true,window:perfect?.1:0,stamina});
  g.hurtPlayer(20,attacker,unblockable);
  return {qi:g.player.qi,stamina:g.combat.stamina,hp:g.player.hp};
};
assert.deepEqual(block(),{qi:22,stamina:74,hp:before.hp});
assert.deepEqual(block({qi:before.maxQi*.5}),{qi:before.maxQi*.5,stamina:82,hp:before.hp});
assert.deepEqual(block({stamina:22}),{qi:10,stamina:4,hp:before.hp});
assert.equal(block({unblockable:true}).qi,10);
assert.equal(block({behind:true}).qi,10);
const perfect=block({perfect:true});
assert.equal(perfect.qi,45);assert.equal(perfect.stamina,100);
const restored=boot(g.store,true);
assert.equal(restored.state.rpg.inner,'breath');
assert.equal(restored.state.rpg.loadouts[0].inner,'breath');
restored.pickInner('reversal');assert.equal(restored.state.rpg.inner,'reversal');
restored.applyLoadout(0);assert.equal(restored.state.rpg.inner,'breath');
restored.renderSkills();
const option=restored.document.getElementById('innerStyles').children.find(button=>button.textContent.startsWith('抱元息'));
assert.match(option.textContent,/體力唔夠加付就照常擋/);
console.log('PASS 抱元息 trades extra 8 stamina for 12 Qi on real guard; regular fallback, unblockable, flanking, perfect, legacy and presets verified');
