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
  capture({ windRopeX,windRopeZ,windRopeArt,windRopeDesk,windRopeLanding,windRopeRescueDestination,windRopePrompt,canWindRopeRewind,windRopeRewind,stoneGrottoAxis,openJourneyHome,hurtPlayer,resetGame,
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



const g=boot(new Map(),true);
g.state.tutorial.step=5;
const desk=g.windRopeDesk, d=()=>g.district();
const danger=g.safeSpawn(1072,g.stoneGrottoAxis(1072));
const oldInn=g.safeSpawn(g.contacts.inn.x+1.1,g.contacts.inn.z+2.8);
const walkMain=(start,end)=>{
  const dir=end>=start?1:-1;
  for(let x=start;dir*(end-x)>=0;x+=2*dir)walk(g,x,g.stoneGrottoAxis(x));
};
moveTo(g,g.safeSpawn(1028,g.stoneGrottoAxis(1028)));
walkMain(1030,1040);walk(g,desk.x,g.stoneGrottoAxis(desk.x));walk(g,desk.x,desk.z);
assert.ok(g.player.grounded);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'stoneGrotto');
assert.equal(g.nearbyTrailLeads('stoneGrotto',d())[0].key,'windRope');
d().tracking='windRope';assert.equal(g.trackedObjective().name,desk.name);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,desk.x,desk.y,desk.z),desk.x,desk.y,desk.z);
assert.ok(cover>.99);
const coilPostX=g.windRopeX-3.34,coilPostZ=g.windRopeZ+1.14;
assert.ok(g.blockedAt(coilPostX,g.terrainHeight(coilPostX,coilPostZ),coilPostZ,g.playerBody));
assert.ok(g.windRopeArt.base.count>1000);
assert.ok(g.drawRopeFlag().includes(g.windRopeArt.ordinary));
g.player.grounded=false;assert.equal(g.windRopePrompt(),null);g.player.grounded=true;
const menu=()=>interact(g,'古道接應');
const present=label=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes(label));
const spend=()=>g.choose('用救命繩折返');
const walkToSafeDesk=()=>{walk(g,desk.x,g.stoneGrottoAxis(desk.x));walk(g,desk.x,desk.z);};
const hp=47,qi=19;g.player.hp=hp;g.player.qi=qi;
menu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'windRope');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'護徑');
g.choose('備一條救命繩');
assert.equal(d().windRopeReady,true);
assert.equal(g.player.hp,hp);assert.equal(g.player.qi,qi);
assert.ok(g.drawRopeFlag().includes(g.windRopeArt.ready));
g.choose('收起救命繩');assert.equal(d().windRopeReady,false);
g.choose('備一條救命繩');assert.ok(g.loadAdventure());assert.equal(d().windRopeReady,true);
moveTo(g,desk);assert.equal(g.canWindRopeRewind(),false,'not available on the west side');
walk(g,desk.x,g.stoneGrottoAxis(desk.x));walkMain(1042,1072);
assert.equal(g.canWindRopeRewind(),true);
g.state.palace='active';assert.equal(g.canWindRopeRewind(),false,'another active checkpoint cannot spend the return');g.windRopeRewind();assert.ok(d().windRopeReady);g.state.palace='locked';
g.player.hp=hp;g.player.qi=qi;
g.openJourneyHome();spend();
assert.ok(Math.hypot(g.player.x-g.windRopeLanding.x,g.player.z-g.windRopeLanding.z)<.8);
assert.equal(g.player.hp,hp);assert.equal(g.player.qi,qi);
assert.equal(d().windRopeReady,false,'manual rewind spends the same single use');
assert.ok(g.drawRopeFlag().includes(g.windRopeArt.ordinary));

const defeat=()=>{g.player.invuln=0;g.hurtPlayer(5000,null,true);assert.equal(g.player.dead,true);};
const restart=()=>g.document.getElementById('restartBtn').click();
walkToSafeDesk();menu();g.choose('備一條救命繩');
moveTo(g,g.safeSpawn(1,26));defeat();
assert.equal(g.windRopeRescueDestination(),null);restart();
assert.ok(Math.hypot(g.player.x-oldInn.x,g.player.z-oldInn.z)<.8);
assert.equal(d().windRopeReady,true,'ordinary defeat elsewhere leaves the rope armed');
moveTo(g,danger);g.state.palace='active';defeat();
assert.equal(g.windRopeRescueDestination(),null,'active encounter checkpoint takes precedence');restart();
assert.equal(d().windRopeReady,true);g.state.palace='locked';
moveTo(g,danger);defeat();
assert.ok(g.windRopeRescueDestination());
assert.match(g.document.getElementById('restartBtn').textContent,/返風磐繩坊/);
restart();
assert.equal(g.player.dead,false);
assert.ok(Math.hypot(g.player.x-g.windRopeLanding.x,g.player.z-g.windRopeLanding.z)<.8);
assert.equal(d().windRopeReady,false);
moveTo(g,danger);defeat();restart();
assert.ok(Math.hypot(g.player.x-oldInn.x,g.player.z-oldInn.z)<.8,'second local defeat without re-arming uses old default');
moveTo(g,danger);g.resetGame(false);
assert.ok(Math.hypot(g.player.x-1,g.player.z-26)<.8,'normal return stays unchanged');
assert.equal(g.restoreWorld({windRopeReady:'yes'}).windRopeReady,false);
assert.equal(g.restoreWorld({windRopeReady:true}).windRopeReady,true);
assert.equal(g.restoreWorld({}).windRopeReady,false);
console.log('PASS 風磐繩坊: swept boardwalk remains clear, optional rope station, rain/solid/visible pennant, one-use no-heal return and local defeat recovery, existing/default and outside-region respawns, valid save/rearm');
