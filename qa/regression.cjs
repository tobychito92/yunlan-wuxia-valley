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
const quiet = boot();
startChapter(quiet);
const stone = quiet.bridgeStones[3];
const actor = {
  x: stone[0], z: stone[1], y: stone[2] + .85, vx: 0, vy: -2, vz: 0, grounded: false
};
for (let i = 0; i < 55; i++) quiet.moveActor(actor, .02, quiet.playerBody);
assert.ok(Math.abs(actor.y - stone[2]) < .2, JSON.stringify(actor));
moveTo(quiet, { x: stone[0], y: actor.y, z: stone[1] });
interact(quiet, '橋側石徑');
assert.equal(quiet.state.route, 'qinggong');
assert.equal(quiet.chapterGuardsCleared(), false);
const picked = quiet.materialNodes.filter(node => node.kind === 'herb').slice(2, 4);
for (const node of picked) {
  moveTo(quiet, node);
  interact(quiet, '採集止血草');
}
assert.equal(quiet.state.bag.herb, 2);
moveTo(quiet, quiet.contacts.apprentice);
interact(quiet, '查看受傷藥童');
quiet.choose('替阿禾包紮');
assert.equal(quiet.state.bag.herb, 0);
assert.equal(quiet.state.treated, true);
finishEscort(quiet, quiet.escortPaths.treated, 'apprentice', () => quiet.state.phase === 'escort' ? quiet.state.escortStep : -1);
finishChapter(quiet);
const reloaded = boot(quiet.store);
assert.equal(reloaded.state.phase, 'done');
assert.equal(reloaded.state.route, 'qinggong');
assert.equal(reloaded.learnt(1), true);
assert.equal(reloaded.state.picked.size, 2);
for (const node of reloaded.materialNodes.filter(node => node.kind === 'herb').slice(0, 2)) reloaded.collectMaterial(node);
assert.match(reloaded.craftSupply('bandage'), /製成/);
reloaded.player.hp = 5;
assert.match(reloaded.useSupply('bandage'), /已使用/);
assert.equal(reloaded.player.hp, 65);
for (const node of reloaded.materialNodes.filter(node => node.kind === 'ore').slice(0, 2)) reloaded.collectMaterial(node);
assert.match(reloaded.temperSteel(), /攻擊 \+8/);
const points = reloaded.state.points;
const attack = reloaded.player.atk;
reloaded.toggleGuide();
reloaded.document.getElementById('guideTab-person').click();
reloaded.document.getElementById('guideTraining').children[0].children[1].click();
assert.equal(reloaded.state.points, points - 1);
assert.equal(reloaded.player.atk, attack + 4);
reloaded.toggleGuide();
console.log('PASS: qinggong branch, terrain collision, herbs, treated escort, journal, leveling, craft, forge, counter, and reload');

const fighter = boot(new Map(), true);
startChapter(fighter);
for (const guard of fighter.enemies.filter(enemy => enemy.group === 1)) defeat(fighter, guard);
moveTo(fighter, fighter.bridgeEntrance);
interact(fighter, '搜查橋頭');
assert.equal(fighter.state.route, 'combat');
moveTo(fighter, fighter.contacts.merchant);
interact(fighter, '救出被扣行商');
fighter.choose('護送過橋');
finishEscort(fighter, fighter.escortPaths.merchant, 'merchant', () => fighter.state.merchant === 'following' ? fighter.state.merchantStep : -1);
assert.equal(fighter.state.merchant, 'done');
moveTo(fighter, fighter.contacts.apprentice);
interact(fighter, '查看受傷藥童');
fighter.choose('扶阿禾');
defeat(fighter, fighter.enemies.find(enemy => enemy.id === 'roadCaptain'));
finishEscort(fighter, fighter.escortPaths.road, 'apprentice', () => fighter.state.phase === 'escort' ? fighter.state.escortStep : -1);
finishChapter(fighter);
moveTo(fighter, fighter.contacts.dojo);
interact(fighter, '紅楓演武');
fighter.choose('開始切磋');
const duel = fighter.enemies.find(enemy => enemy.id === 'duelist');
fighter.damageEnemy(duel, 999, 0, true, 0, true);
assert.equal(duel.duelStage, 2);
assert.equal(duel.hp, duel.maxHp / 2);
defeat(fighter,duel);
assert.equal(fighter.learnt(4), true);
for (const scroll of fighter.scrolls) fighter.collectScroll(scroll);
assert.equal(fighter.maxJumps(), 4);
moveTo(fighter, fighter.contacts.palace);
interact(fighter, '開啟終章');
fighter.choose('前往朝會廣場');
defeat(fighter, fighter.enemies.find(enemy => enemy.id === 'palaceBoss'));
assert.equal(fighter.state.palace, 'done');
fighter.player.invuln = 0;
fighter.player.parryWindow = 0;
fighter.hurtPlayer(999, fighter.enemies[0]);
fighter.resetGame(true);
assert.equal(fighter.player.dead, false);
assert.equal(fighter.state.phase, 'done');
assert.equal(fighter.state.palace, 'done');
console.log('PASS: combat branch, merchant escort, alternate apprentice escort, duel phase gate, finale, and retained progress after defeat');

