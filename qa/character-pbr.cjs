const assert = require('node:assert/strict');
const fs = require('node:fs');

const source=fs.readFileSync(process.argv[2]||'index.html','utf8');
const game=source.split('<script>',2)[1].split('</script>',1)[0];
for (const pattern of [
  /function loadCharacterGLB\(/,
  /uniform CharacterSkin\s*\{\s*mat4 uJointMatrices\[64\]/,
  /mr\.g\s*\*\s*uRoughness/,
  /mr\.b\s*\*\s*uMetallic/,
  /pow\(baseSample\.rgb,\s*vec3\(2\.2\)\)/,
  /dFdx\(vPbrPosition\)/,
  /window\.yunlanCharacters/,
  /pow\(aces\(color\),\s*vec3\(1\.?\s*\/\s*2\.2\)\)/
]) assert.ok(pattern.test(game), 'Missing renderer contract ' + pattern);
new Function(game);
console.log('PASS embedded WebGL2 PBR and GLSL source contracts');

// With YUNLAN_CHROME set, execute the production loader and renderer on a real WebGL2 context.
if(process.env.YUNLAN_CHROME) runGpu().catch(error=>{console.error(error);process.exitCode=1;});

async function runGpu() {
  const http=require('node:http');
  const {spawn}=require('node:child_process');
  const start=game.indexOf('  const characterVertex=');
  const end=game.indexOf('  function drawLandscape',start);
  assert.ok(start>=0&&end>start);
  const shadowStart=game.indexOf('  const sunShadowGLSL=');
  const shadowEnd=game.indexOf('  const fragmentSource',shadowStart);
  const targetStart=game.indexOf('  function renderTarget(');
  const targetEnd=game.indexOf('  function bindTexture(',targetStart);
  const fixture=`<!doctype html><canvas width="64" height="64"></canvas><script>
    const gl=document.querySelector('canvas').getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});
    const identity=Float32Array.from([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
    const night=0,lanternLocations=new Float32Array(16),player={swordDrawn:1};
    let worldTime=0, lockedEnemy=null, rainAmount=0, lighting={matrix:identity,target:null};
    const inspectView={active:false},combat={guard:false};
    const adventure={rpg:{equipped:{weapon:'riverBlade'}}};
    function model(x,y,z,yaw=0,pitch=0,roll=0){
      const rx=Float32Array.from([1,0,0,0,0,Math.cos(pitch),Math.sin(pitch),0,0,-Math.sin(pitch),Math.cos(pitch),0,0,0,0,1]);
      const rz=Float32Array.from([Math.cos(roll),Math.sin(roll),0,0,-Math.sin(roll),Math.cos(roll),0,0,0,0,1,0,x,y,z,1]);
      return multiply(rz,rx);
    }
    const sunDirection=Float32Array.from([.48,.36,.8]);
    function multiply(a,b) {
      const m=new Float32Array(16);
      for(let i=0;i<4;i++) for(let j=0;j<4;j++) for(let k=0;k<4;k++) m[i*4+j]+=a[k*4+j]*b[i*4+k];
      return m;
    }
    function program(vertex,fragment,varyings) {
      const p=gl.createProgram();
      for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader=gl.createShader(kind);
        gl.shaderSource(shader,source); gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p,shader);
      }
      if(varyings) gl.transformFeedbackVaryings(p,varyings,gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    const uniforms=(p,names)=>Object.fromEntries(names.split(' ').map(name=>[name,gl.getUniformLocation(p,'u'+name)]));
    function bindTexture(unit,texture) {gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);}
    window.onerror=message=>window.result={error:String(message)};
    ${game.slice(targetStart,targetEnd)}
    ${shadowStart<0?'':game.slice(shadowStart,shadowEnd)}
    ${game.slice(start,end)}
    (${gpuChecks.toString()})().then(checks=>window.result={checks}).catch(error=>window.result={error:error.stack||String(error)});
  </script>`;
  const server=http.createServer((request,response)=>{
    response.writeHead(200,{'content-type':'text/html;charset=utf-8'});
    response.end(fixture);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const chrome=spawn(process.env.YUNLAN_CHROME,[
    '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--remote-debugging-pipe','--disable-background-networking'
  ],{stdio:['ignore','ignore','ignore','pipe','pipe']});
  let buffer='',sequence=0;
  const pending=new Map();
  chrome.stdio[4].on('data',data=>{
    buffer+=data;
    let end;
    while((end=buffer.indexOf('\0'))>=0) {
      const packet=JSON.parse(buffer.slice(0,end));
      buffer=buffer.slice(end+1);
      const callback=pending.get(packet.id);
      if(callback) {pending.delete(packet.id);callback(packet);}
    }
  });
  function call(method,params={},sessionId) {
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      const timeout=setTimeout(()=>{pending.delete(id);reject(Error('Timed out: '+method));},20000);
      pending.set(id,packet=>{
        clearTimeout(timeout);
        if(packet.error) reject(Error(JSON.stringify(packet.error)));
        else resolve(packet.result);
      });
      chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
    });
  }
  try {
    const {targetId}=await call('Target.createTarget',{url:'about:blank'});
    const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
    const navigation=await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port},sessionId);
    assert.ok(!navigation.errorText,navigation.errorText);
    for(let i=0;i<100;i++) {
      const {result}=await call('Runtime.evaluate',{expression:'window.result',returnByValue:true},sessionId);
      if(result.value) {
        assert.ok(!result.value.error,result.value.error);
        for(const check of result.value.checks) console.log('PASS WebGL2',check);
        return;
      }
      await new Promise(resolve=>setTimeout(resolve,150));
    }
    throw Error('WebGL2 fixture did not complete');
  } finally {
    chrome.kill('SIGKILL');
    server.close();
  }
}

