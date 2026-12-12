import * as T from './vendor/three.module.js';
import {BEACON_SECONDS, BEACON_PULSE, BEACON_RADIUS, projectMarks} from './beacon-state.js';

export class BeaconView {
  constructor(scene, hud) {
    this.scene = scene;
    this.models = new Map();
    this.marks = new Map();
    this.layer = document.createElement('div');
    this.layer.className = 'beacon-layer';
    this.layer.setAttribute('aria-hidden','true');
    hud.append(this.layer);
    this.status = document.createElement('div');
    this.status.className = 'beacon-status';
    this.status.hidden = true;
    document.querySelector('.zoom-panel').append(this.status);
  }
  model(b) {
    const group = new T.Group();
    group.position.fromArray(b.point);
    const core = new T.Mesh(new T.OctahedronGeometry(.65),new T.MeshBasicMaterial({color:0xffe99b,toneMapped:false}));
    const wave = new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0x75ffe3,wireframe:true,transparent:true,depthWrite:false}));
    group.add(core,wave);this.scene.add(group);
    this.models.set(b,group);
    return group;
  }
  render(beacons,targets,floor,camera,sources=beacons) {
    if (!sources?.length && !this.models.size && !this.marks.size && this.status.hidden) return;
    const local = (beacons || []).filter(b=>b.floor===floor);
    for (const [b,group] of this.models) if (!local.includes(b)) {
      group.removeFromParent();
      for (const mesh of group.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
      this.models.delete(b);
    }
    for (const b of local) {
      const [core,wave] = (this.models.get(b) || this.model(b)).children;
      core.rotation.y=b.age*1.8;
      const phase=b.age%BEACON_PULSE;
      wave.visible=phase<1.2;
      if (wave.visible) { wave.scale.setScalar(.2+BEACON_RADIUS*phase/1.2); wave.material.opacity=.35*(1-phase/1.2); }
    }
    const marks = sources?.length ? projectMarks(sources,targets,floor,camera,innerWidth,innerHeight) : [];
    const visible = new Set();
    for (const {a,x,y} of marks) {
      visible.add(a);
      let mark=this.marks.get(a);
      if (!mark) {
        mark=document.createElement('i');mark.className='beacon-mark';
        this.layer.append(mark);this.marks.set(a,mark);
      }
      mark.style.left=x+'px';mark.style.top=y+'px';
    }
    for (const [a,mark] of this.marks) if (!visible.has(a)) { mark.remove();this.marks.delete(a); }
    this.status.hidden=!local.length;
    if (local.length) {
      const left=Math.ceil(BEACON_SECONDS-Math.min(...local.map(b=>b.age)));
      const text='本层信标 ×'+local.length+' · 最长剩余 '+left+' 秒 · 瞄准光印免费捕获';
      if (this.status.textContent!==text) this.status.textContent=text;
    }
  }
}