const fighters=fighter.enemies;
const wild=fighters.filter(enemy=>enemy.wild);
assert.equal(wild.length,20);
for (const style of ['archer','spearman','guard','elite','raider']) assert.ok(wild.some(enemy=>enemy.style===style));
assert.equal(new Set(fighters.map(e=>e.id)).size,fighters.length);
for(const e of wild) assert.ok(Math.hypot(e.x-1,e.z-26)>12,e.name+' spawned at the dock');
const guard=wild.find(enemy=>enemy.id==='maple-east');
moveTo(fighter,guard,0,-1.85);
fighter.player.facing=Math.PI;
guard.facing=0;
guard.state='idle';
const initialHp=guard.hp;
fighter.damageEnemy(guard,30);
assert.equal(guard.hp,initialHp);
assert.ok(guard.poise<guard.maxPoise);
fighter.damageEnemy(guard,25,4,true,120);
assert.equal(guard.poise,0);
assert.ok(guard.stunTimer>0);
const postBreakHp=guard.hp;
fighter.damageEnemy(guard,20);
assert.equal(guard.hp,postBreakHp-25);
defeat(fighter,guard);
assert.ok(fighter.state.rpg.owned.includes('scarlet'));
assert.equal(fighter.state.rpg.wildKills,1);
const oldMax=fighter.player.maxHp;
assert.match(fighter.changeGear('scarlet'),/已穿戴/);
assert.equal(fighter.player.maxHp,oldMax+42);
assert.ok(fighter.state.rpg.owned.includes('bridgeBlade'));
const saveKey='yunlan-wuxia-adventure-v1';
const journalKey='yunlan_wuxia_save_v1';
const snapshot=JSON.parse(fighter.store.get(journalKey)).slots[0];
assert.equal(snapshot.version,3);
assert.equal(snapshot.adventure.rpg.equipped.armor,'scarlet');
assert.ok(snapshot.adventure.defeated.includes(guard.id));

fighter.player.invuln=0;
fighter.player.parryWindow=0;
fighter.player.attackTimer=0;
fighter.player.dodgeTimer=0;
const attacker=wild.find(enemy=>enemy.id==='maple-path');
moveTo(fighter,attacker,0,2.5);
fighter.player.facing=0;
fighter.setGuard(true);
const hp=fighter.player.hp;
fighter.hurtPlayer(27,attacker);
assert.equal(fighter.player.hp,hp);
assert.ok(attacker.poise<attacker.maxPoise);
fighter.player.invuln=0;
const stamina=fighter.combat.stamina;
fighter.hurtPlayer(18,attacker);
assert.equal(fighter.player.hp,hp);
assert.ok(fighter.combat.stamina<stamina);
fighter.combat.stamina=6;
fighter.player.invuln=0;
fighter.hurtPlayer(24,attacker);
assert.ok(fighter.player.hp<hp);
assert.ok(fighter.combat.broken>.9);
fighter.stepCombat(1.1);
fighter.combat.stamina=fighter.combat.maxStamina;
fighter.triggerAttack(true);
assert.equal(fighter.player.attackStyle,'heavy');
assert.equal(fighter.combat.stamina,fighter.combat.maxStamina-21);
for(let i=0;i<14;i++) fighter.stepPlayer(.035);
assert.ok(fighter.combat.fx.some(fx=>fx.kind==='sweep'));
fighter.releaseGuard();
fighter.player.attackTimer=0;

