const assert = require('node:assert/strict');
const fs = require('node:fs');

class Element {
  constructor() {
    this.hidden = false;
    this.dataset = {};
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
  setAttribute(k,v) { (this.attributes??={})[k]=String(v); }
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
  capture({patrolRecap,renderPatrolRecap,renderPatrolLedger,notePatrolRecap,  get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, renderHint, combatNote, patrolCue, advanceClock:seconds=>{worldTime+=seconds;}, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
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
const e=g.enemies.find(enemy=>enemy.wild&&g.enemyPresent(enemy));
assert.ok(e);
const p=g.player,line=g.document.getElementById('playHint');
const hint=()=>{g.renderHint();return line.textContent;};
const reset=({guard=true,stamina=100,qi=10,behind=false}={})=>{
  Object.assign(e,{x:p.x,z:p.z+(behind?2:-2),y:p.y,stunTimer:0,poise:40,state:'idle'});
  Object.assign(p,{facing:0,invuln:0,parryWindow:0,qi,hp:p.maxHp,attackTimer:0,dodgeCd:0,dodgeTimer:0});
  Object.assign(g.combat,{guard,window:0,stamina,broken:0});
};
const setGear=key=>{
  g.state.rpg.owned.push(key);
  g.changeGear(key);
};
setGear('warrantShield');
reset();g.hurtPlayer(20,e);
assert.match(hint(),/正面擋住 · 耗 14 體力（磐石扣）/);
assert.equal(g.combat.stamina,86);
assert.equal(line.dataset.patrolTone,'success');
g.combatNote('另一個劇情提示');assert.equal(hint(),'另一個劇情提示');assert.equal(line.dataset.patrolTone,'');
g.state.rpg.practice=['pine','mist'];g.state.rpg.inner='breath';
reset();g.hurtPlayer(20,e);
assert.match(hint(),/耗 22 體力.*抱元回 12 氣/);assert.equal(p.qi,22);
reset({stamina:10});g.hurtPlayer(20,e);
assert.match(hint(),/守唔住 · 呢下要 14 體力/);assert.equal(g.combat.broken,1.05);
assert.equal(line.dataset.patrolTone,'warning');
reset();g.hurtPlayer(20,e,true);assert.match(hint(),/呢招擋唔到/);
reset({behind:true});g.hurtPlayer(20,e);assert.match(hint(),/側後受襲/);
reset({qi:p.maxQi-3});g.combat.window=.1;g.hurtPlayer(20,e);
assert.match(hint(),/完美格擋 · 回氣 \+3/);
reset();g.pressure(e,45);assert.match(hint(),/敵人架勢已破/);assert.equal(e.poise,0);
assert.equal(line.dataset.patrolTone,'break');
g.advanceClock(1.6);assert.equal(hint().includes('架勢已破'),false);assert.equal(line.dataset.patrolTone,'');
assert.equal(g.patrolCue({...e,wild:false},'skip','warning'),false);
assert.equal(g.patrolCue({...e,x:p.x+20},'skip','warning'),false);
e.x=p.x+30;
e.state='idle';
setGear('warrantWind');
reset({guard:false});
Object.assign(e,{homeX:e.x,homeZ:e.z,state:'windup',telegraphType:'slash',stateTimer:.005,facing:Math.PI,range:3,attackCd:0});
g.camera.yaw=0;g.controls.dx=1;g.controls.dz=0;
g.triggerDodge();
assert.equal(g.combat.stamina,89);
assert.equal(p.sideDodge,true);assert.equal(p.parryWindow,0);
g.stepEnemies(.02);
assert.match(hint(),/側閃成功 · 耗 11 體力 · 接斬突刺/);
assert.ok(g.evasion()>0);
console.log('PASS real patrol defense receipts distinguish success and misses, costs/qi with two builds, expiry, stance breaks and actual dodge/stamina');

const xs=g.patrolRecap();assert.ok(xs.length>3&&xs.length<=6);
assert.ok(xs.some(a=>a.tone==='warning'));
assert.ok(xs.every(a=>a.name===e.name));
assert.ok(xs.some(a=>a.message.includes('側閃')));
const all=n=>[n.textContent,...n.children.map(all)].join(' ');
const panel=g.renderPatrolRecap();assert.match(all(panel),/最近交手|側閃成功/);
const pg=[];const hunt=n=>{const t=n.attributes?.['data-recap-tone'];if(t)pg.push(t);n.children.forEach(hunt)};hunt(panel);
assert.deepEqual(pg,xs.map(x=>x.tone));
g.notePatrolRecap(e,'測試交互','warning',100);
g.notePatrolRecap(e,'測試交互','warning',100.2);
assert.equal(g.patrolRecap().filter(x=>x.message==='測試交互').length,1);
for(let i=0;i<12;i++)g.notePatrolRecap(e,'對照 '+i,'success',102+i);
assert.equal(g.patrolRecap().length,6);
assert.equal(g.patrolRecap()[0].message,'對照 11');
assert.ok(!JSON.stringify(g.state).includes('對照 11'));
assert.equal(boot(new Map(),true).patrolRecap().length,0);
assert.match(all(g.renderPatrolLedger()),/短刀|長槍|弓手|盾衛/);
console.log('PASS real defense receipts stay in a bounded current-session recap, ordering and duplicate control, nearby style advice without save data changes');
