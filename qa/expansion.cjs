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
    dockKeeper, freightNpc, freightRoutes, missingDocks, markerPosts, herbTrader, physician, ferryman, dayMarket, saltTrack, physicianPosts,
    proofPosts, herbalistPost, lostCrate, convoyPost, closedBridge, openBridge, bridgeLanding, trainingPost, trainingTargets,
    renewableNodes, companionHome, stepFreight, stepTravelCompanion, trustFor, previewAttribute, readBuild, respecAttributes, trackedObjective, worldObjective,
    changePeriod, nodeTaken, buyGood, sellGood, stockFor, marketPrice, chooseSmithTrait, currentSkillCost,
    saveLoadout, applyLoadout, spearEquipped, pickInner, abandonSide, get derived() { return derived; }, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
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
function routeAt(game, point, label, choice) {
  moveTo(game, point);
  game.advanceFrame();
  const prompt = game.document.getElementById('interactPrompt');
  assert.ok(prompt.textContent.includes(label), `Expected ${label}, got ${prompt.textContent}`);
  prompt.click();
  if (choice) game.choose(choice);
}


const newGame = boot();
const initial = newGame.snapshot();
delete initial.adventure.world;
for (const key of ['inner','outfit','loadouts']) delete initial.adventure.rpg[key];
const version3Save = 'yunlan-wuxia-journal-v3';
const pack = snapshot => new Map([[version3Save,JSON.stringify({version:3,active:0,slots:[snapshot,null,null],backups:[null,null,null]})]]);
let game = boot(pack(initial));
assert.equal(game.state.world.tracking,'main');
assert.deepEqual(game.state.rpg.loadouts,[null,null]);
const world = () => game.state.world;
const at = (point, label, choice) => routeAt(game,point,label,choice);
const click = id => game.document.getElementById(id).click();
const guideTab = name => { game.toggleGuide(); click('guideTab-'+name); };
const key = code => game.window.fire('keydown',{code});
const exercise = n => {for(let i=0;i<n;i++) { game.stepPlayer(.02); game.stepCombat(.02); }};

at(game.dockKeeper,'探問跟護運','接下「渡口未歸」');
at(game.dockKeeper,'探問跟護運','問上游');
at(game.missingDocks[0],'問茶棚茶客','轉去下游');
at(game.missingDocks[1],'查看阿水','帶口信');
at(game.dockKeeper,'探問跟護運','交代船伕去向');
assert.equal(world().jobs.missing,'done');
at(game.freightNpc,'鏢局護運','護運走官道');
assert.equal(world().jobs.freight,'road');
guideTab('quest');
const region = game.document.getElementById('worldJournal');
const giveUp = region.children.find(child=>child.textContent.includes('暫放「渡口護運」'));
assert.ok(giveUp);
giveUp.click();
assert.equal(world().jobs.freight,'open');
game.toggleGuide();
const both = game.snapshot();
const actual = (route) => {
  const game = boot(pack(both));
  const origin = game.freightNpc;
  routeAt(game,origin,'鏢局護運',route==='road'?'護運走官道':'護運走河堤');
  for(let i=0;i<1800&&game.state.world.jobs.freight===route;i++){
    moveTo(game,origin,1,0);
    game.stepFreight(.025);
  }
  assert.equal(game.state.world.jobs.freight,'return',
    JSON.stringify({route,point:game.state.world.freightStep,npc:[origin.x,origin.y,origin.z],targets:game.freightRoutes[route]}));
  routeAt(game,origin,'鏢局護運','交票開通快線');
  assert.ok(game.state.world.dockPass);
  assert.ok(game.state.rpg.owned.includes('convoySpear'));
  const before = game.townState.silver;
  routeAt(game,game.dockKeeper,'探問跟護運','持鏢旗去官道路棚');
  assert.equal(game.player.z,game.freightRoutes.road.at(-1).z);
  routeAt(game,game.freightRoutes.road.at(-1),'搭渡頭快線');
  assert.equal(game.townState.silver,before);
  return game;
};
actual('road');
game = actual('bank');
assert.equal(game.trustFor('escort'),2);

