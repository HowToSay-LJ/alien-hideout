import * as T from './vendor/three.module.js';
export const EYE_HEIGHT=1.65,PLAYER_HEIGHT=1.8,PLAYER_RADIUS=.3,WALK_SPEED=7.5,JUMP_SPEED=6.6,GRAVITY=18,STEP_HEIGHT=.36;
export const CLIMB_SPEED=2.8;
const down=new T.Vector3(0,-1,0),cellSize=8;
function excluded(object){for(let p=object;p;p=p.parent)if(p.userData.nukeDestroyed||p.userData.nukeEffect||p.userData.background||p.userData.alien||p.userData.pickup||p.userData.walkDecoration||p.isSprite)return true;return false;}

export function addWalkAccess(group,sourceLevel,baseY=0){
 if(group.userData.walkAccess)return;group.userData.walkAccess=true;
 if(sourceLevel!==0&&sourceLevel!==1)return;
 const color=sourceLevel===0?0xb8a080:0xa7b5a3;
 const add=(x,y,z,w,h,d)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:1}));mesh.position.copy(group.worldToLocal(new T.Vector3(x,baseY+y,z)));mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.ownedMaterial=true;mesh.name='屋顶探索阶梯';group.add(mesh);};
 if(sourceLevel===0){
  for(let i=0;i<29;i++){const h=(i+1)*.25;add(-1.7,h/2,8.2-i*.45,1.5,h,.46);}
  add(-2.9,7.15,-4.9,3.8,.2,1.4);
 }else{
  for(let i=0;i<29;i++){const h=(i+1)*.24;add(10.8,h/2,9.5-i*.48,1.5,h,.49);}
  add(10.3,6.86,-4.7,2.5,.2,1);
 }
 group.updateWorldMatrix(true,true);
}

// Only the exploration mode adds these connections. The finale's merged
// decks used to be separate islands viewed from one distant observation point.
export function connectWalkDecks(group,baseY=0){
 if(group.userData.walkConnected)return;group.userData.walkConnected=true;group.updateWorldMatrix(true,true);
 const platforms=[];
 group.traverse(o=>{if(!o.isMesh||excluded(o)||o.geometry.type!=='BoxGeometry')return;
  const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3());
  if(Math.abs(b.max.y-baseY)<.05&&s.y>=1&&s.x*s.z>1000)platforms.push(b.getCenter(new T.Vector3()).setY(baseY));
 });
 if(platforms.length<2)return;
 const hub=platforms.reduce((v,p)=>v.add(p),new T.Vector3()).multiplyScalar(1/platforms.length);
 for(const point of platforms){
  const midpoint=point.clone().add(hub).multiplyScalar(.5).setY(baseY+.08),delta=point.clone().sub(hub);
  const mesh=new T.Mesh(new T.BoxGeometry(4,.16,delta.length()+4),new T.MeshStandardMaterial({color:0xb9baa3,roughness:1}));
  mesh.position.copy(group.worldToLocal(midpoint));mesh.rotation.y=Math.atan2(delta.x,delta.z);mesh.receiveShadow=true;mesh.userData.ownedMaterial=true;mesh.name='探索模式连接步道';group.add(mesh);
 }
 group.updateWorldMatrix(true,true);
}

