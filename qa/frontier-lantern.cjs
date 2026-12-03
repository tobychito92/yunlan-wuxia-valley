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
    frontierRegion,frontierTrail,frontierHeight,frontierGateway,frontierArrival,frontierPosts,frontierRoofSizes,frontierShelterIndex,stepFrontierTorch,setClock: t=>{worldTime=t},mineSiteData,inMineRegion,mineArt,mineRoadZ,mineLandHeight,mineRegion,mineGateway,mineArrival,mineForeman,mineSwitch,mineKiln,mineRailAt,mineCartState,stepMineCart,dispatchMineCart,waterLevel,inWetTrail,wetTrailAxis,wetTrailRegion,wetTrailHeight,visibleRouteObjective,waterLevel,setAtlasLayer,trailBoard,trailRainEntry,trailCanalEntry,rainArrival,rainGateway,canCrossWorld,outlandRegion,groundAt,canalFerryX,canalFerryZ, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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





const g=boot(new Map(),true),old=g.safeSpawn(17,-42);
const last=g.townState.silver;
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
const trailhead=g.spots.find(p=>p.name.includes('棲霞閣'));
assert.ok(trailhead);moveTo(g,g.safeSpawn(trailhead.x,trailhead.z));
walk(g.safeSpawn(17,-15.0));walk(g.safeSpawn(25.7,-16.6));walk(g.safeSpawn(26.2,-35.4));walk(old);walk(g.frontierGateway);
interact(g,'入逆風驛');g.choose('沿紅砂入驛');
assert.equal(g.outlandRegion(g.player.x,g.player.z),'frontier');
walk(g.frontierPosts[0]);interact(g,'借風燈');g.choose('帶燈上路');
assert.equal(g.jobStage('frontierTorch'),'lamp');assert.equal(g.district().tracking,'frontierTorch');
g.setAtlasLayer(false);
assert.match(g.document.getElementById('mapNote').textContent,/石龕/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/紅沙邊城/);
const d=g.district();
moveTo(g,g.frontierPosts[0],0,5.2);
g.setClock(9.2);
d.frontierFuel=.07;
g.stepFrontierTorch(1.3);
assert.equal(d.frontierFuel,0);
assert.match(g.visibleRouteObjective().task,/遮風處/);
assert.equal(g.townState.silver,last);
walk(g.frontierPosts[0]);
assert.equal(g.frontierShelterIndex(g.player.x,g.player.z),0);
g.stepFrontierTorch(2.0);assert.ok(d.frontierFuel>.55);
interact(g,'添火');assert.equal(d.frontierFuel,1);
function through(target){
  const portal=i=>{
    const q=g.frontierPosts[i],mul=i===2?-1:1;
    return g.safeSpawn(q.x,q.z+mul*(g.frontierRoofSizes[i][1]+.85));
  };
  const from=g.frontierShelterIndex(g.player.x,g.player.z);
  if(from>=0)walk(portal(from));
  let x=g.player.x;
  while(x>target.x+6){
    x-=6;walk(g.safeSpawn(x,g.frontierTrail(x)));
  }
  const final=g.frontierPosts.indexOf(target);
  if(final>=0)walk(portal(final));
  walk(target);
}
through(g.frontierPosts[1]);interact(g,'接火');assert.equal(g.jobStage('frontierTorch'),'alcove');
through(g.frontierPosts[2]);interact(g,'接火');assert.equal(g.jobStage('frontierTorch'),'wall');
g.district().frontierFuel=.49;
const snap=g.snapshot();
assert.deepEqual(snap.position.slice(0,2),[g.frontierGateway.x,g.frontierGateway.z]);
assert.ok(Array.isArray(snap.frontierPosition));assert.ok(g.saveAdventure());
moveTo(g,g.frontierArrival);assert.ok(g.loadAdventure());
assert.equal(g.district().frontierFuel,.49);
assert.ok(Math.hypot(g.player.x-snap.frontierPosition[0],g.player.z-snap.frontierPosition[1])<.11);
through(g.frontierPosts[3]);interact(g,'點亮烽燈');g.choose('點烽燈');
assert.equal(g.jobStage('frontierTorch'),'done');assert.equal(g.townState.silver,last+38);
assert.ok(!g.questPrompt());
moveTo(g,g.frontierArrival);interact(g,'返回棲霞北麓');
assert.equal(g.outlandRegion(g.player.x,g.player.z),'');
console.log('PASS physical pass entrance and lantern route, gust extinguish/shelter recovery, no loss or softlock, save/old fallback, real next targets and one payout');
const box=g.frontierRegion,spacing=8,points=new Map();
for(let x=box.minX+4;x<box.maxX;x+=spacing)for(let z=box.minZ+4;z<box.maxZ;z+=spacing){
  if(x+4>box.maxX||z+4>box.maxZ)continue;
  if(![-3.999,3.999].every(a=>[-3.999,3.999].every(c=>g.outlandRegion(x+a,z+c)==='frontier')))continue;
  const y=Math.max(g.walkY(x,z),g.groundAt(x,z,g.playerBody.radius));
  if(g.frontierHeight(x,z)>.30&&!g.blockedAt(x,y+.029,z,g.playerBody))points.set(x+','+z,{x,y,z});
}
const check=(p,q)=>{
  const a={...p,vx:0,vy:0,vz:0,grounded:true};
  for(let k=0;k<110;k++){
    const d=Math.hypot(q.x-a.x,q.z-a.z);
    if(d<.28)return true;
    a.vx=(q.x-a.x)*6.3/d;a.vz=(q.z-a.z)*6.3/d;
    g.moveActor(a,.026,g.playerBody);
    if(g.outlandRegion(a.x,a.z)!=='frontier'||a.y<=.30)return false;
  }
  return false;
};
const entry=[-1232,-360],nodes=[entry],seen=new Set([entry.join(',')]);
assert.ok(points.has(entry.join(','))&&check(g.frontierArrival,points.get(entry.join(','))));
for(let i=0;i<nodes.length;i++){
  const [u,v]=nodes[i],base=points.get(u+','+v);
  for(const [a,b] of [[8,0],[-8,0],[0,8],[0,-8]]){
    const x=u+a,z=v+b,key=x+','+z,p=points.get(key);
    if(!p||seen.has(key)||!check(base,p))continue;
    seen.add(key);nodes.push([x,z]);
  }
}
for(const p of [g.frontierArrival,...g.frontierPosts]){
  assert.ok(nodes.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<13&&check(p,points.get(x+','+z))),p.name);
}
const area=nodes.length*spacing**2;
assert.ok(area>=50000&&area<=73500,area);
console.log('PASS frontier area actual physics-per-edge, complete bounds, main route lands in the same network',JSON.stringify({cells:nodes.length,disconnected:points.size-nodes.length,area,newOutdoorProxy:168128+area,baseline:684544}));
