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
    serviceEntrance, townState, clearControls,
    vault, vaultDefs, vaultY, vaultX, vaultZ, gateCollider, trialOrigin, cargoPoint, get trial() { return trial; },
    encodeTrial, decodeTrial, trialLayout, setDifficulty, chosenDifficulty, launchTrial, stepTrial, endTrial,
    currentObjective, vaultPrompt, trialObjective, readTrialRecords, drawVaultProps,
    dockKeeper, freightNpc, freightRoutes, missingDocks, markerPosts, herbTrader, physician, ferryman, dayMarket, saltTrack, physicianPosts,
    proofPosts, herbalistPost, lostCrate, convoyPost, closedBridge, openBridge, bridgeLanding, trainingPost, trainingTargets,
    renewableNodes, companionHome, stepFreight, stepTravelCompanion, trustFor, previewAttribute, readBuild, respecAttributes, trackedObjective, worldObjective,
    changePeriod, nodeTaken, buyGood, sellGood, stockFor, marketPrice, chooseSmithTrait, currentSkillCost,
    saveLoadout, applyLoadout, spearEquipped, pickInner, abandonSide, get derived() { return derived; }, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
  return { ...context.probe, get state() { return context.probe.state; }, get enemies() { return context.probe.enemies; }, document, choose, store, advanceFrame, window };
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
function routeAt(game, point, label, choice) {
  moveTo(game, point);
  game.advanceFrame();
  const prompt = game.document.getElementById('interactPrompt');
  assert.ok(prompt.textContent.includes(label), `Expected ${label}, got ${prompt.textContent}`);
  prompt.click();
  if (choice) game.choose(choice);
}



const journal='yunlan-wuxia-journal-v3';
const recordKey='yunlan-wuxia-trial-records-v1';
const fresh=boot();
const baseline=fresh.snapshot();
delete baseline.adventure.vault;
delete baseline.adventure.difficulty;
const stage=JSON.parse(JSON.stringify(baseline));
stage.adventure.phase='done';
stage.adventure.verdict='protected';
stage.adventure.followUp=true;
stage.adventure.palace='done';
stage.pages[1].unlocked=true;
stage.pages[1].collected=true;
const pack=s=>new Map([[journal,JSON.stringify({version:3,active:0,slots:[s,null,null],backups:[null,null,null]})]]);
const old=boot(pack(stage));
assert.equal(old.state.difficulty,'standard');
assert.equal(old.state.vault.claimed,false);
assert.equal(old.state.palace,'done');

function walkStraight(game,target,max=1100) {
  for(let i=0;i<max;i++){
    const d=Math.hypot(target.x-game.player.x,target.z-game.player.z);
    if(d<.42) return;
    game.player.vx=(target.x-game.player.x)/d*5;
    game.player.vz=(target.z-game.player.z)/d*5;
    game.moveActor(game.player,.018,game.playerBody);
  }
  assert.fail(JSON.stringify({target,position:[game.player.x,game.player.y,game.player.z]}));
}