export class WalkScene{
 constructor(group,baseY=0){
  this.group=group;this.baseY=baseY;this.cells=new Map();this.solids=[];this.ray=new T.Raycaster();this.bounds=new T.Box3();this.platforms=[];
  group.updateWorldMatrix(true,true);
  group.traverse(object=>{
   if(!object.isMesh||excluded(object)||object.geometry.type==='PlaneGeometry'||object.material?.map)return;
   const box=new T.Box3().setFromObject(object),size=box.getSize(new T.Vector3());
   const entry={object,box,terrain:object.geometry.type==='BufferGeometry'||object.geometry.type==='ShapeGeometry'};this.solids.push(entry);
   if(size.x>10&&size.z>10&&size.y>=1&&Math.abs(box.max.y-baseY)<.05)this.platforms.push(entry);
   this.bounds.union(box);
   for(let x=Math.floor(box.min.x/cellSize);x<=Math.floor(box.max.x/cellSize);x++)for(let z=Math.floor(box.min.z/cellSize);z<=Math.floor(box.max.z/cellSize);z++){
    const key=x+','+z;if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(entry);
   }
  });
 }
 near(x,z,radius=.4){
  const entries=new Set();for(let a=Math.floor((x-radius)/cellSize);a<=Math.floor((x+radius)/cellSize);a++)for(let b=Math.floor((z-radius)/cellSize);b<=Math.floor((z+radius)/cellSize);b++)for(const e of this.cells.get(a+','+b)||[])if(e.box.max.x>=x-radius&&e.box.min.x<=x+radius&&e.box.max.z>=z-radius&&e.box.min.z<=z+radius)entries.add(e);
  return [...entries];
 }
 ground(x,z,fromY){
  this.ray.set(new T.Vector3(x,fromY,z),down);this.ray.near=0;this.ray.far=Math.max(1,fromY-this.baseY+5);
  const hits=this.ray.intersectObjects(this.near(x,z,.01).filter(e=>e.box.min.y<=fromY).map(e=>e.object),false);
  for(const hit of hits){const normal=hit.face?.normal.clone().transformDirection(hit.object.matrixWorld);if(normal?.y>.5)return hit.point.y;}
  return null;
 }
 clear(x,z,y,height=PLAYER_HEIGHT){
  for(const e of this.near(x,z,PLAYER_RADIUS)){
   if(e.terrain||e.box.max.y<=y+STEP_HEIGHT+.015||e.box.min.y>=y+height-.02)continue;
   const dx=Math.max(e.box.min.x-x,0,x-e.box.max.x),dz=Math.max(e.box.min.z-z,0,z-e.box.max.z);
   if(dx*dx+dz*dz<PLAYER_RADIUS**2)return false;
  }return true;
 }
 ceiling(x,z,headY){
  let ceiling=Infinity;for(const e of this.near(x,z,PLAYER_RADIUS))if(!e.terrain&&e.box.min.y>=headY-.015&&e.box.min.y<ceiling)ceiling=e.box.min.y;return ceiling;
 }
 wall(position){
  let nearest=null,distance=.8;
  for(const e of this.near(position.x,position.z,.8)){
   if(e.box.max.y<position.y-.04||e.box.min.y>position.y+PLAYER_HEIGHT+.2)continue;
   const x=T.MathUtils.clamp(position.x,e.box.min.x,e.box.max.x),z=T.MathUtils.clamp(position.z,e.box.min.z,e.box.max.z),dx=position.x-x,dz=position.z-z,d=Math.hypot(dx,dz);
   if(d<.005||d>.8)continue;
   // Bounds are only a broad-phase check: rotated roofs and rocks contain
   // empty corners. Attach only when a ray reaches a real vertical face.
   const faceHeight=T.MathUtils.clamp((e.box.min.y+e.box.max.y)/2-position.y,.05,PLAYER_HEIGHT+.2);
   for(const height of [faceHeight,.12,.8,1.55,-.025]){
    this.ray.set(new T.Vector3(position.x,position.y+height,position.z),new T.Vector3(-dx/d,0,-dz/d));this.ray.near=.001;this.ray.far=distance;
    const hit=this.ray.intersectObject(e.object,false)[0];if(!hit)continue;
    const normal=hit.face.normal.clone().transformDirection(e.object.matrixWorld);if(Math.abs(normal.y)>.65)continue;
    distance=hit.distance;nearest={entry:e,normal:normal.setY(0).normalize(),distance,top:e.box.max.y};
   }
  }return nearest;
 }
 spawn(){
  const platform=this.platforms[0];let preferred=new T.Vector3(0,this.baseY,0),forward=new T.Vector3(0,0,-1);
  if(platform){const o=platform.object;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;preferred.set((b.min.x+b.max.x)/2,b.max.y,b.max.z-.07*(b.max.z-b.min.z)).applyMatrix4(o.matrixWorld);forward.transformDirection(o.matrixWorld);}
  for(let ring=0;ring<25;ring++)for(let n=0;n<(ring?24:1);n++){
   const angle=n*Math.PI/12,x=preferred.x+Math.cos(angle)*ring*.9,z=preferred.z+Math.sin(angle)*ring*.9,y=this.ground(x,z,this.baseY+.65);
   if(y!==null&&this.clear(x,z,y)&&[[-.32,0],[.32,0],[0,-.32],[0,.32],[forward.x,forward.z],[forward.x*2,forward.z*2]].every(([dx,dz])=>{const h=this.ground(x+dx,z+dz,y+.4);return h!==null&&this.clear(x+dx,z+dz,h);}))return {position:new T.Vector3(x,y,z),yaw:Math.atan2(forward.x,-forward.z),pitch:0};
  }throw Error('No safe walking spawn');
 }
 validPosition(p){return p?.length===3&&p.every(Number.isFinite)&&p[1]>=this.baseY-1&&this.bounds.clone().expandByScalar(1).containsPoint(new T.Vector3(...p))&&this.ground(p[0],p[2],p[1]+.5)!==null&&this.clear(...[p[0],p[2],p[1]]);}
}

