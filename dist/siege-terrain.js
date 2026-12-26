export const wide=new URLSearchParams(globalThis.location?.search).get('map')==='frontier';
export const halfX=wide?500:50,halfZ=wide?500:36;
export const fortress=new URLSearchParams(globalThis.location?.search).get('map')==='fortress';
export const mapName=fortress?'双河要塞':'三桥防线';
export const channels=wide?[[-285,[-432,-200,0,190,416]],[-85,[-380,-138,24,210,398]],[174,[-410,-230,-20,165,376]]]:fortress?[[-22,[-38,-8,24]],[-10,[-26,7,38]]]:[[-10,[-18,0,18]]];
export const bridges=channels.flatMap(([,xs])=>xs);
export const water=[],walls=[];
for(const [z,xs] of channels){
 let l=-halfX;
 for(const x of xs){
   water.push({l,r:x-3.5,t:z-3,b:z+3});l=x+3.5;
 }
 water.push({l,r:halfX,t:z-3,b:z+3});
}
const keep=[[22,-29,15,2],[12,-16,10,2],[36,-16,10,2],
 [17,-3,15,2],[34,-1,2,9],[12,6,2,10],[26,12,12,2],
 [39,16,2,14],[17,21,18,2],[8,29,2,8]];
for(const sign of [-1,1]){
 if(fortress)water.push({l:sign*23-4,r:sign*23+4,t:1,b:8});
 for(const [x,z,w,d] of wide?[[90,-32,44,2],[142,-162,2,84],[335,-225,68,2],[74,-360,68,2],[292,-412,2,62],[230,64,2,64],[416,110,55,2],[302,268,2,96],[125,337,55,2],[42,64,2,25]]:fortress?keep:[[15,-21,18,2],[32,-14.9,2,10],[10,-2,11,2],[26,3,2,13],[18,16,12,2],[36,21,2,12]]){
   walls.push({l:sign*x-w/2,r:sign*x+w/2,t:z-d/2,b:z+d/2});
 }
}
if(fortress)walls.push({l:-5,r:4,t:-2,b:0});
export const inCave=p=>wide&&Math.abs(p.x)<=34&&p.z<=-12&&p.z>=-72;
export const caveWalls=wide?[
 [-37,-34,-75,-10],[34,37,-75,-10],[-37,37,-75,-72],
 [-37,-6,-12,-10],[6,37,-12,-10],
 [-20,-12,-33,-30],[12,20,-33,-30],[-6,6,-49,-46]
].map(([l,r,t,b])=>({l,r,t,b,cave:true})):[];
walls.push(...caveWalls);
const obstacles=[...water,...walls];
export const flying=u=>u.kind==='ship'||u.b?.wing;
export const buildable=(x,z)=>!obstacles.some(o=>x>o.l-1.35&&x<o.r+1.35&&z>o.t-1.35&&z<o.b+1.35);
export function constrain(u){
 if(flying(u))return;
 u.x=Math.max(1-halfX,Math.min(halfX-1,u.x));u.z=Math.max(1-halfZ,Math.min(halfZ-1,u.z));
 for(const {l,r,t,b} of obstacles){
   const m=Math.min(u.x-l,r-u.x,u.z-t,b-u.z);
   if(m<=0)continue;
   if(m===u.x-l)u.x=l;else if(m===r-u.x)u.x=r;else if(m===u.z-t)u.z=t;else u.z=b;
 }
}
function intersects(a,b,o){
 const dx=b.x-a.x,dz=b.z-a.z;
 let lo=0,hi=1;
 if(dx){
   lo=Math.max(lo,((dx>0?o.l:o.r)-a.x)/dx);
   hi=Math.min(hi,((dx>0?o.r:o.l)-a.x)/dx);
 }else if(a.x<=o.l||a.x>=o.r)return false;
 if(lo>=hi)return false;
 if(dz){
   lo=Math.max(lo,((dz>0?o.t:o.b)-a.z)/dz);
   hi=Math.min(hi,((dz>0?o.b:o.t)-a.z)/dz);
 }else if(a.z<=o.t||a.z>=o.b)return false;
 return lo<hi;
}
export const covered=(a,b)=>!flying(a)&&!flying(b)&&walls.some(o=>intersects(a,b,o));
const clear=(a,b)=>!obstacles.some(o=>intersects(a,b,o));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const corners=[];
for(const o of obstacles)for(const x of [o.l-.18,o.r+.18])for(const z of [o.t-.18,o.b+.18]){
 if(Math.abs(x)<halfX-1&&clear({x,z},{x,z}))corners.push({x,z});
}
// Precompute shortest routes between bridge entrances and wall corners.
const costs=corners.map(a=>corners.map(b=>clear(a,b)?dist(a,b):Infinity));
for(const row of costs)for(const c of costs){
 const via=c[costs.indexOf(row)];
 for(let j=0;j<c.length;j++)c[j]=Math.min(c[j],via+row[j]);
}
export function navigation(){
 const cache=new Map();
 return (u,v)=>{
   if(flying(u)||clear(u,v))return v;
   if(!cache.has(v)){
     const tail=corners.map(p=>clear(p,v)?dist(p,v):Infinity);
     cache.set(v,costs.map(row=>row.reduce((m,c,j)=>Math.min(m,c+tail[j]),Infinity)));
   }
   const remaining=cache.get(v);
   let next=v,best=Infinity;
   corners.forEach((p,i)=>{
     const d=dist(u,p),score=d+remaining[i];
     if(d>.01&&score<best&&clear(u,p)){best=score;next=p;}
   });
   return next;
 };
}