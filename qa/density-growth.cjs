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
function moveTo(g, target, dx = 0, dz = 0) {
  const pos = dx || dz ? g.safeSpawn(target.x + dx, target.z + dz) : { x: target.x, y: target.y, z: target.z };
  Object.assign(g.player, pos, { grounded: true, vx: 0, vy: 0, vz: 0 });
}
function interact(g, label) {
  const prompt = g.questPrompt();
  assert.ok(prompt?.[0].includes(label), `Expected ${label}, got ${prompt?.[0]}`);
  prompt[1]();
}


const slots=g=>g.document.getElementById('guideLoadout').children;
const cards=g=>g.document.getElementById('guideSkills').children;
const words=n=>n.textContent+(n.children??[]).map(words).join(' ');
const mist=g=>cards(g).find(c=>words(c.children[0]).includes('踏霧穿心'));
const bootOld=boot();
const plain=bootOld.restoreRpg({defeated:[],rpg:{mastery:{mist:2}}});
const hostile=bootOld.restoreRpg({defeated:[],rpg:{mastery:{mist:2},forms:{mist:'constructor',pine:'conserve',bad:'shatter'}}});
assert.deepEqual(plain.forms,{});
assert.deepEqual(hostile.forms,{});
assert.match(bootOld.chooseTechniqueForm('mist','conserve'),/第二重/);
bootOld.state.rpg.mastery.mist=2;
assert.equal(bootOld.currentSkillCost('mist'),23);
assert.equal(bootOld.techniqueMetrics('mist').cooldown,5.95);
bootOld.changeGuideTab('skills');
assert.match(words(mist(bootOld)),/省息式.*傷害−20%.*破陣式.*破勢＋30%/);
const formButtons=mist(bootOld).children.find(n=>n.children.length===3&&words(n).includes('省息式'));
assert.ok(formButtons);
formButtons.children[1].click();
assert.equal(bootOld.techniqueForm('mist'),'conserve');
assert.equal(bootOld.currentSkillCost('mist'),17);
assert.equal(bootOld.techniqueMetrics('mist').cooldown,5.95);
assert.match(words(slots(bootOld)[1]),/17.*省息式/);
bootOld.saveLoadout(0);
assert.match(bootOld.chooseTechniqueForm('mist','shatter'),/破陣式/);
assert.equal(bootOld.currentSkillCost('mist'),29);
assert.equal(bootOld.techniqueMetrics('mist').cooldown,6.75);
bootOld.saveLoadout(1);
assert.ok(bootOld.saveAdventure());
const loaded=boot(bootOld.store,true);
assert.equal(loaded.techniqueForm('mist'),'shatter');
assert.match(loaded.applyLoadout(0),/已切換/);
assert.equal(loaded.techniqueForm('mist'),'conserve');
assert.match(loaded.applyLoadout(1),/已切換/);
assert.equal(loaded.techniqueForm('mist'),'shatter');
loaded.changeGuideTab('skills');
assert.match(words(slots(loaded)[1]),/霧.*29.*破陣式/);
function launch(form){
  loaded.combat.cooldowns.mist=0;
  loaded.player.qi=100;
  loaded.player.attackTimer=0;
  loaded.combat.cast=null;
  loaded.chooseTechniqueForm('mist',form);
  const before=loaded.player.qi;
  loaded.activateSkill(1);
  const delta=before-loaded.player.qi,cooldown=loaded.combat.cooldowns.mist;
  assert.ok(loaded.combat.cast);
  assert.match(loaded.chooseTechniqueForm('mist','standard'),/收招/);
  loaded.stepCombat(.26);
  const hit=loaded.projectiles.at(-1);
  assert.equal(hit.move,'mist');
  return {delta,cooldown,dmg:hit.dmg,posture:hit.posture};
}
const base=launch('standard'),economy=launch('conserve'),pressure=launch('shatter');
assert.equal(base.delta,23);
assert.equal(economy.delta,17);
assert.equal(pressure.delta,29);
assert.equal(economy.cooldown,base.cooldown);
assert.equal(pressure.cooldown,base.cooldown+.8);
assert.equal(economy.posture,base.posture);
assert.equal(pressure.posture,Math.round(base.posture*1.30));
assert.ok(Math.abs(economy.dmg-base.dmg*.80)<1.1);
assert.equal(pressure.dmg,base.dmg);
console.log('PASS saved forms, preset swaps, old/malformed save defaults, touch UI and real casts with different damage/qi/poise/cooldowns');
