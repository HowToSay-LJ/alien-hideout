export const DRONE_SPEED=6,DRONE_SECONDS=40,DRONE_RANGE=3,DRONE_RADIUS=.2,DRONE_TURN_SECONDS=5;
export function restoreDrone(value,used,floors){
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<5000);
 if(!used||!value||!Number.isInteger(value.floor)||value.floor<0||value.floor>=floors||!vector(value.position)||!vector(value.heading)||!Number.isFinite(value.left)||value.left<=0)return null;
 const restored={floor:value.floor,position:[...value.position],heading:[...value.heading],left:Math.min(DRONE_SECONDS,value.left),turnLeft:Math.max(0,Math.min(DRONE_TURN_SECONDS,Number(value.turnLeft)||0)),active:true};
 const c=value.climb;
 if(c&&vector(c.normal)&&vector(c.heading)&&Number.isFinite(c.top)&&Math.abs(c.top)<5000&&Number.isFinite(c.crestLeft))restored.climb={normal:[...c.normal],heading:[...c.heading],top:c.top,crestLeft:Math.max(0,Math.min(.8,c.crestLeft))};
 return restored;
}
export function restoreDrones(value,used,floors){return Array.isArray(value)?value.slice(0,used).map(v=>restoreDrone(v,used,floors)).filter(Boolean):[];}
