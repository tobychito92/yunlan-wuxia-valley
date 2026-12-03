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
    mineSiteData,inMineRegion,mineArt,mineRoadZ,mineLandHeight,mineRegion,mineGateway,mineArrival,mineForeman,mineSwitch,mineKiln,mineRailAt,mineCartState,stepMineCart,dispatchMineCart,waterLevel,inWetTrail,wetTrailAxis,wetTrailRegion,wetTrailHeight,visibleRouteObjective,waterLevel,setAtlasLayer,trailBoard,trailRainEntry,trailCanalEntry,rainArrival,rainGateway,canCrossWorld,outlandRegion,groundAt,canalFerryX,canalFerryZ, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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





const h=boot(new Map(),true);
const el=id=>h.document.getElementById(id);
const sp=h.spots.find(p=>p.name==='劍塚遺址');
moveTo(h,h.safeSpawn(sp.x,sp.z+2));
function traverse(p){
  for(let k=0;k<1000;k++){
    const d=Math.hypot(h.player.x-p.x,h.player.z-p.z);
    if(d<.39)break;
    h.player.vx=(p.x-h.player.x)/d*6.1;h.player.vz=(p.z-h.player.z)/d*6.1;
    h.moveActor(h.player,.027,h.playerBody);
  }
  assert.ok(Math.hypot(h.player.x-p.x,h.player.z-p.z)<.45,JSON.stringify({target:p,x:h.player.x,z:h.player.z}));
}
traverse(h.mineGateway);
interact(h,'入西南礦谷');h.choose('沿山路入青砂寨');
assert.equal(h.outlandRegion(h.player.x,h.player.z),'mine');
traverse(h.mineForeman);
interact(h,'問青旗礦車');h.choose('接手礦車');
assert.equal(h.jobStage('mineCart'),'track');
assert.equal(h.district().tracking,'mineCart');
assert.match(h.visibleRouteObjective().task,/扳桿/);
h.setAtlasLayer(false);assert.match(el('mapNote').textContent,/扳桿/);
h.setAtlasLayer(true);assert.match(el('mapOverviewHere').textContent,/西南礦谷/);
for(let x=-977;x>=-1028;x-=6){traverse(h.safeSpawn(x,h.mineRoadZ(x)));}
traverse(h.mineSwitch);
const last=h.townState.silver;
interact(h,'操作掰道扳桿');h.choose('送往白旗線');
assert.equal(h.dispatchMineCart('kiln'),false,'cannot reroute a moving cart');
h.stepMineCart(4.0);
assert.ok(h.mineCartState().p>.37&&h.mineCartState().p<.65);
assert.equal(h.mineCartState().route,'heap');
h.stepMineCart(12.1);
assert.equal(h.mineCartState().p,0);assert.equal(h.jobStage('mineCart'),'track');
assert.equal(h.townState.silver,last);
interact(h,'操作掰道扳桿');h.choose('送往青旗線');
h.stepMineCart(7.9);
assert.equal(h.mineCartState().p,1);assert.equal(h.jobStage('mineCart'),'unload');
const saved=h.snapshot();
assert.ok(saved.minePosition);assert.deepEqual(saved.position.slice(0,2),[h.mineGateway.x,h.mineGateway.z]);
assert.ok(h.saveAdventure());moveTo(h,h.mineArrival);assert.ok(h.loadAdventure());
assert.ok(Math.hypot(h.player.x-saved.minePosition[0],h.player.z-saved.minePosition[1])<.1);
assert.equal(h.jobStage('mineCart'),'unload');assert.equal(h.mineCartState().p,1);
for(let k=3;k<=20;k++){const q=h.mineRailAt(k/20,'kiln');traverse(h.safeSpawn(q.x,q.z));}
traverse(h.mineKiln);
interact(h,'交收青砂');h.choose('交收礦單');
assert.equal(h.jobStage('mineCart'),'done');assert.equal(h.townState.silver,last+34);
assert.equal(h.dispatchMineCart('kiln'),false);
assert.equal(h.mineCartState().p,1);
moveTo(h,h.mineArrival);interact(h,'返回劍塚南坡');
assert.equal(h.outlandRegion(h.player.x,h.player.z),'');
console.log('PASS native mining physical entry, cart wrong branch+recovery, right dispatch, path to real unloading, one payout, safe old/new resume, atlas, reciprocal exit');

const b=h.mineRegion,points=new Map(),spacing=8;
for(let x=b.minX+4;x<b.maxX;x+=spacing)for(let z=b.minZ+4;z<b.maxZ;z+=spacing){
  if(![-3.999,3.999].every(a=>[-3.999,3.999].every(c=>h.inMineRegion(x+a,z+c))))continue;
  const y=h.groundAt(x,z,h.playerBody.radius);
  if(h.mineLandHeight(x,z)>h.waterLevel+.06&&y>h.waterLevel+.06&&!h.blockedAt(x,y+.02,z,h.playerBody))points.set(x+','+z,{x,y,z});
}
const reach=(from,to)=>{
  const a={...from,vx:0,vy:0,vz:0,grounded:true};
  for(let t=0;t<112;t++){
    const d=Math.hypot(a.x-to.x,a.z-to.z);
    if(d<.23)return true;
    a.vx=(to.x-a.x)/d*6.6;a.vz=(to.z-a.z)/d*6.6;
    h.moveActor(a,.023,h.playerBody);
    if(a.y<=h.waterLevel+.06||h.outlandRegion(a.x,a.z)!=='mine')return false;
  }
  return false;
};
const origin=[-932,278],tracked=new Set([origin.join(',')]),nodes=[origin];
assert.ok(points.has(origin.join(','))&&reach(h.mineArrival,points.get(origin.join(','))));
for(let i=0;i<nodes.length;i++){
  const [x,z]=nodes[i],start=points.get(x+','+z);
  for(const [dx,dz] of [[-8,0],[8,0],[0,-8],[0,8]]){
    const tx=x+dx,tz=z+dz,k=tx+','+tz,end=points.get(k);
    if(!end||tracked.has(k)||!reach(start,end))continue;
    tracked.add(k);nodes.push([tx,tz]);
  }
}
for(const place of [h.mineArrival,h.mineForeman,h.mineSwitch,h.mineKiln]){
  assert.ok(nodes.some(([x,z])=>Math.hypot(x-place.x,z-place.z)<12&&reach(place,points.get(x+','+z))),place.name);
}
const proxy=nodes.length*spacing**2;
assert.ok(proxy>42000&&proxy<56000,proxy);
console.log('PASS mine dry area signed to actual route connectivity',JSON.stringify({connectedDryArea:proxy,gridSpacing:spacing,bootRimHeight:true,connectedCells:nodes.length,unreachable:points.size-nodes.length,newOutdoorProxy:118464+proxy,original:684544}));
