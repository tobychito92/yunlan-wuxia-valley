const assert=require('node:assert/strict');
const fs=require('node:fs');
const p=fs.readFileSync(process.argv[2]||'index.html','utf8');
assert.match(p,/<div class="landing-kicker".*?<b>卷一<\/b>/);
assert.match(p,/\.landing-subtitle\{/);
assert.match(p,/body:has\(#enemyBar\.show\) #journeyCue\{display:none\}/);
assert.match(p,/#compassDir\{display:grid/);
for(const name of ['startBtn','landingOptions','guideBtn','targetBtn','tpBtn','mapBtn','inspect','light','tAttack','tGuard','tDodge','journeyCue']){
  assert.equal((p.match(new RegExp('id="'+name+'"','g'))||[]).length,1,name);
}
new Function(p.split('<script>',2)[1].split('</script>',1)[0]);
console.log('PASS title panel, combat-only readout priority, journey and unchanged field controls');
