import assert from 'node:assert/strict';
import {applyArmory,newWallet} from './dist/armory-state.js';
import {catalog,remainingSite,islandProgress,tally,treasure,goldTrade,GOLD_TIERS,canHear,COOLDOWN,FORTUNE,GOLD_TOTAL,floorLoot} from './dist/gold-state.js';
import {SITES} from './dist/gold-sites.js';
import {STAGES,observerPosition,CENTER_YAW,PAN_LIMIT} from './dist/stages.js';
import {createWorld,disposeWorld} from './dist/world.js';
import {WalkScene,addWalkAccess,connectWalkDecks} from './dist/walking.js';
import {makeSite,bindHost,unbindHost,clearModels,animateSite,emerge} from './dist/gold-models.js';
import {skyRide} from './dist/gold-sky.js';
import * as T from './dist/vendor/three.module.js';

import {navigable,nearby,buildIsland} from './dist/gold-island.js';
import {sites,islandSpec,islandSeed,endVisit,chestOpened} from './dist/gold-state.js';
import {buildIslandDraw} from './dist/gold-drops.js';
import {WEAPONS,weaponUseMs} from './dist/armory-state.js';
const entries=catalog;
for(const [i,sites] of SITES.entries())for(const f of sites.keys()){
  const layer=floorLoot(i,f);
  assert.equal(new Set(layer.map(e=>e.key)).size,9+(i===12&&f===11?1:0));
  for(const k of ['ore','pit'])assert(layer.filter(e=>e.kind===k).length>=2);
  assert.deepEqual(layer.filter(e=>e.kind==='pad').map(e=>e.number).sort(),[0,1,2,3]);
}
assert.equal(new Set(entries.map(e=>e.key)).size,100);
assert.equal(GOLD_TOTAL,100);
assert.equal(entries.filter(e=>e.kind==='pad').length,26);
assert.equal(sites.filter(e=>e.kind==='pad').length,52);
assert.equal(entries.filter(e=>e.spider).length,13);
assert.deepEqual(SITES.map(s=>s.length),STAGES.map(s=>s.floors??1));
assert(!canHear(19,1)&&canHear(20,10)&&!canHear(20,10.001));
let wallet=newWallet();
const tx=(op,data={},now=1000)=>applyArmory(wallet,{...data,type:'gold',op},now);
assert(!tx('claim'));assert(!tx('buy',{item:'worm'}));assert(!tx('buy',{item:'carpet'}));
assert(!tx('take',{level:13,floor:0,kind:'ore'}));
assert(!tx('take',{level:12,floor:11,kind:'ore',slot:3}));
assert(!tx('open',entries.find(e=>e.kind==='pit')));
assert(!tx('take',{...entries.find(e=>e.kind==='pad'),walking:true,atChest:true}));
const [aPad,bPad,cPad,dPad]=floorLoot(0,0).filter(e=>e.kind==='pad').map(e=>({...e,walking:true,atChest:true}));
const draw=buildIslandDraw(WEAPONS,id=>weaponUseMs(id)===null);
const frequencies={},seenItems=new Set();
for(let n=0;n<10000;n++){
  const sample=()=>n/10000;
  const result=draw(false,sample);
  assert(WEAPONS[result.id]);assert.equal(draw(true,sample).tier,'super');
  frequencies[result.tier]=(frequencies[result.tier]??0)+1;
  for(let i=0;i<20&&n%100===0;i++){
    let calls=0;
    seenItems.add(draw(false,()=>calls++?i/20:sample()).id);
  }
}
assert.deepEqual(frequencies,{super:500,fusion:500,ordinary:5000,lasting:1500,elite:2500});
assert.equal(seenItems.size,Object.keys(WEAPONS).length);
wallet.coins=99;
assert(!tx('sail',dPad));assert.equal(wallet.coins,99);
wallet.coins=200;
assert(!tx('plant',dPad));assert(!tx('sail',bPad));assert(!tx('sail',{...dPad,walking:false}));
assert(!tx('take',dPad));assert(!tx('find',{...dPad,prize:0}));
const firstD=tx('sail',dPad).ticket;
assert.equal(wallet.coins,100);assert(!wallet.gold.carpet);assert.equal(wallet.gold.beans,0);
assert(!tx('take',{...dPad,ticket:firstD,atChest:false}));
assert(!tx('find',{...dPad,ticket:firstD,level:1,prize:0}));
assert(!tx('find',{...dPad,ticket:firstD,prize:50}));
assert(!tx('find',{...dPad,ticket:firstD,prize:-1}));
assert(tx('find',{...dPad,ticket:firstD,prize:0}).gear);
endVisit(firstD);
assert(!tx('take',{...dPad,ticket:firstD}));
wallet=JSON.parse(JSON.stringify(wallet));
const secondD=tx('sail',dPad).ticket;
assert.equal(wallet.coins,0);assert(!tx('find',{...dPad,ticket:secondD,prize:0}));
assert.equal(tx('take',{...dPad,ticket:secondD}).gear.tier,'super');
assert.equal(tally(wallet.gold),0);assert.equal(Object.values(wallet.stock).reduce((a,b)=>a+b,0),2);
endVisit(secondD);
console.log('PASS D admission fee and return, 5/5/50/15/25 distribution, guaranteed main prize, inventory and reload.');
wallet=newWallet();
assert(!tx('buy',{item:'bean'}));
wallet.coins=60;
assert(tx('buy',{item:'bean'}));assert.equal(wallet.coins,40);
assert(!tx('plant',cPad));assert(!tx('plant',aPad));assert(!tx('plant',{...bPad,walking:false}));
assert.equal(wallet.gold.beans,1);assert(!tx('take',bPad));
const bTicket=tx('plant',bPad).ticket;
assert.equal(wallet.gold.beans,0);assert(!tx('plant',bPad));
assert(!tx('find',{...cPad,ticket:bTicket,prize:1}));
assert(tx('find',{...bPad,ticket:bTicket,prize:1}));
assert.equal(goldTrade(wallet,{...bPad,op:'take',ticket:bTicket},1000,()=>.99).extra,'金币 ×160');
endVisit(bTicket);assert(!tx('find',{...bPad,ticket:bTicket,prize:2}));
assert(tx('buy',{item:'bean'}));assert(tx('buy',{item:'bean'}));
wallet=JSON.parse(JSON.stringify(wallet));
assert.equal(wallet.gold.beans,2);
const cTicket=tx('plant',cPad).ticket;
assert.equal(wallet.gold.beans,0);
assert(!tx('take',{...cPad,atChest:false,ticket:cTicket}));
assert.deepEqual(tx('take',{...cPad,ticket:cTicket}),{fragments:3});
assert.equal(wallet.fragments,3);assert.equal(tally(wallet.gold),1);
assert(!tx('take',{...cPad,ticket:cTicket}));endVisit(cTicket);
wallet=newWallet();
console.log('PASS separate visits, no carpet requirement for B/C, bean prices and 1/2 costs, fragment chest without gold.');
const free=entries.filter(e=>['house','ore'].includes(e.kind)).slice(0,5);
let count=0;
for(const e of [...free,...entries.filter(e=>!free.includes(e))]){
 if(e.kind==='house'||e.kind==='pit'){
   if(e.kind==='pit')assert(tx('buy',{item:'worm'}));
   assert(!tx('take',e));assert(tx('open',e));
   wallet=JSON.parse(JSON.stringify(wallet));
   assert(!tx('open',e));assert.equal(wallet.gold.worms,0);
 }
 if(e.kind==='pad'){
   assert(!tx('take',{...e,walking:false,atChest:true}));
   assert(!tx('take',{...e,walking:true,atChest:false}));
 }
 let ticket;
 if(e.kind==='pad'&&e.number===1){
   wallet.coins+=20;
   assert(tx('buy',{item:'bean'}));
   assert(!tx('take',{...e,walking:true,atChest:true}));
   ticket=tx('plant',{...e,walking:true}).ticket;
   assert(ticket);
 }
 const before={...wallet};
 const action={...e,op:'take',walking:true,atChest:true,ticket};
 const r=goldTrade(wallet,action,1000,()=>0);
 count++;
 assert.equal(r.count,count);
 assert.equal(r.tier,count<=50&&count%5===0?GOLD_TIERS[count/5-1][2]:undefined);
 assert.equal(!!r.extra,e.kind==='pad'&&count<=50);
 if(count>50)for(const k of ['coins','fragments','lotteryCoins','towerCoins','starCoins'])assert.equal(wallet[k],before[k]);
 if(count===5){
   assert.equal(wallet.coins,20);assert(tx('buy',{item:'carpet'}));assert(!tx('buy',{item:'carpet'}));
 }
 assert(!tx('take',action));assert(!tx('open',e));
 endVisit(ticket);
 if(count<100)assert(!tx('claim'));
}
assert.equal(tally(treasure(wallet)),100);assert(!tx('buy',{item:'worm'}));
const balance=wallet.coins;
assert(tx('claim'));assert(!tx('claim'));
wallet=JSON.parse(JSON.stringify(wallet));
assert(!tx('claim',{},999+COOLDOWN));assert(tx('claim',{},1000+COOLDOWN));
assert.equal(wallet.coins,balance+2*FORTUNE);
console.log('PASS 100 unique gold, 10 tiers, no extras after 50, gate checks, reloading and 10-minute claim lock.');

globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
globalThis.innerWidth=1280;globalThis.innerHeight=720;
for(let n=0;n<3;n++){
  const trip=skyRide(false,n);for(let t=0;t<100;t++)trip.draw({render(){}},.05);
  assert(trip.arrived);assert.equal(trip.target(),null);assert(trip.location.includes('南'+(45+20*n)+' m'));
  trip.mark('chest');trip.draw({render(){}},.05);trip.dispose();
  const config=islandSpec(n);
  assert.equal(config.side,100+40*n);assert.equal(config.prizes.length,(n+1)*16);
  if(n)for(const [kind,value] of config.prizes){
    const previous=islandSpec(n-1).prizes.filter(p=>p[0]===kind).map(p=>p[1]);
    assert(value>=2*Math.max(...previous));
  }
}
const ray=new T.Raycaster(),V=T.Vector3;
const old={gold:{collected:{'12/2/pad':true,'0/1/pad':true},opened:{},carpet:true,version:2,islands:{'0/1/pad':Array.from({length:16},(_,i)=>i)}}};
assert.equal(tally(treasure(old)),2);assert(old.gold.collected['12/3/ore']);assert(!old.gold.collected['12/2/pad']);
assert(remainingSite(old.gold,bPad));assert(!chestOpened(old.gold,cPad));
assert.equal(old.gold.beans,0);
const legacy={gold:{collected:{},opened:{},worms:0,carpet:true,nextClaim:0}};
for(let i=0;i<13;i++)for(let f=0;f<SITES[i].length;f++)
  for(const k of (i===12?['pit','pad','house']:['pit','pad','house','ore']))legacy.gold.collected[[i,f,k].join('/')]=true;
