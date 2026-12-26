import {addTurret,launchTurretRound,advanceRounds,turretShells,TURRET_LIMIT,TURRET_LIFETIME,TURRET_RELOAD,TURRET_RADIUS} from './turret-state.js';
import {GravityField} from './gravity.js';
import {TurretModels} from './turrets.js';
import {addMachineTime,consumeMachineShot,machineHit,MachineTrigger} from './machine-state.js';
import {NukeSystem} from './nuke.js';
import {nukeTargets,nukePickups,destroyNukeTurrets,destroyNukeTerrain,addNukeScorch,restoreNukeTerrain} from './nuke-state.js';
import {BombEffects} from './bomb.js';
import {addBombTime,consumeBombShot,bombTargets} from './bomb-state.js';
import {FINALE_COUNTS,unlockedFloor,adjacentFinaleFloor,canEnterFinaleFloor,enterFinaleFloor,floorCleared} from './finale.js';
import {ABILITY_AXES,ABILITY_SCORES,abilityOrder} from './abilities.js';
import {DIFFICULTY,difficultyBadge} from './difficulty.js';
import {CUSTOM_LEVEL,loadMap,checkMap,supplySpecs} from './custom-map.js';
import {createCustomWorld,customObserver} from './custom-world.js';
import {createFloorChart} from './floor-chart.js';
import {readFieldReports} from './field-services.js';
import {KIND_NAMES} from './supply-edits.js';
import {createEditShop} from './edit-shop.js';
import {createLotteryShop} from './lottery-shop.js';
import {createStarMarket} from './star-market-view.js';
import {createGrandStores} from './grand-store-view.js';
import {GEAR,instrumentLeft} from './grand-stores.js';
import {readWallet} from './armory.js';
import {buildSpecialMap,specialInfo,specialSaveKey,readSpecialSave} from './special-missions.js';
import {addSpecialNavigation} from './special-missions-view.js';
import {createArmory} from './armory.js';
import {WEAPONS, BASIC_SHOT_INTERVAL, chargeRadius} from './armory-state.js';
import {bindChargeInput} from './charge-input.js';
import {armoryTargets, nearestVisitor} from './armory-targets.js';
import {ELITE_WEAPONS, SUPER_WEAPONS, FUSION_WEAPONS, recoveredTime, salvageCrates} from './elite-weapons.js';
import {advanceBeacons, aimedMark, markSources, placeBeacon, projectMarks} from './beacon-state.js';
import {BeaconView} from './beacon-view.js';
import {FIELD_WEAPONS,hasField,deployField,clockFieldLeft,refundsMiss,fireMirrors,advanceFields,lensTarget,visitorOnRay,starThreadLines,starThreadVictims} from './field-weapons.js';
import {directCruisers} from './mobile-fields.js';
import {activeLesson,advanceLesson} from './star-academy.js';
import {createTrainingSight} from './academy-view.js';
import {FieldView} from './field-view.js';
import {getSupplies,SUPPLY_VERSION,newSupplySeed,registerSupplyLayout} from './supplies.js';
import {newLayoutSeed} from './challenge.js';
import {GameAudio} from './rifle-audio.js';
import {restorePhaseMoves,tryPhaseDodge} from './hiding.js';
import {tryJammerPulse} from './jamming.js';
import {DroneSystem} from './drone.js';
import {SwarmSystem} from './swarm.js';
import {TargetingMissile} from './missile.js';
import {gravityRemaining,turretRemaining,swarmRemaining,missileRemaining,droneRemaining,bombRemaining,nukeRemaining,machineRemaining,recordMachineCapture,recordBombCaptures,recordSwarmCapture} from './mission.js';
import {SniperRecoil} from './recoil.js';
import {WalkScene,Walker,connectWalkDecks,addWalkAccess} from './walking.js';
import {screenPoint,directionAtPoint,ScopeTransition} from './scope-aim.js';
import * as T from './vendor/three.module.js';
import {LEVELS as CAMPAIGN_LEVELS,createWorld as createCampaignWorld,disposeWorld} from './world.js';
import {LARGE_PRACTICE_CONFIG,createLargePracticeWorld} from './large-practice-world.js';
import {PRACTICE_CONFIG,createPracticeWorld} from './practice-world.js';
import {freshPractice,refillPractice,refreshPracticeTargets,practiceCharges} from './practice-state.js';
import {castsComplete,installRingSkill} from './ring-powers.js';
let ringSkillUI=null;
import {BOARD,ringInfo} from './ring-state.js';
import {createRingPlay} from './ring-play.js';
import {ringMap,createRingWorld} from './ring-world.js';
import {readRingWallet,createRingAccount} from './ring-store.js';
import {spendTreeSkill} from './forest-store.js?v=forest-7';
import {starBow,bowTargets} from './star-bow.js';
import {bowCount,types,hitVisitor,currentItem,reachOf,visitorHealth,rifleDamage} from './forge-state.js';
import {crewSize,planMirrors,splitMirrors,mirrorView} from './forge-mirror.js';
import {energy as wandEnergy,spells as wandSpells} from './wand.js';
import {wandPlay} from './wand-play.js';
import {dragons,dragonEnergy,dragonWear,eclipseMana,upgradeDragon} from './dragons.js';
import {dragonPlay} from './dragon-play.js';
import {observeForge,spendEclipseMana,summonDragon,rechargeDragon,useWand,useSwing,useMirror} from './forge-store.js';
import {createMaterialField} from './forge-field.js';
import {createJiang} from './forge-jiang.js';
import {countDefeats} from './jiang-kit.js';
import {createExplorer,visitorsInReach,createComets,throwAim,makeRelic} from './forge-play.js';
import {rollRain,advanceRain,rainHits,makeRainView} from './forge-rain.js';
const params=new URLSearchParams(location.search);
const ringId=params.get('ring');
const ringStage=ringId&&ringInfo(readRingWallet().rings,ringId);
if(params.has('ring')&&(!ringStage||['practice','special','custom'].some(k=>params.has(k)))){
 location.replace(BOARD);throw new Error('请从当前这轮套环关进入');
}
const ringPlay=ringStage?createRingPlay(ringStage):null;
const ringAccount=ringStage?createRingAccount():null;
const customId=new URLSearchParams(location.search).get('custom');
const specialId=new URLSearchParams(location.search).get('special');
const specialJob=specialId&&readWallet().specialBoard?.find(j=>j.id===specialId&&j.active);
if(specialId&&!specialJob){location.replace('./?view=specials');}
const customMap=ringStage?ringMap(ringStage):specialJob?buildSpecialMap(specialJob):loadMap(customId);
import {createGold} from './gold.js';
let gold=null;
let floorChart = null;
let armory = null, shopBurstTimer = null, shopShotPending = false;
let cancelCharge = null;
if(customId&&(!customMap||checkMap(customMap))){location.replace('./workshop.html');throw new Error('该地图尚未准备好试玩');}
if(customMap){
 LOADOUTS[CUSTOM_LEVEL]={ammo:customMap.ammo,seconds:customMap.seconds,hints:customMap.hints};
 registerSupplyLayout(CUSTOM_LEVEL,supplySpecs(customMap));
}
const returnToEditor=()=>location.assign(ringStage?BOARD:specialJob?'./?view=specials':'./workshop.html?map='+encodeURIComponent(customId));
const practiceKind=new URLSearchParams(location.search).get('practice'),LARGE_PRACTICE=practiceKind==='large',PRACTICE_MODE=practiceKind==='1'||LARGE_PRACTICE;
const LEVELS=PRACTICE_MODE?[LARGE_PRACTICE?LARGE_PRACTICE_CONFIG:PRACTICE_CONFIG]:CAMPAIGN_LEVELS;
function createWorld(index,seed,supplySeed,supplyVersion,editPlan){if(ringStage)return createRingWorld(customMap);if(customMap)return createCustomWorld(customMap);return PRACTICE_MODE?(LARGE_PRACTICE?createLargePracticeWorld(seed):createPracticeWorld(seed)):createCampaignWorld(index,seed,supplySeed,editPlan?getSupplies(index,supplySeed,supplyVersion,editPlan):undefined,{supplyVersion});}
import {restoreProgress} from './progress.js';
import {LOADOUTS,freshMission,missionStarted,remaining,advanceTime,spendResource,spendRifle,refundRifle,noteThirdHit,finishPrecisionHit,rifleAmmo,ammoMargin,spendThreadShot,resolveMission,missionResult,formatTime,collectSupply as collectMissionSupply} from './mission.js';
import {setWorldFloor} from './citadel.js';
import {CAMERA_POSITION,observerPosition as campaignObserverPosition,LOOK_AT,CENTER_YAW,PAN_LIMIT,viewFov as campaignViewFov} from './stages.js';
function observerPosition(index,floor=0){if(ringStage&&world?.ringRoom?.index===floor)return world.ringRoom.observer;if(customMap)return customObserver(customMap,floor);return LARGE_PRACTICE?new T.Vector3(154,118,204):campaignObserverPosition(index,floor);}
function viewFov(index,aspect){if(customMap)return T.MathUtils.radToDeg(2*Math.atan(.46/Math.min(1,aspect)));return LARGE_PRACTICE?(aspect<1?72:54):campaignViewFov(index,aspect);}
import {setupLevels} from './settings-panel.js';
import {modeRules,hitPower} from './game-settings.js';
const $=id=>document.getElementById(id);
setupLevels();
const app=$('app'),viewport=$('viewport');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(error){$('loading').innerHTML='<strong>暂时无法建立 3D 观察点</strong><span>请使用支持 WebGL 的浏览器，并开启硬件加速后刷新。</span>';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;viewport.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','拖动转动镜头，滚轮缩放，左键射击，右键开关瞄准镜');renderer.domElement.tabIndex=0;
const scene=new T.Scene();const camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,.1,500);camera.position.copy(CAMERA_POSITION);
scene.add(new T.HemisphereLight(0xfff5db,0x78956d,2.5));const sun=new T.DirectionalLight(0xfff1d6,3.6);sun.position.set(-20,38,24);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-32;sun.shadow.camera.right=32;sun.shadow.camera.top=28;sun.shadow.camera.bottom=-28;sun.shadow.camera.near=1;sun.shadow.camera.far=110;sun.shadow.normalBias=.045;sun.shadow.bias=-.0001;sun.shadow.radius=4;sun.target.position.set(0,0,0);scene.add(sun,sun.target);
const raycaster=new T.Raycaster(),clock=new T.Clock(),aim=new T.Vector2(0,0),pointer={x:innerWidth/2,y:innerHeight/2};
let playStyle='observer',walker=null,walkAreas=new Map(),walkPaused=false,walkFallback=false;
let baseFov=48;let mode='home',level=0,world,zoom=1,yaw=0,pitch=0,targetYaw=0,targetPitch=0,currentFov=48,run,sound=true,modal=false,toastTimer,hintTarget=null,hintLeft=0,radarLeft=0,thermalLeft=0,drag=null,lastShot=0,particles=[],pointerInside=false;
const machineTrigger=new MachineTrigger();let machinePointer=null,machineAim=null,machineMarker=null,suppressFireClick=false,rightDrag=null,rapidRayHit=null,rapidRayReady=false,lastMachineFx=0;
let gravityField=null,placingGravity=false;
let placingTurret=false,controlledTurret=null;
const turretModels=new TurretModels(scene);
const bombEffects=new BombEffects(scene);
const beaconView=new BeaconView(scene,$('playHud'));
const fieldView=new FieldView(scene,document.querySelector('.zoom-panel'));
const updateTrainingSight=createTrainingSight(document.querySelector('.zoom-panel'));
function spoolBackupMode(gun){
 if(gun || !run || !hasField(run,'spool'))return null;
 return run.spoolUseRifleAmmo===true;
}
function switchFieldMode(){
 const gun=armory?.active();
 if(mode!=='play' || modal || run.status!=='active' || shopShotPending)return;
 const backup=spoolBackupMode(gun);
 if(backup!==null){
  run.spoolUseRifleAmmo=!backup;persist();
  toast(backup?'连线已关闭，每枪用 1 发普通弹。':'连线已开启，每枪用 2 发普通弹。');
 }else if(gun && (Object.hasOwn(FIELD_WEAPONS,gun.id)||(gun.id==='beacon'&&gun.stack)))fieldView.setRifle(fieldView.rifle===gun.token?null:gun.token);
 else return;
 canvas.focus({preventScroll:true});
}
fieldView.button.onclick=switchFieldMode;
window.addEventListener('keydown',e=>{if(e.code==='KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey)switchFieldMode();});
let gateAnchor=null;
const gateCancel=document.createElement('button');
gateCancel.className='gate-cancel';gateCancel.hidden=true;
gateCancel.textContent='选择第二道星门 · 取消起点';
document.querySelector('.zoom-panel').append(gateCancel);
gateCancel.onclick=()=>{clearGate();canvas.focus({preventScroll:true});};
function clearGate(){
 if(!gateAnchor)return;
 const {ring}=gateAnchor;
 ring.removeFromParent();ring.geometry.dispose();ring.material.dispose();
 gateAnchor=null;gateCancel.hidden=true;
}
function placeGate(hit,token){
 const ring=new T.Mesh(new T.TorusGeometry(1.15,.13,8,48),new T.MeshBasicMaterial({color:0xa59bff,toneMapped:false}));
 ring.position.copy(hit.point);ring.quaternion.copy(camera.quaternion);
 scene.add(ring);
 gateAnchor={point:hit.point.clone(),ring,token,mission:run,floor:run.floor};
 gateCancel.hidden=false;
 toast('第一道星门已放好。再选一个落点连接两门，或按 Esc 取消。',4500);
}
const gameAudio=new GameAudio(),recoil=new SniperRecoil(),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let swarmSystem=null,placingSwarm=false,missileControl=false,droneSystem=null,placingDrone=false,placingNuke=false;
const nukeSystem=new NukeSystem(scene,(point,floor)=>detonateNuke(point,floor));
const missileSystem=new TargetingMissile(scene,$('missileOverlay'),$('missileFrame'),(a,p)=>{recordSwarmCapture(level,run,a.id);found(a,p);burst(p,0xffa84f,30,2);persist();},reason=>{if(reason==='expired')toast('导弹倒计时结束，框内剩余导弹已全部清空。');finishMissileControl();updateResources();});
let floorViews=[],hoverTick=0,scoped=false,unscopedZoom=1,scopePower=4,scopeTransition=null;
const mousePosition={x:innerWidth/2,y:innerHeight/2,valid:false};
const ordinary=!customMap&&!PRACTICE_MODE;
const materialField=ordinary?createMaterialField(scene,camera,toast,burst):null;
const cameraPref='alien-hideout:explore-camera';
let overShoulder=false,carriedBlade=null,usingBlade=false,swiping=false,forgeReady=0,holdAttack=false;
const explorer=ordinary?createExplorer(scene):null;
const comets=ordinary?createComets(scene):null;
const mirrors=ordinary?mirrorView(scene,makeRelic('mirror')):null;
let wandIndex=0,wandList=[],wandValue=-1;
import {advanceCapsules,moveCapsules} from './capsule-state.js';
import {capsuleCombat} from './capsule-play.js';
import {capsulePanel} from './capsule-panel.js';
import {novaFX,novaTargets} from './nova-fx.js';
import {novas,advanceFactories,moveTroops} from './factory-state.js';
import {factoryPanel} from './factory-panel.js';
import {factoryCombat} from './factory-play.js';
const foundry=ordinary?factoryCombat(scene,resolveForgeHits,persist,toast):null;
const factoryUI=ordinary?factoryPanel(persist,()=>{closeModal();requestWalkControl();},i=>foundry.site.planKiln(i)):null;
const toyWorks=ordinary?capsuleCombat(scene,resolveForgeHits,persist,toast):null;
const toyUI=ordinary?capsulePanel(persist,()=>{closeModal();requestWalkControl();},k=>toyWorks.arrived(k)):null;
function activePlant(){
 return carriedBlade?.kind==='capsule'?toyWorks:carriedBlade?.kind==='factory'?foundry:null;
}
function factoryReady(){return !!activePlant()&&!!walker&&attackAllowed()&&!dragonFX?.mounted();}
function factoryStep(dt){
 if(!foundry)return;
 const plant=activePlant();
 if(mode!=='play'||!usingBlade||plant!==foundry)foundry.hide();
 if(mode!=='play'||!usingBlade||plant!==toyWorks)toyWorks.hide();
 if(!factoryReady())return;
 plant.bind(run,world,carriedBlade,walker,yaw);
 plant.frame(dt);
 const hud=$('bladeHud'),msg=plant.hud();
 if(hud.textContent!==msg)hud.textContent=msg;
}
import {magnetArmy} from './magnet.js';
const army=ordinary?magnetArmy(scene,camera,resolveForgeHits,toast,persist,burst):null;
function hammerReady(){return !!walker&&carriedBlade?.kind==='magnet'&&attackAllowed()&&!dragonFX?.mounted();}
function stepArmy(dt){
 if(!army)return;
 if(!hammerReady()){
   if(!modal&&!walkPaused||carriedBlade?.kind!=='magnet'||mode!=='play')army.hide();
   return;
 }
 army.bind(run,world,carriedBlade,walker);
 const hud=$('bladeHud'),msg=army.hud();
 if(hud.textContent!==msg)hud.textContent=msg;
 army.frame(dt,yaw);
}
import {chickenControls} from './chicken-controls.js';
const chicken=ordinary?chickenControls(scene,camera,gameAudio,resolveForgeHits,burst,toast,()=>({
 run,world,walker,item:carriedBlade,equipped:usingBlade&&exploring()&&mode==='play',
 enabled:!!walker&&attackAllowed()&&!dragonFX?.mounted()
})):null;
const bowFX=ordinary?starBow(scene,resolveForgeHits):null;
const dragonFX=ordinary?dragonPlay(scene,resolveForgeHits,burst,(point,floor,origin)=>nukeSystem.launch(point,floor,origin)):null;
const wandFX=ordinary?wandPlay(scene,resolveForgeHits,burst):null;
const rainView=ordinary?makeRainView(scene,makeRelic('rain')):null;
const jiang=ordinary?createJiang(scene,camera,()=>({
 item:carriedBlade,player:walker,world,floor:run.floor,mission:run,yaw,keys,
 playing:exploring()&&mode==='play'&&run.status==='active'&&usingBlade,
 ok:carriedBlade?.kind==='jiang'&&!!walker&&attackAllowed()
}),toast,resolveForgeHits,updateCarry,()=>{
 if(run.status==='active'){armory?.activate();toast('笑笑蒋先生的攻击次数已用完，已切回狙击。');}
}):null;
const exploring=()=>ordinary&&isWalking();
const third=()=>exploring()&&overShoulder;
const cameraName=()=>third()?'第三人称':'第一人称';
const styleKey=()=>third()?'third':playStyle;
function chooseCamera(view){
 overShoulder=view==='third';playStyle=overShoulder?'walk':view;
 if(ordinary&&isWalking())try{localStorage.setItem(cameraPref,overShoulder?'third':'first');}catch{}
}
function usingForgeWeapon(){
 return exploring()&&mode==='play'&&usingBlade&&carriedBlade&&!scoped&&!run.machineLeft&&
   !controlledTurret&&!placingTurret&&!placingGravity&&!placingNuke&&!placingDrone&&!placingSwarm&&!missileSystem.active;
}
let healthTimeout;
function showHealth(rows){
 const hud=$('visitorHealth');
 clearTimeout(healthTimeout);
 hud.replaceChildren();
 for(const {a,life,loss} of rows.slice(0,4)){
   const row=document.createElement('div');
   const name=document.createElement('span'),hp=document.createElement('b'),bar=document.createElement('i');
   name.textContent=(a.speciesName||'访客')+'　−'+loss;
   hp.textContent=life+' / 100';
   bar.style.setProperty('--hp',life+'%');
   row.append(name,hp,bar);hud.append(row);
 }
 hud.hidden=!rows.length;
 healthTimeout=setTimeout(()=>hud.hidden=true,2400);
}
function damageRow(a,before,life){
 return {a,life,loss:Math.round((before-life)*100)/100};
}
const ammoScale=()=>third()?10:1;
function finaleAllowance(){
 const left=Math.min(30,Math.max(0,ammoMargin(level,run,world.targets.length)));
 return '最后三层 · 容错剩余 '+(third()?left:Math.floor(left/10))+' / '+(3*ammoScale());
}
function baseRounds(i=level){return LOADOUTS[i].ammo*ammoScale();}
function updateRoundLabels(){
 for(const el of document.querySelectorAll('[data-round-count]'))el.textContent=baseRounds(Number(el.dataset.roundCount));
}
function updateCarry(){
 const hud=$('bladeHud');
 if(dragonFX?.mounted()&&mode==='play'&&exploring()){
   hud.hidden=true;$('fireBtn').querySelector('span').textContent='龙技';return;
 }
 hud.hidden=!(exploring()&&mode==='play'&&carriedBlade);
 $('fireBtn').querySelector('span').textContent=usingForgeWeapon()?(carriedBlade.kind==='mirror'?'自动':carriedBlade.kind==='rain'?'升空':carriedBlade.kind==='comet'?'投掷':'挥击'):'射击';
 if(!hud.hidden){
  if(carriedBlade.kind==='capsule'){
    $('fireBtn').querySelector('span').textContent=usingBlade?'扭蛋':'射击';
    hud.textContent=usingBlade?'怪兽扭蛋厂 · F 建厂或进厂 · 左键扭蛋炮 · G 发车':'J 取出怪兽扭蛋厂';return;
  }
  if(carriedBlade.kind==='factory'){
    $('fireBtn').querySelector('span').textContent=usingBlade?'主炮':'射击';
    hud.textContent=usingBlade?'星铸兵工厂 · F 选址或进入厂房 · 左键主炮':'J 取出星铸兵工厂';return;
  }
  if(carriedBlade.kind==='rush'){
    hud.textContent=usingBlade?rushLabel(rushState(run,carriedBlade),carriedBlade):'J 取出无限加速剑';return;
  }
  if(carriedBlade.kind==='magnet'){
    hud.textContent=usingBlade?'万磁天兵锤 · 左键震击 · [ ] 选兵 · K 制造':'J 取出万磁天兵锤';return;
  }
  if(carriedBlade.kind==='chicken'){
    $('fireBtn').querySelector('span').textContent=usingBlade?'充气':'射击';
    hud.textContent=usingBlade?chicken.hud(carriedBlade):'J 取出疯狂尖叫鸡';return;
  }
  if(carriedBlade.kind==='bow'){
    $('fireBtn').querySelector('span').textContent=usingForgeWeapon()?'自动':'射击';
    hud.textContent=usingBlade?'星轨神弓 · '+bowCount(carriedBlade)+' / 18 箭 · '+carriedBlade.speed+' 轮/秒 · '+carriedBlade.range+' 米 · 耐久 '+carriedBlade.durability+' · J 暂停':'J 取出星轨神弓';
    return;
  }
  if(carriedBlade.kind==='dragon'){
    const d=dragons[wandIndex];
    wandValue=Math.floor(dragonEnergy(carriedBlade,Date.now()));
    $('fireBtn').querySelector('span').textContent=usingBlade?'召龙':'射击';
    hud.textContent=usingBlade?d.name+' · '+d.skill+'　魔力 '+wandValue+'/'+carriedBlade.mana+'（−100） · 耐久 '+carriedBlade.durability+'（−25） · [ ] 换龙 · Y 骑龙 · K 单召 · Shift+K 五龙 · L 回魔 · P 快回500 · J 狙击':'J 取出五行龙杖';
    return;
  }
  if(carriedBlade.kind==='wand'){
    const s=wandList[wandIndex];
    wandValue=Math.floor(wandEnergy(carriedBlade,Date.now()));
    $('fireBtn').querySelector('span').textContent=usingForgeWeapon()?'施法':'射击';
    hud.textContent=usingBlade?s.name+' · '+(wandIndex+1)+'/'+wandList.length+'　魔力 '+wandValue+'/'+carriedBlade.mana+'（耗 '+s.mana+'） · 耐久 '+carriedBlade.durability+' · [ ] 切换 · K 施法 · J 狙击':'J 取出融合魔杖';
    return;
  }
  if(carriedBlade.kind==='jiang'){
    const active=jiang.active(),manual=jiang.controlled();
    $('fireBtn').querySelector('span').textContent=usingForgeWeapon()?(manual?'普攻':active?'收回':'召唤'):'射击';
    hud.textContent='笑笑蒋先生 · 剩 '+carriedBlade.durability+'/'+carriedBlade.life+' 次 · '+
      (!usingBlade?'J 取出':manual?'左键普攻 · WASD 走位 · 空格跳跃 · U 退出':(active?'K 收回'+(carriedBlade.points.control?' · U 接管':''):'左键 / K 召唤')+' · J 狙击');
    return;
  }
  if(carriedBlade.kind==='mirror'){
    hud.textContent='镜像剑 · '+(usingBlade?'自动寻访':'已暂停')+' · 分身 '+crewSize(run,carriedBlade)+' · 耐久 '+carriedBlade.durability+'/'+carriedBlade.life+' · J '+(usingBlade?'切狙击':'继续')+'　C 切视角';
    return;
  }
  hud.textContent=(usingBlade?types[carriedBlade.kind].name+' · '+(carriedBlade.kind==='rain'?'剩 '+carriedBlade.quantity+' 次 · 半径':carriedBlade.kind==='comet'?'穿墙穿箱 · 剩 '+carriedBlade.quantity+' 把':'耐久 '+carriedBlade.durability+'/'+carriedBlade.life)+' · '+reachOf(carriedBlade)+' 米 · J 切狙击':'J 取出'+types[carriedBlade.kind].name)+'　C 切视角';
 }
}
function getEquipment(item){
 upgradeDragon(item);
 if(item?.id!==carriedBlade?.id){
   jiang?.clear();wandIndex=0;wandList=item?.kind==='dragon'?dragons:item?.kind==='wand'?wandSpells(item.points):[];
 }
 if(item?.id!==carriedBlade?.id){usingBlade=!!item;holdAttack=false;mirrors?.clear();mirrorWait=0;}
 carriedBlade=item;updateCarry();
}
function attackAllowed(){
 return usingForgeWeapon()&&!modal&&!walkPaused&&!document.hidden&&run.status==='active'&&!shopShotPending;
}
let eclipsePending=false;
async function tenDragons(){
 if(eclipsePending)return;
 const mission=run,floor=run.floor,id=carriedBlade?.id;
 const check=()=>run===mission&&run.floor===floor&&attackAllowed()&&carriedBlade?.id===id&&!dragonFX.missingTen();
 if(carriedBlade?.kind!=='dragon'||!attackAllowed()){toast('请先取出五行龙杖');return;}
 const missing=dragonFX.missingTen();
 if(missing){toast(missing);return;}
 
 eclipsePending=true;
 try{
   const paid=await spendEclipseMana(id,check);
   if(!paid){toast('十龙归一需要两套五行和 '+eclipseMana+' 魔力');return;}
   toast(dragonFX.fuse(run,world,walker.eye,camera,true),1050);
 }catch(e){toast('合体未完成。'+e.message);}
 finally{eclipsePending=false;}
}
function castWhileRiding(){
 holdAttack=false;
 const msg=dragonFX.rideCast();
 if(msg)toast(msg,850);
}
function castFactoryNova(i){
 const data=foundry.bind(run,world,carriedBlade,walker,yaw),n=novas[i];
 if(!data.novaStock[i]){toast(n.name+'未就绪 · 进厂点「原子弹」查看');return;}
 const ray=new T.Raycaster();
 ray.setFromCamera(new T.Vector2(0,0),camera);
 const hit=ray.intersectObject(world.floors?.[run.floor]?.group||world.group,true)
   .find(h=>isVisible(h.object)&&!h.object.userData.background);
 if(!hit){toast('请用准星瞄准地面或物体 · 未消耗');return;}
 const point=hit.point,victims=novaTargets(world,run.floor,point,n.radius);
 data.novaStock[i]--;
 (run.novaBlasts??=[[],[]])[i].push({point:point.toArray(),floor:run.floor});
 blastTerrain(point,run.floor,n.radius);
 nukeSystem.effects.push(novaFX(scene,point,n.radius,i===1));
 for(const a of victims){
   recordSwarmCapture(level,run,a.id);found(a,a.group.localToWorld(a.focus.clone()),true);
 }
 if(victims.length)gameAudio.hit(victims[0].id);
 updateProgress();updateFloorUi();resolveMission(level,run,world.targets.length);persist();updateResources();
 toast(n.name+' · 半径 '+n.radius+' 米 · 清除 '+victims.length+' 位访客',2700);
 if(run.status!=='active')settle();
}
function forgeKeys(event){
 if(event.code==='KeyF'&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.isComposing&&factoryUI&&!event.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   if(modal&&(!factoryUI.el.hidden||!toyUI.el.hidden)){
     event.preventDefault();if(!event.repeat){closeModal();requestWalkControl();}return;
   }
   if(factoryReady()){
     event.preventDefault();if(event.repeat)return;
     tickMission();if(run.status!=='active')return;
     const plant=activePlant(),data=plant.bind(run,world,carriedBlade,walker,yaw);
     if(plant.site.interact()){
       holdAttack=false;
       if(plant===toyWorks){toyUI.open(data);showModal('capsule');}
       else{factoryUI.open(data);showModal('factory');}
     }
     return;
   }
 }
 if(!exploring()||mode!=='play'||modal||walkPaused||run.status!=='active'||event.ctrlKey||event.altKey||event.metaKey||event.isComposing||missileSystem.active)return;
 if(event.code==='KeyB'&&factoryReady()){activePlant().site.cancel();return;}
 if(event.code==='KeyG'&&factoryReady()&&carriedBlade.kind==='factory'){
   event.preventDefault();if(!event.repeat)castFactoryNova(event.shiftKey?1:0);return;
 }
 if(event.code==='KeyG'&&factoryReady()&&carriedBlade.kind==='capsule'){
   event.preventDefault();if(event.repeat)return;
   toyWorks.bind(run,world,carriedBlade,walker,yaw);toyWorks.whistle();return;
 }
 if(hammerReady()&&['KeyK','KeyY','KeyG','KeyB','KeyF','KeyT','BracketLeft','BracketRight'].includes(event.code)&&!event.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   event.preventDefault();
   if(!event.repeat){army.bind(run,world,carriedBlade,walker);army.key(event.code);}
   return;
 }
 if(!event.target.closest?.('input,textarea,select,[contenteditable="true"]')&&chicken?.key(event)){
   event.preventDefault();holdAttack=false;return;
 }
 if(dragonFX&&!event.repeat&&!event.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   if(!jiang?.controlled()&&['KeyY','KeyX','BracketLeft','BracketRight'].includes(event.code)){
     const msg=dragonFX.rideKey(event.code);
     if(msg!==null){
       event.preventDefault();holdAttack=false;setScope(false);stopMachineFire();updateCarry();toast(msg,1150);return;
     }
   }
   if(dragonFX.mounted()){
     if(event.code==='KeyK'){event.preventDefault();castWhileRiding();return;}
     if(['KeyJ','KeyC','KeyG','BracketLeft','BracketRight'].includes(event.code)){
       toast('按 Y 下龙后再切换或合体');return;
     }
   }
 }
 if(['KeyL','KeyP'].includes(event.code)&&!event.repeat&&carriedBlade?.kind==='dragon'&&attackAllowed()&&!event.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   event.preventDefault();
   const id=carriedBlade.id,mission=run;
   const valid=()=>run===mission&&carriedBlade?.id===id&&attackAllowed();
   rechargeDragon(id,event.code==='KeyP'?'quick':event.shiftKey?10:1,valid).then(result=>{
     if(!valid())return;
     if(result)toast('耐久 −'+result.spent+'　魔力 +'+result.gained,950);
     else if(event.code==='KeyP'&&dragonEnergy(carriedBlade,Date.now())>=carriedBlade.mana)toast('魔力已满，未消耗耐久',1000);
     else toast(carriedBlade.durability<=dragonWear?'保留最后 25 耐久用于召龙':'魔力空位不足 3 点，未消耗耐久',1100);
   }).catch(e=>toast('回魔未完成。'+e.message));
   return;
 }
 if(event.code==='KeyG'&&!event.repeat&&dragonFX&&!event.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   event.preventDefault();holdAttack=false;
   if(event.shiftKey){tenDragons();return;}
   if(eclipsePending)return;
   toast(dragonFX.fuse(run,world,walker.eye,camera),1600);return;
 }
 if(['dragon','wand'].includes(carriedBlade?.kind)&&usingBlade&&!event.repeat&&['BracketLeft','BracketRight'].includes(event.code)&&!event.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   event.preventDefault();
   wandIndex=(wandIndex+wandList.length+(event.code==='BracketRight'?1:-1))%wandList.length;
   holdAttack=false;updateCarry();
   const s=wandList[wandIndex];toast(s.name+' · '+s.desc+' · 耗魔 '+s.mana,1800);return;
 }
 if(event.repeat||!['KeyJ','KeyC','KeyK'].includes(event.code))return;
 if(event.target.closest?.('input, textarea, select, [contenteditable="true"]'))return;
 if(event.code==='KeyK'){
   if(attackAllowed()){
     if(event.shiftKey&&carriedBlade.kind==='dragon'){holdAttack=false;strike(null,true);}
     else{holdAttack=true;shoot();}
   }return;
 }
 stopMachineFire();setScope(false);
 if(event.code==='KeyC'){
   chooseCamera(third()?'walk':'third');updateStyleUi();updateResources();updateFloorUi();updateCamera(1);
   toast(cameraName()+'探索 · 狙击伤害 '+rifleDamage(third())+' · 剩余 '+rifleAmmo(level,run,third())+' 发');return;
 }
 if(!carriedBlade){toast('在主菜单的「锻造」里完成挑战并装备武器。');return;}
 usingBlade=!usingBlade;if(!usingBlade)armory?.activate();updateResources();
 if(carriedBlade.kind==='jiang')jiang.clear();
 toast(usingBlade?types[carriedBlade.kind].name+(carriedBlade.kind==='capsule'?' · F 建厂 · G 发车':carriedBlade.kind==='jiang'?' · 左键或 K 召唤':carriedBlade.kind==='bow'?' · 自动追踪已开启':carriedBlade.kind==='mirror'?' · 自动寻访已开启':carriedBlade.kind==='rain'?' · 左键升空十把，10 秒后落地':carriedBlade.kind==='comet'?' · 左键或 K 投掷 · 可穿墙穿箱':' · 靠近访客，按住左键或 K 连击'):'已切回狙击 · J 切锻造武器');
}
let mirrorWait=0,mirrorPending=false,mirrorFloor=-1;
const autoMirror=()=>carriedBlade?.kind==='mirror'&&attackAllowed()&&walker;
function drawMirrors(dt,t){
 if(!mirrors)return;
 if(!autoMirror()||mirrorFloor!==run.floor){mirrors.clear();return;}
 mirrors.frame(dt,t,walker.eye,crewSize(run,carriedBlade));
}
async function seekMirrors(seconds){
 if(!autoMirror()||mirrorPending)return;
 mirrorWait=Math.max(0,mirrorWait-seconds);
 if(mirrorWait>0)return;
 const id=carriedBlade.id,mission=run,floor=run.floor;
 const valid=()=>run===mission&&floor===run.floor&&autoMirror()&&carriedBlade.id===id;
 if(!world.targets.some(a=>a.floor===floor&&!a.found&&!a.phaseUntil&&a.group.visible)){
   mirrorFloor=floor;mirrors.idle();mirrorWait=.2;return;
 }
 mirrorPending=true;
 try{
   const result=await useMirror(id,valid,live=>planMirrors(live,world.targets,run,walker.eye));
   if(!result){mirrorWait=.2;getEquipment(currentItem(readRingWallet()));return;}
   const {item,hits}=result;
   if(mission!==run||run.status!=='active'||mode!=='play')return;
   mirrorWait=1/item.speed;
   mirrorFloor=floor;
   explorer.swing('mirror',performance.now(),1000/item.speed,2,yaw);
   mirrors.pulse(hits,walker.eye);
   resolveForgeHits(item,hits);
   if(item.broken){
     mirrors.clear();
     if(run.status==='active'){
       armory?.activate();toast('镜像剑耐久耗尽，分身消散。已切回狙击。',2800);
     }
   }
 }catch(e){mirrorWait=1;toast('镜像剑自动寻访未完成。'+e.message);}
 finally{mirrorPending=false;}
}
let bowPending=false,bowWait=0;
async function stepBow(dt){
 if(!bowFX)return;
 const playing=mode==='play'&&!modal&&!walkPaused&&!document.hidden;
 bowFX.frame(dt,run,world,playing);
 if(carriedBlade?.kind!=='bow'||!playing||!walker||!attackAllowed()||dragonFX?.mounted())return;
 bowWait=Math.max(0,bowWait-dt);
 if(bowWait>0||bowPending||bowFX.busy())return;
 const id=carriedBlade.id,mission=run,floor=run.floor;
 const valid=()=>mission===run&&run.floor===floor&&carriedBlade?.id===id&&attackAllowed()&&!dragonFX?.mounted();
 const hits=bowTargets(world,run,carriedBlade,walker.eye);
 if(!hits.length){bowWait=.12;return;}
 bowPending=true;
 try{
   const item=await useSwing(id,valid);
   if(!item){getEquipment(currentItem(readRingWallet()));return;}
   if(run!==mission||run.floor!==floor||run.status!=='active')return;
   bowWait=1/item.speed;
   explorer.swing('bow',performance.now(),1000/item.speed,2,yaw);
   bowFX.fire(item,hits,run,world,walker.eye,camera);
   if(item.broken){armory?.activate();toast('最后一轮星箭已射出 · 已切回狙击',1800);}
 }catch(e){bowWait=1;toast('星轨神弓未能发射。'+e.message);}
 finally{bowPending=false;}
}
import {rushState,rushLabel,advanceRush,rate} from './rush.js';
import {rushTargets,rushWave} from './rush-wave.js';
const rushFX=ordinary?rushWave(scene):null;
let rushAnimation=0,rushBilling=false,rushVolley=0,rushStored=0,rushOwner=null;
function driveRush(dt,held){
 const item=carriedBlade,mission=run,id=item.id,s=rushState(run,item);
 if(rushBilling)return;
 const count=advanceRush(s,item,dt,held);
 if(s.wear>=1){
   rushBilling=true;
   useSwing(id,()=>run===mission&&carriedBlade?.id===id).then(result=>{
     if(!result)return;
     s.wear=Math.max(0,s.wear-1);
     if(run===mission)persist();
     if(result.broken){holdAttack=false;armory?.activate();toast('无限加速剑耐久耗尽，已切回狙击');}
   }).catch(e=>{holdAttack=false;toast(e.message);}).finally(()=>{rushBilling=false;});
 }
 if(!count)return;
 const now=performance.now(),delay=Math.max(85,1000/rate(s,item));
 if(now>=rushAnimation){
   explorer.swing('rush',now,delay,item.range,yaw);rushAnimation=now+delay*.88;
 }
 $('bladeHud').textContent=rushLabel(s,item);
 const eye=walker.eye,{near,far}=rushTargets(world,run,eye,item,s);
 const damage=Math.min(100,count*hitPower(item.power));
 const hits=near.map(t=>({...t,damage}));
 if(rushOwner!==s||!far.length){rushStored=0;rushVolley=0;rushOwner=s;}
 if(far.length){
   rushStored=Math.min(100,rushStored+damage);
   if(now>=rushVolley){
     rushVolley=now+95;
     rushFX.show(eye,far);
     hits.push(...far.map(t=>({...t,damage:rushStored})));
     rushStored=0;
   }
 }
 if(hits.length)resolveForgeHits(item,hits);
}
function stepBlade(dt){
 rushFX?.frame(dt);
 if(!holdAttack){rushStored=0;rushVolley=0;}
 if(carriedBlade?.kind==='chicken'){
   holdAttack=false;
   if(chicken.active()){
     const hud=$('bladeHud'),msg=chicken.hud(carriedBlade);
     if(hud.textContent!==msg)hud.textContent=msg;
   }
   return;
 }
 if(dragonFX?.mounted()){holdAttack=false;return;}
 if(carriedBlade?.kind==='dragon'&&Math.floor(dragonEnergy(carriedBlade,Date.now()))!==wandValue)updateCarry();
 if(carriedBlade?.kind==='wand'&&Math.floor(wandEnergy(carriedBlade,Date.now()))!==wandValue)updateCarry();
 if(carriedBlade?.kind==='jiang'){holdAttack=false;return;}
 if(carriedBlade?.kind==='bow'||carriedBlade?.kind==='mirror'||!attackAllowed()){holdAttack=false;return;}
 if(drag&&!drag.moved&&performance.now()-drag.pressedAt>=210){
   drag.moved=true;holdAttack=true;
 }
 if(carriedBlade.kind==='rush'){driveRush(dt,holdAttack);return;}
 if(holdAttack&&!swiping&&performance.now()>=forgeReady)shoot();
}
async function strike(hit,wholeSet=false){
 if(army?.busy())return;
 if(carriedBlade?.kind==='rush'&&attackAllowed()){driveRush(0,true);return;}
 if(carriedBlade?.kind==='bow'||carriedBlade?.kind==='mirror'||!attackAllowed()||swiping||performance.now()<forgeReady)return;
 const id=carriedBlade.id,mission=run,floor=run.floor;
 const delay=1000/carriedBlade.speed;
 const heading=yaw,aimed=carriedBlade.kind==='comet'?throwAim(walker,camera,hit):null;
 const raining=carriedBlade.kind==='rain';
 if(aimed||raining)holdAttack=false;
 const index=wandIndex,dragon=carriedBlade.kind==='dragon'?dragons[index]:null,magic=carriedBlade.kind==='wand'?wandList[index]:null;
 if(dragon&&wholeSet&&(carriedBlade.durability<5*dragonWear||dragonEnergy(carriedBlade,Date.now())<500)){
   toast('召齐五龙需要 500 魔力、125 耐久 · P 快速回魔');return;
 }
 if(dragon&&dragonEnergy(carriedBlade,Date.now())<dragon.mana){
   holdAttack=false;forgeReady=performance.now()+450;
   toast('魔力不足 · 约 '+Math.ceil((100-dragonEnergy(carriedBlade,Date.now()))/2)+' 秒后可再次召龙 · L 回魔，P 快回 500',1100);return;
 }
 if(magic&&wandEnergy(carriedBlade,Date.now())<magic.mana){
   holdAttack=false;forgeReady=performance.now()+400;
   toast('魔力不足 · '+magic.name+' 需要 '+magic.mana+' 点，每秒恢复 12 点',850);return;
 }
 const piloting=carriedBlade.kind==='magnet'&&army.pilot();
 if(carriedBlade.kind==='magnet')army.bind(run,world,carriedBlade,walker);
 const factoryShot=activePlant();
 if(factoryShot)factoryShot.bind(run,world,carriedBlade,walker,yaw);
 const targets=factoryShot||piloting||dragon||magic||aimed||raining?[]:visitorsInReach(world,walker,camera,floor,carriedBlade);
 const valid=()=>mission===run&&floor===run.floor&&attackAllowed()&&carriedBlade?.id===id;
 swiping=true;
 try{
   const volley=raining?rollRain(walker.scene,walker.eye,floor,carriedBlade):null;
   const item=dragon?await summonDragon(id,index,valid,wholeSet):magic?await useWand(id,index,valid):await useSwing(id,valid);
   if(!item){getEquipment(currentItem(readRingWallet()));return;}
   forgeReady=performance.now()+delay;
   if(run!==mission||mode!=='play'||floor!==run.floor||run.status!=='active')return;
   explorer.swing(item.kind,performance.now(),delay,reachOf(item),heading);
   if(dragon){
     for(const d of wholeSet?dragons:[dragon])dragonFX.cast(item,d,mission,world,floor,walker.eye,camera);
     toast(wholeSet?'五龙齐聚 · 魔力 −500　耐久 −125':dragon.name+' · '+dragon.skill+'　魔力 −100　耐久 −25',950);
   }else if(magic){
     wandFX.cast(item,magic,mission,world,floor,walker.eye,camera);
   }else if(volley){
     (run.rains??=[]).push(volley);
     updateRain(0);persist();
     toast('十剑升空 · 金色光圈已标记落点，10 秒后碎裂。',1800);
   }else if(aimed)comets.cast(item,aimed,mission,floor);
   else if(factoryShot)factoryShot.fire(item);
   else if(piloting)army.shoot(item);
   else resolveForgeHits(item,targets);
   if(item.broken){
     if(run.status==='active')armory?.activate();
     if(volley)toast('最后一轮星雨已升空 · 落点已标记，已切回狙击。',2200);
     else if(aimed)toast('最后一把投掷剑已飞出，已切回狙击。',2200);
     else if(dragon)toast('龙杖剩余耐久不足 25，已碎裂。已召唤的龙会继续战斗。',2500);
     else{burst(walker.eye,0xffb15f,18,.5);toast(types[item.kind].name+' 耐久耗尽，已碎裂消失。已切回狙击。',3500);}
   }
 }catch(e){holdAttack=false;toast('锻造武器操作未完成。'+e.message);}
 finally{swiping=false;}
}
function resolveForgeHits(item,targets,impact){
   const hits=targets.filter(t=>!t.a.found&&!t.a.phaseUntil);
   if(hits.length){
     const batch=hits.length>1,rows=[],reclaimed=[];
     let captures=0,dodges=0,jammed=false;
     for(const {a,point,damage:baseDamage=item.power} of hits){
       const damage=item.kind==='rush'?baseDamage:item.kind==='bow'?Math.min(90,hitPower(baseDamage)):hitPower(baseDamage);
       const before=visitorHealth(run,a.id);
       const dodged=before<=damage&&!hasMarketService('phaseLock')&&tryPhaseDodge(world,run,a,Math.random,{refundShot:false});
       const life=dodged?0:hitVisitor(run,a.id,damage);
       if(!dodged)rows.push(damageRow(a,before,life));
       if(life>0){
         burst(point,types[item.kind].color,6,.4);
         if(!batch)gameAudio.hit(a.id);
       }else if(dodged){
         gravityField?.forget(a.id);a.phaseUntil=clock.elapsedTime+.65;a.group.visible=false;
         burst(point,0xc5e6ff,12,.5);dodges++;
         if(!batch)toast('跃迁访客躲开了，寻找新的藏点。');
       }else if(recordSwarmCapture(level,run,a.id)){
         jammed=jammerPulse(a)||jammed;found(a,point,batch);captures++;if(item.kind==='magnet')reclaimed.push(point);
         if(batch)burst(point,0xd8fa83,12,1);
       }
     }
     showHealth(rows);
     if(jammed)clearEffects(true);
     if(reclaimed.length)army.collect(item,reclaimed);
     if(item.kind==='jiang')countDefeats(run,item,captures);
     if(item.kind==='mirror'){
       const added=splitMirrors(run,item,captures);
       if(added)toast('镜像剑 · 击败 '+captures+' 位，新增 '+added+' 个分身 · 现有 '+crewSize(run,item)+' 个',1600);
     }
     if(batch){
       gameAudio.hit(hits[0].a.id);updateProgress();
       if(item.kind!=='capsule'&&item.kind!=='factory'&&item.kind!=='rush'&&item.kind!=='magnet'&&item.kind!=='mirror'&&item.kind!=='chicken'&&item.kind!=='bow')toast((item.eclipse?'五行太阳':types[item.kind].name)+' · 命中 '+(hits.length-dodges)+' 位'+(captures?' · 发现 '+captures+' 位':'')+(dodges?' · 躲开 '+dodges+' 位':''),1100);
     }
     resolveMission(level,run,world.targets.length);persist();updateResources();
     if(run.status!=='active')settle();
   }else if(item.kind==='comet'){
     burst(impact,0x72dfff,7,.35);
     if(!item.broken)toast('投掷剑未命中 · 本次消耗 1 把',800);
   }else toast('挥空 · 耐久 −1　'+types[item.kind].tag,850);
}
function updateRain(dt){
 const hud=$('rainStatus');
 if(!run.rains?.length){hud.hidden=true;return;}
 const landed=advanceRain(run,dt);
 rainView.draw(run.rains,run.floor);
 hud.hidden=!run.rains.length;
 if(!hud.hidden){
   const next=run.rains[0],left=Math.ceil(next.remaining*10)/10;
   const label='✦ 星雨 · '+(next.floor===run.floor?'10 个落点':(next.floor+1)+' 层')+' · '+left.toFixed(1)+' 秒'+(run.rains.length>1?' · 已升空 '+run.rains.length+' 轮':'');
   if(hud.textContent!==label)hud.textContent=label;
   hud.classList.toggle('urgent',left<=1.2);
 }
 for(const s of landed){
   if(run.status!=='active')break;
   if(s.floor===run.floor){
     for(const p of s.points)burst(new T.Vector3(...p),0xffca62,9,1.5);
   }
   const hits=rainHits(s,world.targets);
   if(hits.length)resolveForgeHits({kind:'rain',power:s.power},hits);
   else{toast('星雨落地 · 十把剑碎裂，没有命中访客。',1500);persist();}
 }
}
function stepComets(dt){
 if(!comets)return;
 if(mode!=='play'||run.status!=='active'){comets.clear();rainView.clear();$('rainStatus').hidden=true;return;}
 if(modal||walkPaused||document.hidden)return;
 comets.step(dt,world,run,resolveForgeHits);
}
let saves=customMap?{[CUSTOM_LEVEL]:freshMission(CUSTOM_LEVEL,[],0,0)}:PRACTICE_MODE?[freshPractice(1,LARGE_PRACTICE?'large':'small')]:restoreProgress(LEVELS,null),mapPage=0,lastTick=performance.now(),saveElapsed=0,resourceSecond=-1;
if(ringPlay)saves[CUSTOM_LEVEL]=ringPlay.resume(saves[CUSTOM_LEVEL]);
if(specialJob){
 const saved=readSpecialSave(specialJob.id);
 if(saved?.status==='won')location.replace('./?view=specials');
 if(saved&&['active','lost','won'].includes(saved.status)&&Array.isArray(saved.found))Object.assign(saves[CUSTOM_LEVEL],saved);
}
try{playStyle=((ringStage&&localStorage.getItem('alien-hideout:ring-style'))??localStorage.getItem('alien-hideout-play-style'))==='walk'?'walk':'observer';
 if(ordinary){
   overShoulder=isWalking()&&localStorage.getItem(cameraPref)==='third';
   if(params.get('explore')==='third'){
     chooseCamera('third');localStorage.setItem('alien-hideout-play-style','walk');
     params.delete('explore');history.replaceState(history.state,'',location.pathname+'?'+params);
   }
 }
 if(!PRACTICE_MODE&&!customMap){const stored=JSON.parse(localStorage.getItem(progressKey()));saves=restoreProgress(LEVELS,stored);}sound=localStorage.getItem('alien-hideout-sound')!=='off';}catch{}
$('mapCount').textContent=String(LEVELS.length).padStart(2,'0')+' 个挑战 · 12 张原地图 + 十二层终局';
$('levelCards').innerHTML=LEVELS.map((l,i)=>'<button class="level-card'+(i>=6?' ultimate-card':'')+(l.precision?' precision-card':'')+'" data-level="'+i+'"><span class="level-art '+(l.art||['yard','dock','desert'][i])+'"><i></i><b></b><em></em></span><span class="level-text"><small>'+String(i+1).padStart(2,'0')+' / '+l.en+'</small><strong>'+l.name+'</strong><span>'+l.count+' 位访客 · '+(l.finale?'12 层 / 30 分钟 / <span data-round-count="12">276</span> 发':'面积 '+(l.width*l.depth/(LEVELS[0].width*LEVELS[0].depth)).toFixed(1)+'×'+(l.floors?' / 每层 · '+l.floors+' 层 · 10×':l.precision?' · <span data-round-count="'+i+'">'+LOADOUTS[i].ammo+'</span> 发 / 0 提示':''))+'<i class="complete-label"></i></span>'+difficultyBadge(i)+'</span><span class="level-arrow">↗</span></button>').join('');
$('difficultyRows').innerHTML=LEVELS.map((l,i)=>{const d=DIFFICULTY[i],b=LOADOUTS[i];return '<tr><th scope="row"><span class="rating-number">'+String(i+1).padStart(2,'0')+'</span>'+l.name+'<small>'+l.count+' 位 · '+b.seconds/60+' 分钟 · <span data-round-count="'+i+'">'+b.ammo+'</span> 发 · '+b.hints+' 提示'+(l.finale?'（起始）':'')+'</small></th><td>'+difficultyBadge(i)+'</td><td><b>'+d.focus+'</b><span>'+d.reason+'</span></td></tr>';}).join('');
$('mapPages').innerHTML=Array.from({length:Math.ceil(LEVELS.length/3)},(_,i)=>'<button class="map-page" data-page="'+i+'" aria-label="'+['原有地图','广域地图','终极地图','零失误挑战','最终级组合挑战'][i]+'">'+['01–03','04–06','07–09 · 终极','10–12 · 零失误','13 · 最终级'][i]+'</button>').join('');

function renderAbilityPanel(axis=-1){
 const order=abilityOrder(axis);
 $('abilitySortStatus').textContent=axis<0?'按地图顺序排列':ABILITY_AXES[axis].name+'要求：由高到低';
 document.querySelectorAll('[data-ability-sort]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.abilitySort)===axis)));
 document.querySelectorAll('[data-ability-axis]').forEach(h=>h.setAttribute('aria-sort',Number(h.dataset.abilityAxis)===axis?'descending':'none'));
 $('abilityRows').innerHTML=order.map(i=>'<tr class="'+(i===level?'ability-current':'')+'"><th scope="row"><span class="rating-number">'+String(i+1).padStart(2,'0')+'</span>'+LEVELS[i].name+'<small>'+DIFFICULTY[i].focus+(i===level?' · 当前选图':'')+'</small></th>'+ABILITY_SCORES[i].map((n,a)=>'<td><span class="ability-meter'+(n>=8?' ability-demanding':'')+'" aria-label="'+ABILITY_AXES[a].name+'要求 '+n+' 分，满分 10 分"><b>'+n.toFixed(1)+'</b><span class="ability-track" aria-hidden="true"><i style="width:'+n*10+'%"></i></span></span></td>').join('')+'</tr>').join('');
}
$('abilityDefinitions').innerHTML=ABILITY_AXES.map(a=>'<div><strong>'+a.name+'</strong><span>'+a.description+'</span></div>').join('');
$('abilityHead').innerHTML='<th scope="col">地图 / 主要考验</th>'+ABILITY_AXES.map((a,i)=>'<th scope="col" data-ability-axis="'+i+'" aria-sort="none"><button data-ability-sort="'+i+'" aria-label="按'+a.name+'要求从高到低排序" aria-pressed="false">'+a.name+' <span aria-hidden="true">↓</span></button></th>').join('');
document.querySelectorAll('[data-ability-sort]').forEach(b=>b.addEventListener('click',()=>renderAbilityPanel(Number(b.dataset.abilitySort))));

function showMapPage(page){mapPage=page;document.querySelectorAll('.level-card').forEach((b,i)=>b.hidden=Math.floor(i/3)!==page);document.querySelectorAll('.map-page').forEach((b,i)=>{b.classList.toggle('active',i===page);b.setAttribute('aria-pressed',String(i===page));});}
document.querySelectorAll('.map-page').forEach(b=>b.addEventListener('click',()=>{persist();loadLevel(Number(b.dataset.page)*3);}));
function persist(){
 if(!world||!run)return;saveWalkView();if(PRACTICE_MODE||customMap){
  run.found=world.targets.filter(a=>a.found).map(a=>a.id);saves[level]=run;
  ringPlay?.save(run);
  if(specialJob&&!specialPaid)localStorage.setItem(specialSaveKey(specialJob.id),JSON.stringify(run));
  return;
 }
 // Another open map may have newer progress. Only write this mission's slot.
 try{const latest=restoreProgress(LEVELS,JSON.parse(localStorage.getItem(progressKey())));saves=saves.map((s,i)=>i===level?s:latest[i]);}catch{}
 run.found=world.targets.filter(a=>a.found).map(a=>a.id);saves[level]=run;
 try{localStorage.setItem(progressKey(),JSON.stringify(saves));}catch{}
 updateCards();
}
function updateCards(){if(customMap)return;document.querySelectorAll('.level-card').forEach((b,i)=>{b.classList.toggle('selected',i===level);b.setAttribute('aria-pressed',String(i===level));const s=saves[i];b.querySelector('.complete-label').textContent=s.status==='won'?' · 已完成':s.status==='lost'?' · 可重试':s.found.length?' · '+s.found.length+' 已发现':'';});}
function currentFloor(){return world.floors?.[run.floor];}
function syncFloorScene(){
 if(customMap){camera.far=1600;scene.fog=null;
  if(ringStage)scene.background=new T.Color(world.ringRoom?.index===run.floor?world.ringRoom.sky:world.config.sky);
  return;}
 if(LARGE_PRACTICE){camera.far=1000;scene.fog=new T.Fog(world.config.sky,420,750);return;}
 if(!world.config.finale)return;
 const f=currentFloor(),c=f.config;
 camera.position.copy(f.observer);camera.far=f.merged?1800:500;
 baseFov=viewFov(f.merged?12:run.floor,innerWidth/innerHeight);
 scene.background=new T.Color(c.sky);scene.fog=new T.Fog(c.sky,f.merged?1100:c.wide?240:camera.position.length()+15,f.merged?1750:c.wide?460:camera.position.length()+115);
 const span=Math.max(32,c.width*.72);sun.shadow.camera.left=-span;sun.shadow.camera.right=span;sun.shadow.camera.top=span;sun.shadow.camera.bottom=-span;sun.shadow.camera.updateProjectionMatrix();
}
function neutral(home=false){if(!home&&isWalking()&&mode==='play'){initWalk();return;}recoil.reset();setScope(false);mousePosition.valid=false;const look=new T.Vector3(home?-7:0,(world.floors?.[run.floor]?.baseY||0)+(home?2.7:2.4),0).sub(camera.position).normalize();targetYaw=Math.atan2(look.x,-look.z);targetPitch=Math.asin(look.y);if(world.config.finale&&currentFloor().merged){targetYaw=currentFloor().startYaw;targetPitch=-.12;}yaw=targetYaw;pitch=targetPitch;zoom=1;currentFov=home&&world.config.wide?44:baseFov;updateZoom();updateCamera(1);}
function updateCamera(dt){
 const amount=Math.min(1,dt*12),targetFov=mode==='home'?(world.config.wide?(innerWidth<700?53:44):baseFov):2*Math.atan(Math.tan(T.MathUtils.degToRad(baseFov)/2)/zoom)*180/Math.PI;
 if(scopeTransition){
  const view=scopeTransition.step(dt,targetFov,innerWidth/innerHeight,yaw);
  yaw=targetYaw=view.yaw;pitch=targetPitch=view.pitch;currentFov=view.fov;
  if(view.done)scopeTransition=null;
 }else{yaw+=(targetYaw-yaw)*amount;pitch+=(targetPitch-pitch)*amount;currentFov+=(targetFov-currentFov)*amount;}
 const kick=recoil.step(dt,currentFov,reducedMotion.matches),viewYaw=yaw+kick.yaw,viewPitch=pitch+kick.pitch;
 camera.fov=currentFov+kick.fov;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 const dir=new T.Vector3(Math.sin(viewYaw)*Math.cos(viewPitch),Math.sin(viewPitch),-Math.cos(viewYaw)*Math.cos(viewPitch));
 camera.lookAt(camera.position.clone().add(dir));camera.rotateZ(kick.roll);
 explorer?.frame(camera,mode==='play'&&isWalking()?walker:null,dir,third()&&!scoped,usingForgeWeapon()?carriedBlade.kind:null,performance.now()/1000,viewYaw,army?.seat()??dragonFX?.mounted(),chicken?.state.plane||usingBlade&&carriedBlade?.kind==='chicken'?chicken.state:null);
 jiang?.follow(dir);
 camera.updateMatrixWorld();
}
function loadLevel(i){mirrors?.clear();mirrorWait=0;comets?.clear();rainView?.clear();$('rainStatus').hidden=true;$('visitorHealth').hidden=true;turretModels.clear();leaveTurret();cancelGravity();bombEffects.clear();droneSystem?.dispose();droneSystem=null;placingDrone=false;placingNuke=false;swarmSystem?.dispose();swarmSystem=null;placingSwarm=false;walker=null;walkAreas.clear();gameAudio.stop();recoil.reset();setScope(false);clearEffects();$('hintMarker').hidden=true;particles.forEach(p=>{scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();});particles=[];if(world){scene.remove(world.group);disposeWorld(world);}level=i;run=saves[i];lastTick=performance.now();saveElapsed=0;showMapPage(Math.floor(i/3));world=createWorld(i,run.layoutSeed,run.supplySeed,run.supplyVersion,run.editPlan);restorePhaseMoves(world,run);restoreNukeTerrain(world,run.nukeBlasts);run.novaBlasts?.forEach((list,i)=>restoreNukeTerrain(world,list,novas[i].radius));gravityField=new GravityField(world,run);floorViews=Array(world.floors?.length||1).fill(null);setWorldFloor(world,run.floor);camera.position.copy(observerPosition(i,run.floor));baseFov=viewFov(i,innerWidth/innerHeight);scene.add(world.group);const span=Math.max(32,world.config.width*.72);sun.shadow.camera.left=-span;sun.shadow.camera.right=span;sun.shadow.camera.top=span;sun.shadow.camera.bottom=-span;sun.shadow.camera.far=500;sun.shadow.camera.updateProjectionMatrix();sun.position.set(-20,(world.config.wide?95:38)+(world.floors?.[run.floor]?.baseY||0),24);sun.target.position.set(0,world.floors?.[run.floor]?.baseY||0,0);scene.background=new T.Color(world.config.sky);scene.fog=new T.Fog(world.config.sky,world.config.wide?(level>=7?240:145):camera.position.length()+15,world.config.wide?(level>=7?460:330):camera.position.length()+115);world.targets.forEach(a=>{if(saves[i].found.includes(a.id)){a.found=true;a.group.visible=false;}});world.encounters?.sync(run);ringSkillUI?.select(false);world.pickups.forEach(p=>{p.picked=run.picked.includes(p.id);p.destroyed=(run.destroyedPickups||[]).includes(p.id);p.group.visible=!p.picked&&!p.destroyed;});swarmSystem=new SwarmSystem(world,run,(a,p)=>{recordSwarmCapture(level,run,a.id);found(a,p);});droneSystem=new DroneSystem(world,run,(a,p)=>{recordSwarmCapture(level,run,a.id);found(a,p);burst(p,0x9bffff,25,1.5);});$('floorPanel').hidden=!world.floors;$('floorButtons').innerHTML=world.floors?world.floors.filter(f=>f!==world.ringRoom).map(f=>'<button data-floor="'+f.index+'"><b>'+String(f.index+1)+'F</b><span>'+f.name+'</span><small></small></button>').join(''):'';document.querySelectorAll('[data-floor]').forEach(b=>b.addEventListener('click',()=>switchFloor(Number(b.dataset.floor))));$('sectorNum').textContent=String(i+1).padStart(2,'0');$('sceneTitle').textContent=world.config.name;$('missionName').textContent=world.config.name;$('missionSector').textContent=String(i+1).padStart(2,'0');$('noteSector').textContent=String(i+1).padStart(2,'0');$('fieldNote').innerHTML=world.config.note;document.querySelector('.mission-foot').firstChild.textContent=PRACTICE_MODE?'独立练习 · 不发奖励 ':ringStage?'套环关 · 范围技能已禁用 ':world.config.precision?'一枪落空 · 立即失败 ':'资源有限 · 仔细观察 ';$('viewMode').textContent=world.config.precision?'零失误挑战 · 一枪不容失误':world.config.wide?'广域地图 · 向左右转动搜索':'全景地图 · 1× 可看全貌';syncFloorScene();neutral(mode==='home');updateProgress();updateCards();updateFloorUi();updateStyleUi();}
function updateProgress(){
 const n=world.targets.filter(a=>a.found).length;
 $('foundCount').textContent=n;$('sceneProgress').textContent='已发现 '+n+' / '+(ringStage?.count??world.targets.length);
 $('sceneSearch').textContent=world.config.finale?'前 9 层自由切换 · 清空后解锁最后三层':world.config.precision?'零失误 · 随机 2～5 箱 · 最高 10×':world.floors?'随机藏身 · '+world.floors.length+' 层 '+world.targets.length+' 位 · 最高 10×':world.config.wide?'广域地图 · 需要转动镜头搜索':'1× 可看全貌 · 放大寻找细节';
 $('totalCount').textContent=ringStage?.count??world.targets.length;
 $('progressDots').innerHTML=world.config.finale?FINALE_COUNTS.map((_,i)=>'<i title="第 '+(i+1)+' 层" class="'+(floorCleared({found:world.targets.filter(a=>a.found).map(a=>a.id)},i)?'found':'')+'"></i>').join(''):world.targets.map(a=>'<i class="'+(a.found?'found':'')+'"></i>').join('');
 $('startBtn').innerHTML=(run.status==='lost'?'重新挑战':run.status==='won'?'再次挑战':run.shots||run.thirdExtra||run.timeLeft<LOADOUTS[level].seconds||n?'继续挑战':'开始挑战')+' <span>↗</span>';
 if(ringStage?.blocked)$('progressDots').insertAdjacentHTML('beforeend','<i class="ring-sealed" title="需要上一关的道具"></i>'.repeat(ringStage.guarded));
 ringPlay?.label(run);
 updateResources();updateFloorUi();updateStyleUi();
}
let editStarting=false;
let carriedInstrument=null,instrumentButton=null,carriedCharges=0,instrumentPending=false,specialPaid=false;
let treeSkills={},treeCastPending=false;
function syncCarried(wallet){
 treeSkills=ringStage||PRACTICE_MODE||customMap||specialJob?{}:wallet.forestSkills??{};
 carriedCharges=instrumentLeft(wallet,wallet.instrument);
 carriedInstrument=carriedCharges?GEAR[wallet.instrument]:null;
 if(run&&wallet.instrumentRuns?.[run.armoryRunId])run.instrumentUses=Math.max(run.instrumentUses??0,wallet.instrumentRuns[run.armoryRunId]);
}
async function enter(){
 if(ringPlay&&!ringPlay.start(run,ringAccount))return;
 if(editStarting)return;
 closeModal();
 if(run.status!=='active'){saves[level]=ringPlay?ringPlay.retry(freshMission(level,[],0,0)):PRACTICE_MODE?freshPractice(run.layoutSeed+1,LARGE_PRACTICE?'large':'small'):freshMission(level,[],newLayoutSeed(run.layoutSeed),level>=6&&!customMap?newSupplySeed(run.supplySeed,level):0);loadLevel(level);persist();}
 if(armory && !customMap && !PRACTICE_MODE && (!missionStarted(level,run) || run.editPending)){
  const started=run;
  try{
   if(run.editPending || armory.wallet().editDrafts?.[level]?.steps.length){
    editStarting=true;
    run.armoryRunId??=crypto.randomUUID();run.editPending=true;persist();
    const plan=await armory.change({type:'takeSupplyEdits',level,runId:run.armoryRunId,style:playStyle},()=>run===started);
    if(run!==started)return;
    if(plan){run.editPlan=plan;run.supplyVersion=SUPPLY_VERSION;run.supplySeed=level<6?0:plan.seed;loadLevel(level);}
    delete run.editPending;persist();
   }
  }catch(error){console.error('无法载入补给方案',error);toast('无法读取编辑方案，请重新进入本关。');return;}
  finally{editStarting=false;}
 }
 if(armory){
  if(!run.armoryRunId){run.armoryRunId=crypto.randomUUID();persist();}
  if(!customMap&&!PRACTICE_MODE){
   const wallet=armory.wallet();
   syncCarried(wallet);
   if(Object.keys(wallet.commissions??{}).length){
    const started=run;editStarting=true;
    try{
     await armory.change({type:'enrollJobs',runId:started.armoryRunId},()=>run===started);
     if(run!==started)return;
    }catch{toast('委托暂时无法登记，请重新进关。');return;}
    finally{editStarting=false;}
   }
  }
  if(!specialJob&&Object.keys(armory.wallet().marketServices??{}).length){
   const started=run;editStarting=true;
   try{
    await armory.change({type:'startMarketServices',runId:started.armoryRunId,official:!customMap&&!PRACTICE_MODE},()=>run===started);
    if(run!==started)return;
   }catch{toast('服务关数暂时无法保存，请再点一次开始。');return;}
   finally{editStarting=false;}
  }
 }
 if(exploring()&&carriedBlade?.kind==='mirror')usingBlade=true;
 materialField?.enter(level,run.floor);
 jiang?.clear();
 mode='play';app.className='mode-play'+(world.floors?' double-layer':'');$('playHud').hidden=false;$('headerState').textContent='观察员 001';updateStyleUi();
 if(!usingForgeWeapon())armory?.activate();
 lastTick=performance.now();updateFloorUi();neutral(false);pointer.x=innerWidth/2;pointer.y=innerHeight/2;aim.set(0,0);
 if(run.floor===0)$('floorButtons').scrollTop=0;
 setReticle(pointer.x,pointer.y);$('reticle').hidden=false;pointerInside=true;updateResources();gameAudio.enabled=sound;gameAudio.prepare();
 toast(ringPlay?ringPlay.task:specialJob?'特殊任务：找到本关 '+world.targets.length+' 位访客，奖励 '+specialInfo(specialJob).reward+' 金币。':customMap?'找到你摆放的 '+world.targets.length+' 位访客即可通关。':PRACTICE_MODE?(LARGE_PRACTICE?'大型技能试验场：':'技能试验场：')+'十种道具各 '+practiceCharges(run)+' 次，T 补满，G 刷新访客。时间和弹药不限，不发通关奖励。':world.config.finale?'十二层终局：30 分钟 · '+baseRounds()+' 发 · '+world.pickups.length+' 箱。前 9 层自由切换，可跨层收集道具。全部清空后解锁最后三层，首次进入时共 '+(35*ammoScale())+' 发、'+(3*ammoScale())+' 发容错、0 提示。':world.config.precision?'零失误挑战：2 分钟 · '+world.targets.length+' 位访客 · '+baseRounds()+' 发 · 0 提示。一枪落空即失败，补给箱点击拾取不耗弹药。':world.floors?'终极挑战：10 分钟 · '+baseRounds()+' 发 · 2 次提示。每次重开随机藏身；右键开镜，最高 10×。': '道具开局为 0。蓝绿 SCAN 箱、金色 HEAT 箱；第 4 关起还有紫色 SWARM 蜂群箱。点击拾取不耗弹药。',5500);
 renderer.domElement.focus({preventScroll:true});if(isWalking())requestWalkControl();
}
function home(){
 comets?.clear();
 if(customMap){returnToEditor();return;}
 leaveMission(false);
}
function returnToMaps(){
 if(customMap){returnToEditor();return;}
 if(!PRACTICE_MODE){home();return;}
 keys.clear();releaseWalkControl();gameAudio.stop();location.assign('./');
}
function abandon(){
 if(customMap){returnToEditor();return;}
 if(mode!=='play')return;
 leaveMission(true);
 toast('已放弃本局，进度已清除。下次进入将从头开始。',4500);
 $('startBtn').focus({preventScroll:true});
}
function leaveMission(discard){
 jiang?.clear();
 materialField?.clear();
 saveWalkView();walkPaused=false;releaseWalkControl();$('walkResume').hidden=true;gameAudio.stop();recoil.reset();setScope(false);
 if(!discard)tickMission();
 keys.clear();touches.clear();drag=null;pinch=null;clearEffects();closeModal();
 mode='home';app.className='mode-home';$('playHud').hidden=true;$('reticle').hidden=true;
 if(discard){
  // Replace this mission before persisting, including every finale floor.
  // The ordinary save path preserves the other maps' latest progress.
  saves[level]=PRACTICE_MODE?freshPractice(run.layoutSeed+1,LARGE_PRACTICE?'large':'small'):freshMission(level,[],newLayoutSeed(run.layoutSeed),level>=6&&!customMap?newSupplySeed(run.supplySeed,level):0);
  loadLevel(level);
 }
 persist();
 $('headerState').textContent='地球观察计划';camera.position.copy(observerPosition(level,run.floor));syncFloorScene();baseFov=viewFov(world.config.finale&&!currentFloor().merged?run.floor:level,innerWidth/innerHeight);neutral(true);updateStyleUi();updateProgress();$('toast').classList.remove('show');
}
function restart(){
 if(customMap){saves[level]=ringPlay?ringPlay.retry(freshMission(level,[],0,0)):freshMission(level,[],0,0);loadLevel(level);enter();return;}
 if(PRACTICE_MODE){resetPracticeVisitors();return;}
 keys.clear();touches.clear();drag=null;pinch=null;closeModal();
 saves[level]=PRACTICE_MODE?freshPractice(run.layoutSeed+1,LARGE_PRACTICE?'large':'small'):freshMission(level,[],newLayoutSeed(run.layoutSeed),level>=6&&!customMap?newSupplySeed(run.supplySeed,level):0);loadLevel(level);persist();enter();toast(world.config.finale?'十二层终局已重开：30 分钟、'+baseRounds()+' 发，整场 '+world.pickups.length+' 个随机补给箱。':world.config.precision?'零失误挑战已重开：'+baseRounds()+' 发、0 提示。本轮随机 '+world.pickups.length+' 箱补给，任何一枪落空即失败。':level>=6?'新布局已生成：10 分钟 · '+baseRounds()+' 发 · 2 次提示。访客与道具箱位置已重新随机，本轮共有 '+world.pickups.length+' 箱道具。':'新一轮挑战：时间、弹药和提示已补满；搜索道具需要在地图中拾取。',4500);
}
function setReticle(x,y){if(scoped||isWalking()){x=innerWidth/2;y=innerHeight/2;}pointer.x=x;pointer.y=y;$('reticle').style.left=x+'px';$('reticle').style.top=y+'px';aim.set(x/innerWidth*2-1,-y/innerHeight*2+1);}
function toast(message,ms=3000){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),ms);}
function updateZoom(){const value=scoped?scopePower:zoom;$('zoomLabel').textContent=scoped?'瞄准镜倍率':'镜头倍率';$('zoomValue').innerHTML=value.toFixed(1)+'<small>×</small>';$('scopeMagnification').hidden=!scoped;$('scopeMagnification').textContent='总放大 '+zoom.toFixed(1)+'×';$('scopeScale').textContent='4–8× · 基于当前视角';$('zoomIn').disabled=value>=(scoped?8:world.config.maxZoom);$('zoomOut').disabled=value<=(scoped?4:1);}
function changeZoom(d){if(mode!=='play'||modal)return;if(scoped){scopePower=T.MathUtils.clamp(scopePower+d,4,8);zoom=unscopedZoom*scopePower;}else zoom=T.MathUtils.clamp(zoom+d,1,world.config.maxZoom);updateZoom();}
function constrain(){if(isWalking()){targetPitch=T.MathUtils.clamp(targetPitch,-1.45,1.45);return;}if(!(world.config.finale&&currentFloor().merged))targetYaw=T.MathUtils.clamp(targetYaw,Math.min(CENTER_YAW-PAN_LIMIT,yaw),Math.max(CENTER_YAW+PAN_LIMIT,yaw));targetPitch=T.MathUtils.clamp(targetPitch,Math.min(-1.15,pitch),Math.max(.12,pitch));}
function shoot(x=pointer.x,y=pointer.y,{rapid=false,skipTick=false,shopRepeat=false,heldMs=0}={}){
 const gun=armory?.active(), equipped=gun && fieldView.rifle!==gun.token ? gun : null;
 if(shopRepeat && equipped?.id!=='machine'){stopMachineFire();return;}
 const interval = usingForgeWeapon()?0:equipped && !run.machineLeft ? WEAPONS[equipped.id].interval : run.machineLeft>0 ? 10 : BASIC_SHOT_INTERVAL;
 if(mode!=='play'||modal||missileSystem.active||(isWalking()&&walkPaused)||(!rapid&&!ringSkillUI?.armed&&performance.now()-lastShot<interval))return;
 const wasControlling=controlledTurret;
 if(!skipTick)tickMission();if(wasControlling&&!run.turrets.includes(wasControlling)){leaveTurret();return;}if(run.status!=='active'||(rapid&&!(run.machineLeft>0)))return;
 if(!rapid&&dragonFX?.mounted()){castWhileRiding();return;}
 if(!rapid&&chicken?.active()){holdAttack=false;chicken.down(0);return;}
 if(!rapid&&usingForgeWeapon()&&carriedBlade.kind==='jiang'){holdAttack=false;jiang.toggle();return;}
 if(!rapid&&usingForgeWeapon()&&carriedBlade.kind==='rain'){strike();return;}
 const machine=run.machineLeft>0;
 setReticle(x,y);raycaster.setFromCamera(aim,camera);
 if(!rapid&&!isWalking()&&!placingTurret&&!controlledTurret&&!placingNuke&&!placingGravity&&!placingDrone&&!placingSwarm&&materialField?.click(pointer.x,pointer.y,run.floor)){holdAttack=false;return;}
 // All rounds processed in this frame share an unchanged view and geometry.
 // Reuse its ray so 100 Hz fire does not trace a large map 100 times/second.
 let hit=rapid&&rapidRayReady?rapidRayHit:raycaster.intersectObject(world.floors?.[run.floor]?.group||world.group,true).find(h=>isVisible(h.object));
 if(rapid){rapidRayHit=hit;rapidRayReady=true;}
 if(placingGravity){deployGravity(hit);return;}
 if(placingNuke){deployNuke(hit);return;}if(placingDrone){deployDrone(hit);return;}if(placingSwarm){deploySwarm(hit);return;}
 if((placingTurret||controlledTurret||run.turrets.length)&&turretInteraction(hit))return;
 if(ringSkillUI?.armed){resolveRingAction(hit?.object.userData.ringAction,true,hit?.point);return;}
 if(ringPlay&&hit?.object.userData.ringBarrier){toast(ringPlay.task);return;}
 if(world.encounters&&hit?.object.userData.ringAction){
  resolveRingAction(hit.object.userData.ringAction);return;
 }
 if(!placingTurret&&!controlledTurret&&gold?.interact(raycaster,hit)){holdAttack=false;return;}
 if(usingForgeWeapon()&&!rapid){
   if(carriedBlade.kind!=='comet'&&hit?.object.userData.pickup){pickup(hit.object.userData.pickup,hit.point);holdAttack=false;return;}
   strike(hit);return;
 }
 const sources=rapid?null:markSources(run.beacons,run.fields);
 if(sources?.length){
  const marks=projectMarks(sources,world.targets,run.floor,camera,innerWidth,innerHeight);
  const a=aimedMark(marks,pointer.x,pointer.y);
  if(a && !machine && WEAPONS[equipped?.id]?.sight){
   hit={point:a.group.localToWorld(a.focus.clone()),object:{userData:{alien:a}}};
  }else if(a && recordSwarmCapture(level,run,a.id)){
   lastShot=performance.now();run.armoryShots=(run.armoryShots||0)+1;
   const jammed=jammerPulse(a);
   found(a,a.group.localToWorld(a.focus.clone()));
   if(jammed)clearEffects(true);
   resolveMission(level,run,world.targets.length);persist();updateResources();
   if(run.status!=='active')settle();
   return;
  }
 }
 if(hit?.object.userData.pickup){pickup(hit.object.userData.pickup,hit.point);rapidRayReady=false;return;}
 if(equipped && !machine){shootArmory(equipped,hit,heldMs);return;}
 const direct=hit?.object.userData.alien;
 const refracted=!machine && !(run.bombLeft>0) && (!direct || direct.found) ? lensTarget(run,world.targets,raycaster.ray) : null;
 const aimedAlien=refracted || direct;
 const impact=refracted ? refracted.group.localToWorld(refracted.focus.clone()) : hit?.point;
 const guideCruisers=!machine && (!gun||gun.id==='lightcruiser'||gun.stack?.lightcruiser) && !aimedAlien && hit && !hit.object.userData.background;
 const shot={machine,rapid,hit,refracted,aimedAlien,impact,guideCruisers};
 if(!machine && (gun?.id==='spool' || gun?.stack?.spool || spoolBackupMode(gun)===true)){
  if(shopShotPending)return;
  const lines=starThreadLines(run,impact??raycaster.ray.at(Math.min(camera.far,300),new T.Vector3()));
  if(lines.length){
   if(gun)fireSpoolVolley(gun,shot,lines);
   else if(remaining(level,run).ammo<2)toast('连线需要 2 发普通弹。按 V 关闭连线，就能用最后 1 发。');
   else finishRifleShot(shot,lines,0,2);
   return;
  }
 }
 if(guideCruisers){
  const ships=directCruisers(run,hit.point);
  if(ships){
   lastShot=performance.now();burst(hit.point,0xb2a0ff,8,.35);persist();
   toast('航点已设定，'+ships+' 艘巡洋舰正在前往。',1800);return;
  }
 }
 finishRifleShot(shot);
}

async function fireSpoolVolley(gun,shot,lines){
 const mission=run,floor=run.floor;
 const valid=()=>mission===run && floor===run.floor && mode==='play' && !modal && !document.hidden &&
  !(isWalking()&&walkPaused) && run.status==='active' && !(run.machineLeft>0) &&
  (run.practice || run.timeLeft>0) && lines.every(line=>run.fields?.includes(line.spool));
 shopShotPending=true;
 try{
  await armory.change({type:'spoolShot',token:gun.token},valid,receipt=>{
   finishRifleShot(shot,lines,receipt.spent,0);
  });
 }catch{toast('线轴弹药未能结算，请再试一次。');}
 finally{shopShotPending=false;}
}

function finishRifleShot({machine,rapid,hit,refracted,aimedAlien,impact,guideCruisers},lines=[],spent=0,ordinaryRounds=1){
 const linked=lines.length>0,weak=third()&&!machine&&!linked;
 if(linked){
  if(!spendThreadShot(level,run,ordinaryRounds))return;
  if(guideCruisers)directCruisers(run,hit.point);
 }
 else if(!(machine?consumeMachineShot(run):spendRifle(level,run,weak))){
   if(!machine&&run.thirdSpent&&!weak)toast('剩余弹药不足一整发，按 C 切第三人称使用余弹。');
   return;
 }
 lastShot=performance.now();const explosive=consumeBombShot(run);
 const directHit=!!aimedAlien&&!aimedAlien.found;
 const linkedCaptures=[];
 if(refracted)bombEffects.trace([hit?.point || camera.position,impact],FIELD_WEAPONS.lens.color);
 const ordinaryMiss=!linked&&!machine&&!explosive&&!directHit;
 if(ordinaryMiss && run.jamLeft<=0){
  if(hasMarketService('missRadar'))radarLeft=Math.max(radarLeft,5);
  if(hasMarketService('missHeat'))giveMarketHeat(3);
 }
 const protectedMiss=ordinaryMiss && refundsMiss(run,hit?.point);
 const insuredMiss=ordinaryMiss&&!protectedMiss&&!run.missCoverUsed&&hasMarketService('missCover');
 const showFx=!machine||performance.now()-lastMachineFx>=45;
 if(showFx){$('shotFlash').classList.remove('flash');void $('shotFlash').offsetWidth;$('shotFlash').classList.add('flash');if(machine){lastMachineFx=performance.now();gameAudio.machine();}else gameAudio.fire();recoil.kick(machine?.12:1);}
 if(explosive){
  if(hit){const victims=bombTargets(world.targets,hit.point,run.floor);if(linked)linkedCaptures.push(...victims);else if(!machine)recordBombCaptures(level,run,victims.map(a=>a.id));if(showFx){bombEffects.explode(hit.point);burst(hit.point,0xffb54a,38,3);}for(const a of victims){const point=a.group.localToWorld(a.focus.clone());if(machine)hitWithMachine(a,point);else found(a,point);}if(!machine)toast('爆炸半径 10 米 · 捕获 '+victims.length+' 位访客 · 每枪额外 −0.5 秒',2500);}
  else if(!machine)toast('炸弹射向空处，未撞到地形；额外扣除 0.5 秒。',2000);
 }else if(aimedAlien&&!aimedAlien.found){
  const a=aimedAlien;
  const before=visitorHealth(run,a.id);
  if(!hasMarketService('phaseLock') && tryPhaseDodge(world,run,a,Math.random,{refundShot:false})){
   if(!machine&&!linked){refundRifle(run,weak);run.phaseDodges=(run.phaseDodges||0)+1;}
   gravityField.forget(a.id);rapidRayReady=false;
   burst(impact,0xbcd9df,18,.65);gameAudio.hit(a.id);hintTarget=null;hintLeft=0;$('hintMarker').hidden=true;a.phaseUntil=clock.elapsedTime+.65;a.group.visible=false;
   toast(machine?'跃迁访客躲开了！免费子弹不耗弹药，继续寻找它的新藏点。':'跃迁访客躲开了，已转移到本层另一处。',5000);
   }else if(!machine&&!linked&&before>rifleDamage(weak)){
   const life=hitVisitor(run,a.id,hitPower(rifleDamage(weak)));
   if(world.config.precision||run.precisionStarted)noteThirdHit(run,a.id);
   burst(impact,0xffc467,6,.4);gameAudio.hit(a.id);showHealth([damageRow(a,before,life)]);
  }else{
   if(linked)linkedCaptures.push(a);
   const jammed=jammerPulse(a);
   if(machine)hitWithMachine(a,impact);
   else{
     if(weak&&run.thirdHits)delete run.thirdHits[a.id];
     if(!linked)showHealth([damageRow(a,before,0)]);
     found(a,impact);
   }
   if(!machine&&!linked)afterMarketCapture(a,impact);
   if(jammed){clearEffects(true);toast('命中干扰访客！提示、热成像和扫描已封锁 '+run.jamLeft+' 秒。仍可射击、移动和拾取。',6500);}
  }
 }else{if(hit&&showFx)burst(hit.point,0xe4d7ae,machine?3:7,.25);if(!machine)toast(PRACTICE_MODE?(hit?'这是普通物件，继续练习。弹药无限。':'没有命中目标，继续练习。弹药无限。'):hit?'这里是普通物件，消耗 1 发弹药。':'没有命中目标，消耗 1 发弹药。',1800);}
 const threadVictims=lines.length?starThreadVictims(lines,world.targets,run.floor,aimedAlien):[];
 if(protectedMiss||insuredMiss){
  if(insuredMiss)run.missCoverUsed=true;
  refundRifle(run,weak);run.armoryShots=(run.armoryShots||0)+1;
  toast((insuredMiss?'本局空枪保险已使用':'气泡接住了空枪')+'，已返还 1 发普通弹。',1600);
 }
 if(linked){
  linkedCaptures.push(...threadVictims);
  for(const a of linkedCaptures.slice(ordinaryRounds))recordMachineCapture(level,run,a.id);
  for(const line of lines)bombEffects.trace([line.start,line.end],line.copy?0xffc760:FIELD_WEAPONS.spool.color);
  if(threadVictims.length){
   for(const a of threadVictims)found(a,a.group.localToWorld(a.focus.clone()),true);
   gameAudio.hit(threadVictims[0].id);updateProgress();
  }
  const copy=lines.some(line=>line.copy)?'（含随机复制线）':'';
  const cost=ordinaryRounds===2?'用掉 2 发普通弹':'用掉 '+spent+' 发线轴弹';
  toast('拉出 '+lines.length+' 条星线'+copy+' · '+cost+' · 抓住 '+threadVictims.length+' 位',1800);
 }
 if(!machine && fireMirrors(run,world.targets,captureWithField))updateProgress();
 run.found=world.targets.filter(a=>a.found).map(a=>a.id);
 resolveMission(level,run,world.targets.length);if(!rapid||run.status!=='active'){persist();updateResources();}
 if(run.status!=='active')settle();else if(world.config.finale&&floorCleared(run,run.floor)){toast(unlockedFloor(run)===11&&!run.precisionStarted?'前 9 层全部清空！最后三层已一起解锁，首次进入时共 '+(35*ammoScale())+' 发、'+(3*ammoScale())+' 发容错、0 提示。':'第 '+(run.floor+1)+' 层已清空，可以自由选择其他已解锁楼层。',5500);updateFloorUi();}
}
function cancelGravity(){
 placingGravity=false;$('gravityBtn').setAttribute('aria-pressed','false');$('gravityStatus').hidden=true;
}
function toggleGravity(){
 if(ringStage)return;

 if(mode!=='play'||modal||missileSystem.active||(isWalking()&&walkPaused))return;
 if(placingGravity){cancelGravity();return;}
 tickMission();if(run.status!=='active'||(!PRACTICE_MODE&&level<5))return;
 if(!gravityRemaining(level,run)){toast('拾取带双环的靛蓝色 GRAV 箱，可获得引力。');return;}
 stopMachineFire();leaveTurret();cancelSwarm();cancelDrone();cancelNuke();setScope(false);
 placingGravity=true;updateResources();
}
function deployGravity(hit){
 if(!hit||hit.object.userData.background){toast('请选择地图上的落点。');return;}
 if(!activeTargets().some(a=>!a.found)){toast('本层的访客已经全部找到，可以取消选点。');return;}
 if(!spendResource(level,run,'gravity')){cancelGravity();updateResources();return;}
 const point=hit.point.clone();
 if(hit.face)point.addScaledVector(hit.face.normal.clone().transformDirection(hit.object.matrixWorld),.18);
 const count=gravityField.cast(point,camera.position,run.floor);
 burst(point,0x91dfff,24,1.5);cancelGravity();persist();updateResources();
 toast('引力已释放 · 本层 '+count+' 位访客开始向落点靠近。',3500);
}
function leaveTurret(){
 placingTurret=false;controlledTurret=null;app.classList.remove('turret-aim');
}
function toggleTurret(){
 if(ringStage)return;

 if(mode!=='play'||modal||missileSystem.active||(isWalking()&&walkPaused))return;
 if(placingTurret||controlledTurret){leaveTurret();updateResources();return;}
 tickMission();if(run.status!=='active')return;
 if(scoped){toast('请先退出狙击镜，再架设或操控炮台。');return;}
 if(!PRACTICE_MODE&&level<6){toast('固定炮台从第 7 关开始出现。');return;}
 if(run.turrets.length>=TURRET_LIMIT){toast('场上已有两座炮台，点击其中一座即可操控。');return;}
 if(!turretRemaining(level,run)){toast('拾取绿金色 TURRET 箱可获得两次架设。');return;}
 stopMachineFire();cancelGravity();cancelNuke();cancelDrone();cancelSwarm();placingTurret=true;
 updateResources();canvas.focus({preventScroll:true});
}
function turretInteraction(hit){
 const selected=turretModels.pick(raycaster,run.floor,hit);
 if(placingTurret){
  const normal=hit?.face?.normal;
  const top=normal&&normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld)).y;
  if(!normal||top<.7||Math.abs(hit.point.y-(currentFloor()?.baseY||0))>.65||
     hit.object.userData.background||hit.object.userData.alien||hit.object.userData.pickup||
     selected||run.turrets.some(t=>t.floor===run.floor&&Math.hypot(t.point[0]-hit.point.x,t.point[2]-hit.point.z)<3.5)){
   toast('请选择一块空地架设，两座炮台之间留一点距离。');return true;
  }
  if(spendResource(level,run,'turret')){
   addTurret(run,hit.point.toArray());turretModels.sync(run.turrets,run.floor);
   toast('炮台已架好。点击炮台接管，'+TURRET_RELOAD+' 秒后装好第一发。');
  }
  leaveTurret();persist();updateResources();return true;
 }
 if(selected&&selected!==controlledTurret){
  if(scoped){toast('请先退出狙击镜，再点击炮台。');return true;}
  stopMachineFire();controlledTurret=selected;app.classList.add('turret-aim');
  updateResources();return true;
 }
 if(selected===controlledTurret&&selected)return true;
 if(!controlledTurret)return false;
 if(!hit||hit.object.userData.background){toast('请将十字准星对准本层的地形或目标。');return true;}
 const muzzle=turretModels.muzzlePosition(controlledTurret,hit.point);
 if(!muzzle||!launchTurretRound(run,controlledTurret,muzzle.toArray(),hit.point.toArray())){toast('炮弹还在装填。');return true;}
 gameAudio.fire();persist();updateResources();
 return true;
}
function turretImpact(round){
 const point=new T.Vector3().fromArray(round.end),visible=round.floor===run.floor;
 if(visible)bombEffects.explode(point,TURRET_RADIUS);
 const victims=bombTargets(world.targets,point,round.floor,TURRET_RADIUS);
 for(const a of victims){
  if(!recordSwarmCapture(level,run,a.id))continue;
  if(visible)found(a,a.group.localToWorld(a.focus.clone()));
  else{delete run.machineHits?.[a.id];markCaptured(a);a.group.visible=false;}
 }
 updateProgress();updateFloorUi();persist();
 toast((visible?'炮弹落地':'第 '+(round.floor+1)+' 层炮弹落地')+' · 半径 30 米内捕获 '+victims.length+' 位访客。',2300);
}
function captureWithField(a,f,origin){
 if(!recordSwarmCapture(level,run,a.id))return;
 if(a.floor===run.floor){
  const point=a.group.localToWorld(a.focus.clone());
  found(a,point,true);bombEffects.trace([origin??new T.Vector3().fromArray(f.point),point],FIELD_WEAPONS[f.id].color);
 }else{gravityField?.forget(a.id);delete run.machineHits?.[a.id];markCaptured(a);a.group.visible=false;}
}
function collectWithField(p,f){
 if(!collectSupply(level,run,p.id,f.floor))return false;
 p.picked=true;p.group.visible=false;
 if(f.floor===run.floor)bombEffects.trace([p.group.getWorldPosition(new T.Vector3()),new T.Vector3().fromArray(f.point)],0x73e3d3);
 toast(FIELD_WEAPONS[f.id].name+'已从第 '+(f.floor+1)+' 层收取一个补给箱。',2000);
 return true;
}
function updateTurretStatus(){
 const status=$('turretStatus'),button=$('turretBtn');
 const text=mode!=='play'||modal||run?.status!=='active'?'':placingTurret?'架设炮台 · 点击空地放置 · 右键取消':
  controlledTurret?'炮台余时 '+Math.ceil(TURRET_LIFETIME-controlledTurret.age)+' 秒 · 炮弹 '+turretShells(controlledTurret)+' 发 · 装填剩余 '+Math.ceil(TURRET_RELOAD-controlledTurret.age%TURRET_RELOAD)+' 秒 · 右键退出':'';
 if(status.textContent!==text)status.textContent=text;
 status.hidden=!text;button.setAttribute('aria-pressed',String(!!(placingTurret||controlledTurret)));
}
function stepTurrets(){
 turretModels.sync(run.turrets,run.floor);turretModels.drawRounds(run.turretRounds,run.floor,camera);
 if(controlledTurret&&!run.turrets.includes(controlledTurret)){leaveTurret();toast('这座炮台已到 200 秒，已收起。');}
 updateTurretStatus();
}

