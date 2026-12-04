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
  capture({ cloudWatermillX,cloudWatermillZ,cloudWatermillArt,cloudWatermillDesk,cloudWatermillPrompt,readCloudMill,activeCloudMillDraft,cloudfallTrack,cloudfallWet,
    weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
    watermillDrawCalls:()=>{ const original=draw, log=[];
      try { draw=(mesh,mode,matrix)=>log.push({mesh,mode,matrix});drawCloudWatermill(); }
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
const desk=g.cloudWatermillDesk,d=()=>g.district();
const startz=539,startx=g.cloudfallTrack(startz)+12.8;
moveTo(g,g.safeSpawn(startx,startz));
assert.equal(g.outlandRegion(g.player.x,g.player.z),'cloudfall');
for(let z=538;z>=532;z--)walk(g,g.cloudfallTrack(z)+12.9,z);
walk(g,desk.x,532);
walk(g,desk.x,desk.z);
assert.ok(g.player.grounded);
assert.equal(g.cloudfallWet(g.player.x,g.player.z),false);
assert.equal(g.nearbyTrailLeads('cloudfall',d())[0].key,'cloudWatermill');
d().tracking='cloudWatermill';
assert.equal(g.trackedObjective().name,desk.name);
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,desk.x,desk.y,desk.z),desk.x,desk.y,desk.z);
assert.ok(cover>.99);
const shaftx=g.cloudWatermillX+g.cloudWatermillArt.wx,shaftz=g.cloudWatermillZ+g.cloudWatermillArt.wz;
assert.ok(g.blockedAt(shaftx,g.terrainHeight(shaftx,shaftz),shaftz,g.playerBody),'solid rotating axle area');
g.player.grounded=false;
assert.equal(g.cloudWatermillPrompt(),null);
g.player.grounded=true;
const art=g.cloudWatermillArt;
assert.ok(art.base.count>1000&&art.wheel.count>1000&&art.mill.count>0&&art.intake.count>0&&art.spill.count>0);
const seen=mesh=>g.watermillDrawCalls().some(q=>q.mesh===mesh);
assert.ok(seen(art.wheel)&&!seen(art.intake)&&!seen(art.spill));
const menu=()=>interact(g,'試輪板');
const copy=()=>g.document.getElementById('jobCopy').textContent;
const present=label=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes(label));
const read=()=>g.readCloudMill(g.activeCloudMillDraft());
const controls=[1,2,3].flatMap(gate=>[true,false].flatMap(fast=>[true,false].map(spill=>({gate,fast,spill}))));
const solve=(force,speed)=>controls.filter(c=>{const r=g.readCloudMill(c);return r.force===force&&r.speed===speed;});
assert.deepEqual(solve(4,3),[{gate:3,fast:false,spill:true}]);
assert.deepEqual(solve(1,4),[{gate:2,fast:true,spill:false}]);
const initialPhase=g.state.phase, initialXP=g.state.xp, initialSilver=g.townState.silver;
menu();
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'cloudWatermill');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'分流');
g.choose('試抽水');
g.choose('試輪接上傳動');assert.match(copy(),/未合格/);assert.equal(d().cloudMillMode,'');
g.choose('水閘');g.choose('水閘');
assert.deepEqual(read(),{force:5,speed:3});
g.choose('試輪接上傳動');assert.match(copy(),/水勁太高/);
g.choose('開閘');assert.deepEqual(read(),{force:4,speed:3});
g.choose('試輪接上傳動');assert.match(copy(),/青旗升起/);
assert.equal(d().cloudMillMode,'pump');assert.equal(d().cloudMillBits,1);
assert.ok(seen(art.flags.pump)&&seen(art.intake)&&seen(art.spill)&&!seen(art.flags.grind));
g.choose('睇返試輪板');assert.equal(present('試抽水').disabled,true);
g.choose('試磨盤');g.choose('水閘');g.choose('換快齒');g.choose('開閘');
assert.deepEqual(read(),{force:0,speed:4});
g.choose('試輪接上傳動');assert.match(copy(),/水勁未夠/);assert.equal(d().cloudMillMode,'pump');
g.choose('收起試輪板');assert.equal(d().cloudMillMode,'pump');
g.choose('試磨盤');g.choose('水閘');g.choose('換快齒');
assert.deepEqual(read(),{force:1,speed:4});
g.choose('試輪接上傳動');assert.match(copy(),/磨石開始轉動/);
assert.equal(d().cloudMillMode,'grind');assert.equal(d().cloudMillBits,3);
assert.ok(seen(art.flags.grind)&&seen(art.intake)&&!seen(art.spill)&&!seen(art.flags.pump));
g.document.getElementById('jobDialog').close();
const wheelPose=()=>g.watermillDrawCalls().find(entry=>entry.mesh===art.wheel).matrix;
const before=wheelPose();
g.advanceFrame(50);g.advanceFrame(40);
assert.notDeepEqual(wheelPose(),before,'wooden wheel should visibly rotate after successful engagement');
assert.equal(g.state.phase,initialPhase);
assert.equal(g.state.xp,initialXP);
assert.equal(g.townState.silver,initialSilver);
assert.equal(g.loadAdventure(),true);
assert.equal(d().cloudMillBits,3);assert.equal(d().cloudMillMode,'grind');
assert.equal(g.restoreWorld({}).cloudMillMode,'');
assert.equal(g.restoreWorld({cloudMillBits:1,cloudMillMode:'grind'}).cloudMillMode,'');
assert.equal(g.restoreWorld({cloudMillBits:2,cloudMillMode:'grind'}).cloudMillMode,'grind');
console.log('PASS 飛瀑水輪坊: dry-bank swept approach, solid and weather-shielding art, unique power puzzles, reversible safe switching, output-specific water/stone motion and flags, unmodified quest progress, sane save persistence');
