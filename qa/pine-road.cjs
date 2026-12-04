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
  setAttribute() {}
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
    chapterGuardsCleared, currentObjective, trackedObjective,updateHud,
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,
    groundAt,getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
    renderWorldGuide, getPine:()=>({west:pineWest,east:pineEast,board:pineBoard,south:pineSouth,north:pineNorth,approach:pineApproach,track:pineTrack,gate:teaGateway}),outlandRegion,canCrossWorld,visibleRouteObjective,setAtlasLayer,toggleMap, introTarget, introTargetFlex:()=>typeof introTargetFlex==="function"?introTargetFlex():0,introPostArt:()=>typeof introTargetPost==="object"?introTargetPost.count:0,
    canalGateway,canalArrival,canalDispatch,canalReceipt,canalSeals,jobStage,moveByRoute,district,
    cityNpcs,townAppearances,crowdMotion,portTradePose,canalChannel, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
      if (!elements.has(id)) elements.set(id, ['world', 'mapImage','mapPineImage'].includes(id) ? new Canvas() : new Element());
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
  return { ...context.probe, get state() { return context.probe.state; }, get enemies() { return context.probe.enemies; }, document, choose, store, advanceFrame, window };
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







const g=boot(new Map(),process.env.INTRO_TOUCH==='1'),r=g.getPine();
assert.equal(g.outlandRegion(r.west.x,r.west.z),'');assert.equal(g.outlandRegion(r.east.x,r.east.z),'tea');
assert.equal(g.outlandRegion(814,r.track(814)),'pineRoad');
const swept=(from,to,dir)=>{
  moveTo(g,from);const a=g.player;
  const regions=new Set([g.outlandRegion(a.x,a.z)]);
  let maxRise=0,n=0;
  while(dir*(to.x-a.x)>.17&&n++<970){
    const y=a.y;
    a.vx=dir*6.6;a.vz=Math.max(-2,Math.min(2,(r.track(a.x+dir)-a.z)*4));a.vy=0;
    g.moveActor(a,.028,g.playerBody);
    regions.add(g.outlandRegion(a.x,a.z));
    maxRise=Math.max(maxRise,Math.abs(a.y-y));
    assert.ok(a.grounded&&Number.isFinite(a.y)&&g.canCrossWorld(a.x,a.z),JSON.stringify({a,n}));
  }
  assert.ok(n<970,JSON.stringify({a,n,to}));
  assert.ok(maxRise<.16,maxRise);
  return [...regions];
};
assert.deepEqual(swept(r.west,r.east,1),['','pineRoad','tea']);
assert.deepEqual(swept(r.east,r.west,-1),['tea','pineRoad','']);
moveTo(g,r.board);
assert.ok(g.questPrompt()?.[0].includes('聽松亭'));
g.questPrompt()[1]();g.choose('向東');assert.equal(g.district().tracking,'pineWalk');
assert.equal(g.visibleRouteObjective().pineLeg,true);
g.renderWorldGuide();assert.equal(g.district().tracking,'pineWalk','opening the journal must not erase road tracking');
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/兩頭可步行/);
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/清風東棧/);
const node=id=>g.document.getElementById(id),atlasState=()=>[node('mapLocalLayer'),node('mapPineLayer'),node('mapOverviewLayer')].map(n=>n.hidden);
g.toggleMap();
assert.deepEqual(atlasState(),[true,false,true]);
assert.match(node('mapPineNote').textContent,/下一站：茶馬西口/);
assert.match(node('mapPineNote').textContent,/只作指引，不會傳送/);
const sameLocation=[g.player.x,g.player.z];
assert.equal(node('mapPineTab').hidden,false);
node('mapLocalTab').click();assert.deepEqual(atlasState(),[false,true,true]);
node('mapPineTab').click();assert.deepEqual(atlasState(),[true,false,true]);
node('mapOverviewTab').click();assert.deepEqual(atlasState(),[true,true,false]);
assert.deepEqual([g.player.x,g.player.z],sameLocation);
g.toggleMap();