const expectedFx={pine:'sweep',mist:'mistCharge',dragon:'dragon',falls:'water',maple:'maple',snow:'snow'};
for(const [key,kind] of Object.entries(expectedFx)){
  moveTo(fighter,{x:1,y:fighter.walkY(1,26),z:26});
  fighter.player.attackTimer=0;
  fighter.player.qi=fighter.player.maxQi;
  fighter.combat.cast=null;
  fighter.combat.fx.length=0;
  fighter.combat.cooldowns[key]=0;
  fighter.player.parryWindow=0;
  assert.match(fighter.assignSkill(key,0),/已將/);
  const qi=fighter.player.qi;
  fighter.activateSkill(0);
  assert.equal(fighter.combat.cast.key,key);
  assert.equal(fighter.player.qi,qi-fighter.skillCatalog[key].qi);
  let seen=fighter.combat.fx.some(fx=>fx.kind===kind);
  for(let i=0;i<30;i++){
    fighter.stepCombat(.035);
    seen ||= fighter.combat.fx.some(fx=>fx.kind===kind);
  }
  assert.equal(fighter.combat.cast,null);
  assert.ok(seen,'VFX for '+key);
  assert.equal(fighter.skillReady(0),false);
}
fighter.advanceFrame();
fighter.toggleGuide();
fighter.document.getElementById('guideTab-skills').click();
const cards=fighter.document.getElementById('guideSkills').children;
assert.equal(cards.length,6);
const before=fighter.masteryPoints();
assert.ok(before>0);
cards[0].children.at(-1).children.at(-1).click();
assert.equal(fighter.masteryPoints(),before-1);
assert.equal(fighter.skillRank('pine'),2);
fighter.document.getElementById('guideTab-gear').click();
assert.equal(fighter.document.getElementById('guideEquipment').children.length,3);
assert.equal(fighter.document.getElementById('guideMotions').children[0].children[0].textContent,'角色動作');
fighter.document.getElementById('guideTab-bag').click();
assert.ok(fighter.document.getElementById('guideBag').children.length>=8);
fighter.toggleGuide();
fighter.resetPatrols();
assert.equal(guard.alive,true);
assert.equal(guard.hp,guard.maxHp);
assert.ok(!fighter.state.defeated.has(guard.id));
assert.ok(fighter.state.rpg.owned.includes('scarlet'));
const newSave=boot(fighter.store);
assert.equal(newSave.state.rpg.equipped.armor,'scarlet');
assert.equal(newSave.skillRank('pine'),2);
assert.equal(newSave.state.phase,'done');

const legacy=JSON.parse(quiet.store.get(journalKey)).slots[0];
delete legacy.adventure.medicine;
legacy.version=1;
legacy.adventure.training={sword:2,qi:1,steps:3};
delete legacy.adventure.rpg;
const converted=boot(new Map([[saveKey,JSON.stringify(legacy)]]));
assert.deepEqual(converted.state.rpg.attributes,{power:2,vitality:0,spirit:1,agility:3});
assert.equal(converted.state.phase,'done');
assert.equal(converted.state.route,'qinggong');
assert.ok(converted.state.rpg.owned.includes('bridgeBlade'));

