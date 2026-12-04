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
    player, scrolls, combat, skillCatalog, district,southPatrolBoard,southPatrolPrompt,southPatrolState,startSouthPatrol,finishSouthPatrol,fieldEncounterRing,fieldEncounterSpawn,fieldEncounterRead, fieldEncounterPath, beginFieldEncounter, openFieldEncounter, field:()=>fieldEncounter, worldTick:dt=>{worldTime+=dt;stepEnemies(dt);}, stepFieldEncounter, advanceOnly:dt=>{worldTime+=dt;}, restoreWorld, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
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
const g=boot(new Map(),true),d=()=>g.district(),p=g.player;
const board=g.southPatrolBoard,ring=g.fieldEncounterRing;
const move=q=>Object.assign(p,{x:q.x,y:q.y,z:q.z,grounded:true,vx:0,vy:0,vz:0});
const el=id=>g.document.getElementById(id);
const hint=()=>el('practiceCount').textContent;
g.state.tutorial.step=5;
move(board);assert.equal(g.beginFieldEncounter(),false);
assert.equal(g.startSouthPatrol(),true);
for(const id of ['road-scout','road-bow']){
 const foe=g.enemies.find(e=>e.id===id);g.damageEnemy(foe,900,6,true,220,true);
 assert.equal(foe.alive,false);
}
assert.equal(g.southPatrolState().bits,3);assert.equal(g.finishSouthPatrol(),true);
const xp=g.state.xp,silver=g.townState.silver;
p.hp=43;p.qi=22;g.combat.stamina=77;
const launch=()=>{
 el('jobDialog').close();
 const prompt=g.southPatrolPrompt();assert.ok(prompt);
 prompt[1]();g.choose('睇引陣試哨');g.choose('去試哨');assert.ok(g.field());
};
launch();assert.equal(g.saveAdventure(),false);assert.match(g.fieldEncounterPath().task,/南口/);
const walk=(x,z)=>{
 for(let i=0;i<600;i++){
   const dx=x-p.x,dz=z-p.z,l=Math.hypot(dx,dz);
   if(l<.12){p.vx=p.vz=0;return;}
   p.vx=dx/l*4.8;p.vz=dz/l*4.8;g.moveActor(p,.03,g.playerBody);
 }
 assert.fail('walk blocked '+JSON.stringify([p.x,p.z,x,z]));
};
const approach=()=>{
 for(let i=0;i<10;i++){
  const next=g.fieldEncounterPath();
  if(!next){walk(36,169.6);return;}
  walk(next.x,next.z);
 }
 assert.fail('Trial compass did not reach circle');
};
approach();
const rival=g.field().rival;
const face=()=>{p.facing=Math.atan2(p.x-rival.x,p.z-rival.z);};
face();g.setGuard(true);
let saw=false;
for(let i=0;i<180&&g.field();i++){
 face();
 g.worldTick(.035);
 saw ||= g.fieldEncounterRead().valid;
}
assert.equal(saw,true,`rival ${JSON.stringify([rival.x,rival.z,rival.state])} player ${JSON.stringify([p.x,p.z])} cue ${hint()}`);
assert.equal(g.field(),null);
assert.ok(d().fieldEncounterBests.contain>0);
assert.equal(d().fieldEncounterBests.break,undefined);
assert.equal(p.hp,43);assert.equal(p.qi,22);assert.equal(g.combat.stamina,77);
assert.equal(g.state.xp,xp);assert.equal(g.townState.silver,silver);
assert.equal(g.enemies.includes(rival),false);
move(board);launch();approach();
const other=g.field().rival;
for(let i=0;i<240&&g.field();i++){
 const dx=other.x-p.x,dz=other.z-p.z,len=Math.hypot(dx,dz);
 if(len>2.1){p.vx=dx/len*3;p.vz=dz/len*3;g.moveActor(p,.025,g.playerBody);}
 p.facing=Math.atan2(p.x-other.x,p.z-other.z);
 if(g.player.attackTimer<=.10)g.triggerAttack(true);
 g.stepPlayer(.025);
 g.worldTick(.025);
}
assert.equal(g.field(),null);
assert.ok(d().fieldEncounterBests.break>0);
assert.equal(g.state.xp,xp);assert.equal(g.townState.silver,silver);
assert.equal(p.hp,43);assert.equal(p.qi,22);
const reload=boot(g.store,true);
assert.ok(reload.district().fieldEncounterBests.break>0);
assert.ok(reload.district().fieldEncounterBests.contain>0);
assert.equal(reload.field(),null);
assert.deepEqual(reload.restoreWorld({fieldEncounterBests:{break:2000}}).fieldEncounterBests,{});
move(board);launch();g.advanceOnly(45.2);g.stepFieldEncounter(.04);assert.equal(g.field(),null);
assert.ok(d().fieldEncounterBests.break>0);
console.log('PASS real South Patrol unlock, terrain walk and AI containment guard, actual heavy break win, no rewards/resource drift, timeout/reload');
