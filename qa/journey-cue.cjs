const assert=require('node:assert/strict');
const fs=require('node:fs');
const game=fs.readFileSync(process.argv[2]||'index.html','utf8');
assert.match(game,/<aside id="journeyCue"[\s\S]+?id="journeyAction"/);
const source=game.slice(game.indexOf('  function journeyDescription('),game.indexOf('  let journeyCueKey='));
const guide=new Function(source+'\nreturn journeyDescription;')();
const standard={tracking:'main',scrolls:2,phase:'offer'};
for(const [index,phase] of ['offer','bridge','search','escort','return'].entries()){
  const r=guide(null,{...standard,phase});
  assert.ok(r.chapter.includes('0'+(index+1)+'／05'));assert.ok(r.reason.length>10);
}
assert.equal(guide(null,{...standard,tracking:'off'}),null);
assert.equal(guide(null,{...standard,tutorial:true}),null);
assert.equal(guide(null,{...standard,blocked:true}),null);
assert.equal(guide({task:'去碼頭'},{...standard,tracking:'tide'}).action,'去碼頭');
assert.match(guide(null,{...standard,phase:'done'}).reason,/承天宮/);
assert.match(guide(null,{...standard,phase:'done',scrolls:8,allDone:true}).action,/遊歷/);
new Function(game.split('<script>',2)[1].split('</script>',1)[0]);
console.log('PASS Five first-story steps, optional tracks, tutorial/trial exclusion, scroll hunt and ending');
