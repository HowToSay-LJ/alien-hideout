import assert from 'node:assert/strict';
import {siege} from './dist/siege-state.js';
import {veins,dist,tickRealm,miningStatus} from './dist/tribe-state.js';
import {navigation,constrain} from './dist/siege-terrain.js';
let {s,d}=siege(null,true);
const route=navigation(),before=d.stock.slice(),counts=[0,0,0,0];
for(let t=0;t<3600;t++){
 if(t===116)({s,d}=siege(JSON.parse(JSON.stringify(s)),true));
 const last=s.realm.clans.map(c=>({...c.stores}));
 s.time+=.1;tickRealm(s,d,.1,()=>{},route);
 for(const c of s.realm.clans){
 const m=c.miner,p={...m};constrain(p);
 assert(dist(p,m)<.001,c.name+' wall');
 if(m.phase==='dig')assert(dist(m,veins[m.mine])<2);
 assert(miningStatus(c));
 for(const {k} of veins)if(c.stores[k]!==last[c.id][k]){
 assert.equal(m.phase,'unload');assert(dist(m,c)<3);counts[c.id]++;
 }
 }
}
console.log(counts);assert(counts.every(n=>n>=6));assert.deepEqual(d.stock,before);
