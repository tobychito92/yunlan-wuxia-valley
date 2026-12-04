const a=require('node:assert/strict'), fs=require('node:fs');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const first=html.indexOf('  function heroTurnFrame('),last=html.indexOf('  function blendHeroTurn(',first);
a.ok(first>0&&last>first);
const {frame,mul}=new Function(html.slice(first,last)+';return {frame:heroTurnFrame,mul:multiplyHeroTurnQuaternion};')();
for(const [direction,key] of [[-1,'turnright'],[1,'turnleft']]){
 const st={};
 a.equal(frame(st,.016,.19*direction,true),null);
 const m=frame(st,.016,1.5*direction,true);
 a.equal(m.key,key);a.ok(m.weight>.60&&m.weight<=.94);
 a.equal(frame(st,.014,-2.2*direction,true).key,key,'a new twitch cannot restart a live pose');
 for(let i=0;i<24;i++)frame(st,.021,1.5*direction,true);
 a.equal(frame(st,.016,1.5*direction,true),null,'must not retrigger from unchanged input');
 frame(st,.016,0,true);a.equal(frame(st,.016,1.5*direction,true).key,key);
 a.equal(frame(st,.016,1.5*direction,false),null,'can immediately cancel walk animation');
 a.equal(st.heroTurn,null);
}
const q=[0,Math.sin(.23),0,Math.cos(.23)],neg=[0,-q[1],0,q[3]];
const id=mul(neg,q);
a.ok(id.slice(0,3).every(v=>Math.abs(v)<1e-7)&&Math.abs(id[3]-1)<1e-7);
a.match(html,/heroTurnBones=new Set\(\['Waist','Chest','Neck','Head','LeftCoat','RightCoat'\]\)/);
console.log('PASS mirrored upper-only Blender turn input, smooth single-shot timing, release/cancel and tab-gap bounds');
