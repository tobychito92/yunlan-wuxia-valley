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
  setAttribute(name,value) { this[name]=value; }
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
  capture({ useWhetstone,activeWhetstone,weaponPolishPower,combat,activateSkill,stepCombat,stepPlayer,triggerAttack,hurtPlayer,makeEncounterEnemy,advanceOnly:dt=>{worldTime+=dt;},timingNoteNow:()=>timingNote,mineFoundryX,mineFoundryZ,mineFoundryArt,mineFoundryScale,mineFoundryFire,mineFoundryPrompt,fireMineFoundry,mineRoadZ,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
    get state() { return adventure; },get enemies() { return enemies; },
    player,townState,trackedObjective,terrainHeight,outlandRegion,district,questPrompt,moveActor,playerBody,loadAdventure,safeSpawn,blockedAt,restoreWorld
  });
}`);
function boot(store = new Map(), touch = false) {
  const elements = new Map();
  let queued,clock=100;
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
    performance: { now: () => clock }, location: { reload() {} }, btoa: s => Buffer.from(s, 'binary').toString('base64'),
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
  return { ...context.probe, get state() { return context.probe.state; }, get enemies() { return context.probe.enemies; }, document, choose, store, advanceFrame, tick:ms=>{clock+=ms;}, window };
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

function walk(g,x,z) {
  for(let i=0;i<550;i++){
    const dx=x-g.player.x,dz=z-g.player.z,d=Math.hypot(dx,dz);
    if(d<.09){g.player.vx=g.player.vz=0;return;}
    const speed=Math.min(3.8,d/.025);
    g.player.vx=dx/d*speed;g.player.vz=dz/d*speed;
    g.moveActor(g.player,.025,g.playerBody);
  }
  assert.fail('Ground route blocked at '+[g.player.x.toFixed(2),g.player.z.toFixed(2)]+' heading '+[x,z]);
}

const g=boot(new Map(),true),p=g.player,d=()=>g.district(),m=()=>g.state.economy.materials;
g.state.tutorial.step=5;m().copper=2;g.townState.silver=20;
assert.equal(d().steadyPolishKnown,false);
assert.match(g.useWhetstone('steady'),/青砂/);
const scale=g.mineFoundryScale,fire=g.mineFoundryFire;
moveTo(g,g.safeSpawn(-990,g.mineRoadZ(-990)));
for(let x=-992;x>-1004;x--)walk(g,x,g.mineRoadZ(x));
walk(g,scale.x,g.mineRoadZ(scale.x)-.25);walk(g,scale.x,scale.z);
interact(g,'配料秤');g.choose('排單 · 壓磨刀石');
assert.equal(d().steadyPolishKnown,false);
assert.equal(m().copper,2);
walk(g,fire.x,fire.z);interact(g,'回爐火口');g.choose('確認開爐');
assert.match(g.document.getElementById('jobCopy').textContent,/穩鋒磨法/);
assert.equal(d().steadyPolishKnown,true);
assert.deepEqual([m().copper,m().stone,g.townState.silver],[1,2,15]);
g.document.getElementById('jobDialog').close();
const point=g.safeSpawn(1,26);
moveTo(g,point);
const attacker=g.makeEncounterEnemy({point:{x:p.x,y:p.y,z:p.z-2.12},id:'qa-test-polish',name:'木刀巡兵',style:'raider',wild:true,hp:900,poise:140},'qa-polish');
g.enemies.push(attacker);
const setup=()=>{
 Object.assign(p,{...point,grounded:true,facing:0,invuln:0,attackTimer:0,parryWindow:0,comboReset:0,combo:0,qi:p.maxQi,dodgeTimer:0});
 g.combat.cast=null;g.combat.broken=0;g.combat.guard=false;g.combat.cooldowns={};
 Object.assign(attacker,{x:point.x,y:point.y,z:point.z-2.12,alive:true,hp:900,poise:140,state:'idle',stunTimer:0,telegraphType:'slash'});
};
const swing=()=>{
 setup();g.triggerAttack();
 for(let i=0;i<20&&attacker.hp===900;i++){g.advanceOnly(.023);g.stepPlayer(.023);}
 return 900-attacker.hp;
};
const base=swing();assert.ok(base>0);
p.grounded=false;assert.match(g.useWhetstone('steady'),/地面/);assert.equal(m().stone,2);
setup();attacker.state='windup';assert.match(g.useWhetstone('steady'),/安全/);assert.equal(m().stone,2);
setup();assert.match(g.useWhetstone('steady'),/穩鋒已備/);
assert.equal(m().stone,1);assert.equal(g.weaponPolishPower(),.9);
assert.match(g.useWhetstone('sharp'),/疊加/);assert.equal(m().stone,1);
const steady=swing();assert.ok(steady<base&&steady>=base*.86);
setup();g.activateSkill(0);assert.ok(g.combat.cast);
g.hurtPlayer(22,attacker,false);assert.equal(g.combat.cast,null);assert.equal(g.activeWhetstone(),'steady');
setup();g.activateSkill(0);assert.ok(g.combat.cast);
g.hurtPlayer(12,attacker,true);assert.equal(g.combat.cast,null);assert.equal(g.activeWhetstone(),'steady');
setup();g.activateSkill(0);assert.ok(g.combat.cast);
const hp=p.hp;
g.hurtPlayer(16,attacker,false);
assert.equal(g.activeWhetstone(),'');assert.equal(p.hp,hp-16);assert.equal(g.combat.cast?.key,'pine');
assert.match(g.timingNoteNow(),/受傷但武技未斷/);
g.stepCombat(.21);
assert.equal(g.combat.cast,null);assert.ok(attacker.hp<900,'protected cast must genuinely land');
setup();g.activateSkill(0);g.hurtPlayer(16,attacker,false);assert.equal(g.combat.cast,null);
setup();assert.match(g.useWhetstone('sharp'),/已磨刀/);assert.equal(m().stone,0);
assert.equal(g.weaponPolishPower(),1.17);const sharp=swing();assert.ok(sharp>base&&sharp<=base*1.23);
g.advanceOnly(25.1);assert.equal(g.weaponPolishPower(),1);assert.equal(g.activeWhetstone(),'');
assert.ok(g.loadAdventure());assert.equal(d().steadyPolishKnown,true);assert.equal(m().stone,0);
assert.equal(g.restoreWorld({}).steadyPolishKnown,false);
assert.equal(g.restoreWorld({steadyPolishKnown:'true'}).steadyPolishKnown,false);
console.log('PASS foundry real recipe walk and unlock, mutually exclusive stone costs, exact attack effects and light-hit cast protection; heavy/red unchanged, expiry/save');
