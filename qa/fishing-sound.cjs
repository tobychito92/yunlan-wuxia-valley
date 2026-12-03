const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync(process.argv[2],'utf8'),a=s.indexOf('const sfx = (() => {'),b=s.indexOf('\n})();',a)+6;
const ev=[];
function g(){return {value:0,setValueAtTime(v){this.value=v;},setTargetAtTime(){},exponentialRampToValueAtTime(){}};}
class FakeContext{
 constructor(){this.currentTime=2;this.sampleRate=48000;this.destination={};this.state='running';}
 createGain(){return {gain:g(),connect(){}}}
 createOscillator(){const frequency=g();return {frequency,connect(){},start(){ev.push(['tone',frequency.value]);},stop(){}}}
 createBuffer(ch,size){return {getChannelData:()=>new Float32Array(size)}}
 createBiquadFilter(){return {frequency:g(),Q:g(),connect(){}}}
 createBufferSource(){return {connect(){},start(){ev.push(['noise']);}}}
}
const fx=new Function('window',s.slice(a,b)+';return sfx;')({AudioContext:FakeContext});
assert.equal(typeof fx.fishing,'function');
fx.fishing('cast');assert.equal(ev.length,2);
fx.fishing('bite');assert.equal(ev.length,5);
assert.ok(ev.slice(2).filter(e=>e[0]==='tone').every(e=>e[1]>340));
fx.fishing('catch');assert.equal(ev.length,9);
fx.fishing('irrelevant');assert.equal(ev.length,9);
fx.toggle();fx.fishing('bite');assert.equal(ev.length,9);
fx.toggle();fx.configure({masterGain:0,musicGain:1,effectsGain:1});fx.fishing('catch');assert.equal(ev.length,9);
assert.match(s,/if\(p==='bite'\)sfx\.fishing\('bite'\)/);
console.log('PASS distinctive cast, bite and catch cues on the effects bus, silent when disabled');
