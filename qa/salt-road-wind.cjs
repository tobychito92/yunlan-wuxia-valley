const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync(process.argv[2]||'index.html','utf8');
const a=s.indexOf('function saltBreeze('),b=s.indexOf('function outlandRegion(',a);
assert.ok(a>0&&b>a);
const src=s.slice(a,b);
const f=new Function('frontierWind','saltSoft',src+';return {saltBreeze,saltFlagSites};')(
  t=>Math.max(0,Math.min(1,t)),(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);});
assert.equal(f.saltFlagSites.length,5);
assert.ok(f.saltFlagSites.every(p=>Number.isFinite(p.z)&&Math.abs(p.offset)>6&&p.height>3.5));
assert.ok(f.saltBreeze(1,-100)>f.saltBreeze(1,39)+.20);
assert.ok(f.saltBreeze(0,-100)<.2&&f.saltBreeze(1,-100)<=.87);
assert.equal(f.saltBreeze(1,Infinity),0);
assert.match(s,/if\(uMode==25\.\)/);
assert.match(s,/local\.z\+=u\*wave/);
assert.match(s,/if\(Math\.hypot\(f\.x-x,f\.z-z\)>91\)continue/);
assert.match(s,/sfx\.frontier\(frontierWindGains\(frontier\|\|salt,wind,shade\)\)/);
console.log('PASS five cloth landmarks, gust narrows and caps, shader anchored edge, short draw radius and routed ambient mix');
