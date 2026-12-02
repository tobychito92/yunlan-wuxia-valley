// Extract the editable base-game garments for the Blender armature build.
const fs = require('node:fs');
const assert = require('node:assert/strict');

const [, , page='index.html', output='/tmp/yunlan-base-mesh.json']=process.argv;
const game = fs.readFileSync(page,'utf8').split('<script>',2)[1].split('</script>',1)[0];
const marker='  const contactShadowSegments = 16;';
const names = {
  body:'heroBody', cape:'cape', sleeve:'sleeve', leg:'leg', hand:'armSkin'
};
assert.ok(game.includes(marker));
const fields=Object.entries(names).map(([key,name])=>key+':'+name).join(',');
const source=game.replace(marker,'  capture({'+fields+'});return;\n'+marker);
const canvas={width:900,height:620,clientWidth:900,clientHeight:620};
const constants=new Map();
const gl=new Proxy({}, {get(_,key) {
  if(key==='getParameter') return () => 4096;
  if(key==='getShaderParameter'||key==='getProgramParameter') return () => true;
  if(key==='getShaderInfoLog'||key==='getProgramInfoLog') return () => '';
  if(key==='checkFramebufferStatus') return () => gl.FRAMEBUFFER_COMPLETE;
  if(key.toUpperCase()===key) {
    if(!constants.has(key)) constants.set(key,constants.size+1);
    return constants.get(key);
  }
  return () => ({});
}});
const ctx=new Proxy({}, {get(_,key){
  if(key==='getImageData'||key==='createImageData') return (a,b,c,d)=>({data:new Uint8ClampedArray((c??a)*(d??b)*4)});
  if(key==='measureText') return ()=>({width:48});
  if(key.includes('Gradient')) return ()=>({addColorStop(){}});
  return ()=>{};
}});
const element=()=>({...canvas,style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},
  getContext(type){return type==='webgl2'?gl:ctx;},addEventListener(){},setAttribute(){},appendChild(){}});
const document={readyState:'complete',body:element(),getElementById:element,createElement:element};
let didCapture=false;
function capture(meshes) {
  didCapture=true;
  const compact=Object.fromEntries(Object.entries(meshes).map(([key,value])=>[key,{stride:value.stride,vertices:value.vertices}]));
  fs.writeFileSync(output,JSON.stringify(compact));
  for(const [name,mesh] of Object.entries(compact)) console.log(name,mesh.vertices.length/mesh.stride);
}

const env={document,window:element(),navigator:{maxTouchPoints:0},innerWidth:900,devicePixelRatio:1,
  matchMedia:()=>({matches:false}),performance:{now:()=>0},localStorage:{getItem:()=>null},capture};
new Function(...Object.keys(env),source)(...Object.values(env));
assert.ok(didCapture,'game did not reach CPU hero mesh capture');
