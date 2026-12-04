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
    chapterGuardsCleared, addPracticeTime:n=>worldTime+=n, trainingTargets, openTrainingPost, claimMapleWrist, startPracticeChallenge, practiceObjective, practiceStrike, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
const store=new Map(),g=boot(store);
const primary=g.trainingTargets[0];
moveTo(g,{x:primary.x,y:primary.y,z:primary.z+.6});
assert.equal(g.startPracticeChallenge('none'),false);
assert.equal(g.claimMapleWrist(),false);
g.openTrainingPost();
assert.match(g.document.getElementById('jobCopy').textContent,/雙試 0／2/);
g.choose('領取練槍');
assert.equal(g.state.rpg.equipped.weapon,'riverBlade');
g.choose('即場裝上紅楓練槍');
assert.equal(g.state.rpg.equipped.weapon,'trainingSpear');
assert.equal(g.state.rpg.owned.includes('mapleWrist'),false);
assert.equal(g.startPracticeChallenge('cleanSix'),true);
assert.match(g.practiceObjective().task,/0／6/);
for(let i=0;i<6;i++){
 g.addPracticeTime(.5);
 g.practiceStrike(1.8,0,-1,false);
}
assert.equal(g.state.world.practiceBests.cleanSix,3000);
assert.equal(g.practiceObjective(),null);
assert.equal(g.claimMapleWrist(),false);
g.openTrainingPost();
assert.match(g.document.getElementById('jobCopy').textContent,/雙試 1／2/);
assert.ok(!g.document.getElementById('jobChoices').children.some(x=>x.textContent.includes('領取楓節護腕')));
g.startPracticeChallenge('doublePierce');
g.addPracticeTime(.7);
g.practiceStrike(4,0,-1,false);
assert.equal(g.state.world.practiceBests.doublePierce,undefined);
g.addPracticeTime(.3);
g.practiceStrike(4,0,-1,true);
assert.equal(g.state.world.practiceBests.doublePierce,1000);
g.startPracticeChallenge('doublePierce');
g.addPracticeTime(1.2);g.practiceStrike(4,0,-1,true);
assert.equal(g.state.world.practiceBests.doublePierce,1000);
g.startPracticeChallenge('cleanSix');
g.addPracticeTime(26);g.practiceStrike(4,0,-1,true);
assert.equal(g.state.world.practiceBests.cleanSix,3000);
assert.equal(g.practiceObjective(),null);
const saved=boot(store);
assert.equal(saved.state.world.practiceBests.cleanSix,3000);
assert.equal(saved.state.world.practiceBests.doublePierce,1000);
// Simulate an existing player whose two records predate the new reward.
assert.equal(saved.state.rpg.owned.includes('mapleWrist'),false);
moveTo(saved,{x:primary.x,y:primary.y,z:primary.z+.6});
saved.openTrainingPost();
saved.choose('領取楓節護腕');
assert.equal(saved.state.rpg.equipped.charm,'reedKnot','must not discard player choice of charm');
assert.equal(saved.claimMapleWrist(),false);
assert.equal(saved.state.rpg.owned.filter(k=>k==='mapleWrist').length,1);
assert.match(saved.document.getElementById('jobCopy').textContent,/楓節護腕已領/);
saved.document.getElementById('jobDialog').close();
const attacker={x:saved.player.x,z:saved.player.z-4,stunTimer:0,state:'idle'};
function blockLoss(gear,damage,mode='normal'){
  assert.match(saved.changeGear(gear),/已穿戴/);
  Object.assign(saved.player,{facing:0,invuln:0,parryWindow:0});
  Object.assign(saved.combat,{guard:true,window:mode==='parry'?.2:0,stamina:60,broken:0});
  saved.hurtPlayer(damage,mode==='rear'?{...attacker,z:saved.player.z+4}:attacker,mode==='unblockable');
  return 60-saved.combat.stamina;
}
assert.equal(blockLoss('reedKnot',40),36);
assert.equal(blockLoss('mapleWrist',40),29);
assert.equal(blockLoss('reedKnot',1),11);
assert.equal(blockLoss('mapleWrist',1),9);
assert.equal(blockLoss('mapleWrist',15,'unblockable'),0);
assert.equal(blockLoss('mapleWrist',15,'rear'),0);
assert.equal(blockLoss('mapleWrist',15,'parry'),blockLoss('reedKnot',15,'parry'));
assert.match(saved.changeGear('mapleWrist'),/已穿戴/);
assert.equal(saved.combat.maxStamina,106);
const reloaded=boot(store);
assert.equal(reloaded.state.rpg.equipped.charm,'mapleWrist');
assert.equal(reloaded.state.rpg.owned.filter(k=>k==='mapleWrist').length,1);
console.log('PASS real practice targets, both trial requirements, older recorded saves receive one reward, guard cost and save persistence');
