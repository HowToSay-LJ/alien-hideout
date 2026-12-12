import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {createWorld,disposeWorld,LEVELS} from './dist/world.js';
import {STAGES,foundation} from './dist/stages.js';
globalThis.document={createElement(){return{width:0,height:0,getContext(){return{fillRect(){},fillText(){}};}};}};
for(let level=2;level<12;level++){
 const start=performance.now(),world=createWorld(level,1234,5678),floors=world.floors||[{group:world.group}];
 const additions=floors.map(f=>f.group.userData.settlementCount),coverage=[];
 for(const f of floors){
  const structures=[];f.group.traverse(m=>{if(!m.isMesh||m.userData.walkDecoration||m.userData.background||m.userData.alien||m.userData.pickup)return;const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3());if(s.y>1.3&&Math.min(s.x,s.z)>1.8&&Math.max(s.x,s.z)<26)structures.push(b);});
  const stage=STAGES[level],base=foundation(level),distances=[];
  for(let x=-stage.width/2+5;x<stage.width/2-5;x+=5)for(let z=-stage.depth/2+5;z<stage.depth/2-5;z+=5){const p=new T.Vector3(x,0,z).applyAxisAngle(new T.Vector3(0,1,0),base.rotation).add(base.center);distances.push(Math.min(...structures.map(b=>Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z)))));}
  distances.sort((a,b)=>a-b);const p90=distances[Math.floor(distances.length*.9)],maximum=distances.at(-1);coverage.push({p90:+p90.toFixed(1),maximum:+maximum.toFixed(1)});
  assert(p90<=14,LEVELS[level].name+': 90% must be near substantial scenery: '+p90);assert(maximum<=25,LEVELS[level].name+': No long empty run between structures: '+maximum);
 }
 console.log(JSON.stringify({name:LEVELS[level].name,additions,metresToStructure:coverage,ms:Math.round(performance.now()-start)}));
 assert.equal(world.targets.length,LEVELS[level].count);assert(additions.every(n=>n>0));disposeWorld(world);
}
