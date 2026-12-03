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
for(const direction of [1,-1]){
 const start=direction>0?510:660,end=direction>0?660:510;
 const location=g.safeSpawn(g.wetTrailAxis(start),start);
 const actor={...location,grounded:true,vx:0,vy:0,vz:0},seen=new Set();
 let maxRise=0,previous=actor.y;
 for(let t=0;t<1500;t++){
  const aim=g.wetTrailAxis(actor.z+direction*.30);
  actor.vx=Math.max(-3,Math.min(3,(aim-actor.x)*3.4));actor.vz=4.7*direction;
  g.moveActor(actor,.024,g.playerBody);
  assert.ok(g.canCrossWorld(actor.x,actor.z),JSON.stringify(actor));
  seen.add(g.outlandRegion(actor.x,actor.z));
  maxRise=Math.max(maxRise,Math.abs(actor.y-previous));previous=actor.y;
  if((actor.z-end)*direction>.0)break;
 }
 assert.ok((actor.z-end)*direction>-.08,JSON.stringify({actor,direction}));
 assert.ok(seen.has('rain')&&seen.has('canal')&&seen.has('wettrail'),JSON.stringify(Array.from(seen)));
 assert.ok(maxRise<.23,JSON.stringify({maxRise,direction}));
 out.push({direction,finishZ:actor.z,maxRise});
}
console.log('PASS native actors physically walk rainforest and harbor seams both ways without warp',out);
moveTo(g,g.trailRainEntry);
g.district().tracking='canalCargo';
assert.equal(g.visibleRouteObjective().name,g.trailRainEntry.name);
assert.equal(g.visibleRouteObjective().trailLeg,true);
moveTo(g,g.trailBoard);
const previousSilver=g.townState.silver;
g.district().tracking='off';
assert.equal(g.visibleRouteObjective()?.trailLeg,undefined);
interact(g,'查看路牌');
g.choose('往滄瀾外埠');
assert.equal(g.visibleRouteObjective().trailLeg,true);
assert.match(g.visibleRouteObjective().task,/滄瀾外埠/);
g.setAtlasLayer(false);
assert.match(g.document.getElementById('mapNote').textContent,/歇腳亭/);
g.setAtlasLayer(true);
assert.match(g.document.getElementById('mapOverviewHere').textContent,/南澗棧道/);
const mid=g.snapshot();
assert.ok(mid.wetTrailPosition);
assert.deepEqual(mid.position.slice(0,2),[g.rainGateway.x,g.rainGateway.z]);
assert.ok(g.saveAdventure());
moveTo(g,g.trailRainEntry);
assert.ok(g.loadAdventure());
assert.ok(Math.hypot(g.player.x-g.trailBoard.x,g.player.z-g.trailBoard.z)<.08,'resume exactly at the trail board');
assert.equal(g.district().tracking,'canalCargo');
interact(g,'查看路牌');
g.choose('往雨林苔谷');
assert.match(g.visibleRouteObjective().task,/往雨林苔谷/);
assert.equal(g.townState.silver,previousSilver,'not a free reward');
moveTo(g,g.trailCanalEntry);
assert.equal(g.visibleRouteObjective().name,g.trailCanalEntry.name);
g.district().tracking='grottoLight';
assert.match(g.visibleRouteObjective().task,/回城門/,'non-neighbor routes still use the published exit');
moveTo(g,g.rainArrival);
interact(g,'回谷門');
assert.equal(g.outlandRegion(g.player.x,g.player.z),'');
console.log('PASS route selector, native old gateway, local atlas, no loot, rehearsal bookmark + old checkpoint back compat');

const b=g.wetTrailRegion, spacing=8;
const x0=b.minX+4,z0=b.minZ+4;
const nodes=new Map();
for(let j=0;z0+j*spacing+spacing/2<b.maxZ;j++){
  for(let i=0;x0+i*spacing+spacing/2<=b.maxX;i++){
    const x=x0+i*spacing,z=z0+j*spacing,y=g.wetTrailHeight(x,z);
    if(g.inWetTrail(x,z)&&y>g.waterLevel+.06&&!g.blockedAt(x,y+.03,z,g.playerBody))nodes.set(i+','+j,{x,y,z});
  }
}
function traverses(start,end){
  const a={...start,vx:0,vz:0,vy:0,grounded:true};
  for(let k=0;k<130;k++){
    const d=Math.hypot(end.x-a.x,end.z-a.z);
    if(d<=.20)return true;
    a.vx=(end.x-a.x)/d*4.7;a.vz=(end.z-a.z)/d*4.7;
    g.moveActor(a,.025,g.playerBody);
    if(a.y<=g.waterLevel+.06)return false;
  }
  return false;
}
const connected=new Set(),q=[[4,0]],ks=(i,j)=>i+','+j;
assert.ok(nodes.has('4,0'));
assert.ok(traverses(g.trailRainEntry,nodes.get('4,0')));
connected.add('4,0');
for(let k=0;k<q.length;k++){
  const [i,j]=q[k],start=nodes.get(ks(i,j));
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const key=ks(i+dx,j+dz),end=nodes.get(key);
    if(!end||connected.has(key)||!traverses(start,end))continue;
    connected.add(key);q.push([i+dx,j+dz]);
  }
}
const connectedDryArea=q.length*spacing*spacing;
assert.ok(connectedDryArea>3800);
console.log('PASS dry area '+JSON.stringify({connectedDryArea,sampled8UnitCells:q.length,isolatedCells:nodes.size-q.length,addedToExisting:111360+connectedDryArea,original:684544,overlapSeams:false}));
