const a=require('node:assert/strict'),fs=require('node:fs');
const text=fs.readFileSync(process.argv[2]||'index.html','utf8');
const at=text.indexOf('const snowStepBounds='),end=text.indexOf('// Travelling to the harbor',at);
const s=text.indexOf('function snowPrintGround('),e=text.indexOf('const earlyGuideData',s);
a.ok(at>0&&s>at&&end>at&&e>s);
const {ground,axis,fade}=new Function(text.slice(at,end)+'\n'+text.slice(s,e)+'\nreturn {ground:snowPrintGround,axis:snowStepAxis,fade:dustSoleFade};')();
for(const z of [-331.9,-324,-312,-286,-279]){
  a.equal(ground(axis(z),z),false); a.equal(ground(axis(z)-4,z),false);
}
for(const z of [-359,-350,-342,-332.1]){
  a.equal(ground(axis(z),z),false); a.equal(ground(axis(z)-1.2,z),false);
  a.equal(ground(axis(z)-4,z),true);
}
a.equal(ground(933,-376),true);
a.equal(ground(NaN,-354),false);a.equal(ground(0,NaN),false);
a.equal(fade(8.5,8.5),0);a.ok(fade(2,8.5)>fade(7,8.5));
a.match(text,/if\(dustSoles\.length>24\)dustSoles\.shift\(\)/);
console.log('PASS snow soles only on the snowy verge and frost ground, expiry and shared 24-mark cap');
