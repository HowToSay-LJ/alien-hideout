import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {model} from './dist/siege-art.js';
import {enterVillage,speak,nearby} from './dist/village-state.js';
import {constrain} from './dist/siege-terrain.js';
for(let id=0;id<4;id++){
 let b=siege(null,true);
 const s=b.s;
 enterVillage(s,id);
 const c=s.realm.clans[id],u=c.locals[1];
 Object.assign(s.realm.visit.hero,{x:u.x,z:u.z});
 speak(s,b.d,u,true,()=>0);
 delete s.realm.visit;
 const a=s.friends[0];
 assert.equal(model(a).body.userData.limbs.length,2);
 a.until=.1;b.step(.1);
 assert(!s.friends.includes(a));
 assert.equal(s.realm.returnees[0],a);
 assert(u.away);
 const x=a.x,z=a.z;
 for(let i=0;i<12;i++)b.step(.1);
 assert.equal(a.x,x);assert.equal(a.z,z);
 for(let i=0;i<24;i++)b.step(.1);
 assert(a.stride>0);
 b=siege(JSON.parse(JSON.stringify(s)),true);
 enterVillage(b.s,id);
 assert(!nearby(b.s).includes(b.s.realm.clans[id].locals[1]));
 delete b.s.realm.visit;
 const walker=b.s.realm.returnees[0];
 for(let i=0;i<400&&b.s.realm.returnees.length;i++){
 b.step(.1);const p={...walker};constrain(p);assert.equal(p.x,walker.x);assert.equal(p.z,walker.z);
 }
 assert(!b.s.realm.returnees.length);
 assert(!b.s.realm.clans[id].locals[1].away);
 assert.equal(b.s.realm.clans[id].trust,55);
 assert(Math.hypot(walker.x-c.x,walker.z-c.z)<.1);
 console.log(c.name,'PASS');
}