startChapter(game);
moveTo(game,{x:game.bridgeLanding.x,z:game.bridgeLanding.z,y:.12});
game.player.grounded=false;
assert.match(game.questPrompt()?.[0]??'', /重試石徑/);
game.questPrompt()[1]();
assert.equal(game.player.z,game.bridgeEntrance.z);
at(game.bridgeLanding,'橋側石徑');
assert.equal(game.state.route,'qinggong');
assert.ok(world().bridgeRope);
at(game.closedBridge,'過回龍捷徑');
assert.equal(game.player.z,game.openBridge.z);
at(game.openBridge,'返回橋南');
assert.equal(game.player.z,game.closedBridge.z);
for(const [i,point] of game.markerPosts.entries()) if(!world().notes.includes(i)) at(point,point.name,'記下見聞');
assert.equal(world().notes.length,3);
guideTab('quest');
const tracking = game.document.getElementById('worldJournal').children.find(node=>node.children.some(option=>option.value==='off'));
assert.ok(tracking,'journal includes the actual tracking selector');
tracking.value='off'; tracking.fire('change');
assert.equal(game.trackedObjective(),null);
game.toggleGuide();
game.advanceFrame(80);
assert.equal(game.compass.textContent,'追蹤已關閉');
game = boot(game.store);
assert.equal(world().tracking,'off');
assert.ok(world().bridgeRope);
assert.ok(world().dockPass);
assert.equal(game.trackedObjective(),null);
console.log('PASS M2: two physical escort routes, alternatives, portable return paths, bridge fallback, notes, tracking and reload');

const beforeDay = world().day;
const dayPhysician = {...game.physician};
const dayBoat = {...game.ferryman};
game.changePeriod(true);
assert.notEqual(game.physician.z,dayPhysician.z);
assert.notEqual(game.ferryman.z,dayBoat.z);
assert.equal(game.herbTrader.z,game.saltTrack.z);
at(game.saltTrack,'東市夜貨');
at(game.convoyPost,'爭道鏢隊','出示護運票');
assert.equal(world().jobs.convoy,'done');
game.changePeriod(false,true);
assert.equal(world().day,beforeDay+1);
assert.equal(game.herbTrader.z,game.dayMarket.z);
at(game.herbTrader,'日間藥攤','查問兩張貨帖');
game.choose('接下比對貨帖');
at(game.proofPosts[0],'青釉箱');
at(game.proofPosts[1],'貨簿');
at(game.herbTrader,'日間藥攤','查問兩張貨帖');
game.choose('東門直入');
assert.equal(world().jobs.proof,'return');
at(game.herbTrader,'日間藥攤','查問兩張貨帖');
game.choose('經西倉轉運');
assert.ok(world().marketRoute);
at(game.proofPosts[0],'抄貨路');
assert.equal(game.player.z,game.cargoDesk.z);
at(game.herbalistPost,'落難藥販','落斜坡找藥箱');
at(game.lostCrate,'取紅繩藥箱');
at(game.herbalistPost,'落難藥販','交回紅繩藥箱');
assert.equal(world().jobs.herbalist,'done');
console.log('PASS M2/M4: NPC schedules, day/night cargo, evidence choices, market shortcut and two roadside events');

game.state.phase='done';
game.collectScroll(game.scrolls[1]);
const meadow=game.renewableNodes.filter(n=>n.id.startsWith('inn'));
const ravine=game.renewableNodes.filter(n=>n.id.startsWith('falls'));
const herbsBefore = game.state.bag.herb;
for(const node of meadow.slice(0,2)) at(node,'採集止血草');
assert.equal(game.state.bag.herb,herbsBefore+2);
game.collectMaterial(meadow[0]);
assert.equal(game.state.bag.herb,herbsBefore+2);
assert.match(game.craftSupply('bandage'),/製成/);
at(game.physician,'看診跟捐藥','交一包自備止血散');
assert.ok(game.state.rpg.owned.includes('clinicSash'));
assert.ok(game.trustFor('clinic')>=2);
const silver=game.townState.silver;
const expected=game.marketPrice('herbs','herb');
assert.match(game.buyGood('herbs','herb'),/買入/);
assert.match(game.sellGood('herb'),/賣出/);
assert.equal(game.townState.silver,silver-expected+2);
for(let i=0;i<4;i++) game.buyGood('herbs','herb');
assert.equal(game.stockFor('herbs','herb'),0);
const spent=game.townState.silver;
assert.match(game.buyGood('herbs','herb'),/售罄/);
assert.equal(game.townState.silver,spent);
at(game.contacts.inn,'歇腳同聽書','聽說書');
game.choose('追蹤南道');
at(game.contacts.inn,'歇腳同聽書','等到入夜');
assert.ok(game.nodeTaken(meadow[0]));
at(game.contacts.inn,'歇腳同聽書','歇到天明');
assert.equal(game.nodeTaken(meadow[0]),false);
assert.equal(game.stockFor('herbs','herb'),5);
for (const node of ravine) assert.ok(!game.nodeTaken(node));
assert.ok(world().jobs.freight==='done' && world().jobs.convoy==='done');
const archived = game.snapshot();
archived.adventure.verdict='seized';
archived.adventure.followUp=false;
const shortage=boot(pack(archived));
assert.equal(shortage.stockFor('herbs','bandage'),0);
assert.equal(shortage.stockFor('escort','bandage'),2);

