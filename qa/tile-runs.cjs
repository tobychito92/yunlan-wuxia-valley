const assert=require('node:assert/strict'), fs=require('node:fs'), {performance}=require('node:perf_hooks');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const start=html.indexOf('  function visibleTileRuns('),end=html.indexOf('\n  function drawMesh(',start);
assert.ok(start>=0&&end>start);
const optimized=new Function(html.slice(start,end)+';return visibleTileRuns')();
function prior(part,planes,focus,detailDistance){
 let drawn=0;
 for(const tile of part.tiles){
   if(detailDistance){
     const dx=Math.max(tile.min[0]-focus[0],focus[0]-tile.max[0],0);
     const dz=Math.max(tile.min[2]-focus[2],focus[2]-tile.max[2],0);
     if(dx*dx+dz*dz>detailDistance*detailDistance)continue;
   }
   if(planes&&planes.some(p=>{
     const far=i=>p[i]>=0?tile.max[i]:tile.min[i];
     return p[0]*far(0)+p[1]*far(1)+p[2]*far(2)+p[3]<0;
   }))continue;
   part.starts[drawn]=tile.first;part.counts[drawn++]=tile.count;
 }
 return drawn;
}
function flatten(p,n){
 let a=[];
 for(let i=0;i<n;i++)for(let j=0;j<p.counts[i];j++)a.push(p.starts[i]+j);
 return a;
}
let head=0,seed=42;
function rng(){seed=(1664525*seed+1013904223)>>>0;return seed/2**32;}
const tiles=[];
for(let i=0;i<915;i++){
 const x=rng()*900-450,y=rng()*4,z=rng()*900-450,w=32+rng()*18;
 const count=3*Math.floor(rng()*14+1);
 tiles.push({min:[x,y,z],max:[x+w,y+2,z+w],first:head,count});
 head+=count+(i%13===0?9:0); // invisible gap without a separate tile
}
const part={tiles,starts:new Int32Array(tiles.length),counts:new Int32Array(tiles.length)};
const cameras=[[undefined,undefined,0],[[[1,0,0,130],[-1,0,0,120],[0,0,1,130],[0,0,-1,120]],[0,0,0],0]];
for(let i=0;i<90;i++){
 const x=840*rng()-420,z=840*rng()-420,f=74+56*rng(),a=Math.PI*2*rng();
 const planes=[[Math.cos(a),.08,Math.sin(a),f],[-Math.cos(a),-.08,-Math.sin(a),f],
   [Math.cos(a+1.26),.13,Math.sin(a+1.26),f],[-Math.cos(a+1.26),-.11,-Math.sin(a+1.26),f],[0,1,0,4],[0,-1,0,10]];
 cameras.push([planes,[x,5,z],i%2===0?0:260*rng()+50]);
}
let oldCalls=0,newCalls=0;
for(const c of cameras){
 const m=prior(part,...c),baseline=flatten(part,m),n=optimized(part,...c);
 assert.equal(baseline.length%3,0);assert.deepEqual(flatten(part,n),baseline);
 oldCalls+=m;newCalls+=n;
}
assert.ok(oldCalls>newCalls,JSON.stringify({oldCalls,newCalls}));
const zero={tiles:[],starts:new Int32Array(0),counts:new Int32Array(0)};
assert.equal(optimized(zero,undefined,undefined,0),0);
console.log('PASS tile culling preserves order and every submitted vertex across '+cameras.length+' views, including gaps and optional shadow focus',{oldCalls,newCalls});
for(let j=0;j<3;j++)for(const x of [prior,optimized]){
 let n=0;const t=performance.now();
 for(let i=0;i<120;i++)for(const c of cameras)n+=x(part,...c);
 console.log(x.name,Math.round((performance.now()-t)*100)/100,'ms',n);
}
