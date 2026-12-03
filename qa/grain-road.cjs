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
    visibleRouteObjective,setAtlasLayer, introTarget, introTargetFlex:()=>typeof introTargetFlex==="function"?introTargetFlex():0,introPostArt:()=>typeof introTargetPost==="object"?introTargetPost.count:0,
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






const g=boot(new Map(),process.env.INTRO_TOUCH==='1'),r=g.getGrain();
assert.ok(r,'new third overland inter-district route exists');
assert.equal(g.outlandRegion(r.tea.x,r.tea.z),'tea');assert.equal(g.outlandRegion(r.rice.x,r.rice.z),'rice');
const run=direction=>{
  const start=direction===1?r.tea:r.rice,goal=direction===1?r.rice:r.tea;
  g.district().tracking=direction===1?'riceCanal':'teaRoad';
  moveTo(g,start);
  assert.ok(g.visibleRouteObjective()?.grainLeg);
  const a=g.player, seen=new Set([g.outlandRegion(a.x,a.z)]);
  let count=0,rise=0;
  for(let i=0;i<1800;i++){
    const x=r.axis(a.z+direction),z=a.z,w=a.y;
    a.vx=Math.max(-4,Math.min(4,(x-a.x)*3));
    a.vz=direction*4.9;a.vy=0;
    g.moveActor(a,.035,g.playerBody);
    const region=g.outlandRegion(a.x,a.z);seen.add(region);
    assert.ok(region&&g.canCrossWorld(a.x,a.z));assert.ok(a.grounded);
    assert.ok(direction*(a.z-z)>-.01);
    rise=Math.max(rise,Math.abs(a.y-w));count++;
    if(direction*(a.z-goal.z)>=0)break;
  }
  assert.ok(direction*(a.z-goal.z)>=0,JSON.stringify({a,goal,count}));
  assert.deepEqual([...seen],direction===1?['tea','grainroad','rice']:['rice','grainroad','tea']);
  assert.ok(rise<.16,rise);
  return count;
};
const out=run(1),back=run(-1);
moveTo(g,r.board);
assert.match(g.questPrompt()?.[0]??'',/查看路牌/);
g.questPrompt()[1]();g.choose('去梯田');assert.equal(g.district().tracking,'riceCanal');
g.setAtlasLayer(true);assert.match(g.document.getElementById('mapOverviewHere').textContent,/穗茶驛道/);
g.setAtlasLayer(false);assert.match(g.document.getElementById('mapNote').textContent,/步行/);
const coord=[g.player.x,g.player.z];
assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());assert.deepEqual([g.player.x,g.player.z],coord);
const old=g.snapshot().position;
assert.equal(g.outlandRegion(old[0],old[1]),'');assert.ok(Math.hypot(old[0],old[1])<780);
console.log('PASS actual runtime north/south open connector, route directions, atlas, and safe bookmarks',out,back);

const ds=8, points=new Map(), b=r.bounds;
for(let x=b.minX+4;x+4<=b.maxX;x+=ds)for(let z=b.minZ+4;z+4<=b.maxZ;z+=ds){
  if(![-3.998,3.998].every(i=>[-3.998,3.998].every(j=>g.outlandRegion(x+i,z+j)==='grainroad')))continue;
  if(![-3.8,0,3.8].every(i=>[-3.8,0,3.8].every(j=>g.terrainHeight(x+i,z+j)>g.waterLevel+.08)))continue;
  const y=Math.max(g.walkY(x,z),g.groundAt(x,z,g.playerBody.radius));
  if(!g.blockedAt(x,y+.025,z,g.playerBody)&&y>g.waterLevel+.06)points.set(x+','+z,{x,y,z});
}
const connected=(a,b)=>{
  const walker={...a,grounded:true,vx:0,vz:0,vy:0};
  for(let i=0;i<100;i++){
    const dx=b.x-walker.x,dz=b.z-walker.z,n=Math.hypot(dx,dz);
    if(n<.25)return true;
    walker.vx=6.15*dx/n;walker.vz=6.15*dz/n;
    g.moveActor(walker,.026,g.playerBody);
    if(walker.y<=g.waterLevel+.06)return false;
  } return false;
};
const match=[...points].filter(([,a])=>Math.hypot(a.x-r.tea.x,a.z-r.tea.z)<10).find(([,a])=>connected(r.tea,a));
assert.ok(match);
const q=[match[0]],visited=new Set(q);
for(let i=0;i<q.length;i++){
  const a=points.get(q[i]);
  for(const [dx,dz] of [[0,ds],[0,-ds],[ds,0],[-ds,0]]){
    const key=(a.x+dx)+','+(a.z+dz),b=points.get(key);
    if(b&&!visited.has(key)&&connected(a,b)){visited.add(key);q.push(key);}
  }
}
assert.ok(q.some(k=>{const a=points.get(k);return Math.hypot(a.x-r.rice.x,a.z-r.rice.z)<12&&connected(a,r.rice);}));
assert.ok(q.some(k=>{const a=points.get(k);return Math.hypot(a.x-r.board.x,a.z-r.board.z)<15&&connected(a,r.board);}));
assert.ok(q.length>=65&&q.length<=120);
console.log('PASS connected dry surface area, same 8-unit cell method',JSON.stringify({connected:q.length,eligible:points.size,area:q.length*64,total:254336+q.length*64,before:684544}));
