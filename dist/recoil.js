// Recoil is an offset from the player's aim, never a change to their position
// or saved yaw/pitch. Screen-relative strength stays controlled at any zoom.
export class SniperRecoil{
 constructor(){this.reset();this.shots=0;}
 reset(){this.age=1;this.side=1;this.power=1;}
 kick(power=1){this.power=power;this.age=0;this.side=++this.shots%2?1:-1;}
 step(seconds,fov,reducedMotion=false){
  this.age+=Math.max(0,seconds);
  if(this.age>=.7)return {pitch:0,yaw:0,roll:0,fov:0};
  const t=this.age,envelope=Math.exp(-t*8)*Math.max(0,1-t/.7);
  const kick=(.82+Math.sin(Math.min(1,t/.045)*Math.PI/2)*.18)*envelope;
  const strength=(reducedMotion?.28:1)*this.power,angle=Math.max(.1,Math.min(100,fov))*Math.PI/180;
  return {pitch:angle*.062*kick*strength,yaw:angle*.009*kick*this.side*strength,roll:.009*kick*this.side*strength,fov:fov*.016*kick*strength};
 }
}
