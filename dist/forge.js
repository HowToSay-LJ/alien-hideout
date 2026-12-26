import {bowCount,types,axes,tunable,byCount,rainStock,used,stats,reachOf,usesLeft,addPoints,beginTest,press,emptyPoints,performanceScore,scoreRange} from './forge-state.js';
import {readForgeWallet,finishForge,equipItem,buyMaterials,sellMaterials} from './forge-store.js';
import {workshop,icon,patternIcon} from './forge-art.js';
import {prices,quote,missing,sellPrice,materials,recipes,stock,tier,affordable,describe} from './forge-materials.js';
import {kitCost,validKit,moveSpeed,skills,skillText} from './jiang-kit.js';
import {kitPanel,kitSummary} from './jiang-shop.js';
import {cost,valid} from './wand.js';
import {wandPanel,catalog,summary} from './wand-shop.js';
import {modeRules,options,lootRules} from './game-settings.js';
import {dragons,dragonEnergy} from './dragons.js';
const $=id=>document.getElementById(id),text=(id,s)=>$(id).textContent=s;
const price=n=>n.toLocaleString('zh-CN'),time=ms=>(ms/1000).toFixed(2);
const draftKey='alien-hideout:forge-draft';
if(location.origin==='http://127.0.0.1:4294'&&localStorage.getItem('magnet-trial-v1')){
 const {WALLET}=await import('./save-store.js');
 const replenish=()=>navigator.locks.request(WALLET,()=>{
   const raw=localStorage.getItem(WALLET);
   if(!raw)return;
   const wallet=JSON.parse(raw),stockpile=wallet.forgeMaterials??={};
   for(const [k,n] of Object.entries({wood:100000,iron:100000,steel:100000,prism:10000})){
     stockpile[k]=Math.max(n,stockpile[k]||0);
   }
   localStorage.setItem(WALLET,JSON.stringify(wallet));
   localStorage.setItem('trial-stock-v1','1');
 });
 if(!localStorage.getItem('trial-stock-v1'))await replenish();
 const refill=document.createElement('button');
 refill.textContent='试玩 · 补满材料';
 refill.type='button';
 refill.onclick=async()=>{await replenish();showRecipe(readForgeWallet());refill.textContent='试玩 · 已补满';setTimeout(()=>refill.textContent='试玩 · 补满材料',1600);};
 $('gather').after(refill);
}
const requested=new URLSearchParams(location.search).get('kind');
let kind=Object.hasOwn(types,requested)?requested:'sword',phase='intro',test,draft,busy=false,frame;
const axisNames={copies:'击败时分身',power:'攻击力',speed:'攻速',life:'耐久',range:'攻击范围'};
const axisName=k=>kind==='magnet'&&k==='copies'?'每次击败碎片':kind==='jiang'&&k==='range'?'技能射程':kind==='jiang'&&k==='life'?'攻击上限':byCount(kind)&&k==='life'?'数量':kind==='rain'&&k==='range'?'碎裂半径':axisNames[k];
const unit=k=>kind==='jiang'&&k==='life'?' 次':k==='copies'?' 个':byCount(kind)&&k==='life'?(kind==='rain'?' 次':' 把'):k==='speed'?' / 秒':k==='range'?' 米':'';
const name=k=>types[k].title+' · '+types[k].name;
function report(msg=''){text('message',msg);$('message').hidden=!msg;}
function renderStats(v){
 if(kind==='dragon')return '<div class="stats"><div>魔力上限<b>'+(!v.kind?'300～1500':v.mana)+'</b></div><div>每条耗魔<b>100</b></div><div>每条耐久<b>25</b></div><div>总耐久<b>'+v.life+'</b></div></div>';
 return '<div class="stats">'+(['magnet','mirror'].includes(kind)?tunable(kind):axes).map(k=>'<div>'+axisName(k)+'<b>'+v[k]+unit(k)+'</b></div>').join('')+'</div>';
}
function show(section){
 cancelAnimationFrame(frame);phase=section;document.body.dataset.phase=phase;report();
 for(const item of ['intro','test','tune','done'])$(item).hidden=section!==item;
 for(const b of $('types').querySelectorAll('button')){
   b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
   b.disabled=section==='test'||section==='tune';
 }
 $('back').textContent=section==='test'?'放弃本次挑战 ↗':'返回普通关 ↗';
 if(innerWidth<=740&&section!=='intro')$(section).scrollIntoView({block:'center'});
}
const descriptions={
 capsule:['怪兽扭蛋 · 三只合成','按 F 选址，再按 F 建厂。每 3 秒扭出一只怪兽，三只同款自动合成皇冠巨兽。靠近机器按 F 锁定搭配。凑够 3 只，按 G 全员变成追敌小火车！'],
 factory:['固定厂房 · 自动组军','按 F 选址，绿色时再按 F 建厂。靠近厂门按 F，点击「配置」选择五级弹药、建造四台设备、搭配 12 件装备。左键发射追踪主炮。每次击败随机回收材料。'],
 rush:['周身横扫 · 自动追击','按住左键或 K 连斩。初始每秒 5 剑，每挥一剑增加 0.1 剑/秒，挥空也能加速。松手保留攻速，重新挑战归零。'],
 magnet:['磁力震击 · 机械军团','左键震击周围 12 米，击败后回收碎片。[ ] 选兵，K 制造，B 自动制造，G 合体，Y 驾驶机甲，F 万磁风暴，T 钢铁洪流。'],
 chicken:['蓄力弹射 · 鸡不可失','左键按住充气，松开射出，最多反弹 30 次。超过 10 秒自爆，把你弹上约 50 米！按住右键每秒下 10 颗蛋，敌人靠近就爆。按 T 召唤 1000 只弹跳鸡，冷却 45 秒。Y 骑鸡，空格跳跃。'],
 bow:['穿透掩体 · 自动追踪','优先攻击受伤的敌人，每个目标每轮最多中一箭，单箭伤害上限 90。初始 6 箭，每射 2 轮多 1 箭，最多 18 箭，换层换关都保留。每轮只消耗 1 耐久。'],
 dragon:['五龙降世 · 自动寻敌','挑战结束立即扣材料并装备，1 点转为 3 魔力。每秒回魔 2 点。按 L 用 1 耐久换 3 魔力，Shift+L 最多换 10 次。按 P 快速恢复最多 500 魔力，多换的零头留到下次快回。保留最后 25 耐久，召龙后不足 25 耐久时龙杖碎裂。可重复召唤同一条龙，每条龙跟随你 50 秒，自动追踪四周敌人，每 10 秒施展一次绝技。按 Y 选龙，[ ] 切换，再按 Y 骑上，动画 5 秒。WASD 飞行，空格上升，X 下降，松开悬停。每条龙有 100 魔力，每秒回 3，骑乘时左键或 K 手动施法，每次耗 10，Y 下龙。五种龙齐聚时按 G 合成原子弹，半径 40 米，也会炸毁补给箱和己方炮台。Shift+K 一次召齐五种龙。每种各两条时按 Shift+G 合成五行太阳，另耗 30 魔力、零耐久。十龙盘旋凝聚 30 秒后，太阳跟随 50 秒，每 2 秒射出 5 道追踪光束。'],
 magic:['多重融合 · 36 种魔法','魔力上限 120，可提升到 320，每秒恢复 12。远程＋连击可隔空连打，远程＋爆炸可远距离引爆，六芒阵＋星核爆会在同一落点连炸 7 次。每次施法只扣 1 耐久。'],
 summon:['地面召唤 · 自动战斗','能跳过矮障碍，基础移速 3 米/秒。4 米内普攻不耗魔，魔力上限 100，每秒恢复 5 点。找不到目标时，有机会用群攻、爆炸或震波搜索周围。'],
 mirror:['自动寻访 · 连锁分身','自动攻击本层访客。本体和分身击败访客都能产生新分身。本体每攻击 1 次消耗 1 点耐久，每个分身独立计数，每攻击 10 次消耗 1 点耐久。'],
 rain:['天降十剑 · 提前标记','朝天抛出 10 把剑，标出 10 个随机落点。10 秒后碎裂，每把造成 5 点伤害，重叠可叠加。'],
 throw:['向前投掷 · 穿墙穿箱','飞行中逐渐下坠，穿过墙和箱子，命中第一只访客后消失。'],
 thrust:['正前方直刺','只命中直线上最近的一位访客。'],
 sweep:['前方半圆 · 180°','从正左扫到正右，身后的访客不受影响。'],
 spin:['全周回旋 · 360°','一次扫过身边一整圈，前后左右都能命中。']
};
function showRecipe(w){
 const recipe=recipes[kind],ready=affordable(w,kind),missing=[];
 text('tier',tier(kind)+'武器 · 锻造材料');
 $('prismGuide').hidden=kind==='chicken';
 $('birdGuide').hidden=kind!=='chicken';
 $('ingredients').style.gridTemplateColumns=kind==='chicken'?'repeat(3,minmax(0,1fr))':'';
 $('ingredients').innerHTML=Object.entries(materials).map(([key,{name,color}])=>{
   const have=stock(w,key),need=recipe[key]||0;
   if((kind==='dragon'||kind==='chicken')&&!need)return '';
   if(need>have)missing.push(name+' ×'+(need-have));
   return '<div class="'+(!need?'unused':need>have?'short':'full')+'"><span style="color:'+color+'">◆ '+name+'</span><b>'+price(have)+(need?' / '+need:'')+'</b></div>';
 }).join('');
 const note=ready?'材料齐全，完成锻造时扣除。':'还缺 '+missing.join('、');
 text('shortage',note);
 const loot=lootRules();
 text('pickupDistance',loot.radius);
 text('prismNote',loot.name+'材料 · 第 1～13 关镜心晶概率 '+loot.rates[0]+'%～'+loot.rates.at(-1)+'%。');
 $('begin').hidden=!ready;$('begin').disabled=!ready;$('gather').hidden=ready;
 $('begin').textContent=kind==='dragon'?'开始挑战 · 结束自动锻造 →':'开始挑战 →';
 text('cost',ready?'完成时扣除 '+describe(recipe):note);
 return ready;
}
function choose(k){
 kind=k;
 const throwing=kind==='comet';
 $('specialPreview').hidden=!['jiang','wand','dragon','magnet','factory','capsule'].includes(kind);
 $('specialPreview').querySelector('summary').textContent=kind==='wand'?'魔法图鉴 · 36 种魔法自由融合':'专属技能 · 4 招合计 100 点';
 if(kind==='dragon'){
   $('specialPreview').querySelector('summary').textContent='五行龙谱 · 查看五种绝技';
   $('specialSkills').innerHTML=dragons.map(d=>'<p><b style="color:'+d.color+'">'+d.name+' · '+d.skill+'</b><br>'+d.desc.split(' · ')[1]+'</p>').join('');
 }
 if(kind==='wand')$('specialSkills').innerHTML=catalog();
 if(kind==='jiang'){
   $('specialSkills').innerHTML=Object.values(skills).filter(s=>s.type==='special').map(s=>
     '<p><b>'+s.name+' · '+s.cost+' 点</b><br>'+skillText(s)+'</p>').join('');
 }
 const [minimum,maximum]=scoreRange(kind);
 $('intro').querySelector('details.info summary').textContent='反应挑战 · 10 轮 · '+minimum+'～'+maximum+' 点　查看计分规则';
 text('scopeNote','看到几，就点几。答对 10 次获得 10～100 点，可分配给攻击力、攻速、'+(throwing?'数量':'耐久')+'和攻击范围。');
 text('pointNote','每次花 1 点。攻击力或攻速加基础值的 1%，'+(throwing?'数量加 1 把，攻击范围加 0.5 米。':'耐久加 9，攻击范围加 0.05 米。')+'+10 可批量分配。');
 text('equipNote','普通关的第一和第三人称探索都能使用。'+(throwing?'左键向前投掷，可穿过墙和箱子。每次消耗 1 把，投空也算。按 J 切回狙击就能点击拾取补给箱。':'按住左键连续攻击。每次挥动消耗 1 耐久，归零时武器碎裂并消失。'));
 if(kind==='jiang'){
   text('scopeNote','答对 10 次得 '+minimum+'～'+maximum+' 点，可选购装备和技能，战斗技能装备数量不限。');
   text('pointNote','点选装备换档，点击已选技能可退点。自动战斗优先开魔力爆发和分身术，再轮流放攻击技能。至少购买一项，锻造后未用点数清零。');
   text('equipNote','普通关第一或第三人称，左键或 K 召唤，再按收回。买了心灵操控可按 U 接管，WASD 走位，空格跳跃，左键普攻，[ 和 ] 翻页，Z / X / F 放技能。');
 }
 if(kind==='rain'){
   text('scopeNote','答对 10 次得 1～50 点，可加数量、攻速、碎裂半径。武器库不限件数，每件单独计次。');
   text('pointNote','每点可加 1 次、增加基础攻速的 1%，或让每把剑的碎裂半径增加 0.1 米。每把固定 5 点伤害。');
   text('equipNote','在普通关探索时点左键，一次升空 10 把。金色光圈标出落点和碎裂范围，10 秒后落地。已放入武器库，可继续锻造。');
 }
 if(kind==='magnet'){
   $('specialPreview').querySelector('summary').textContent='兵工图鉴 · 六种机械与三项技能';
   $('specialSkills').innerHTML='<p>2 片 · 飞刀追踪穿刺　　5 片 · 蜘蛛爬墙自爆<br>10 片 · 炮台连射　　20 片 · 战机巡航投弹<br>50 片 · 坦克范围炮击　　200 片 · 机甲激光与导弹</p><p>G 将低阶机械按造价合成所选高级机械，多余碎片退回。F 让碎片环绕攻击 6 秒。T 号令全军向准星附近集火 8 秒。在开阔地按 Y 呼叫机甲，登舱后移动加速，左键发射主炮。</p>';
   text('scopeNote','挑战获得 10～100 点，可加攻击、攻速、耐久和每次击败获得的碎片。');
   text('pointNote','每点加 1 攻击、0.02 攻速、9 耐久或 1 片回收量。初始耐久 800。');
   text('equipNote','锤击和驾驶开炮每次扣 1 耐久，军团自动攻击不扣耐久。碎片与军团随本关保存，重新挑战清空。');
 }
 if(kind==='mirror'){
   text('scopeNote','答对 10 次得 10～100 点，可提升攻击力、攻速、耐久和每次击败产生的分身数量。');
   text('pointNote','每点任选一项，攻击力 +1、攻速 +0.01 次/秒、耐久 +9 或每次分身 +1 个。所有分身继承镜像剑属性。');
   text('equipNote','进入普通关探索自动启动，按 J 切回狙击暂停。分身跟随本关进度，重新挑战时从本体开始。耐久用完，镜像剑和分身一起消失。');
 }
 if(kind==='wand'){
   text('scopeNote','答对 10 次得 50～300 点。先购买魔法，再任选两招、三招或全部已购魔法融合。威力越强，融合费越高。');
   text('pointNote','至少购买一种魔法。优先装备第一个融合技，按 [ 和 ] 切换，左键或 K 施法。');
   text('equipNote','普通关探索中朝向敌人，左键或 K 施法，按 [ 和 ] 切换魔法。');
 }
 if(kind==='chicken'){
   text('pointNote','每点可加 1% 基础攻击或发射速度、9 耐久或 0.05 米蛋雷爆炸半径。每发弹射、每批 10 颗蛋或每次大招各消耗 1 耐久。');
   text('equipNote','左键蓄力松开射鸡，右键连下蛋，T 千鸡大雨，Y 骑鸡或下来，空格跳跃。充气 10 秒会炸飞自己！');
 }
 if(kind==='capsule'){
   $('specialPreview').querySelector('summary').textContent='九款怪兽 · 看看扭蛋里有什么';
   $('specialSkills').innerHTML='<p>拳击兔冲上去打弹簧拳，喇叭蛙震响一圈声波，吐司鲨一次能往三张脸上拍面包。</p><p>轮滑鞋跑得快，弹簧腿攻击 +50%，飞碟能飞、射程 +8 米。两部分自由搭配，锁定一项多花 1 个零件。每击败一位访客得 3 个零件，开厂后每 5 秒另送 1 个。</p><p>三只同款合成一只 4 倍攻击的皇冠巨兽。也可以关闭合成，拉一列超长的怪兽小火车！</p>';
   text('scopeNote','锻造点强化手里的扭蛋炮。每加 2 点攻击，怪兽的基础攻击也增加 1 点。');
   text('pointNote','每点加 1 炮击、0.03 攻速、9 耐久或 1 米射程。怪兽也会继承一半的攻击加点。');
   text('equipNote','左键或 K 发射追踪扭蛋，每发消耗 1 耐久。F 建厂或进厂，B 取消选址。按 G 发车 8 秒，结束后冷却 16 秒。换层时带着怪兽走，原厂继续生产。');
 }
 if(kind==='factory'){
   $('specialPreview').querySelector('summary').textContent='生产路线 · 五级弹药和两种原子弹';
   $('specialSkills').innerHTML='<p>一级弹　弹壳 + 火药，1.5 秒出兵<br>二级弹　室外退火炉先炼出钢水，再配双基火药<br>三级弹　星砂熔炉，电弧跳跃<br>四级弹　光晶压铸机，光束打击<br>五级弹　星核装配塔，最多同时打击 7 人</p><p>每级弹药都要在厂外建同级压弹机。一级可直接压弹，二至五级先加工中间材料。成品弹跨层共享。四台加工设备都在厂外独立建造。退火炉直接燃烧，另外三台用能量转换器单独充能。备料齐全时所有配装每 1.5 秒出一名士兵。高级装备消耗更稀有的材料，能量块最稀有。换装只影响后续士兵。</p><p>厂内点击「原子弹」，用 2 个光晶坯或 1 个星核芯直接在厂内生产。瞄准后 G 投放光晶原子弹（60 米），Shift + G 投放星核原子弹（85 米）。清除范围内的同层访客并摧毁建筑。</p>';
   text('scopeNote','10～100 点可强化主炮攻击、攻速、耐久和射程。');
   text('pointNote','每点可加 1 攻击、0.03 攻速、9 耐久或 1 米射程。');
   text('equipNote','每层可建一座固定厂房，士兵从厂门出发。B 取消选址，左键或 K 开炮。每炮消耗 1 耐久，士兵自动战斗不扣耐久。离层后继续生产。随行兵一起换层，离开后新造的兵等你回来再归队。各层共用材料、设备和能量。');
 }
 if(kind==='rush'){
   text('scopeNote','完成挑战获得 10～100 点，分配给攻击、起始攻速、耐久和剑气范围。');
   text('pointNote','每点加 0.18 攻击、0.05 起始攻速、9 耐久或 0.05 米范围。基础追击距离 15～100 米。每剑增速固定为 0.1，无攻速上限。');
   text('equipNote','按住左键或 K 横扫四周，剑气自动穿过掩体追击同层敌人。攻速每翻倍，追击距离增加约 10 米，最多同时追击 6 个远处目标，累计挥剑 1 秒扣 1 耐久。可以边走边加速。攻速随本关保存，换层保留。');
 }
 if(kind==='bow'){
   text('pointNote','每点可加 0.45 攻击、0.04 次/秒、9 耐久或 1 米射程。建议先加 12 点攻击，标准难度下两箭击败满血目标。');
   text('equipNote','进入普通关第一或第三人称自动射击，按 J 暂停或继续。箭数随这把弓保留，附近没有敌人时不扣耐久。');
 }
 text('penalties',kind==='dragon'?'超时每半秒扣 10 点，点错一次扣 25 点。':'超时每半秒扣 1 点，不足半秒按半秒算。每次点错再扣 5 点。');
 if(kind==='dragon'){
   text('scopeNote','每点得 3 魔力，初始魔力和上限为 300～1500，挑战结束自动锻造，不用分配。');
   text('equipNote','按 [ 和 ] 选择金、木、水、火、土龙，左键或 K 召唤。Y 选龙，[ ] 切换，Y 骑乘或下龙，空格上升，X 下降，K 释放龙技。Shift+K 召一整套，G 五龙合体，Shift+G 凝聚 30 秒召出五行太阳。单条消耗 100 魔力、25 耐久，每秒恢复 2 魔力。按 L 用 1 耐久换 3 魔力，Shift+L 批量兑换，P 一键回魔 500。');
 }
 text('scoreCap',modeRules().name+'难度 · '+modeRules().grace+' 秒内全对得 '+maximum+' 点，最低 '+minimum+' 点。');
 text('name',name(kind));text('tag',types[kind].tag);
 const {pattern,color}=types[kind],[title,detail]=descriptions[pattern];
 $('pattern').style.color=color;
 $('pattern').innerHTML=patternIcon(pattern)+'<div><b>'+title+'</b><span>'+detail+'</span></div>';
 $('art').innerHTML=workshop(kind);$('specs').innerHTML=renderStats(stats(kind,emptyPoints(kind)));
 showRecipe(readForgeWallet());show('intro');
}
let lastTier;
for(const k of Object.keys(recipes)){
 if(tier(k)!==lastTier){
   const heading=document.createElement('div');
   lastTier=tier(k);heading.className='forgeTier';heading.textContent=lastTier+'武器';
   $('types').append(heading);
 }
 const b=document.createElement('button');b.dataset.kind=k;b.innerHTML=icon(k)+types[k].name;
 b.onclick=()=>choose(k);$('types').append(b);
}
const pads=[...$('pads').children];
function drawCue(){
 text('round',(test.next+1)+' / 10');
 text('target',test.targets[test.next]);
 $('steps').innerHTML=test.targets.map((_,i)=>'<i class="'+(i<test.next?'hit':i===test.next?'now':'')+'"></i>').join('');
}
function start(){
 if(busy)return;
 if(!showRecipe(readForgeWallet())){show('intro');return;}
 show('test');test=beginTest(kind,performance.now());
 for(const b of pads)b.className='';
 text('errors',0);text('feedback','也可以按键盘 1、2、3');drawCue();
 function tick(){if(phase!=='test')return;text('time',time(performance.now()-test.start));frame=requestAnimationFrame(tick);}
 tick();
}
async function tap(i){
 if(busy)return;
 if(phase!=='test')return;
 const result=press(test,i,performance.now());
 if(!result)return;
 pads.forEach((b,j)=>b.className=j===i-1?(result.wrong?'bad':'ok'):'');
 text('errors',test.errors);
 if(result.wrong){text('feedback',kind==='dragon'?'点错了，扣 25 点。':'点错了，扣 5 点。再试这个数字！');return;}
 if(!result.result){text('feedback','正确！下一题');drawCue();return;}
 const {ms,errors}=result.result;
 draft={kind,ms,errors,setting:options.game,points:emptyPoints(kind),id:crypto.randomUUID()};
 if(kind==='dragon'){
   busy=true;cancelAnimationFrame(frame);
   try{
     const item=await finishForge(draft);
     text('success',name(kind));$('finalStats').innerHTML=renderStats(item)+'<p>'+item.budget+' 点 → '+item.mana+' 魔力 · 满魔可连召 '+Math.floor(item.mana/100)+' 条龙</p>';
     show('done');shelf();
   }catch(e){choose(kind);report('锻造未完成。'+e.message);}
   finally{draft=null;busy=false;}
   return;
 }
 startTuning();
}
$('begin').onclick=$('retry').onclick=start;
pads.forEach((b,i)=>b.onclick=()=>tap(i+1));
window.addEventListener('keydown',e=>{
 if(phase!=='test'||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing)return;
 if(['1','2','3'].includes(e.key)){e.preventDefault();tap(+e.key);}
});
function startTuning(){
 show('tune');
 const {points,delay}=performanceScore(draft.ms,draft.errors,kind,draft.setting);
 text('result',time(draft.ms)+' 秒 · 用时扣 '+delay+' 点 · 点错 '+draft.errors+' 次扣 '+draft.errors*5+' 点 · 获得 '+points+' 点');
 $('adjust').replaceChildren();
 $('adjust').classList.toggle('kitShop',kind==='jiang'||kind==='wand');
 text('tuneLabel',kind==='wand'?'03　/　购买与融合魔法':kind==='jiang'?'03　/　搭配装备与技能':'03　/　分配锻造点');
 if(kind==='jiang'){
   $('adjust').dataset.section='gear';$('adjust').dataset.school='special';
   tune();return;
 }
 if(kind==='wand'){tune();return;}
 for(const axis of tunable(kind)){
   const row=document.createElement('div');row.className='adjuster';
   row.innerHTML='<div>'+axisName(axis)+'<b id="v-'+axis+'"></b><small id="p-'+axis+'"></small></div>';
   for(const n of [-1,1,10]){
     const b=document.createElement('button');b.textContent=n>0?'+'+n:'−';
     b.setAttribute('aria-label',axisName(axis)+(n>0?'增加':'减少')+Math.abs(n)+'点');
     b.dataset.axis=axis;b.dataset.n=n;
     b.onclick=()=>{
       if(busy)return;
       if(n<0)draft.points[axis]=Math.max(0,draft.points[axis]-1);else addPoints(draft.points,axis,n,points);
       tune();
     };
     row.append(b);
   }
   $('adjust').append(row);
 }
 tune();
}
function tune(){
 const p=draft.points,v=stats(kind,p),budget=performanceScore(draft.ms,draft.errors,kind,draft.setting).points;
 const kit=kind==='jiang',spent=kind==='wand'?cost(p):kit?kitCost(p):used(p),left=budget-spent;
 text('left',left);
 if(kind==='wand')wandPanel($('adjust'),draft,budget,busy,tune);
 else if(kit)kitPanel($('adjust'),draft,budget,busy,tune);
 else{
 for(const axis of tunable(kind)){
   text('v-'+axis,v[axis]+unit(axis));
   text('p-'+axis,'已加 '+p[axis]+' 点');
 }
 for(const b of $('adjust').querySelectorAll('button'))b.disabled=busy||(+b.dataset.n>0?!left:!p[b.dataset.axis]);
 }
 const ready=showRecipe(readForgeWallet());
 $('discard').disabled=busy;
 $('finish').disabled=busy||(kind==='wand'?!valid(p,budget):kit?!validKit(p,budget):!!left)||!ready;$('reset').disabled=busy||!spent;
 sessionStorage.setItem(draftKey,JSON.stringify(draft));
}
$('reset').onclick=()=>{draft.selection=[];draft.points=emptyPoints(kind);tune();};
$('finish').onclick=async()=>{
 if(busy||phase!=='tune')return;busy=true;tune();
 try{
  const item=await finishForge(draft);sessionStorage.removeItem(draftKey);draft=null;
  text('success',name(item.kind));$('finalStats').innerHTML=renderStats(item)+(kind==='wand'?'<p>'+summary(item.points)+'</p>':kind==='jiang'?'<p>'+kitSummary(item.points)+'</p>':'');show('done');shelf();
 }catch(e){report('保存失败。'+e.message);}
 finally{busy=false;if(draft)tune();}
};
$('discard').onclick=()=>{
 if(busy)return;
 sessionStorage.removeItem(draftKey);draft=null;choose(kind);
};
$('again').onclick=()=>choose(kind);
function shelf(){
 const w=readForgeWallet(),bag=w.forge??{items:[]};
 if(phase==='tune'&&draft)tune();else showRecipe(w);
 const rain=rainStock(w);
 text('stockLink','武器库 · 五行龙杖 '+bag.items.filter(x=>x.kind==='dragon'&&x.durability>0).length+' 件 · 随机落点剑 '+rain.length+' 件 ↗');
 text('balance',price(w.coins+(w.saleQuarters??0)/4)+' 金币');
 text('count',bag.items.length+' 件');
 const area=$('shelf');area.replaceChildren();
 if(!bag.items.length)area.innerHTML='<div class="empty">还没有锻造武器，收集材料并完成反应挑战，就能锻造第一件。</div>';
 let ordinal=rain.length;
 for(const x of bag.items){
   if(!Object.hasOwn(types,x.kind))continue;
   const selected=bag.selected===x.id;
   const row=document.createElement('div');row.className='piece'+(selected?' on':'');
   row.innerHTML=icon(x.kind)+'<div><b>'+name(x.kind)+(x.kind==='rain'?' · '+(ordinal--):'')+'</b><span>'+descriptions[types[x.kind].pattern][0]+'</span><span>攻击 '+x.power+' · 攻速 '+x.speed+' / 秒 · '+(x.kind==='magnet'?'每次击败 +'+x.copies+' 碎片':x.kind==='mirror'?'每次分身 '+x.copies+' 个':'范围 '+reachOf(x)+' 米')+'</span><span>'+(x.kind==='jiang'?'剩余攻击 ':x.kind==='rain'?'剩余次数 ':x.kind==='comet'?'数量 ':'耐久 ')+usesLeft(x)+' / '+x.life+' · '+x.budget+' 点</span></div>';
   if(x.kind==='bow'){
     const detail=document.createElement('span');detail.textContent='每轮最多 '+bowCount(x)+' 箭 · 自动追踪 · J 暂停';row.querySelector('div').append(detail);
   }
   if(x.kind==='dragon'){
     row.querySelector('div span:nth-of-type(2)').textContent='魔力 '+Math.floor(dragonEnergy(x,Date.now()))+' / '+x.mana+' · 每秒恢复 2 · 剩余可召 '+Math.floor(x.durability/25)+' 次';
   }
   if(x.kind==='wand'){
     const detail=document.createElement('span');detail.textContent=summary(x.points);row.querySelector('div').append(detail);
   }
   if(x.kind==='jiang'){
     const detail=document.createElement('span');
     detail.textContent='魔力上限 '+x.mana+' · 移速 '+moveSpeed(x.points)+' 米/秒 · '+kitSummary(x.points);
     row.querySelector('div').append(detail);
   }
   const b=document.createElement('button');b.textContent=selected?'已装备 · 卸下':'装备';
   b.onclick=async()=>{
     b.disabled=true;
     try{await equipItem(selected?null:x.id);shelf();}catch(e){report(e.message);b.disabled=false;}
   };
   row.append(b);area.append(row);
 }
}
let offer,order,paying=false,selling=false;
function updateOrder(){
 const w=readForgeWallet();
 text('funds','持有 '+price(w.coins+(w.saleQuarters??0)/4)+' 金币'+(selling?'　·　全部按买价的 50% 出售':''));
 for(const b of $('offers').children)b.setAttribute('aria-pressed',String(offer===b.dataset.offer));
 $('amountRow').hidden=offer==='all';
 order=offer==='all'?missing(w,kind):{[offer]:$('amount').valueAsNumber};
 $('pay').disabled=true;
 try{
   const total=quote(order);
   text('order',describe(order));
   if(selling){
     const amount=order[offer],left=stock(w,offer)-amount,earn=sellPrice(offer)*amount;
     text('pay','确认出售 · 获得 '+price(earn)+' 金币');
     text('purchaseInfo',left<0?'材料不足，当前持有 '+stock(w,offer)+' 个。':'出售后剩余 '+left+' 个，余额 '+price(w.coins+earn+(w.saleQuarters??0)/4)+' 金币');
     $('pay').disabled=paying||left<0;
     return;
   }
   text('pay','确认支付 '+price(total)+' 金币');
   text('purchaseInfo',total>w.coins?'还差 '+price(total-w.coins)+' 金币':'购买后剩余 '+price(w.coins-total+(w.saleQuarters??0)/4)+' 金币');
   $('pay').disabled=paying||total>w.coins;
 }catch(e){text('order','');text('pay',selling?'确认出售':'确认支付');text('purchaseInfo',e.message);}
}
function tradeTab(sell){
 if(busy||paying)return;
 selling=sell;
 $('supplyShop').classList.toggle('selling',sell);
 $('buyTab').setAttribute('aria-pressed',String(!sell));
 $('sellTab').setAttribute('aria-pressed',String(sell));
 text('amountLabel',sell?'出售数量':'购买数量');
 const w=readForgeWallet(),short=missing(w,kind);
 const choices=Object.keys(prices);
 if(!sell&&Object.keys(short).length)choices.push('all');
 $('offers').replaceChildren();
 for(const key of choices){
   const b=document.createElement('button');b.className='row';b.dataset.offer=key;
   b.innerHTML=key==='all'?'<span>补齐'+types[kind].name+'所缺材料</span><b>'+price(quote(short))+' 金币</b>':
    '<span style="color:'+materials[key].color+'">◆ '+materials[key].name+'</span>持有 '+stock(w,key)+'<b>'+price(sell?sellPrice(key):prices[key])+' 金币 / 个</b>';
   b.onclick=()=>{if(paying)return;offer=key;$('amount').value=1;updateOrder();};
   $('offers').append(b);
 }
 offer=(sell?choices.find(key=>stock(w,key)>0):Object.keys(short)[0])||'wood';$('amount').value=1;
 updateOrder();
}
$('sellTab').onclick=()=>tradeTab(true);
$('buyTab').onclick=()=>tradeTab(false);
$('shop').onclick=$('buyTune').onclick=()=>{
 if(busy||paying)return;
 tradeTab(false);$('supplyShop').showModal();
};
$('amount').oninput=updateOrder;
$('closeShop').onclick=()=>$('supplyShop').close();
$('pay').onclick=async()=>{
 if(paying||$('pay').disabled)return;
 paying=true;$('pay').disabled=true;
 const items=order;
 try{
   const total=selling?await sellMaterials(offer,items[offer]):await buyMaterials(items,offer==='all'?kind:null);
   $('supplyShop').close();shelf();
   report((selling?'已出售 ':'已购入 ')+describe(items)+(selling?'，获得 ':'，花费 ')+price(total)+' 金币。');
 }catch(e){text('purchaseInfo',e.message);}
 finally{paying=false;}
};
choose(kind);shelf();
try{
 const saved=JSON.parse(sessionStorage.getItem(draftKey)||'null');
 if(saved&&saved.id!==readForgeWallet().lastForgeId&&Object.hasOwn(types,saved.kind)){
    draft=saved;draft.setting??='normal';if(!['mirror','magnet'].includes(saved.kind))draft.points.range??=0;choose(draft.kind);startTuning();
 }
}catch{sessionStorage.removeItem(draftKey);}
window.addEventListener('storage',shelf);
window.addEventListener('pageshow',e=>{if(e.persisted)shelf();});
