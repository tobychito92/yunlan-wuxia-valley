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
    player, scrolls, combat, skillCatalog, district, wangMarketDesk, southPatrolBoard, springStation, openWangMarketDesk, southPatrolPrompt, roadLetterPatrolCopy, openRoadLettersPatrol, roadLetterObjective, returnRoadLetter, signRoadLetter, restoreWorld, wangMarketQuote, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,
    assignSkill, skillRank, changeGuideTab, renderSkills, techniqueForm, techniqueMetrics, chooseTechniqueForm, restoreRpg, saveLoadout, applyLoadout, currentSkillCost, projectiles, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
const g=boot(new Map(),true),market=g.wangMarketDesk,patrol=g.southPatrolBoard;
const d=()=>g.district(),el=id=>g.document.getElementById(id);
const move=p=>Object.assign(g.player,{x:p.x,y:p.y,z:p.z,grounded:true,vx:0,vy:0,vz:0});
const show=(p,action)=>{assert.ok(Math.hypot(g.player.x-p.x,g.player.z-p.z)<2.3);action();};
const station=()=>show(patrol,()=>{const mentor=g.southPatrolPrompt();assert.ok(mentor);mentor[1]();});
const desk=()=>show(market,()=>g.openWangMarketDesk());
const status=()=>el('jobCopy').textContent;
const welcome=()=>{desk();g.choose('睇青篷兩封信');};
const pay=g.townState.silver, xp=g.state.xp, book=JSON.stringify(d().southPatrol??{active:false,bits:0,visits:0});
g.state.tutorial.step=5;
const walk=(target,tolerance=.4)=>{
 let limit=1500,highest=0;
 for(let i=0;i<limit;i++){
   const dx=target.x-g.player.x,dz=target.z-g.player.z,remain=Math.hypot(dx,dz),before=g.player.y;
   if(remain<tolerance){g.player.vx=g.player.vz=0;return highest;}
   const speed=Math.min(6.2,remain/.03);
   g.player.vx=dx/remain*speed;g.player.vz=dz/remain*speed;
   g.moveActor(g.player,.03,g.playerBody);highest=Math.max(highest,Math.abs(g.player.y-before));
 }
 assert.fail('Path blocked at '+[g.player.x.toFixed(2),g.player.z.toFixed(2)]+' to '+[target.x,target.z]);
};
move(market);welcome();
assert.equal(d().roadLetters.bits,0);
g.choose('接巡旗信');assert.equal(d().roadLetters.route,'watch');
assert.equal(g.signRoadLetter(),false);
g.choose('指南道巡防臺');assert.equal(d().tracking,'roadLetters');assert.ok(g.roadLetterObjective().roadLetterLeg);
const routeTo=terminal=>{
 for(let i=0;i<20;i++){
   const target=g.roadLetterObjective(),end=target.x===terminal.x&&target.z===terminal.z;
   walk(target,end?(terminal===patrol?2.05:1.2):.4);
   if(end)return;
 }
 assert.fail('Compass route did not complete');
};
const outbound=()=>routeTo(patrol),inbound=()=>routeTo(market);
outbound();station();g.choose('青篷兩封信');assert.match(status(),/當值/);g.choose('簽巡旗信');
assert.equal(d().roadLetters.signed,true);
assert.equal(g.returnRoadLetter(),false);
g.choose('指返望川青篷');assert.ok(g.roadLetterObjective().roadLetterLeg);
inbound();welcome();g.choose('交返巡旗信');
assert.equal(d().roadLetters.bits,1);assert.match(status(),/巡旗簿/);
assert.equal(g.returnRoadLetter(),false);
const archer=g.enemies.find(e=>e.id==='road-bow');archer.alive=false;g.openWangMarketDesk();g.choose('睇青篷兩封信');
assert.match(status(),/官道游弓：暫未見/);
g.choose('接貨期信');g.choose('指南道巡防臺');
outbound();station();g.choose('青篷兩封信');assert.match(status(),/今日.*聽日.*後日/);
g.choose('簽貨期信');g.choose('指返望川青篷');
inbound();welcome();g.choose('交返貨期信');
assert.equal(d().roadLetters.bits,3);assert.equal(d().tracking,'off');
assert.equal(g.townState.silver,pay);assert.equal(g.state.xp,xp);
assert.equal(JSON.stringify(d().southPatrol),book);
const loaded=boot(g.store,true);assert.equal(loaded.district().roadLetters.bits,3);
Object.assign(loaded.player,{...loaded.southPatrolBoard,grounded:true});loaded.openRoadLettersPatrol();
const first=loaded.document.getElementById('jobCopy').textContent;
loaded.district().day++;loaded.openRoadLettersPatrol();
const second=loaded.document.getElementById('jobCopy').textContent;
assert.notEqual(first,second);assert.match(second,new RegExp(loaded.wangMarketQuote(loaded.district().day).name));
assert.deepEqual(loaded.restoreWorld({}).roadLetters,{route:'',signed:false,bits:0});
console.log('PASS both voluntary marketplace–outpost letter round trips through real collision walking; dynamic reports, no rewards or old job change, reload');
