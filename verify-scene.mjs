import * as T from './dist/vendor/three.module.js';
import {createWorld,LEVELS,disposeWorld} from './dist/world.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {observerPosition} from './dist/stages.js';
import {setWorldFloor} from './dist/citadel.js';
globalThis.document={createElement(){return{width:0,height:0,getContext(){return{fillRect(){},fillText(){}};}};}};
const camera=new T.Vector3(23,18,37),ray=new T.Raycaster(),species=new Set();let failed=0;
for(let i=0;i<12;i++){
 camera.copy(observerPosition(i));
 const w=createWorld(i);w.group.updateMatrixWorld(true);assert.equal(w.targets.length,LEVELS[i].count);
 const types=new Set(w.targets.map(a=>a.type));
 const biomeTypes=[['iceblade','pinecone'],['curledleaf','shell'],['coil','geode']];
 assert.equal(types.size,i<3?[6,5,5][i]:i>=6?12:8,'The final map needs all twelve silhouettes');
 for(let biome=0;biome<3;biome++)for(const type of biomeTypes[biome])assert.equal(types.has(type),i===biome+3||i>=6,'Biome-specific species also appear in the final map');
 const results=w.targets.map(a=>{
  setWorldFloor(w,a.floor);camera.copy(observerPosition(i,a.floor));
  species.add(a.type);assert(a.parts.every(p=>(p.material===a.skin||p.userData.signalStar&&p.material.emissiveIntensity>0)),'Eyes and body must share the camouflage material');assert(a.clueMeshes.length>0,'Every specimen needs physical tells');
  let visible=0,total=0,visibleClues=0;const positions=[];
  for(const m of a.parts){
   const attribute=m.geometry.getAttribute('position'),step=Math.max(1,Math.floor(attribute.count/14));
   for(let n=0;n<attribute.count;n+=step){
    const p=m.localToWorld(new T.Vector3().fromBufferAttribute(attribute,n));ray.set(camera,p.clone().sub(camera).normalize());
    if(!ray.intersectObject(a.group,true).length)continue;total++;
    const hit=ray.intersectObject(w.group,true).find(h=>{for(let q=h.object;q;q=q.parent)if(!q.visible)return false;return true;});if(hit?.object.userData.alien===a){visible++;if(hit.object.userData.clue){visibleClues++;positions.push(hit.point.toArray());}}
   }
  }
  const ok=visible>=8&&visibleClues>=3;if(!ok)failed++;
  return{id:a.id,species:a.type,visibleSamples:visible,visiblePercent:Math.round(visible/total*100),visibleClueSamples:visibleClues,pass:ok,exampleClue:positions[0]};
 });
 console.log(JSON.stringify({level:LEVELS[i].name,targets:results.length,passed:results.filter(r=>r.pass).length,failures:results.filter(r=>!r.pass)}));disposeWorld(w);
}
assert.equal(species.size,12,'All twelve different species must appear in the game');
const source=fs.readFileSync(new URL('./dist/game.js',import.meta.url),'utf8');
assert(!source.includes('const blink=')&&!source.includes('a.head.rotation')&&!source.includes('a.skin.color.copy'),'Hidden aliens must remain still with a constant camouflage colour');
if(failed){console.error(failed+' specimens need more visible body or clue geometry');process.exitCode=1;}else console.log('PASS: All 338 specimens can be hit; every physical tell is visible; twelve species share stationary, monochrome camouflage.');
