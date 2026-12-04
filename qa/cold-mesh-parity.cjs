const fs=require('node:fs'),a=require('node:assert/strict'),crypto=require('node:crypto');
const read=(path,chunked)=>{
 const src=fs.readFileSync(path,'utf8'),s=src.indexOf('  function canPackStaticVertices('),e=src.indexOf('  // Meshes and surface maps',s);
 const ledger=new Map();let current,vao,calls=[];
 const gl={BYTE:5,UNSIGNED_BYTE:6,FLOAT:3,ARRAY_BUFFER:2,STATIC_DRAW:1,TRIANGLES:4,
   createVertexArray:()=>({}),createBuffer:()=>({}),
   bindVertexArray:v=>vao=v,bindBuffer:(_,v)=>current=v,bufferData(_,n){ledger.set(current,new Uint8Array(n));},
   bufferSubData(_,at,v){calls.push([at,v.byteLength]);ledger.get(current).set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength),at);},
   enableVertexAttribArray(){},vertexAttribPointer(){}};
 const {MeshData}=new Function('gl',src.slice(s,e)+';return {MeshData};')(gl);
 function emit(textured,packed,deferred,giant){
  calls=[];
  const m=new MeshData(textured);
  if(giant)for(let i=0;i<13000;i++)for(let v=0;v<3;v++)
   m.vertex([.1+v*.03,i*.00001,.2+v*.04],[-.374,.6,.2],[.21,.7,.31],[i*.00001,.3]);
  for(let i=0;i<20200;i++)for(let v=0;v<3;v++)
   m.vertex([(-11+i%31)*6.13+v*.013,2.9+i*.000031,(-4+i%76)*8.31+v*.24],
    [-.374+((i+v)%8)*.19,.41,.2],[.21,.7,.31+i*.000002],[i*.0000103,.3+v*.07]);
  for(const c of [-9e5,9e5])for(let v=0;v<3;v++)m.vertex([c+v*.19,12.2,c/1.2+v*.27],[.12,.98,.28],[.43,.82,.64],undefined);
  const p=m.uploadTiles(8,deferred,packed),bytes=deferred?new Uint8Array(p.pending.buffer):ledger.get(p.buffer);
  if(chunked&&!deferred) {
    let next=0;
    for(const [offset,count] of calls){a.equal(offset,next);next+=count;}
    a.equal(next,bytes.byteLength);
  }
  return {mesh:{tiles:p.tiles,stride:p.wireStride,compact:p.compact,hash:crypto.createHash('sha256').update(bytes).digest('hex'),bytes:bytes.byteLength},calls:calls.length};
 }
 return [emit(false,false,false,false),emit(true,true,false,true),emit(true,false,true,false),emit(false,true,false,false),emit(true,false,false,true)];
};
const [before,after]=process.argv.slice(2),x=read(before,false),y=read(after,true);
for(let i=0;i<x.length;i++){
 a.deepEqual(x[i].mesh,y[i].mesh);
 a.equal(y[i].calls,x[i].calls);
}
console.log('PASS exact mesh bytes and all tile bounds in five layouts, including >1 MB tile and deferred GPU',x.map((v,i)=>[v.calls,y[i].calls]));
