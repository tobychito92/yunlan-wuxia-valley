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
    player, scrolls, combat, skillCatalog, springStation,springWaveMat,springWaveRing,springWaveOnMat,springWaveManual,stepSpringWave,stepProjectilesAndVfx,district,restoreWorld, updatePracticeHud, field:()=>springWaveRun, setFieldTime:time=>{worldTime=time;}, fieldTime:()=>worldTime, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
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
const el=id=>g.document.getElementById(id), p=g.player;
const move=q=>Object.assign(p,{x:q.x,y:q.y,z:q.z,grounded:true,vx:0,vy:0,vz:0});
move(g.springStation);
g.state.tutorial.step=5;
const open=()=>{
 const info=g.questPrompt();
 assert.match(info?.[0],/聽泉驛亭/);
 info[1]();g.choose('睇一氣穿雙環');
};
open();g.choose('開始試環');
assert.ok(g.field());
assert.equal(g.field().shots,0);
p.facing=Math.PI;
el('tQi').fire('pointerdown');
assert.equal(g.field().shots,0);
assert.equal(g.projectiles.at(-1).springWave,null);
g.projectiles.length=0; // Let the off-mat tutorial shot leave without affecting target setup.
const walk=(x,z)=>{
 for(let i=0;i<150;i++){
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   if(d<.07){p.vx=p.vz=0;return;}
   const v=Math.min(4.2,d/.03);
   p.vx=dx/d*v;p.vz=dz/d*v;g.moveActor(p,.03,g.playerBody);
 }
 assert.fail('route stuck '+JSON.stringify([p.x,p.z,x,z]));
};
walk(29,85);walk(29,81.9);assert.ok(g.springWaveOnMat());
g.updatePracticeHud();assert.match(el('practiceLabel').textContent,/一氣穿雙環/);
const run=g.field(),start=run.started;
const cast=(phase,dir)=>{
 g.setFieldTime(start+phase);
 Object.assign(p,{facing:dir,attackTimer:0,qi:p.maxQi});
 el('tQi').fire('pointerdown');
 const shot=g.projectiles.at(-1);
 assert.equal(shot.springWave?.id,run.id);
 assert.ok(p.qi<p.maxQi);
 let sawNear=false;
 for(let i=0;i<36&&g.projectiles.includes(shot);i++){
   const t=g.fieldTime()+.025;g.setFieldTime(t);
   g.stepProjectilesAndVfx(.025);sawNear ||= shot.springWave.near;
 }
 return {sawNear,shot};
};
const shot1=cast(.58,Math.PI);
assert.equal(shot1.sawNear,true);assert.equal(run.shots,1);assert.equal(g.district().springWaveBest,null);
walk(29.69,81.9);assert.ok(g.springWaveOnMat());
const angle=Math.atan2(-(30.62-p.x),-(94.4-p.z));
const shot2=cast(5.28,angle);
assert.equal(shot2.sawNear,false);assert.equal(shot2.shot.springWave.far,true);assert.equal(run.shots,2);assert.equal(g.district().springWaveBest,null);
walk(29,81.9);
const shot3=cast(9.4-(94.4-p.z)/22,Math.PI);
assert.equal(shot3.sawNear,true);assert.equal(run.shots,3);
assert.equal(g.field(),null);assert.equal(g.district().springWaveBest.shots,3);
assert.equal(g.state.tutorial.step,5);
const saved=boot(g.store,true);
assert.equal(saved.district().springWaveBest.shots,3);assert.equal(saved.field(),null);
assert.equal(saved.restoreWorld({springWaveBest:{shots:0,ms:15}}).springWaveBest,null);
move(g.springStation);open();g.choose('開始試環');
g.setFieldTime(g.field().started+51);g.stepSpringWave();assert.equal(g.field(),null);
assert.equal(g.district().springWaveBest.shots,3);
console.log('PASS actual collision walk, touch projectile hits near-only then far-only then both in one shot, off-mat and timeout, record survives reload');
