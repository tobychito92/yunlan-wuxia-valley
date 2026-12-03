const fs=require('node:fs');
const assert=require('node:assert/strict');
const text=fs.readFileSync(process.argv[2]||'index.html','utf8');
assert.match(text,/<div class="shop-crest"[^>]*>/);
assert.match(text,/#townChoices button[^{]*\{[^}]*min-height:44px/);
assert.match(text,/btn\.appendChild\(lootIcon\(mark\)\)/);
assert.match(text,/const message = Object\.hasOwn\(recipes, value\) \? craftSupply\(value\) : buyTownService\(service\.id,value\)/);
console.log('PASS shop artwork, minimum touch size and unchanged transaction dispatch');
