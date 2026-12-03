const assert=require('node:assert/strict');
const fs=require('node:fs');
const page=fs.readFileSync(process.argv[2]||'index.html','utf8');
const html=page.slice(page.indexOf('<dialog id="jobDialog"'),page.indexOf('<dialog id="townDialog"'));
assert.equal((html.match(/class="wuxia-corner"/g)||[]).length,4);
assert.match(html,/<strong id="jobSpeaker" hidden>/);
assert.match(html,/aria-labelledby="jobTitle"/);
assert.match(page,/#jobChoices button\{[^}]*min-height:44px/);
const source=page.slice(page.indexOf('  const illustratedSpeakers='),page.indexOf('  function advanceInn()'));
const attrs=new Map();
const nodes={jobDialog:{open:false,setAttribute(k,v){attrs.set(k,v)},showModal(){this.open=true},close(){this.open=false}}};
const node=(id)=>nodes[id]??=(id==='jobChoices'?{replaceChildren(...x){this.choices=x}}:{style:{setProperty(){}},classList:{remove(){}},setAttribute(k,v){attrs.set(id+':'+k,v)},appendChild(child){(this.children??=[]).push(child)}});
let actions=0,clears=0;
const open=new Function('clearControls','byId','makeChoice','jobDialog','rpgElement','started','trial','inBattle','cityNpcs','reachable',source+'\nreturn openJob;')(
  ()=>clears++,node,(label,fn,disabled)=>({label,fn,disabled,appendChild(child){(this.children??=[]).push(child)}}),nodes.jobDialog,(tag,text,className)=>({tag,text,className}),true,null,()=>false,[],()=>false);
open('委託','對白',[['接受',()=>actions++],['未開放',()=>{},true]],'何掌櫃');
assert.equal(clears,1);assert.equal(nodes.jobDialog.open,true);
assert.equal(node('jobSpeaker').textContent,'何掌櫃');assert.equal(node('jobSpeaker').hidden,false);
assert.equal(node('jobTitle').textContent,'委託');assert.equal(node('jobCopy').textContent,'對白');
assert.equal(node('jobChoices').choices[1].disabled,true);
node('jobChoices').choices[0].fn();
assert.equal(actions,1);assert.equal(nodes.jobDialog.open,false);
open('路標','另一段對白');
assert.equal(node('jobSpeaker').hidden,true);assert.equal(node('jobChoices').choices.length,0);
open('橋頭岔路','揀一條先標記。', [['追蹤正橋',()=>actions++,false,'格擋破盾，再搜查橋頭。']], '回龍橋', 'routes');
assert.equal(attrs.get('data-kind'),'routes');
assert.equal(attrs.get('jobPortrait:data-visible'),'false');
assert.match(node('jobCrestKind').textContent,/路牌/);
assert.match(node('jobChoices').choices[0].children[0].text,/格擋/);
open('尋路','對白');
assert.equal(attrs.get('data-kind'),'info');
if(html.includes('id="jobScaleVisual"')){
  assert.equal(node('jobScaleVisual').hidden,true);
  assert.equal(node('jobScaleVisual').innerHTML,'');
}
assert.match(node('jobCrestKind').textContent,/見聞/);
assert.match(page,/#jobPortrait:not\(\[data-visible="true"\]\)\{display:none\}/);
console.log('PASS decorated native dialogue semantics, accessible choices, known speaker and reset between dialogues');
