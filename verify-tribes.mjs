import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {parts,ammo,shops,supply,placeFurnace,buildConverter,charge,select} from './dist/factory-state.js';
import {mine,veins,craft,workshop,diplomacy,expedition,dist} from './dist/tribe-state.js';
import {navigation} from './dist/siege-terrain.js';
let seed=97;Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
const game=(data=null)=>siege(data,true);
let b=game(),run=n=>{for(let i=0;i<n*10;i++){b.step(.1);b.events.length=0;}};
assert.equal(parts.length,46);
assert.equal(ammo.length,30);
const before=[...b.d.stock];b.start();supply(b.d,8);run(179);assert.equal(b.s.wave,0);assert(!b.s.enemies.length);assert.deepEqual(b.d.stock,before);
run(250);assert(b.s.enemies.length||b.s.realm.log.length);console.log('AI',b.s.realm.log);
b=game();
for(const v of veins){
 const n=b.d.stock[v.k];b.s.hero.x=v.x;b.s.hero.z=v.z;mine(b.s,b.d);run(3);assert(b.d.stock[v.k]>n,v.name);
}
assert.equal(b.d.stock[45],0);
assert(mine(b.s,b.d,true).includes('架设'));run(15);assert(b.d.stock[44]>=10);
assert(diplomacy(b.s,b.d,0,'loan',0).includes('借出'));assert.equal(b.d.credits,75);
assert(diplomacy(b.s,b.d,0,'gift',2).includes('赠送'));
assert(diplomacy(b.s,b.d,1,'coop').includes('派出'));
b=game(JSON.parse(JSON.stringify(b.s)));
assert.equal(b.s.friends.length,3);assert(b.s.realm.clans[0].debt);
diplomacy(b.s,b.d,0,'repay');assert.equal(b.d.credits,45);
b.d.stock.fill(200,0,11);assert(!placeFurnace(b.d,[7,0,9],2));
workshop(b.s,b.d,3);craft(b.s,b.d,8);run(9);
assert.equal(b.d.stock[45],1);assert(placeFurnace(b.d,[7,0,9],2));assert.equal(b.d.stock[45],0);
assert(placeFurnace(b.d,[12,0,9],28));assert(placeFurnace(b.d,[15,0,9],shops.length+29));
assert(buildConverter(b.d));charge(b.d,28);charge(b.d,28);select(b.d,29,0);run(5);
assert(b.s.friends.some(u=>u.b.tier===29));
b.s.realm.drills=[];b.d.paused=true;run(5);const old=[...b.d.stock];expedition(b.s,2);run(45);
assert(!b.s.realm.clans[2].hp);assert.deepEqual(b.d.stock,old);
expedition(b.s,3);run(45);assert(b.s.realm.won);
for(const target of veins){
 b=game();const nav=navigation();
 for(let j=0;j<400&&dist(b.s.hero,target)>3.55;j++){
 const u=b.s.hero,p=nav(u,target),r=dist(u,p);b.step(.04,{x:(p.x-u.x)/Math.max(.52,r),z:(p.z-u.z)/Math.max(.52,r)});
 }
 assert(dist(b.s.hero,target)<3.6,target.name);
}
console.log('PASS tribes');
