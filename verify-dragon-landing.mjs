import * as T from './dist/vendor/three.module.js';
import {WalkScene,Walker} from './dist/walking.js';
import {dragons} from './dist/dragons.js';
import {dragonPlay} from './dist/dragon-play.js';
import assert from 'node:assert/strict';
const status={hidden:true,style:{}};
globalThis.document={getElementById:()=>status};
for(const manual of [true,false]){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),run={floor:0,status:'active'},world={targets:[]};
 const floor=new T.Mesh(new T.BoxGeometry(100,1,100));floor.position.y=-.5;scene.add(floor);
 const player=new Walker(new WalkScene(scene));
 const fx=dragonPlay(scene,()=>{},()=>{},()=>{});
 const tick=()=>fx.frame(.05,run,world,true,player);
 fx.cast({},dragons[0],run,world,0,player.eye,camera);
 fx.rideKey('KeyY');fx.rideKey('KeyY');
 for(let i=0;i<100;i++)tick();
 for(let i=0;i<100;i++){player.fly(.05,0,0,0,1);tick();}
 assert(Math.abs(player.position.y-40)<1e-6);
 if(manual)fx.rideKey('KeyY');else for(let i=0;i<800;i++)tick();
 assert(fx.mounted().landing);
 const height=player.position.y;
 fx.frame(.05,run,world,false,player);
 assert.equal(player.position.y,height);
 fx.rideKey('KeyY');
 for(let i=0;i<220&&fx.mounted();i++){
   const y=player.position.y;tick();
   assert(y-player.position.y<=.301);
   if(player.position.y>0)assert(fx.mounted());
 }
 assert.equal(fx.mounted(),null);assert(player.grounded);assert.equal(player.position.y,0);
 assert.equal(player.velocityY,0);
 console.log(manual?'Y dismount OK':'Expiry landing OK');
}