function hitWithMachine(a,point){
 if(ordinary){
   const before=visitorHealth(run,a.id),life=hitVisitor(run,a.id,hitPower(50));
   showHealth([damageRow(a,before,life)]);
   if(!life){recordMachineCapture(level,run,a.id);found(a,point);}
   else{machineMarker={point:point.clone(),until:performance.now()+800};burst(point,0xffdf92,6,.4);}
   return;
 }
 const hits=machineHit(run,a.id);
 if(hits===2){recordMachineCapture(level,run,a.id);found(a,point);}
 else if(hits===1){machineMarker={point:point.clone(),until:performance.now()+800};burst(point,0xffdf92,6,.4);toast('机关枪命中 1/2 · 再命中一次捕获',1200);}
}
async function shootArmory(equipped,hit,heldMs){
 if(shopShotPending)return;
 const mission=run, floor=run.floor;
 const elite=Object.hasOwn(ELITE_WEAPONS,equipped.id);
 const superWeapon=Object.hasOwn(SUPER_WEAPONS,equipped.id);
 const w=WEAPONS[equipped.id];
 if(w.sight && (!hit?.object.userData.alien || hit.object.userData.alien.found)){
  const guided=visitorOnRay(world.targets,floor,raycaster.ray,w.sight);
  if(guided)hit={point:guided.group.localToWorld(guided.focus.clone()),object:{userData:{alien:guided}}};
 }
 const view=elite?{origin:camera.position.clone(),heading:yaw,
  floorOpen:i=>!world.config.finale || i<9 || run.precisionStarted,
  trace:points=>bombEffects.trace(points,WEAPONS[equipped.id].color)}:undefined;
 const gate=equipped.id==='stargate', anchor=gate?gateAnchor:null;
 const beacon=equipped.id==='beacon';
 const field=Object.hasOwn(FIELD_WEAPONS,equipped.id);
 const valid=()=>run===mission && run.floor===floor && mode==='play' && !modal && !document.hidden && !(isWalking()&&walkPaused) && run.status==='active' && (!anchor || gateAnchor===anchor);
 if(gate){
  if(!hit || hit.object.userData.background){toast('请选择本层的地面、墙面或访客。');return;}
  if(!anchor && (!hit.object.userData.alien || hit.object.userData.alien.found)){placeGate(hit,equipped.token);return;}
 }
 if((beacon || field) && (!hit || hit.object.userData.background)){toast('请瞄准本层墙面、地形或访客放置装置。');return;}
 if(equipped.id==='sundial' && !world.targets.some(a=>a.floor===floor && !a.found)){toast('本层已经清空，请到还有访客的楼层放转盘。');return;}
 if(['scoutwing','towshuttle','clockskiff','splithopper'].includes(equipped.id)&&!world.targets.some(a=>a.floor===floor&&!a.found)){toast('本层访客已清空，请换一层再部署。弹药已保留。');return;}
 shopShotPending=true;
 try{
  if(!await armory.fire(equipped.token,valid) || !valid())return;
  const direct=hit?.object.userData.alien;
  const directTarget=direct && !direct.found ? direct : null;
  const boosted=!w.sight && !gate && !beacon && !field && consumeBombShot(run);
  lastShot=performance.now();
  const victims=armoryTargets(equipped.id,hit,world.targets,floor,boosted,heldMs,anchor?.point,view);
  let lessonResult;
  const targetPoint=directTarget?.group.localToWorld(directTarget.focus.clone());
  if(w.sight && targetPoint)view.trace([view.origin,targetPoint]);
  if(equipped.id==='academy' && targetPoint){
   lessonResult=advanceLesson(run,equipped,directTarget,targetPoint,world.targets,world.pickups,{
    floorOpen:view.floorOpen,trace:view.trace,collect:p=>{
     if(!collectSupply(level,run,p.id))return false;
     p.picked=true;p.group.visible=false;return true;
    }});
   victims.push(...lessonResult.extra);
  }
  if(anchor){
   clearGate();
   bombEffects.trace([anchor.point,hit.point],0xcac0ff);
   burst(anchor.point,0xbdb2ff,14,1.2);
   for(const a of victims)bombEffects.trace([a.group.localToWorld(a.focus.clone()),hit.point],0x8ee9ef);
  }
  if(equipped.id==='machine')gameAudio.machine();else gameAudio.fire();
  if(equipped.id!=='sniper')recoil.kick(equipped.id==='machine'?.15:.55);
  if(hit){
   if(equipped.id==='charge')bombEffects.explode(hit.point,chargeRadius(heldMs));
   else if(equipped.id==='rocket')bombEffects.explode(hit.point,w.radius);
   else if(boosted)bombEffects.explode(hit.point);
   if(equipped.id==='vine'){
    const stem=[hit.point];
    for(let i=1;i<=32;i++){
     const twist=i*Math.PI/6;
     stem.push(new T.Vector3(hit.point.x+.6*Math.sin(twist),hit.point.y+w.height*i/32,hit.point.z+.6*(Math.cos(twist)-1)));
    }
    bombEffects.trace(stem,0x88f991);
   }
   if(equipped.id==='skipstar'){
    const jumps=boosted?armoryTargets('skipstar',hit,world.targets,floor):victims;
    const chain=jumps.map(a=>a.group.localToWorld(a.focus.clone()));
    bombEffects.trace([hit.point,...chain],0xffb8fa);
   }
   burst(hit.point,Number.parseInt(w.color.slice(1),16),equipped.id==='rocket'?34:8,1);
  }
  for(const a of victims){
   if(a===directTarget && !boosted && (equipped.id==='machine'||equipped.id==='arc') && !hasMarketService('phaseLock') && tryPhaseDodge(world,run,a,Math.random,{refundShot:false})){
    gravityField.forget(a.id);toast('跃迁访客换了藏点。');continue;
   }
   if((equipped.id==='spool'?recordMachineCapture:recordSwarmCapture)(level,run,a.id)){
    const jammed=equipped.id!=='academy' && jammerPulse(a);
    if(a.floor===floor)found(a,a.group.localToWorld(a.focus.clone()),elite);
    else{delete run.machineHits?.[a.id];markCaptured(a);a.group.visible=false;}
    if(jammed)clearEffects(true);
   }
  }
  if(beacon){
   placeBeacon(run,hit.point,world.targets);
   if(equipped.stack)fieldView.setRifle(equipped.token);
  }
  if(field){
   const heading=equipped.id==='aurora' ? Math.atan2(hit.point.x-view.origin.x,view.origin.z-hit.point.z) : yaw;
   deployField(run,equipped.id,hit.point,heading,world.targets);fieldView.setRifle(equipped.token);
   if(equipped.id==='spool')run.spoolUseRifleAmmo=false;
  }
  const countedMiss=!w.guard && !beacon && !field && !victims.length && (world.config.precision || run.precisionStarted) && spendResource(level,run,'shot');
  if(!countedMiss)run.armoryShots=(run.armoryShots||0)+1;
  const marked=equipped.id==='firefly' && hit && !(run.jamLeft>0) && nearestVisitor(world.targets,hit.point,floor,w.radius);
  if(marked){
   hintTarget=marked;hintLeft=w.markSeconds;
   $('hintMarker').querySelector('small').textContent='萤火标记';
   toast('萤火标出了附近的一位访客，标记持续 '+w.markSeconds+' 秒。',2000);
  }else if(!victims.length && equipped.id!=='machine')toast(w.name+'未发现访客。',1300);
  if(anchor && victims.length)toast('双星门已连接，捕获 '+victims.length+' 位访客。',2300);
  if(elite){
   let message=w.name+' · 捕获 '+victims.length+' 位';
   if(beacon)message='显影信标已固定，瞄准青色光印射击可免费捕获。';
   if(field)message=w.name+'已部署 · 持续 '+w.duration+' 秒。现在可用普通枪，按 V 再次部署。';
   if(equipped.id==='scoutwing')message='探照翼已起飞，每 5 秒换个方向。瞄准青色光圈开枪，按 V 可再放一架。';
   if(equipped.id==='towshuttle')message='牵引梭已出发！它会挂住最多两位访客，飞回来时收网。按 V 可再放一架。';
   if(equipped.id==='lightcruiser')message='巡洋舰已放飞！用普通枪点地面或墙面指路，按 V 可再放一艘。';
   if(equipped.id==='spool' && !armory.active())message='最后一个线轴已放好。按 V 开启连线，每枪用 2 发普通弹。';
   if(equipped.id==='hourglass'||equipped.id==='rewind'||lessonResult?.seconds){
    const seconds=recoveredTime(victims.length,run.timeLeft,LOADOUTS[level].seconds);
    run.timeLeft+=seconds;
    if(seconds>=.1)message+=' · 返还 '+Number(seconds.toFixed(1))+' 秒';
   }
   if((equipped.id==='salvage' && hit)||(equipped.id==='retriever' && targetPoint)){
    let count=0;
    const crates=equipped.id==='retriever'?salvageCrates(world.pickups,targetPoint,floor,120,2):salvageCrates(world.pickups,hit.point,floor);
    for(const crate of crates){
     const pos=crate.group.getWorldPosition(new T.Vector3());
     pickup(crate,pos);
     if(crate.picked){count++;bombEffects.trace([hit.point,pos],0xe5c47e);}
    }
    message+=' · 收取 '+count+' 箱';
   }
   if((superWeapon || Object.hasOwn(FUSION_WEAPONS,equipped.id) || equipped.id==='atlas') && victims.length)message+=' · 共 '+new Set(victims.map(a=>a.floor)).size+' 层';
   if(lessonResult)message+=' · '+lessonResult.message;
   if(w.guard&&!victims.length)message='空枪保护 · 专属弹药 −1，关卡容错保留';
   if(victims.length){gameAudio.hit(victims[0].id);updateProgress();}
   toast(message,2400);
  }
  resolveMission(level,run,world.targets.length);persist();updateResources();
  if(run.status!=='active')settle();
 }catch{toast('武器状态暂时无法更新。');}
 finally{shopShotPending=false;}
}
function stopMachineFire(){holdAttack=false;cancelCharge?.();clearInterval(shopBurstTimer);shopBurstTimer=null;machineTrigger.release();machinePointer=null;machineAim=null;}
function startMachineFire(x,y){
 if(usingForgeWeapon())return false;
 if(mode!=='play'||modal||run.status!=='active'||missileSystem.active||placingGravity||placingTurret||controlledTurret||placingNuke||placingDrone||placingSwarm||(isWalking()&&walkPaused))return false;
 tickMission();rapidRayReady=false;if(run.status!=='active')return false;
 if(!(run.machineLeft>0) && armory?.active()?.id==='machine'){
  clearInterval(shopBurstTimer);shoot(x,y,{shopRepeat:true});
  shopBurstTimer=setInterval(()=>{const pos=machineAim||pointer;shoot(pos.x,pos.y,{shopRepeat:true});},40);
  return true;
 }
 if(!(run.machineLeft>0))return false;
 setReticle(x,y);return machineTrigger.press(run,()=>shoot(pointer.x,pointer.y,{rapid:true,skipTick:true}));
}
function useMachine(){
 if(ringStage)return;

 if(mode!=='play'||modal||missileSystem.active||(isWalking()&&walkPaused))return;tickMission();if(run.status!=='active')return;
 if(level<4&&!PRACTICE_MODE){toast('机关枪从第 5 关开始出现。');return;}
 if(!spendResource(level,run,'machine')){toast('先拾取钢蓝色 MG 机关枪箱。');return;}
 leaveTurret();cancelGravity();cancelNuke();cancelSwarm();cancelDrone();addMachineTime(run);persist();updateResources();
 toast('机关枪 ＋5 秒 · 长按左键扫射 · 100 发/秒 · 不耗弹药 · 右键拖动转镜头',3500);canvas.focus({preventScroll:true});
}
function updateMachineStatus(){
 const active=!!run&&run.machineLeft>0&&run.status==='active';
 $('machineStatus').hidden=!active||mode!=='play'||modal;
 $('machineStatus').textContent=active?'机关枪 '+run.machineLeft.toFixed(2)+' 秒 · 100 发/秒 · 免费弹药 · 每发 −0.01 秒 · 已射 '+run.machineShots+' 发':'';
 $('machineBtn').setAttribute('aria-pressed',String(active));app.classList.toggle('machine-active',active);
 const marker=$('machineHitMarker');marker.hidden=!machineMarker||performance.now()>machineMarker.until||mode!=='play'||modal;
 if(!marker.hidden){const p=machineMarker.point.clone().project(camera);marker.hidden=p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;marker.style.left=(p.x+1)/2*innerWidth+'px';marker.style.top=(1-p.y)/2*innerHeight+'px';}
}