assert.equal(tally(treasure(legacy)),100);
for(const e of entries)assert(legacy.gold.collected[e.key]);
const pads=sites.filter(e=>e.kind==='pad');
let gifts=0,gearCount=0;
for(const e of pads){
  const scene=new T.Scene(),island=buildIsland(scene,islandSeed(e),()=>{},()=>({}));
  const spec=islandSpec(e.number),start=spec.side/2-5;
  assert.equal(island.side,spec.side);assert(!navigable(island,0,spec.side/2));
  assert(navigable(island,0,spec.side/2-1));
  assert.equal(island.items.filter(x=>x.id==='chest').length,1);
  assert.equal(new Set(island.items.map(x=>x.id)).size,spec.boxes+1);
  if(!spec.fee){
    assert.equal(island.items.filter(x=>typeof x.id==='number'&&Math.max(Math.abs(x.point.x),Math.abs(x.point.z))>50).length,e.number*16);
    for(let i=0;i<16;i++)assert.equal(island.items[i].id,(i+e.level*3+e.number)%16);
  }
  for(let i=0;i<spec.beans;i++)assert(tx('buy',{item:'bean'}));
  const ticket=spec.fee?tx('sail',{...e,walking:true}).ticket:spec.beans?tx('plant',{...e,walking:true}).ticket:null;
  assert.equal(wallet.gold.beans,0);
  assert(!tx('find',{...e,walking:true,atChest:true,ticket,prize:spec.boxes}));
  if(e.number===2){
    const before=wallet.fragments??0;
    const action={...e,walking:true,atChest:true,ticket};
    assert(tx('take',action));assert(!tx('take',action));
    assert.equal(wallet.fragments,before+3);assert.equal(tally(wallet.gold),100);
  }
  assert(remainingSite(wallet.gold,e));
  const cam=new T.PerspectiveCamera(63,16/9,.04,200);
  cam.position.set(0,1.7,start);cam.lookAt(0,1,0);cam.updateMatrixWorld();
  assert(!nearby(island,cam));assert.equal(island.items.length,spec.boxes+1);
  const queue=[[0,start]],seen=new Set(['0,'+start]);
  for(const [x,z] of queue){
    for(const [a,b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
      const key=a+','+b;
      if(!seen.has(key)&&navigable(island,a,b)){seen.add(key);queue.push([a,b]);}
    }
  }
  for(const item of island.items){
    const {x,z}=item.point;
    const reachable=[[x+2,z],[x-2,z],[x,z+2],[x,z-2]].some(([a,b])=>{
      if(!seen.has(a+','+b))return false;
      cam.position.set(a,1.7,b);cam.lookAt(item.point);cam.updateMatrixWorld();
      return nearby(island,cam)===item;
    });
    assert(reachable,'inaccessible '+item.id+' on '+e.key);
    if(spec.fee){
      const op=item.id==='chest'?'take':'find';
      const action={...e,prize:item.id,walking:true,ticket,atChest:true};
      const before={...wallet.stock},coins=wallet.coins;
      const result=tx(op,action);
      assert(result.gear);if(op==='take')assert.equal(result.gear.tier,'super');
      assert(!tx(op,action));assert.equal(wallet.stock[result.gear.id],(before[result.gear.id]??0)+1);
      assert.equal(wallet.coins,coins);assert.equal(tally(wallet.gold),100);
      gearCount++;continue;
    }
    if(item.id==='chest')continue;
    const action={...e,prize:item.id,walking:true,ticket};
    assert(!tx('find',{...action,walking:false}));
    const [currency,amount,label]=spec.prizes[item.id],before=wallet[currency]??0;
    assert.equal(tx('find',action).label,label);assert(!tx('find',action));
    assert.equal(wallet[currency],before+amount);assert.equal(parseInt(label),amount);gifts++;
    if(item.id===15)wallet=JSON.parse(JSON.stringify(wallet));
  }
  endVisit(ticket);
  assert.equal(islandProgress(wallet.gold,e.key).length,spec.boxes);
  if(spec.fee){
    const before=wallet.coins;
    assert(!tx('sail',{...e,walking:true}));assert.equal(wallet.coins,before);
  }
  assert.equal(wallet.gold.beans,0);
  assert(!remainingSite(wallet.gold,e));clearModels(scene);
}
assert.equal(tally(treasure(wallet)),100);
assert.equal(gifts,1248);
assert.equal(gearCount,663);
console.log('PASS 52 islands, 52 main chests, 650 D boxes, 1248 A/B/C gifts reachable and no repeat rewards.');
for(const seed of [0,12345]){
  for(let i=0;i<13;i++){
    const w=createWorld(i,seed,seed);w.group.updateMatrixWorld(true);
    for(let f=0;f<SITES[i].length;f++){
      const floor=w.floors?.[f],group=floor?.group??w.group,y=floor?.baseY??0,observer=floor?.observer??observerPosition(i,f);
      addWalkAccess(group,i===12?f:i,y);if(floor?.merged)connectWalkDecks(group,y);
      const area=new WalkScene(group,y),spawn=area.spawn(),at=spawn.position.clone().add(new V(0,1.65,0));
      const sites=new T.Group(),test=[];
      for(const e of floorLoot(i,f)){
        // The carpet can be placed only after reaching the pad. Check from a walkable edge of it.
        let eye=observer;
        if(e.kind==='pad'){
          const [x,py,z]=e.xyz;
          eye=Array.from({length:16},(_,k)=>new V(x+Math.sin(k*Math.PI/8),py+1.65,z+Math.cos(k*Math.PI/8)))
            .find(p=>area.clear(p.x,p.z,py)&&area.ground(p.x,p.z,py+.35)!==null);
          assert(eye,e.key);
        }
        const m=makeSite(sites,e,e.kind==='house'?0:Math.atan2(eye.x-e.xyz[0],eye.z-e.xyz[2]),false);
        if(e.kind==='house'){
          bindHost(m,group,eye);
          assert(m.host&&m.host.material!==m.original&&m.glow,'linked prop '+i+'/'+f);
          assert(!m.ore.visible);
        }
        if(e.kind==='pad'){
          const [x,py,z]=e.xyz;
          assert(area.clear(x,z,py)&&area.ground(x,z,py+.35)!==null);
          assert(m.point.distanceTo(at)<17&&m.point.distanceTo(eye)<2.65);
        }
        test.push({m,eye});
      }
      sites.updateMatrixWorld(true);
      for(const {m,eye} of test){
        const dir=m.point.clone().sub(eye).normalize();
        ray.set(eye,dir);ray.far=Infinity;
        if(m.kind==='house'){
          const hit=ray.intersectObject(group,true).find(h=>h.object.visible&&!h.object.userData.background);
          assert(hit?.object===m.host,'host blocked '+m.key);
          const original=m.original;
          emerge(m);animateSite(m,2,2);sites.updateMatrixWorld(true);
          assert(m.host.material===original&&m.ore.visible);
          unbindHost(m);ray.set(eye,m.point.clone().sub(eye).normalize());
        }
        const first=ray.intersectObject(sites,true).find(h=>{
          const obj=h.object.userData.goldEntry;
          return !obj.ore||obj.ore.visible||!obj.ore.getObjectById(h.object.id);
        });
        const id=seed+' '+m.key;
        assert.equal(first?.object.userData.goldEntry.key,m.key,'aim '+id);
        if(!floor?.merged&&m.kind!=='pad')assert(Math.abs(Math.atan2(dir.x,-dir.z)-CENTER_YAW)<PAN_LIMIT&&Math.asin(dir.y)>-1.15,id);
        ray.far=first.distance-.025;
        const blocked=ray.intersectObject(group,true).some(h=>h.object.visible&&!h.object.userData.background);
        assert(!blocked,'blocked '+id);
        if(m.kind==='pit'){
          emerge(m);animateSite(m,2,2);assert(m.ore.visible&&!m.worm);
        }
      }
      clearModels(sites);
    }
    disposeWorld(w);
  }
}
console.log('PASS two map seeds, 28 floors, 253 visible locations and 112 landings for 100 unique finds.');
