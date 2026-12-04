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
    player, scrolls, combat, skillCatalog, district, warrantOffer, claimWarrantGear, renderEquipment, describeLoadout, dodgeStaminaCostFor, cloudWatermillDesk, startCloudMill, adjustCloudMill, testCloudMill, springStation, springPlaques, startSpringCircuit, markSpringCircuit, finishSpringCircuit, clayGate, clayClues, clayKilnCourt, beginClayBook, noteClayClue, fireClayVerdict, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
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
g.state.tutorial.step=5;
const initial={x:g.player.x,y:g.player.y,z:g.player.z};
const closed=()=>g.document.getElementById('jobDialog').close();
const move=p=>Object.assign(g.player,{x:p.x,y:p.y,z:p.z,grounded:true,vx:0,vy:0,vz:0});
const offer=()=>g.warrantOffer();
const has=(key)=>g.state.rpg.owned.includes(key);
const panel=()=>g.document.getElementById('guideEquipment').children[0];
const option=(key)=>panel().children.flatMap(x=>x.children).find(n=>n.attributes?.['data-warrant-claim']===key);
g.renderEquipment();assert.equal(option('warrantShield').disabled,true);
assert.equal(g.claimWarrantGear('warrantShield'),false);
move(g.cloudWatermillDesk);
g.startCloudMill('pump');g.adjustCloudMill('gate');g.adjustCloudMill('gate');g.adjustCloudMill('spill');g.testCloudMill();
assert.equal(g.district().cloudMillBits,1);closed();
assert.equal(offer().available,false);
move(g.springStation);g.startSpringCircuit('pine');
g.springPlaques.forEach((p,i)=>{move(p);g.markSpringCircuit(i);});
move(g.springStation);g.finishSpringCircuit();closed();
assert.ok(g.district().springPostBests.pine>0);
assert.equal(offer().available,true);
g.renderEquipment();assert.equal(option('warrantWind').disabled,false);
option('warrantWind').click();
assert.equal(has('warrantWind'),true);
assert.equal(has('warrantShield'),false);
assert.equal(g.claimWarrantGear('warrantWind'),false);
assert.equal(g.claimWarrantGear('warrantShield'),false);
move(g.clayGate);assert.equal(g.beginClayBook(),true);
g.clayClues.forEach((p,i)=>{move(p);assert.equal(g.noteClayClue(i),true);});
move(g.clayKilnCourt);assert.equal(g.fireClayVerdict('tea','teal'),true);closed();
assert.equal(offer().available,true);
assert.equal(g.claimWarrantGear('warrantShield'),true);
assert.equal(offer().available,false);
assert.equal(g.claimWarrantGear('warrantShield'),false);
move(initial);
const attacker=g.enemies.find(e=>e.wild);
function costs(item,dodge,guard){
  g.combat.guard=false;g.combat.broken=0;
  g.changeGear(item);
  assert.equal(g.describeLoadout().dodgeCost,dodge);
  Object.assign(g.player,{dodgeCd:0,dodgeTimer:0,attackTimer:0,parryWindow:0,invuln:0,facing:0,grounded:true});
  g.combat.stamina=100;
  g.triggerDodge();
  assert.equal(g.combat.stamina,100-dodge);
  Object.assign(g.player,{dodgeCd:0,dodgeTimer:0,parryWindow:0,invuln:0,facing:0});
  Object.assign(attacker,{x:g.player.x,z:g.player.z-2});
  Object.assign(g.combat,{guard:true,stamina:100,window:0});
  g.hurtPlayer(20,attacker);
  assert.equal(g.combat.stamina,100-guard);
}
costs('warrantWind',11,22);
costs('warrantShield',19,14);
g.state.martial.passives.push('step');assert.equal(g.dodgeStaminaCostFor(),9.5);
const saved=boot(g.store);
assert.equal(saved.state.rpg.equipped.charm,'warrantShield');
assert.ok(saved.state.rpg.owned.includes('warrantWind'));
assert.equal(saved.warrantOffer().owned.length,2);
assert.ok(saved.district().springPostBests.pine>0);
assert.equal(saved.district().cloudMillBits,1);
assert.equal(saved.district().clayFired,'teal');
console.log('PASS real watermill, spring circuit and pottery unlock chosen buckle then second; real guard+dodge costs and reload verified');