function isVisible(o){for(let q=o;q;q=q.parent)if(!q.visible||q.userData.swarm||q.userData.drone)return false;return true;}
function markCaptured(a){
 if(a.found)return;
 if(exploring())activePlant()?.reward(run,carriedBlade,a);
 a.found=true;
 if(run.thirdHits?.[a.id])finishPrecisionHit(run,a.id);
 if(run.meleeDamage)delete run.meleeDamage[a.id];
 if(hasMarketService('field_watch')&&!world.targets.some(other=>other.floor===a.floor&&!other.found))restoreServiceTime(15);
 if(!armory || !run.armoryRunId||specialJob)return;
 (run.rewardCaptures??=[]).push(a.id);
 armory.creditCaptures(run);
}
function restoreServiceTime(seconds){
 const gain=Math.max(0,Math.min(seconds,LOADOUTS[level].seconds-run.timeLeft));
 run.timeLeft+=gain;return gain;
}
function hasMarketService(id){return armory?.hasService(run.armoryRunId,id);}
function giveMarketHeat(seconds){thermalLeft=Math.max(thermalLeft,seconds);setThermal(true);}
function pullMarketCrate(point,radius){
 const [box]=salvageCrates(world.pickups,point,run.floor,radius,1);
 if(box)pickup(box,box.group.getWorldPosition(new T.Vector3()));
}
function markMarketVisitor(point,seconds,label,radius=Infinity){
 if(hintTarget&&!hintTarget.found&&hintLeft>0)return;
 const next=nearestVisitor(world.targets,point,run.floor,radius);
 if(next){hintTarget=next;hintLeft=seconds;$('hintMarker').querySelector('small').textContent=label+' · '+next.speciesName;}
}
function jammerPulse(a){
 if(!tryJammerPulse(run,a))return false;
 if(hasMarketService('shortJam'))run.jamLeft=15;
 if(hasMarketService('field_music'))run.jamLeft/=2;
 return true;
}
function afterMarketCapture(a,point){
 if(run.jamLeft<=0){
  if(hasMarketService('field_beat'))radarLeft=Math.max(radarLeft,3);
  if(hasMarketService('field_garden'))markMarketVisitor(point,3,'寻邻孢子',20);
 }
 if(hasMarketService('catchTea'))restoreServiceTime(2);
 if(hasMarketService('hitRepair'))run.jamLeft=Math.max(0,run.jamLeft-8);
 if(a.phase && hasMarketService('phaseTime'))restoreServiceTime(12);
 if(hasMarketService('pullCrate'))pullMarketCrate(point,25);
 if(hasMarketService('mimicLead') && run.jamLeft<=0){
  const peers=world.targets.filter(other=>other!==a && other.type===a.type);
  const next=nearestVisitor(peers,point,run.floor,Infinity);
  if(next){
   hintTarget=next;hintLeft=6;
   $('hintMarker').querySelector('small').textContent='同类线索 · '+next.speciesName;
   toast('档案馆找到同类：'+next.hint,4000);
  }
 }
}
function collectSupply(index,mission,id,floor=mission.floor){
 if(!collectMissionSupply(index,mission,id,floor))return false;
 if(mission.timeLeft<=60&&hasMarketService('field_dice'))restoreServiceTime(8);
 if(hasMarketService('supplyTime'))restoreServiceTime(6);
 if(hasMarketService('crateRepair'))mission.jamLeft=0;
 if(floor===mission.floor && mission.jamLeft<=0){
  if(hasMarketService('crateRadar'))radarLeft=Math.max(radarLeft,6);
  if(hasMarketService('crateHeat'))giveMarketHeat(3);
  if(hasMarketService('crateLead')){
   const box=world.pickups.find(p=>p.id===id);
   if(box)markMarketVisitor(box.group.getWorldPosition(new T.Vector3()),5,'开箱线索');
  }
 }
 return true;
}
function found(a,point,batch=false){
 gravityField?.forget(a.id);delete run.machineHits?.[a.id];machineMarker=null;
 markCaptured(a);a.skin.emissive.set(0);a.skin.color.set(0xc9fa67);a.foundAt=clock.elapsedTime;
 hintTarget=null;$('hintMarker').hidden=true;
 if(batch)return;
 burst(point,0xd8fa83,21,1.2);
 gameAudio.hit(a.id);$('reticle').classList.add('hit');
 setTimeout(()=>$('reticle').classList.remove('hit'),250);updateProgress();
 const left=world.targets.filter(a=>!a.found).length;
 if(ringStage?.blocked&&!left){toast('普通访客已找齐，进度已保留。');return;}
 toast('发现「'+a.speciesName+'」！'+(left?' 还剩 '+(left+(ringStage?.blocked?ringStage.guarded:0))+' 位。':' 所有访客都现身了！'),3000);
}
function burst(point,color,n=12,size=1){
 for(let i=0;i<n;i++){
  const velocity=new T.Vector3((Math.random()-.5)*size*3,(Math.random()+.3)*size*3,(Math.random()-.5)*size*3);
  const mesh=new T.Mesh(new T.IcosahedronGeometry(.04+Math.random()*.09,0),new T.MeshBasicMaterial({color,transparent:true}));
  mesh.position.copy(point);scene.add(mesh);particles.push({mesh,velocity,age:0,life:.7+Math.random()*.5});
 }
}
function resolveRingAction(action,cast=false,point=null){
 const result=world.encounters.interact(action,run,cast?ringStage.need.id:null);
 if(result.spent){
  ringSkillUI.select(false);
  if(!result.revealed)burst(point??raycaster.ray.at(10,new T.Vector3()),ringStage.need.color,8,.55);
  if(run.status==='lost'){settle();return;}
 }
 if(result.spent||result.revealed||result.done||result.room!=null){
  ringSkillUI?.select(false);
  hintTarget=null;hintLeft=0;$('hintMarker').hidden=true;$('pickupPrompt').hidden=true;
  if(result.revealed&&cast){
   const point=action.group.localToWorld(action.focus.clone());
   burst(point,ringStage.need.color,20,1.45);
  }
  persist();updateFloorUi();ringSkillUI?.update(run);
 }
 if(result.room!=null)switchFloor(result.room,true);
 else toast(result.text,3600);
}
function activateRingSkill(quick){
 if(!ringSkillUI||mode!=='play'||modal||document.hidden||scopeTransition||(isWalking()&&walkPaused)||run.status!=='active')return;
 tickMission();if(run.status!=='active')return;
 const {need,blocked}=ringStage;
 if(blocked){toast('先通关第 '+(ringStage.stage-1)+' 关获得'+need.name+'。');return;}
 if(castsComplete(ringStage,run.ringCasts)){toast('全部特殊访客已经现身，找到它们即可。');return;}
 if(quick){
  raycaster.setFromCamera(aim,camera);
  const hit=raycaster.intersectObject(currentFloor()?.group||world.group,true).find(h=>isVisible(h.object));
  resolveRingAction(hit?.object.userData.ringAction,true,hit?.point);return;
 }
 ringSkillUI.select(!ringSkillUI.armed);
 toast(ringSkillUI.armed?'点场景释放'+need.name+'，点空也扣 1 次。按 Esc 取消选点。':'已取消使用'+need.name+'。',3600);
}
function hint(){
 if(mode!=='play'||modal||(isWalking()&&walkPaused)||PRACTICE_MODE)return;tickMission();if(run.status!=='active')return;
 if(run.jamLeft>0){toast('信号封锁中，'+Math.ceil(run.jamLeft)+' 秒后恢复提示、热成像和扫描。');return;}
 if(hintTarget&&!hintTarget.found&&hintLeft>0){toast('当前提示仍在生效，不会重复扣次数。');return;}
 if(world.config.finale&&!activeTargets().some(a=>!a.found)){toast('本层已清空，请切换到其他还有访客的楼层。');return;}
 if(world.ringRoom?.index===run.floor&&!activeTargets().some(a=>!a.found)){toast('房间里的访客已经找齐，按 B 返回原地图。');return;}
 if(!spendResource(level,run,'hint')){toast(run.precisionStarted?'最后三层不提供提示。请寻找并拾取搜索道具。':world.config.precision?'零失误挑战不提供提示。请寻找并拾取搜索道具。':'本轮提示次数已用完。');return;}
 const local=activeTargets(),priority=hasMarketService('phaseHint')&&local.find(a=>a.phase&&!a.found);
 const candidate=priority||local.find(a=>!a.found)||world.targets.find(a=>!a.found);
 const a=world.encounters?.hint(candidate,run)??candidate;if(a.floor!==run.floor)switchFloor(a.floor);hintTarget=a;hintLeft=hasMarketService('clue')?18:9;
 if(hasMarketService('hintRadar'))radarLeft=Math.max(radarLeft,5);
 if(hasMarketService('hintHeat'))giveMarketHeat(4);
 if(hasMarketService('clueCrate'))pullMarketCrate(a.group.localToWorld(a.focus.clone()),40);
 if(hasMarketService('clueTime'))restoreServiceTime(10);
 $('hintMarker').querySelector('small').textContent=a.target&&ringStage?.need?.skill?'在这里按 F 使用'+ringStage.need.name:'这附近有点不对劲';
 const dir=a.group.localToWorld(a.focus.clone()).sub(camera.position).normalize();
 targetYaw=Math.atan2(dir.x,-dir.z);if(isWalking()||(world.config.finale&&currentFloor().merged))targetYaw=yaw+Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw));targetPitch=Math.asin(dir.y);constrain();zoom=Math.max(zoom,world.config.wide?3:2.5);updateZoom();
 toast((run.gravityMoves[a.id]?'这位访客受过引力牵引，标记指向它现在的位置。':a.hint)+' '+a.clue,8500);persist();updateResources();return true;
}
function showModal(name){
 if(factoryUI)factoryUI.el.hidden=name!=='factory';
 if(toyUI)toyUI.el.hidden=name!=='capsule';
 clearGate();
 if(['help','difficulty','ability','chart','armory','gold'].includes(name)){tickMission();if(mode==='play'&&run.status!=='active')return;persist();}
 leaveTurret();cancelGravity();rightDrag=null;stopMachineFire();recoil.reset();setScope(false);keys.clear();touches.clear();drag=null;pinch=null;modal=true;if(isWalking()){walkPaused=true;releaseWalkControl();$('walkResume').hidden=true;}
 $('modalBackdrop').hidden=false;$('helpModal').hidden=name!=='help';$('winModal').hidden=name!=='win';$('difficultyModal').hidden=name!=='difficulty';$('abilityModal').hidden=name!=='ability';if(name==='ability')renderAbilityPanel();$('reticle').hidden=true;
 if(floorChart) floorChart.panel.hidden = name !== 'chart';
 if(armory){armory.panel.hidden=name!=='armory';if(name==='armory')armory.open();}
 if(gold)gold.panel.hidden=name!=='gold';
 if(name === 'chart') floorChart.open(run.floor);
 $(name+'Modal').querySelector('button')?.focus();
}
function closeModal(){
 if(factoryUI)factoryUI.el.hidden=true;
 if(toyUI)toyUI.el.hidden=true;
 if(gold&&!gold.panel.hidden)gold.hide();
 const wasChart = floorChart && !floorChart.panel.hidden;
 const wasArmory=armory && !armory.panel.hidden;
 if(armory)armory.panel.hidden=true;
 if(floorChart) floorChart.panel.hidden = true;
 modal=false;if(isWalking()&&mode==='play'&&walkPaused&&run.status==='active')$('walkResume').hidden=false;lastTick=performance.now();$('modalBackdrop').hidden=true;$('helpModal').hidden=true;$('winModal').hidden=true;$('difficultyModal').hidden=true;$('abilityModal').hidden=true;$('reticle').hidden=mode!=='play'||run?.status!=='active';
 if(wasChart) ($('walkResume').hidden ? floorChart.trigger : $('walkResumeBtn')).focus();
 if(wasArmory){
  if(mode==='play' && $('walkResume').hidden&&!usingForgeWeapon())armory.activate();
  ($('walkResume').hidden ? armory.trigger : $('walkResumeBtn')).focus();
 }
}
function settle(){
 if(mode!=='play'||run.status==='active')return;
 const finaleFX=nukeSystem.effects.filter(e=>e.frame&&e.age<2);
 nukeSystem.effects=nukeSystem.effects.filter(e=>!finaleFX.includes(e));
 clearEffects();nukeSystem.effects.push(...finaleFX);run.bombLeft=0;run.machineLeft=0;persist();updateResources();
 const r=missionResult(level,run,ringStage?.count??world.targets.length),won=r.status==='won';
 r.ammoLeft=rifleAmmo(level,run,third());
 if(armory){
  armory.result.hidden=true;
  if(won&&specialJob){
   armory.result.hidden=false;armory.result.textContent='正在结算特殊任务……';
   armory.change({type:'winSpecial',id:specialJob.id,found:[...run.found]}).then(receipt=>{
    specialPaid=true;localStorage.removeItem(specialSaveKey(specialJob.id));
    armory.result.textContent=receipt?'特殊任务完成　+'+receipt.coins+' 金币。新任务「'+receipt.next+'」已刷新。':'本单奖金已结算。';
   }).catch(()=>{armory.result.textContent='通关已保存，返回特殊关卡可补领奖金。';});
  }
  if(won && !customMap){
   const finished=run;
   armory.reward(level,run.armoryRunId,run).then(receipt=>{
    if(!receipt || run!==finished)return;
    armory.result.textContent=receipt.coins ? '通关奖励　+'+receipt.coins+' 金币' : '已记下这次通关，再通关 '+receipt.remaining+' 次可得 1 金币。';
    if(receipt.ready?.length)armory.result.textContent+=' 委托完成：'+receipt.ready.join('、')+'。回星际委托大厅领取奖金。';
    armory.result.hidden=false;
   }).catch(()=>{if(run===finished){armory.result.textContent='奖励待领取，下次打开商店时补发。';armory.result.hidden=false;}});
  }
 }
 $('winFound').textContent=r.found+' / '+r.total;$('winShots').textContent=r.shots;$('winHints').textContent=r.hints;
 $('winTime').textContent=formatTime(r.secondsUsed);$('winAmmo').textContent=PRACTICE_MODE?'∞':r.ammoLeft;$('winTools').textContent=r.toolsUsed;
 $('toolBreakdown').textContent='区域扫描 '+r.radarUsed+' 次 · 热成像 '+r.thermalUsed+' 次 · 巡光蜂群 '+r.swarmUsed+' 次 · 框选导弹 '+r.missileUsed+' 次 · 辉光无人机 '+r.droneUsed+' 次 · 子弹变炸弹 '+r.bombUsed+' 次 · 原子弹 '+r.nukeUsed+' 次 · 机关枪 '+r.machineUsed+' 次 · 炮台架设 '+r.turretUsed+' 次 · 引力 '+r.gravityUsed+' 次（均不计入提示）';
 $('resultEyebrow').textContent=won?'SECTOR CLEAR':'TRY AGAIN';$('resultIcon').textContent=won?'✦':'⌛';
 $('winModal').classList.toggle('failed',!won);
 $('winTitle').textContent=won?'一个也没藏住。':r.reason==='time'?'时间到了。':run.precisionStarted?'容错已用尽，挑战结束。':world.config.precision?'一次失误，挑战结束。':'弹药不足，挑战失败。';
 $('winText').textContent=won?world.config.name+'里的 '+r.total+' 位访客，已经全部现身。':(r.reason==='ammo'&&(world.config.precision||run.precisionStarted)?'本轮普通射击已经超过允许的失误次数。':r.reason==='ammo'?'剩余 '+r.ammoLeft+' 发弹药，但还有 '+(r.total-r.found)+' 位访客未发现，已无法完成任务。':'还剩 '+(r.total-r.found)+' 位访客。')+(world.config.precision?'重新挑战从 '+baseRounds()+' 发、0 提示开始，道具需重新拾取。':'重新挑战可补满时间、弹药和提示，道具需重新拾取。');
 $('nextBtn').innerHTML=(won?(world.config.finale?'返回场景选择':level===LEVELS.length-1?'回到午后庭院':'下一个观察点'):'重新挑战')+' <span>↗</span>';
 if(PRACTICE_MODE){$('winTitle').textContent='本轮测试完成';$('winText').textContent='没有通关奖励，也不计入 13 关进度。刷新访客后，可以继续测试技能。';$('nextBtn').innerHTML='刷新访客 <span>↻</span>';}
 if(customMap)$('nextBtn').textContent=specialJob&&won?'返回特殊关卡':'再玩一次';
 ringPlay?.settle(ringAccount,run);
 if(finaleFX.length){
   const finished=run;
   setTimeout(()=>{if(run===finished&&mode==='play'&&run.status!=='active')showModal('win');},2000);
 }else showModal('win');
}
function updateSound(){gameAudio.enabled=sound;$('soundBtn').title=sound?'关闭声音':'开启声音';$('soundBtn').setAttribute('aria-label',$('soundBtn').title);$('soundWaves').setAttribute('d',sound?'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14':'m16 9 5 6m0-6-5 6');}
const canvas=renderer.domElement;
if(chicken){
 const startBird=e=>{
   if(![0,2].includes(e.button)||!chicken.down(e.button))return;
   e.preventDefault();e.stopImmediatePropagation();
   holdAttack=false;canvas.focus({preventScroll:true});
   if(document.pointerLockElement!==canvas&&e.pointerId!=null){
     e.target.setPointerCapture?.(e.pointerId);
     if(e.currentTarget===canvas&&e.button===0)drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:true,pressedAt:performance.now()};
   }
 };
 canvas.addEventListener('pointerdown',startBird,true);
 $('fireBtn').addEventListener('pointerdown',startBird,true);
 $('fireBtn').addEventListener('click',e=>{if(chicken.active()){e.preventDefault();e.stopImmediatePropagation();}},true);
 canvas.addEventListener('mousedown',startBird,true);
 window.addEventListener('pointerup',e=>chicken.up(e.button),true);
 window.addEventListener('mouseup',e=>chicken.up(e.button),true);
 window.addEventListener('keyup',e=>{if(e.code==='KeyK')chicken.up(0);});
 window.addEventListener('pointercancel',chicken.cancel);
 window.addEventListener('blur',chicken.cancel);
}
canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||modal)return;if(e.pointerType!=='mouse')e.preventDefault();if(e.button===2&&placingGravity){e.preventDefault();cancelGravity();return;}if(e.button===2&&(placingTurret||controlledTurret)){e.preventDefault();toggleScope();return;}if(e.button===2&&run.machineLeft>0&&!placingNuke&&!placingDrone&&!placingSwarm&&!missileSystem.active)return;if(e.button===2)stopMachineFire();if(e.button===0&&startMachineFire(isWalking()?innerWidth/2:e.clientX,isWalking()?innerHeight/2:e.clientY)){canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);machinePointer=e.pointerId;machineAim={x:e.clientX,y:e.clientY};drag=null;return;}if(isWalking()){if(walkPaused){if(e.button===0)requestWalkControl();return;}if(document.pointerLockElement===canvas){if(e.button===2){if(placingNuke)cancelNuke();else if(placingDrone)cancelDrone();else if(placingSwarm)cancelSwarm();else toggleScope();}else if(e.button===0){if(attackAllowed())holdAttack=true;shoot(innerWidth/2,innerHeight/2);}return;}}if(e.button===2){if(placingNuke){cancelNuke();return;}if(placingDrone){cancelDrone();return;}if(placingSwarm){cancelSwarm();return;}rememberMouse(e);toggleScope(isWalking()?undefined:{x:e.clientX,y:e.clientY});return;}if(e.button!==0)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){const p=[...touches.values()];pinch={distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),zoom};if(drag)drag.moved=true;return;}drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,pressedAt:performance.now()};setReticle(e.clientX,e.clientY);});
const touches=new Map();let pinch=null;
canvas.addEventListener('pointermove',e=>{const wasInside=pointerInside;pointerInside=true;if(mode!=='play'||modal)return;if(rightDrag){const locked=document.pointerLockElement===canvas,dx=locked?(e.movementX||0):e.clientX-rightDrag.lastX,dy=locked?(e.movementY||0):e.clientY-rightDrag.lastY;rightDrag.lastX=e.clientX;rightDrag.lastY=e.clientY;rightDrag.distance+=Math.hypot(dx,dy);if(rightDrag.distance>5)rightDrag.moved=true;if(rightDrag.moved&&!scopeTransition){const sign=isWalking()||scoped?1:-1;targetYaw+=sign*dx*.0028/zoom;targetPitch-=sign*dy*.0028/zoom;constrain();}setReticle(isWalking()||scoped?innerWidth/2:e.clientX,isWalking()||scoped?innerHeight/2:e.clientY);return;}if(isWalking()&&document.pointerLockElement===canvas){if(!scopeTransition){targetYaw+=(e.movementX||0)*.0022/zoom;targetPitch-=(e.movementY||0)*.0022/zoom;constrain();}setReticle(innerWidth/2,innerHeight/2);return;}rememberMouse(e);$('reticle').hidden=false;if(machinePointer===e.pointerId||machinePointer==='mouse'){if(isWalking()&&!scoped&&machineAim&&!scopeTransition){targetYaw+=(e.clientX-machineAim.x)*.0028/zoom;targetPitch-=(e.clientY-machineAim.y)*.0028/zoom;constrain();}machineAim={x:e.clientX,y:e.clientY};if(!scoped){setReticle(e.clientX,e.clientY);return;}}if(touches.has(e.pointerId))touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&touches.size===2){const p=[...touches.values()];const nextZoom=pinch.zoom*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/pinch.distance;if(scoped){scopePower=T.MathUtils.clamp(nextZoom/unscopedZoom,4,8);zoom=unscopedZoom*scopePower;}else zoom=T.MathUtils.clamp(nextZoom,1,world.config.maxZoom);updateZoom();return;}if(scoped&&e.pointerType==='mouse'){if(wasInside&&!scopeTransition){targetYaw+=(e.movementX||0)*.0018/zoom;targetPitch-=(e.movementY||0)*.0018/zoom;constrain();}if(drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;setReticle(innerWidth/2,innerHeight/2);return;}if(drag&&drag.id===e.pointerId){if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;if(drag.moved){targetYaw+=(isWalking()?1:-1)*(e.clientX-drag.x)*.0028/zoom;targetPitch+=(isWalking()?-1:1)*(e.clientY-drag.y)*.0028/zoom;constrain();}drag.x=e.clientX;drag.y=e.clientY;}setReticle(e.clientX,e.clientY);});
// Mouse buttons have independent down/up events. This also handles pressing
// right while already holding left (Pointer Events do not emit another down).
canvas.addEventListener('mousedown',e=>{
 if(mode!=='play'||modal||(isWalking()&&walkPaused)||missileSystem.active||placingGravity||placingNuke||placingDrone||placingSwarm)return;
 if(e.button===2&&run.machineLeft>0){e.preventDefault();rightDrag={distance:0,moved:false,started:performance.now(),x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY};drag=null;canvas.focus({preventScroll:true});}
 else if(e.button===0&&rightDrag&&!machineTrigger.held){if(startMachineFire(isWalking()||scoped?innerWidth/2:e.clientX,isWalking()||scoped?innerHeight/2:e.clientY))machinePointer='mouse';}
});
window.addEventListener('mouseup',e=>{if(e.button===0)stopMachineFire();if(e.button===2&&rightDrag){const tap=!rightDrag.moved&&performance.now()-rightDrag.started<300,point={x:rightDrag.x,y:rightDrag.y};rightDrag=null;if(tap)toggleScope(isWalking()?undefined:point);}});
canvas.addEventListener('pointerup',e=>{if(e.button!==0)return;if(machinePointer===e.pointerId){stopMachineFire();return;}if(drag&&drag.id===e.pointerId&&!drag.moved&&!pinch)shoot(e.clientX,e.clientY);touches.delete(e.pointerId);if(touches.size<2)pinch=null;if(drag?.id===e.pointerId)drag=null;});
canvas.addEventListener('lostpointercapture',()=>stopMachineFire());canvas.addEventListener('pointercancel',e=>{stopMachineFire();touches.delete(e.pointerId);drag=null;pinch=null;});canvas.addEventListener('pointerleave',()=>{if(!drag){pointerInside=false;$('reticle').hidden=!scoped&&!isWalking();}});canvas.addEventListener('wheel',e=>{if(mode==='play'){e.preventDefault();changeZoom(e.deltaY<0?.18:-.18);}},{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
const keys=new Set();window.addEventListener('keydown',e=>{if((e.code==='KeyN'||e.key.toLowerCase()==='n')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!e.target.closest('input,textarea,[contenteditable=true]')){if(mode==='play'){e.preventDefault();if(!e.repeat)abandon();}return;}if(e.key==='Escape'&&placingGravity){e.preventDefault();cancelGravity();return;}if(e.key==='Escape'&&(placingTurret||controlledTurret)){e.preventDefault();leaveTurret();updateResources();return;}if(e.key==='Escape'&&missileSystem.active){e.preventDefault();cancelMissile();if(isWalking())pauseWalk();updateResources();return;}if(e.key==='Escape'&&placingNuke){e.preventDefault();cancelNuke();return;}if(e.key==='Escape'&&placingDrone){e.preventDefault();cancelDrone();return;}if(e.key==='Escape'&&placingSwarm){e.preventDefault();cancelSwarm();return;}if(e.key==='Escape'&&isWalking()&&mode==='play'&&!modal){e.preventDefault();pauseWalk();return;}if(e.key==='Escape'){if(modal&&$('winModal').hidden)closeModal();else if(scoped)toggleScope();else if(!modal&&mode==='play')home();return;}if(PRACTICE_MODE&&mode==='play'&&e.key.toLowerCase()==='g'&&modal&&!$('winModal').hidden){e.preventDefault();if(!e.repeat)resetPracticeVisitors();return;}if(modal){if(e.key==='Tab'){const list=[...(mode==='play'?[$('mapMenuBtn'),$('abandonBtn')]:[]),...document.querySelector('.modal:not([hidden])').querySelectorAll('button,[tabindex="0"]')];let i=list.indexOf(document.activeElement);e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus();}return;}if(mode!=='play')return;const k=e.key.toLowerCase();if(PRACTICE_MODE&&(k==='t'||k==='g')){e.preventDefault();if(!e.repeat)(k==='t'?refillPracticeSkills:resetPracticeVisitors)();return;}if(isWalking()&&walkPaused){if(k==='enter'){e.preventDefault();requestWalkControl();}return;}if(isWalking()&&['w','a','s','d'].includes(k))e.preventDefault();if(['arrowleft','arrowright','arrowup','arrowdown',' ','+','-','=','h','r','1','2','3','4','5','6','7','8','9','0','q','e'].includes(k)){if(e.target.tagName==='BUTTON'&&(k===' '||k==='enter'))return;e.preventDefault();}if(k===' '&&!e.repeat){if(isWalking()){const mount=dragonFX?.mounted();if(!mount&&!army?.busy()&&!chicken?.jump(walker))walker?.jump();}else if(!startMachineFire(innerWidth/2,innerHeight/2))shoot(innerWidth/2,innerHeight/2);}if(k==='h'&&!e.repeat)hint();if(ringStage&&/^[0-9]$/.test(k)){if(!e.repeat)toast('套环关禁用范围技能');return;}if(k==='1'&&!e.repeat)useTool('radar');if(k==='2'&&!e.repeat)useTool('thermal');if(k==='3'&&!e.repeat)toggleSwarm();if(k==='4'&&!e.repeat)useMissile();if(k==='5'&&!e.repeat)toggleDrone();if(k==='6'&&!e.repeat)useBomb();if(k==='7'&&!e.repeat)toggleNuke();if(k==='8'&&!e.repeat)useMachine();if(k==='9'&&!e.repeat)toggleTurret();if(k==='0'&&!e.repeat)toggleGravity();if(k==='q'&&!e.repeat&&world.floors)cycleFloor(-1);if(k==='e'&&!e.repeat&&world.floors)cycleFloor(1);if(k==='r'){if(isWalking())resetWalk();else neutral(false);}if(k==='+'||k==='=')changeZoom(.25);if(k==='-')changeZoom(-.25);keys.add(k);});window.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.key===' '&&!isWalking())stopMachineFire();});window.addEventListener('pointerup',e=>{if(e.button===0)stopMachineFire();});window.addEventListener('blur',()=>{rightDrag=null;stopMachineFire();keys.clear();drag=null;touches.clear();pinch=null;});
$('gravityBtn').addEventListener('click',toggleGravity);$('turretBtn').addEventListener('click',toggleTurret);$('machineBtn').addEventListener('click',useMachine);$('nukeBtn').addEventListener('click',toggleNuke);$('bombBtn').addEventListener('click',useBomb);$('droneBtn').addEventListener('click',toggleDrone);$('missileBtn').addEventListener('click',useMissile);$('swarmBtn').addEventListener('click',toggleSwarm);$('scopeBtn').addEventListener('click',()=>toggleScope());$('startBtn').addEventListener('click',enter);$('mapMenuBtn').addEventListener('click',returnToMaps);$('practiceExitBtn').addEventListener('click',returnToMaps);$('abandonBtn').addEventListener('click',abandon);$('homeBtn').addEventListener('click',()=>{if(mode==='play')home();});$('restartBtn').addEventListener('click',restart);$('hintBtn').addEventListener('click',hint);$('radarBtn').addEventListener('click',()=>useTool('radar'));$('thermalBtn').addEventListener('click',()=>useTool('thermal'));$('fireBtn').addEventListener('pointerdown',e=>{suppressFireClick=false;if(e.button===0&&attackAllowed()){holdAttack=true;suppressFireClick=true;$('fireBtn').setPointerCapture(e.pointerId);shoot(innerWidth/2,innerHeight/2);return;}if(e.button===0&&startMachineFire(innerWidth/2,innerHeight/2)){e.preventDefault();suppressFireClick=true;$('fireBtn').setPointerCapture(e.pointerId);}});$('fireBtn').addEventListener('pointercancel',stopMachineFire);$('fireBtn').addEventListener('lostpointercapture',stopMachineFire);$('fireBtn').addEventListener('click',()=>{if(suppressFireClick){suppressFireClick=false;return;}shoot(innerWidth/2,innerHeight/2);});$('zoomIn').addEventListener('click',()=>changeZoom(.25));$('zoomOut').addEventListener('click',()=>changeZoom(-.25));$('resetView').addEventListener('click',()=>{if(isWalking())resetWalk();else neutral(false);});$('helpBtn').addEventListener('click',()=>showModal('help'));$('difficultyBtn').addEventListener('click',()=>showModal('difficulty'));$('abilityBtn').addEventListener('click',()=>showModal('ability'));document.querySelectorAll('.modal-close').forEach(b=>b.addEventListener('click',closeModal));$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop')&&$('winModal').hidden)closeModal();});$('soundBtn').addEventListener('click',()=>{sound=!sound;updateSound();try{localStorage.setItem('alien-hideout-sound',sound?'on':'off');}catch{}gameAudio.setEnabled(sound);});$('fullscreenBtn').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await app.requestFullscreen();}catch{toast('这个浏览器窗口暂不支持全屏。');}});document.querySelectorAll('.level-card').forEach(b=>b.addEventListener('click',()=>{persist();loadLevel(Number(b.dataset.level));}));$('nextBtn').addEventListener('click',()=>{if(customMap){restart();return;}if(PRACTICE_MODE){resetPracticeVisitors();return;}if(run.status==='lost'){restart();return;}if(world.config.finale){home();return;}closeModal();loadLevel((level+1)%LEVELS.length);enter();});$('backToMap').addEventListener('click',returnToMaps);
function resize(){scopeTransition=null;if(scoped)setReticle(innerWidth/2,innerHeight/2);renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;if(world)baseFov=isWalking()&&mode==='play'?70:viewFov(world.config.finale&&!currentFloor().merged?run.floor:level,camera.aspect);camera.updateProjectionMatrix();}window.addEventListener('resize',resize);
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;tickMission();if(mode==='play'&&!modal&&!scopeTransition&&!walkPaused){const speed=dt*.45/zoom;if(keys.has('arrowleft'))targetYaw-=speed;if(keys.has('arrowright'))targetYaw+=speed;if(keys.has('arrowup'))targetPitch+=speed;if(keys.has('arrowdown'))targetPitch-=speed;constrain();}if(isWalking()&&mode==='play'&&!modal&&!walkPaused&&run.status==='active'&&walker){const seat=dragonFX?.mounted();if(!jiang?.controlled()){
 const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
 if(!seat&&!army?.busy()&&!chicken?.fly(walker,dt,forward,side,yaw,keys))walker.step(dt,forward,side,yaw,keys.has(' ')&&!chicken?.state.ride,army?.pilot()?1.65:chicken?.state.ride?1.35:1);
 else if(seat&&seat.age>=5&&!seat.landing)walker.fly(dt,forward,side,yaw,Number(keys.has(' '))-Number(keys.has('x')));
}
camera.position.copy(walker.eye);$('walkState').textContent=chicken?.state.plane?(chicken.state.landing?'安全降落中':'轰炸鸡 · 离地 '+(walker.flightHeight??0).toFixed(1)+' 米') :seat?(seat.landing?'安全降落中':seat.age<5?'正在上龙':'飞行 · 离地 '+((walker.flightHeight??0)+1.92).toFixed(1)+' 米'):walker.climbing?'攀爬中 · 松开空格下降':walker.grounded?'步行探索':'跳跃中';}world.encounters?.frame(run,dt,t);jiang?.frame(dt);const riding=dragonFX?.mounted();dragonFX?.frame(dt,run,world,mode==='play'&&!modal&&!walkPaused&&!document.hidden,exploring()?walker:null);if(riding&&!dragonFX.mounted())updateCarry();wandFX?.frame(dt,run,world);updateCamera(dt);stepComets(dt);chicken?.frame(dt,mode==='play'&&!modal&&!walkPaused&&!document.hidden);stepBow(dt);stepArmy(dt);factoryStep(dt);stepBlade(dt);drawMirrors(dt,t);if(mode==='play'){const heading=Math.round(Math.atan2(Math.sin(yaw-CENTER_YAW),Math.cos(yaw-CENTER_YAW))*180/Math.PI);$('scanHeading').textContent=Math.abs(heading)<8?'中央区域':(heading<0?'左翼 ':'右翼 ')+Math.abs(heading)+'°';}for(const a of world.targets){if(a.phaseUntil){if(t<a.phaseUntil)continue;a.group.visible=!a.found;delete a.phaseUntil;}if(a.found){if(a.foundAt!==undefined){const age=t-a.foundAt;a.group.position.y=a.originY+Math.min(age*.8,.9);a.group.scale.multiplyScalar(Math.max(.88,1-dt*2));if(age>1.1){a.group.visible=false;a.foundAt=undefined;}}continue;}}if(hintTarget&&!hintTarget.found&&hintLeft>0&&mode==='play'&&!modal){const v=hintTarget.group.localToWorld(hintTarget.focus.clone()).project(camera);$('hintMarker').hidden=v.z>1||v.x<-1.2||v.x>1.2||v.y<-1.2||v.y>1.2;$('hintMarker').style.left=((v.x+1)/2*innerWidth)+'px';$('hintMarker').style.top=((-v.y+1)/2*innerHeight)+'px';}else{$('hintMarker').hidden=true;if(hintLeft<=0)hintTarget=null;}particles=particles.filter(p=>{p.age+=dt;p.velocity.y-=dt*3;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=dt*2;p.mesh.material.opacity=Math.max(0,1-p.age/p.life);if(p.age>p.life){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();return false;}return true;});stepTurrets();bombEffects.step(dt);nukeSystem.animate(dt);updateNukeStatus();updateBombStatus();updateMachineStatus();updateScan();updatePickupPrompt(dt);if(!gold?.frame(t,dt,renderer))renderer.render(scene,camera);}

