import assert from 'node:assert/strict';
globalThis.location={search:'?map=frontier'};
const {siege}=await import('./dist/siege-state.js');
const {buyMaterial}=await import('./dist/tribe-state.js');
const {s,d}=siege();
assert.deepEqual(d.stock.slice(0,6),[50,50,15,8,0,6]);
assert.equal(d.credits,45);
const restored=siege(JSON.parse(JSON.stringify(s)));
const prices=[1,1,1,2,3,4,5,7,10,16,25];
for(const [k,price] of prices.entries()){
 const a=restored.d;
 a.credits=price;
 const before=a.stock[k];
 buyMaterial(a,k);assert.equal(a.stock[k],before+1);assert.equal(a.credits,0);
 assert.match(buyMaterial(a,k),/还差/);
 assert.equal(a.stock[k],before+1);
}
console.log('PASS: all 11 shop prices, balance and reload');
