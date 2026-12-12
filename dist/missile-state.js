export const MISSILE_SECONDS=20;
export const MISSILE_LOCK_SECONDS=.3;

export function missileRect(width,height,x=.5,y=.5){
 const w=Math.max(72,Math.min(104,width*.085)),h=w*.75;
 const cx=Math.max(w/2,Math.min(width-w/2,x*width));
 const cy=Math.max(85+h/2,Math.min(height-100-h/2,y*height));
 return{x:cx,y:cy,width:w,height:h,left:cx-w/2,top:cy-h/2};
}
export function createMissileAim(){return{left:MISSILE_SECONDS,missiles:1,x:.5,y:.5,target:null,lock:0};}
export function addMissileAim(state){
 if(!state||state.left<=0||state.missiles<=0)return false;
 state.missiles++;state.left+=MISSILE_SECONDS;return true;
}
export function consumeMissileAim(state){
 if(!state||state.missiles<=0)return false;
 state.missiles--;state.left=Math.max(0,state.left-MISSILE_SECONDS);state.target=null;state.lock=0;
 if(state.left<1e-8)state.left=0;return true;
}
export function chooseMissileTarget(candidates,rect,floor){
 return candidates.filter(p=>!p.found&&p.floor===floor&&p.z>=-1&&p.z<=1&&Math.abs(p.x-rect.x)<=rect.width/2&&Math.abs(p.y-rect.y)<=rect.height/2)
  .sort((a,b)=>Math.hypot(a.x-rect.x,a.y-rect.y)-Math.hypot(b.x-rect.x,b.y-rect.y)||a.id-b.id)[0]??null;
}
export function advanceMissileAim(state,seconds,candidate){
 if(!state||state.left<=0)return'expired';
 state.left=Math.max(0,state.left-Math.max(0,seconds));
 if(state.left<1e-8)state.left=0;
 if(!state.left)return'expired';
 const id=candidate?.id??null;
 state.lock=id===state.target?state.lock+seconds:0;
 state.target=id;
 return id!==null&&state.lock>=MISSILE_LOCK_SECONDS?'locked':'searching';
}
