import assert from 'node:assert/strict';
import {applyArmory,newWallet,WEAPONS,saleCount,coinBalance} from './dist/armory-state.js';
import {treasure,tally,floorLoot,islandProgress,chestOpened,islandSpec,remainingSite,endVisit,islandClock,ISLAND_REFRESH,catalog} from './dist/gold-state.js';
import {buildIsland,inPickupRange,nearby} from './dist/gold-island.js';
import {skyRide} from './dist/gold-sky.js';
import {clearModels} from './dist/gold-models.js';
import * as T from './dist/vendor/three.module.js';

const copy=w=>JSON.parse(JSON.stringify(w));
for(const [id,item] of Object.entries(WEAPONS)){
  let wallet=newWallet();
  wallet.stock[id]=6;
  const sell=quantity=>applyArmory(wallet,{type:'sell',id,quantity});
  for(const quantity of [0,-1,1.5,7,Number.NaN])assert(!sell(quantity));
  assert.equal(sell(1).amount,item.price/4);
  assert.equal(coinBalance(wallet),item.price/4);
  wallet=copy(wallet);
  assert.equal(sell(3).amount,3*item.price/4);
  assert.equal(wallet.coins,item.price);assert.equal(wallet.saleQuarters,0);
  wallet.selected=id;
  assert.equal(saleCount(wallet,id),1);
  wallet.selectedStack={[id]:2};assert.equal(saleCount(wallet,id),0);assert(!sell(1));
  delete wallet.selectedStack;
  assert(!sell(2));assert(sell(1));assert(!sell(1));
  assert.equal(wallet.stock[id],1);assert.equal(wallet.selected,id);
  assert(!applyArmory(wallet,{type:'sell',id:'invalid'}));
  assert(!applyArmory(wallet,{type:'sell',id:'__proto__'}));
}
console.log('PASS 25% resale on all '+Object.keys(WEAPONS).length+' items, exact quarter-coins, quantities, stock and reservations.');

assert.equal(ISLAND_REFRESH,300000);
const pads=floorLoot(0,0).filter(e=>e.kind==='pad');
const start=1_900_000_000_000;
for(const pad of pads){
  const cfg=islandSpec(pad.number),key=pad.key;
  let wallet=newWallet(),now=start,ticket=null;
  wallet.gold=treasure(wallet);wallet.coins=600;wallet.gold.beans=10;wallet.gold.carpet=true;
  const tx=(op,prize)=>applyArmory(wallet,{type:'gold',...pad,op,prize,ticket,walking:true,atChest:true},now);
  const enter=()=>{if(cfg.fee||cfg.beans){ticket=tx(cfg.fee?'sail':'plant').ticket;assert(ticket);}};
  enter();
  if(pad.number%2)assert(tx('take'));
  for(let i=0;i<cfg.boxes-1;i++)assert(tx('find',i));
  now+=600000;wallet=copy(wallet);
  assert.equal(islandProgress(treasure(wallet,now),key).length,cfg.boxes-1);
  assert(!wallet.gold.islandReadyAt[key]);
  assert(tx('find',cfg.boxes-1));
  if(!(pad.number%2)){
    assert(!wallet.gold.islandReadyAt[key]);
    assert(tx('take'));
  }
  endVisit(ticket);
  const at=wallet.gold.islandReadyAt[key],unique=tally(wallet.gold);
  assert.equal(unique,pad.number<2?1:0);
  assert.equal(at,now+300000);assert.equal(islandClock(at,now),'05:00');
  const legacy=copy(wallet);
  delete legacy.gold.islandReadyAt;
  assert(remainingSite(treasure(legacy,now),pad));assert.equal(tally(legacy.gold),unique);
  now=at-1;wallet=copy(wallet);
  assert(!remainingSite(treasure(wallet,now),pad));
  assert.equal(islandClock(at,now),'00:01');
  const [balance,beans]=[wallet.coins,wallet.gold.beans];
  assert(!tx('sail'));assert(!tx('plant'));assert(!tx('take'));assert(!tx('find',0));
  assert.equal(wallet.coins,balance);assert.equal(wallet.gold.beans,beans);
  now=at;wallet=copy(wallet);
  assert(remainingSite(treasure(wallet,now),pad));assert(!chestOpened(wallet.gold,pad));
  assert.equal(islandProgress(wallet.gold,key).length,0);
  assert.equal(tally(wallet.gold),unique);
  enter();
  if(pad.number<2){
    // Even when the original 100 gold are complete, the chest stays non-gold.
    for(const item of catalog)wallet.gold.collected[item.key]=true;
  }
  for(let round=0;round<2;round++){
    const before=tally(wallet.gold);
    const award=tx('take');
    if(pad.number<2){assert(award.repeat);assert(!award.count&&!award.tier);}
    if(pad.number===2)assert.equal(award.fragments,3);
    if(pad.number===3)assert.equal(award.gear.tier,'super');
    assert(!tx('take'));assert.equal(tally(wallet.gold),before);
    for(let i=0;i<cfg.boxes;i++)assert(tx('find',i));
    assert(!tx('find',0));assert.equal(wallet.gold.islandReadyAt[key],now+300000);
    now+=300000;wallet=copy(wallet);
  }
  endVisit(ticket);
}
console.log('PASS A/B/C/D: full-clear timer in either order, offline reload, free in-place refresh, repeat chests and preserved gold.');

globalThis.innerWidth=1280;globalThis.innerHeight=720;
for(let n=0;n<4;n++){
  const scene=new T.Scene(),seed=n===3?39:n;
  const island=buildIsland(scene,seed,()=>{},()=>({}));
  const cam=new T.PerspectiveCamera(63,16/9,.04,220);
  const main=island.items.at(-1),ordinary=island.items[0];
  assert(!inPickupRange(island,main,main.point.clone().add(new T.Vector3(3.01,0,0))));
  assert(inPickupRange(island,main,main.point.clone().add(new T.Vector3(3,0,0))));
  assert.equal(inPickupRange(island,ordinary,ordinary.point),n===3);
  for(const [i,item] of island.items.entries()){
    if(n!==3&&item.id!=='chest')continue;
    const {x,z}=item.point;
    const dx=Math.abs(x)>Math.abs(z)?Math.sign(x):0,dz=dx?0:Math.sign(z);
    cam.position.set(x+1.95*dx,1.7,z+1.95*dz);
    cam.lookAt(x+4*dx,1.7,z+4*dz);cam.updateMatrixWorld();
    assert.equal(nearby(island,cam)?.id,item.id,'chest behind the player '+i);
    item.taken=true;assert.notEqual(nearby(island,cam)?.id,item.id);item.taken=false;
  }
  const wall=new T.Mesh(new T.BoxGeometry(1,4,5),new T.MeshBasicMaterial());
  wall.position.copy(main.point);wall.position.x+=1.2;wall.updateMatrixWorld();
  island.occluders.push(wall);
  cam.position.copy(main.point);cam.position.x+=2.5;
  assert.notEqual(nearby(island,cam)?.id,'chest');
  clearModels(scene);
  const ride=skyRide(true,seed);
  ride.draw({render(){}},.02);ride.mark('chest');ride.mark(0);ride.restock();ride.draw({render(){}},.02);
  assert(!ride.target());ride.dispose();
}
console.log('PASS 3 m automatic chest pickup, facing away, no pickup through walls, gifts manual, scene restock.');
