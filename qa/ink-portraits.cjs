const fs=require('node:fs'),a=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2]||'index.html','utf8'),i=s.indexOf('  const illustratedSpeakers='),j=s.indexOf('  function bindIllustratedSpeaker(',i);
a.ok(i>0&&j>i);
const lib=new Function(s.slice(i,j)+';return {illustratedSpeakers,engravedDialoguePortrait};')();
const labels=['紅楓劍師 · 陸衡','福順行棧 · 洪師傅','望潮藥師 · 阿蓮'];
const out=labels.map(n=>{const d=lib.illustratedSpeakers[n];a.ok(d);return lib.engravedDialoguePortrait(d);});
a.equal(new Set(out).size,3);
for(const svg of out){a.doesNotMatch(svg,/undefined|null|http:/);a.match(svg,/<rect x="4" y="4"/);a.ok(svg.length>2000);}
a.match(s,/kind==='dojo'\|\|kind==='harborvow'/);
a.match(s,/'harborMedic','望潮藥師 · 阿蓮'/);
console.log('PASS three authored illustrated profiles, existing dialog handling and deliberately distinct silhouettes');