// Countdown uses wall time while the mission is visible and unpaused.
// Animation frame capping never grants extra mission time on slow devices.
function tickMission(now=performance.now()){
 if(gateAnchor && (gateAnchor.mission!==run || gateAnchor.floor!==run.floor || mode!=='play' || document.hidden || run.status!=='active' || (!shopShotPending && gateAnchor.token!==armory?.active()?.token)))clearGate();
 const seconds=Math.max(0,(now-lastTick)/1000);lastTick=now;
 if(!run||mode!=='play'||modal||document.hidden||(isWalking()&&walkPaused)||run.status!=='active')return;
 let slowLeft=clockFieldLeft(run);
 const trainingGun=armory?.active();
 const railLesson=activeLesson(run,trainingGun);
 if(railLesson?.to)slowLeft=Math.max(slowLeft,(trainingGun.until-Date.now())/1000);
 const activeSeconds=Math.min(seconds,run.timeLeft/modeRules().clock+Math.min(run.timeLeft/modeRules().clock,slowLeft/2));
 if(rainView&&run.rains?.length){updateRain(activeSeconds);if(run.status!=='active')return;}
 if(foundry&&exploring()&&carriedBlade?.kind==='factory'&&advanceFactories(run,carriedBlade,activeSeconds))foundry.arrived(run,carriedBlade);
 if(toyWorks&&exploring()&&carriedBlade?.kind==='capsule'){
   const hatch=advanceCapsules(run,carriedBlade,activeSeconds);
   if(hatch>=0)toyWorks.arrived(hatch);
 }
 if(carriedBlade?.kind==='mirror')seekMirrors(activeSeconds);
 if(railLesson?.to)railLesson.phase=((railLesson.phase??0)+activeSeconds)%12;
 rapidRayReady=false;const jamWasOn=run.jamLeft>0;
 gravityField?.step(activeSeconds,run.floor);
 advanceBeacons(run,activeSeconds,world.targets);
 let fieldChanged=false;
 advanceFields(run,activeSeconds,world.targets,world.pickups,(a,f,origin)=>{captureWithField(a,f,origin);fieldChanged=true;},(p,f)=>{
  const ok=collectWithField(p,f);if(ok)fieldChanged=true;return ok;
 },seconds=>{
  const gain=Math.min(seconds,LOADOUTS[level].seconds-run.timeLeft);
  if(gain>0){
   run.timeLeft+=gain;
   toast('追时沙漏艇抓到访客，补回 '+Number(gain.toFixed(1))+' 秒。',1800);
  }
 });
 advanceRounds(run,activeSeconds,turretImpact);
 machineTrigger.step(run,activeSeconds,dt=>{
  const slow=Math.min(dt,slowLeft);
  advanceTime(run,dt,dt-(dt-slow/2)*modeRules().clock);
  if(run.timeLeft<=10&&!run.timeRescueUsed&&hasMarketService('rescue')){
   run.timeRescueUsed=true;
   const gain=restoreServiceTime(30);
   toast('时间救援站补回 '+Number(gain.toFixed(1))+' 秒。',2500);persist();
  }
  slowLeft-=slow;
 },()=>shoot(pointer.x,pointer.y,{rapid:true,skipTick:true}));
 if(run.timeLeft>0)nukeSystem.step(activeSeconds);if(run.timeLeft>0)missileSystem.step(activeSeconds,camera,run.floor,world.targets);const captured=(swarmSystem?.step(activeSeconds)||0)+(droneSystem?.step(activeSeconds)||0);updateDroneStatus();if(captured){run.found=world.targets.filter(a=>a.found).map(a=>a.id);updateProgress();updateFloorUi();updateResources();}hintLeft=Math.max(0,hintLeft-seconds/modeRules().hint);radarLeft=Math.max(0,radarLeft-seconds/modeRules().hint);
 const thermalWasOn=thermalLeft>0;thermalLeft=Math.max(0,thermalLeft-seconds/modeRules().hint);
 if(thermalWasOn&&thermalLeft===0)setThermal(false);
 resolveMission(level,run,world.targets.length);
 if(run.status!=='active'){settle();return;}
 if(jamWasOn&&run.jamLeft===0){
  const rescan=hasMarketService('field_weather');
  if(rescan)radarLeft=Math.max(radarLeft,6);
  updateResources();toast('干扰解除，'+(rescan?'晴雨钟已开启 6 秒扫描。':'提示、热成像和扫描已恢复。'),3000);
 }
 if(fieldChanged){updateProgress();persist();}
 if(resourceSecond!==Math.ceil(run.timeLeft)){resourceSecond=Math.ceil(run.timeLeft);updateResources();}
 saveElapsed+=seconds;if(saveElapsed>=1){saveElapsed=0;persist();}
}
function updateResources(){
 if(!run)return;
 updateCarry();
 const r=remaining(level,run),ended=run.status!=='active',jammed=run.jamLeft>0;
 for(const kind of ['radar','thermal']){
   const extra=treeSkills[kind]??0;
   r[kind]+=extra;
   $(kind+'Count').title=extra?'包含灵光之树储备 '+extra+' 次，优先使用关内补给':'';
 }
 const rounds=rifleAmmo(level,run,third());
 if(instrumentButton){
  instrumentButton.hidden=!carriedInstrument;
  if(carriedInstrument){
   const uses=Math.min(carriedCharges,2-(run.instrumentUses??0));
   instrumentButton.textContent=carriedInstrument.name+' ×'+uses;
   instrumentButton.title=carriedInstrument.note;
   instrumentButton.disabled=ended||!uses||instrumentPending;
  }
 }
 if(customMap){for(const id of ['missionSector','sectorNum','noteSector'])$(id).textContent=ringStage?'套环 '+ringStage.stage+'/10':specialJob?'特殊':'自建';}
 $('timeLeft').textContent=formatTime(run.timeLeft);$('ammoLeft').textContent=PRACTICE_MODE?'∞':rounds;$('hintsLeft').textContent=r.hints;
 if(world.config.finale&&run.precisionStarted)$('finaleStatus').textContent=finaleAllowance();
 $('timeLeft').parentElement.classList.toggle('danger',run.timeLeft<=30);
 $('ammoLeft').parentElement.classList.toggle('danger',ammoMargin(level,run,world.targets.length)<=0);
 if(ringStage){
  ringSkillUI?.update(run);
  $('hintCount').textContent=r.hints;
  $('hintBtn').disabled=ended||r.hints===0;
  $('fireBtn').disabled=ended||r.ammo===0;
  $('sceneBudget').textContent=formatTime(run.timeLeft)+' · '+r.ammo+' 发 · '+r.hints+' 次提示';
  return;
 }
 $('nukeBtn').hidden=level<6&&!PRACTICE_MODE;$('nukeCount').textContent=nukeRemaining(level,run);$('nukeBtn').disabled=ended||missileSystem.active||nukeRemaining(level,run)===0;updateNukeStatus();
 $('gravityBtn').hidden=level<5&&!PRACTICE_MODE;$('gravityCount').textContent=gravityRemaining(level,run);
 $('gravityBtn').disabled=ended||missileSystem.active||gravityRemaining(level,run)===0;
 $('gravityBtn').setAttribute('aria-pressed',String(placingGravity));$('gravityStatus').hidden=!placingGravity;
 $('turretBtn').hidden=level<6&&!PRACTICE_MODE;$('turretCount').textContent=turretRemaining(level,run);$('turretBtn').disabled=ended||scoped||missileSystem.active||(!placingTurret&&!controlledTurret&&turretRemaining(level,run)===0);updateTurretStatus();
 $('machineBtn').hidden=level<4&&!PRACTICE_MODE;$('machineCount').textContent=machineRemaining(level,run);$('machineBtn').disabled=ended||missileSystem.active||machineRemaining(level,run)===0;updateMachineStatus();
 $('bombBtn').hidden=level<4&&!PRACTICE_MODE;$('bombCount').textContent=bombRemaining(level,run);$('bombBtn').disabled=ended||missileSystem.active||bombRemaining(level,run)===0;updateBombStatus();
 $('droneBtn').hidden=level<6&&!PRACTICE_MODE;$('droneCount').textContent=droneRemaining(level,run);$('droneBtn').disabled=ended||missileSystem.active||droneRemaining(level,run)===0;$('droneBtn').setAttribute('aria-pressed',String(placingDrone));updateDroneStatus();
 $('missileBtn').hidden=level<6&&!PRACTICE_MODE;$('missileCount').textContent=missileRemaining(level,run);$('missileBtn').disabled=ended||missileRemaining(level,run)===0;$('missileBtn').firstChild.textContent=missileSystem.active?'＋ 追加导弹 ':'➤ 框选导弹 ';$('missileBtn').setAttribute('aria-pressed',String(missileSystem.active));$('scopeBtn').disabled=missileSystem.active;
 $('swarmBtn').hidden=level<3&&!PRACTICE_MODE;$('supplyLegend').textContent='蓝绿 SCAN = 扫描 · 金色 HEAT = 热成像'+(level>=3||PRACTICE_MODE?' · 紫色 SWARM = 蜂群':'')+(level>=5||PRACTICE_MODE?' · 靛蓝 GRAV = 引力':'')+(level>=6||PRACTICE_MODE?' · 红黄 MISSILE = 导弹 · 青白 DRONE = 无人机 · 黑金 NUKE = 原子弹 · 绿金 TURRET = 炮台':'')+(level>=4||PRACTICE_MODE?' · 橙黑 BOMB = 子弹变炸弹 · 钢蓝 MG = 机关枪':'');
 $('swarmCount').textContent=swarmRemaining(level,run);$('swarmBtn').disabled=ended||swarmRemaining(level,run)===0;$('swarmBtn').setAttribute('aria-pressed',String(placingSwarm));$('swarmStatus').textContent=placingSwarm?'点击地面或墙面释放 · 右键 / Esc 取消':'巡光蜂群 '+run.swarmParticles.filter(p=>p.active).length+' 个光点巡行中';$('swarmStatus').hidden=!placingSwarm&&!run.swarmParticles.some(p=>p.active);$('radarCount').textContent=r.radar;$('thermalCount').textContent=r.thermal;$('hintCount').textContent=r.hints;
 $('radarBtn').disabled=ended||jammed||r.radar===0;$('thermalBtn').disabled=ended||jammed||r.thermal===0;$('hintBtn').disabled=ended||jammed||r.hints===0||(world.config.finale&&!activeTargets().some(a=>!a.found));$('fireBtn').disabled=ended||missileSystem.active||(!usingForgeWeapon()&&rounds===0);
 $('jamStatus').hidden=!jammed;$('jamStatus').textContent=jammed?'★ 信号封锁 '+Math.ceil(run.jamLeft)+' 秒 · 提示 / 热成像 / 扫描暂停':'';
 $('supplyCount').textContent=((world.floors||world.config.precision)?(run.supplySeed?'本轮随机补给 · ':'本轮补给 · '):'')+'已拾取 '+run.picked.length+' / '+world.pickups.length+' 箱'+(run.destroyedPickups?.length?' · 已炸毁 '+run.destroyedPickups.length+' 箱':'')+(usingForgeWeapon()&&['comet','rain'].includes(carriedBlade.kind)?' · J 切回狙击拾取':' · 点击拾取不耗弹药');
 $('sceneBudget').textContent=(ended?'新一轮：':'剩余：')+formatTime(ended?LOADOUTS[level].seconds:run.timeLeft)+' · '+(ended?baseRounds():rounds)+' 发 · '+(ended?LOADOUTS[level].hints:r.hints)+' 次提示';
 if(PRACTICE_MODE){$('hintBtn').hidden=true;$('hintsLeft').textContent='无';$('hintsLeft').previousElementSibling.textContent='通关奖励';$('supplyCount').textContent='十种技能各 '+practiceCharges(run)+' 次 · T 随时补满';$('supplyLegend').textContent='1 扫描 · 2 热成像 · 3 巡光蜂群 · 4 框选导弹 · 5 辉光无人机 · 6 子弹变炸弹 · 7 原子弹 · 8 机关枪 · 9 固定炮台 · 0 引力';$('sceneBudget').textContent='时间不限 · 弹药不限 · 不发奖励';$('missionSector').textContent='LAB';$('sectorNum').textContent='LAB';$('noteSector').textContent='LAB';$('sceneSearch').textContent='独立试验场 · 不计入 13 关进度';}
}
function setThermal(on){if(world)for(const a of world.targets){a.skin.emissive.set(on&&!a.found&&a.floor===run.floor?0xffbd65:0);a.skin.emissiveIntensity=on?1.35:0;}$('thermalOverlay').hidden=!on;}
function clearEffects(preserveNukes=false){cancelGravity();if(!preserveNukes){leaveTurret();rightDrag=null;stopMachineFire();machineMarker=null;nukeSystem.clear();}cancelNuke();bombEffects.clear();cancelMissile();cancelSwarm();cancelDrone();hintTarget=null;hintLeft=0;radarLeft=0;thermalLeft=0;setThermal(false);$('hintMarker').hidden=true;$('scanOverlay').hidden=true;$('searchStatus').hidden=true;$('pickupPrompt').hidden=true;}
function cancelSwarm(){placingSwarm=false;app.classList.remove('placing-swarm');$('swarmBtn').setAttribute('aria-pressed','false');$('swarmStatus').hidden=true;}
function cancelMissile(){missileSystem.cancel();missileControl=false;}
function finishMissileControl(){
 if(missileControl&&isWalking()&&mode==='play'&&run.status==='active'){walkPaused=true;keys.clear();$('walkResume').hidden=false;}
 missileControl=false;
}
function cancelNuke(){placingNuke=false;app.classList.remove('placing-nuke');$('nukeBtn').setAttribute('aria-pressed','false');updateNukeStatus();}
function updateNukeStatus(){
 const active=nukeSystem.drops.length;
 $('nukeStatus').hidden=(!placingNuke&&!active)||mode!=='play'||modal;
 $('nukeStatus').textContent=placingNuke?'原子弹 · 选择投放点 · 40 米内的己方炮台也会被炸毁 · 右键取消':active?'原子弹 '+active+' 枚投放中 · 半径 40 米':'';
 $('nukeBtn').setAttribute('aria-pressed',String(placingNuke));
}
function toggleNuke(){
 if(ringStage)return;
stopMachineFire();
 if(mode!=='play'||modal||missileSystem.active||(isWalking()&&walkPaused))return;tickMission();if(run.status!=='active')return;
 if(placingNuke){cancelNuke();return;}
 if(level<6&&!PRACTICE_MODE){toast('原子弹从第 7 关开始出现。');return;}
 if(!nukeRemaining(level,run)){toast('第 7 关起，每张正式地图每局最多 1 个黑金 NUKE 箱，多层合计。');return;}
 leaveTurret();cancelGravity();cancelSwarm();cancelDrone();setScope(false);placingNuke=true;app.classList.add('placing-nuke');updateResources();toast('点击选择落点。本层 40 米内的访客、建筑、补给箱和己方炮台都会被炸毁。',5000);
}
function deployNuke(hit){
 const turret=turretModels.pick(raycaster,run.floor,hit);
 const point=turret?new T.Vector3().fromArray(turret.point):hit&&!hit.object.userData.background?hit.point:null;
 if(!point){toast('请选择地图上的地面或物体作为投放点。');return;}
 if(!spendResource(level,run,'nuke')){cancelNuke();updateResources();return;}
 nukeSystem.launch(point,run.floor);cancelNuke();persist();updateResources();toast('原子弹正在投下……',1800);
}
function blastTerrain(point,floor,radius){
 destroyNukeTerrain(world,point,floor,radius);addNukeScorch(world,point,floor,radius);
 gravityField?.areas.delete(floor);walkAreas.delete(floor);swarmSystem?.areas.delete(floor);droneSystem?.areas.delete(floor);for(const d of run.drones)if(d.floor===floor)d.climb=null;
 if(isWalking()&&walker&&run.floor===floor){const area=new WalkScene(world.floors?.[floor]?.group||world.group,world.floors?.[floor]?.baseY||0);walkAreas.set(floor,area);walker.scene=area;walker.climbing=false;walker.grounded=false;}
}
function detonateNuke(point,floor){
 if(run.status!=='active')return;
 const victims=nukeTargets(world,point,floor),boxes=nukePickups(world,point,floor);
 const lostTurrets=destroyNukeTurrets(run,point,floor);
 if(lostTurrets){
  if(controlledTurret&&!run.turrets.includes(controlledTurret))leaveTurret();
  turretModels.sync(run.turrets,run.floor);
 }
 for(const p of boxes){p.destroyed=true;p.group.visible=false;run.destroyedPickups.push(p.id);}
 run.nukeBlasts.push({point:point.toArray(),floor});blastTerrain(point,floor);
 for(const a of victims){recordSwarmCapture(level,run,a.id);found(a,a.group.localToWorld(a.focus.clone()));}
 burst(point,0xffcf68,50,8);persist();updateProgress();updateFloorUi();updateResources();toast('原子弹爆炸 · 清除 '+victims.length+' 位访客 · 炸毁 '+boxes.length+' 个补给箱'+(lostTurrets?' · 损失 '+lostTurrets+' 座己方炮台':''),4500);
}
function updateBombStatus(){
 const active=!!run&&run.bombLeft>0&&run.status==='active';
 $('bombStatus').hidden=!active||mode!=='play'||modal;
 $('bombStatus').textContent=active?'子弹变炸弹 · '+run.bombLeft.toFixed(1)+' 秒 · 半径 10 米 · 每枪 −0.5 秒':'';
 $('bombBtn').setAttribute('aria-pressed',String(active));app.classList.toggle('bomb-active',active);
}
function useBomb(){
 if(ringStage)return;

 if(mode!=='play'||modal||missileSystem.active||(isWalking()&&walkPaused))return;
 tickMission();if(run.status!=='active')return;
 if(level<4&&!PRACTICE_MODE){toast('子弹变炸弹从第 5 关开始出现。');return;}
 if(!spendResource(level,run,'bomb')){toast('先拾取橙黑相间的 BOMB 补给箱。');return;}
 leaveTurret();cancelGravity();cancelNuke();cancelSwarm();cancelDrone();addBombTime(run);persist();updateResources();
 toast('子弹变炸弹 ＋3 秒 · 可按 6 叠加 · 命中地形或物体后爆炸',2500);canvas.focus({preventScroll:true});
}
function useMissile(){
 if(ringStage)return;
stopMachineFire();
 if(mode!=='play'||modal||(isWalking()&&walkPaused))return;tickMission();if(run.status!=='active')return;
 if(level<6&&!PRACTICE_MODE){toast('框选导弹从第 7 关开始出现。');return;}
 if(!spendResource(level,run,'missile')){toast('先拾取红黄相间的 MISSILE 导弹箱。');return;}
 if(missileSystem.active){missileSystem.add();persist();updateResources();toast('已追加 1 枚导弹、增加 20 秒。框内 '+missileSystem.state.missiles+' 枚，共剩 '+Math.ceil(missileSystem.state.left)+' 秒。',2500);return;}
 leaveTurret();cancelGravity();cancelNuke();cancelSwarm();cancelDrone();setScope(false);drag=null;touches.clear();pinch=null;keys.clear();
 if(isWalking()){missileControl=true;releaseWalkControl();walkPaused=false;$('walkResume').hidden=true;}
 missileSystem.start();persist();updateResources();toast('拖动小框搜索；再按 4 可追加导弹，每枚增加 20 秒。命中扣 1 枚和 20 秒，框会继续保留。',5000);
}
function toggleSwarm(){
 if(ringStage)return;
stopMachineFire();
 if(missileSystem.active)return;
 if(mode!=='play'||modal||(isWalking()&&walkPaused))return;tickMission();if(run.status!=='active')return;
 if(placingSwarm){cancelSwarm();updateResources();return;}
 if(level<3&&!PRACTICE_MODE){toast('巡光蜂群从第 4 关开始出现。');return;}
 if(swarmRemaining(level,run)===0){toast('寻找紫色 SWARM 蜂群补给箱，可获得巡光蜂群。');return;}
 leaveTurret();cancelGravity();cancelNuke();cancelDrone();setScope(false);placingSwarm=true;app.classList.add('placing-swarm');updateResources();toast('选择地面或墙面，点击释放 20 个巡光点。右键取消，不耗弹药。',4500);
}
function updateDroneStatus(){
 const count=droneSystem?.activeCount||0,states=(run?.drones||[]).filter(d=>d.active),tracking=droneSystem?.trackingCount||0;
 $('droneStatus').hidden=!placingDrone&&!count;
 $('droneStatus').textContent=placingDrone?'选择无人机起飞点 · 点击地面 / 墙面 · 右键或 Esc 取消':count?'✧ 辉光无人机 · '+count+' 架飞行中 · '+(count===1?'剩余 ':'最近结束 ')+Math.ceil(Math.min(...states.map(d=>d.left)))+' 秒 · '+(droneSystem.climbingCount?droneSystem.climbingCount+' 架爬墙中':tracking?tracking+' 架正在追踪':'随机巡航'):'';
 if(run)$('droneBtn').disabled=run.status!=='active'||missileSystem.active||droneRemaining(level,run)===0;
}
function cancelDrone(){placingDrone=false;app.classList.remove('placing-drone');$('droneBtn').setAttribute('aria-pressed','false');updateDroneStatus();}
function toggleDrone(){
 if(ringStage)return;
stopMachineFire();
 if(mode!=='play'||modal||missileSystem.active||(isWalking()&&walkPaused))return;tickMission();if(run.status!=='active')return;
 if(placingDrone){cancelDrone();return;}
 if(level<6&&!PRACTICE_MODE){toast('辉光无人机从第 7 关开始出现。');return;}
 if(!droneRemaining(level,run)){toast('拾取标有 DRONE 的补给箱，即可获得辉光无人机。');return;}
 leaveTurret();cancelGravity();cancelNuke();cancelSwarm();setScope(false);placingDrone=true;app.classList.add('placing-drone');updateResources();toast('点击地面或墙面召唤一架无人机；每秒 6 米，巡航 40 秒。',4500);
}
function deployDrone(hit){
 const normal=hit?.face?.normal.clone().transformDirection(hit.object.matrixWorld);
 if(!normal||normal.y<-.5||hit.object.userData.alien||hit.object.userData.pickup||hit.object.userData.background){toast('请选择地面或墙面作为无人机的起飞点。');return;}
 if(!spendResource(level,run,'drone')){cancelDrone();updateResources();return;}
 droneSystem.launch(hit.point,normal,run.floor);cancelDrone();persist();updateResources();toast('辉光无人机已起飞：3 米内主动追踪，击中后继续飞行，持续 40 秒。',5000);
}
function deploySwarm(hit){
 const normal=hit?.face?.normal.clone().transformDirection(hit.object.matrixWorld);
 if(!normal||normal.y<-.5||hit.object.userData.alien||hit.object.userData.pickup||hit.object.userData.background){toast('请选择地面或墙面作为蜂群的起点。');return;}
 if(!spendResource(level,run,'swarm')){cancelSwarm();updateResources();return;}
 swarmSystem.launch(hit.point,normal,run.floor);cancelSwarm();persist();updateResources();toast('巡光蜂群已释放：20 个光点每秒前进 2 米，接触访客自动捕获。',5000);
}
function instrumentTarget(mark){
 if(!mark)return null;
 let best=null,score=-Infinity;
 for(const a of activeTargets()){
  if(a.found||(mark==='phase'&&!a.phase)||(mark==='jammer'&&!a.jammer))continue;
  const p=a.group.localToWorld(a.focus.clone());
  const rank=mark==='high'?p.y:mark==='low'?-p.y:mark==='far'?p.distanceToSquared(camera.position):-p.distanceToSquared(camera.position);
  if(rank>score){best=a;score=rank;}
 }
 return best;
}
function prepareInstrument({effect:e,name}){
 if(run.jamLeft>0&&!e.repair&&(e.scan||e.heat||e.mark)){toast('信号正在被封锁，请等信号恢复再启动。');return;}
 const next=instrumentTarget(e.mark);
 const box=e.crate?salvageCrates(world.pickups,camera.position,run.floor,Infinity,1)[0]:null;
 const extraTime=Math.max(0,Math.min(e.time??0,LOADOUTS[level].seconds-run.timeLeft));
 const signal=e.repair&&run.jamLeft>0,scan=e.scan>radarLeft,heat=e.heat>thermalLeft;
 const mark=next&&(hintTarget!==next||hintLeft<e.seconds);
 if(!signal&&!scan&&!heat&&!mark&&!box&&!extraTime){toast('当前没有可生效的目标，启动次数已保留。');return;}
 return receipt=>{
  run.instrumentUses=receipt.used;carriedCharges=receipt.left;
  if(!receipt.left)carriedInstrument=null;
  const messages=[];
  if(signal){run.jamLeft=0;messages.push('信号恢复');}
  if(scan){radarLeft=e.scan;messages.push('扫描 '+e.scan+' 秒');}
  if(heat){giveMarketHeat(e.heat);messages.push('热成像 '+e.heat+' 秒');}
  if(mark){hintTarget=next;hintLeft=e.seconds;$('hintMarker').querySelector('small').textContent=name+' · '+next.speciesName;messages.push('追踪 '+next.speciesName);}
  if(extraTime){restoreServiceTime(extraTime);messages.push('补回 '+Math.round(extraTime)+' 秒');}
  if(box){pickup(box,box.group.getWorldPosition(new T.Vector3()));messages.push('已收取补给箱');}
  persist();updateResources();toast(name+' · '+messages.join('、')+(receipt.left?'':' · 已用完'),4000);
 };
}
async function useInstrument(){
 if(instrumentPending||mode!=='play'||modal||!carriedInstrument||customMap||PRACTICE_MODE||(isWalking()&&walkPaused))return;
 tickMission();if(run.status!=='active'||(run.instrumentUses??0)>=2)return;
 const mission=run,floor=run.floor,item=carriedInstrument;
 instrumentPending=true;
 try{
  let applyEffect;
  const action={type:'spendInstrument',id:item.id,runId:mission.armoryRunId,used:mission.instrumentUses??0};
  const ok=await armory.change(action,()=>{
   if(run!==mission||run.floor!==floor||run.status!=='active'||mode!=='play'||modal||(isWalking()&&walkPaused))return false;
   applyEffect=prepareInstrument(item);return !!applyEffect;
  },receipt=>applyEffect(receipt));
  if(!ok&&run===mission)syncCarried(armory.wallet());
 }catch{toast('仪器使用记录未能保存，请重试。');}
 finally{instrumentPending=false;updateResources();}
}
async function useTool(kind){
 if(treeCastPending)return;
 if(ringStage)return;

 if(mode!=='play'||modal||(isWalking()&&walkPaused))return;tickMission();if(run.status!=='active')return;
 if(run.jamLeft>0){toast('信号封锁中，'+Math.ceil(run.jamLeft)+' 秒后恢复提示、热成像和扫描。');return;}
 if((kind==='radar'?radarLeft:thermalLeft)>0){toast('这件道具仍在生效，不会重复扣次数。');return;}
 if(!spendResource(level,run,kind)){
  if(!treeSkills[kind]){toast('背包里没有这件道具，请在地图中找到并点击对应的道具箱。');return;}
  const mission=run,floor=run.floor;
  treeCastPending=true;
  try{
   const ok=await spendTreeSkill(kind,()=>run===mission&&floor===run.floor&&mode==='play'&&!modal&&
     !(isWalking()&&walkPaused)&&run.status==='active'&&run.timeLeft>0&&!run.jamLeft&&
     !(kind==='radar'?radarLeft:thermalLeft)&&!remaining(level,run)[kind]);
   if(!ok||mission!==run)return;
  }catch(e){toast('技能储备未能使用。'+e.message);return;}
  finally{treeCastPending=false;}
 }
 if(kind==='radar'){
  radarLeft=hasMarketService('scan')?16:8;
  if(hasMarketService('field_mirror'))radarLeft+=5;
  if(hasMarketService('radarLead'))markMarketVisitor(camera.position,5,'引路花茶');
  const linked=hasMarketService('scanHeat');
  if(linked)giveMarketHeat(4);
  if(hasMarketService('radarTime'))restoreServiceTime(4);
  let report='';
  if(hasMarketService('census')){
   const types=new Map();
   for(const a of activeTargets())if(!a.found)types.set(a.speciesName,(types.get(a.speciesName)||0)+1);
   report=types.size?' 本层剩余：'+Array.from(types,([name,n])=>name+' ×'+n).join('、'):' 本层已清空。';
  }
  toast('区域扫描 '+radarLeft+' 秒，四个区域显示当前画面内的剩余访客数。'+(linked?' 热成像已联动。':'')+report,report?7000:4000);
 }
 else{
  giveMarketHeat((hasMarketService('heat')?10:5)+(hasMarketService('field_lamps')?5:0));
  if(hasMarketService('field_colors'))markMarketVisitor(camera.position,4,'暖色追踪镜');
  if(hasMarketService('heatTime'))restoreServiceTime(7);
  if(hasMarketService('heatRadar'))radarLeft=Math.max(radarLeft,6);
  if(hasMarketService('heatCrate'))pullMarketCrate(camera.position,Infinity);
  toast('热成像 '+thermalLeft+' 秒，露在外面的访客会发出暖色微光。',3500);
 }
 persist();updateResources();
}
function updateScan(){
 const visible=mode==='play'&&!modal&&run.status==='active';
 beaconView.render(visible?run.beacons:null,world.targets,run.floor,camera,visible?markSources(run.beacons,run.fields):null);
 const gun=visible?armory?.active():null;
 fieldView.render(visible?run.fields:null,run.floor,gun,visible?spoolBackupMode(gun):null,world.targets);
 $('scanOverlay').hidden=!visible||radarLeft<=0;$('thermalOverlay').hidden=!visible||thermalLeft<=0;
 $('searchStatus').hidden=!visible||(radarLeft<=0&&thermalLeft<=0);
 $('searchStatus').textContent=[radarLeft>0?'区域扫描 '+Math.ceil(radarLeft)+'s':'',thermalLeft>0?'热成像 '+Math.ceil(thermalLeft)+'s':''].filter(Boolean).join(' · ');
 if(!visible||radarLeft<=0)return;
 const counts=[0,0,0,0];
 for(const a of activeTargets()){if(a.found)continue;const p=a.group.localToWorld(a.focus.clone()).project(camera);if(p.z>=-1&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1)counts[(p.y<0?2:0)+(p.x>=0?1:0)]++;}
 ['左上','右上','左下','右下'].forEach((label,i)=>{$('scan'+i).textContent=label+' · '+counts[i]+' 位访客';});
}

