import assert from 'node:assert/strict';
import {fresh,fit,depart,repair,switchTrack,body,tick,blast,pulse} from './dist/rail-state.js';
for(const route of [-1,1]){
 let s=fresh();assert(fit(s,1,1));assert(fit(s,2,0));assert(!fit(s,3,3));
 s.hp=320;depart(s);switchTrack(s,route);
 for(let i=0;i<500;i++){
 tick(s,.025);if(i===330){assert.notEqual(body(s,0).z,body(s,3).z);switchTrack(s,-route);}
 }
 assert.equal(s.route,route);assert(s.bonus);assert.equal(s.hp,route<0?460:320);
 s=JSON.parse(JSON.stringify(s));
 for(let i=0;i<1200&&s.phase==='run';i++)tick(s,.025);
 assert.equal(s.phase,'dock');assert.equal(s.stage,2);repair(s);
 console.log(route,s.hp,s.kills,s.cash);
}
let s=fresh();s.cash=2000;
for(let i=1;i<6;i++)assert(fit(s,i,i%5));
assert(!fit(s,7,2));assert(fit(s,2,2));
s.stage=5;depart(s);let boss=false;
for(let i=0;i<2500&&s.phase==='run';i++){
 tick(s,.025);if(s.units.some(u=>u.kind==='boss'))boss=true;
 if(s.units.length)blast(s,s.units[0],1,()=>{});
 if(i===201)pulse(s);
}
assert(boss);assert.equal(s.stage,6);assert(s.hp>0);
s.stage=24;depart(s);for(let i=0;i<2000&&s.phase==='run';i++)tick(s,.025);
assert.equal(s.phase,'lost');
let longTrain=fresh();longTrain.cash=200000;
for(let i=1;i<1000;i++)assert(fit(longTrain,i,0));
assert(fit(longTrain,999,0));assert.equal(longTrain.train[999].lv,2);
assert(fit(longTrain,6,4));assert.equal(longTrain.train[6].type,4);
longTrain=JSON.parse(JSON.stringify(longTrain));assert.equal(longTrain.train.length,1000);
depart(longTrain);assert.equal(longTrain.shield,100);
const tail=body(longTrain,1000);let fired=false;
longTrain.spawn=10;
longTrain.units.push({...tail,z:2,hp:3000,kind:'tank',cd:1,slow:0});
tick(longTrain,.025,1,(a)=>{if(a.x===tail.x)fired=true;});
assert(fired);assert(!fit(longTrain,1000,0));
console.log('PASS rail: 1000 cars, tail fire, save, upgrade, refit');
