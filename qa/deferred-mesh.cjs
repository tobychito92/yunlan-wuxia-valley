const fs=require('node:fs'),assert=require('node:assert/strict');
const script=fs.readFileSync(process.argv[2]||'index.html','utf8');
const a=script.indexOf('  class MeshData');
const b=script.indexOf('  // Meshes and surface maps',a);
const c=script.indexOf('  function realizeDistrictBuffer(');
const d=script.indexOf('  let viewPlanes, viewEye;',c);
assert.ok(a>0&&b>a&&c>b&&d>c);
const allocations=new Map(),writes=[],draws=[],attributes=[];
let active,vao,seq=0;
const gl={STATIC_DRAW:1,ARRAY_BUFFER:2,FLOAT:3,TRIANGLES:4,
  createVertexArray:()=>({v:++seq}),createBuffer:()=>({b:++seq}),
  bindVertexArray:v=>vao=v,bindBuffer:(_,v)=>active=v,
  bufferData(_,what){
    const alloc=typeof what==='number'?new Uint8Array(what):new Uint8Array(what.buffer,what.byteOffset,what.byteLength).slice();
    allocations.set(active,alloc);writes.push(['allocate',alloc.length]);
  },
  bufferSubData(_,offset,what){allocations.get(active).set(new Uint8Array(what.buffer,what.byteOffset,what.byteLength),offset);writes.push(['sub',what.byteLength]);},
  enableVertexAttribArray(){},vertexAttribPointer(...args){attributes.push([vao,...args]);},
  drawArrays(_,first,count){draws.push([vao,first,count]);}
};
const code=script.slice(a,b)+script.slice(c,d)+';return {MeshData,realizeDistrictBuffer,drawMesh};';
const lib=new Function('gl','multiDraw',code)(gl,null);
function make(textured,delay){
  const m=new lib.MeshData(textured);
  for(const z of [-9,4,17]){
    m.tri([0,0,z],[.7,0,z],[0,.8,z+.14],[.12,.3,.7],[0,0,1]);
  }
  return m.uploadTiles(8,delay);
}
for(const textured of [false,true]){
  const eager=make(textured,false),write0=writes.length;
  const deferred=make(textured,true);
  assert.equal(writes.length,write0);
  assert.equal(deferred.vao,null);assert.equal(deferred.buffer,null);
  assert.deepEqual(deferred.tiles,eager.tiles);
  assert.deepEqual(new Uint8Array(deferred.pending.buffer),allocations.get(eager.buffer));
  lib.drawMesh(deferred,null,[0,0,100],1);
  assert.equal(writes.length,write0,'culled mesh may not allocate');
  const draw0=draws.length;
  lib.drawMesh(deferred,null,[0,0,4],4);
  const got=draws.slice(draw0).map(([,first,count])=>[first,count]);
  assert.ok(deferred.vao&&deferred.buffer);
  assert.equal(deferred.pending,null);
  assert.equal(writes.length,write0+1);
  assert.deepEqual(allocations.get(deferred.buffer),allocations.get(eager.buffer));
  assert.deepEqual(attributes.filter(v=>v[0]===deferred.vao).map(v=>v.slice(1)),attributes.filter(v=>v[0]===eager.vao).map(v=>v.slice(1)));
  const draw1=draws.length;
  lib.drawMesh(eager,null,[0,0,4],4);
  assert.deepEqual(draws.slice(draw1).map(([,first,count])=>[first,count]),got);
  lib.drawMesh(deferred,null,[0,0,4],4);
  assert.equal(writes.length,write0+1,'repeat draw cannot reallocate');
}
console.log('PASS deferred tiles byte-identical, matching attributes/orders/frustum selection; no cold allocation, realized once only when visible');