const pt=[g.player.x,g.player.z],snap=g.snapshot();
assert.deepEqual(snap.pinePosition.slice(0,2),pt);
assert.deepEqual(snap.position.slice(0,2),[r.gate.x,r.gate.z]);
assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());assert.deepEqual([g.player.x,g.player.z],pt);
moveTo(g,r.gate);g.questPrompt()[1]();g.choose('沿清風東棧步行');
assert.ok(Math.hypot(g.player.x-r.gate.x,g.player.z-r.gate.z)<.1,'tracking must not teleport');
g.toggleMap();assert.deepEqual(atlasState(),[true,false,true]);
assert.match(node('mapPineNote').textContent,/下一站：東郊山路/);
g.toggleMap();
moveTo(g,{x:-28,z:36,y:g.terrainHeight(-28,36)});
g.toggleMap();assert.match(node('mapPineNote').textContent,/暫時喺圖外/);g.toggleMap();
g.district().tracking='off';g.toggleMap();
assert.equal(node('mapPineTab').hidden,true);assert.deepEqual(atlasState(),[false,true,true]);
g.toggleMap();moveTo(g,r.gate);
console.log('PASS full East Road atlas from old valley to tea, follows route, marks off-sheet, and preserves original two views');

g.questPrompt()[1]();g.choose('前往古道');assert.equal(g.outlandRegion(g.player.x,g.player.z),'tea','old portal remains useful');
console.log('PASS old valley and tea joined by a true bidirectional physical path, map, safe old/new save and portal');
moveTo(g,r.gate);
const actor=g.player;
for(const target of [...r.south,...r.north,...r.approach,r.west]){
  let count=0,air=0;
  while(Math.hypot(target.x-actor.x,target.z-actor.z)>.22&&count++<2200){
    const d=Math.hypot(target.x-actor.x,target.z-actor.z);
    actor.vx=6.9*(target.x-actor.x)/d;actor.vz=6.9*(target.z-actor.z)/d;
    g.moveActor(actor,.027,g.playerBody);
    if(!actor.grounded)air++;
  }
  assert.ok(count<2200,JSON.stringify({actor,target,air}));
  assert.ok(air<75,JSON.stringify({target,air}));
}
console.log('PASS guided road from former teleport entrance to the eastern edge, including walkable footbridge');
moveTo(g,r.gate);g.district().tracking='pineWalk';
let tick=0,hang=0,previous=null;
while(g.player.x<869&&tick++<7800){
  const step=g.visibleRouteObjective();assert.ok(step?.pineLeg);
  const dx=step.x-g.player.x,dz=step.z-g.player.z,d=Math.hypot(dx,dz);
  const b=[g.player.x,g.player.z];
  g.player.vx=6.9*dx/Math.max(.15,d);g.player.vz=6.9*dz/Math.max(.15,d);
  g.moveActor(g.player,.031,g.playerBody);
  const moved=Math.hypot(g.player.x-b[0],g.player.z-b[1]);hang=moved<.07?hang+1:0;
  assert.ok(hang<75,JSON.stringify({step,previous,player:g.player,tick}));
  previous=step.name;
}
assert.ok(tick<7800,JSON.stringify({previous,player:g.player,tick}));
console.log('PASS following the actual live compass from the existing town portal to Tea arrival',tick);
const cells=new Map(),key=(x,z)=>x+','+z, size=8;
for(let x=780+size/2;x+size/2<=866;x+=size)for(let z=-66+size/2;z+size/2<=-42;z+=size) {
  const offsets=[-3.999,3.999];
  if(!offsets.every(i=>offsets.every(j=>Math.hypot(x+i,z+j+7)>780&&g.outlandRegion(x+i,z+j)==='pineRoad')))continue;
  const good=[-3.85,0,3.85].every(i=>[-3.85,0,3.85].every(j=>g.terrainHeight(x+i,z+j)>g.waterLevel+.08));
  const y=g.walkY(x,z);
  if(good&&!g.blockedAt(x,y+.025,z,g.playerBody))cells.set(key(x,z),{x,z,y});
}
assert.ok(cells.size>20);
function edge(a,b) {
 const t={...a,vx:0,vz:0,vy:0,grounded:true};
 for(let i=0;i<135;i++){
   const x=b.x-t.x,z=b.z-t.z,d=Math.hypot(x,z);
   if(d<.23)return true;
   t.vx=6.5*x/d;t.vz=6.5*z/d;
   g.moveActor(t,.024,g.playerBody);
   if(!t.grounded||!g.canCrossWorld(t.x,t.z))return false;
 }
 return false;
}
const anchor=cells.get(key(784,-54));assert.ok(anchor);const seen=new Set([key(anchor.x,anchor.z)]),queue=[anchor];
while(queue.length){
 const a=queue.shift();
 for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]]) {
  const k=key(a.x+dx,a.z+dz),b=cells.get(k);
  if(b&&!seen.has(k)&&edge(a,b)&&edge(b,a)){seen.add(k);queue.push(b);}
 }
}
assert.ok(seen.size>20);
console.log('PASS new non-overlapping dry ground linked both ways',JSON.stringify({eligible:cells.size,connected:seen.size,area:seen.size*64}));