function activeTargets(){return world.targets.filter(a=>a.floor===run.floor);}
function updateFloorUi(){
 app.classList.toggle('double-layer',!!world.floors);app.classList.toggle('precision-mode',!!world.config.precision||!!run.precisionStarted);app.classList.toggle('finale-mode',!!world.config.finale);
 $('regionButtons').hidden=!world.config.finale||!currentFloor()?.merged;
 if(world.config.finale&&currentFloor().merged){$('regionButtons').innerHTML=currentFloor().regions.map((r,i)=>'<button data-region="'+i+'">转向 '+r.name+' ↗</button>').join('');for(const b of document.querySelectorAll('[data-region]'))b.addEventListener('click',()=>{if(mode!=='play'||modal)return;setScope(false);const r=currentFloor().regions[Number(b.dataset.region)];targetYaw=yaw+Math.atan2(Math.sin(r.yaw-yaw),Math.cos(r.yaw-yaw));targetPitch=-.12;zoom=1;updateZoom();toast('镜头转向'+r.name+' · 仍在第 '+(run.floor+1)+' 层');});}
 if(isWalking()&&mode==='play')$('viewMode').textContent=cameraName()+' · 访客 100 血 · 狙击伤害 '+rifleDamage(third());
 if(!world.floors){ringPlay?.update(world,run);return;}
 if(world.config.finale){
  const finalOpen=unlockedFloor(run)===11,cleared=FINALE_COUNTS.slice(0,9).filter((_,i)=>floorCleared(run,i)).length;
  $('finaleStatus').hidden=false;$('finaleStatus').textContent=run.precisionStarted?finaleAllowance():finalOpen?'前 9 层已清空 · 最后三层已解锁':'前 9 层自由切换 · 已清 '+cleared+' / 9 层';
  $('advanceFloor').hidden=false;$('advanceFloor').textContent=finalOpen&&!run.precisionStarted?'进入最后三层 · '+(35*ammoScale())+' 发 →':'下个区域 →';
 }else{$('finaleStatus').hidden=true;$('advanceFloor').hidden=true;}
 $('viewMode').textContent=(run.floor+1)+'F '+world.floors[run.floor].name+' · '+(world.config.finale&&currentFloor().merged?'全部区域同层 · 360° 搜索':'最高 10×');
 for(const b of document.querySelectorAll('[data-floor]')){
  const i=Number(b.dataset.floor),list=world.targets.filter(a=>a.floor===i||(world.ringRoom&&i===ringStage.floors-1&&a.floor===world.ringRoom.index));
  b.classList.toggle('active',i===run.floor);b.setAttribute('aria-pressed',String(i===run.floor));
  b.disabled=world.config.finale&&!canEnterFinaleFloor({found:world.targets.filter(a=>a.found).map(a=>a.id)},i);b.querySelector('small').textContent=b.disabled?'待解锁':list.filter(a=>a.found).length+' / '+(list.length+(ringStage?.blocked&&i===ringStage.floors-1?ringStage.guarded:0));
 }
 ringPlay?.update(world,run);
}
function cycleFloor(direction){
 if(!world.floors||world.ringRoom?.index===run.floor)return;
 const size=ringStage?.floors??world.floors.length;
 const next=world.config.finale?adjacentFinaleFloor(run,direction):(run.floor+direction+size)%size;
 switchFloor(next);
}
function leaveRingRoom(){
 if(!world.ringRoom||run.floor!==world.ringRoom.index)return;
 switchFloor(ringStage.floors-1,true);
}
function switchFloor(index,portal=false){rightDrag=null;stopMachineFire();machineMarker=null;
 if(world.ringRoom&&!portal&&(index===world.ringRoom.index||run.floor===world.ringRoom.index))return;
 if(!world.floors||!Number.isInteger(index)||index<0||index>=world.floors.length||mode!=='play'||modal||run.status!=='active'||index===run.floor)return;
 tickMission();if(run.status!=='active')return;
 if(world.config.finale&&!canEnterFinaleFloor(run,index)){toast('前 9 层的外星人全部找到后，最后三层才会一起解锁。');return;}
 ringSkillUI?.select(false);
 leaveTurret();cancelGravity();bombEffects.clear();nukeSystem.clear();cancelNuke();cancelMissile();cancelSwarm();cancelDrone();saveWalkView();const wasPrecision=!!run.precisionStarted;gameAudio.stop();recoil.reset();setScope(false);floorViews[run.floor]={zoom,yaw:targetYaw,pitch:targetPitch};if(exploring()){moveTroops(run,carriedBlade,index);moveCapsules(run,carriedBlade,index);}foundry?.leaveFloor();toyWorks?.leaveFloor();if(world.config.finale)enterFinaleFloor(run,index,LOADOUTS[level].ammo);else run.floor=index;setWorldFloor(world,index);
 camera.position.copy(observerPosition(level,index));syncFloorScene();
 const base=world.floors[index].baseY;sun.position.y=95+base;sun.target.position.y=base;
 hintTarget=null;hintLeft=0;$('hintMarker').hidden=true;keys.clear();touches.clear();drag=null;pinch=null;
 const saved=floorViews[index];if(isWalking()){initWalk();}else if(saved){zoom=saved.zoom;yaw=targetYaw=saved.yaw;pitch=targetPitch=saved.pitch;currentFov=2*Math.atan(Math.tan(T.MathUtils.degToRad(baseFov)/2)/zoom)*180/Math.PI;updateZoom();updateCamera(1);}else neutral(false);
 if(hasMarketService('floorScan') && run.jamLeft<=0)radarLeft=Math.max(radarLeft,6);
 if(run.jamLeft<=0){
  if(hasMarketService('arrivalHeat'))giveMarketHeat(4);
  if(hasMarketService('arrivalLead'))markMarketVisitor(camera.position,5,'入口指引');
 }
 setThermal(thermalLeft>0);updateFloorUi();updateResources();persist();
 if(world.config.finale&&!wasPrecision&&run.precisionStarted){toast('进入最后三层，弹药调整为 '+rifleAmmo(level,run,third())+' 发，提示归零。三层共用 '+(3*ammoScale())+' 发容错。',6500);return;}
 if(world.ringRoom?.index===index){toast('已进入'+world.ringRoom.name+' · '+world.ringRoom.task+' · 按 B 返回',4500);return;}
 toast('已切换 '+(index+1)+'F '+world.floors[index].name+' · 时间、弹药与背包共用',2800);
}
$('advanceFloor').addEventListener('click',()=>{if(world.config.finale&&unlockedFloor(run)===11&&!run.precisionStarted)switchFloor(9);else cycleFloor(1);});
function pickupContents(p){
 const bonus=p.contentsBonus||0,amounts={[p.kind]:1+bonus};
 for(const kind of ['swarm','missile','drone','bomb','nuke','machine','turret','gravity']){
  if(p[kind])amounts[kind]=(kind==='turret'?2:1)+bonus;
 }
 if(p.scanBonus)amounts.radar=(amounts.radar||0)+p.scanBonus;
 if(p.heatBonus)amounts.thermal=(amounts.thermal||0)+p.heatBonus;
 return Object.entries(amounts).map(([kind,n])=>KIND_NAMES[kind]+' +'+n).join('、');
}
function pickup(p,point){
 if(!collectSupply(level,run,p.id))return;
 p.picked=true;p.group.visible=false;burst(point,p.kind==='radar'?0xb9f0d6:0xffdc9a,12,.7);
 $('pickupPrompt').hidden=true;toast('拾取 '+pickupContents(p)+' · 不消耗弹药，不计入提示',3500);
 persist();updateResources();
}
function updatePickupPrompt(dt){
 materialField?.frame(mode==='play'&&!modal&&run.status==='active'&&!missileSystem.active&&!(isWalking()&&walkPaused),run.floor,currentFloor()?.group||world.group,isWalking()?walker:null,yaw,pointer);
 hoverTick+=dt;if(hoverTick<.1)return;hoverTick=0;
 const gun=mode==='play'&&!modal&&!(isWalking()&&walkPaused)&&run.status==='active'&&!run.machineLeft?armory?.active():null;
 updateTrainingSight(gun,WEAPONS[gun?.id],run,world.targets,camera,aim);
 if(mode!=='play'||modal||run.status!=='active'||(!pointerInside&&!isWalking()&&!scoped)){gold?.prompt(null,null,false);$('pickupPrompt').hidden=true;return;}
 raycaster.setFromCamera(aim,camera);const hit=raycaster.intersectObject(world.floors?.[run.floor]?.group||world.group,true).find(h=>isVisible(h.object)),p=hit?.object.userData.pickup;
 if(world.encounters&&hit?.object.userData.ringAction){
  $('pickupPrompt').textContent=world.encounters.message(hit.object.userData.ringAction,run,ringSkillUI?.armed);
  $('pickupPrompt').hidden=false;return;
 }
 if(ringPlay&&hit?.object.userData.ringBarrier){$('pickupPrompt').hidden=false;$('pickupPrompt').textContent=ringPlay.task;return;}
 if(gold?.prompt(raycaster,hit,!placingGravity&&!placingTurret&&!controlledTurret&&!placingDrone&&!placingSwarm&&!placingNuke&&!missileSystem.active)){$('pickupPrompt').hidden=true;return;}
 const turret=turretModels.pick(raycaster,run.floor,hit);
 if(turret&&!placingTurret&&!controlledTurret){$('pickupPrompt').hidden=false;$('pickupPrompt').textContent=(scoped?'退出狙击镜后点击炮台':'点击操控炮台')+' · 已装填 '+turretShells(turret)+' 发';return;}
 if(placingGravity||placingTurret||controlledTurret){$('pickupPrompt').hidden=true;return;}
 $('pickupPrompt').hidden=!p;if(p)$('pickupPrompt').textContent=usingForgeWeapon()&&carriedBlade.kind==='rain'?'左键召唤星雨 · J 切回狙击拾取补给':usingForgeWeapon()&&carriedBlade.kind==='comet'?'左键穿箱投掷 · J 切回狙击后点击拾取 '+pickupContents(p):'点击拾取 '+pickupContents(p)+' · 不耗弹药';
}

