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
  capture({ estuaryPilotWest,estuaryPilotEast,estuaryPilotPoints,estuaryPilotAt,estuaryPilotPrompt,stepEstuaryPilot,finishEstuaryPilot,estuaryCenter,waterLevel,getPilot:()=>estuaryPilotRun,getPilotArt:()=>estuaryPilotMeshes,
    nearbyTrailLeads,weatherRoofMap,nearWeatherRoofs,weatherRoofCover,
    drawPilot:()=>{const original=draw,log=[];
      try{draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawEstuaryPilot();}finally{draw=original;}
      return log;},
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







const g=boot(new Map(),true),d=()=>g.district(),west=g.estuaryPilotWest,east=g.estuaryPilotEast;
g.state.tutorial.step=5;
const main=(a,b)=>{
  const step=Math.sign(b-a);
  for(let x=a;(b-x)*step>=0;x+=step)walk(g,x,g.estuaryCenter(x));
};
moveTo(g,g.safeSpawn(1104,g.estuaryCenter(1104)));
main(1105,1168);main(1167,1119);walk(g,west.x,west.z);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'estuaryMarket');
assert.ok(g.player.y>g.waterLevel+.4&&g.player.grounded);
assert.ok(g.nearbyTrailLeads('estuaryMarket',d()).some(c=>c.key==='estuaryPilot'));
const rx=1118.75,rz=g.estuaryCenter(rx)+5.85,ry=g.terrainHeight(rx,rz);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,rx,ry,rz),rx,ry,rz);
assert.ok(cover>.99);
const poleX=1120,poleZ=g.estuaryCenter(poleX)+4.52;
assert.ok(g.blockedAt(poleX,g.terrainHeight(poleX,poleZ),poleZ,g.playerBody));
const authored=()=>g.getPilotArt(),draws=()=>g.drawPilot(),visible=m=>draws().filter(q=>q.mesh===m);
draws();assert.ok(visible(authored().base).length&&visible(authored().extras).length);
console.log('Estuary pilot authored triangles (lanes, shelter, working posts / creels and cloth):',authored().base.count/3,authored().extras.count/3);
assert.ok(authored().base.count>2500&&authored().extras.count>150&&authored().light.reed.count>0);
g.player.grounded=false;assert.equal(g.estuaryPilotPrompt(),null);g.player.grounded=true;
const initialPhase=g.state.phase,initialXP=g.state.xp,initialSilver=g.townState.silver,
  initialNet=d().estuaryNetDone,initialCode=d().estuaryNetCode;
d().tracking='estuaryMarket';
interact(g,'引燈棚');
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'estuaryPilot');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'引燈');
g.choose('行蘆邊木徑');
let r=g.getPilot();
assert.equal(d().tracking,'estuaryPilot');
assert.equal(g.trackedObjective().name,'蘆邊木徑');
g.finishEstuaryPilot();assert.equal(d().estuaryPilotBits,0);
assert.equal(visible(authored().light.reed).length,1);
const firstPose=visible(authored().light.reed)[0].matrix;
for(let i=0;i<8;i++)g.stepEstuaryPilot(.1);
assert.notDeepEqual(visible(authored().light.reed)[0].matrix,firstPose);
moveTo(g,g.safeSpawn(1130,g.estuaryCenter(1130)+11));
const waitAt=r.distance;
for(let i=0;i<4;i++)g.stepEstuaryPilot(.1);
assert.equal(r.distance,waitAt,'light waits, not a race');
assert.equal(d().estuaryPilotBits,0);
moveTo(g,west);
function follow(){
  const q=g.getPilot(), start=q.points[0];
  walk(g,start.x,start.z);
  for(let i=0;i<230;i++){
    const t=g.estuaryPilotAt(q,Math.min(q.total,q.distance+.46));
    walk(g,t.x,t.z);g.stepEstuaryPilot(.1);
    if(q.distance>=q.total-.001)break;
    if(i===229)assert.fail('Could not follow whole route');
  }
  const end=q.points.at(-1);walk(g,end.x,end.z);
  interact(g,'到埠確認');
}
follow();
assert.equal(d().estuaryPilotBits,1);
assert.equal(d().tracking,'estuaryMarket','prior objective restored');
assert.ok(visible(authored().flags.reed).length>=4);
assert.equal(visible(authored().flags.bank).length,0);
g.document.getElementById('jobDialog').close();
walk(g,east.x,east.z);interact(g,'迎燈架');
g.choose('折返 · 土堤石徑');
assert.equal(g.getPilot().west,false);
follow();
assert.equal(d().estuaryPilotBits,3);
assert.ok(visible(authored().flags.bank).length>=4);
assert.equal(g.state.phase,initialPhase);assert.equal(g.state.xp,initialXP);assert.equal(g.townState.silver,initialSilver);
assert.equal(d().estuaryNetDone,initialNet);assert.deepEqual(d().estuaryNetCode,initialCode);
g.document.getElementById('jobDialog').close();
assert.equal(g.loadAdventure(),true);assert.equal(d().estuaryPilotBits,3);
moveTo(g,west);interact(g,'引燈棚');g.choose('行土堤石徑');assert.ok(g.getPilot());
interact(g,'引燈棚');g.choose('收起引燈');assert.equal(g.getPilot(),null);assert.equal(d().estuaryPilotBits,3);
assert.equal(g.restoreWorld({estuaryPilotBits:7}).estuaryPilotBits,0);
assert.equal(g.restoreWorld({}).estuaryPilotBits,0);
moveTo(g,g.safeSpawn(1,26));assert.equal(draws().length,0);
console.log('PASS 竹雨雙徑引燈: original approach and both real swept routes, shelter/posts, waiting guide with moving light, arrival/cancel/reverse and sustained visual flags, old net/story and save compatibility, local culling');
