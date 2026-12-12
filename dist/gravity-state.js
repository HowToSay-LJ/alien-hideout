export const PULL_DISTANCE=15;
export const PULL_SPEED=2;

const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<5000);
export function restoreGravityMoves(saved,total,found,uses){
 const moves={};
 for(const [id,data] of Object.entries(saved||{})){
  if(!/^\d+$/.test(id)||+id>=total||found.includes(+id)||!validPoint(data?.position))continue;
  const casts=Array.isArray(data.casts)?data.casts.slice(0,uses).filter(c=>validPoint(c?.point)&&validPoint(c.eye)):[];
  const path=casts.length&&Array.isArray(data.path)&&data.path.length<=1024&&data.path.every(validPoint)?data.path:[];
  moves[id]={position:[...data.position],casts:casts.map(c=>({point:[...c.point],eye:[...c.eye]})),path:path.map(p=>[...p])};
 }
 return moves;
}
