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
  setAttribute(key,value) { (this.attributes ??= {})[key]=value; }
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
    player, scrolls, combat, gearStatTotals, tailorArmor, canTailor, armorLiningKey, inBattle, equipmentComparisonRows, renderEquipment, get derived(){return derived;}, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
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
  return { ...context.probe, get state() { return context.probe.state; }, get derived() { return context.probe.derived; }, document, choose, store, advanceFrame, window };
}
const g=boot(new Map(),true);
const controls=()=>g.document.getElementById('guideEquipment').children.flatMap(card=>card.children)
  .flatMap(node=>node.children).flatMap(node=>node.children).filter(n=>n.attributes?.['data-armor-lining']);
assert.equal(g.tailorArmor('agile'),'呢件衣甲未能改裁。');
assert.deepEqual(g.restoreRpg({defeated:[]}).tailoring,{});
assert.deepEqual(g.restoreRpg({defeated:[],rpg:{owned:['padded','scarlet'],tailoring:{padded:'constructor',linen:'plated',scarlet:'agile',snowArmor:'plated'}}}).tailoring,{scarlet:'agile'});
assert.equal(g.inBattle(),false);
g.state.rpg.owned.push('padded','scarlet');
g.changeGear('padded');
const {atk,maxHp,maxQi}=g.player, {defense}=g.derived, stamina=g.combat.maxStamina;
assert.equal(g.gearStatTotals().def,3);
g.renderEquipment();
assert.equal(controls().length,3);
const choose=key=>{
  const button=controls().find(n=>n.attributes['data-armor-lining']===key);
  assert.equal(button.attributes['aria-pressed'],'false');
  button.click();
  g.renderEquipment();
  assert.equal(controls().find(n=>n.attributes['data-armor-lining']===key).attributes['aria-pressed'],'true');
};
choose('agile');
assert.equal(g.player.atk,atk+6);
assert.equal(g.derived.defense,defense-3);
assert.deepEqual([g.player.maxHp,g.player.maxQi,g.combat.maxStamina],[maxHp,maxQi,stamina]);
const hitCost=()=>{const hp=g.player.hp;g.player.invuln=0;g.hurtPlayer(21);const delta=hp-g.player.hp;g.player.hp=hp;g.player.invuln=0;return delta;};
const agileDamage=hitCost();
g.saveLoadout(0);
choose('plated');
assert.equal(g.player.atk,atk-6);
assert.equal(g.derived.defense,defense+3);
assert.equal(agileDamage-hitCost(),6);
g.saveLoadout(1);
g.changeGear('scarlet');
const lines=g.equipmentComparisonRows('padded');
assert.deepEqual(lines.find(x=>x.id==='atk'),{id:'atk',label:'攻擊',before:0,after:-6});
assert.equal(lines.find(x=>x.id==='def').after,6);
g.tailorArmor('agile');
assert.equal(g.armorLiningKey('scarlet'),'agile');
g.applyLoadout(0);
assert.equal(g.armorLiningKey('padded'),'agile');
assert.equal(g.player.atk,atk+6);
g.applyLoadout(1);
assert.equal(g.armorLiningKey('padded'),'plated');
assert.equal(g.player.atk,atk-6);
g.player.attackTimer=.5;
assert.match(g.tailorArmor('agile'),/離開交戰/);
assert.equal(g.armorLiningKey('padded'),'plated');
g.player.attackTimer=0;
const restored=boot(g.store);
assert.equal(restored.armorLiningKey('padded'),'plated');
assert.equal(restored.armorLiningKey('scarlet'),'agile');
assert.equal(restored.player.atk,atk-6);
restored.applyLoadout(0);
assert.equal(restored.armorLiningKey('padded'),'agile');
restored.tailorArmor('original');
assert.equal(restored.player.atk,atk);
assert.equal(restored.derived.defense,defense);
console.log('PASS armor sidegrades change actual build stats and preview; per-piece and preset persistence, legacy/malformed save and touch controls');
