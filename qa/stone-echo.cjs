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
  setAttribute(key,value) { (this.attrs ??= {})[key]=value; }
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
    chapterGuardsCleared, stoneEchoPrompt, stoneGateway, stoneArrival, stoneClue, stoneGongs, stoneDoor, teaGateway, teaRoadPrompt, teaSign, outlandRegion, visibleRouteObjective, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
  const notes=[];
  const audioParam={setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}};
  window.AudioContext=class {
    constructor(){this.currentTime=2;this.state='running';this.sampleRate=8000;}
    createGain(){return {connect(){},gain:{...audioParam}};}
    createOscillator(){return {connect(){},start(){},stop(){},frequency:{...audioParam,setValueAtTime(f,time){notes.push([f,time]);}}};}
    createBuffer(channels,count){return {getChannelData:()=>new Float32Array(count)};}
    createBufferSource(){return {connect(){},start(){},stop(){}};}
    createBiquadFilter(){return {connect(){},frequency:{...audioParam}};}
  };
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
  return { ...context.probe, get state() { return context.probe.state; }, document, choose, store, advanceFrame, window, notes };
}
function moveTo(g, target, dx = 0, dz = 0) {
  const pos = dx || dz ? g.safeSpawn(target.x + dx, target.z + dz) : { x: target.x, y: target.y, z: target.z };
  Object.assign(g.player, pos, { grounded: true, vx: 0, vy: 0, vz: 0 });
}
const g=boot(new Map(),true);
const prompt=(g,point)=>{moveTo(g,point);const action=g.stoneEchoPrompt();assert.ok(action,point.name);return action;};
const pick=g=>g.document.getElementById('jobChoices').children[0].click();
const walk=(g,x,z)=>{
  for(let n=0;n<900;n++){
    const dx=x-g.player.x,dz=z-g.player.z,d=Math.hypot(dx,dz);
    if(d<.38){g.player.vx=g.player.vz=0;return;}
    const v=Math.min(6,d/.04);
    g.player.vx=dx/d*v;g.player.vz=dz/d*v;g.moveActor(g.player,.04,g.playerBody);
  }
  assert.fail('unreachable walk target: '+JSON.stringify([x,z,g.player.x,g.player.z]));
};
prompt(g,g.stoneGateway)[1]();pick(g);assert.equal(g.outlandRegion(g.player.x,g.player.z),'stone');
walk(g,g.stoneClue.x,g.stoneClue.z);
const startDemo=g.notes.length;
prompt(g,g.stoneClue)[1]();
g.choose('聽三聲示範');
const demo=g.notes.slice(startDemo).filter(([,time])=>[2,2.55,3.10].some(n=>Math.abs(n-time)<1e-6));
assert.equal(demo.length,3,'demo plays one recognizable attack per state');
assert.ok(demo[0][0]>605 && demo[1][0]<420 && demo[2][0]>480 && demo[2][0]<570,'captures three differentiable notes');
assert.equal(g.state.world.jobs.stoneEcho,undefined,'demo does not start or advance the quest');
console.log('PASS three individually identifiable tones, optional demonstration and unchanged entry state');
prompt(g,g.stoneClue)[1]();pick(g);
assert.equal(g.state.world.jobs.stoneEcho,'listening');
const beforeWrong=g.notes.length;
prompt(g,g.stoneGongs[2])[1]();assert.equal(g.state.world.jobs.stoneEcho,'listening');
assert.ok(g.notes[beforeWrong][0]>480&&g.notes[beforeWrong][0]<570,'wrong stone still plays its own note');
moveTo(g,g.stoneClue);
for(let i=0;i<3;i++){
  const mark=g.stoneGongs[i];
  assert.equal(g.visibleRouteObjective().name,mark.name);
  walk(g,mark.x,mark.z);
  prompt(g,mark)[1]();
}
assert.equal(g.state.world.jobs.stoneEcho,'return');
const snap=g.snapshot();assert.ok(snap.position[0]<0&&snap.stonePosition[0]>840);
const again=boot(g.store,true);
assert.equal(again.outlandRegion(again.player.x,again.player.z),'stone');
assert.equal(again.state.world.jobs.stoneEcho,'return');
walk(again,again.stoneDoor.x,again.stoneDoor.z);
const silver=again.townState.silver;
prompt(again,again.stoneDoor)[1]();pick(again);
assert.equal(again.townState.silver,silver+34);
assert.equal(again.state.world.jobs.stoneEcho,'done');
assert.equal(again.stoneEchoPrompt(),null);
const played=again.notes.length;
prompt(again,again.stoneGongs[0])[1]();
assert.ok(again.notes[played][0]>605,'completed quest permits replay at a stone');
assert.equal(again.state.world.jobs.stoneEcho,'done');
assert.equal(again.townState.silver,silver+34);
prompt(again,again.stoneArrival)[1]();
assert.equal(again.outlandRegion(again.player.x,again.player.z),'');
assert.ok(again.player.x<0);
const trail=boot(new Map(),true);
prompt(trail,trail.stoneGateway)[1]();pick(trail);
walk(trail,trail.stoneClue.x,trail.stoneClue.z);
prompt(trail,trail.stoneClue)[1]();pick(trail);
trail.document.getElementById('guideBtn').click();
trail.document.getElementById('guideTab-quest').click();
const dig=(el,match)=>match(el)?el:el.children.map(c=>dig(c,match)).find(Boolean);
const journal=trail.document.getElementById('worldJournal');
const routes=dig(journal,el=>el.className==='outland-ledger');
assert.ok(routes&&routes.children.length===9,'nine actual travel destinations have ledger cards');
const state=(card)=>dig(card,el=>el.className==='outland-state')?.textContent;
assert.deepEqual(routes.children.map(state),Array.from({length:9},(_,i)=>i===2?'委託進行中':'待啟程'));
assert.equal(dig(routes.children[2],el=>el.attrs?.['aria-pressed']!==undefined)?.attrs['aria-pressed'],'true','progress and tracked state each visible');
again.document.getElementById('guideBtn').click();
again.document.getElementById('guideTab-quest').click();
const completed=dig(again.document.getElementById('worldJournal'),el=>el.className==='outland-ledger');
assert.equal(state(completed.children[2]),'已完成');
const excursion=dig(trail.document.getElementById('worldJournal'),el=>el.textContent==='茶馬古道 · 清風東口'&&el.events.click?.length);
assert.ok(excursion,'Tea route button in journal');
excursion.click();
assert.equal(trail.state.world.tracking,'teaRoad');
assert.equal(trail.visibleRouteObjective().teaStoneLeg,true,'Cross-province compass now follows the physical Tea–Stone path');
assert.match(trail.visibleRouteObjective().task,/茶石峽徑.*返茶馬/);
assert.equal(trail.state.world.jobs.stoneEcho,'listening','selecting another province must not abandon the old job');
const el=id=>trail.document.getElementById(id);
const beforeMap=[trail.player.x,trail.player.z];
el('mapBtn').click();el('mapOverviewTab').click();
assert.equal(el('mapLocalLayer').hidden,true,'overview must not reuse the map teleport canvas');
assert.equal(el('mapOverviewLayer').hidden,false);
assert.equal(el('mapOverviewRoutes').children.length,9,'only actually playable regions are listed');
const buttonRain=el('mapOverviewRoutes').children[3];
buttonRain.click();
assert.equal(trail.state.world.tracking,'rainWalk');
assert.deepEqual([trail.player.x,trail.player.z],beforeMap,'tracking from the overview is not travel');
assert.equal(buttonRain.attrs['aria-pressed'],'true');
assert.match(el('mapOverviewStatus').textContent,/雨林苔谷.*回谷門/);
el('mapOverviewRoutes').children[0].click();
el('mapLocalTab').click();
assert.equal(el('mapLocalLayer').hidden,false);
assert.match(el('mapNote').textContent,/回谷門/);
el('closeMap').click();
const resumed=boot(trail.store,true);
assert.equal(resumed.visibleRouteObjective().teaStoneLeg,true,'reload keeps the new cross-province route');
walk(resumed,resumed.stoneArrival.x,resumed.stoneArrival.z);
prompt(resumed,resumed.stoneArrival)[1]();
assert.equal(resumed.visibleRouteObjective().name,resumed.teaGateway.name,'after exit points at the selected mainland gateway');
moveTo(resumed,resumed.teaGateway);
resumed.teaRoadPrompt()[1]();pick(resumed);
assert.equal(resumed.visibleRouteObjective().name,resumed.teaSign.name,'after entry points at the new region objective');
resumed.document.getElementById('mapBtn').click();
assert.match(resumed.document.getElementById('mapNote').textContent,/目標.*歧路/);
assert.match(resumed.document.getElementById('mapNote').textContent,/不設傳送/);
resumed.document.getElementById('closeMap').click();
resumed.state.world.tracking='off';
resumed.document.getElementById('mapBtn').click();
assert.doesNotMatch(resumed.document.getElementById('mapNote').textContent,/目標/);
assert.equal(resumed.visibleRouteObjective(),null);
console.log('PASS cross-province journal uses the new walking path, reload, preserved mainland shortcut, district chart and tracking off');
console.log('PASS Stone Forest entry, physically walking to each gong, wrong-answer recovery, three-note order, once-only reward, return and save/reload');