const arch=converted.enemies.find(enemy=>enemy.id==='maple-path');
moveTo(converted,arch,0,-6);
const distance=Math.hypot(converted.player.x-arch.x,converted.player.z-arch.z);
arch.facing=0;
arch.aimY=converted.player.y+1.15;
arch.aimDistance=distance;
converted.shootArrow(arch);
assert.equal(converted.combat.arrows.length,1);
const launched=converted.combat.arrows[0];
assert.ok(launched.vz<0);
for(let i=0;i<30;i++) converted.stepCombat(.03);
assert.equal(converted.combat.arrows.length,0);
console.log('PASS: gear, regional combat styles, guard, perfect block, posture break, heavy strike, six skill and VFX flows, mastery and respawn, migrated legacy save');

function routeAt(game, point, label, choice) {
  moveTo(game, point);
  game.advanceFrame();
  const prompt = game.document.getElementById('interactPrompt');
  assert.ok(prompt.textContent.includes(label), `Expected ${label}, got ${prompt.textContent}`);
  prompt.click();
  if (choice) game.choose(choice);
}

function solveCase(game, method) {
  const startKills = game.state.defeated.size;
  routeAt(game, game.serviceEntrance(game.teaHouse), '假藥傳聞', '記下傳聞');
  if (method === 'tail') {
    routeAt(game, game.porter, '尾隨送貨人');
    for (let i = 0; i < 90; i++) {
      moveTo(game, game.porter);
      game.stepMedicine(.02);
    }
    assert.equal(game.state.medicine.trail, 0);
    routeAt(game, game.porter, '尾隨送貨人');
    for (let i = 0; i < 1600 && game.state.medicine.trail < game.tailRoute.length; i++) {
      moveTo(game, game.porter, 0, -7);
      game.stepMedicine(.02);
    }
    assert.equal(game.state.medicine.trail, game.tailRoute.length, JSON.stringify({
      porter: [game.porter.x,game.porter.z], route: game.tailRoute, player: [game.player.x,game.player.z], stage: game.state.medicine.trail
    }));
    routeAt(game, game.cargoDesk, '查貨單', '抄下交貨記號');
  } else {
    routeAt(game, game.herbBasket, '比對封條', '取青竹樣本');
    assert.equal(game.state.medicine.sample, false);
    routeAt(game, game.herbBasket, '比對封條', '取雙魚樣本');
    assert.equal(game.state.medicine.sample, true);
    game = boot(game.store);
    routeAt(game, game.cargoDesk, '查貨單', '抄下批次');
    routeAt(game, game.serviceEntrance(game.pharmacy), '驗雙魚藥樣', '有石粉');
  }
  assert.equal(game.state.defeated.size, startKills);
  assert.equal(game.state.medicine.evidence, method);
  moveTo(game, game.contacts.magistrate);
  assert.equal(game.saveAdventure(), true);
  return game;
}

function finishMedicine(game, verdict) {
  routeAt(game, game.contacts.magistrate, '滄瀾假藥案', verdict === 'seized' ? '公開查封' : '保護線人');
  assert.equal(game.state.verdict, verdict);
  const rewardBefore = { ...game.state.bag };
  game = boot(game.store);
  moveTo(game, game.ferries[0]);
  assert.equal(game.questPrompt()?.[0]?.includes('暗渡') ?? false, false);
  if (verdict === 'seized') {
    routeAt(game, game.serviceEntrance(game.pharmacy), '醫館缺藥', '接下醫館補藥');
    routeAt(game, game.clinicStock, '取趙家真藥');
    game = boot(game.store);
    routeAt(game, game.serviceEntrance(game.pharmacy), '補交真藥', '補交藥箱');
    assert.equal(game.state.bag.bandage, rewardBefore.bandage + 1);
    assert.equal(game.state.bag.frost, rewardBefore.frost);
    moveTo(game, game.ferries[0]);
    assert.equal(game.questPrompt()?.[0]?.includes('暗渡') ?? false, false);
  } else {
    routeAt(game, game.contacts.witness, '商量暗渡', '開通暗渡');
    game = boot(game.store);
    routeAt(game, game.ferries[0], '搭暗渡', '上船');
    assert.ok(Math.abs(game.player.z-game.ferries[1].z) < 1);
    routeAt(game, game.ferries[1], '搭暗渡', '上船');
    assert.ok(Math.abs(game.player.z-game.ferries[0].z) < 1);
    assert.equal(game.state.bag.frost, rewardBefore.frost + 2);
    assert.equal(game.state.bag.bandage, rewardBefore.bandage);
    moveTo(game, game.serviceEntrance(game.pharmacy));
    assert.equal(game.questPrompt()?.[0]?.includes('醫館缺藥') ?? false, false);
  }
  assert.equal(boot(game.store).state.followUp, true);
}

