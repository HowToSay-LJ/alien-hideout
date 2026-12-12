import {Raycaster,Vector3} from './vendor/three.module.js';
import {visitorOnRay} from './field-weapons.js';
import {activeLesson,LESSONS,reflectedSignal,soundingLane} from './star-academy.js';

export function createTrainingSight(panel){
  const label=document.createElement('div'),lock=document.createElement('div'),rail=document.createElement('div'),echo=document.createElement('div');
  label.className='training-readout';lock.className='training-lock';rail.className='training-rail';
  echo.className='training-echo';echo.textContent='拟态回声';
  lock.setAttribute('aria-hidden','true');rail.setAttribute('aria-hidden','true');
  label.hidden=lock.hidden=rail.hidden=echo.hidden=true;
  panel.append(label);document.body.append(rail,echo,lock);
  const cast=new Raycaster();
  const screen=(pos,camera)=>{
    pos.project(camera);
    return {x:(1+pos.x)*innerWidth/2,y:(1-pos.y)*innerHeight/2,visible:pos.z>=-1&&pos.z<=1};
  };
  return (gun,weapon,run,targets,camera,aim)=>{
    label.hidden=!weapon?.sight;lock.hidden=rail.hidden=echo.hidden=true;
    if(label.hidden)return;
    cast.setFromCamera(aim,camera);
    const target=visitorOnRay(targets,run.floor,cast.ray,weapon.sight);
    const lesson=activeLesson(run,gun);
    const stage=lesson?.to?2:lesson?1:0;
    const name=gun.id==='academy'?LESSONS[stage].name:'练习镜';
    label.textContent=name+(lesson?.to?' · 光带 '+(soundingLane(lesson)+1)+'/4':'')+' · '+(target?'已对准，开火':'移动准星寻找访客');
    if(target){
      const p=screen(target.group.localToWorld(target.focus.clone()),camera);
      if(p.visible){lock.hidden=false;lock.style.left=p.x+'px';lock.style.top=p.y+'px';}
    }
    if(!lesson)return;
    const signal=reflectedSignal(lesson,targets);
    if(signal){
      const s=screen(signal,camera);
      if(s.visible){echo.hidden=false;echo.style.left=s.x+'px';echo.style.top=s.y+'px';}
    }
    const a=screen(new Vector3().fromArray(lesson.from),camera);
    const b=lesson.to?screen(new Vector3().fromArray(lesson.to),camera):a;
    if(!a.visible||!b.visible)return;
    rail.hidden=false;rail.style.left=a.x+'px';rail.style.top=a.y+'px';
    rail.style.width=Math.max(2,Math.hypot(b.x-a.x,b.y-a.y))+'px';
    rail.style.transform='rotate('+Math.atan2(b.y-a.y,b.x-a.x)+'rad)';
  };
}
