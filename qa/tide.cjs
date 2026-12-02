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
  capture({ tide, waterJobs, voyagePose, terrainHeight, fillHeroContactShadow, tutorialPrompt, introStone, toggleNight, get nightTarget() { return targetNight; }, stepTide, stepTideVoyage, get tideVoyage() { return tideVoyage; }, changeTideLooks, masterWave, updateCombatHud, get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, questPrompt, moveActor, playerBody, loadAdventure, safeSpawn,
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
  return { ...context.probe, get state() { return context.probe.state; }, get enemies() { return context.probe.enemies; }, get tideVoyage() { return context.probe.tideVoyage; }, get nightTarget() { return context.probe.nightTarget; }, document, choose, store, advanceFrame, window };
}
function moveTo(g, target, dx = 0, dz = 0) {
  const pos = dx || dz ? g.safeSpawn(target.x + dx, target.z + dz) : { x: target.x, y: target.y, z: target.z };
  Object.assign(g.player, pos, { grounded: true, vx: 0, vy: 0, vz: 0 });
}
const game = boot();
const legacy = game.snapshot();
game.state.tutorial.step=4;
moveTo(game,game.introStone);
game.tutorialPrompt()[1]();
game.choose('去客棧接回龍橋委託');
assert.equal(game.state.tutorial.step,5);
assert.ok(Math.hypot(game.player.x-game.contacts.inn.x,game.player.z-game.contacts.inn.z)<15);
assert.equal(game.state.tide.stage, 'offer');
assert.deepEqual([0,1,2].map(i=>game.masterWave('rush',i)[0].masterKey),['xiao','mo','shen']);
assert.equal(game.spots.filter(spot => spot.tide).length, 3);
for(const [point,x,z] of [
  [game.tide.office,-52,455],[game.tide.quay,-78,450],
  [game.tide.boat,-123,451],[game.tide.village,-143,487],
  [game.tide.gorge,-218,524],[game.tide.gate,-302,541]
]) {
  assert.ok(Math.hypot(point.x-x,point.z-z)<5,point.name+' must have a local spawn');
}
for(let frame=0;frame<=120;frame++) {
  const pose=game.voyagePose(frame/120);
  for(let dx=-9.25;dx<=9.26;dx+=.5) for(let dz=-4.15;dz<=4.16;dz+=.5) {
    assert.ok(game.terrainHeight(pose.x+dx,pose.z+dz)<.62,'ferry hull stays clear of the riverbed');
  }
}
for(let x=-77;x<=-67;x+=.3) {
  assert.equal(game.blockedAt(x,game.walkY(x,450),450,game.playerBody),false,'west water gate must be passable');
}
assert.equal(Object.values(game.itemCatalog).filter(item=>item.tideWeapon).length,9);
assert.equal(Object.values(game.skillCatalog).filter(skill=>skill.weapon).length,6);
const journal='yunlan-wuxia-journal-v3';
const currentJournal='yunlan_wuxia_save_v1';
delete legacy.adventure.tide;
legacy.adventure.tutorial.step=5;
for(const route of ['trade','escort','infiltrate']) {
  const saved = JSON.parse(JSON.stringify(legacy));
  saved.adventure.verdict=route==='trade'?'protected':'seized';
  let g=boot(new Map([[journal,JSON.stringify({version:3,active:0,slots:[saved,null,null],backups:[null,null,null]})]]));
  function interact(point, label) {
    moveTo(g,point);
    const prompt=g.questPrompt();
    assert.ok(prompt,`expected interaction at ${point.name}`);
    prompt[1]();
    if(label) g.choose(label);
  }
  const defeat=()=>{
    for(const foe of g.enemies.filter(e=>e.kind==='tide'&&g.enemyPresent(e))) {
      for(let i=0;i<6&&foe.alive;i++) g.damageEnemy(foe,999,0,true,200,true);
    }
    g.stepTide(.016);
  };
  interact(g.tide.office,'接下');
  assert.ok(g.store.has(currentJournal));
  assert.equal(g.state.rpg.owned.filter(key=>g.itemCatalog[key].tideWeapon).length,3);
  assert.match(g.changeGear('tideReedSabre'),/已穿戴/);
  g.updateCombatHud();
  assert.equal(g.document.getElementById('tAttack').textContent,'刀');
  assert.match(g.assignSkill('tidePress',0),/已將/);
  assert.match(g.assignSkill('tideBreak',1),/已將/);
  g.activateSkill(0);
  assert.equal(g.combat.cast.key,'tidePress');
  g.stepCombat(.25);
  g.player.attackTimer=0;
  const before=g.player.qi;
  g.activateSkill(1);
  assert.ok(g.combat.cast.linked);
  assert.equal(g.player.qi,before-19);
  g.stepCombat(.14);
  g.triggerDodge();
  assert.equal(g.combat.cast,null);
  assert.ok(g.player.qi>before-19);
  g.changeGear('tideGuardspear');
  assert.equal(g.skillReady(0),false);
  interact(g.tide.quay,{trade:'引見',escort:'護船',infiltrate:'夜探'}[route]);
  if(route==='escort') {
    assert.equal(g.state.tide.stage,'boat');
    assert.ok(g.player.y>.5);
    g=boot(g.store);
    assert.equal(g.state.tide.stage,'boat');
    assert.equal(g.state.tide.sailor,100);
    const vertices=new Float32Array(16*3*3*9);
    const shadowOnDeck=g.fillHeroContactShadow(g.player,vertices);
    assert.ok(shadowOnDeck > .55,'grounded player casts on the moving ferry');
    assert.ok(vertices[1] > g.player.y && vertices[1] < g.player.y+.07,'shadow sits above the visible deck');
    const raised={...g.player,y:g.player.y+2};
    assert.ok(g.fillHeroContactShadow(raised,vertices)<shadowOnDeck,'airborne shadow fades');
    assert.equal(g.fillHeroContactShadow({...g.player,y:g.player.y+8},vertices),0,'shadow fades before a high drop');
    const departure=g.player.x;
    for(let i=0;i<78;i++) {
      g.stepTideVoyage(.05);
      g.stepPlayer(.05);
    }
    assert.ok(Math.abs(g.player.x-departure)>3,'ferry carries its passenger');
    assert.equal(g.tideVoyage.phase,'intercept');
    assert.equal(g.state.tide.boatCheckpoint,'intercept');
    g=boot(g.store);
    assert.equal(g.tideVoyage.phase,'intercept');
    const {ferry}=g.tideVoyage;
    Object.assign(g.player,{x:ferry.x+1.8,y:.69,z:ferry.z-3.1,vx:0,vz:-8.1,vy:5.7,grounded:false});
    for(let i=0;i<33;i++) g.moveActor(g.player,.02,g.playerBody);
    assert.ok(g.player.z<ferry.z-7&&g.player.y>.66,'a leap crosses to a supported skiff deck');
    assert.ok(g.fillHeroContactShadow(g.player,vertices)>.55,'contact shadow follows the leap onto the skiff');
    assert.equal(g.fillHeroContactShadow({...g.player,x:g.tideVoyage.skiff.x+8},vertices),0,'open water receives no contact decal');
    moveTo(g,{x:g.tideVoyage.skiff.x+3.1,y:.69,z:g.tideVoyage.skiff.z});
    g.questPrompt()[1]();
    assert.equal(g.tideVoyage.severed,true);
    g.state.tide.sailor=0;
    g.stepTide(.016);
    assert.equal(g.tideVoyage.phase,'intercept');
    assert.equal(g.state.tide.sailor,100);
    assert.equal(g.tideVoyage.severed,false);
    defeat();
    assert.equal(g.tideVoyage.phase,'landing');
    for(let i=0;i<250&&g.state.tide.stage==='boat';i++) g.stepTideVoyage(.05);
    assert.equal(g.state.tide.stage,'village');
    assert.ok(Math.hypot(g.player.x-g.tide.pier.x,g.player.z-g.tide.pier.z)<.3);
    for(let step=0;step<245;step++) {
      const dx=-153.75-g.player.x,dz=475.7-g.player.z,d=Math.hypot(dx,dz);
      if(d<.15) break;
      g.player.vx=3*dx/d; g.player.vz=3*dz/d;
      g.moveActor(g.player,.025,g.playerBody);
    }
    assert.ok(Math.hypot(g.player.x+153.75,g.player.z-475.7)<.24&&g.player.y>3,
      'the player can walk off the boat landing and up the gangplank');
  }
  else interact(g.tide.leads[route]);
  interact(g.tide.village,'追查');
  assert.equal(g.state.tide.stage,'evidence');
  for(const [index,point] of g.tide.evidence.entries()) {
    if(index===0&&route==='trade') {
      moveTo(g,point);
      const [,readEvidence]=g.questPrompt();
      readEvidence();
      readEvidence();
      assert.deepEqual(g.state.tide.evidence,[0]);
      g=boot(g.store);
      assert.deepEqual(g.state.tide.evidence,[0]);
    } else interact(point);
  }
  interact(g.tide.village,'上峽');
  interact(g.tide.gorge,'查驗');
  assert.equal(g.state.tide.stage,'ambush');
  defeat();
  assert.equal(g.state.tide.stage,'signals');
  interact(g.tide.signal[1]);
  assert.equal(g.state.tide.signals,0);
  for(const [index,point] of g.tide.signal.entries()) {
    if(index===0&&route==='trade') {
      moveTo(g,point);
      const [,lightSignal]=g.questPrompt();
      lightSignal();
      lightSignal();
      assert.equal(g.state.tide.signals,1);
      g=boot(g.store);
      assert.equal(g.state.tide.signals,1);
    } else interact(point);
  }
  assert.equal(g.state.tide.stage,'gate');
  interact(g.tide.gate,'入寨');
  defeat();
  assert.equal(g.state.tide.stage,'rescue');
  interact(g.tide.prisoner);
  interact(g.tide.gate, route==='escort'?'交鏢局':'還漁戶');
  assert.equal(g.state.tide.stage,'done');
  assert.equal(g.state.tide.route,route);
  assert.ok(g.state.rpg.owned.includes('tideCommand'));
  const owned=g.state.rpg.owned.length;
  g=boot(g.store);
  assert.equal(g.state.tide.stage,'done');
  interact(g.tide.gate);
  assert.equal(g.state.rpg.owned.length,owned);
  assert.equal(g.state.tide.outcome,route==='escort'?'guild':'village');
  g.document.getElementById('jobDialog').close();
  if(route!=='infiltrate') {
    const outcome=g.state.tide.outcome;
    const jobs=g.waterJobs;
    const beginJob=key=>{
      interact(g.tide.village,'查看水路委託');
      g.choose(jobs[key].name);
      g.choose('接下委託');
    };
    beginJob(outcome);
    if(outcome==='village'&&!g.nightTarget) g.toggleNight();
    for(const stop of jobs[outcome].stops) interact(stop.point);
    assert.equal(g.state.tide.waterJobs[outcome],jobs[outcome].stops.length+1);
    beginJob('dye');
    interact(jobs.dye.stops[0].point,'朱紅');
    assert.equal(g.state.tide.waterJobs.dye,1);
    interact(jobs.dye.stops[0].point,'靛青');
    interact(jobs.dye.stops[1].point);
    assert.equal(g.state.tide.waterJobs.dye,3);
    beginJob('ridge');
    g.state.exploration.trails.push('gorge-cloud');
    g.stepTide(.015);
    interact(jobs.ridge.stops[1].point);
    assert.equal(g.state.tide.waterJobs.ridge,3);
    beginJob('gate');
    for(const stop of jobs.gate.stops) interact(stop.point);
    assert.equal(g.state.tide.waterJobs.gate,4);
  }
  interact(g.tide.training,'突刺');
  assert.equal(g.enemies.find(e=>e.id==='tide-spar').tideDrill,'thrust');
  g.changeTideLooks('hair',2);
  g.changeTideLooks('rig',1);
  g=boot(g.store);
  assert.equal(g.state.tide.looks.hair,2);
  assert.equal(g.state.tide.looks.rig,1,'indigo motion preference survives reload');
}
console.log('Tide chapter: three routes, moving deck, skiff leap and cut, retry, all water jobs, drills and save reload passed');
