const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync(process.argv[2]??'index.html','utf8');
const lo=html.indexOf('  function decodeAssetBase64('),hi=html.indexOf('  const packedBlenderMeshes',lo);
assert.ok(lo>=0&&hi>lo);
const body=html.slice(lo,hi),get=encode=>new Function('Uint8Array','atob',body+';return decodeAssetBase64;')(encode,atob);
class Fallback extends Uint8Array { static fromBase64=undefined; }
const normal=get(Uint8Array),fallback=get(Fallback),hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const assets=[...html.matchAll(/\bconst (indigoTravelerGLB|yunlanTravelerGLB|nightscaleHandGLB|nightscaleBackGLB)='([^']+)'/g)].map(m=>[m[1],m[2]]);
const mesh=html.match(/const blenderAssets = \{"meshes":(\{[^}]+\})/);
assert.ok(mesh);
for(const [k,v] of Object.entries(JSON.parse(mesh[1])))assets.push([k,v]);
const output=[];
for(const [k,s] of assets){
 const baseline=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),a=normal(s),b=fallback(s);
 assert.equal(a.length,baseline.length);assert.equal(b.length,baseline.length);
 assert.equal(hash(a),hash(b));assert.equal(hash(a),hash(baseline));
 if(k.endsWith('GLB'))output.push([k,baseline.byteLength,hash(a)]);
}
assert.ok(assets.length>=12);
assert.equal(normal('MTIzNDU2').toString(),'49,50,51,52,53,54');
assert.deepEqual(Array.from(normal('MTIz\nNDU2')),Array.from(fallback('MTIz\nNDU2')));
console.log('PASS exact bytes for '+assets.length+' embedded character/weapon/Blender meshes using browser native and fallback paths',JSON.stringify(output));
