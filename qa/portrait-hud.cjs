const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync(process.argv[2]||'index.html','utf8');
const a=s.indexOf('  <div id="routeStack">'),b=s.indexOf('  <div id="enemyBar"',a);
assert.ok(a>0&&b>a);
for(const id of ['compass','journeyCue','frontierHud','practiceHud','banner']){
  assert.ok(s.slice(a,b).includes('id="'+id+'"'),id);
  assert.equal(s.split('id="'+id+'"').length,2,id);
}
assert.match(s,/orientation:portrait\)\{\s*#routeStack\{/);
assert.match(s,/#routeStack #banner:not\(\.show\)\{display:none\}/);
assert.match(s,/#routeStack #compassHint\{[^}]*text-overflow:ellipsis/);
assert.match(s,/byId\('introLesson'\).hidden&&worldTime<hintUntil/);
console.log('PASS portrait groups retain unique live labels, allow long text, and keep tutorial/notice priority');
