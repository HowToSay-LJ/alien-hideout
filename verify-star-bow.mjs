import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {starBow,bowTargets} from './dist/star-bow.js';
import {bowCount,stats,hitVisitor,visitorHealth,createItem,spendSwing} from './dist/forge-state.js';
import {planMirrors,splitMirrors} from './dist/forge-mirror.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {hitPower} from './dist/game-settings.js';
const eye=new T.Vector3(),scene=new T.Scene(),camera=new T.PerspectiveCamera();
const targets=()=>Array.from({length:60},(_,id)=>({group:new T.Group(),focus:new T.Vector3(1,1,-id-2),id,floor:0}));
const wallet={},item=createItem(wallet,{kind:'bow',id:'sun',ms:4000,errors:0,points:{power:12,speed:88,range:0,life:0}});
assert.equal(item.power,50.4);assert.equal(item.speed,7.52);assert.equal(bowCount(item),6);
const world={targets:targets()},run={floor:0,status:'active',found:[]};
const src=readFileSync('dist/game.js','utf8');
const noop=()=>{};
const context={world,run,carriedBlade:item,walker:{eye},camera,mode:'play',document:{hidden:false},modal:null,walkPaused:false,
 attackAllowed:()=>true,dragonFX:null,bowTargets,performance,yaw:0,explorer:{swing:noop},useSwing:async(id,valid)=>valid()?spendSwing(wallet,id):null,
 toast:m=>{throw Error(m)},resolveForgeHits:null};
const impact=(bow,hits)=>{
 assert.equal(hits.length,new Set(hits.map(h=>h.a.id)).size);
 assert(hits.length<=18);
 for(const {a} of hits){
   if(!hitVisitor(run,a.id,Math.min(90,hitPower(bow.power)))){run.found.push(a.id);a.found=true;}
 }
};
context.bowFX=starBow(scene,impact);
const tick=vm.runInNewContext(src.slice(src.indexOf('let bowPending'),src.indexOf('function stepBlade'))+'stepBow',context);
await tick(.01);
context.modal=true;await tick(1);assert.equal(visitorHealth(run,0),100);
context.modal=false;
for(let i=0;i<7;i++)await tick(1/60);
assert.equal(run.found.length,0);assert.equal(visitorHealth(run,0),49.6);
let frames=7;
while(run.found.length<60&&frames<300){await tick(1/60);frames++;}
assert.equal(run.found.length,60);
const cost=item.life-item.durability;
await tick(1);assert.equal(item.life-item.durability,cost);
assert.equal(bowCount(JSON.parse(JSON.stringify(item))),6+Math.floor(cost/2));
assert.equal(bowCount({...item,durability:1}),18);
function mirror(copies){
 const r={floor:0,found:[],mirrorCrews:{m:copies}},list=targets();
 const sword={...stats('mirror',{power:48,copies:52,speed:0,life:0}),id:'m',durability:150};
 let count=0;
 while(r.found.length<60&&count++<100){
   const p=planMirrors(sword,list,r,eye);p.commit();let captures=0;
   for(const h of p.hits)if(!hitVisitor(r,h.a.id,h.damage)){captures++;h.a.found=true;r.found.push(h.a.id);}
   splitMirrors(r,sword,captures);
 }
 return count;
}
assert(frames/60<mirror(0)-1);
console.log({bowSeconds:frames/60,cost,mirrorVolleys:mirror(0),chargedMirrorVolleys:mirror(10000)});