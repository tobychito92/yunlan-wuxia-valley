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
  capture({ windRopeEast,windRopeEastUnlocked,prepareWindRopeEast,cloudWatermillDesk,startCloudMill,adjustCloudMill,testCloudMill,windRopeX,windRopeZ,windRopeArt,windRopeDesk,windRopeLanding,windRopeRescueDestination,windRopePrompt,canWindRopeRewind,windRopeRewind,stoneGrottoAxis,openJourneyHome,hurtPlayer,resetGame,
    weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,contacts,
    drawRopeFlag:()=>{ const original=draw, log=[];
      try { draw=(mesh)=>log.push(mesh);drawWindRope(); }
      finally { draw=original; }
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



const g=boot(new Map(),true),d=()=>g.district();
g.state.tutorial.step=5;
const desk=g.windRopeDesk, east=g.windRopeEast, home=g.windRopeLanding;
const menu=()=>interact(g,'古道接應');
const choice=label=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes(label));
const exit=()=>g.document.getElementById('jobDialog').close();
const walkMain=(start,end)=>{
 const dir=end>=start?1:-1;
 for(let x=start;dir*(end-x)>=0;x+=2*dir)walk(g,x,g.stoneGrottoAxis(x));
};
moveTo(g,desk);menu();
assert.equal(choice('備東樁'),undefined);
assert.equal(g.prepareWindRopeEast(),false);
g.choose('備一條救命繩');exit();
assert.ok(d().windRopeReady);
walk(g,desk.x,g.stoneGrottoAxis(desk.x));walkMain(1042,1072);
g.openJourneyHome();g.choose('用救命繩折返');
assert.ok(Math.hypot(g.player.x-home.x,g.player.z-home.z)<.8);
assert.equal(d().windRopeProof,true);assert.equal(g.windRopeEastUnlocked(),false);
moveTo(g,g.cloudWatermillDesk);
g.startCloudMill('grind');g.adjustCloudMill('gate');g.adjustCloudMill('gear');g.testCloudMill();exit();
assert.equal(d().cloudMillBits,2);assert.equal(g.windRopeEastUnlocked(),true);
moveTo(g,desk);menu();
assert.ok(choice('備東樁').disabled);
g.state.economy.materials.copper=2;
g.openJourneyHome();exit();menu();g.choose('備東樁');exit();
assert.equal(g.state.economy.materials.copper,1);assert.equal(d().windRopeRig,'east');
assert.equal(g.prepareWindRopeEast(),false);
assert.equal(g.state.economy.materials.copper,1);
assert.ok(g.loadAdventure());
assert.equal(d().windRopeRig,'east');assert.equal(d().windRopeProof,true);
moveTo(g,desk);
const pos={...g.player};
g.player.hp=42;g.player.qi=31;
g.openJourneyHome();g.choose('用救命繩去背山東樁');
assert.ok(Math.hypot(g.player.x-east.x,g.player.z-east.z)<.82);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'stoneGrotto');
assert.equal(g.blockedAt(g.player.x,g.player.y,g.player.z,g.playerBody),false);
assert.equal(g.player.hp,42);assert.equal(g.player.qi,31);assert.equal(d().windRopeReady,false);
assert.equal(g.canWindRopeRewind(),false);
moveTo(g,pos);menu();g.choose('備東樁');exit();
assert.equal(g.state.economy.materials.copper,0);
moveTo(g,g.safeSpawn(1,26));assert.equal(g.canWindRopeRewind(),false);
moveTo(g,desk);g.player.invuln=0;g.hurtPlayer(5000,null,true);
assert.match(g.document.getElementById('restartBtn').textContent,/返背山東樁/);
g.document.getElementById('restartBtn').click();
assert.ok(Math.hypot(g.player.x-east.x,g.player.z-east.z)<.82);
assert.equal(d().windRopeReady,false);
const old=g.restoreWorld({windRopeReady:true,windRopeRig:'east'});
assert.equal(old.windRopeRig,'west');assert.equal(old.windRopeReady,true);
console.log('PASS earned real ordinary rope proof + grinder repair, exclusive paid east route, safe no-refill use, local death rescue and legacy saves');