export class Walker{
 walkScale=1;
 climbScale=1;
 jumpScale=1;
 backScale=1;
 sideScale=1;
 constructor(scene,saved){this.scene=scene;this.spawn=scene.spawn();this.position=this.spawn.position.clone();this.velocityY=0;this.grounded=true;this.distance=0;this.climbing=false;this.climbHold=0;if(scene.validPosition(saved?.position))this.position.fromArray(saved.position);const ground=scene.ground(this.position.x,this.position.z,this.position.y+.025);this.grounded=ground!==null&&Math.abs(ground-this.position.y)<.03;}
 landDragon(dt){
  const p=this.position,area=this.scene;
  this.velocityY=0;this.climbHold=0;this.climbing=false;
  const support=(x,z)=>area.ground(x,z,p.y+.1);
  let ground=support(p.x,p.z);
  const speed=6*Math.min(dt,.1);
  // A ledge can be clear under the center while still catching the rider's side.
  if(ground===null||!area.clear(p.x,p.z,Math.max(ground,p.y-speed))){
    for(let ring=1;ring<=12;ring++){
      for(let i=0;i<16;i++){
        const angle=i*Math.PI/8,dx=Math.cos(angle),dz=Math.sin(angle);
        const x=p.x+dx*ring*.35,z=p.z+dz*ring*.35,h=support(x,z);
        if(h===null||!area.clear(x,z,h)||!area.clear(x,z,p.y))continue;
        const move=Math.min(.35,dt*3);
        if(!area.clear(p.x+dx*move,p.z+dz*move,p.y))continue;
        p.x+=dx*move;p.z+=dz*move;this.grounded=false;return false;
      }
    }
    return false;
  }
  const distance=Math.max(0,p.y-ground);
  p.y=Math.max(ground,p.y-Math.min(speed,dt*(1+distance*2)));
  this.flightHeight=p.y-ground;
  this.grounded=this.flightHeight<.001;
  if(this.grounded){p.y=ground;this.flightHeight=0;}
  return this.grounded;
 }
 fly(dt,forward,strafe,yaw,lift,boost=1){
  const p=this.position,area=this.scene;
  const n=Math.max(1,Math.ceil(Math.min(dt,.1)/.012)),seconds=Math.min(dt,.1)/n;
  const stride=WALK_SPEED*1.45*boost*this.walkScale*seconds/Math.max(1,Math.hypot(forward,strafe));
  const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*stride;
  const dz=(-Math.cos(yaw)*forward+Math.sin(yaw)*strafe)*stride;
  this.velocityY=0;this.climbing=false;this.climbHold=0;
  const height=3.55,limit=area.baseY+40;
  for(let i=0;i<n;i++){
    if(lift>0){
      const ceiling=area.ceiling(p.x,p.z,p.y+PLAYER_HEIGHT);
      p.y=Math.max(p.y,Math.min(p.y+8*seconds,limit,ceiling-height));
    }
    for(const axis of ['x','z']){
      const delta=axis==='x'?dx:dz;
      if(!delta)continue;
      const x=p.x+(axis==='x'?dx:0),z=p.z+(axis==='z'?dz:0);
      const ground=area.ground(x,z,p.y+.15);
      if(ground===null||ground>p.y+.015||!area.clear(x,z,p.y,height))continue;
      p[axis]+=delta;this.distance+=Math.abs(delta);
    }
    const ground=area.ground(p.x,p.z,p.y+.1);
    if(ground===null){this.reset();this.flightHeight=0;return;}
    if(lift<0){
      const next=Math.max(ground,p.y-8*seconds);
      if(area.clear(p.x,p.z,next))p.y=next;
    }
    this.flightHeight=Math.max(0,p.y-ground);
    this.grounded=this.flightHeight<.015;
  }
 }
 jump(){if(!this.grounded)return false;this.velocityY=JUMP_SPEED*this.jumpScale;this.grounded=false;return true;}
 step(dt,forward,strafe,yaw,climbHeld=false,speedScale=1){
  this.climbHold=climbHeld?this.climbHold+Math.min(dt,.1):0;this.climbing=false;
  const count=Math.max(1,Math.ceil(Math.min(dt,.1)/.012)),seconds=Math.min(dt,.1)/count;
  const magnitude=Math.max(1,Math.hypot(forward,strafe));forward/=magnitude;strafe/=magnitude;
  if(forward<0)forward*=this.backScale;
  strafe*=this.sideScale;
  const movement=new T.Vector3(Math.sin(yaw)*forward+Math.cos(yaw)*strafe,0,-Math.cos(yaw)*forward+Math.sin(yaw)*strafe);
  for(let step=0;step<count;step++){
   const wall=this.climbHold>=.16?this.scene.wall(this.position):null;
   if(wall&&movement.dot(wall.normal)<=.1){
    const next=this.position.clone();next.y+=CLIMB_SPEED*this.climbScale*seconds;
    // Step outward around roof lips, then climb their outside face.
    if(!this.scene.clear(next.x,next.z,next.y))for(let outward=.06;outward<=1;outward+=.06){const p=next.clone().addScaledVector(wall.normal,outward);if(this.scene.clear(p.x,p.z,p.y)){next.copy(p);break;}}
    if(this.scene.clear(next.x,next.z,next.y)){
     this.position.copy(next);this.velocityY=0;this.grounded=false;this.climbing=true;
     if(next.y>=wall.top-.015){const over=next.clone().addScaledVector(wall.normal,-(wall.distance+PLAYER_RADIUS+.18)),support=this.scene.ground(over.x,over.z,next.y+.15);
      if(support!==null&&Math.abs(support-next.y)<.3&&this.scene.clear(over.x,over.z,support)){this.position.copy(over).setY(support);this.grounded=true;this.climbing=false;}
     }
     continue;
    }
   }
   const stride=WALK_SPEED*this.walkScale*speedScale*seconds;
   const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*stride,dz=(-Math.cos(yaw)*forward+Math.sin(yaw)*strafe)*stride;
   for(const [axis,amount]of [['x',dx],['z',dz]]){
    if(Math.abs(amount)<1e-8)continue;
    const next=this.position.clone();next[axis]+=amount;const support=this.scene.ground(next.x,next.z,next.y+STEP_HEIGHT);
    if(support===null)continue;
    const feet=this.grounded&&support>=this.position.y-.08?support:this.position.y;
    if(this.scene.clear(next.x,next.z,feet)){this.position[axis]=next[axis];if(this.grounded&&feet>this.position.y)this.position.y=feet;this.distance+=Math.abs(amount);}
   }
   const oldY=this.position.y;this.velocityY-=GRAVITY*seconds;let nextY=oldY+this.velocityY*seconds;
   if(this.velocityY>0){const ceiling=this.scene.ceiling(this.position.x,this.position.z,oldY+PLAYER_HEIGHT);if(nextY+PLAYER_HEIGHT>=ceiling){nextY=ceiling-PLAYER_HEIGHT;this.velocityY=0;}}
   const ground=this.scene.ground(this.position.x,this.position.z,oldY+.025);
   if(ground!==null&&ground<=oldY+.025&&nextY<=ground&&this.velocityY<=0){this.position.y=ground;this.velocityY=0;this.grounded=true;}
   else{this.position.y=nextY;this.grounded=false;}
   if(this.position.y<this.scene.baseY-4||!Number.isFinite(this.position.y))this.reset();
  }
 }
 reset(){this.position.copy(this.spawn.position);this.velocityY=0;this.grounded=true;this.climbing=false;this.climbHold=0;}
 get eye(){return this.position.clone().add(new T.Vector3(0,EYE_HEIGHT,0));}
}
