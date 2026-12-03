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
  setAttribute(key,value) { (this.attrs??={})[key]=value; }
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
    saltRoadAxis, saltRoadHalf, saltRoadBounds, inSaltRoad, saltRoadHeight, terrainHeight,
    saltMineMouth,saltFrontMouth,saltMineGuide,saltFrontGuide,saltNoticeSites,mineArrival,mineGateway,mineRoadZ,frontierArrival,frontierGateway,
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,
    canalGateway,canalArrival,canalDispatch,canalReceipt,canalSeals,jobStage,moveByRoute,district,
    grottoGateway,grottoArrival,grottoTablet,grottoMirrors,grottoBell,grottoBarrier,inGrottoLane,grottoChannel,
    inWetTrail,wetTrailAxis,wetTrailRegion,wetTrailHeight,visibleRouteObjective,waterLevel,setAtlasLayer,trailBoard,trailRainEntry,trailCanalEntry,rainArrival,rainGateway,canCrossWorld,outlandRegion,groundAt,canalFerryX,canalFerryZ, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
function moveTo(g, target, dx = 0, dz = 0) {
  const pos = dx || dz ? g.safeSpawn(target.x + dx, target.z + dz) : { x: target.x, y: target.y, z: target.z };
  Object.assign(g.player, pos, { grounded: true, vx: 0, vy: 0, vz: 0 });
}
function interact(g, label) {
  const prompt = g.questPrompt();
  assert.ok(prompt?.[0].includes(label), `Expected ${label}, got ${prompt?.[0]}`);
  prompt[1]();
}






const g=boot(),out=[];
for(const dir of [-1,1]){
 const z=dir<0?179:-279,end=dir<0?-279:179;
 const a={...g.safeSpawn(g.saltRoadAxis(z),z),grounded:true,vx:0,vy:0,vz:0},seen=new Set();
 const initial=[a.x,a.y,a.z];
 let maxStep=0,last=a.y;
 for(let step=0;step<5500;step++){
   const aim=g.saltRoadAxis(a.z+dir*1.1);
   a.vx=Math.max(-3,Math.min(3,(aim-a.x)*3.4));a.vz=4.65*dir;
   g.moveActor(a,.026,g.playerBody);
   seen.add(g.outlandRegion(a.x,a.z));
   maxStep=Math.max(maxStep,Math.abs(a.y-last));last=a.y;
   assert.ok(g.canCrossWorld(a.x,a.z)&&a.y>g.waterLevel+.16);
   if((a.z-end)*dir>0)break;
 }
 assert.ok((a.z-end)*dir>-.05,JSON.stringify({dir,a,end,initial,seen:[...seen]}));
 assert.ok(['mine','frontier','saltroad'].every(k=>seen.has(k)),JSON.stringify([...seen]));
 assert.ok(maxStep<.31,JSON.stringify({dir,maxStep}));
 out.push({dir,z:a.z,maxStep});
}
console.log('PASS physical salt road walks the actual mine and frontier seams both ways',JSON.stringify(out));

const nearTo=(pt)=>Math.hypot(g.player.x-pt.x,g.player.z-pt.z);
function direct(pt,max=480){
  let stale=0;
  for(let k=0;k<max&&nearTo(pt)>.42;k++){
    const d=nearTo(pt),oldX=g.player.x,oldZ=g.player.z;
    g.player.vx=(pt.x-oldX)*5.5/d;g.player.vz=(pt.z-oldZ)*5.5/d;
    g.moveActor(g.player,.029,g.playerBody);
    const moved=Math.hypot(g.player.x-oldX,g.player.z-oldZ);
    if(moved<.010){if(++stale>8)break;}else stale=0;
  }
  return nearTo(pt)<.50;
}
const walk=pt=>{
  if(direct(pt))return;
  const base={x:g.player.x,z:g.player.z},step=.95;
  const X=Math.ceil(Math.abs(base.x-pt.x)/step)+8,Z=Math.ceil(Math.abs(base.z-pt.z)/step)+8;
  const key=(i,j)=>i*2000+j;
  const to=(i,j)=>{
    const x=base.x+i*step,z=base.z+j*step,y=Math.max(g.walkY(x,z),g.groundAt(x,z,g.playerBody.radius));
    return {x,y,z};
  };
  const clear=p=>g.canCrossWorld(p.x,p.z)&&!g.blockedAt(p.x,p.y+.034,p.z,g.playerBody);
  const first={i:0,j:0,pre:null},q=[first],seen=new Set([0]);
  let end=null;
  for(let k=0;k<q.length&&k<3700;k++){
    const n=q[k],p=to(n.i,n.j);
    const d=Math.hypot(p.x-pt.x,p.z-pt.z);
    if(d<1.38&&clear({x:(p.x+pt.x)*.5,y:g.groundAt((p.x+pt.x)*.5,(p.z+pt.z)*.5,g.playerBody.radius),z:(p.z+pt.z)*.5})){end=n;break;}
    for(const [a,b]of [[1,0],[-1,0],[0,1],[0,-1]]){
      const i=n.i+a,j=n.j+b,t=key(i,j);
      if(Math.abs(i)>X||Math.abs(j)>Z||seen.has(t))continue;
      const v=to(i,j),w=to(n.i+a*.5,n.j+b*.5);
      if(Math.abs(v.y-p.y)>.44||!clear(v)||!clear(w))continue;
      seen.add(t);q.push({i,j,pre:n});
    }
  }
  assert.ok(end,JSON.stringify({pt,base,visited:seen.size}));
  const route=[];
  while(end.pre){route.push(to(end.i,end.j));end=end.pre;}
  for(const v of route.reverse())assert.ok(direct(v),JSON.stringify({v,pt,base}));
  assert.ok(direct(pt),JSON.stringify({pt,base,last:{x:g.player.x,z:g.player.z}}));
};

