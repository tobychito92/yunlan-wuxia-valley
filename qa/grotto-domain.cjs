const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync(process.argv[2]||'index.html','utf8');
const a=s.indexOf('const grottoRegion='),b=s.indexOf('function outlandRegion(',a);
assert.ok(a>0&&b>a);
const {grottoRegion,grottoChannel,grottoWidth,grottoFloor,grottoCeiling,inGrottoLane}=new Function(s.slice(a,b)+'\nreturn {grottoRegion,grottoChannel,grottoWidth,grottoFloor,grottoCeiling,inGrottoLane};')();
for(let x=grottoRegion.minX+6;x<grottoRegion.maxX-6;x+=2){
  const z=grottoChannel(x);
  assert.ok(Math.hypot(x,z+7)>780);
  assert.ok(inGrottoLane(x,z));
  assert.ok(inGrottoLane(x,z+grottoWidth(x)*.77));
  assert.ok(!inGrottoLane(x,z+grottoWidth(x)*1.18));
  assert.ok(grottoCeiling(x,z)-grottoFloor(x,z)>8);
  assert.ok(Math.abs(grottoFloor(x+1,z)-grottoFloor(x,z))<.50);
}
assert.ok(!inGrottoLane(grottoRegion.minX-1,grottoChannel(grottoRegion.minX)));
assert.ok(grottoWidth(1204)>grottoWidth(1243)+4&&grottoWidth(1290)>grottoWidth(1243)+4);
console.log('PASS sealed cave domain has connected centre and two real wider chambers, not decorative bounding acreage');
