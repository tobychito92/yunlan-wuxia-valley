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
  capture({ wangMarketGeometry,wangMarketBoard,wangMarketDesk,wangMarketToday,wangMarketQuote,wangMarketRemaining,wangMarketPublicStock,wangMarketPrompt,buyWangMarket,getWangArt:()=>wangMarketMeshes,
    weatherRoofMap,nearWeatherRoofs,weatherRoofCover,nearbyTrailLeads,
    drawWangCluster:()=>{const original=draw, log=[];
      try{draw=(mesh)=>log.push(mesh);drawWangMarket();}finally{draw=original;}
      return log;
    },
    get state() { return adventure; },get enemies() { return enemies; },
    player,townState,trackedObjective,terrainHeight,outlandRegion,district,questPrompt,moveActor,playerBody,loadAdventure,safeSpawn,blockedAt,restoreWorld,waterLevel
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
const board=g.wangMarketBoard,stall=g.wangMarketDesk,d=()=>g.district();
const road=z=>z<=68?2+(z-32)*10/36:12+(z-68)*10/34;
const march=(from,to)=>{
  const sign=to>=from?1:-1;
  for(let z=from;(to-z)*sign>=0;z+=sign)walk(g,road(z),z);
};
moveTo(g,g.safeSpawn(2,32));march(33,45);
walk(g,board.x,board.z);
assert.equal(g.player.grounded,true);
assert.ok(g.player.y>g.waterLevel+.22);
assert.ok(g.nearbyTrailLeads('',d()).some(l=>l.key==='wangMarket'));
assert.ok(g.nearbyTrailLeads('',d()).some(l=>l.key==='springPavilion'),'existing early-road guide is not displaced');
assert.equal(d().tracking,'main');
const art=()=>g.getWangArt(), seen=m=>g.drawWangCluster().includes(m);
const initial=g.drawWangCluster();
assert.ok(art().board.count>50&&art().stall.count>1000&&art().sled.count>100);
console.log('Market authored triangles (price slate / awning stall / handcart):',...['board','stall','sled'].map(k=>art()[k].count/3));
assert.ok(initial.includes(art().board)&&initial.includes(art().stall)&&initial.includes(art().sled));
assert.ok(seen(art().stock.herb[1])&&seen(art().stock.frost[1]));
const reachStall=()=>{
  walk(g,road(45),45);march(46,63);walk(g,stall.x,stall.z);
  assert.ok(g.player.grounded);assert.ok(g.player.y>g.waterLevel+.22);
};
const reachBoard=()=>{
  walk(g,road(63),63);march(62,45);walk(g,board.x,board.z);
};
g.player.grounded=false;assert.equal(g.wangMarketPrompt(),null);g.player.grounded=true;
const boardMenu=()=>interact(g,'河秤價牌');
const stallMenu=()=>interact(g,'青篷交貨');
const copy=()=>g.document.getElementById('jobCopy').textContent;
const present=label=>g.document.getElementById('jobChoices').children.find(x=>x.textContent.includes(label));
const initialXP=g.state.xp,initialPhase=g.state.phase;
assert.equal(g.wangMarketQuote(0).herb,4);assert.equal(g.wangMarketQuote(1).frost,8);
g.townState.silver=40;
const oldFrost=g.state.bag.frost,oldHerb=g.state.bag.herb;
boardMenu();
assert.equal(g.document.getElementById('jobDialog')['data-kind'],'wangMarket');
assert.equal(g.document.getElementById('jobRouteStamp').textContent,'市籤');
assert.match(copy(),/今日.*止血草 4 銀/);
assert.match(copy(),/聽日.*寒泉草 8 銀/);
assert.match(copy(),/後日/);
g.choose('留聽日 · 寒泉草');
assert.equal(g.townState.silver,40);
assert.deepEqual(g.wangMarketToday().booking,{key:'frost',day:1});
g.choose('取消留籃');assert.equal(g.wangMarketToday().booking,null);
g.choose('留聽日 · 寒泉草');
g.choose('羅盤指向青篷交貨');
assert.equal(g.trackedObjective().name,stall.name);
assert.equal(g.loadAdventure(),true);
assert.deepEqual(g.wangMarketToday().booking,{key:'frost',day:1});
assert.equal(g.trackedObjective().name,stall.name);
moveTo(g,board);reachStall();
const cover=g.weatherRoofCover(g.nearWeatherRoofs(g.weatherRoofMap,stall.x,stall.y,stall.z),stall.x,stall.y,stall.z);
assert.ok(cover>.99);
assert.ok(g.blockedAt(g.wangMarketGeometry.stall[0]+.73,g.terrainHeight(g.wangMarketGeometry.stall[0]+.73,stall.z),stall.z,g.playerBody));
stallMenu();assert.equal(present('領留籃'),undefined,'do not claim before tomorrow');
g.choose('買入 · 止血草');g.choose('買入 · 止血草');
assert.ok(present('買入 · 止血草').disabled);
assert.equal(g.townState.silver,32);assert.equal(g.state.bag.herb,oldHerb+2);
assert.ok(!seen(art().stock.herb[0])&&!seen(art().stock.herb[1]),'cart visibly empties as stock sells');
d().day=1;g.buyWangMarket('herb',0,false);assert.equal(g.townState.silver,32,'stale quote rejected rather than charging');
assert.equal(g.wangMarketPublicStock('frost'),1,'one live basket physically reserved');
assert.ok(seen(art().booking));
g.choose('買入 · 寒泉草');assert.equal(g.townState.silver,24);
assert.ok(present('買入 · 寒泉草').disabled);
g.choose('領留籃 · 寒泉草');
assert.equal(g.townState.silver,17);assert.equal(g.state.bag.frost,oldFrost+2);
assert.equal(g.wangMarketToday().booking,null);assert.equal(g.wangMarketRemaining('frost'),0);
assert.equal(present('領留籃'),undefined);
g.buyWangMarket('frost',1,true);assert.equal(g.townState.silver,17);
assert.ok(!seen(art().booking)&&!seen(art().stock.frost[0]));
g.document.getElementById('jobDialog').close();reachBoard();
boardMenu();g.choose('留聽日 · 止血草');g.document.getElementById('jobDialog').close();
d().day=3;reachStall();stallMenu();
assert.equal(g.wangMarketToday().booking,null,'late return does not collect expired reserve');
assert.equal(g.wangMarketRemaining('herb'),2,'fresh day restocks separately');
assert.equal(g.state.phase,initialPhase);assert.equal(g.state.xp,initialXP);
assert.deepEqual(g.restoreWorld({}).wangMarket,{day:-1,herb:0,frost:0,booking:null,trackDesk:false});
const safe=g.restoreWorld({day:4,wangMarket:{day:4,herb:3,frost:1,booking:{key:'frost',day:6},trackDesk:1}});
assert.deepEqual(safe.wangMarket,{day:4,herb:0,frost:1,booking:null,trackDesk:false});
moveTo(g,g.safeSpawn(70,180));assert.deepEqual(g.drawWangCluster(),[],'market buffers do not draw beyond the local road');
console.log('PASS 望川南埠墟: original dry road both ways and three authored silhouettes; safe shelter/solid props; predicted market, free change/cancel, next-day quote/claim, limited costs and visible depleted stock, expired/late/save handling and local culling');