const chapterFixture = new Map(quiet.store);
for (const method of ['tail','test']) {
  const resolved = solveCase(boot(new Map(chapterFixture)), method);
  for (const verdict of ['seized','protected']) finishMedicine(boot(new Map(resolved.store)), verdict);
}
console.log('PASS: both evidence methods, detected-tail restart, and all four route/verdict combinations with reload, clinic delivery and repeat ferry');

const oldV2 = JSON.parse(JSON.stringify(snapshot));
oldV2.version=2;
delete oldV2.adventure.medicine;
const oldStore = new Map([[saveKey,JSON.stringify(oldV2)]]);
const migrated = boot(oldStore);
assert.equal(migrated.state.bag.bandage,oldV2.adventure.bag.bandage);
assert.equal(migrated.state.points,oldV2.adventure.points);
assert.equal(migrated.state.rpg.equipped.armor,'scarlet');
assert.equal(oldStore.get(saveKey),JSON.stringify(oldV2));
const saveUi = boot(new Map(chapterFixture));
const doc = saveUi.document;
const el = id => doc.getElementById(id);
saveUi.toggleGuide();
el('openSaves').click();
el('saveTarget').value = '1';
el('copySlot').click();
const copied = JSON.parse(saveUi.store.get(journalKey));
assert.deepEqual(copied.slots[0].adventure,copied.slots[1].adventure);
el('saveTarget').value = '0';
el('exportSlot').click();
const code = el('saveCode').value;
assert.match(code,/^YL3\./);
el('saveTarget').value = '2';
el('saveCode').value = 'YL3.broken';
const beforeImport = saveUi.store.get(journalKey);
el('importSlot').click();
assert.equal(saveUi.store.get(journalKey),beforeImport);
el('saveCode').value = code;
saveUi.store.full = true;
el('importSlot').click();
assert.equal(saveUi.store.get(journalKey),beforeImport);
saveUi.store.full = false;
el('importSlot').click();
assert.ok(JSON.parse(saveUi.store.get(journalKey)).slots[2]);
el('saveTarget').value = '1';
el('loadSlot').click();
assert.equal(JSON.parse(saveUi.store.get(journalKey)).active,1);
const second = boot(saveUi.store);
second.state.bag.tonic++;
assert.ok(second.saveAdventure());
const changed = JSON.parse(saveUi.store.get(journalKey));
assert.equal(changed.slots[0].adventure.bag.tonic + 1,changed.slots[1].adventure.bag.tonic);
changed.slots[1].position = ['bad'];
const recovery = boot(new Map([[journalKey,JSON.stringify(changed)]]));
assert.equal(recovery.state.bag.tonic, changed.backups[1].adventure.bag.tonic);
console.log('PASS: v1/v2 migration, separate slots, export/import, malformed code, quota error, recovery copy');