game = boot(game.store);
at(game.contacts.apprentice,'藥童同行','邀請阿禾同行');
assert.equal(world().companion,true);
game.teleportToSpot(12);
assert.ok(Math.hypot(game.player.x-game.contacts.apprentice.x,game.player.z-game.contacts.apprentice.z)<6);
at(game.serviceEntrance(game.teaHouse),'假藥傳聞','記下傳聞');
at(game.herbBasket,'比對封條','取雙魚樣本');
moveTo(game,game.contacts.apprentice);
game.advanceFrame();
assert.match(game.questPrompt()?.[0]??'',/辨認雙魚藥樣/);
game.questPrompt()[1]();
game.choose('記下阿禾辨藥結果');
assert.equal(game.state.medicine.evidence,'test');
assert.equal(game.state.medicine.ledger,false);
assert.equal(boot(game.store).state.world.companion,true);
console.log('PASS M4: crafting, two gathering routes, replenishment, finite stock, anti-arbitrage, trust unlock, shortage and companion shortcut');

const fighter=boot(pack(archived));
game=fighter;
moveTo(game,game.contacts.inn);
const spentStat=Object.values(game.state.rpg.attributes).reduce((sum,v)=>sum+v,0);
game.earnXp(280);
const points=game.state.points;
const originalHp=game.player.maxHp;
assert.match(game.previewAttribute('vitality'),new RegExp(String(originalHp+12)));
guideTab('person');
game.document.getElementById('guideTraining').children[1].children[1].click();
assert.equal(game.player.maxHp,originalHp+12);
assert.equal(game.state.points,points-1);
assert.match(game.respecAttributes(),/退回/);
assert.equal(game.state.points,points+spentStat);
assert.match(game.respecAttributes(),/無法/);
game.toggleGuide();

at(game.trainingPost,'試招木靶','領取練槍');
assert.ok(game.state.rpg.owned.includes('trainingSpear'));
assert.match(game.saveLoadout(0),/已記錄/);
game.changeGear('trainingSpear');
game.pickInner('pursuit');
assert.match(game.saveLoadout(1),/已記錄/);
assert.ok(game.spearEquipped());
assert.match(game.applyLoadout(0),/已切換/);
assert.equal(game.spearEquipped(),false);
assert.match(game.applyLoadout(1),/已切換/);
assert.equal(game.state.rpg.inner,'pursuit');
assert.ok(game.spearEquipped());
moveTo(game,game.trainingPost);
at(game.trainingPost,'試招木靶','啟動雙木靶');
game.player.facing=0;
key('KeyJ');
exercise(13);
assert.equal(game.player.attackStyle,'spear');
assert.match(game.timing(),/木靶命中 2／2/);
exercise(20);
key('KeyU');
assert.ok(game.player.vz>0,'heavy spear begins with withdrawal');
exercise(48);
moveTo(game,game.contacts.inn);
const previousOre=game.state.bag.ore;
game.state.bag.ore+=2;
assert.match(game.chooseSmithTrait('trainingSpear','break'),/\+8/);
assert.equal(game.state.bag.ore,previousOre);
assert.match(game.chooseSmithTrait('trainingSpear','break'),/同一/);
const priorBreak=game.readBuild(game.state.rpg.attributes).break;
assert.equal(priorBreak,14);
game.pickInner('reversal');
game.saveAdventure();
game = boot(game.store);
assert.equal(game.spearEquipped(),true);
assert.equal(game.state.rpg.inner,'reversal');
assert.equal(game.readBuild(game.state.rpg.attributes).break,priorBreak);
assert.match(game.applyLoadout(0),/已切換/);
assert.equal(game.spearEquipped(),false);
console.log('PASS M3: previews, point conservation, two loadouts, two weapons, piercing pair and heavy retreat, smith effect and reload');
