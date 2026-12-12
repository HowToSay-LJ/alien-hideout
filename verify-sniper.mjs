import assert from 'node:assert/strict';
import {GameAudio,alienCrySamples} from './dist/rifle-audio.js';
import {SniperRecoil} from './dist/recoil.js';
const zero={pitch:0,yaw:0,roll:0,fov:0};
for(const fov of [.6,5,20,48,90]){
 const recoil=new SniperRecoil();assert.deepEqual(recoil.step(.016,fov),zero);
 recoil.kick();const peak=recoil.step(0,fov);assert(peak.pitch>0);assert(peak.pitch/(fov*Math.PI/180)<.07);
 const a=new SniperRecoil(),b=new SniperRecoil();a.kick();b.kick();let fine;
 for(let n=0;n<12;n++)fine=a.step(1/60,fov);
 const coarse=b.step(.2,fov);for(const k of Object.keys(zero))assert(Math.abs(fine[k]-coarse[k])<1e-12);
 for(let n=0;n<20;n++){recoil.kick();recoil.step(.28,fov);}
 assert.deepEqual(recoil.step(.71,fov),zero);recoil.kick();recoil.reset();assert.deepEqual(recoil.step(0,fov),zero);
}
for(const rate of [22050,44100,48000])for(let variant=0;variant<3;variant++){
 const samples=alienCrySamples(rate,variant);assert.equal(samples.length,Math.ceil(rate*.47));assert.equal(samples[0],0);
 let peak=0,energy=0;for(const sample of samples){assert(Number.isFinite(sample));peak=Math.max(peak,Math.abs(sample));energy+=sample*sample;}
 assert(peak<.7&&peak>.1);assert(energy/samples.length>.005);assert(Math.abs(samples.at(-1))<.0001);
}
const sources=[];let decodes=0,resumes=0;
const fake={sampleRate:44100,currentTime:12,state:'suspended',destination:{},resume(){resumes++;this.state='running';return Promise.resolve();},
 createGain(){return {gain:{value:0,setValueAtTime(v){this.value=v;}},connect(){},disconnect(){}};},
 decodeAudioData(){decodes++;return Promise.resolve({tag:'AWP',sampleRate:1000,getChannelData(){return Float32Array.from({length:200},(_,i)=>i<150?0:.3);}});},
 createBuffer(channels,length,sampleRate){return {length,sampleRate,copyToChannel(){}};},
 createBufferSource(){const source={connect(node){return node;},disconnect(){},start(t,offset){this.when=t;this.offset=offset;},stop(){this.stopped=true;}};sources.push(source);return source;}};
const audio=new GameAudio({createContext:()=>fake,loadShot:()=>new ArrayBuffer(4)});
await audio.prepare();await audio.prepare();assert.equal(decodes,1);assert.equal(resumes,1);
audio.fire();assert.equal(sources.length,1);assert.equal(sources[0].buffer.tag,'AWP');assert.equal(sources[0].offset,.146);
audio.hit(4);assert.equal(sources.length,2);assert.equal(sources[1].when,12.095);
audio.setEnabled(false);assert(sources.every(s=>s.stopped));assert.equal(audio.voices.size,0);
audio.fire();audio.hit();assert.equal(sources.length,2);
audio.setEnabled(true);audio.fire();assert.equal(sources.length,3);
audio.stop();assert.equal(audio.voices.size,0);
let finish;const late=new GameAudio({createContext:()=>fake,loadShot:()=>new Promise(r=>finish=r)});
late.fire();await Promise.resolve();late.setEnabled(false);late.setEnabled(true);finish(new ArrayBuffer(4));await late.ready;await Promise.resolve();
assert.equal(sources.length,3,'A muted pending shot must never replay after unmuting');
console.log('PASS: recoil recovery, frame-rate/zoom scaling, finite creature voices, cached audio, mute and stale-shot cancellation');
