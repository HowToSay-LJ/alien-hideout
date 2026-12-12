import * as T from './vendor/three.module.js';
import {floorLoot,tally,treasure,canHear,siteName,GOLD_TOTAL,remainingSite,RESPONSE,islandSpec,isBonusIsland,chestOpened,endVisit} from './gold-state.js';
import {makeSite,bindHost,unbindHost,clearModels,animateSite,emerge} from './gold-models.js';
import {vaultPanel} from './gold-vault.js';
import {startTrip} from './gold-trip.js';

const receipt=r=>['黄金 +1　'+r.count+' / '+GOLD_TOTAL,r.extra,r.tier&&'收集奖励：'+r.tier,r.count===GOLD_TOTAL?'财富自由已解锁！按 B 领取 1,000 万金币。':''].filter(Boolean).join('　·　');

export function createGold({armory,levels,scene,camera,state,show,close,toast,burst}){
  const root=new T.Group();scene.add(root);
  const app=document.getElementById('app');
  const label=id=>{
    const el=document.createElement('div');el.id=id;el.hidden=true;app.append(el);return el;
  };
  const signal=label('goldSignal'),route=label('goldRoute');
  let g,models=[],loaded=null,ride=null,busy=false,ticket=null;
  const vault=vaultPanel({levels,context:()=>({...state(),wallet:armory.wallet()}),close,
    buy:item=>trade({op:'buy',item},()=>true,()=>vault.draw({
      worm:'掘金虫已装进背包。点击土坑即可使用。',
      carpet:'飞毯已永久解锁。切到第一人称，走到 A 岛金色菱形处按 F。',
      bean:'魔豆 +1，现有 '+g.beans+' 颗。走到豆苗旁按 F，B 岛消耗 1 颗，C 岛消耗 2 颗。'
    }[item])),
    claim:()=>trade({op:'claim'},()=>true,()=>vault.draw('1,000 万金币已到账。10 分钟后再来领！'))});
  const {panel,trigger}=vault;
  function sync(){
    g=treasure(armory.wallet());vault.badge(g);ride?.sync(g);
    for(const m of models){
      m.root.visible=remainingSite(g,m);
      if(g.opened[m.key]&&!m.opened)emerge(m);
    }
  }
  sync();
  setInterval(()=>{
    const now=Date.now();
    if(!Object.values(g.islandReadyAt).some(at=>at<=now))return;
    sync();loaded=null;
    if(!panel.hidden&&!ride)vault.draw('宝箱已刷新，可以重新上岛寻宝。');
  },500);
  window.addEventListener('storage',e=>{
    if(e.key!==null&&e.key!=='alien-hideout-armory-v1')return;
    sync();loaded=null;
    if(!panel.hidden&&!ride)vault.draw();
  });
  async function trade(data,valid,success){
    if(busy)return;
    busy=true;
    try{
      const r=await armory.change({type:'gold',...data},valid);
      sync();
      if(r)success(r);
      else if(!panel.hidden&&!ride)vault.draw('进度或余额已更新，请再看一下。');
      else if(ride)panel.querySelector('[data-result]').textContent='宝箱已领取或进度已更新，请返回本层查看。';
    }catch{
      const warning='进度未能保存，请再试一次。';
      if(ride)panel.querySelector('[data-result]').textContent=warning;
      else if(!panel.hidden)vault.draw(warning);else toast(warning);
    }finally{busy=false;}
  }
  function open(){
    if(state().modal||document.querySelector('dialog[open]'))return;
    sync();vault.reset();show();
  }
  trigger.onclick=open;
  function hide(){
    panel.hidden=true;
    endVisit(ticket);ticket=null;
    if(ride){
      ride.dispose();ride=null;app.classList.remove('gold-trip');panel.replaceChildren();
    }
  }
  function rebuild(s){
    models.forEach(unbindHost);
    clearModels(root);
    models=floorLoot(s.level,s.floor).filter(e=>remainingSite(g,e)&&(e.kind!=='pad'||s.walking)).map(e=>{
      const from=e.kind==='pad'?s.spawn:s.eye;
      const heading=Math.atan2(from.x-e.xyz[0],from.z-e.xyz[2]);
      const m=makeSite(root,e,e.kind==='house'?0:heading,!!g.opened[e.key]);
      if(e.kind==='house')bindHost(m,s.group,s.eye);
      return m;
    });
    root.updateMatrixWorld(true);
    loaded=s;
  }
  function padDistance(m){return camera.position.distanceTo(m.point);}
  function padsByDistance(){
    return models.filter(m=>m.kind==='pad'&&m.root.visible).sort((a,b)=>padDistance(a)-padDistance(b));
  }
  function launch(m){
    const s=state();
    if(!s.ready||!s.walking||!m||!m.root.visible||ride||busy)return;
    const {name,beans,fee}=islandSpec(m.number);
    if(padDistance(m)>2.65){toast('先走到'+name+' 的入口，再按 F '+(fee?'支付 '+fee+' 金币。':beans?'种魔豆。':'放飞毯。'));return;}
    if(fee){
      const coins=armory.wallet().coins;
      if(coins<fee){toast('去 D 岛需要 '+fee+' 金币，还差 '+(fee-coins)+' 金币。');return;}
    }
    if(!fee&&!beans&&!g.carpet){toast('去 A 岛需要飞毯。按 B 到黄金宝库购买。');return;}
    if(beans>g.beans){toast('去'+name+'需要 '+beans+' 颗魔豆，还差 '+(beans-g.beans)+' 颗。按 B 购买。');return;}
    panel.innerHTML='<button data-close>返回本层</button>';
    show();
    if(panel.hidden)return;
    if(beans||fee){
      trade({op:fee?'sail':'plant',kind:'pad',slot:m.slot,walking:true,level:m.level,floor:m.floor},
        ()=>!panel.hidden&&!ride&&state().walking&&state().run===s.run&&state().floor===m.floor&&m.root.visible,
        r=>{ticket=r.ticket;beginTrip(m,s);});
    }else beginTrip(m,s);
  }
  function beginTrip(m,s){
    app.classList.add('gold-trip');
    const trip=ride=startTrip(panel,m,g,id=>{
      if(ride!==trip)return;
      trade({op:id==='chest'?'take':'find',ticket,kind:'pad',slot:m.slot,walking:true,atChest:id==='chest'||!!islandSpec(m.number).fee,prize:id,level:m.level,floor:m.floor},
        ()=>ride===trip&&state().walking&&state().run===s.run&&state().floor===m.floor,r=>{
          if(ride!==trip)return;
          panel.querySelector('[data-result]').textContent=r.gear?
            (r.main?'皇冠宝箱':'普通宝箱')+' · '+r.gear.category+'「'+r.gear.label+'」×1 已存入武器库！':id!=='chest'?'打开礼盒！获得 '+r.label+'。':
            r.fragments?'打开碎片宝箱！获得 '+r.fragments+' 枚碎片。':r.repeat?'宝箱奖励 · '+r.repeat:receipt(r);
        });
    });
    panel.querySelector('[data-close]').focus({preventScroll:true});
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest?.('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return;
    if(!panel.hidden){
      if(e.code==='Escape'||e.code==='KeyB'){e.preventDefault();if(!e.repeat)close();}
      else if(e.key==='Tab'){
        const list=[...panel.querySelectorAll('button:not(:disabled):not([hidden]),summary')];
        const i=list.indexOf(document.activeElement);
        e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus();
      }
      else ride?.key(e);
      e.stopImmediatePropagation();return;
    }
    if(state().modal||e.repeat)return;
    if(e.code==='KeyB'){e.preventDefault();open();}
    if(e.code==='KeyF'&&state().ready&&state().walking){
      const pad=padsByDistance()[0];
      if(pad)launch(pad);else toast('本层的宝箱和礼盒都已找到。');
    }
  },true);

  function frame(t,dt,renderer){
    const s=state();
    root.visible=s.play;
    if(!s.ready){signal.hidden=route.hidden=true;}
    if(ride){
      ride.draw(renderer,document.hidden?0:dt);
      return true;
    }
    if(!s.play){
      if(models.length){models.forEach(unbindHost);clearModels(root);models=[];loaded=null;}
      return false;
    }
    if(loaded?.run!==s.run||loaded.group!==s.group||loaded.floor!==s.floor||loaded.walking!==s.walking){
      sync();rebuild(s);signal.hidden=route.hidden=true;
    }
    if(s.ready)for(const m of models)if(m.root.visible){
      animateSite(m,t,dt);
      // Lower the marker when standing on the pad so it never fills the first-person view.
      if(m.kind==='pad'){
        const distance=Math.hypot(camera.position.x-m.point.x,camera.position.z-m.point.z);
        const k=T.MathUtils.smoothstep(distance,.35,1.45);
        m.pulse.position.y=.55+(m.pulse.position.y-.55)*k;
        m.pulse.scale.setScalar(.4+.6*k);
        if(!m.number)m.pulse.scale.y*=1.5;
      }
    }
    return false;
  }
  function pick(ray,hit){
    if(!root.visible||!models.length)return null;
    const first=ray.intersectObject(root,true).find(h=>{
      const m=h.object.userData.goldEntry;
      if(!m?.root.visible)return false;
      for(let node=h.object;node!==m.root;node=node.parent)if(!node.visible)return false;
      return true;
    });
    if(!first||first.distance>(hit?.distance??Infinity)+.025)
      return hit?models.find(m=>m.root.visible&&m.host===hit.object):null;
    return first.object.userData.goldEntry;
  }
  function interact(ray,hit){
    const s=state();
    if(!s.ready||loaded?.run!==s.run||loaded?.floor!==s.floor)return false;
    const m=pick(ray,hit);
    if(!m)return false;
    if(m.kind==='pad'){launch(m);return true;}
    if(busy)return true;
    if(m.opened&&m.age<(m.kind==='pit'?1.18:.53))return true;
    if(m.kind==='pit'&&!m.opened&&!g.worms){toast('土坑里藏着黄金！按 B 买一条掘金虫，再点土坑放进去。',4400);return true;}
    const op=m.kind==='ore'||m.opened?'take':'open';
    trade({op,level:m.level,floor:m.floor,kind:m.kind,slot:m.slot},
      ()=>state().run===s.run&&state().floor===m.floor&&state().play,r=>{
        signal.hidden=true;
        if(r.opened){toast(m.kind==='pit'?'掘金虫钻进土坑了！等黄金冒出来，点它拾取。':'黄金弹出来了！再点一下拾取。');return;}
        burst(m.point.clone(),0xffc131,22,1.2);toast(receipt(r),r.tier||r.count===100?5600:3100);
      });
    return true;
  }
  function prompt(ray,hit,active){
    signal.hidden=route.hidden=true;
    const s=state();if(!s.ready||!active||loaded?.floor!==s.floor)return false;
    const pads=s.walking?padsByDistance():[];
    if(pads.length){
      route.textContent=pads.map(pad=>{
        const dist=padDistance(pad),dir=pad.point.clone().sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
        const where=dir.z>0?'身后':Math.abs(dir.x)<.65?'前方':dir.x<0?'左边':'右边';
        const {beans,fee}=islandSpec(pad.number);
        const island=String.fromCharCode(65+pad.number)+' 岛'+(chestOpened(g,pad)?' ✓':'');
        if(dist>2.65)return island+' '+where+' '+Math.ceil(dist)+' 米';
        const hint=fee?'F 支付 '+fee+' 金币':beans?(g.beans>=beans?'F 种 '+beans+' 颗魔豆':'差 '+(beans-g.beans)+' 颗魔豆 · B 购买'):(g.carpet?'F 放飞毯':'B 买飞毯');
        return island+' · '+hint;
      }).join('　|　');
      route.hidden=false;
    }
    const m=pick(ray,hit);
    let text='';
    if(m){
      if(m.spider)text='背金蜘蛛 · 点击取下黄金';
      else if(m.opened||m.kind==='ore')text='点击拾取黄金 · 不耗弹药';
      else if(m.kind==='house')text='黄金附身 · 点击让黄金蹦出来';
      else if(m.kind==='pit')text=g.worms?'点击放入掘金虫 · 背包 '+g.worms+' 条':'地下藏金 · 按 B 购买掘金虫';
      else{
        const {name,beans,fee}=islandSpec(m.number);
        text=name+' · '+(fee?'每次 '+fee+' 金币 · 点击或按 F 上岛':beans?'种下 '+beans+' 颗魔豆 · 背包 '+g.beans+' 颗':g.carpet?'走近后点击放飞毯':'按 B 购买星纹飞毯');
      }
    }
    if(hit&&!m&&tally(g)>=RESPONSE){
      let nearest=Infinity,source;
      for(const obj of models){
        if(!obj.root.visible||g.collected[obj.key]||isBonusIsland(obj))continue;
        const d=obj.point.distanceTo(hit.point);
        if(d<nearest){nearest=d;source=obj;}
      }
      if(canHear(tally(g),nearest))text='响应十　·　'+siteName(source)+' 距准星落点 '+nearest.toFixed(1)+' 米';
    }
    if(text){signal.textContent=text;signal.hidden=false;}
    return !!m;
  }
  return {open,hide,panel,frame,prompt,interact};
}
