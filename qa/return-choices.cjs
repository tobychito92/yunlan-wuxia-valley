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
    chapterGuardsCleared, jumpRoutes, cloudMedals, cloudRank, finishCloudRoute, restoreExploration, stepExploration,
    runLatch:() => cloudRun, getTeaStone:()=>({board:teaStoneBoard,gate:teaStoneStone}), resetGame, canTravel, visibleRouteObjective, explorePrompt, terrainHeight, startPractice:route=>{cloudRun={route,left:route.time,gate:0,airborne:false};}, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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


const g=boot(new Map(),true),route=g.jumpRoutes.find(r=>r.id==='mist-cloud'),point=g.getTeaStone().board;
const dom=id=>g.document.getElementById(id);
function travelPanel(){dom('home').click();assert.equal(dom('jobDialog').open,true);assert.match(dom('jobTitle').textContent,/歸途/);}
function status(){return {track:g.state.world.tracking,x:g.player.x,z:g.player.z,quest:g.state.world.jobs.pineCourier,ending:g.state.world.pineCourierEnding};}
const dest=g.getTeaStone().gate;
moveTo(g,point);g.state.world.tracking='teaStoneNorth';
g.state.world.jobs.pineCourier='done';g.state.world.pineCourierEnding='wrapped';
const before=status();
travelPanel();assert.deepEqual(status(),before);
dom('jobDialog').close();assert.deepEqual(status(),before);
travelPanel();g.choose('用羅盤返主線');
assert.deepEqual(status(),{...before,track:'storyHome'});assert.match(g.visibleRouteObjective().task,/茶石峽徑/);
assert.ok(g.saveAdventure());assert.ok(g.loadAdventure());assert.deepEqual(status(),{...before,track:'storyHome'});
moveTo(g,route);g.startPractice(route);
assert.equal(g.runLatch().route.id,'mist-cloud');
g.state.duel='active';assert.equal(g.canTravel(),false);
g.resetGame(false);assert.equal(g.runLatch().route.id,'mist-cloud','denied return cannot stop active challenge');
dom('home').click();assert.equal(dom('jobDialog').open,false);assert.equal(g.runLatch().route.id,'mist-cloud');
g.state.duel='waiting';
travelPanel();assert.match(dom('jobCopy').textContent,/霧嶺踏石/);
assert.equal(dom('jobChoices').children[0].disabled,true);
dom('jobDialog').close();assert.equal(g.runLatch().route.id,'mist-cloud');
travelPanel();g.choose('停止今次活動');
assert.equal(g.runLatch(),null);assert.ok(Math.hypot(g.player.x-1,g.player.z-26)<2);
assert.equal(g.state.world.jobs.pineCourier,'done');assert.equal(g.state.world.pineCourierEnding,'wrapped');
assert.ok(g.loadAdventure());
assert.ok(Math.hypot(g.player.x-1,g.player.z-26)<2);
moveTo(g,dest);
travelPanel();assert.match(dom('jobChoices').children[1].textContent,/立即返回望川渡/);
g.choose('立即返回望川渡');
assert.ok(Math.hypot(g.player.x-1,g.player.z-26)<2);
console.log('PASS safe Return menu: cancel leaves state; compass only guides; blocked return keeps trial; confirmed shortcut preserves all quests and save');
