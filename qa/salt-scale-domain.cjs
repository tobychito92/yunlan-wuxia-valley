const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const a=html.indexOf('const saltWeights=Object.freeze'),b=html.indexOf('function outlandRegion(',a);
assert.ok(a>0&&b>a,'weighing domain present');
const {saltScaleRead,saltScaleToggle,saltScaleAccept}=new Function(html.slice(a,b)+'\nreturn {saltScaleRead,saltScaleToggle,saltScaleAccept};')();
for(const [round,correct] of [5,6,3].entries()){
  for(let i=0;i<8;i++){
    const r=saltScaleRead(round,i);
    assert.ok(r.level===(i===correct),JSON.stringify(r));
    assert.deepEqual(saltScaleAccept(round,i),i===correct?
      {round:round+1,mask:0,advance:true,payout:round===2}:{round,mask:i,advance:false,payout:false});
  }
}
assert.equal(saltScaleRead(0,7).tilt>0,true);
assert.equal(saltScaleRead(0,0).tilt<0,true);
assert.equal(saltScaleRead(0,5).tilt,0);
assert.equal(saltScaleToggle(1,2,2).mask,6);
assert.equal(saltScaleToggle(1,6,2).mask,2);
assert.equal(saltScaleToggle(9,0,2).mask,0);
assert.equal(saltScaleRead(null,-1).mask,0);
assert.equal(saltScaleAccept(3,3).payout,false);
console.log('PASS each sack has exactly one solution; real beam endpoints, undo, invalid input and no repeat payout');
