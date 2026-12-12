import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {ringInfo,ringTrade,ringSave,ringKey,ringResume,saveRingRun,ringRandom,ringJackpots} from './dist/ring-state.js';
import {ringMap,createRingWorld} from './dist/ring-world.js';
import {setWorldFloor} from './dist/citadel.js';
import {customObserver} from './dist/custom-world.js';
import {disposeWorld} from './dist/world.js';
import {newWallet} from './dist/armory-state.js';
import {WALLET,capture} from './dist/save-store.js';
import {ringChange} from './dist/ring-store.js';
import {castCount,castsComplete,restoreSkillProgress,skillBudget,installRingSkill} from './dist/ring-powers.js';
import {createRingPlay} from './dist/ring-play.js';
import {LOADOUTS,freshMission,resolveMission} from './dist/mission.js';
import {CUSTOM_LEVEL,supplySpecs} from './dist/custom-map.js';
import {registerSupplyLayout} from './dist/supplies.js';

globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
const skillKinds=new Set();
// Check both control paths, with real encounters and a minimal button and hotkey fixture.
function testRingInputs(stage,world){
  const original=globalThis.document;
  let keydown,button,pick,ui;
  const buttons=[];
  const label={},count={},classList={toggle(){}};
  globalThis.document={body:{classList},getElementById:()=>({append(){},hidden:false}),
    createElement:tag=>{
      if(tag!=='button')return {append(){}};
      const b={classList,querySelector:k=>k==='b'?count:label,setAttribute(){}};buttons.push(b);return b;
    }};
  globalThis.window={addEventListener:(event,cb)=>{if(event==='keydown')keydown=cb;}};
  try{
    let run;
    const act=world.encounters.tasks[0];
    let aimed=act;
    function useSpot(id){
      const result=world.encounters.interact(aimed,run,id);
      if(result.spent)ui.select(false);
      ui.update(run);
    }
    ui=installRingSkill(stage,quick=>quick?useSpot(stage.need.id):ui.select(!ui.armed));
    [button,pick]=buttons;
    assert.equal(button.id,'ringSkill');assert.equal(pick.id,'pickRingSkill');
    for(const path of ['button','key','select']){
      run={floor:act.floor,status:'active'};
      world.encounters.sync(run);ui.update(run);
      useSpot(null);assert.equal(act.target.group.visible,false);
      const before=skillBudget(stage,run).left;
      pick.onclick();assert(ui.armed);
      keydown({key:'Escape',target:{},preventDefault(){},stopImmediatePropagation(){}});
      assert(!ui.armed);assert.equal(skillBudget(stage,run).left,before);
      const attempt=()=>{
        if(path==='button')button.onclick();
        else if(path==='select'){
          pick.onclick();assert(ui.armed);
          useSpot(ui.armed?stage.need.id:null);
        }else keydown({key:'f',code:'KeyF',target:{},preventDefault(){}});
      };
      aimed=null;attempt();assert(!ui.armed);
      assert.equal(skillBudget(stage,run).left,before-1);
      assert.equal(act.target.group.visible,false);
      aimed=act;attempt();
      assert(!ui.armed);assert.equal(act.target.group.visible,true);
      assert.equal(skillBudget(stage,run).left,before-2);
      assert.equal(button.disabled,stage.guarded===1);
      assert.equal(castCount(stage,run.ringCasts),1);
    }
  }finally{globalThis.document=original;delete globalThis.window;}
}
const store={getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}};
const wallet={...newWallet(),coins:45858321,lotteryCoins:7150,inventory:[{id:'test-item'}],extra:{foo:42}};
const ids=count=>Array.from({length:count},(_,i)=>i);
const random=ringRandom(432);
assert(ringTrade(wallet,{type:'openRings'},random));
assert(!ringTrade(wallet,{type:'openRings'},random));
const proofs=new Map();
const win=(s,found=ids(s.count),rng=random)=>ringTrade(wallet,{type:'winRing',id:s.id,found,ringCasts:proofs.get(s.id)},rng);
let seen=0,first=0,hidden=[],scenes=0;
const ray=new T.Raycaster();
function visibility(stage,world,map){
  for(const a of world.targets){
    const origin=world.ringRoom?.index===a.floor?world.ringRoom.observer:customObserver(map,a.floor);
    const deck=world.floors?.[a.floor]?.group??world.group;
    const aims=[a.group.localToWorld(a.focus.clone()),...a.parts.map(p=>p.getWorldPosition(new T.Vector3()))];
    let visible=false;
    for(let i=0;i<aims.length;i++){
      ray.set(origin,aims[i].sub(origin).normalize());
      const hit=ray.intersectObject(deck,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
      if(hit?.object.userData.alien===a){visible=true;if(!i)first++;break;}
    }
    if(!visible){
      let blocker=ray.intersectObject(deck,true)[0]?.object;
      while(blocker?.parent&&blocker.parent!==deck)blocker=blocker.parent;
      hidden.push([stage.id,stage.need?.id,stage.theme.name,a.id,a.type,a.floor,a.group.position.toArray().map(Math.round),
        map.objects.find(o=>o.id===blocker?.userData.editorId)?.type,blocker?.position.toArray().map(Math.round)]);
    }
    seen++;
  }
}
for(let r=0;r<100;r++){
  const old=wallet.rings,prev=old.levels;
  assert.equal(new Set(prev.map(s=>s.theme)).size,10);
  for(let i=1;i<10;i++){
    const s=ringInfo(old,prev[i].id);
    assert(s.blocked);
    assert(!win(s));
    const map=ringMap(s),n=s.count-s.guarded;
    assert.equal(map.spots.length,s.guarded);
    assert.equal(map.objects.filter(a=>a.group==='alien').length,n);
    assert(!supplySpecs(map).length);
    if(r<Number(process.argv[2]||3)){
      const world=createRingWorld(map);
      assert.equal(world.targets.length,n);
      assert.equal(world.pickups.length,0);
      let lockCount=0;
      world.group.traverse(o=>{if(o.userData.ringBarrier){lockCount++;assert(!o.userData.alien)}});
      if(s.kind===7)assert.equal(lockCount,0);else assert(lockCount>0);visibility(s,world,map);scenes++;disposeWorld(world);
    }
    const run={found:ids(n),status:'won'};
    saveRingRun(s,run,store);
    assert.equal(ringResume(s,{},ringSave(s.id,store)).status,'waiting');
    assert(!win(s,run.found));
  }
  for(let i=0;i<10;i++){
    const s=ringInfo(wallet.rings,prev[i].id);
    assert(!s.blocked&&!s.done);
    const map=ringMap(s);
    assert(!map.objects.some(o=>o.group==='box'));
    const objects=map.objects.filter(o=>o.group==='alien');
    assert.equal(objects.length,s.count);
    if(i>0){
      assert.deepEqual(objects.filter(o=>!o.guarded),ringMap({...s,blocked:true}).objects.filter(o=>o.group==='alien'));
      const resumed=ringResume(s,{status:'active'},ringSave(s.id,store));
      assert.deepEqual(resumed.found,ids(s.count-s.guarded));
      assert.equal(resumed.status,'active');
    }
    if(s.need?.skill){
      skillKinds.add(s.kind);
      assert(!win(s),'all IDs without mandatory skill must be rejected');
      const valid=Object.fromEntries(ids(s.guarded).map(j=>[s.count-1-j,s.need.id]));
      const wrong={...valid,[s.count-1]:'other-tool'};
      assert(!ringTrade(wallet,{type:'winRing',id:s.id,found:ids(s.count),ringCasts:wrong}));
      const oldFound=[0,s.count-1];
      const restored=restoreSkillProgress(s,{run:{found:oldFound,ringPowers:{},ringReveals:ids(s.count)}});
      assert.deepEqual(restored.found,oldFound);
      assert.equal(castCount(s,restored.ringCasts),1);assert(!restored.ringPowers&&!restored.ringReveals);
      proofs.set(s.id,valid);
    }
    if(r<Number(process.argv[2]||3)){
      LOADOUTS[CUSTOM_LEVEL]={ammo:s.ammo,seconds:s.seconds,hints:s.hints};
      registerSupplyLayout(CUSTOM_LEVEL,supplySpecs(map));
      const world=createRingWorld(map);
      const run=freshMission(CUSTOM_LEVEL,[],0,0);
      const play=createRingPlay(s);assert(play.task);
      assert.deepEqual(world.targets.map(a=>a.id),ids(s.count));
      const enc=world.encounters;
      if(s.need?.skill&&r===0)testRingInputs(s,world);
      if(enc){
        enc.sync(run);
        for(const act of enc.actions){
          if(act.mistake)continue;
          const deck=world.floors?.[act.floor]?.group??world.group;
          const origin=world.ringRoom?.index===act.floor?world.ringRoom.observer:customObserver(map,act.floor);
          const centers=[act.group.localToWorld(act.focus.clone())];
          act.group.traverse(o=>{if(o.isMesh)centers.push(o.getWorldPosition(new T.Vector3()))});
          if(!centers.some(center=>{
            ray.set(origin,center.sub(origin).normalize());
            const hit=ray.intersectObject(deck,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
            return hit?.object.userData.ringAction===act;
          }))hidden.push([s.id,s.kind,act.hint]);
        }
        for(const a of enc.tasks)assert.equal(a.target.group.visible,false);
        if(world.ringRoom){
          assert.notEqual(world.ringRoom.group.children[0].material,world.floors[0].group.children[0].material);
          assert.equal(world.floors[0].group.children[0].material.color.getHex(),s.theme.ground);
          assert.equal(world.floors.length,s.floors+1);
          assert.equal(enc.gates.length,s.kind===7?s.guarded:1);
          for(const [j,g] of enc.gates.entries()){
            const response=enc.interact(g,run);
            assert.equal(response.room,j===enc.gates.length-1?s.floors:undefined);
          }
          assert.equal(enc.interact(enc.gates[0],run).room,s.floors);
          setWorldFloor(world,s.floors);
          assert.deepEqual(world.floors.filter(f=>f.group.visible).map(f=>f.index),[s.floors]);
          setWorldFloor(world,s.floors-1);
          assert(!world.ringRoom.group.visible);
          for(const f of world.floors)f.group.visible=true;
        }
        run.floor=s.floors-1;
        if(s.kind===8){
          assert(enc.interact(enc.tasks.at(-1),run,s.need.id).spent);
          assert.equal(run.ringCasts,undefined);
        }
        if(s.kind===9){
          assert(enc.interact(enc.actions.find(a=>a.mistake),run,s.need.id).spent);
          assert.equal(run.ringCasts,undefined);
        }
        if(s.need?.skill){
          const start=skillBudget(s,run);
          assert.equal(start.limit,[0,12,16,20][s.guarded]);
          assert.equal(start.left,start.limit-(s.kind===8||s.kind===9?1:0));
          const empty={floor:0,status:'active',found:[]};
          for(let j=0;j<start.limit;j++){
            const result=enc.interact(null,empty,s.need.id);
            assert(result.spent);
            assert.equal(skillBudget(s,empty).left,start.limit-j-1);
            assert.equal(empty.status,j===start.limit-1?'lost':'active');
          }
          assert.equal(empty.reason,'ringSkill');
          if(r===0){
            const original=globalThis.document,nodes={};
            globalThis.document={getElementById:id=>nodes[id]??={}};
            try{
              play.settle({result:{}},empty);
              assert(nodes.winTitle.textContent.includes(s.need.name));
              assert(nodes.winText.textContent.includes('本关失败'));
              assert.equal(nodes.nextBtn.textContent,'重新挑战本关');
            }finally{globalThis.document=original;}
          }
          assert(!enc.interact(enc.tasks[0],empty,s.need.id).spent);
          assert.equal(castCount(s,empty.ringCasts),0);
          const comeback=ringResume(s,freshMission(CUSTOM_LEVEL,[],0,0),{id:s.id,blocked:false,toolRules:1,run:empty});
          assert.equal(comeback.status,'active');
          assert.equal(skillBudget(s,comeback).left,start.limit);
          const other={floor:run.floor,status:'active'};
          if(s.guarded>1){
            enc.interact(enc.tasks[0],other,s.need.id);
            const duplicate=enc.interact(enc.tasks[0],other,s.need.id);
            assert(duplicate.spent&&!duplicate.revealed);
            assert.equal(skillBudget(s,other).left,start.limit-2);
            assert.equal(castCount(s,other.ringCasts),1);
            const tooLate={floor:run.floor,status:'active',ringMisses:start.limit-1};
            const hit=enc.interact(enc.tasks[0],tooLate,s.need.id);
            assert(hit.revealed);assert.equal(tooLate.status,'lost');assert.equal(tooLate.reason,'ringSkill');
          }
          enc.sync(run);
          run.floor=-1;
          assert(enc.interact(enc.tasks[0],run,s.need.id).spent);
          run.floor=s.floors-1;
          while(skillBudget(s,run).left>s.guarded)assert(enc.interact(null,run,s.need.id).spent);
          assert.equal(skillBudget(s,run).left,s.guarded);
          const saved=JSON.parse(JSON.stringify(run));
          assert.deepEqual(skillBudget(s,saved),skillBudget(s,run));
          assert.equal(skillBudget(s,freshMission(CUSTOM_LEVEL,[],0,0)).left,start.limit);
        }
        for(const [j,t] of enc.tasks.entries()){
          run.floor=t.floor;
          if(s.need.skill){
            enc.hint(t.target,run);
            assert.equal(t.target.group.visible,false);
            assert(!enc.interact(t,run).revealed);
            assert(!enc.interact(t,run,'wrong-tool').revealed);
            assert.equal(t.target.group.visible,false);
            assert.equal(castCount(s,run.ringCasts),j);
          }
          assert.equal(enc.interact(t,run,s.need.skill?s.need.id:null).revealed,t.target);
          assert(t.target.group.visible);
          const before=JSON.stringify(run);
          enc.interact(t,run);
          assert.equal(JSON.stringify(run),before);
          assert.equal(run.status,'active','last successful reveal must not end the run');
          if(s.need.skill){
            assert.equal(castCount(s,run.ringCasts),j+1);
            assert.equal(skillBudget(s,run).left,s.guarded-j-1);
            assert.equal(enc.tasks.filter(task=>task.target.group.visible).length,j+1);
          }
        }
        assert(castsComplete(s,run.ringCasts));
        if(s.need.skill)proofs.set(s.id,run.ringCasts);
        enc.frame(run,1,1);enc.sync(run);
        if(r<3){
          const copy=createRingWorld(map),savedRun=JSON.parse(JSON.stringify(run));
          copy.encounters.sync(savedRun);
          assert(copy.encounters.tasks.every(t=>t.target.group.visible));
          assert.equal(copy.encounters.gatesLeft(savedRun).length,0);
          disposeWorld(copy);
        }
      }
      visibility(s,world,map);scenes++;
      for(const target of world.targets){
        run.found.push(target.id);run.shots++;
        assert.equal(resolveMission(CUSTOM_LEVEL,run,world.targets.length),target.id===s.count-1?'won':'active');
      }
      disposeWorld(world);
    }
    assert(!win(s,ids(s.count-1)));
    assert(!win(s,Array(s.count).fill(0)));
    const before=structuredClone(wallet);
    let calls=0;
    const bonus=ringJackpots[r%ringJackpots.length];
    const receipt=win(s,ids(s.count),()=>calls++?random():(r%ringJackpots.length+.5)/ringJackpots.length);
    assert(receipt);
    assert(!win(s));
    assert.equal(wallet.coins,before.coins+s.coins+(i===9&&bonus[0]==='coins'?bonus[1]:0));
    if(i===9){
      assert.equal(receipt.bonus,bonus[2]);
      if(bonus[0]!=='coins')assert.equal(wallet[bonus[0]],(before[bonus[0]]??0)+bonus[1]);
    }else assert.equal(wallet.rings.tools[i],s.tool.id);
  }
  assert.equal(wallet.rings.round,r+2);assert.equal(wallet.rings.cleared,0);assert.equal(wallet.rings.tools.length,0);
  for(const [i,s] of wallet.rings.levels.entries()){
    const next=ringInfo(wallet.rings,s.id),earlier=ringInfo(old,prev[i].id);
    if(i<9){
      assert.notEqual(next.tool.name,earlier.tool.name);
      assert.notEqual(next.tool.role,earlier.tool.role);
      assert.equal(next.tool.id,ringInfo(wallet.rings,wallet.rings.levels[i+1].id).need.id);
    }
    for(const k of ['theme','floors','count','id'])assert.notEqual(prev[i][k],s[k]);
    if(i){
      const previous=wallet.rings.levels[i-1];
      for(const k of ['theme','floors','count'])assert.notEqual(previous[k],s[k]);
      assert(s.count>previous.count && s.guarded>=previous.guarded);
      assert(s.seconds/s.count<previous.seconds/previous.count);
      assert(s.ammo-s.count<=previous.ammo-previous.count);
    }
  }
}
const legacy=structuredClone(wallet.rings);legacy.cleared=1;legacy.tools=['lens'];
assert.equal(ringInfo(legacy,legacy.levels[1].id).blocked,false);
assert.equal(ringInfo(legacy,legacy.levels[2].id).blocked,true);
assert.deepEqual(wallet.inventory,[{id:'test-item'}]);
assert.equal(wallet.extra.foo,42);
globalThis.localStorage=store;
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async(k,f)=>{assert.equal(k,WALLET);return f()}}}});
store.setItem(WALLET,JSON.stringify(wallet));
const s=ringInfo(wallet.rings,wallet.rings.levels[0].id);
saveRingRun(s,{found:[0],status:'active'},store);
assert(capture(store)[ringKey(s.id)]);
const pay=()=>ringChange({type:'winRing',id:s.id,found:ids(s.count)});
assert.equal((await Promise.all([pay(),pay()])).filter(Boolean).length,1);
assert.equal(JSON.parse(store.getItem(WALLET)).coins,wallet.coins+s.coins);
console.log(JSON.stringify({rounds:100,scenes,seen,first,hidden:hidden.length,blocked: hidden.slice(0,10)}));
assert.deepEqual([...skillKinds].sort(),[2,5,6,8,9]);
assert.equal(hidden.length,0,'Some visitors are obstructed from the fixed camera');
