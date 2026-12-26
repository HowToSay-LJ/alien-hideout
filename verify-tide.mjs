import assert from 'node:assert/strict';
import {expandSea,bounds,fresh,construct,toggle,order,step,improve,power,maxPower,start,command,fire,dash,capacity} from './dist/tide-state.js';
let seed=17;Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
let s=fresh();
const run=(n)=>{for(let i=0;i<n*25;i++)step(s,.04);};
s.slips[0].auto=false;assert(construct(s,1));run(4);assert(construct(s,3));
assert.equal(power(s),4);
assert(!construct(s,0));
run(5);assert(s.stock[5]>0&&s.stock[3]>0);assert(toggle(s,3));
assert(construct(s,0));assert(power(s)<=maxPower(s));
s.stock.fill(100);
assert(improve(s,0));assert(improve(s,1));assert(construct(s,4));assert(capacity(s)>0);
order(s,1,5);run(5);s=JSON.parse(JSON.stringify(s));run(10);
assert(s.fleet.some(u=>u.type===5));assert(s.shield>0);
s=fresh();s.stock.fill(0);s.fleet=[];run(6);assert(s.fleet.some(u=>u.type===0));
s=fresh();command(s,s.nodes[0]);run(15);assert(s.stock[0]+s.stock[2]*1.5>0);assert(s.fleet.length>3);
command(s,{x:6,z:4});dash(s);run(1);assert(s.base.x>5);
s=fresh();run(40);
for(let wave=1;wave<=5;wave++){
 start(s);let boss=false;
 for(let i=0;i<2400&&s.phase==='fight';i++){
 step(s,.04);
 const e=s.enemies.find(u=>u.boss)||s.enemies[0];
 if(e?.boss){boss=true;s.stance=1;s.focus=e.id;}
 if(s.strikes.length&&s.boost===0){dash(s);s.goal={x:s.base.x>0?-8:8,z:4};}
 if(e)fire(s,e,1,()=>{});
 if(i===100)s=JSON.parse(JSON.stringify(s));
 }
 console.log(wave,s.phase,Math.round(s.base.hp),s.kills,s.fleet.length,s.stock);
 assert(s.wave===wave+1);if(wave===5)assert(boss);run(12);
}
s=fresh();s.fleet=[];s.wave=20;start(s);run(60);assert.equal(s.phase,'lost');s=fresh();s.version=1;s.nodes.length=4;s.stock[0]=99;
expandSea(s);expandSea(s);
assert.equal(s.nodes.length,16);assert.equal(s.stock[0],99);
for(const x of [-1,1])for(const z of [-1,1]){
 s=fresh();s.goal={x:bounds.x*x,z:bounds.z*z};run(18);
 assert(!s.goal);
 assert.equal(s.base.x,bounds.x*x);assert.equal(s.base.z,bounds.z*z);
 start(s);run(3);
 for(const u of [...s.fleet,...s.enemies])assert(Math.abs(u.x)<=bounds.x&&Math.abs(u.z)<=bounds.z);
}
console.log('PASS tide, old save migration and four corners');
