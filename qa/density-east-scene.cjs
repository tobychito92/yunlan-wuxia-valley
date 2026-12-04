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
  capture({ glazeGardenX,glazeGardenZ,glazeGardenDesk,glazeGardenApproach,glazeGardenPrompt,glazeGardenBreathe,clayTerraceAxis,nearbyTrailLeads,
    getGlazeArt:()=>glazeGardenMeshes,
    drawGarden:()=>{const original=draw,log=[];
      try{draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawGlazeGarden();}finally{draw=original;}
      return log;
    },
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






const g=boot(new Map(),true), d=()=>g.district(), desk=g.glazeGardenDesk, x=g.glazeGardenX,z=g.glazeGardenZ;
g.state.tutorial.step=5;
const main=(a,b)=>{
  const sign=b>=a?1:-1;
  for(let u=a;(b-u)*sign>=0;u+=sign)walk(g,u,g.clayTerraceAxis(u));
};
const viaGarden=()=>{
  walk(g,x,g.clayTerraceAxis(x));
  for(const p of g.glazeGardenApproach)walk(g,p.x,p.z);
  walk(g,desk.x,desk.z);
};
moveTo(g,g.safeSpawn(2341,g.clayTerraceAxis(2341)));
main(2342,2369);
main(2368,2356);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'clayTerrace');
d().tracking='glazeGarden';assert.ok(g.trackedObjective().clayLeg);
assert.ok(g.nearbyTrailLeads('clayTerrace',d()).some(r=>r.key==='glazeGarden'));
viaGarden();
assert.ok(g.player.grounded);
assert.equal(g.trackedObjective().name,desk.name);
const a0=x-2.31,b0=z-3.50;
assert.ok(g.blockedAt(a0,g.terrainHeight(a0,b0),b0,g.playerBody),'outer arch masonry is solid');
assert.ok(!g.blockedAt(x,g.terrainHeight(x,b0),b0,g.playerBody),'open arch centre stays walkable');
const a=()=>g.getGlazeArt(),draws=()=>g.drawGarden(), seen=mesh=>draws().some(r=>r.mesh===mesh);
draws();assert.ok(seen(a().base)&&seen(a().plants)&&seen(a().water));
assert.ok(a().base.count>2500&&a().plants.count>1000);
console.log('Glaze garden authored triangles (stoneware/maple foliage/reflection water):',...['base','plants','water'].map(k=>a()[k].count/3));
assert.ok(seen(a().cup.base)&&!seen(a().cup.teal)&&!seen(a().cup.ochre));
assert.ok(seen(a().pearl),'fresh cup water shimmers');
d().clayFired='teal';d().clayStarted=true;d().clayClues=3;assert.ok(seen(a().cup.teal)&&!seen(a().cup.ochre));
d().clayFired='ochre';assert.ok(seen(a().cup.ochre)&&!seen(a().cup.teal));
g.player.grounded=false;assert.equal(g.glazeGardenPrompt(),null);g.player.grounded=true;
const initialPhase=g.state.phase,initialXP=g.state.xp,initialSilver=g.townState.silver;
const menu=()=>interact(g,'釉影園');
const choice=()=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes('坐下調息'));
g.player.qi=g.player.maxQi;menu();
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'clayGlazeGarden');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'釉影');
assert.match(g.document.getElementById('jobCopy').textContent,/朱土暖釉盞/);
assert.equal(choice().disabled,true);
g.glazeGardenBreathe();assert.equal(d().glazeGardenDay,-1);
const originalHp=42;g.player.hp=originalHp;g.player.qi=9;
menu();g.choose('坐下調息');
assert.equal(g.player.qi,Math.min(g.player.maxQi,9+Math.ceil(g.player.maxQi*.28)));
assert.equal(g.player.hp,originalHp);assert.equal(d().glazeGardenDay,0);
assert.ok(!seen(a().pearl),'spent cup loses its reflective fill');
assert.equal(choice(),undefined);assert.equal(g.townState.silver,initialSilver);assert.equal(g.state.xp,initialXP);
assert.equal(g.state.phase,initialPhase);assert.equal(d().clayFired,'ochre');
g.player.qi=11;g.glazeGardenBreathe();assert.equal(g.player.qi,11,'cannot farm same-day refill');
assert.equal(g.loadAdventure(),true);assert.equal(d().glazeGardenDay,0);
assert.equal(d().clayFired,'ochre');moveTo(g,desk);
d().day=1;g.player.qi=5;menu();assert.ok(seen(a().pearl));g.choose('坐下調息');assert.equal(d().glazeGardenDay,1);
assert.equal(g.restoreWorld({glazeGardenDay:4}).glazeGardenDay,-1);
assert.equal(g.restoreWorld({day:4,glazeGardenDay:3}).glazeGardenDay,3);
assert.equal(g.restoreWorld({}).glazeGardenDay,-1);
moveTo(g,g.safeSpawn(2410,claySafeZ()));
function claySafeZ(){return g.clayTerraceAxis(2410)-80;}
assert.equal(g.drawGarden().length,0,'lazy garden meshes stay culled outside the local view');
console.log('PASS 釉影園: original road both ways, real level approach through moon gate, fired palette and cup water state, guarded daily Qi only, re-arm/save/old story unaffected, local rendering');
