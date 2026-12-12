// Persist the seed with the mission: leaving, changing floors and reloading
// must never reroll an active challenge.
export function newLayoutSeed(previous=0){
 let seed;
 do{seed=globalThis.crypto?.getRandomValues?crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296);}while(!seed||seed===previous);
 return seed;
}
export function layoutRandom(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function districtSlots(seed,district){
 if(!seed)return[0,1,2]; // Existing saved runs retain their original locations.
 const random=layoutRandom((seed^Math.imul(district+1,2654435761))>>>0),slots=[0,1,2,3,4,5];
 for(let i=slots.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];}
 return slots.slice(0,3);
}
