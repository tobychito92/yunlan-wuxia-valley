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
    earlyRoad,firstRoadNext,introStone,tutorialPrompt,startFirstInnWalk,updateLessonHud,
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







const g=boot(new Map(),true);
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

const dir=g.townState.silver, step=g.state.tutorial.step;
g.state.tutorial.step=0;moveTo(g,g.introStone,0,.62);g.updateLessonHud();
const routeButton=g.document.getElementById('introRoutes');
assert.equal(routeButton.hidden,false);
routeButton.click();
assert.equal(g.document.getElementById('jobChoices').children.length,4);
g.choose('留喺望川渡繼續練習');
assert.equal(g.state.tutorial.step,0);
assert.equal(g.district().firstRoadWalk,false);
assert.ok(Math.hypot(g.player.x-g.introStone.x,g.player.z-g.introStone.z)<1.0);
g.state.tutorial.step=5;moveTo(g,g.introStone,0,.62);
const before={x:g.player.x,y:g.player.y,z:g.player.z};
const prompt=g.tutorialPrompt();assert.ok(prompt?.[0].includes('揀第一站'));
prompt[1]();
const choices=g.document.getElementById('jobChoices').children;
assert.equal(choices.length,3);
assert.match(choices[0].textContent,/客棧接回龍橋/);
assert.match(choices[1].textContent,/先遊滄瀾/);
g.choose('沿官道步行');
assert.deepEqual(before,{x:g.player.x,y:g.player.y,z:g.player.z});
assert.equal(g.district().firstRoadWalk,true);
assert.equal(g.district().tracking,'main');
assert.equal(g.state.tutorial.step,5);
assert.equal(g.tutorialPrompt(),null);
assert.equal(g.townState.silver,dir);
let previous=0;
for(const p of g.earlyRoad){
 walk(p);
 const i=g.firstRoadNext(g.player.x,g.player.z);
 assert.ok(i>=previous);
 previous=i;
}
assert.match(g.visibleRouteObjective().task,/向何掌櫃打聽藥童/);
assert.ok(g.saveAdventure());
moveTo(g,g.introStone);assert.ok(g.loadAdventure());
assert.equal(g.district().firstRoadWalk,true);
assert.ok(Math.hypot(g.player.x-28.6,g.player.z-138)<1.0);
interact(g,'何掌櫃');
g.choose('接下委託');
assert.equal(g.state.phase,'bridge');
assert.equal(g.visibleRouteObjective()?.firstRoad,undefined);
console.log('PASS real optional walking route from tutorial stone, skip-compatible, no teleport, full road traversal, save and real first chapter');
