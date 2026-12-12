import {createCustomWorld} from './custom-world.js';
import {installEncounters} from './ring-encounters.js';
import {ringRandom,ringInstructions} from './ring-state.js';

const variants=['humanoid','coil','iceblade','sprout','mushroom','machine','shell','geode','mineral'];
const hints={tree:'树荫前面',rock:'石堆旁',car:'车旁',house:'小屋门前',pool:'池边',platform:'平台前',bench:'长椅边',fence:'栅栏前'};
export function ringMap(level){
  const r=ringRandom(level.layout),pick=a=>a[Math.floor(r()*a.length)];
  const {theme,need,blocked,floors,count,guarded}=level;
  const max=Math.ceil(count/floors);
  const cols=Math.max(3,Math.ceil(Math.sqrt(max+2)))+(r()>.65?1:0);
  const rows=Math.max(3,Math.ceil((max+2)/cols))+(r()>.65?1:0);
  const dx=14+Math.floor(4*r()),dz=17+Math.floor(4*r());
  const width=cols*dx+2,depth=rows*dz+2;
  const objects=[],spots=[];
  const add=(group,type,x,z,floor,angle=0,y=0,scale=1)=>{const obj={id:level.id+'-'+objects.length,group,type,x,z,y,floor,scale,angle};objects.push(obj);return obj;};
  for(let f=0;f<floors;f++){
    const size=Math.floor(count/floors)+(f>=floors-count%floors?1:0);
    const protectedCount=f===floors-1?guarded:0;
    const cells=Array.from({length:cols*rows},(_,i)=>({
      x:(i%cols-(cols-1)/2)*dx+(r()-.5)*2,
      z:(Math.floor(i/cols)-(rows-1)/2)*dz+(r()-.5)*2
    }));
    for(let j=cells.length-1;j>0;j--){
      const k=Math.floor(r()*(j+1));[cells[j],cells[k]]=[cells[k],cells[j]];
    }
    const sealed=cells.splice(0,protectedCount);
    for(const [i,{x,z}] of cells.entries()){
      const prop=pick(theme.props);
      if(i>=size-protectedCount&&r()<.36)continue;
      add('prop',prop,x-1.3,z-1.6,f,r()*100-50,0,(prop==='tree' ? .68 : prop==='house' ? .74 : .88)+r()*.19);
      if(i<size-protectedCount){
        const alien=add('alien',pick(theme.visitors),x+(r()-.5)*3.5,z+3.1+r(),f,r()*90-45);
        alien.hint='看看'+hints[prop]+'，有位访客和周围颜色很像。';
      }
    }
    // Keep these slots last. Regular captures keep their IDs when the tool is earned.
    for(const {x,z} of sealed){
      const type=variants[level.kind-2],y=.18;
      const spot={x,z,floor:f,type};
      if(level.kind===5){
        // A normal scenery mesh doubles as the host. The visitor has no separate pedestal.
        spot.host=add('prop',pick(theme.props),x-1.3,z-1.6,f,18,0,.8).id;
      }
      spots.push(spot);
      if(!blocked){
        const visitor=add('alien',type,x,spot.host?z+3.3:z,f,18,y,1.1);
        visitor.hint='在'+need.site+'附近寻找'+need.visitor+'。';
        visitor.guarded=true;
      }
    }
  }
  return {id:level.id,name:theme.name,width,depth,floors,objects,spots,ring:level,special:true,
    seconds:level.seconds,ammo:level.ammo,hints:level.hints,
    boxLimit:0,limits:{}};
}
export function createRingWorld(map){
  const world=createCustomWorld(map),level=map.ring;
  const decks=world.floors??[{group:world.group.children[0],index:0,baseY:0}];
  for(const d of decks){
    const base=d.group.children[0];
    base.material=base.material.clone();base.userData.ownedMaterial=true;
    base.material.color.setHex(level.theme.ground);
    d.name=d.index===decks.length-1&&level.need?level.need.site:'第 '+(d.index+1)+' 层';
  }
  installEncounters(world,map,decks);
  world.config.sky=level.theme.sky;world.config.ground=level.theme.ground;
  world.config.note=stageNote(level);world.config.count=level.count;
  world.group.updateMatrixWorld(true);
  return world;
}
export function stageNote(stage){
  if(!stage.need)return ringInstructions(stage);
  const need=stage.need;
  if(stage.blocked&&need.skill)return '先过第 '+(stage.stage-1)+' 关拿到'+need.name+'，再按 F 使用「'+need.skill.name+'」让特殊访客现身。';
  if(stage.blocked&&stage.kind===7)return '门完全隐形。先过第 '+(stage.stage-1)+' 关拿到'+need.name+'，才能看见所有门。';
  return stage.blocked?'可先找普通访客。第 '+(stage.stage-1)+' 关的'+need.name+'能'+need.effect+'。':
    ringInstructions(stage);
}
