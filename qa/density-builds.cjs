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
    player, scrolls, combat, skillCatalog, describeLoadout, tailorArmor, renderLoadoutOptions, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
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
const g=boot(new Map(),true), rpg=g.state.rpg;
const loadouts=g.document.getElementById('loadouts');
const panel=()=>loadouts.children.find(node=>node.children[0]?.textContent==='比較現裝與配裝');
g.renderLoadoutOptions();
assert.equal(panel(),undefined);
rpg.owned.push('padded','tideReedSabre','tideGuardspear');
rpg.mastery.mist=2;
g.changeGear('padded');g.changeGear('tideReedSabre');
g.tailorArmor('agile');
g.chooseTechniqueForm('mist','conserve');
g.assignSkill('tidePress',0);g.saveLoadout(0);
g.changeGear('tideGuardspear');
g.tailorArmor('plated');g.chooseTechniqueForm('mist','shatter');
g.saveLoadout(1);
g.tailorArmor('original');
const snapshot=JSON.stringify(rpg);
const first=g.describeLoadout(rpg.loadouts[0]), second=g.describeLoadout(rpg.loadouts[1]);
assert.equal(JSON.stringify(rpg),snapshot);
assert.equal(first.lining,'卸襯');
assert.equal(second.lining,'加襯');
assert.equal(first.atk-second.atk,12);
assert.equal(first.defense-second.defense,-6);
assert.equal(first.arts[0].issue,'');
assert.equal(second.arts[0].issue,'兵器唔相容');
assert.equal(first.arts[1].qi,17);assert.equal(second.arts[1].qi,29);
assert.equal(first.arts[1].form,'省息式');assert.equal(second.arts[1].form,'破陣式');
g.renderLoadoutOptions();
assert.equal(panel().open,false);
panel().open=true;panel().fire('toggle');g.renderLoadoutOptions();assert.equal(panel().open,true);
const table=()=>panel().children[1];
assert.deepEqual(table().children[0].children[0].children.map(n=>n.textContent),['項目','現裝','配裝 1','配裝 2']);
const rows=()=>table().children[1].children;
const row=label=>rows().find(tr=>tr.children[0].textContent===label);
assert.match(row('攻擊').children[2].children[0].attributes['aria-label'],/增加 6/);
assert.equal(row('武技 1').children[3].children[1].textContent,'兵器唔相容');
assert.match(row('武技 2').children[2].children[0].textContent,/17 氣／6.0 秒/);
g.applyLoadout(0);assert.equal(g.player.atk,first.atk);
g.applyLoadout(1);assert.equal(g.player.atk,second.atk);
rpg.owned.splice(rpg.owned.indexOf('tideReedSabre'),1);
g.renderLoadoutOptions();
assert.match(row('備註').children[2].textContent,/缺 蘆葉刀/);
rpg.loadouts[1].skills[0]='dragon';
g.renderLoadoutOptions();
assert.match(row('備註').children[3].textContent,/未研習/);
delete rpg.loadouts[0].forms;delete rpg.loadouts[0].lining;
assert.equal(g.describeLoadout(rpg.loadouts[0]).lining,'加襯');
assert.equal(g.describeLoadout(rpg.loadouts[0]).arts[1].form,'破陣式');
console.log('PASS three-way read-only build comparison; real applied stats, tailoring, skill metrics, weapon mismatch, missing gear/unlocks and legacy presets');