async function gpuChecks() {
  const checks=[];
  function check(value,label) { if(!value) throw Error(label); }
  function close(actual,expected,label,epsilon=.0005) {
    check(expected.every((v,i)=>Math.abs(v-actual[i])<=epsilon),label+' '+JSON.stringify([...actual]));
  }
  function translated(x) {const m=new Float32Array(identity);m[12]=x;return m;}
  async function png(rgb) {
    const canvas=document.createElement('canvas');canvas.width=rgb.length/3;canvas.height=1;
    const ctx=canvas.getContext('2d');
    const image=ctx.createImageData(canvas.width,1);
    for(let i=0;i<canvas.width;i++) image.data.set([...rgb.slice(i*3,i*3+3),255],i*4);
    ctx.putImageData(image,0,0);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  }
  const images=await Promise.all([[150,113,72],[35,84,190],[255,235,0],[255,35,255],[0,0,0],[128,128,255],[210,25,25,25,210,25],[0,255,255],[255,40,0],[255,240,0]].map(png));
  function glb({baked=true,skin=true,material='dielectric',ao=false,normal=1,animated=false,transformed=false,textureTest=false,emissive=false,coat=null}={}) {
    const json={asset:{version:'2.0'},buffers:[{}],bufferViews:[],accessors:[],
      nodes:skin?[{mesh:0,skin:0},{name:'Chest',translation:[.2,0,0]},{name:'RightHand'}]:[{mesh:0}],
      scenes:[{nodes:skin?[0,1,2]:[0]}],scene:0,meshes:[{primitives:[]}]};
    const parts=[];
    let size=0;
    const push=bytes=>{
      const i=json.bufferViews.length;
      json.bufferViews.push({buffer:0,byteOffset:size,byteLength:bytes.byteLength});
      parts.push({bytes,offset:size});
      size=(size+bytes.byteLength+3)&~3;
      return i;
    };
    const accessor=(values,type,componentType,count,min,max)=>{
      const index=json.accessors.length;
      json.accessors.push({bufferView:push(new Uint8Array(values.buffer)),componentType,count,type,min,max});
      return index;
    };
    const attributes={
      POSITION:accessor(new Float32Array([-.8,-.8,0,.8,-.8,0,-.8,.8,0,.8,.8,0]),'VEC3',5126,4,[-.8,-.8,0],[.8,.8,0]),
      NORMAL:accessor(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),'VEC3',5126,4),
      TEXCOORD_0:accessor(new Float32Array([0,0,1,0,0,1,1,1]),'VEC2',5126,4)
    };
    if(transformed) attributes.TEXCOORD_1=accessor(new Float32Array([.5,0,1,0,.5,1,1,1]),'VEC2',5126,4);
    if(baked) attributes.TANGENT=accessor(new Float32Array([1,0,0,1,1,0,0,1,1,0,0,1,1,0,0,1]),'VEC4',5126,4);
    if(skin) {
      attributes.JOINTS_0=accessor(new Uint8Array(16),'VEC4',5121,4);
      attributes.WEIGHTS_0=accessor(new Float32Array([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0]),'VEC4',5126,4);
      json.skins=[{joints:[2],inverseBindMatrices:accessor(identity,'MAT4',5126,1)}];
    }
    if(animated) {
      const keys=accessor(new Float32Array([0,2]),'SCALAR',5126,2,[0],[2]);
      const clip=(name,path,interpolation,values,type,count)=>({
        name,samplers:[{input:keys,output:accessor(new Float32Array(values),type,5126,count),interpolation}],
        channels:[{sampler:0,target:{node:2,path}}]
      });
      json.animations=[
        clip('Idle','translation','LINEAR',[0,0,0,1,0,0],'VEC3',2),
        clip('Run','scale','STEP',[1,1,1,2,2,2],'VEC3',2),
        clip('Sword','translation','CUBICSPLINE',[0,0,0,0,0,0,2,0,0, 0,0,0,2,0,0,0,0,0],'VEC3',6),
        clip('Turn','rotation','LINEAR',[0,0,0,1,0,0,-Math.SQRT1_2,-Math.SQRT1_2],'VEC4',2)
      ];
    }
    const indices=accessor(new Uint16Array([0,1,2,2,1,3]),'SCALAR',5123,6);
    json.meshes[0].primitives.push({attributes,indices,...(material==='fallback'?{}:{material:0})});
    if(material!=='fallback') {
      json.images=images.map(bytes=>({bufferView:push(bytes),mimeType:'image/png'}));
      json.textures=images.map((_,source)=>({source}));
      json.materials=[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:material==='metal'?3:2}},
        normalTexture:{index:normal},...(ao?{occlusionTexture:{index:4}}:{})}];
    }
    if(textureTest || transformed || emissive) {
      const material=json.materials[0];
      material.pbrMetallicRoughness.baseColorTexture={index:6};
      json.samplers=[{magFilter:9728,minFilter:9728}];
      json.textures[6].sampler=0;
      if(transformed) {
        json.extensionsUsed=json.extensionsRequired=['KHR_texture_transform'];
        material.pbrMetallicRoughness.baseColorTexture.extensions={KHR_texture_transform:{texCoord:1,scale:[.5,1],offset:[.02,0]}};
        material.normalTexture.extensions={KHR_texture_transform:{rotation:Math.PI/2}};
      }
      if(emissive) {
        json.extensionsUsed=json.extensionsRequired=['KHR_materials_emissive_strength'];
        material.emissiveFactor=[.12,.04,.02];
        material.extensions={KHR_materials_emissive_strength:{emissiveStrength:3}};
      }
    }
    if(coat) {
      json.extensionsUsed=json.extensionsRequired=['KHR_materials_clearcoat'];
      const material=json.materials[0];
      material.pbrMetallicRoughness={baseColorFactor:[.018,.027,.029,1],metallicFactor:0,roughnessFactor:.92};
      delete material.normalTexture;
      material.extensions={KHR_materials_clearcoat:{
        clearcoatFactor:1, clearcoatRoughnessFactor:1, clearcoatTexture:{index:coat==='masked'?7:8},
        clearcoatRoughnessTexture:{index:coat==='rough'?9:8},
        ...(coat==='bent'?{clearcoatNormalTexture:{index:1}}:{})
      }};
    }
    json.buffers[0].byteLength=size;
    const data=new TextEncoder().encode(JSON.stringify(json));
    const jsonSize=(data.length+3)&~3;
    const binary=new ArrayBuffer(28+jsonSize+size);
    const view=new DataView(binary),bytes=new Uint8Array(binary);
    for(const [offset,value] of [[0,0x46546c67],[4,2],[8,binary.byteLength],[12,jsonSize],[16,0x4e4f534a],
      [20+jsonSize,size],[24+jsonSize,0x004e4942]]) view.setUint32(offset,value,true);
    bytes.fill(32,20,20+jsonSize);
    bytes.set(data,20);
    for(const part of parts) bytes.set(part.bytes,28+jsonSize+part.offset);
    return binary;
  }
  const api=window.yunlanCharacters;
  const assets=await Promise.all([
    api.load(glb()),api.load(glb({baked:false})),api.load(glb({material:'metal'})),
    api.load(glb({ao:true})),api.load(glb({normal:5})),api.load(glb({skin:false,material:'fallback'}))
  ]);
  const [hero,derivative,metal,occluded,flat,weapon]=assets;
  const equivalentBinary=glb(),jsonSize=new DataView(equivalentBinary).getUint32(12,true);
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(equivalentBinary,20,jsonSize)));
  json.buffers[0].uri='data:application/octet-stream;base64,'+btoa(String.fromCharCode(...new Uint8Array(equivalentBinary,28+jsonSize)));
  const jsonAsset=await api.load(new Blob([JSON.stringify(json)],{type:'model/gltf+json'}));
  assets.push(jsonAsset);
  const sample=()=>{const pixel=new Uint8Array(4);gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return pixel;};
  function clear(linear=false) {
    characterView={matrix:identity,eye:[0,0,6],mirrored:false,linear};
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    beginCharacterPass();
  }
  function render(asset,pose,linear) {clear(linear);drawCharacterAsset(asset,identity,pose);return sample();}
  const baked=render(hero),fallback=render(derivative);
  close(render(jsonAsset),baked,'glTF JSON data URI render differs from GLB',1);
  check(baked[3]===255&&baked[0]>20,'textured GLB did not draw');
  close(fallback,baked,'derivative and authored TBN disagree',3);
  check(Math.abs(render(flat)[0]-baked[0])>3,'normal texture had no effect');
  const metalPixel=render(metal);
  check(Array.from(metalPixel).slice(0,3).some((v,i)=>Math.abs(v-baked[i])>=4),
    'metallic/roughness map had no effect '+[...baked]+' vs '+[...metalPixel]);
  check(render(occluded)[0]<baked[0]-4,'AO red channel had no effect');
  check(render(weapon)[3]===255,'fallback textures did not draw untextured GLB');
  const linear=render(hero,undefined,true);
  const encode=value=>{const c=value/255;return Math.round(Math.pow(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),1/2.2)*255);};
  close(baked,Array.from(linear).slice(0,3).map(encode),'direct ACES/gamma disagrees with linear scene values',3);
  checks.push('GLB maps and fallback textures, both TBN paths, linear output and ACES/sRGB');

  const [atlasOriginal,atlasShifted,litSign]=await Promise.all([
    api.load(glb({textureTest:true})),
    api.load(glb({textureTest:true,transformed:true})),
    api.load(glb({textureTest:true,emissive:true}))
  ]);
  assets.push(atlasOriginal,atlasShifted,litSign);
  const green=render(atlasOriginal);
  const red=render(atlasShifted);
  check(red[0]>red[1]+20 && green[1]>green[0]+20,'texture atlas transform must select the red cell');
  check(atlasShifted.meshes[0].primitives[0].material.uvSets[0]===1,'extension texCoord overrides core UV set');
  check(!gl.getUniform(characterProgram,cu.HasTangent),'rotated normal texture must rebuild its tangent frame');
  const emissivePixel=render(litSign);
  check(emissivePixel[0]>green[0]+30,'emissive strength raises linear light output');
  checks.push('required glTF texture transform, UV1 override, rotated normal tangent frame and emissive strength');

  const coated=await Promise.all(['masked','sharp','rough','bent'].map(coat=>api.load(glb({coat}))));
  assets.push(...coated);
  const [maskedCoat,sharpCoat,roughCoat,bentCoat]=coated.map(asset=>render(asset));
  const pixelDelta=(a,b)=>[0,1,2].reduce((sum,i)=>sum+Math.abs(a[i]-b[i]),0);
  check(pixelDelta(maskedCoat,sharpCoat)>9,'clearcoat R controls coverage');
  check(pixelDelta(sharpCoat,roughCoat)>5,'clearcoat roughness G changes the reflection');
  check(pixelDelta(sharpCoat,bentCoat)>5,'clearcoat normal changes the reflection independently');
  checks.push('glTF clearcoat mask, independent roughness and surface normal');

  rainAmount=1;
  const rainPixel=render(hero);
  check(rainPixel[3]===255,'rain does not alter opacity');
  check(pixelDelta(rainPixel,baked)>10,'lighting did not react to rain');
  rainAmount=0;
  close(render(hero),baked,'rain leaves no stale draw state');
  checks.push('rain-driven surface lighting and dry-state recovery');

  const shadowTarget=renderTarget(64,64,true);
  check(shadowTarget,'character depth texture allocation');
  const visibilityProgram=program(
    '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}',
    '#version 300 es\nprecision highp float; uniform sampler2D uDepth; out vec4 color;'+sunShadowGLSL+
    'void main(){float v=sampleSunShadow(uDepth,vec3(gl_FragCoord.xy/vec2(64.),.65),.001,1.);color=vec4(v,v,v,1.);}');
  const screenVao=gl.createVertexArray();
  function heroSilhouette(pose) {
    beginCharacterDepth(shadowTarget,identity);
    drawCharacterAsset(hero,identity,pose);
    endCharacterDepth();
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(visibilityProgram);gl.bindVertexArray(screenVao);
    bindTexture(0,shadowTarget.texture);
    gl.uniform1i(gl.getUniformLocation(visibilityProgram,'uDepth'),0);
    gl.viewport(0,0,64,64);gl.drawArrays(gl.TRIANGLES,0,3);
    return sample()[0];
  }
  check(heroSilhouette(buildCharacterPose(hero))===0,'skinned mesh writes sun shadow depth');
  check(heroSilhouette(buildCharacterPose(hero,{2:translated(3)}))===255,'moving the joint moves the projected shadow');
  heroSilhouette(buildCharacterPose(hero));
  const sunlitFlat=render(flat);
  lighting={matrix:new Float32Array(identity),target:shadowTarget};
  lighting.matrix[14]=.5;
  const shadedFlat=render(flat);
  check(shadedFlat[0]<sunlitFlat[0]-5,'PBR receives environment shadow: '+[...sunlitFlat]+' vs '+[...shadedFlat]);
  lighting.target=null;
  bindTexture(0,null);
  releaseTarget(shadowTarget);
  gl.deleteVertexArray(screenVao);gl.deleteProgram(visibilityProgram);
  checks.push('skinned sun shadow depth and character shadow reception');

  const posed=buildCharacterPose(hero,{2:translated(3)});
  check(render(hero,posed)[3]===0,'joint translation did not move the GPU-skinned surface');
  api.setHero(hero);api.setHeroPose({2:translated(.4)});api.setWeapon('hand',weapon,translated(.13));
  clear();drawImportedHero(identity);
  close(api.socketMatrix('back').slice(12,15),[.2,0,0],'Chest socket');
  close(api.socketMatrix('hand').slice(12,15),[.4,0,0],'RightHand socket');
  close(gl.getUniform(characterProgram,cu.Model).slice(12,15),[.53,0,0],'weapon model matrix');
  checks.push('skinned silhouette, Chest/RightHand world sockets and weapon offset');

  const animated=await api.load(glb({animated:true}));
  assets.push(animated);
  check(animated.clips?.length===4,'GLB animation clips missing');
  const matrixAt=(i,t)=>characterGLBNodeMatrix(sampleCharacterClip(animated,animated.clips[i],t).get(2));
  close(matrixAt(0,1).slice(12,15),[.5,0,0],'linear translation');
  close(matrixAt(1,1).slice(0,3),[1,0,0],'step scale');
  close(matrixAt(1,2).slice(0,3),[2,0,0],'step endpoint');
  close(matrixAt(2,1).slice(12,15),[1.5,0,0],'cubic tangent scaled by key interval');
  close(matrixAt(3,1).slice(0,3),[Math.SQRT1_2,Math.SQRT1_2,0],'quaternion shortest arc');
  Object.assign(player,{grounded:true,pace:0,attackTimer:0});
  api.setHero(animated,{fadeSeconds:0});
  stepImportedHeroAnimation(1);
  clear();drawImportedHero(identity);
  close(api.socketMatrix('hand').slice(12,15),[.5,0,0],'idle clip reaches rendered socket');
  Object.assign(player,{attackTimer:.25,attackDur:.5,attackStyle:'sword'});
  stepImportedHeroAnimation(.01);
  clear();drawImportedHero(identity);
  close(api.socketMatrix('hand').slice(12,15),[1.5,0,0],'attack animation follows gameplay timer');
  api.setHeroPose({2:translated(.9)});
  clear();drawImportedHero(identity);
  close(api.socketMatrix('hand').slice(12,15),[.9,0,0],'manual local pose overrides clip');
  api.setHero(animated,{fadeSeconds:.2,clips:{attack:'Sword'}});
  Object.assign(player,{attackTimer:0,pace:0});
  stepImportedHeroAnimation(.2);
  stepImportedHeroAnimation(.8);
  Object.assign(player,{attackTimer:.25,attackDur:.5,attackStyle:'other'});
  stepImportedHeroAnimation(.1);
  clear();drawImportedHero(identity);
  close(api.socketMatrix('hand').slice(12,15),[1,0,0],'crossfade and custom clip mapping');
  clear();drawImportedHero(identity);
  close(api.socketMatrix('hand').slice(12,15),[1,0,0],'drawing a second view advanced animation time');
  stepImportedHeroAnimation(.1);
  clear();drawImportedHero(identity);
  close(api.socketMatrix('hand').slice(12,15),[1.5,0,0],'crossfade endpoint');
  checks.push('STEP/LINEAR/CUBICSPLINE animation, shortest-arc rotation, timed combat and animated weapon socket');

  api.setHero(null);api.setWeapon('hand',null);
  const signature=await loadNightscaleWeapons();
  const scabbardNode=signature.back.nodeByName.get('Scabbard');
  check(signature.hand.meshes[0].primitives.length>=5 && scabbardNode!==undefined,'blade and empty scabbard asset nodes');
  check(signature.back.meshes[signature.back.nodes[scabbardNode].mesh].primitives.length>=3,'empty scabbard material groups');
  close(signature.emptyBack.sceneNodes,[scabbardNode],'empty scabbard excludes the sword grip');
  adventure.rpg.equipped.weapon='tideNightSword';
  for(const slot of ['hand','back']) {
    weaponSockets[slot]=identity;
    clear();
    check(renderEquippedSocketWeapon(slot),'earned sword missing from '+slot);
    const frame=new Uint8Array(64*64*4);
    gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,frame);
    check(frame.some((v,i)=>i%4===3 && v>0),'signature weapon drew no pixels in '+slot);
  }
  weaponSockets.back=identity;
  clear();
  check(renderNightscaleEmptyScabbard(),'drawn Nightscale leaves its scabbard equipped');
  const origin=gl.getUniform(characterProgram,cu.Model)[12];
  weaponSockets.back=translated(.25);
  clear();
  renderNightscaleEmptyScabbard();
  close(gl.getUniform(characterProgram,cu.Model).slice(12,13),[origin+.25],'empty scabbard follows back socket');
  adventure.rpg.equipped.weapon='riverBlade';
  check(!renderEquippedSocketWeapon('hand'),'signature sword remained after gear swap');
  checks.push('Blender-authored 墨鱗劍 and scabbard, runtime equipment selection and both attachment slots');

  const traveler=await loadIndigoTraveler();
  const travelerAsset=traveler.asset;
  assets.push(travelerAsset);
  check(travelerAsset.skins[0].joints.length>=15,'Blender indigo garment uses skin weights');
  check(traveler.actions.has('ready')&&traveler.actions.has('run')&&traveler.actions.has('sword3'),'Blender actions load by name');
  const handNode=travelerAsset.nodeByName.get('RightHand');
  function travelerHand(name,time) {
    const clip=traveler.actions.get(name);
    const pose=new Map();
    for(const [node,trs] of sampleCharacterClip(travelerAsset,clip,time)) pose.set(node,characterGLBNodeMatrix(trs));
    return buildCharacterPose(travelerAsset,pose)[handNode];
  }
  const onscreen=identity.slice();onscreen[13]=-1.10;onscreen[0]=1.2;onscreen[5]=.75;
  clear();drawCharacterAsset(travelerAsset,onscreen);
  const rigFrame=new Uint8Array(64*64*4);
  gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,rigFrame);
  check(rigFrame.filter((value,i)=>i%4===3&&value>0).length>400,'Blender skinned garment renders with its authored vertex colors');
  const guarded=travelerHand('guard',.5), running=travelerHand('run',.2);
  check(Math.hypot(guarded[13]-running[13],guarded[14]-running[14])>.10,'Blender hand socket follows the different action clips');
  checks.push('embedded Blender indigo skin, thirteen clips and animated hand attachment');

  adventure.tide={looks:{rig:2},outfit:''};
  activeHeroRig();
  const fullTraveler=await yunlanTravelerLoad;
  check(activeHeroRig()===fullTraveler&&fullTraveler.fullBody,'default full-body traveler resolves');
  check(fullTraveler.asset.clips.length===27&&['GuardCatch','ParryCatch','HitReact'].every(name=>fullTraveler.asset.clips.some(clip=>clip.name===name)),'full-body traveler retains 24 clips and adds three distinct recoil or deflect poses');
  assets.push(fullTraveler.asset);
  for(const joint of ['Waist','Neck','LeftClavicle','RightClavicle','LeftCoat','RightCoat']) {
    check(findCharacterNode(fullTraveler.asset,joint)!==undefined,'fitted motion joint '+joint);
  }
  const walk=fullTraveler.actions.get('walk'), run=fullTraveler.actions.get('run');
  const hip=findCharacterNode(fullTraveler.asset,'Hips');
  const contact=sampleCharacterClip(fullTraveler.asset,run,0).get(hip).translation;
  const recoil=sampleCharacterClip(fullTraveler.asset,run,run.duration*.25).get(hip).translation;
  check(Math.hypot(...recoil.map((v,i)=>v-contact[i]))>.02,'baked hip rise and lateral shift');
  Object.assign(player,{pace:1,vx:7,vz:0,vy:0,grounded:true,attackTimer:0,dodgeTimer:0});
  stepImportedHeroAnimation(walk.duration*.33);
  check(fullTraveler.playing===walk,'normal movement uses Walk even when the legacy pace has saturated');
  const walkPhase=fullTraveler.time/walk.duration;
  player.vx=22;
  stepImportedHeroAnimation(0);
  check(fullTraveler.playing===run,'sprinting uses Run');
  check(Math.abs(fullTraveler.time/run.duration-walkPhase)<.0001,'walk-run transition preserves foot phase');
  check(fullTraveler.fadeLocomotion?.clip===walk,'walk-run fade should keep the outgoing gait moving');
  const previousTime=fullTraveler.fadeLocomotion.time;
  stepImportedHeroAnimation(.032);
  check(fullTraveler.fadeLocomotion.time>previousTime,'outgoing walk keeps passing time during crossfade');
  stepImportedHeroAnimation(.14);
  check(!fullTraveler.fadeLocomotion,'walk fade releases its source when done');
  player.vx=7;stepImportedHeroAnimation(.015);
  check(fullTraveler.playing===walk&&fullTraveler.fadeLocomotion?.clip===run,'run-to-walk also advances the old cycle');
  const beforeJump=Array.from(fullTraveler.pose.get(hip).translation);


  player.grounded=false;player.vy=8;
  stepImportedHeroAnimation(0);
  close(Array.from(fullTraveler.pose.get(hip).translation),beforeJump,'interruption starts from the actual displayed blend');
  checks.push('live matching gait cycles blend across sprinting and rebase across a jump');
  stepImportedHeroAnimation(.18);
  check(!fullTraveler.fadeLocomotion,'jump never keeps a stale walking fade');
  const launch=fullTraveler.pose.get(hip).translation;
  player.vy=0;
  stepImportedHeroAnimation(.18);
  const apex=fullTraveler.pose.get(hip).translation;
  check(Math.hypot(...apex.map((v,i)=>v-launch[i]))>.015,'jump selects a different pose at apex');
  Object.assign(player,{grounded:true,vx:0,vz:0,vy:0,pace:0,heroLandTime:.30});
  stepImportedHeroAnimation(.016);
  check(fullTraveler.playing?.name.toLowerCase()==='land','grounded contact selects the Blender recoil instead of snapping to idle');
  const compression=sampleCharacterClip(fullTraveler.asset,fullTraveler.playing,.085).get(hip).translation;
  const recovery=sampleCharacterClip(fullTraveler.asset,fullTraveler.playing,.29).get(hip).translation;
  check(Math.hypot(...compression.map((v,i)=>v-recovery[i]))>.075,'animated hip compression and recovery');
  player.grounded=false;player.vy=8;
  stepImportedHeroAnimation(.016);
  check(fullTraveler.playing===fullTraveler.actions.get('jump'),'immediate re-jump takes visual priority');
  player.heroLandTime=0;
  checks.push('ground contact recoil and immediate re-jump priority');
  Object.assign(player,{pace:1,x:0,z:0,facing:-Math.PI*.5,vx:7,vz:0,vy:0,grounded:true});
  lockedEnemy={x:0,z:-5};
  stepImportedHeroAnimation(.07);
  check(fullTraveler.playing===fullTraveler.actions.get('straferight'),'lock uses target heading before camera step');
  player.vx=0; player.vz=7;
  stepImportedHeroAnimation(.07);
  check(fullTraveler.playing===fullTraveler.actions.get('retreat'),'locked backward movement never plays a forward walk');
  lockedEnemy=null;
  Object.assign(player,{dodgeTimer:.14,dodgeLean:-1});
  stepImportedHeroAnimation(.05);
  check(fullTraveler.playing===fullTraveler.actions.get('dodgeleft'),'left dodge selects the left lean');
  player.dodgeLean=1;
  stepImportedHeroAnimation(.05);
  check(fullTraveler.playing===fullTraveler.actions.get('dodgeright'),'right dodge selects the right lean');
  player.dodgeLean=0;
  stepImportedHeroAnimation(.05);
  check(fullTraveler.playing===fullTraveler.actions.get('dodge'),'straight dodge retains original action');
  Object.assign(player,{dodgeTimer:0,pace:0,vx:0,vz:0,vy:0,grounded:true});
  checks.push('new Blender joints, hip translation, velocity-aware gait, phase-preserving transition and jump apex');
  checks.push('locked-on sidestep and retreat dispatch use actual target heading');

  Object.assign(player,{grounded:true,attackStyle:'spear',attackDur:.39,attackTimer:.24,heavyCut:false,combo:1});
  stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='spear','a light polearm attack needs a dedicated thrust');
  player.combo=3;
  stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='spearsweep','polearm chain finisher needs a sweeping clip');
  Object.assign(player,{combo:1,heavyCut:true,attackDur:.83,attackTimer:.46});
  stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='spear','heavy polearm preserves the existing retreat-then-thrust move');
  Object.assign(player,{attackStyle:'sword',heavyCut:false,combo:2,attackDur:.28,attackTimer:.17});
  stepImportedHeroAnimation(.06);
  check(fullTraveler.playing===fullTraveler.actions.get('sword2'),'straight sword animation is unchanged');
  player.attackTimer=0;
  checks.push('thrust, sweeping finisher, heavy polearm and original sword dispatch');

  Object.assign(player,{sabre:true,grounded:true,attackStyle:'sword',attackDur:.28,attackTimer:.19,heavyCut:false,combo:1});
  stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='sabre1','saber needs its own first cut');
  player.combo=2;stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='sabre2','saber second cut comes from the opposite motion');
  player.combo=3;stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='sabreheavy','saber third cut is the weighty follow-through');
  Object.assign(player,{combo:1,attackStyle:'heavy',attackTimer:.55,attackDur:.78,heavyCut:true});
  stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='sabreheavy','heavy saber uses its authored pose');
  Object.assign(player,{sabre:false,attackStyle:'sword',combo:1,attackTimer:.20,heavyCut:false});
  stepImportedHeroAnimation(.06);
  check(fullTraveler.playing?.name.toLowerCase()==='sword1','ordinary sword stays on its authored cut');
  player.attackTimer=0;
  checks.push('three distinct saber motions, unchanged sword and weapon dispatch');


  for(const name of ['run','jump','land','dodge','sword1','sword2','sword3','spear','spearsweep','sabre1','sabre2','sabreheavy','strafeleft','straferight','retreat','dodgeleft','dodgeright']) {
    const clip=fullTraveler.actions.get(name);
    const matrices=new Map();
    for(const [node,trs] of sampleCharacterClip(fullTraveler.asset,clip,clip.duration*.5))
      matrices.set(node,characterGLBNodeMatrix(trs));
    const pose=buildCharacterPose(fullTraveler.asset,matrices);
    for(const socket of ['RightHand','Spine2']) {
      check(pose[findCharacterNode(fullTraveler.asset,socket)].every(Number.isFinite),name+' '+socket);
    }
    clear();drawCharacterAsset(fullTraveler.asset,onscreen,pose);
    gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,rigFrame);
    check(rigFrame.some((value,i)=>i%4===3&&value>0),name+' draws the full-body traveler');
  }
  checks.push('default full-body traveler, seventeen action silhouettes and both animated sockets');

  const edge=[[0,.2,0],[0,1.2,0]];
  Object.assign(player,{attackTimer:.4,attackDur:.50,attackStyle:'sword'});
  worldTime=3;
  recordBladePose(translated(.25),edge);
  close(bladeHistory.at(-1).tip,[.25,1.2,0],'trail from rendered blade tip');
  worldTime+=.03;player.attackTimer-=.03;
  recordBladePose(translated(.42),edge);
  check(bladeHistory.at(-1).connected,'consecutive poses extend the same trail');
  worldTime+=.03;player.attackTimer-=.03;
  recordBladePose(translated(20),edge);
  check(!bladeHistory.at(-1).connected,'teleport does not stretch a blade trail across the map');
  worldTime+=.03;player.attackTimer=.42;
  recordBladePose(translated(20.1),edge);
  check(!bladeHistory.at(-1).connected,'new swing starts a separate trail');
  worldTime+=.30;
  pruneBladeHistory();
  check(bladeHistory.length===0,'expired trails free their samples');
  checks.push('animated weapon blade anchors, phase breaks and trail expiry');

  assetTransformFeedback();
  checks.push('GPU transform feedback verifies position, inverse-transpose normal and tangent');
  api.setHero(null);api.setWeapon('hand',null);
  for(const asset of assets) asset.dispose();
  check(gl.getError()===gl.NO_ERROR,'WebGL error during material/skin tests');
  return checks;

  function assetTransformFeedback() {
    const pg=program(characterVertex,'#version 300 es\nprecision highp float; out vec4 c; void main(){c=vec4(1.);}',
      ['vPbrPosition','vPbrNormal','vPbrTangent']);
    const info=uniforms(pg,'ViewProj Model Skinned HasTangent');
    gl.useProgram(pg);
    gl.uniformMatrix4fv(info.ViewProj,false,identity);gl.uniformMatrix4fv(info.Model,false,identity);
    gl.uniform1i(info.Skinned,1);gl.uniform1i(info.HasTangent,1);
    gl.uniformBlockBinding(pg,gl.getUniformBlockIndex(pg,'CharacterSkin'),0);
    gl.bindBufferBase(gl.UNIFORM_BUFFER,0,characterJointBuffer);
    gl.bindBuffer(gl.UNIFORM_BUFFER,characterJointBuffer);
    gl.bufferSubData(gl.UNIFORM_BUFFER,0,new Float32Array([0,2,0,0,-3,0,0,0,0,0,4,0,.25,-.15,.4,1]));
    gl.bindVertexArray(gl.createVertexArray());
    gl.vertexAttrib3f(0,1,2,3);gl.vertexAttrib3f(1,1,0,1);gl.vertexAttrib4f(4,0,1,0,1);
    gl.vertexAttribI4ui(5,0,0,0,0);gl.vertexAttrib4f(6,1,0,0,0);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buffer);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,40,gl.DYNAMIC_READ);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,1);gl.endTransformFeedback();
    gl.disable(gl.RASTERIZER_DISCARD);
    const out=new Float32Array(10);
    gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
    close(out,[-5.75,1.85,12.4,0,.5,.25,-3,0,0,1],'GPU skinned vertex directions');
  }
}
