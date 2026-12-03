const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync(process.argv[2]||'index.html','utf8');
const begin=s.indexOf('  function slopeBootNormal('),end=s.indexOf('  function groundedHeroPose(',begin);
assert.ok(begin>=0&&end>begin,'new model-only terrain plane tilt before grounded rig renderer');
const start=s.indexOf('  function legMatrixAim(');
const {legMatrixAim,slopeBootNormal}=new Function(s.slice(start,end)+'\nreturn {legMatrixAim,slopeBootNormal};')();
const nv=(p,l=a=>a)=>p.map(l);
const dot=(a,b)=>a.reduce((sum,v,k)=>sum+v*b[k],0),u=[0,1,0];
const q=(dx,dz)=>[3-.08*dx,3+.08*dx,3-.117*dz,3+.117*dz];
for(const [dx,dz] of [[.11,.15],[-.04,.24],[.22,-.13],[-.21,-.17]]){
  const n=slopeBootNormal(3,3,...q(dx,dz),.021,true);
  assert.ok(n&&n[1]>.97);
  assert.ok(n[0]*dx<0&&n[2]*dz<0);
  const ref=nv([-dx,1,-dz],v=>v/Math.hypot(dx,1,dz));
  const base=dot(ref,u),adapt=dot(ref,n);
  assert.ok(adapt>base+.004,JSON.stringify({dx,dz,n,base,adapt}));
  const foot=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,.24,3.12,-.12,1]);
  const m=legMatrixAim(foot,u,n,Array.from(foot.slice(12,15)));
  assert.deepEqual(Array.from(m.slice(12)),Array.from(foot.slice(12)));
  assert.ok(Math.abs(Math.hypot(...m.slice(4,7))-1)<1e-6);
  assert.ok(Math.abs(dot(Array.from(m.slice(0,3)),Array.from(m.slice(4,7))))<1e-6);
}
assert.equal(slopeBootNormal(3,3,...q(.12,.18),.23,true),null,'swing foot unchanged');
assert.equal(slopeBootNormal(3.21,3,...q(.12,.18),.02,false),null,'stage, bridge or stair support does not use dirt slope');
assert.equal(slopeBootNormal(3,3,...q(1.6,.18),0,false),null,'cliff edge');
assert.equal(slopeBootNormal(3,3,3,3,3,3,0,false),null,'flat cells byte-neutral');
const damped=slopeBootNormal(3,3,...q(.46,.26),0,false);
assert.ok(damped&&Math.hypot(damped[0],damped[2])<.19);
console.log('PASS slope sole improved within angular limits, neutral off ground, preserves ankle and basis');
