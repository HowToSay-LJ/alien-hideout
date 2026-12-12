import * as T from './vendor/three.module.js';
import {GravityGeometry,planPull} from './gravity-navigation.js';
import {PULL_SPEED} from './gravity-state.js';

const vector=values=>new T.Vector3().fromArray(values);
function applyPosition(visitor,point){
 const group=visitor.group;
 group.position.copy(group.parent.worldToLocal(point.clone()));visitor.originY=group.position.y;
 group.updateWorldMatrix(false,true);
}
export class GravityField{
 constructor(world,run){
  this.world=world;this.run=run;this.areas=new Map();this.jobs=new Map();this.cursor=0;
  for(const a of world.targets){const move=run.gravityMoves[a.id];if(move)applyPosition(a,vector(move.position));}
 }
 cast(point,eye,floor){
  let count=0;
  for(const a of this.world.targets){
   if(a.found||(a.floor??0)!==floor)continue;
   const moves=this.run.gravityMoves;
   const move=moves[a.id]??={position:a.group.getWorldPosition(new T.Vector3()).toArray(),path:[],casts:[]};
   move.casts.push({point:point.toArray(),eye:eye.toArray()});count++;
  }
  return count;
 }
 forget(id){this.jobs.delete(id);delete this.run.gravityMoves[id];}
 step(seconds,floor){
  if(seconds<=0)return;
  const waiting=[];
  for(const a of this.world.targets){
   const move=this.run.gravityMoves[a.id];
   if(!move)continue;
   if(a.found){this.forget(a.id);continue;}
   if((a.floor??0)!==floor||!move.casts.length)continue;
   if(!move.path.length){waiting.push(a);continue;}
   let distance=PULL_SPEED*seconds;
   const position=vector(move.position);
   while(distance>0&&move.path.length){
    const next=vector(move.path[0]),gap=position.distanceTo(next);
    if(gap>distance){position.lerp(next,distance/gap);break;}
    position.copy(next);distance-=gap;move.path.shift();
   }
   applyPosition(a,position);move.position=position.toArray();
   if(!move.path.length)move.casts.shift();
  }
  if(!waiting.length)return;
  if(!this.areas.has(floor)){
   const deck=this.world.floors?.[floor];
   this.areas.set(floor,new GravityGeometry(deck?.group||this.world.group,deck?.baseY||0));
  }
  // Spread difficult routes across frames so the player can keep aiming.
  const deadline=performance.now()+4;
  for(let i=0;i<waiting.length;i++){
   const a=waiting[this.cursor++%waiting.length],move=this.run.gravityMoves[a.id];
   if(!this.jobs.has(a.id)){
    const origin=vector(move.position),height=Math.max(.13,a.group.localToWorld(a.focus.clone()).y-origin.y);
    const offset=new T.Vector3(0,height,0),cast=move.casts[0];
    this.jobs.set(a.id,{height,search:planPull(this.areas.get(floor),origin.add(offset),vector(cast.point).add(offset),vector(cast.eye),height*.65)});
   }
   const job=this.jobs.get(a.id),result=job.search.next();
   if(result.done){
    this.jobs.delete(a.id);
    move.path=result.value.map(([x,y,z])=>[x,y-job.height,z]);
    if(!move.path.length)move.casts.shift();
   }
   if(performance.now()>=deadline)break;
  }
 }
}
