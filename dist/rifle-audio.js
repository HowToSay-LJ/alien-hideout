// Short CS:GO AWP sample, bundled with the game (see audio/CREDITS.txt).
// Creature voices are original, generated locally; no UI chimes remain.
export function alienCrySamples(sampleRate=44100,variant=0){
 const duration=.47,data=new Float32Array(Math.ceil(sampleRate*duration));
 const base=[390,470,330][Math.abs(variant)%3];let phase=0,noiseState=103+variant,breath=0;
 for(let i=0;i<data.length;i++){
  const t=i/sampleRate,u=t/duration;
  const frequency=base*(1.38-.76*u)+28*Math.sin(t*2*Math.PI*27);
  phase+=2*Math.PI*frequency/sampleRate;
  noiseState=(Math.imul(noiseState,1664525)+1013904223)|0;
  breath=breath*.65+(noiseState/2147483648)*.35;
  const voice=Math.sin(phase)+.37*Math.sin(phase*2.02)+.2*Math.sin(phase*3);
  const envelope=Math.min(1,t/.012)*Math.pow(1-u,1.65)*(.72+.28*Math.sin(t*34)**2);
  data[i]=Math.tanh(voice*.75+breath*.18)*envelope*.65;
 }
 return data;
}

export class GameAudio{
 constructor({createContext=()=>new (window.AudioContext||window.webkitAudioContext)(),loadShot=()=>fetch(new URL('./audio/awp-csgo.mp3',import.meta.url)).then(r=>{if(!r.ok)throw Error('AWP audio unavailable');return r.arrayBuffer();})}={}){
  this.createContext=createContext;this.enabled=true;this.generation=0;this.voices=new Set();this.cries=new Map();
  this.bytes=Promise.resolve().then(loadShot).catch(error=>{console.warn('Unable to load AWP audio',error);return null;});
 }
 prepare(){
  if(!this.enabled)return Promise.resolve(false);
  try{
   if(!this.context){
    this.context=this.createContext();this.master=this.context.createGain();this.master.gain.value=.72;this.master.connect(this.context.destination);
    this.ready=this.bytes.then(bytes=>bytes?this.context.decodeAudioData(bytes):null).then(buffer=>{
     this.shot=buffer;this.shotOffset=0;
     // Remove the source clip's leading silence so the report matches the shot.
     if(buffer){const samples=buffer.getChannelData(0),limit=Math.min(samples.length,buffer.sampleRate*.5);for(let i=0;i<limit;i++)if(Math.abs(samples[i])>.006){this.shotOffset=Math.max(0,i/buffer.sampleRate-.004);break;}}
     return !!buffer;
    }).catch(error=>{console.warn('Unable to decode AWP audio',error);return false;});
   }
   if(this.context.state==='suspended')this.context.resume().catch(()=>{});
   return this.ready;
  }catch{return Promise.resolve(false);}
 }
 setEnabled(enabled){
  this.enabled=enabled;
  if(!enabled)this.stop();
  if(this.master)this.master.gain.setValueAtTime(enabled?.72:0,this.context.currentTime);
  if(enabled)this.prepare();
 }
 stop(){
  this.generation++;
  for(const source of [...this.voices]){try{source.stop();}catch{}source.onended?.();}
 }
 play(buffer,volume,delay=0,offset=0){
  if(!this.enabled||!buffer||!this.context)return;
  const source=this.context.createBufferSource(),gain=this.context.createGain();
  source.buffer=buffer;gain.gain.value=volume;source.connect(gain).connect(this.master);this.voices.add(source);
  source.onended=()=>{source.disconnect();gain.disconnect();this.voices.delete(source);};
  source.start(this.context.currentTime+delay,offset);
 }
 fire(){
  if(!this.enabled)return;
  const generation=this.generation,started=performance.now();this.prepare();
  if(this.shot){this.play(this.shot,.88,0,this.shotOffset);return;}
  // Never play a queued shot after muting, leaving, or a slow network response.
  this.ready?.then(()=>{if(this.enabled&&generation===this.generation&&performance.now()-started<300)this.play(this.shot,.88,0,this.shotOffset);});
 }
 machine(){
  if(!this.enabled)return;this.prepare();if(!this.context)return;
  if(!this.machineBuffer){
   const rate=this.context.sampleRate,data=new Float32Array(Math.ceil(rate*.09));let noise=17;
   for(let i=0;i<data.length;i++){const t=i/rate;noise=(Math.imul(noise,1664525)+1013904223)|0;data[i]=Math.tanh((noise/2147483648)*1.3+Math.sin(t*2*Math.PI*(180-900*t))*.6)*Math.exp(-t*55)*Math.min(1,t/.001);}
   this.machineBuffer=this.context.createBuffer(1,data.length,rate);this.machineBuffer.copyToChannel(data,0);
  }
  this.play(this.machineBuffer,.65);
 }
 hit(variant=0){
  if(!this.enabled)return;this.prepare();if(!this.context)return;
  const key=Math.abs(variant)%3;
  if(!this.cries.has(key)){const samples=alienCrySamples(this.context.sampleRate,key),buffer=this.context.createBuffer(1,samples.length,this.context.sampleRate);buffer.copyToChannel(samples,0);this.cries.set(key,buffer);}
  // Slight delay keeps the creature's yelp audible after the muzzle crack.
  this.play(this.cries.get(key),.7,.095);
 }
}
