const a=require('node:assert/strict'),fs=require('node:fs');
const page=fs.readFileSync(process.argv[2]||'index.html','utf8');
a.match(page,/id="landingBoot"[^>]+role="status"/);
a.match(page,/正在準備山河場景/);
const begin=page.indexOf('  else window.addEventListener(\'load\',()=>{');
const end=page.indexOf('\n}',begin);
a.ok(begin>0&&end>begin);
const spec=page.slice(begin,end).replace(/^\s*else\s*/,'');
for(const hiddenTab of [false,true]){
  let load,timeout,frames=[],runs=0;
  new Function('window','setTimeout','clearTimeout','requestAnimationFrame','boot',spec)(
    {addEventListener(event,fn,options){a.equal(event,'load');a.ok(options.once);load=fn;}},
    fn=>{timeout=fn;return 7;}, id=>a.equal(id,7), fn=>frames.push(fn), ()=>{runs++;});
  load();
  a.equal(runs,0);
  if(hiddenTab){timeout();a.equal(runs,1);frames.shift()();frames.shift()();}
  else{frames.shift()();a.equal(runs,0);frames.shift()();a.equal(runs,1);timeout();}
  a.equal(runs,1,'start can run only once');
}
a.match(page,/byId\('landingBoot'\)\.hidden=true;[\s\S]{0,100}startButton.disabled = false/);
a.match(page,/startButton\.textContent='睇載入問題'/);
console.log('PASS loading status and exactly-once boot with painted-frame and hidden-tab fallback');