const mobile = boot(new Map(),true);
const button = id => mobile.document.getElementById(id);
assert.equal(mobile.state.tide.looks.rig,2,'a new journey uses the full-body traveler');
const [stoneX,stoneZ,stoneY]=mobile.bridgeStones[3];
moveTo(mobile,{x:stoneX,y:stoneY,z:stoneZ});
const stick = button('stick');
stick.fire('pointerdown',{pointerId:1,clientX:95,clientY:52});
assert.ok(mobile.controls.dx > 0);
button('jump').fire('pointerdown',{pointerId:2});
mobile.advanceFrame();
assert.ok(mobile.player.vy > 0 && Math.hypot(mobile.player.vx,mobile.player.vz)>1);
assert.ok(mobile.player.y>stoneY,'simultaneous touch jump and movement lift the hero off the bridge stone');
button('tAttack').fire('pointerdown',{pointerId:3});
assert.equal(mobile.player.attackStyle,'sword');
assert.ok(mobile.controls.dx > 0);
stick.fire('pointercancel',{pointerId:3});
assert.ok(mobile.controls.dx > 0);
stick.fire('lostpointercapture',{pointerId:1});
assert.equal(mobile.controls.dx,0);
stick.fire('pointerdown',{pointerId:4,clientX:90,clientY:52});
mobile.player.attackTimer=0;
button('tGuard').fire('pointerdown',{pointerId:5});
assert.equal(mobile.combat.guard,true);
mobile.window.fire('orientationchange');
assert.equal(mobile.controls.dx,0);
assert.equal(mobile.combat.guard,false);
assert.equal(stick.hasPointerCapture(4),false);
assert.equal(button('tGuard').hasPointerCapture(5),false);
mobile.toggleGuide();
button('openOptions').click();
button('graphicsMode').value='low';
button('bigButtons').checked=true;
button('cameraShake').checked=false;
button('showHints').checked=false;
button('graphicsMode').fire('change');
const {graphics,largeButtons,shake,hints}=boot(mobile.store,true).settings();
assert.deepEqual({graphics,largeButtons,shake,hints},{graphics:'low',largeButtons:true,shake:false,hints:false});
console.log('PASS: separate pointer IDs for movement/jump/attack/guard, cancellation, rotation and options persistence');

function activeDuel() {
  const game = boot(new Map(chapterFixture));
  routeAt(game,game.contacts.dojo,'紅楓演武','開始切磋');
  return [game,game.enemies.find(e=>e.id==='duelist')];
}
function stance(game, enemy, distance=2.1) {
  moveTo(game,enemy,0,-distance);
  game.player.facing=Math.PI;
  enemy.facing=0;
}
function key(game, code) { game.window.fire('keydown',{code}); }
function ticks(game, n, enemies = false) {
  for (let i=0;i<n;i++) {
    game.stepPlayer(.016);
    if (enemies) game.stepEnemies(.016);
    game.stepCombat(.016);
  }
}
const [linkGame,linkDuel] = activeDuel();
stance(linkGame,linkDuel,2.25);
const duelHp=linkDuel.hp;
key(linkGame,'KeyJ'); ticks(linkGame,7);
key(linkGame,'KeyJ'); ticks(linkGame,16);
key(linkGame,'KeyU'); ticks(linkGame,52);
assert.match(linkGame.timing(),/重斬破勢/);
assert.ok(linkDuel.hp < duelHp && linkDuel.poise === 0, JSON.stringify({hp:linkDuel.hp, poise:linkDuel.poise}));
linkDuel.state='chase'; linkDuel.attackCd=0; linkDuel.stunTimer=0;
stance(linkGame,linkDuel);
linkGame.stepEnemies(.016);
assert.equal(linkDuel.telegraphType,'slash');
for(let i=0;i<120 && linkDuel.stateTimer > .11;i++) linkGame.stepEnemies(.016);
key(linkGame,'KeyB');
const protectedHp=linkGame.player.hp;
ticks(linkGame,8,true);
linkGame.window.fire('keyup',{code:'KeyB'});
assert.equal(linkGame.player.hp,protectedHp);
assert.match(linkGame.timing(),/完美格擋/);
key(linkGame,'KeyJ');
ticks(linkGame,8);
key(linkGame,'KeyZ');
assert.equal(linkGame.combat.cast?.key,'pine');
assert.match(linkGame.timing(),/反斬.*聽竹/);
ticks(linkGame,35);
stance(linkGame,linkDuel);
linkDuel.stunTimer=0;linkDuel.state='chase';linkDuel.attackCd=0;linkDuel.duelTurn=1;
linkGame.stepEnemies(.016);
if(linkDuel.telegraphType==='nova') linkDuel.duelTurn=0;
if(linkDuel.telegraphType!=='thrust') {
  linkDuel.state='chase';linkDuel.attackCd=0;linkGame.stepEnemies(.016);
}
assert.equal(linkDuel.telegraphType,'thrust');
for(let i=0;i<120 && linkDuel.stateTimer > .11;i++) linkGame.stepEnemies(.016);
linkGame.camera.yaw=Math.PI;
key(linkGame,'KeyD'); key(linkGame,'KeyV');
linkGame.window.fire('keyup',{code:'KeyD'});
ticks(linkGame,9,true);
assert.ok(linkGame.evasion()>0,JSON.stringify({distance:Math.hypot(linkDuel.x-linkGame.player.x,linkDuel.z-linkGame.player.z),state:linkDuel.state,side:linkGame.player.sideDodge}));
ticks(linkGame,10);
key(linkGame,'KeyJ');
assert.equal(linkGame.player.attackStyle,'lunge');
ticks(linkGame,26);
linkGame.player.invuln=0;
linkGame.player.parryWindow=0;
linkGame.hurtPlayer(999,linkDuel,true);
assert.equal(linkGame.state.duel,'waiting');
assert.equal(linkGame.player.dead,false);
linkGame.choose('即刻再試');
assert.equal(linkDuel.hp, linkDuel.maxHp);
assert.equal(linkDuel.duelStage,1);
assert.equal(boot(linkGame.store).state.duel,'waiting');
console.log('PASS: live melee inputs for light/light/heavy, perfect guard/reversal/skill, side-evade/lunge, quick retry and reload');

