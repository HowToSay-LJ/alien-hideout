import assert from 'node:assert/strict';
import {fresh,place,tick,start,upgrade,sell,items} from './dist/defense-state.js';
let s=fresh();
assert(!place(s,0,1,0)&&!place(s,1,1,4)&&!place(s,1,2,1));
assert(place(s,4,2,4));assert(!place(s,4,2,4));assert(upgrade(s,s.builds[0]));
sell(s,s.builds[0]);assert.equal(s.coins,320-124+93);
s=fresh();s.coins=10000;
for(let i=0;i<8;i++){
 const a=fresh();a.coins=10000;
 assert(place(a,3,i<4?1:2,i));start(a);let n=0;
 for(let k=0;k<400;k++)tick(a,.025,1,(type,from,u)=>{assert.equal(type,i);n++});
 assert(n>0,items[i][0]);assert(upgrade(a,a.builds[0]));
}
for(const [x,z,i] of [[2,1,1],[3,1,3],[5,1,2],[4,2,5],[7,2,6],[10,2,4],[10,5,7],[5,4,0]])assert(place(s,x,z,i));
let boss=false;
for(let j=1;j<=5;j++){
 start(s);for(let k=0;k<3000&&s.live;k++){
 tick(s,.025);if(k===130)s=JSON.parse(JSON.stringify(s));if(s.units.some(u=>u.kind==='boss'))boss=true;
 }
 assert(!s.live&&s.hp>0);
}
assert(boss);
console.log('passed',s.hp,s.kills);
const a=fresh();a.hp=1;start(a);for(let k=0;k<1300;k++)tick(a,.025);assert.equal(a.hp,0);
