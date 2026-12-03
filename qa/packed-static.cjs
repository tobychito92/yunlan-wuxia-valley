const fs=require('node:fs'),assert=require('node:assert/strict');
const input=fs.readFileSync(process.argv[2]||'index.html','utf8');
const s=input.indexOf('  function canPackStaticVertices('),e=input.indexOf('  // Meshes and surface maps',s);
assert.ok(s>0&&e>s);
const ledger=new Map(),attrib=[];
let current,vao,seq=0;
const gl={BYTE:5,UNSIGNED_BYTE:6,FLOAT:3,ARRAY_BUFFER:2,STATIC_DRAW:1,TRIANGLES:4,
  createVertexArray:()=>({v:++seq}),createBuffer:()=>({b:++seq}),
  bindVertexArray:v=>vao=v,bindBuffer:(_,v)=>current=v,
  bufferData(_,n){ledger.set(current,new Uint8Array(n));},
  bufferSubData(_,off,data){ledger.get(current).set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),off);},
  enableVertexAttribArray(){},vertexAttribPointer(...args){attrib.push([vao,...args]);}
};
const lib=new Function('gl',input.slice(s,e)+';return {MeshData,canPackStaticVertices,packStaticVertices};')(gl);
const emit=(textured,compact,bad=false)=>{
  const mesh=new lib.MeshData(textured);
  for(const d of [-8.3,0,11.6]) for(let i=0;i<3;i++){
    const p=[d*.31+i*.1,i/5+1,d+i*.3],n=[-.61+i*.18,-.5+i*.23,.958-i*.27],c=[.35+i*.20,bad?1.12:.97-i*.31,.12+i*.20];
    mesh.vertex(p,n,c,[.401+i*.2,.207+i*.28]);
  }
  return mesh.uploadTiles(6,false,compact);
};
for(const tex of [false,true]){
  const native=emit(tex,false),compact=emit(tex,true),fallback=emit(tex,true,true);
  assert.equal(compact.compact,true);assert.equal(fallback.compact,false);
  assert.equal(compact.wireStride,tex?28:20);assert.equal(native.wireStride,tex?44:36);
  assert.deepEqual(native.tiles,compact.tiles);
  const a=ledger.get(native.buffer),b=ledger.get(compact.buffer),pa=new DataView(a.buffer),pb=new DataView(b.buffer);
  assert.ok(b.byteLength<a.byteLength*.67);
  for(let i=0;i<a.byteLength/native.wireStride;i++){
    const x=i*native.wireStride,z=i*compact.wireStride;
    for(let k=0;k<3;k++){
      assert.equal(pa.getFloat32(x+4*k,true),pb.getFloat32(z+4*k,true));
      assert.ok(Math.abs(pa.getFloat32(x+12+4*k,true)-pb.getInt8(z+12+k)/127)<=.0040);
      assert.ok(Math.abs(pa.getFloat32(x+24+4*k,true)-pb.getUint8(z+16+k)/255)<=.0020);
    }
    if(tex)for(let k=0;k<2;k++)assert.equal(pa.getFloat32(x+36+4*k,true),pb.getFloat32(z+20+4*k,true));
  }
  const decl=attrib.filter(v=>v[0]===compact.vao).map(v=>v.slice(1));
  assert.deepEqual(decl[1],[1,3,gl.BYTE,true,compact.wireStride,12]);
  assert.deepEqual(decl[2],[2,3,gl.UNSIGNED_BYTE,true,compact.wireStride,16]);
}
console.log('PASS packed static layouts preserve exact positions, UV, tile boundaries and rounded colors/normals; safe all-float fallback');
