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
  setAttribute(key,value) { (this.attributes??={})[key]=value; }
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
  capture({ renderLandmarkAtlas,landmarkAtlasEntries,landmarkMatches,reedCargoDepot,ricePressDesk, normalPatrolWindup,startBowReposition,isReturningPatrol,patrolCanReturn,patrolStrikeDamage,stepPatrolReturns,patrolRestMs,restorePatrolLog,setPatrolClock:t=>worldTime=t,clayTerraceAxis,clayTerraceHeight,clayTrail,clayOldPath,clayGate,clayClues,clayKilnCourt,clayCourtyardColliders,
    clayTerraceObjective,clayTerracePrompt,beginClayBook,noteClayClue,fireClayVerdict,warmClayTerrace,getClay:()=>clayTerraceArt,get state() { return adventure; }, get enemies() { return enemies; },
    player, scrolls, combat, skillCatalog, teaHouse, pharmacy, tailRoute, porter, clinicStock, ferries, herbBasket, cargoDesk,
    stepMedicine, settings: () => playOptions, timing: () => timingNote, evasion: () => evasion, snapshot: adventureSnapshot,
    serviceEntrance, townState, clearControls, camera, controls, enemyPresent, regularBody, beginDuel, itemCatalog, bridgeStones, bridgeLanding, bridgeEntrance, contacts, materialNodes, escortPaths, spots,
    chapterGuardsCleared, currentObjective, trackedObjective,updateHud,
    tutorialAction, tutorialObjective, advanceTutorial, outlandRegion,canCrossWorld,terrainHeight,waterLevel,getSnow:()=>({stone:snowStepStone,frost:snowStepFrost,board:snowStepBoard,axis:snowStepAxis,fallback:stoneGateway}),
    reedDeltaWest,reedDeltaEast,reedDeltaDispatch,reedDeltaProofs,reedDeltaPaths,reedWayWest,reedWayEast,stepReedDelta,finishReedDelta,warmReedDelta,getReed:()=>reedDeltaArt,
    reedDeltaBounds,reedDeltaAxis,reedDeltaWet,reedRunX,reedDeltaHeight,reedDeltaWidths,inReedDelta,reedDeltaCross,reedBridgeAt,jadeLakeRoad,
    getSpring:()=>({cloudSpringSouth,cloudSpringEntry,cloudSpringCourt,cloudSpringBath,cloudSpringCabinet,cloudSpringReadings,cloudSpringRoad,cloudSpringPools,frostGateway,frostOffice,inCloudSpring,cloudSpringWet,cloudSpringRho,cloudSpringObjective,cloudSpringChoice:finishCloudSpring,chooseCloudSupply}),groundAt,caveRoadAxis:stoneGrottoAxis,caveRoadInside:inStoneGrotto,getCliff:()=>({west:stoneGrottoStone,east:stoneGrottoCave,board:stoneGrottoBoard,westOld:stoneGateway,eastOld:grottoGateway}),getHarborVow:()=>({receipt:canalReceipt,lamps:harborVowLanterns,rack:harborVowRack,medic:harborVowMedic,lights:harborVowLampPole,bridge:canalBridgeNorth,syncHarborVowLights,pickHarborVow,turnHarborLamp,buyHarborVowTonic,giveHarborParcel}),villageActivityObjective,renderShortActivityBoard,getReplay:()=>({active:duelRematch,getRules:duelReplays,useSupply,canTravel,safeToSave,beginDuel,endSparring,stepEnemies}),getNewRoad:()=>({north:riceRainRice,south:riceRainRain,mid:riceRainBoard,axis:riceRainAxis,riceGateway,rainGateway,grainTeaEntry,trailRainEntry}),getGrain:()=>typeof grainRoadRegion==="object"?{bounds:grainRoadRegion,axis:grainRoadAxis,tea:grainTeaEntry,rice:grainRiceEntry,board:grainRoadBoard}:null,
    renderWorldGuide, getPine:()=>({west:pineWest,east:pineEast,board:pineBoard,drop:pineCourierDrop,inn:teaInn,south:pineSouth,north:pineNorth,approach:pineApproach,track:pineTrack,gate:teaGateway}),outlandRegion,canCrossWorld,visibleRouteObjective,setAtlasLayer, introTarget, introTargetFlex:()=>typeof introTargetFlex==="function"?introTargetFlex():0,introPostArt:()=>typeof introTargetPost==="object"?introTargetPost.count:0,
    canalGateway,canalArrival,canalDispatch,canalReceipt,canalSeals,jobStage,moveByRoute,district,teaStoneObjective,getTeaStone:()=>({tea:teaStoneTea,stone:teaStoneStone,board:teaStoneBoard,stops:teaStoneStops,axis:teaStoneAxis,teaRidge,stoneClue}),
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
    Date: class extends Date { static now(){ return store.wallClock??1800000000000; } },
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













const g=boot(),w=g.district(),e=g.landmarkAtlasEntries(w);
const expectedCount=Number(process.argv[3]??23);assert.equal(e.length,expectedCount);assert.equal(new Set(e.map(r=>r.name)).size,expectedCount);
const text=el=>[el.textContent,...el.children.map(text)].join(' ');
const btns=el=>[...el.children.flatMap(btns),...(el.attributes?.['aria-label']?.startsWith('指路 ')?[el]:[])];
let d=g.renderLandmarkAtlas(w);
assert.ok(text(d).includes(expectedCount+' 處'));
assert.equal(btns(d).length,expectedCount>=20?4:3);
assert.ok(btns(d).every(n=>/南道|聽泉|南埠墟|迴鐘廊/.test(n.attributes['aria-label'])));
const old={x:g.player.x,z:g.player.z};
btns(d).find(n=>n.attributes['aria-label'].includes('聽泉')).click();
assert.equal(w.tracking,'springPavilion');assert.deepEqual({x:g.player.x,z:g.player.z},old);
d.open=true;d.fire('toggle');assert.equal(g.renderLandmarkAtlas(w).open,true);
moveTo(g,g.reedCargoDepot);d=g.renderLandmarkAtlas(w);
assert.match(text(d),/先做前置/);
assert.ok(!btns(d).some(b=>b.attributes['aria-label'].includes('白鷺行棧')));
w.reedCaseEnd='notice';
d=g.renderLandmarkAtlas(w);assert.equal(btns(d).length,1);
assert.equal(btns(d)[0].attributes['aria-label'],'指路 白鷺行棧');
moveTo(g,g.ricePressDesk);d=g.renderLandmarkAtlas(w);
assert.equal(btns(d)[0].attributes['aria-label'],'指路 石渠舂米棚');
assert.equal(btns(d).length,1);
console.log('PASS full discovery list, own-region tracking, restrained prerequisite and no teleport or progression writes');

const query=(scope,needle)=>g.landmarkMatches(e,'',needle,scope).map(r=>r.name);
assert.deepEqual(query(false,'　赤雲　礦色台　'),['赤雲礦色臺']);
assert.deepEqual(query(true,'赤雲'),[]);
assert.deepEqual(query(false,'雙窯 燒成'),[]);
assert.deepEqual(query(false,'水輪 磨盤'),['飛瀑水輪坊']);
assert.ok(query(false,'西南礦谷').includes('青砂回爐場'));
const desc=(el,fn)=>fn(el)?el:el.children.map(c=>desc(c,fn)).find(Boolean);
const ui={x:g.player.x,z:g.player.z,tracking:w.tracking,save:JSON.stringify([...g.store])};
d=g.renderLandmarkAtlas(w);
const search=desc(d,x=>x.attributes?.['aria-label']==='搜各地新設施');
search.value='赤雲礦色台';search.fire('input');
assert.ok(text(d).includes('顯示 1／'+expectedCount+' 處'));assert.match(text(d),/採|赭砂/);
assert.equal(btns(d).length,0);
desc(d,x=>x.textContent==='只睇同區').click();assert.match(text(d),/同區冇符合據點/);
assert.equal(desc(g.renderLandmarkAtlas(w),x=>x.attributes?.['aria-label']==='搜各地新設施').value,'赤雲礦色台');
desc(d,x=>x.attributes?.['aria-label']==='清除據點搜尋').click();
assert.equal(search.value,'');assert.equal(btns(d).length,1);
assert.deepEqual({x:g.player.x,z:g.player.z,tracking:w.tracking,save:JSON.stringify([...g.store])},ui);
console.log('PASS atlas normalized multi-word search, region filter, focus-safe clearing, and no progression/location mutation');

const allKinds=['walk','craft','fight','trade'];
assert.deepEqual(allKinds.flatMap(kind=>g.landmarkMatches(e,'','',false,kind).map(r=>r.name)).sort(),e.map(r=>r.name).sort());
assert.deepEqual(g.landmarkMatches(e,'riceRain','六拍',true,'craft').map(r=>r.name),['石渠舂米棚']);
assert.deepEqual(g.landmarkMatches(e,'riceRain','六拍',true,'trade'),[]);
assert.ok(g.landmarkMatches(e,'','交手練武',false).some(r=>r.name==='南道巡防臺'));
let menu=desc(d,x=>x.children.some(c=>c.textContent==='全部玩法'));
assert.ok(menu);
menu.value='trade'; menu.fire('change');
assert.match(text(d),/行商生計/);assert.match(text(d),/呢個玩法冇符合據點/);
menu=desc(g.renderLandmarkAtlas(w),x=>x.children.some(c=>c.textContent==='全部玩法'));
assert.equal(menu.value,'trade');menu.value='craft';menu.fire('change');
assert.equal(btns(g.renderLandmarkAtlas(w))[0].attributes['aria-label'],'指路 石渠舂米棚');
assert.deepEqual({x:g.player.x,z:g.player.z,tracking:w.tracking,save:JSON.stringify([...g.store])},ui);
console.log('PASS all 23 landmarks categorized exactly once; region, search, kind and rerender compose without world mutations');
