const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8');
const a=s.indexOf('function grainTerracePlots('),b=s.indexOf('\nfunction inGrainRoad',a);
assert.ok(a>=0&&b>a,'road flanks need authored field plots');
const plots=new Function(s.slice(a,b)+'\nreturn grainTerracePlots();')();
assert.equal(plots.length,10);
for(const d of plots){
  assert.ok(d.offset>=6.5&&d.offset<27);
  assert.ok(d.start>=12&&d.end<=123&&d.end-d.start>=15);
  assert.ok(d.side===-1||d.side===1);
  assert.equal(d.crop==='tea',d.end<66);
}
assert.equal(new Set(plots.map(p=>[p.side,p.offset,p.start].join('/'))).size,10);
assert.match(s,/grainRoadArt\.terraces/);
console.log('PASS ten distinct contour rows off the stone road, with separate tea and rice bands');
