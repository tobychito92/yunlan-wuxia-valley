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
let compiled;
function use(id){
  compiled=fs.readFileSync(id,'utf8').split('<script>',2)[1].split('</script>',1)[0];
}
function install(){
  return compiled.replace('  startButton.disabled = false;\n}', `  startButton.disabled = false;
  capture({ safeSpawn,saveAdventure,adventureSnapshot,earnXp,grantGear,changeGear,
    saveLoadout,encodeSnapshot,decodeSnapshot,townState,district,player,get state(){return adventure;},get enemies(){return enemies;} });
}`);
}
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
  new Function(...Object.keys(context), 'capture', install())(...Object.values(context), value => { context.probe = value; });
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













const [back,head]=process.argv.slice(2);
assert.ok(back&&head,'Supply actual pre-night and current HTML');
use(back);
const original=boot(new Map(),true);
const saveKey='yunlan_wuxia_save_v1';
const oldD=original.district(),p=original.safeSpawn(14,63);
Object.assign(original.player,p,{grounded:true});
original.state.bag.herb=7;original.state.bag.ore=4;
original.townState.silver=39;
original.grantGear('clayTealPendant');original.changeGear('clayTealPendant');
original.saveLoadout(1);original.earnXp(85);
Object.assign(oldD,{reedDeltaSeen:1,reedDeltaDone:true,reedCaseOpened:true,reedCaseMask:3,reedCaseFound:true,reedCaseEnd:'notice',clayStarted:true,clayClues:3,clayFired:'teal'});
oldD.riceFlowStarted=true;oldD.riceFlowMask=52;oldD.riceFlowDone=true;
original.state.defeated.add('road-scout');
assert.ok(original.saveAdventure());
const old=original.adventureSnapshot(),raw=original.store.get(saveKey),archivedCode=original.encodeSnapshot(old);
const store=new Map([[saveKey,raw]]);
use(head);
const current=boot(store,true),d=current.district(),w=current.state;
assert.equal(w.level,old.adventure.level);assert.equal(w.xp,old.adventure.xp);
assert.equal(w.bag.herb,7);assert.equal(w.bag.ore,4);
assert.equal(w.rpg.equipped.charm,'clayTealPendant');
assert.equal(w.rpg.loadouts[1].equipped.charm,'clayTealPendant');
assert.equal(d.reedCaseEnd,'notice');assert.equal(d.clayFired,'teal');assert.equal(d.riceFlowDone,true);
assert.ok(w.defeated.has('road-scout')||w.rpg.patrolLog['road-scout']?.cleared,'old first defeat cannot duplicate loot after returning');
assert.ok(Math.hypot(current.player.x-p.x,current.player.z-p.z)<.4);
assert.equal(current.decodeSnapshot(archivedCode).adventure.bag.herb,7);
assert.ok(current.saveAdventure());
const again=boot(store,true);
assert.equal(again.state.rpg.loadouts[1].equipped.charm,'clayTealPendant');
assert.equal(again.district().reedCaseEnd,'notice');
console.log('PASS pre-night save/version 3 and original share-code import preserve gear, XP, materials, first defeats, location and world choices through an updated save plus reopen');
