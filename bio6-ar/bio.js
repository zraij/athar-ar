// أثر أكاديمي - عدة رسم الخلايا للواقع المعزز. كل لقطة تنرسم من رقم المرحلة t، لذلك المنزلق يمشي للأمام والخلف بحرية.
import * as THREE from 'three';
const V3 = THREE.Vector3, C = x => new THREE.Color(x);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = x => x * x * (3 - 2 * x);
export const E = (t, a, b) => ease(seg(t, a, b));
export const mix = (a, b, k) => a + (b - a) * k;
export const vmix = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
export const add = (a, b, s = 1) => a.map((x, i) => x + b[i] * s);
const rnd = s => { let x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const BLUE = 0, RED = 1;

export const PAL = {
  emer: ['#0b6b45', '#3fe0a0'], green: ['#3f9b34', '#c4f57a'], teal: ['#0a8c98', '#7ff3ee'], blue: ['#2f7be0', '#b4dcff'],
  amber: ['#ea7d0c', '#ffd873'], rose: ['#c93a62', '#ffb3c6'], nuc: ['#f3e2b0', '#fff6d8'], nucA: ['#ffe2a0', '#fff7dc']
};
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// غشاء شفاف بحافة مضيئة. اذا الخلية تنقسم، الشكل ينخصر من الوسط لحد ما ينفصل
const CELL_V = `
uniform float uR,uPR,uK,uTime,uWob;uniform vec3 uP,uN;varying vec3 vL,vNn,vV;varying float vS;
#ifdef INST
attribute vec3 aA,aB;varying vec3 vA,vB;
#endif
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float fld(vec3 p){float a=length(p)-uR;if(uK<1e-4)return a;return smn(a,length(p-uP)-uPR,uK);}
void main(){vec3 d=normalize(position);float t=uR;vec3 n=d;
if(uK>=1e-4){t=0.;float h=.5*length(uP)+.03*uR,c=dot(d,uN),tm=c>1e-3?h/c:1e3;for(int i=0;i<20;i++){t-=fld(d*t)*.96;}t=min(t,tm);vec3 p=d*t;float e=.012*uR;float f0=fld(p);
n=normalize(vec3(fld(p+vec3(e,0,0))-f0,fld(p+vec3(0,e,0))-f0,fld(p+vec3(0,0,e))-f0));}
float w=sin(d.x*3.1+uTime*1.1)+sin(d.y*3.7-uTime*.9)+sin(d.z*3.3+uTime*.7);t*=1.+uWob*w*.33;
vec3 p=d*t;vL=p;vS=1.;
#ifdef RAW
p=position*uR;n=normal;vL=p;
#endif
#ifdef INST
vA=aA;vB=aB;p=(instanceMatrix*vec4(p,1.)).xyz;n=normalize(mat3(instanceMatrix)*n);vL=p*6.;
#endif
vec4 m=modelViewMatrix*vec4(p,1.);vNn=normalize(normalMatrix*n);vV=-m.xyz;gl_Position=projectionMatrix*m;}`;
const CELL_F = `
uniform float uBk,uR,uK,uA0,uA1,uPow,uMot,uAl,uGlow,uWave;uniform vec3 uP,uN,uIn,uRim,uW0;varying vec3 vL,vNn,vV;
#ifdef INST
varying vec3 vA,vB;
#endif
${NOISE}
void main(){
if(uK>=1e-4&&dot(vL,uN)>.5*length(uP)+1e-4)discard;
vec3 N=normalize(vNn),V=normalize(vV);float bk=dot(N,V)<0.?1.:0.;if(bk>.5)N=-N;
vec3 A=uIn,B=uRim;
#ifdef INST
A=vA;B=vB;
#endif
float nv=max(dot(N,V),0.),f=pow(1.-nv,uPow);
vec3 q=vL/uR;float n=ns(q*4.2)*.6+ns(q*9.7)*.4;
vec3 L=normalize(vec3(-.45,.75,.6)),H=normalize(L+V);
float df=.5+.5*dot(N,L);
vec3 c=mix(A,B,clamp(f+ (n-.5)*uMot,0.,1.));c*=.62+.55*df;
c+=B*pow(max(dot(N,-L),0.),3.)*.35;
float s=pow(max(dot(N,H),0.),70.)*.95+smoothstep(.90,.98,dot(N,H))*.05;
float a=mix(uA0,uA1,f)+(n-.5)*uMot*.35;
if(bk>.5){c=mix(A*.72,B*.85,f*.8)*(.72+.6*n);a=mix(uBk,max(uBk,.95*step(.1,uBk)),f);s=0.;}
if(uWave>0.){float an=acos(clamp(dot(normalize(vL),uW0),-1.,1.))/3.1416;float g=exp(-pow((an-uWave)*7.,2.));c+=vec3(1.,.72,.25)*g*.8;a+=g*.38;}
c+=B*uGlow;
gl_FragColor=vec4(c+s,clamp(a+s,0.,1.)*uAl);
#include <encodings_fragment>
}`;
const base = { uR: 1, uPR: 1, uK: 0, uTime: 0, uWob: 0, uA0: .3, uA1: .95, uPow: 1.8, uMot: .5, uAl: 1, uGlow: 0, uWave: 0, uBk: .55 };
export function cellMat(o = {}, inst) {
  const u = {}; for (const k in base) u[k] = { value: o[k] ?? base[k] };
  u.uP = { value: new V3() }; u.uN = { value: new V3(1, 0, 0) }; u.uW0 = { value: new V3(-1, 0, 0) };
  u.uIn = { value: C(o.in || '#0a8c98') }; u.uRim = { value: C(o.rim || '#7ff3ee') };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: CELL_V, fragmentShader: CELL_F, transparent: true, depthWrite: !!o.dw, side: o.front ? THREE.FrontSide : o.back ? THREE.BackSide : THREE.DoubleSide, defines: inst ? { INST: 1 } : o.raw ? { RAW: 1 } : {} });
  m.forceSinglePass = !!(o.front || o.back); return m;
}
// كروماتيد: قضيب ملفوف منحني، نحيف عند السنترومير. morph يعكس الانحناء وقت السحب للقطب
function chromatidGeo(L, r) {
  const NS = 54, NR = 12;
  const mk = bend => {
    const pos = [], P = s => { const u = s * 2 - 1; return [-bend * (.22 * L * Math.pow(Math.abs(u), 1.7)), u * L / 2, 0]; };
    for (let i = 0; i <= NS; i++) {
      const s = i / NS, u = s * 2 - 1, p = P(s), p2 = P(Math.min(1, s + .001)), p1 = P(Math.max(0, s - .001));
      let tx = p2[0] - p1[0], ty = p2[1] - p1[1], l = Math.hypot(tx, ty); tx /= l; ty /= l;
      const cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (Math.abs(u) - .82) / .18), 2)));
      const w = r * cap * (1 - .36 * Math.exp(-u * u * 60));
      for (let j = 0; j <= NR; j++) {
        const a = j / NR * Math.PI * 2, b = w * (1 + .10 * Math.sin(s * 74 + a * 1));
        pos.push(p[0] + ty * Math.cos(a) * b, p[1] - tx * Math.cos(a) * b, Math.sin(a) * b);
      }
    }
    return new THREE.Float32BufferAttribute(pos, 3);
  };
  const idx = []; for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(), g2 = new THREE.BufferGeometry();
  g.setAttribute('position', mk(1)); g.setIndex(idx); g.computeVertexNormals();
  g2.setAttribute('position', mk(-1)); g2.setIndex(idx); g2.computeVertexNormals();
  g.morphAttributes.position = [g2.attributes.position]; g.morphAttributes.normal = [g2.attributes.normal];
  return g;
}
const LEN = [1.12, .74, .92], RAD = .125;
function spindleGeo() {
  const pos = [], idx = []; let o = 0; const M = 26;
  const tube = (f, n, r) => {
    for (let i = 0; i <= n; i++) { const p = f(i / n); for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI * 2; pos.push(p[0], p[1] + Math.cos(a) * r, p[2] + Math.sin(a) * r); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = o + i * 4 + j, b = o + i * 4 + (j + 1) % 4; idx.push(a, b, a + 4, a + 4, b, b + 4); } o += (n + 1) * 4;
  };
  for (let k = 0; k < M; k++) { const a = k * 2.399, q = Math.sqrt((k + .5) / M); tube(s => { const x = s * 2 - 1, h = q * (1 - x * x); return [x, Math.cos(a) * h, Math.sin(a) * h]; }, 14, .009); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function asterGeo() {
  const pos = [], idx = []; let o = 0;
  for (let k = 0; k < 22; k++) { const y = 1 - 2 * (k + .5) / 22, a = k * 2.399, r = Math.sqrt(1 - y * y), d = new V3(Math.cos(a) * r, y, Math.sin(a) * r), u = new V3(0, 1, .3).cross(d).normalize().multiplyScalar(.035), v = d.clone().cross(u);
    for (const e of [u, v]) { const q = [e, e.clone().negate()]; pos.push(...q[0].toArray(), ...q[1].toArray(), ...d.toArray()); idx.push(o, o + 1, o + 2); o += 3; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const TAIL_V = `
uniform float uLen,uGrow,uAmp,uTime,uRad,uPh;varying vec3 vNn,vV;varying float vS;
vec3 at(float s){float l=s*uLen*uGrow,a=uAmp*smoothstep(0.,.5,s)*(.35+.65*s)*uGrow;return vec3(a*sin(s*8.5-uTime*7.+uPh),-l,a*.45*cos(s*7.-uTime*6.+uPh));}
void main(){float s=.5-position.y;vec3 p=at(s),q=at(s+.01);vec3 T=normalize(q-p),X=normalize(cross(T,vec3(0,0,1))),Z=cross(X,T);
float r=uRad*mix(1.,.22,s);vec3 n=normalize(X*position.x+Z*position.z);p+=n*r*step(.5,length(position.xz));vS=s;
vec4 m=modelViewMatrix*vec4(p,1.);vNn=normalize(normalMatrix*n);vV=-m.xyz;gl_Position=projectionMatrix*m;}`;
const TAIL_F = `
uniform vec3 uIn,uRim;uniform float uAl;varying vec3 vNn,vV;varying float vS;
void main(){vec3 N=normalize(vNn),V=normalize(vV);if(!gl_FrontFacing)N=-N;float f=pow(1.-max(dot(N,V),0.),1.6);vec3 L=normalize(vec3(-.45,.75,.6));
vec3 c=mix(uIn,uRim,f*.8+.2)*(.55+.6*(.5+.5*dot(N,L)))+pow(max(dot(N,normalize(L+V)),0.),40.)*.7;gl_FragColor=vec4(c,uAl);
#include <encodings_fragment>
}`;
function helixGeo(r, h, turns) {
  class H extends THREE.Curve { getPoint(s) { const a = s * turns * Math.PI * 2, q = r * (1 - .28 * s); return new V3(Math.cos(a) * q, -s * h, Math.sin(a) * q); } }
  return new THREE.TubeGeometry(new H(), 90, r * .36, 7);
}
export function pill(text, bg, fg = '#fff', big = 1) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); const f = 'Cairo'; x.font = `800 92px ${f}`;
  const w = Math.max(200, x.measureText(text).width + 100); c.width = w; c.height = 150; x.font = `800 92px ${f}`; x.direction = 'rtl';
  x.fillStyle = bg; x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 8; x.beginPath(); x.roundRect(8, 8, w - 16, 134, 67); x.fill(); x.stroke();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 82);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 900; s.userData.k = w / 150; s.userData.big = big; return s;
}
export class Kit {
  constructor() {
    this.root = new THREE.Group(); this.pools = {}; this.sg = new THREE.SphereGeometry(1, 72, 54); this.sl = new THREE.SphereGeometry(1, 36, 26);
    this.geo = LEN.map(l => chromatidGeo(l, RAD)); this.spG = spindleGeo(); this.asG = asterGeo(); this.time = 0;
    const cm = (a, e) => new THREE.MeshPhysicalMaterial({ color: a, emissive: e, emissiveIntensity: .55, roughness: .34, clearcoat: .8, clearcoatRoughness: .25, envMapIntensity: .9 });
    this.cm = [cm('#1557d6', '#0a2f9a'), cm('#e0264f', '#8d0c2c')];
    this.gold = new THREE.MeshBasicMaterial({ color: '#ffc23d' });
    this.mito = new THREE.MeshPhysicalMaterial({ color: '#ff8a3c', emissive: '#7a2a00', emissiveIntensity: .5, roughness: .4, clearcoat: .6 });
    this.ves = new THREE.MeshPhysicalMaterial({ color: '#d9ff9a', emissive: '#4d8a12', emissiveIntensity: .45, roughness: .3, clearcoat: .8 });
    this.mitoG = new THREE.CapsuleGeometry(.042, .085, 4, 10); this.vesG = new THREE.SphereGeometry(.034, 12, 9);
    this.headG = (() => { const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const w = 1 - .20 * y - .10 * y * y; p.setXYZ(i, x * .84 * w, y * 1.32, z * .58 * w); } g.computeVertexNormals(); return g; })();
    this.capG = (() => { const g = new THREE.SphereGeometry(1.05, 36, 14, 0, Math.PI * 2, 0, 1.12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const w = 1 - .20 * y - .10 * y * y; p.setXYZ(i, x * .84 * w, y * 1.32, z * .58 * w); } g.computeVertexNormals(); return g; })();
    this.tailG = new THREE.CylinderGeometry(1, 1, 1, 9, 70, true); this.hxG = helixGeo(.3, 1.05, 7); this.coreG = new THREE.CylinderGeometry(.24, .16, 1.1, 12).translate(0, -.52, 0);
  }
  get(name, make) { const p = this.pools[name] || (this.pools[name] = { a: [], n: 0 }); if (p.n >= p.a.length) { const o = make(); p.a.push(o); this.root.add(o); } const o = p.a[p.n++]; o.visible = true; return o; }
  begin(time) { this.time = time; for (const k in this.pools) this.pools[k].n = 0; this.cells = []; }
  end(cam) {
    for (const k in this.pools) { const p = this.pools[k]; for (let i = p.n; i < p.a.length; i++) p.a[i].visible = false; }
    if (cam) { this.root.updateWorldMatrix(true, false); const m = new THREE.Matrix4().multiplyMatrices(cam.matrixWorldInverse, this.root.matrixWorld), v = new V3(); for (const c of this.cells) c.z = v.set(...c.p).applyMatrix4(m).z; }
    const pz = {}; for (const c of this.cells) if (c.pair != null) pz[c.pair] = Math.max(pz[c.pair] ?? -1e9, c.z); for (const c of this.cells) if (c.pair != null) c.z = pz[c.pair];
    let k = -1, lz = null; this.cells.sort((a, b) => a.z - b.z).forEach(c => { if (lz !== c.z) { k++; lz = c.z; } c.o.forEach((o, j) => { if (o) o.renderOrder = 20 + k * 4 + j; }); });
  }
  // خلية: p الموقع، R نصف القطر، n اتجاه الشريك، D بعد الشريك، K نعومة الخصر
  cell(o) {
    const { p, R, n, D, col = 'teal', al = 1, nuc = 0, organ = 1, wob = .02, seed = 0 } = o; if (R < .004 || al < .01) return;
    const c = o.mixc ? [C(PAL[col][0]).lerp(C(PAL[o.mixc][0]), o.mk), C(PAL[col][1]).lerp(C(PAL[o.mixc][1]), o.mk)] : [C(PAL[col][0]), C(PAL[col][1])];
    const G = this.get('cell', () => { const g = new THREE.Group(), a = cellMat({ back: 1 }), b = cellMat({ front: 1 }); b.uniforms = a.uniforms; for (const x of [a, b]) { const m = new THREE.Mesh(this.sg, x); m.frustumCulled = false; g.add(m); } return g; }), m = G, u = G.children[0].material.uniforms;
    m.position.set(...p); u.uR.value = R; u.uTime.value = this.time + seed; u.uAl.value = al; u.uIn.value.copy(c[0]); u.uRim.value.copy(c[1]); u.uA0.value = o.a0 ?? .13; u.uBk.value = o.bk ?? .93; u.uGlow.value = o.glow || 0;
    if (n) { u.uK.value = Math.max(2e-4, .75 * R * E(D / R, 0, .7) * (1 - E(D / R, 1.75, 2.15))); u.uPR.value = R; u.uN.value.set(...n); u.uP.value.set(...n).multiplyScalar(D); u.uWob.value = 0; if (D > 2.14 * R) u.uK.value = 0; }
    else { u.uK.value = 0; u.uWob.value = wob; }
    const parts = [G.children[0], null, G.children[1]]; this.cells.push({ p, o: parts, z: p[2], pair: o.pair });
    if (nuc > .01) { const q = this.get('nuc', () => { const q = new THREE.Mesh(this.sl, cellMat({ uA0: .07, uA1: .8, uBk: .5, uPow: 2.4, uMot: .2, uWob: .015 })); return q; }), w = q.material.uniforms; q.position.set(...(o.np || p)); w.uR.value = nuc; w.uAl.value = al * (o.na ?? 1); w.uIn.value.set(PAL.nuc[0]); w.uRim.value.set(PAL.nuc[1]); w.uK.value = 0; w.uTime.value = this.time; parts[1] = q; }
    if (organ > .02 && !this.simple) {
      const g = this.get('organ', () => this._organ()); g.position.set(...p); const q = R * mix(.6, 1, organ); g.scale.setScalar(q); g.rotation.set(0, 0, seed * 1.7 + Math.sin(this.time * .15) * .15);
      if (o.gran) { g.children[1].count = 60; } else g.children[1].count = 26;
    }
  }
  _organ() {
    const g = new THREE.Group(), a = new THREE.InstancedMesh(this.mitoG, this.mito, 9), b = new THREE.InstancedMesh(this.vesG, this.ves, 60), d = new THREE.Object3D();
    for (let i = 0; i < 69; i++) { const mi = i < 9, k = mi ? i : i - 9, n = mi ? 9 : 60, y = 1 - 2 * (k + .5) / n, f = k * 2.399 + (mi ? 0 : 1), r = Math.sqrt(1 - y * y), q = mi ? .76 : .66 + .22 * rnd(i); { let x = Math.cos(f) * r * q, yy = y * q, z = Math.sin(f) * r * q; const l = Math.hypot(x, yy); if (l < .71) { const g = .71 / Math.max(l, .05); x *= g; yy *= g; z = Math.sign(z) * Math.min(Math.abs(z), .55); } d.position.set(x, yy, z); } d.rotation.set(rnd(i) * 6, rnd(i + 9) * 6, rnd(i + 5) * 6); d.scale.setScalar(mi ? 1 : .55 + rnd(i + 3) * .9); d.updateMatrix(); (mi ? a : b).setMatrixAt(k, d.matrix); }
    a.frustumCulled = b.frustumCulled = false; g.add(a, b); return g;
  }
  nucleus(o) { const q = this.get('nuc2', () => new THREE.Mesh(this.sg, cellMat({ uA0: .07, uA1: .8, uBk: .5, uPow: 2.4, uMot: .2 }))), w = q.material.uniforms; q.position.set(...o.p); w.uR.value = o.R; w.uAl.value = o.al ?? 1; w.uIn.value.set(o.c?.[0] || PAL.nuc[0]); w.uRim.value.set(o.c?.[1] || PAL.nuc[1]); w.uTime.value = this.time; w.uGlow.value = o.glow || 0; if (o.n) { const D = o.D, R = o.R; w.uK.value = D > 2.14 * R ? 0 : Math.max(2e-4, .75 * R * E(D / R, 0, .7) * (1 - E(D / R, 1.75, 2.15))); w.uPR.value = R; w.uN.value.set(...o.n); w.uP.value.set(...o.n).multiplyScalar(D); } else w.uK.value = 0; this.cells.push({ p: o.p, o: [null, q, null], z: o.p[2], pair: o.pair }); }
  chromatid(s, c, p, q, sc, bend = 0, side = 1) {
    if (sc < .004) return; const m = this.get('ch' + s, () => { const m = new THREE.Mesh(this.geo[s], this.cm[0]); m.morphTargetInfluences = [0]; m.frustumCulled = false; return m; });
    m.material = this.cm[c]; m.position.set(...p); m.quaternion.copy(q); m.scale.set(sc * side, sc, sc); if (side < 0) m.scale.set(-sc, sc, sc); m.morphTargetInfluences[0] = bend;
  }
  // كروموسوم: dup من 0 الى 1 يطلع الكروماتيد الثاني، split يباعد الاثنين على المحور A
  chrom({ s, c, p, q, sc, dup = 1, split = 0, A = [1, 0, 0], flip = 0 }) {
    const g = RAD * 1.02 * sc * dup, ax = new V3(g, 0, 0).applyQuaternion(q).toArray(), sg = Math.sign(ax[0] * A[0] + ax[1] * A[1] + ax[2] * A[2]) || 1;
    this.chromatid(s, c, add(add(p, ax, -1), A, -sg * split), q, sc, flip, 1);
    if (dup > .02) this.chromatid(s, c, add(add(p, ax, 1), A, sg * split), q, sc * mix(.75, 1, dup), flip, -1);
  }
  spindle(c, A, len, al) {
    if (al < .02) return; const m = this.get('spi', () => { const m = new THREE.Mesh(this.spG, this.gold.clone()); m.frustumCulled = false; m.renderOrder = 6; return m; });
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), new V3(...A)); m.position.set(...c); m.quaternion.copy(q); m.scale.set(len * mix(.3, 1, al), len * .55 * al, len * .55 * al);
    for (const s of [-1, 1]) { const a = this.get('ast', () => { const g = new THREE.Group(), b = new THREE.Mesh(this.sl, new THREE.MeshBasicMaterial({ color: '#fff1b8' })); b.scale.setScalar(.22); const r = new THREE.Mesh(this.asG, this.gold.clone()); r.material.side = THREE.DoubleSide; g.add(b, r); return g; }); a.position.set(...add(c, A, s * len)); a.scale.setScalar(len * .26 * al); a.rotation.z = this.time * .3; }
  }
  sperm({ pair, p, q, s = 1, grow = 1, head = 1, mid = 1, amp = .11, ph = 0, col = 'blue', al = 1, cap = 1, len = 4.6 }) {
    if (s < .003 || al < .02) return;
    const g = this.get('sp', () => {
      const g = new THREE.Group(), h = new THREE.Mesh(this.headG, cellMat({ raw: 1, uA0: .16, uBk: .9, uPow: 1.5, uMot: .3 })), k = new THREE.Mesh(this.capG, cellMat({ raw: 1, uA0: .16, uA1: .9, uPow: 1.3, front: 1 }));
      const hx = new THREE.Mesh(this.hxG, new THREE.MeshPhysicalMaterial({ color: '#ffb43c', emissive: '#a35200', emissiveIntensity: .4, roughness: .35, clearcoat: .7 })), co = new THREE.Mesh(this.coreG, new THREE.MeshPhysicalMaterial({ color: '#2a6fd0', roughness: .4, clearcoat: .6 })), md = new THREE.Group(); md.add(hx, co); md.position.y = -1.22;
      const u = { uLen: { value: 1 }, uGrow: { value: 1 }, uAmp: { value: .1 }, uTime: { value: 0 }, uRad: { value: .19 }, uPh: { value: 0 }, uIn: { value: C('#1f63c4') }, uRim: { value: C('#9fd2ff') }, uAl: { value: 1 } };
      const t = new THREE.Mesh(this.tailG, new THREE.ShaderMaterial({ uniforms: u, vertexShader: TAIL_V, fragmentShader: TAIL_F, transparent: true })); t.frustumCulled = h.frustumCulled = k.frustumCulled = false; h.renderOrder = 11; k.renderOrder = 12; t.renderOrder = 10;
      g.add(h, k, md, t); return g;
    });
    const [h, k, md, t] = g.children, P = PAL[col]; this.cells.push({ p, o: [null, h, k], z: p[2], pair }); g.position.set(...p); g.quaternion.copy(q); g.scale.setScalar(s);
    for (const [m, z] of [[h, head], [k, head * cap]]) { m.visible = z > .01; m.scale.setScalar(Math.max(z, .01)); const u = m.material.uniforms; u.uAl.value = al; u.uIn.value.set(P[0]); u.uRim.value.set(P[1]); }
    k.material.uniforms.uIn.value.set('#7fe0d0'); k.material.uniforms.uRim.value.set('#eafffa'); if (col === 'green') { k.material.uniforms.uIn.value.set('#ffd873'); k.material.uniforms.uRim.value.set('#fff3c9'); }
    md.visible = mid > .02 && al > .3; md.scale.set(mid, mid, mid); md.children[1].material.color.set(P[0]);
    const u = t.material.uniforms; t.position.y = -1.15 - 1.0 * mid; u.uLen.value = len; u.uGrow.value = grow; u.uAmp.value = amp * 3.6; u.uTime.value = this.time; u.uPh.value = ph; u.uAl.value = al; u.uIn.value.set(P[0]); u.uRim.value.set(P[1]); t.visible = grow > .02;
  }
  badge(text, p, size = .2, al = 1, bg = '#0E6B3B') { if (al < .03) return; const s = this.get('b' + text + bg, () => pill(text, bg)); s.position.set(...p); s.scale.set(size * s.userData.k, size, 1); s.material.opacity = al; }
}
// ---------- مواقع الكروموسومات داخل النواة وقت الراحة
const Z = new V3(0, 0, 1), Qz = a => new THREE.Quaternion().setFromAxisAngle(Z, a);
export function rest(i, n, r, time = 0, sd = 0) {
  const T = { 1: [[0, 0, .1, .2]], 2: [[-.34, .10, .1, .18], [.36, -.14, -.05, -.25]], 3: [[-.40, .18, .1, .15], [.34, .28, -.1, -.35], [.02, -.42, .1, 1.2]], 4: [[-.40, .24, .1, .12], [.22, .30, -.1, -.22], [-.12, -.42, .12, 1.1], [.48, -.24, 0, -.75]], 6: [[-.50, .24, .1, .1], [.02, .34, -.12, -.2], [-.42, -.34, .1, .9], [.50, .30, .05, -.5], [.02, -.18, .2, .3], [.42, -.40, -.1, -1]] };
  const a = (T[n] || T[6])[i % 6], w = Math.sin(time * .7 + i * 2 + sd) * .03;
  return { p: [(a[0] + w) * r, (a[1] + w * .7) * r, a[2] * r], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(.15 * Math.sin(i * 3), .25 * Math.sin(i * 5 + 1), a[3] + w)) };
}
export const chScale = (rn, n) => rn * (n > 4 ? .66 : n > 2 ? .76 : .92);
const perp = A => [-A[1], A[0], 0];
// خلية واقفة
export function drawRest(K, o) {
  const { p, R, list = [], dup = 0, hideM } = o, rn = R * (o.nr || .56), n = list.length, sc = chScale(rn, n) * (o.cs ?? 1);
  K.cell({ ...o, nuc: rn, al: (o.al ?? 1) * (hideM ? .12 : 1), organ: hideM ? 0 : (o.organ ?? 1) });
  list.forEach((c, i) => { const r = rest(i, n, rn, K.time, o.seed || 0); K.chrom({ ...c, p: add(p, r.p), q: r.q, sc, dup }); });
}
// انقسام كامل: k من 0 الى 1. type: mit اعتيادي، m1 اختزالي اول (تنفصل الكروموسومات المتماثلة)، m2 اختزالي ثاني (تنفصل الكروماتيدات)
export function childLists(list, type) {
  if (type !== 'm1') return [list, list];
  const L = [[], []]; for (let i = 0; i < list.length; i += 2) { const sw = (i / 2) % 2; L[0].push(list[i + (sw ? 1 : 0)]); L[1].push(list[i + (sw ? 0 : 1)]); } return L;
}
export function divide(K, o) {
  const { p, A, R0, R1, D1, list, type, k, col, col2, hideM, seed = 0 } = o, B = perp(A), n = list.length, rn0 = R0 * .56, rn1 = R1 * .56;
  const cy = E(k, .60, .96), D = D1 * Math.pow(cy, .9), R = mix(R0, R1, E(k, .60, .95)), env = 1 - E(k, .10, .26) + E(k, .88, 1);
  const kids = childLists(list, type), al = (o.al ?? 1) * (hideM ? .12 : 1);
  for (const s of [-1, 1]) {
    const c = add(p, A, s * D / 2), N = A.map(x => -s * x);
    K.cell({ p: c, R, n: N, D, col, mixc: col2, mk: E(k, .55, .95), al, organ: hideM ? 0 : 1, seed: seed + (s > 0 ? 3 : 0) , a0: o.a0, bk: o.bk, gran: o.gran, pair: 'd' + p.join() });
    if (k > .86) K.nucleus({ p: add(p, A, s * mix(D1 / 2, D1 / 2, 1)), R: rn1 * mix(.7, 1, E(k, .86, 1)), al: E(k, .86, 1), pair: 'd' + p.join() });
  }
  if (k < .28) K.nucleus({ p, R: rn0 * mix(1, 1.12, E(k, .08, .28)), al: 1 - E(k, .08, .28), pair: 'd' + p.join() });
  const sp = E(k, .16, .32) * (1 - E(k, .74, .88)), pole = mix(R0 * .72, D1 / 2 + R1 * .25, E(k, .45, .85)); K.spindle(p, A, pole, sp);
  const sc0 = chScale(rn0, n), scm = sc0 * .92, ncol = type === 'm1' ? n / 2 : n, al1 = E(k, .16, .42), sepa = E(k, .46, .80), set = E(k, .82, 1);
  const rows = ncol > 3 ? Math.ceil(ncol / 2) : ncol, gap = Math.min(R0 * 1.35 / rows, .5 * R0 + .1);
  const plate = i => { const r = i % rows, z = ncol > 3 ? (i < rows ? .2 : -.2) * R0 : 0; return add(add(p, B, (r - (rows - 1) / 2) * -gap), [0, 0, 1], z); };
  const qa = Math.atan2(B[1], B[0]) - Math.PI / 2, qB = Qz(qa);
  const fit = Math.min(scm, gap * 1.02 / 1.0);
  if (type === 'm1') {
    const pr = E(k, 0, .16); // تقارن المتماثلة
    list.forEach((c, i) => {
      const j = i >> 1, sw = j % 2, sd = ((i % 2) ^ sw) ? 1 : -1, r = rest(i, n, rn0, K.time, seed), pp = plate(j);
      const kid = kids[sd > 0 ? 1 : 0], ki = kid.indexOf(c), rk = rest(ki, kid.length, rn1, K.time, seed + (sd > 0 ? 3 : 0)), sck = chScale(rn1, kid.length);
      const g = fit * .30, m = add(pp, A, sd * mix(g, D1 / 2 + R1 * .08, sepa));
      let P = vmix(add(p, r.p), vmix(add(p, r.p), add(pp, A, sd * g), .55), pr); P = vmix(P, m, al1); P = vmix(P, add(add(p, A, sd * D1 / 2), rk.p), set);
      const Q = r.q.clone().slerp(qB, Math.max(pr * .6, al1)).slerp(rk.q, set); K.chrom({ ...c, p: P, q: Q, sc: mix(mix(sc0, fit, al1), sck, set), dup: 1 });
    });
  } else {
    const dp = type === 'mit' ? E(k, .02, .16) : 1;
    list.forEach((c, i) => {
      const r = rest(i, n, rn0, K.time, seed), pp = plate(i), P = vmix(add(p, r.p), pp, al1), Q = r.q.clone().slerp(qB, al1), sc = mix(sc0, fit, al1);
      if (sepa < .001) { K.chrom({ ...c, p: P, q: Q, sc, dup: dp }); return; }
      const sck = chScale(rn1, n);
      for (const s of [-1, 1]) { const rk = rest(i, n, rn1, K.time, seed + (s > 0 ? 3 : 0)); let m = add(pp, A, s * mix(RAD * sc, D1 / 2 + R1 * .08, sepa)); m = vmix(m, add(add(p, A, s * D1 / 2), rk.p), set); K.chromatid(c.s, c.c, m, qB.clone().slerp(rk.q, set), mix(sc, sck, set), E(sepa, .02, .3) * (1 - set), s < 0 ? 1 : -1); }
    });
  }
}
// حلقة خلايا كثيرة خفيفة (بطانة)
export function ring(K, items, o = {}) {
  const g = new THREE.SphereGeometry(1, o.sg || 20, (o.sg || 20) * .7 | 0), n = items.length, a = new Float32Array(n * 3), b = new Float32Array(n * 3), m = cellMat({ uA0: .55, uA1: 1, uPow: 1.5, uMot: .5, dw: 1, front: 1, ...o }, true), M = new THREE.InstancedMesh(g, m, n), d = new THREE.Object3D();
  items.forEach((c, i) => { d.position.set(...c.p); d.scale.setScalar(c.r); d.updateMatrix(); M.setMatrixAt(i, d.matrix); C(c.c[0]).toArray(a, i * 3); C(c.c[1]).toArray(b, i * 3); });
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 3)); M.frustumCulled = false; M.renderOrder = o.ro ?? 5; return M;
}
export function backdrop(r, c0, c1, al = .92) {
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { a: { value: C(c0) }, b: { value: C(c1) }, o: { value: al }, uT: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${NOISE}varying vec2 u;uniform vec3 a,b;uniform float o,uT;void main(){float r=length(u);float n=ns(vec3(u*3.,uT*.08))*.6+ns(vec3(u*8.,uT*.1))*.4;vec3 c=mix(a,b,smoothstep(0.,1.05,r+(n-.5)*.35));vec2 g=u*13.;vec2 i=floor(g);float h=h3(vec3(i,3.));float d=length(fract(g)-.5-.3*vec2(h-.5,fract(h*7.)-.5));c+=smoothstep(.16*h,.0,d)*step(.72,h)*a*1.1;gl_FragColor=vec4(c,o);
#include <encodings_fragment>
}` });
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 72), m); d.renderOrder = 1; return d;
}
// جدار حلقي بنسيج عضوي. fold يعمل طيات للداخل
export function organWall(rIn, rOut, h, cols, { fold = 0, nf = 0, bump = .03, sh = .5 } = {}) {
  const NU = 220, NV = 30, pos = [], col = [], idx = [], a = C(cols[0]), b = C(cols[1]), c3 = C(cols[2]), t = new THREE.Color(), mid = (rIn + rOut) / 2, hw = (rOut - rIn) / 2;
  const nz = (x, y, z) => Math.sin(x * 5.1 + 1.3 * Math.sin(y * 4.3)) * Math.sin(y * 5.7 + 1.1 * Math.sin(z * 6)) * .6 + Math.sin(x * 13 + z * 9) * Math.sin(y * 12 - z * 7) * .4;
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const u = i / NU * Math.PI * 2, v = j / NV * Math.PI * 2, cv = Math.cos(v), sv = Math.sin(v), pw = x => Math.sign(x) * Math.pow(Math.abs(x), .62);
    let r = mid + pw(cv) * hw, z = pw(sv) * h / 2; const inn = Math.max(0, -cv);
    if (fold) { const f = Math.pow(.5 + .5 * Math.sin(u * nf + .6 * Math.sin(u * 3)), 1.6); r -= inn * fold * f; z *= 1 - .12 * inn * f; }
    const x = Math.cos(u), y = Math.sin(u), n = nz(x * 2.2, y * 2.2, z * 2); r += n * bump * (cv > -.3 ? 1 : .5); z += n * bump * .6;
    pos.push(x * r, y * r, z); const fib = .5 + .5 * Math.sin(u * 60 + z * 14 + 3 * Math.sin(u * 7)); t.copy(a).lerp(b, clamp(.5 + n * .7)).lerp(c3, inn * .75 + fib * .16); col.push(t.r, t.g, t.b);
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const p = i * (NV + 1) + j, q = p + NV + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: sh, clearcoat: .35, clearcoatRoughness: .4, side: THREE.DoubleSide, envMapIntensity: .55 });
  m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
  float an=atan(vQ.y,vQ.x),rr=length(vQ.xy);float w1=ns(vec3(an*9.,rr*7.,vQ.z*7.)),w2=ns(vec3(an*34.,rr*9.+w1*3.,vQ.z*11.)),w3=ns(vQ*24.);diffuseColor.rgb*=.50+.55*w1+.35*w2+.22*w3;diffuseColor.rgb+=vec3(.16,.09,.03)*smoothstep(.62,.9,w2);`); };
  return new THREE.Mesh(g, m);
}
export { THREE, V3, Qz, rnd };