function finishVault(game, route) {
  routeAt(game,game.vault.city,'廢藥庫',route==='patrol'?'由正門應戰':'沿搬運暗道潛入');
  const pos=game.vault[route];
  assert.ok(Math.hypot(pos.x-game.player.x,pos.z-game.player.z)<1);
  assert.ok(game.state.vault.inside);
  assert.equal(game.gateCollider.disabled,false);
  assert.ok(game.blockedAt(game.vaultX+7.58,game.vaultY,game.vaultZ-9,game.playerBody));
  const checkpoint=boot(game.store);
  assert.ok(checkpoint.state.vault.inside);
  assert.equal(checkpoint.player.y,game.vaultY);
  game=checkpoint;
  if (route==='passage') {
    walkStraight(game,game.vault.shelf);
    routeAt(game,game.vault.shelf,'看紋樣');
    walkStraight(game,game.vault.tally);
    routeAt(game,game.vault.tally,'看更次');
    const bend={x:game.vault.tally.x,y:game.vaultY,z:game.vaultZ-7.65};
    walkStraight(game,bend);
    walkStraight(game,{x:game.vault.gate.x,y:game.vaultY,z:bend.z});
    routeAt(game,game.vault.gate,'核對門簿','松紋');
    assert.equal(game.state.vault.seal,false);
    routeAt(game,game.vault.gate,'核對門簿','荷紋');
    assert.deepEqual(game.state.vault.defeated,[]);
  } else {
    const elite=game.enemies.find(e=>e.id==='vault-keeper');
    game.player.invuln=0;
    game.hurtPlayer(99999,elite,true);
    assert.equal(game.player.dead,false);
    game.choose('重試本段');
    const respawned=game.enemies.find(e=>e.id==='vault-keeper');
    game.damageEnemy(respawned,99999,0,true,120,true);
    routeAt(game,game.vault.gate,'核對門簿','用鑰匙');
    assert.ok(game.state.vault.defeated.includes('vault-keeper'));
  }
  assert.equal(game.gateCollider.disabled,true);
  game=boot(game.store);
  assert.equal(game.state.vault.seal,true);
  assert.equal(game.gateCollider.disabled,true);
  const inner={x:game.vault.gate.x,y:game.vaultY,z:game.vaultZ-12};
  walkStraight(game,inner);
  walkStraight(game,game.vault.chest);
  routeAt(game,game.vault.chest,'拾回原始貨冊');
  walkStraight(game,game.vault.exit);
  routeAt(game,game.vault.exit,'返回滄瀾');
  game=boot(game.store);
  assert.equal(game.state.vault.inside,false);
  assert.equal(game.state.vault.recovered,true);
  const balance=game.townState.silver;
  routeAt(game,game.vault.city,'交回廢藥庫貨冊','領取首通賞');
  assert.equal(game.townState.silver,balance+72);
  assert.ok(game.state.rpg.owned.includes('vaultPendant'));
  game=boot(game.store);
  moveTo(game,game.vault.city);
  assert.equal(game.state.vault.claimed,true);
  assert.equal(game.vaultPrompt(),null);
  assert.equal(game.townState.silver,balance+72);
  return game;
}

finishVault(boot(pack(stage)),'patrol');
const finished=finishVault(old,'passage');
console.log('PASS M5 vault: closed-door collision, two physical routes, fail/retry, wrong answer, every checkpoint reload, first-clear reward once');

const health=finished.player.hp-19;
finished.player.hp=health;
const t=finished.townState.silver;
finished.setDifficulty('gentle');
assert.equal(finished.chosenDifficulty().attacks,1);
assert.ok(finished.chosenDifficulty().wind>1);
assert.equal(finished.player.hp,health);
assert.equal(finished.townState.silver,t);
assert.equal(boot(finished.store).state.difficulty,'gentle');
finished.player.attackTimer=0;
finished.setGuard(true);
assert.equal(finished.combat.window,.33);
finished.releaseGuard();
finished.setDifficulty('standard');
finished.setGuard(true);
assert.equal(finished.combat.window,.20);
finished.releaseGuard();

const rules={seed:40900325,rule:'supply',difficulty:'standard',kit:'sword'};
const code=finished.encodeTrial(rules);
assert.deepEqual(finished.decodeTrial('  '+code.toLowerCase()+' ').rules,rules);
assert.match(finished.decodeTrial('YL2'+code.slice(3)).error,/另一個版本/);
assert.match(finished.decodeTrial(code.slice(0,-1)+(code.endsWith('X')?'Y':'X')).error,/錯字/);
assert.match(finished.decodeTrial('bad').error,/格式/);
const another=boot();
const startedVaultSave=finished.store.get(journal);
const guestSave=another.store.get(journal);
assert.deepEqual(finished.trialLayout(rules),another.trialLayout(another.decodeTrial(code).rules));
assert.notDeepEqual(finished.trialLayout(rules),another.trialLayout({...rules,seed:rules.seed+1}));
const elem=(g,id)=>g.document.getElementById(id);
elem(another,'landingTrials').click();
assert.equal(elem(another,'makeTrialCode').hidden,true);
elem(another,'trialCode').value=code;
elem(another,'startTrial').click();
assert.ok(another.trialObjective().task.includes('餘敵 2'));
assert.equal(another.state.bag.bandage,1);
assert.equal(another.saveAdventure(),false);
assert.equal(another.store.get(journal),guestSave);
assert.equal(another.state.palace,'waiting');
const guestAttack=another.player.atk;
another.endTrial(false,'left');
assert.equal(another.state.phase,'offer');
assert.equal(another.store.get(journal),guestSave);
elem(finished,'openTrials').click();
assert.equal(elem(finished,'makeTrialCode').hidden,false);
elem(finished,'trialCode').value=code;
elem(finished,'startTrial').click();
assert.equal(finished.player.atk,guestAttack);
assert.equal(finished.saveAdventure(),false);
assert.equal(finished.state.bag.bandage,1);
assert.equal(finished.store.get(journal),startedVaultSave);
assert.equal(finished.worldObjective('missing'),null);

