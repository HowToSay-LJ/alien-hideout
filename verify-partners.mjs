import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {enterVillage,villageStep,speak,chances,nearby} from './dist/village-state.js';
import {veins,dist} from './dist/tribe-state.js';
assert.deepEqual(chances({ally:true,trust:55}),{help:80,join:75});
assert.deepEqual(chances({ally:false,trust:55}),{help:25,join:20});
for(let trust=0;trust<=100;trust++){
 const friend=chances({ally:true,trust}),enemy=chances({ally:false,trust});
 for(const k of ['help','join'])assert(friend[k]<=100&&friend[k]>enemy[k]&&enemy[k]>0);
}
for(let id=0;id<4;id++){
 const {s}=siege(null,true);
 assert(enterVillage(s,id));const c=s.realm.clans[id];
 for(let i=0;i<80;i++)villageStep(s,.05,{x:0,z:0,yaw:0},()=>{},()=>{});
 assert.equal(s.hero.hp,s.hero.max);
 for(const k of ['help','join'])assert(chances({...c,trust:100})[k]>chances({...c,trust:0})[k]);
}
for(const job of ['矿工','药师','木匠','铁匠','卫兵']){
 let b=siege(null,true),{s,d}=b;
 enterVillage(s,2);
 const c=s.realm.clans[2],u=c.locals.find(a=>a.name===job);
 Object.assign(s.realm.visit.hero,{x:u.x,z:u.z});
 assert(nearby(s).includes(u));
 s.hero.hp=200;
 const k={'矿工':40,'铁匠':2,'木匠':3,'卫兵':0}[job],before=d.stock[k];
 speak(s,d,u,false,()=>0);
 if(job==='药师')assert.equal(s.hero.hp,350);else assert(d.stock[k]>before);
 assert.match(speak(s,d,u,true,()=>0),/成交/);
 assert(!c.ally);
 delete s.realm.visit;
 b=siege(JSON.parse(JSON.stringify(s)),true);({s,d}=b);
 const a=s.friends.find(t=>t.kind==='partner'),n=d.stock[k];assert(a);
 if(job==='矿工'){s.hero.x=veins[0].x;s.hero.z=veins[0].z;}
 if(job==='卫兵')s.enemies.push({id:++s.seq,kind:'grunt',clan:3,x:3,z:5,hp:2000,max:2000,damage:1,cool:99,speed:1,range:4,yaw:0});
 for(let j=0;j<55;j++)b.step(.1);
 assert(dist(s.hero,a)<3);
 if(job==='卫兵')assert(s.enemies[0].hp<2000);
 else if(job==='药师')assert(s.hero.hp>350);
 else assert(d.stock[k]>n);
 for(let j=55;j<600;j++)b.step(.1);
 assert(!s.friends.some(u=>u.kind==='partner'));assert.equal(s.realm.clans[2].trust,55);
 if(job==='铁匠')assert.equal(d.stock[k]-n,24);
 console.log('PASS',job);
}
for(const trust of [55,1]){
 const b=siege(null,true),{s,d}=b;
 enterVillage(s,0);
 const c=s.realm.clans[0],u=c.locals[0];c.trust=trust;
 Object.assign(s.realm.visit.hero,{x:u.x,z:u.z});
 speak(s,d,u,true,()=>0);delete s.realm.visit;
 const partner=s.friends.find(a=>a.kind==='partner');
 partner.x=3;partner.z=5;partner.hp=1;
 for(let i=0;i<2;i++)s.enemies.push({id:++s.seq,kind:'grunt',clan:2,x:3,z:5,hp:100,max:100,damage:20,cool:0,speed:1,range:6,yaw:0});
 b.step(.1);b.step(.1);
 assert(!s.friends.includes(partner));
 assert.equal(c.trust,trust-1);assert.equal(c.ally,trust>1);
 assert.equal(s.realm.clans[1].trust,55);
 assert.equal(s.realm.log.filter(m=>m.includes('合作中阵亡')).length,1);
 assert.equal(siege(JSON.parse(JSON.stringify(s)),true).s.realm.clans[0].trust,trust-1);
}
console.log('PASS partner loss');
