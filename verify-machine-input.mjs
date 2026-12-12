import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
// Run the actual browser event handlers against a small event target. This
// models browser multi-button semantics: only the first press emits pointerdown.
const source=fs.readFileSync(new URL('./dist/game.js',import.meta.url),'utf8');
const block=source.slice(source.indexOf("canvas.addEventListener('pointerdown'"),source.indexOf("const keys=new Set();"));
function fixture(walking=false,locked=false){
 const canvas={events:{},addEventListener(n,fn){(this.events[n]??=[]).push(fn);},focus(){},setPointerCapture(){}};
 const win={events:{},addEventListener(n,fn){(this.events[n]??=[]).push(fn);}};
 const c={canvas,window:win,document:{pointerLockElement:locked?canvas:null},mode:'play',modal:false,run:{machineLeft:5},walkPaused:false,missileSystem:{active:false},placingGravity:false,placingTurret:false,controlledTurret:null,placingNuke:false,placingDrone:false,placingSwarm:false,scopeTransition:null,scoped:false,zoom:1,rightDrag:null,drag:null,machinePointer:null,machineAim:null,pointerInside:true,touches:new Map(),pinch:null,innerWidth:1280,innerHeight:720,targetYaw:0,targetPitch:0,starts:0,stops:0,scopes:0,normalShots:0,
  isWalking:()=>walking,requestWalkControl(){},rememberMouse(){},constrain(){},setReticle(){},$(){return{hidden:false};},machineTrigger:{held:false},
  performance:{now:()=>0},startMachineFire(){c.starts++;c.machineTrigger.held=true;return true;},stopMachineFire(){c.stops++;c.machineTrigger.held=false;c.machinePointer=null;},toggleScope(){c.scopes++;},shoot(){c.normalShots++;},cancelNuke(){},cancelDrone(){},cancelSwarm(){}};
 vm.runInNewContext(block,c);
 const fire=(target,type,props={})=>{const event={button:0,pointerId:1,clientX:600,clientY:350,pointerType:'mouse',movementX:0,movementY:0,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...props};for(const fn of target.events[type]||[])fn(event);if(type==='pointerdown')assert(!event.defaultPrevented,'Cancelling mouse pointerdown would suppress the secondary-button mouse events');};
 return{c,canvas,win,fire};
}
for(const walking of [false,true])for(const locked of [false,true]){
 const {c,canvas,win,fire}=fixture(walking,locked);
 // Hold left then right: no second pointerdown, but mousedown still occurs.
 fire(canvas,'pointerdown');fire(canvas,'mousedown');assert(c.machineTrigger.held);
 fire(canvas,'mousedown',{button:2});assert(c.rightDrag);assert(c.machineTrigger.held);
 fire(canvas,'pointermove',{clientX:660,clientY:370,movementX:60,movementY:20});
 assert(Math.abs(c.targetYaw)>.1);assert(Math.abs(c.targetPitch)>.01);assert(c.machineTrigger.held);assert.equal(c.scopes,0);
 fire(win,'mouseup',{button:2});assert.equal(c.rightDrag,null);assert(c.machineTrigger.held);assert.equal(c.scopes,0);
 fire(win,'mouseup');assert(!c.machineTrigger.held);assert.equal(c.normalShots,0);
 // Right first then left: the second button has only a mousedown event.
 fire(canvas,'pointerdown',{button:2});fire(canvas,'mousedown',{button:2});fire(canvas,'mousedown');assert(c.machineTrigger.held);
 fire(canvas,'pointermove',{clientX:680,clientY:350,movementX:80});fire(win,'mouseup');assert(c.rightDrag);assert(!c.machineTrigger.held);
 fire(win,'mouseup',{button:2});assert.equal(c.scopes,0);
 // A true tap keeps the existing scope toggle. Small hand jitter is a tap.
 fire(canvas,'pointerdown',{button:2});fire(canvas,'mousedown',{button:2});fire(canvas,'pointermove',{clientX:602,movementX:2});fire(win,'mouseup',{button:2});assert.equal(c.scopes,1);
 fire(canvas,'pointerdown',{button:2});fire(canvas,'mousedown',{button:2});c.performance.now=()=>1500;fire(win,'mouseup',{button:2});assert.equal(c.scopes,1,'A long stationary hold is not a scope tap');
}
console.log('PASS: right drag pans without scope, left/right simultaneous holds in either order, release each button independently, scope tap, observer and first-person locked/fallback input.');
