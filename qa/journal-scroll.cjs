const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync(process.argv[2],'utf8');
assert.match(s,/#guideDialog\[open\]\{[^}]*overflow:hidden/);
assert.match(s,/#guideScroll\{[^}]*overflow:auto/);
assert.match(s,/<\/nav>\s*<div id="guideScroll"[^>]*>\s*<section id="guidePane-quest"/);
assert.match(s,/function changeGuideTab\(tab\)[\s\S]{1,300}byId\('guideScroll'\)\.scrollTop=0/);
assert.match(s,/byId\('optionsPanel'\)\.scrollIntoView/);
assert.match(s,/byId\('savePanel'\)\.scrollIntoView/);
console.log('PASS journal pinned frame, genuine scrolling content and settings revealed in place');