const direction=g.townState.silver;
moveTo(g,g.mineArrival);g.district().tracking='frontierTorch';
assert.equal(g.visibleRouteObjective().saltLeg,true);
assert.match(g.visibleRouteObjective().task,/古鹽路/);
for(const [x,z] of [[-945,280],[-965,277],[-988,273],[-1015,273],[-1038,267],[-1080,g.mineRoadZ(-1080)]]){
 walk(g.safeSpawn(x,z));
}
for(const p of g.saltMineGuide)walk(p);
assert.ok(g.outlandRegion(g.saltMineMouth.x,g.saltMineMouth.z)==='mine');
moveTo(g,g.frontierArrival);g.district().tracking='mineCart';
assert.equal(g.visibleRouteObjective().saltLeg,true);
for(const p of g.saltFrontGuide)walk(p);
assert.ok(g.outlandRegion(g.saltFrontMouth.x,g.saltFrontMouth.z)==='frontier');
moveTo(g,g.saltNoticeSites[1]);
assert.equal(g.outlandRegion(g.player.x,g.player.z),'saltroad');
interact(g,'看路牌');g.choose('去西南礦谷');
assert.match(g.visibleRouteObjective().task,/西南礦谷/);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/古鹽路兩頭/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/古鹽路/);
const snap=g.snapshot();assert.ok(Array.isArray(snap.saltPosition));
assert.deepEqual(snap.position.slice(0,2),[g.mineGateway.x,g.mineGateway.z]);
assert.ok(g.saveAdventure());
moveTo(g,g.mineArrival);assert.ok(g.loadAdventure());
assert.ok(Math.hypot(snap.saltPosition[0]-g.player.x,snap.saltPosition[1]-g.player.z)<.09);
interact(g,'看路牌');g.choose('去紅沙邊城');
assert.match(g.visibleRouteObjective().task,/紅沙邊城/);
assert.equal(g.townState.silver,direction);
console.log('PASS old district approaches physically walk to both mouths; route board, atlas, bookmark and no payout');

const box=g.saltRoadBounds,points=new Map(),ds=8;
for(let x=box.minX+4;x+4<=box.maxX;x+=ds)for(let z=box.minZ+4;z+4<=box.maxZ;z+=ds){
 if(![-3.998,3.998].every(a=>[-3.998,3.998].every(b=>g.outlandRegion(x+a,z+b)==='saltroad')))continue;
 const y=Math.max(g.walkY(x,z),g.groundAt(x,z,g.playerBody.radius));
 if(!g.blockedAt(x,y+.035,z,g.playerBody)&&y>g.waterLevel+.06)points.set(x+','+z,{x,y,z});
}
const pathEdge=(start,end)=>{
 const actor={...start,grounded:true,vx:0,vz:0,vy:0};
 for(let k=0;k<186;k++){
   const d=Math.hypot(end.x-actor.x,end.z-actor.z);
   if(d<.25)return true;
   actor.vx=(end.x-actor.x)*6.15/d;actor.vz=(end.z-actor.z)*6.15/d;
   g.moveActor(actor,.026,g.playerBody);
   if(actor.y<=g.waterLevel+.08)return false;
 }
 return false;
};
const entry=Array.from(points.entries()).sort(([,a],[,b])=>Math.hypot(a.x-g.saltRoadAxis(-55),a.z+55)-Math.hypot(b.x-g.saltRoadAxis(-55),b.z+55))[0];
assert.ok(entry);
const open=[entry[0]],seen=new Set(open);
for(let k=0;k<open.length;k++){
 const start=points.get(open[k]);
 for(const [a,b] of [[ds,0],[-ds,0],[0,ds],[0,-ds]]){
   const key=(start.x+a)+','+(start.z+b),end=points.get(key);
   if(!end||seen.has(key)||!pathEdge(start,end))continue;
   seen.add(key);open.push(key);
 }
}
// The coarse grid omits partial boundary cells; physically attach each mouth via the actual bend.
for(const [mouth,dir] of [[g.saltMineMouth,-1],[g.saltFrontMouth,1]]){
 const actor={...g.safeSpawn(mouth.x,mouth.z),grounded:true,vx:0,vz:0,vy:0};
 let found=false;
 for(let k=0;k<800&&!found;k++){
   const x=g.saltRoadAxis(actor.z+dir*.7);
   actor.vx=Math.max(-3,Math.min(3,(x-actor.x)*3.4));actor.vz=4.65*dir;
   g.moveActor(actor,.026,g.playerBody);
   if(k%20===0)found=open.some(key=>{const a=points.get(key);return Math.hypot(a.x-actor.x,a.z-actor.z)<10&&pathEdge(actor,a);});
 }
 assert.ok(found,JSON.stringify({mouth,actor,connected:open.length,eligible:points.size}));
}
for(const p of g.saltNoticeSites){
 assert.ok(open.some(key=>{const a=points.get(key);return Math.hypot(a.x-p.x,a.z-p.z)<26&&pathEdge(a,p);}),JSON.stringify({site:p.name,connected:open.length,eligible:points.size}));
}
const area=open.length*ds*ds;
assert.ok(area>=22000&&area<=34000,area);
console.log('PASS full independently sampled non-overlapping 8-unit terrain cells physically connect the salt route',JSON.stringify({
 count:open.length,unreachable:points.size-open.length,area,outdoorProxy:231808+area,before:684544
}));