document.addEventListener('visibilitychange',()=>{rightDrag=null;stopMachineFire();if(document.hidden){gameAudio.stop();if(isWalking()&&mode==='play')pauseWalk();}recoil.reset();lastTick=performance.now();keys.clear();touches.clear();drag=null;pinch=null;persist();});
window.addEventListener('pagehide',()=>{gameAudio.stop();tickMission();persist();});

if(PRACTICE_MODE){
 $('levelSelect').hidden=true;$('difficultyBtn').hidden=true;$('abilityBtn').hidden=true;
 $('homePanel').querySelector('h1').innerHTML=(LARGE_PRACTICE?'大型技能试验场':'技能试验场')+'<br>放心试，随时重来。';
 $('homePanel').querySelector('.intro').innerHTML='扫描、热成像、巡光蜂群、框选导弹、辉光无人机、子弹变炸弹、原子弹、机关枪、固定炮台、引力各 '+practiceCharges(saves[0])+' 次。<br>不限时间、不限弹药；技能和访客分别刷新。<br>独立练习，不计入正式关卡，也没有通关奖励。';
 $('homePanel').querySelector('.home-tags').innerHTML='<span>'+(LARGE_PRACTICE?'14.4 倍面积 · 72 位访客':'独立练习')+'</span><span>十种技能 × '+practiceCharges(saves[0])+'</span><span>无限时间 / 弹药</span>';
 $('switchPracticeBtn').textContent=LARGE_PRACTICE?'切换小型试验场':'进入大型试验场';$('switchPracticeBtn').hidden=false;
 $('mapMenuBtn').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4v16h6M8 12h12m-4-4 4 4-4 4"/></svg><span>返回正式关卡</span>';$('mapMenuBtn').setAttribute('aria-label','退出试验场，返回正式关卡');$('mapMenuBtn').title='退出技能试验场，返回 13 张正式地图';$('practiceExitBtn').hidden=false;$('backToMap').textContent='退出试验场 · 返回正式关卡';
 $('restartBtn').textContent='刷新访客 ↻';document.querySelector('.mission-foot').firstChild.textContent='独立练习 · 不发奖励 ';
}
if(!ringStage&&(!PRACTICE_MODE || customMap)){
 const recoverRewards=()=>{
  if(specialJob)return;
  if(customMap){armory.creditCaptures(saves[CUSTOM_LEVEL]);return;}
  saves.forEach((s,i)=>{
   armory.creditCaptures(s);
   if(s.status==='won')armory.reward(i,s.armoryRunId||('legacy-'+progressKey()+'-'+i),s).catch(()=>{});
  });
 };
 armory=createArmory({showForge:ordinary,open:()=>{if(!modal){recoverRewards();showModal('armory');}},close:closeModal,
   playing:()=>mode==='play' && run?.status==='active',
   canSwap:()=>mode==='play' && run?.status==='active' && !modal && !shopShotPending && !(isWalking()&&walkPaused) && !document.hidden,toast});
 if(!customMap&&!PRACTICE_MODE)createLotteryShop(armory);
 if(!customMap&&!PRACTICE_MODE)createStarMarket(armory);
 if(!customMap&&!PRACTICE_MODE){
  createGrandStores(armory);
  addSpecialNavigation(armory);
  gold=createGold({armory,levels:LEVELS,scene,camera,show:()=>showModal('gold'),close:closeModal,toast,burst,
    state:()=>({level,floor:run?.floor??0,run,modal,group:world?.floors?.[run?.floor]?.group??world?.group,play:mode==='play',walking:isWalking()&&!third(),
      ready:mode==='play'&&!modal&&run?.status==='active'&&!(isWalking()&&walkPaused),
      get eye(){return currentFloor()?.observer||observerPosition(level,run.floor);},
      get spawn(){return walker?.spawn.position??camera.position;}
    })
  });
  instrumentButton=document.createElement('button');instrumentButton.id='instrumentBtn';instrumentButton.hidden=true;
  $('hintBtn').before(instrumentButton);instrumentButton.onclick=useInstrument;
  window.addEventListener('storage',event=>{
   if(mode==='play'&&(event.key==='alien-hideout-armory-v1'||event.key===null)){syncCarried(armory.wallet());updateResources();}
  });
 }
 if(!customMap&&!PRACTICE_MODE)createEditShop({armory,levels:LEVELS,selected:()=>level,mission:i=>saves[i],start:i=>{
  if(i!==level){persist();loadLevel(i);}
  if(missionStarted(i,run) && run.status==='active' && !run.editPending)restart();else enter();
 }});
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape' && gateAnchor){e.preventDefault();e.stopImmediatePropagation();clearGate();}
 },true);
 cancelCharge=bindChargeInput({
  canvas,button:$('fireBtn'),walking:isWalking,
  current:()=>{
   const a=armory.active();
   return !usingForgeWeapon()&&a?.id==='charge' && mode==='play' && !modal && !document.hidden && run.status==='active' &&
    !(isWalking()&&walkPaused) && !run.machineLeft && !missileSystem.active && !placingGravity && !placingTurret &&
    !controlledTurret && !placingNuke && !placingDrone && !placingSwarm ? a.token : null;
  },
  aimStart:e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};setReticle(e.clientX,e.clientY);},
  aimEnd:id=>{if(drag?.id===id)drag=null;},
  fire:(x,y,heldMs)=>shoot(x,y,{heldMs}),suppressClick:()=>{suppressFireClick=true;},
 });
 recoverRewards();
 const toggleChart = () => {
  if(!floorChart.panel.hidden) closeModal();
  else if(!modal) showModal('chart');
 };
 floorChart = createFloorChart(customMap, () => ({
  fieldReports:(floor,plan)=>mode==='play'&&!customMap&&!PRACTICE_MODE?readFieldReports({
   world,run,lastFloor:world.config.finale?unlockedFloor(run):(world.floors?.length??1)-1,
   ammo:remaining(level,run).ammo,has:hasMarketService
  },floor,plan):[],
  run, world, yaw, player: mode === 'play' && isWalking() ? walker?.position : null,
  lastFloor: world.config.finale ? unlockedFloor(run) : (world.floors?.length ?? 1) - 1,
  destroyed(prop) {
   if(!run.nukeBlasts?.length&&!run.novaBlasts?.some(list=>list.length)) return false;
   let remains = false;
   world.roots.get(prop.id)?.traverseVisible(o => { if(o.isMesh) remains = true; });
   return !remains;
  },
 }), toggleChart, persist);
 window.addEventListener('keydown', event => {
  if(event.key.toLowerCase() !== 'm' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if(event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
  if(modal && floorChart.panel.hidden) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if(!event.repeat) toggleChart();
 }, true);
}
if(customMap){
 $('levelSelect').hidden=true;$('backToMap').textContent='返回编辑器';$('practiceExitBtn').hidden=false;$('practiceExitBtn').textContent='返回编辑器';
 $('mapMenuBtn').innerHTML='<span>返回编辑器</span>';$('mapMenuBtn').setAttribute('aria-label','返回自定义关编辑器');
 $('homePanel').querySelector('h1').textContent=customMap.name;
 $('homePanel').querySelector('.intro').textContent=customMap.floors+' 层 · '+customMap.width+' × '+customMap.depth+' 米 · '+customMap.ammo+' 发弹药';
 $('homePanel').querySelector('.home-tags').textContent='自定义关试玩';
 ringPlay?.install(ringAccount,()=>run,leaveRingRoom);
 if(ringStage)ringSkillUI=installRingSkill(ringStage,activateRingSkill);
 if(specialJob){
  addSpecialNavigation(armory);
  for(const id of ['backToMap','mapMenuBtn','practiceExitBtn']){$(id).textContent='返回特殊关卡';$(id).setAttribute('aria-label','返回特殊关卡');}
  $('homePanel').querySelector('.home-tags').textContent='特殊任务 · 通关奖励 '+specialInfo(specialJob).reward+' 金币';
  $('nextBtn').addEventListener('click',e=>{if(run.status==='won'){e.stopImmediatePropagation();returnToEditor();}},true);
 }
}
if(ordinary){
 $('thirdChoice').hidden=false;
 observeForge(getEquipment);
 window.addEventListener('keydown',jiang.key,true);
 window.addEventListener('keydown',forgeKeys);
 window.addEventListener('keyup',e=>{if(e.code==='KeyK')holdAttack=false;});
}else $('thirdChoice').remove();
resize();loadLevel(customMap?CUSTOM_LEVEL:0);persist();updateSound();animate();requestAnimationFrame(()=>requestAnimationFrame(()=>{$('loading').style.opacity='0';setTimeout(()=>$('loading').hidden=true,500);}));
if(gold && new URLSearchParams(location.search).get('view')==='gold')gold.open();
if(ordinary&&new URLSearchParams(location.search).get('view')==='difficulty')showModal('difficulty');
if(floorChart && new URLSearchParams(location.search).get('view') === 'map') showModal('chart');
if(armory && ['shop','elite','lasting','super','fusion','sell','bag'].includes(new URLSearchParams(location.search).get('view')))showModal('armory');


function rememberMouse(event){
 if(event.pointerType==='touch')return;
 mousePosition.x=event.clientX;mousePosition.y=event.clientY;mousePosition.valid=true;
}
function scopePointer(){if(isWalking())return{x:innerWidth/2,y:innerHeight/2};return mousePosition.valid?{x:mousePosition.x,y:mousePosition.y}:{x:innerWidth/2,y:innerHeight/2};}
function setScope(on,{animate=false,point=scopePointer()}={}){
 if(scoped===on){if(!animate)scopeTransition=null;return;}
 const destination=screenPoint(point.x,point.y,innerWidth,innerHeight);
 if(animate){
  const from=scopeTransition?.point.clone()||(on?destination:new T.Vector2());
  const direction=scopeTransition?.direction.clone()||directionAtPoint(camera,from);
  scopeTransition=new ScopeTransition(direction,from,on?new T.Vector2():destination,currentFov,reducedMotion.matches?.08:.24);
 }else scopeTransition=null;
 recoil.reset();
 if(on){unscopedZoom=zoom;scopePower=T.MathUtils.clamp(scopePower,4,8);zoom=unscopedZoom*scopePower;}
 else zoom=Math.min(world?.config.maxZoom||10,unscopedZoom);
 scoped=on;app.classList.toggle('is-scoped',on);$('scopeOverlay').hidden=!on;
 $('scopeBtn').setAttribute('aria-pressed',String(on));$('scopeBtn').textContent=on?'退出瞄准':'瞄准镜';
 if(world){updateZoom();updateResources();}setReticle(on?innerWidth/2:point.x,on?innerHeight/2:point.y);
}
function toggleScope(point){
 if(placingGravity){cancelGravity();return;}
 if(placingTurret||controlledTurret){leaveTurret();updateResources();return;}
 if(missileSystem.active)return;
 if(mode!=='play'||modal||(isWalking()&&walkPaused)||run.status!=='active')return;
 tickMission();if(run.status!=='active')return;
 if(usingForgeWeapon()){toast('按 J 切回狙击后可以开镜。');return;}
 drag=null;touches.clear();pinch=null;setScope(!scoped,{animate:true,point:point||scopePointer()});
 toast(scoped?(isWalking()?'已对准中央准星 · 滚轮调整 4～8 倍镜 · 右键退出':'已对准鼠标指向的位置 · 滚轮调整 4～8 倍镜 · 右键退出'):'已退镜 · 保留瞄准目标，回到 '+zoom.toFixed(1)+'× 视角',2600);
}

function isWalking(){return playStyle==='walk';}
function progressKey(){return isWalking()?'alien-hideout-walk-v1':'alien-hideout-v1';}
function saveWalkView(){
 if(!isWalking()||!walker||mode!=='play'||!run)return;
 run.walkViews??={};run.walkViews[run.floor]={position:walker.position.toArray(),yaw:targetYaw,pitch:targetPitch};
}
function initWalk(){
 setScope(false);recoil.reset();mousePosition.valid=false;
 const floor=currentFloor(),group=floor?.group||world.group;
 if(!walkAreas.has(run.floor)){addWalkAccess(group,world.config.finale?run.floor:level,floor?.baseY||0);if(floor?.merged)connectWalkDecks(group,floor.baseY);walkAreas.set(run.floor,new WalkScene(group,floor?.baseY||0));}
 const saved=run.walkViews?.[run.floor];walker=new Walker(walkAreas.get(run.floor),saved);
 walker.walkScale=hasMarketService('fastWalk')?1.4:1;
 walker.climbScale=hasMarketService('fastClimb')?1.6:1;
 walker.jumpScale=hasMarketService('highJump')?1.25:1;
 walker.backScale=hasMarketService('backStep')?1.5:1;
 walker.sideScale=hasMarketService('sideStep')?1.35:1;
 yaw=targetYaw=Number.isFinite(saved?.yaw)?saved.yaw:walker.spawn.yaw;pitch=targetPitch=Number.isFinite(saved?.pitch)?T.MathUtils.clamp(saved.pitch,-1.45,1.45):walker.spawn.pitch;
 camera.position.copy(walker.eye);camera.near=.08;zoom=1;baseFov=currentFov=70;updateZoom();updateCamera(1);updateStyleUi();
}
function resetWalk(){
 if(!walker||modal||mode!=='play')return;setScope(false);scopeTransition=null;walker.reset();yaw=targetYaw=walker.spawn.yaw;pitch=targetPitch=0;zoom=1;camera.position.copy(walker.eye);updateZoom();updateCamera(1);persist();toast('已回到本层入口 · 发现、弹药和道具保持不变');
}
function updateStyleUi(){
 updateRoundLabels();$('walkTitle').textContent=cameraName()+'探索';updateCarry();
 renderer.domElement.setAttribute('aria-label',isWalking()?cameraName()+'场景，WASD 行走，空格跳跃，靠墙按住攀爬，鼠标转向，左键攻击，右键开镜':'拖动转动镜头，滚轮缩放，左键射击，右键开关瞄准镜');
 if(PRACTICE_MODE)$('practiceChargesText').textContent='十种技能各 '+practiceCharges(run)+' 次';
 $('practicePanel').hidden=!PRACTICE_MODE||mode!=='play';
 app.classList.toggle('mode-practice',PRACTICE_MODE);
 if(isWalking()&&mode==='home')$('sceneSearch').textContent=PRACTICE_MODE?'第一人称练习 · 行走 / 跳跃 / 爬墙':cameraName()+' · 访客 100 血 · 狙击每发 '+rifleDamage(third());
 app.classList.toggle('mode-walk',isWalking()&&mode==='play');
 for(const button of document.querySelectorAll('[data-play-style]'))button.setAttribute('aria-pressed',String(button.dataset.playStyle===styleKey()));
 $('startNote').textContent=exploring()?'WASD 行走 · C 切视角 · J 切武器 · 探索进度共用':isWalking()?'WASD 行走 · 空格跳跃 / 靠墙长按攀爬 · 左键射击 · 独立进度':'固定机位 · 自由观察 · 精准射击';
 if(ringStage){
  $('startNote').textContent='范围技能已禁用 · 可用单个访客提示';
  $('sceneSearch').textContent=ringStage.floors+' 层 · '+ringStage.count+' 位访客 · '+(ringStage.blocked?'可先探索':'可通关');
 }
 $('resetView').textContent=isWalking()?'回到入口':'重置视角';$('fireBtn').querySelector('kbd').textContent=isWalking()?'左键':'空格';
 $('walkStatus').hidden=!isWalking()||mode!=='play';
 document.querySelector('.control-hints').innerHTML=isWalking()?'<span><kbd>WASD</kbd>行走</span><span><kbd>空格</kbd>跳跃 / 长按爬墙</span><span><kbd>右键</kbd>开镜</span><span><kbd>Esc</kbd>暂停</span>':'<span><kbd>拖动</kbd>转动镜头</span><span><kbd>滚轮</kbd>缩放</span><span><kbd>左键</kbd>射击</span><span><kbd>右键</kbd>开镜</span>';
 if(isWalking()&&mode==='play')$('viewMode').textContent=cameraName()+' · 访客 100 血 · 狙击伤害 '+rifleDamage(third());
}
function pauseWalk(){rightDrag=null;stopMachineFire();
 if(!isWalking()||mode!=='play')return;tickMission();walkPaused=true;keys.clear();drag=null;touches.clear();pinch=null;releaseWalkControl();gameAudio.stop();setScope(false);$('walkResume').hidden=modal||run.status!=='active';lastTick=performance.now();persist();
}
function releaseWalkControl(){if(document.pointerLockElement===canvas)document.exitPointerLock();}
function requestWalkControl(){
 if(missileSystem.active)return;
 if(!isWalking()||mode!=='play'||modal||run.status!=='active')return;
 walkPaused=false;lastTick=performance.now();$('walkResume').hidden=true;canvas.focus({preventScroll:true});if(!usingForgeWeapon())armory?.activate();
 const fallback=()=>{walkFallback=true;walkPaused=false;$('walkResume').hidden=true;toast(cameraName()+'探索 · WASD 行走，空格跳跃或攀爬，拖动鼠标转向，左键攻击。',5000);};
 if(walkFallback||!canvas.requestPointerLock){fallback();return;}
 try{const request=canvas.requestPointerLock();request?.catch(fallback);}catch{fallback();}
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===canvas){walkPaused=false;$('walkResume').hidden=true;keys.clear();lastTick=performance.now();toast('WASD 行走 · 空格跳跃 / 靠墙长按攀爬 · 鼠标转向 · 左键射击 · Esc 释放鼠标',4000);}
 else if(isWalking()&&mode==='play'&&!modal&&!walkFallback&&!missileControl){walkPaused=true;keys.clear();$('walkResume').hidden=run.status!=='active';lastTick=performance.now();}
});
document.addEventListener('pointerlockerror',()=>{if(isWalking()&&mode==='play'){walkFallback=true;walkPaused=false;$('walkResume').hidden=true;toast('拖动鼠标转向 · WASD 行走 · 空格跳跃或攀爬 · 左键攻击',5000);}});
$('walkResumeBtn').addEventListener('click',requestWalkControl);
for(const button of document.querySelectorAll('[data-play-style]'))button.addEventListener('click',()=>{
 if(mode!=='home'||button.dataset.playStyle===styleKey())return;persist();chooseCamera(button.dataset.playStyle);walkPaused=false;
 if(customMap){if(ringStage)localStorage.setItem('alien-hideout:ring-style',playStyle);loadLevel(level);updateStyleUi();return;}
 try{localStorage.setItem('alien-hideout-play-style',playStyle);saves=PRACTICE_MODE?[saves[0]]:restoreProgress(LEVELS,JSON.parse(localStorage.getItem(progressKey())));}catch{saves=PRACTICE_MODE?[freshPractice(1,LARGE_PRACTICE?'large':'small')]:restoreProgress(LEVELS,null);}
 loadLevel(level);updateStyleUi();toast(PRACTICE_MODE?'练习模式已切换，技能余量保留。':isWalking()?cameraName()+'探索 · 两种探索视角共用进度':'已切回定点狙击 · 继续原有挑战进度');
});
updateStyleUi();