for (const strategy of ['guard','evade']) {
  const [game, enemy] = activeDuel();
  const input = (code, active) => game.window.fire(active ? 'keydown' : 'keyup', {code});
  let guarded = 0, lunges = 0, stageTwo = false, parryInputs = 0;
  for (let i=0; i<3900 && game.state.duel==='active'; i++) {
    const dx=enemy.x-game.player.x, dz=enemy.z-game.player.z, distance=Math.hypot(dx,dz);
    game.camera.yaw = Math.atan2(-dx,-dz);
    const ready = game.player.attackTimer <= .08 && game.player.dodgeTimer <= 0 && !game.combat.cast;
    const aboutToHit=enemy.state==='windup' && enemy.stateTimer>.025 && enemy.stateTimer<.16;
    if (aboutToHit && ready && distance < 5.5) game.player.facing=game.camera.yaw;
    if (aboutToHit && ready && distance < 5.5 && (strategy==='evade' || enemy.telegraphType==='nova')) {
      input('KeyD',true); input('KeyV',true); input('KeyD',false);
    }
    if (strategy==='guard' && enemy.state==='windup' && enemy.telegraphType!=='nova') {
      if (aboutToHit && ready && distance<5.5 && !game.combat.guard) { input('KeyB',true); parryInputs++; }
    } else input('KeyB',false);
    if (ready && !aboutToHit && !game.combat.guard) {
      if (game.evasion()>0 && distance<6) {
        input('KeyJ',true);
        if (game.player.attackStyle==='lunge') lunges++;
      } else if (strategy==='guard' && /立即反斬/.test(game.timing()) && distance<4.5) {
        input('KeyJ',true); guarded++;
      } else if (distance < 4.5 && (enemy.state==='strike' || enemy.stunTimer>0)) {
        if (game.skillReady(0)) input('KeyZ',true);
        else if (distance<3.25) input('KeyJ',true);
      }
    }
    input('KeyW',distance>2.15 && (enemy.state!=='windup' || distance>6) && ready && !game.combat.guard);
    ticks(game,1,true);
    stageTwo ||= enemy.duelStage===2;
  }
  assert.ok(stageTwo && game.state.duel==='done',JSON.stringify({strategy,hp:game.player.hp,enemyHp:enemy.hp,stage:enemy.duelStage,guarded,lunges,state:game.state.duel}));
  assert.ok(strategy==='guard' ? guarded>0 : lunges>0, JSON.stringify({strategy,parryInputs,guarded,lunges}));
  console.log('PASS: full duel won using',strategy,{guarded,lunges,stageTwo});
}
