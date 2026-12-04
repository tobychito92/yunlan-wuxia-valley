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
  capture({ plateauSketchX,plateauSketchZ,plateauSketchDesk,plateauSketchPath,plateauSketchTarget,plateauSketchAligned,plateauSketchAngle,plateauSketchPrompt,
    stepPlateauSketch,finishPlateauSketch,plateauSafeRoad,nearbyTrailLeads,journeyLocalTraces,camera,
    getSketch:()=>plateauSketchRun,getSketchArt:()=>plateauSketchMeshes,
    drawSketch:()=>{const original=draw,log=[];
      try{draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawPlateauSketch();}finally{draw=original;}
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








const g=boot(new Map(),true),d=()=>g.district(),desk=g.plateauSketchDesk,x=g.plateauSketchX,z=g.plateauSketchZ;
g.state.tutorial.step=5;
const main=(a,b)=>{
  const step=Math.sign(b-a);
  for(let u=a;(b-u)*step>=0;u+=step)walk(g,u,g.plateauSafeRoad(u));
};
moveTo(g,g.safeSpawn(-1246,g.plateauSafeRoad(-1246)));
main(-1247,-1269);main(-1268,-1257);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'redPlateau');
assert.ok(g.nearbyTrailLeads('redPlateau',d()).some(v=>v.key==='plateauSketch'));
d().tracking='plateauSketch';assert.ok(g.trackedObjective().plateauLeg);
function approach(){
  walk(g,x,g.plateauSafeRoad(x));
  for(const a of g.plateauSketchPath)walk(g,a.x,a.z);
  walk(g,desk.x,desk.z);
}
approach();
assert.equal(g.player.grounded,true);
assert.equal(g.trackedObjective().name,desk.name);
const colX=x-2.71,colZ=z+4.66;
assert.ok(g.blockedAt(colX,g.terrainHeight(colX,colZ),colZ,g.playerBody),'sandstone fins physically ground the vista');
g.drawSketch();const a=g.getSketchArt(),draws=()=>g.drawSketch(), visible=mesh=>draws().filter(v=>v.mesh===mesh);
assert.ok(visible(a.base).length&&visible(a.dressing).length);
assert.ok(visible(a.scroll.blank).length&&!visible(a.scroll.ridge).length&&!visible(a.scroll.basin).length);
console.log('Sketch vista authored triangles (terrace, outcrops and rack / planted grass and flag / two scrolls):',a.base.count/3,a.dressing.count/3,(a.scroll.ridge.count+a.scroll.basin.count)/3);
g.player.grounded=false;assert.equal(g.plateauSketchPrompt(),null);g.player.grounded=true;
const phase=g.state.phase,xp=g.state.xp,silver=g.townState.silver,leg=d().plateauLeg,path=d().plateauPath;
d().tracking='redPlateau';
const menu=()=>interact(g,'借景落筆');
const present=label=>g.document.getElementById('jobChoices').children.find(m=>m.textContent.includes(label));
const settle=(frames=16)=>{for(let i=0;i<frames;i++)g.stepPlateauSketch(.10);};
menu();assert.equal(g.document.getElementById('jobDialog')['data-kind'],'plateauSketch');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'借景');
g.choose('畫 · 赤脊雙痕');let q=g.getSketch();
assert.equal(q.stage,0);assert.equal(g.trackedObjective().name,'赭石近脊');
assert.equal(visible(a.sights.ridge).length,1);
const mark0=visible(a.sights.ridge)[0].matrix;
g.camera.yaw=g.plateauSketchAngle(q)+1;settle();assert.equal(q.hold,0);
interact(g,'按互動對準');assert.equal(g.plateauSketchAligned(q),true);
settle(8);assert.ok(q.hold>.7&&q.hold<1);
g.player.vx=1;settle(3);assert.equal(q.hold,0,'moving feet resets the sketch');
g.player.vx=0;settle();
assert.equal(q.stage,1);assert.equal(g.trackedObjective().name,'斜光遠坡');
assert.notDeepEqual(visible(a.sights.ridge)[0].matrix,mark0);
assert.equal(d().plateauSketchBits,0);
g.finishPlateauSketch(q);assert.equal(d().plateauSketchBits,0,'cannot award with insufficient gaze');
interact(g,'按互動對準');settle();
assert.equal(g.getSketch(),null);
assert.equal(d().plateauSketchBits,1);assert.equal(d().plateauSketchLast,'ridge');
assert.equal(d().tracking,'redPlateau');
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'plateauSketchRidge');
assert.equal(visible(a.scroll.ridge).length,1);
assert.match(g.journeyLocalTraces('redPlateau',d()).join(' '),/赤脊雙痕/);
g.choose('睇其他畫稿');g.choose('畫 · 草盆留白');q=g.getSketch();
interact(g,'按互動對準');settle();assert.equal(q.stage,1);
interact(g,'按互動對準');settle();assert.equal(d().plateauSketchBits,3);
assert.equal(d().plateauSketchLast,'basin');assert.equal(visible(a.scroll.basin).length,1);
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'plateauSketchBasin');
g.choose('睇其他畫稿');assert.ok(present('換掛 · 草盆留白').disabled);
g.choose('換掛 · 赤脊雙痕');assert.equal(d().plateauSketchLast,'ridge');
assert.equal(g.state.phase,phase);assert.equal(g.state.xp,xp);assert.equal(g.townState.silver,silver);
assert.equal(d().plateauLeg,leg);assert.equal(d().plateauPath,path);
assert.equal(g.loadAdventure(),true);assert.equal(d().plateauSketchBits,3);
assert.equal(d().plateauSketchLast,'ridge');moveTo(g,desk);menu();g.choose('畫 · 草盆留白');
moveTo(g,g.safeSpawn(-1220,g.plateauSafeRoad(-1220)));settle(1);assert.equal(g.getSketch(),null);assert.equal(d().plateauSketchBits,3);
assert.equal(g.restoreWorld({plateauSketchBits:1,plateauSketchLast:'basin'}).plateauSketchLast,'');
assert.equal(g.restoreWorld({plateauSketchBits:99,plateauSketchLast:'ridge'}).plateauSketchBits,0);
assert.equal(g.restoreWorld({}).plateauSketchBits,0);
moveTo(g,g.safeSpawn(1,26));assert.equal(draws().length,0);
console.log('PASS 赤雲聽風畫屏: safe walked approach and old road both ways; solid vista, aiming/steadiness and assisted focus, two-stage actual targets, two permanent painted scrolls, swapping, journal/save, unchanged economics/story and local culling');
