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
    canalRegion,canalChannel,canalArrival,canalBridgeSouth,canalBridgeNorth,moveActor,groundAt,
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, frostRegion, frostArrival, terrainHeight, waterLevel, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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

const g=boot(new Map(),true),b=g.canalRegion,spacing=8;
const admissible=new Map(),seen=new Set(),boundsArea=(b.maxX-b.minX)*(b.maxZ-b.minZ);
const x0=b.minX+4,z0=b.minZ+4;
const width=(b.maxX-b.minX)/spacing,height=(b.maxZ-b.minZ)/spacing;
for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=x0+i*spacing,z=z0+j*spacing,y=g.terrainHeight(x,z);
  if(y>g.waterLevel+.06&&!g.blockedAt(x,y+.03,z,g.playerBody))admissible.set(i+','+j,y);
}
const footCells=(point)=>{
  const p=[Math.round((point.x-x0)/spacing),Math.round((point.z-z0)/spacing)];
  const candidates=[];const side=point.z>g.canalChannel(point.x);
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
    const i=p[0]+dx,j=p[1]+dz,x=x0+i*spacing,z=z0+j*spacing;
    const distance=Math.hypot(point.x-x,point.z-z);
    if(distance<=13&&admissible.has(i+','+j)&&(z>g.canalChannel(x))===side)candidates.push([distance,i,j,x,z]);
  }
  candidates.sort((a,b)=>a[0]-b[0]);
  const found=candidates.find(([d,i,j,x,z])=>{
    const actor={...point,vx:0,vy:0,vz:0,grounded:true};
    for(let k=0;k<90&&Math.hypot(actor.x-x,actor.z-z)>.45;k++){
      const l=Math.hypot(x-actor.x,z-actor.z)||1;
      actor.vx=(x-actor.x)/l*5;actor.vz=(z-actor.z)/l*5;
      g.moveActor(actor,.038,g.playerBody);
    }
    return Math.hypot(actor.x-x,actor.z-z)<=.52&&actor.y>g.waterLevel+.06;
  });
  assert.ok(found,'nearby connected dry sample for '+point.name+': '+JSON.stringify(candidates));
  return found.slice(1,3);
};
const countFrom=origin=>{
  const q=[origin],key=origin.join(',');
  assert.ok(admissible.has(key),'origin on dry ground '+key);
  if(seen.has(key))return 0;
  seen.add(key);
  for(let k=0;k<q.length;k++){
    const [i,j]=q[k],y=admissible.get(i+','+j);
    for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]){
      const ni=i+a,nj=j+b,key=ni+','+nj,t=admissible.get(key);
      if(t===undefined||Math.abs(t-y)>spacing*.60||seen.has(key))continue;
      seen.add(key);q.push([ni,nj]);
    }
  }
  return q.length*spacing**2;
};
const drySouth=countFrom(footCells(g.canalArrival));
assert.ok(drySouth>=12000);
assert.ok(seen.has(footCells(g.canalBridgeSouth).join(',')),'approach must be part of start-side sampled land');
const south=g.canalBridgeSouth,north=g.canalBridgeNorth;
const actor={...south,vx:0,vy:0,vz:0,grounded:true};
for(let i=0;i<750&&actor.z>north.z;i++){
  actor.vz=-5.4;
  g.moveActor(actor,.022,g.playerBody);
  assert.ok(actor.y>2.65,'bridge physical traversal should not dip in water');
}
assert.ok(actor.z<=north.z+.06,JSON.stringify(actor));
const dryNorth=countFrom(footCells(north));
const connectedDryArea=drySouth+dryNorth;
assert.ok(dryNorth>14500&&connectedDryArea>29000,JSON.stringify({dryNorth,connectedDryArea}));
console.log(JSON.stringify({boundsArea,drySouth,dryNorth,connectedDryArea,sampleStep:8,bridgeVerifiedUnderPhysics:true,bridgeAreaCounted:false,baselineConnectedDry:684544},null,2));