function livingTrial(g) { return g.enemies.filter(e=>e.kind==='trial'&&e.alive); }
for (let wave=0;wave<3;wave++){
  assert.equal(livingTrial(finished).length,[2,3,3][wave]);
  for(const enemy of livingTrial(finished)) finished.damageEnemy(enemy,99999,0,true,120,true);
  finished.stepTrial(1.3,24+wave*4);
}
assert.ok(finished.readTrialRecords()[code].score>0);
assert.ok(finished.store.get(recordKey));
assert.equal(finished.state.palace,'done');
assert.equal(finished.player.hp,health);
assert.equal(finished.townState.silver,t);
assert.equal(finished.store.get(journal),startedVaultSave);
finished.choose('用原挑戰碼重試');
assert.equal(livingTrial(finished).length,2);
finished.player.invuln=0;
finished.hurtPlayer(99999,livingTrial(finished)[0],true);
assert.equal(finished.trialObjective(),null);
assert.equal(finished.state.palace,'done');
finished.document.getElementById('closeJob').click();
const cargo={...rules,rule:'cargo',kit:'spear',difficulty:'gentle'};
assert.ok(finished.launchTrial(cargo));
assert.equal(finished.state.bag.bandage,0);
assert.equal(finished.spearEquipped(),true);
for(const e of livingTrial(finished)) Object.assign(e,{x:finished.cargoPoint.x,z:finished.cargoPoint.z});
for(let n=0;n<15;n++) finished.stepTrial(1,1);
assert.equal(finished.trialObjective(),null);
assert.equal(finished.readTrialRecords()[finished.encodeTrial(cargo)],undefined);
assert.equal(finished.store.get(journal),startedVaultSave);
assert.equal(boot(finished.store).state.palace,'done');
console.log('PASS M5/M6: two difficulties, identical guest/story kit, repeatable seed, malformed/versioned codes, three waves, failure/retry, cargo loss and separate records');

finished.document.getElementById('closeJob').click();
for (const [difficulty,readyCount] of [['gentle',1],['standard',2]]) {
  assert.ok(finished.launchTrial({...rules,difficulty}));
  for (const [i,enemy] of livingTrial(finished).entries()) {
    Object.assign(enemy,{x:finished.player.x+(i===0?1.45:-1.45),y:finished.player.y,z:finished.player.z-1.1,
      state:'chase',attackCd:0,vx:0,vz:0});
  }
  finished.stepEnemies(.02);
  const attackers=livingTrial(finished).filter(e=>e.state==='windup');
  assert.equal(attackers.length,readyCount);
  const wind=attackers[0].stateTimer;
  assert.ok(difficulty==='gentle'?wind>.8:wind<=.79);
  finished.endTrial(false,'left');
}
const baseEnemyCount=finished.enemies.length;
for(let n=0;n<24;n++){
  assert.ok(finished.launchTrial({...rules,seed:rules.seed+n}));
  assert.equal(finished.enemies.length,baseEnemyCount+2);
  finished.endTrial(false,'left');
  assert.equal(finished.enemies.length,baseEnemyCount);
}
assert.equal(finished.store.get(journal),startedVaultSave);
console.log('PASS: actual attack slots plus windup lengths differ by mode, 24 restart cycles retained no extra enemies and left the story byte-for-byte intact');