function refillPracticeSkills(){
 if(!PRACTICE_MODE||mode!=='play')return;tickMission();clearEffects();swarmSystem?.dispose();droneSystem?.dispose();refillPractice(run);gravityField.jobs.clear();swarmSystem=new SwarmSystem(world,run,(a,p)=>{recordSwarmCapture(level,run,a.id);found(a,p);});droneSystem=new DroneSystem(world,run,(a,p)=>{recordSwarmCapture(level,run,a.id);found(a,p);burst(p,0x9bffff,25,1.5);});updateResources();toast('十种技能已各补满 '+practiceCharges(run)+' 次，上一轮技能效果已清除。');if(!walkPaused)canvas.focus({preventScroll:true});
}
function resetPracticeVisitors(){
 if(!PRACTICE_MODE)return;saveWalkView();const view={yaw,targetYaw,pitch,targetPitch,zoom},paused=walkPaused;closeModal();refreshPracticeTargets(run);loadLevel(0);mode='play';app.className='mode-play';$('playHud').hidden=false;walkPaused=paused;
 if(isWalking()){initWalk();$('walkResume').hidden=!paused;}else{yaw=view.yaw;targetYaw=view.targetYaw;pitch=view.pitch;targetPitch=view.targetPitch;zoom=view.zoom;updateCamera(1);updateZoom();}
 lastTick=performance.now();updateResources();updateStyleUi();$('reticle').hidden=false;toast('访客已全部刷新，技能余量和你的位置保留。');if(!walkPaused)canvas.focus({preventScroll:true});
}
$('tideBtn')?.addEventListener('click',()=>{persist();location.assign('./tide.html');});
$('railBtn')?.addEventListener('click',()=>{persist();location.assign('./rail.html');});
$('defenseBtn')?.addEventListener('click',()=>{persist();location.assign('./defense.html');});
$('frontierBtn')?.addEventListener('click',()=>{persist();location.assign('./siege.html?map=frontier');});
if(new URLSearchParams(location.search).has('victory')){
 const win=document.createElement('div');
 win.textContent='远征胜利 · 所有敌对营地已攻克';
 win.style.cssText='position:fixed;top:10%;left:50%;transform:translateX(-50%);padding:14px 24px;background:#082434;color:#ffe29b;border:1px solid #ffca60;z-index:9999;border-radius:14px;pointer-events:none';
 document.body.append(win);setTimeout(()=>win.remove(),5000);
 history.replaceState(null,'',location.pathname+'?v=forge-72');
}
$('tribeBtn')?.addEventListener('click',()=>{persist();location.assign('./siege.html?map=tribes');});
$('siegeBtn').addEventListener('click',()=>{persist();location.assign('./siege.html');});
$('customBtn').addEventListener('click',()=>{persist();location.assign('./workshop.html');});
$('practiceBtn').addEventListener('click',()=>{persist();location.assign('?practice=1');});
$('largePracticeBtn').addEventListener('click',()=>{persist();location.assign('?practice=large');});
$('switchPracticeBtn').addEventListener('click',()=>{persist();location.assign(LARGE_PRACTICE?'?practice=1':'?practice=large');});
$('refillSkillsBtn').addEventListener('click',refillPracticeSkills);
$('refreshVisitorsBtn').addEventListener('click',resetPracticeVisitors);
