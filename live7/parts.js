// قطع الدائرة: كل قطعة تتحول من مجسم بسيط إلى شكل واقعي حسب REAL.value (0..1)
// المحور المحلي x من الطرف a إلى الطرف b، و y لفوق. الطرف a للبطارية هو الموجب.
import * as THREE from 'three';

const { PI, sin, cos, min, max, round } = Math;
const V3 = THREE.Vector3;
export const REAL = { value: 0 };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- المواد: لون بسيط ← مادة واقعية ---------- */
const registry = new Set();
// f لون بسيط، c لون واقعي، m معدنية، r خشونة، cc طلاء لامع، o/fo شفافية واقعي/بسيط
export function mat(p) {
  const M = p.cc ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const x = new M({ color: p.f, map: p.map || null, bumpMap: p.bump || null, side: p.side || THREE.FrontSide });
  if (p.cc) { x.clearcoat = 0; x.clearcoatRoughness = p.ccr ?? 0.12; }
  x.transparent = p.o != null; if (p.dw === false) x.depthWrite = false;
  x.userData = { flat: new THREE.Color(p.f), real: new THREE.Color(p.c ?? p.f), p };
  if (p.map) x.onBeforeCompile = (s) => {
    s.uniforms.uReal = REAL;
    s.fragmentShader = 'uniform float uReal;\n' + s.fragmentShader.replace('#include <map_fragment>',
      '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n diffuseColor *= mix( vec4( 1.0 ), sampledDiffuseColor, uReal );\n#endif');
  };
  registry.add(x); setReal(x, REAL.value);
  return x;
}
function setReal(x, b) {
  const { flat, real, p } = x.userData;
  x.color.lerpColors(flat, real, b);
  x.metalness = (p.m ?? 0) * b;
  x.roughness = lerp(0.82, p.r ?? 0.5, b);
  x.envMapIntensity = lerp(0.35, p.env ?? 1, b);
  if (p.cc) x.clearcoat = p.cc * b;
  if (p.bump) x.bumpScale = (p.bs ?? 0.01) * b;
  if (p.o != null) x.opacity = lerp(p.fo ?? p.o, p.o, b);
}
export function applyReal(b) { REAL.value = b; for (const x of registry) setReal(x, b); }
export function disposeTree(o) {
  o.traverse((n) => { n.geometry?.dispose(); for (const x of [].concat(n.material || [])) { registry.delete(x); x.dispose(); } });
}

// ضوء يضاف على الخلفية بدون ما يغيّر الشفافية (حتى يبين فوق فيديو الكاميرا)
export const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };

/* ---------- الخامات مرسومة بالكود ---------- */
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export function canvasTex(w, h, draw, { repeat, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const TEX = {};
export function buildTextures() {
  TEX.brushed = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const v = 90 + rnd() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(rnd() * w - 60, rnd() * h, 60 + rnd() * 160, 1); }
  }, { color: false, repeat: [1, 1] });
  TEX.battery = canvasTex(1024, 512, (g, w, h) => {
    // u حول المحيط، v على الطول (الموجب فوق)
    const cu = g.createLinearGradient(0, 0, w, 0); ['#a85a26', '#d9925a', '#b5662f', '#e0a06a', '#a85a26'].forEach((c, i) => cu.addColorStop(i / 4, c));
    g.fillStyle = '#0f2c5c'; g.fillRect(0, 0, w, h); g.fillStyle = cu; g.fillRect(0, 0, w, h * 0.27);
    g.fillStyle = '#e9edf3'; g.fillRect(0, h * 0.27, w, 5);
    for (let k = 0; k < 2; k++) {
      const x = w * (0.25 + k * 0.5);
      g.save(); g.translate(x, h * 0.6); g.rotate(PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff'; g.font = '800 92px Cairo, sans-serif'; g.fillText('أثر', 0, -26);
      g.fillStyle = '#e0a06a'; g.font = '700 44px Cairo, sans-serif'; g.direction = 'ltr'; g.fillText('1.5 V', 0, 52); g.restore();
      g.fillStyle = '#fff'; g.font = '800 90px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', x, h * 0.13);
      g.fillRect(x - 24, h * 0.955, 48, 8);
    }
  });
  TEX.glow = canvasTex(256, 256, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,240,205,1)'); r.addColorStop(0.12, 'rgba(255,214,140,.75)'); r.addColorStop(0.4, 'rgba(255,170,70,.2)'); r.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  TEX.shadow = canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(0.5, 'rgba(0,0,0,.42)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}

/* ---------- أدوات بناء ---------- */
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; };
const cyl = (r, h, n = 28, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
function rbox(w, h, d, r = 0.05, bev = 0.015) {
  const s = new THREE.Shape(), a = w / 2 - bev, b = d / 2 - bev; r = min(r, a, b);
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: max(0.002, h - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-PI / 2); g.translate(0, -h / 2 + bev, 0); return g;
}
const brass = () => mat({ f: '#e3b04b', c: '#c9973f', m: 1, r: 0.26, env: 1.25 });
const copper = () => mat({ f: '#e08a55', c: '#d98a5a', m: 0.85, r: 0.27, env: 1.35, bump: TEX.brushed, bs: 0.004 });
const steel = () => mat({ f: '#c9d2dc', c: '#cfd3d8', m: 1, r: 0.22, env: 1.25 });
const bakelite = () => mat({ f: '#46566e', c: '#17181b', r: 0.38, cc: 0.7 });
function screw(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const b = brass(); mesh(cyl(0.062 * s, 0.05 * s, 24), b, 0, 0.025 * s, 0, g); mesh(cyl(0.085 * s, 0.014 * s, 24), b, 0, 0.004, 0, g);
  const slot = mesh(new THREE.BoxGeometry(0.1 * s, 0.012 * s, 0.016 * s), mat({ f: '#8a6420', c: '#3b2a10', r: 0.7 }), 0, 0.05 * s, 0, g); slot.rotation.y = x * 2 + 0.5;
}
function groundShadow(parent, w, d, k = 0.55) {
  const m = new THREE.MeshBasicMaterial({ map: TEX.shadow, transparent: true, depthWrite: false, opacity: 0, color: 0x000000 });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -PI / 2; o.position.y = 0.006; o.renderOrder = 1; parent.add(o);
  return (b) => { m.opacity = k * b; };
}

/* ---------- البطارية ---------- */
function battery({ cells = 1, maxLen = 2.4 }) {
  const n = clamp(cells, 1, 4), Lc = min(1.75, maxLen / n), R = Lc / 6.4, tot = Lc * n, g = new THREE.Group();
  const y = R + 0.075, plastic = bakelite();
  mesh(rbox(tot + 0.2, 0.09, R * 2.35, 0.05), plastic, 0, 0.05, 0, g);
  for (const s of [-1, 1]) {
    mesh(rbox(tot + 0.2, R * 0.85, 0.05, 0.02, 0.008), plastic, 0, 0.05 + R * 0.45, s * R * 1.12, g);
    mesh(rbox(0.05, R * 1.7, R * 2.3, 0.02, 0.008), plastic, s * (tot / 2 + 0.075), 0.05 + R * 0.85, 0, g);
    mesh(new THREE.BoxGeometry(0.015, R * 1.1, R * 1.2), steel(), s * (tot / 2 + 0.035), y, 0, g);
  }
  const lab = mat({ f: '#2f6fd0', c: '#ffffff', map: TEX.battery, m: 0.35, r: 0.32, cc: 0.9, env: 1.1 }), tip = mat({ f: '#e08a3c', c: '#d9dde2', m: 1, r: 0.25, env: 1.2 }), end = steel();
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group(); c.position.set(-tot / 2 + Lc * (i + 0.5), y, 0); c.rotation.z = PI / 2; g.add(c); // الموجب نحو −x
    const l = Lc * 0.93;
    mesh(new THREE.CylinderGeometry(R, R, l * 0.95, 44, 1, true), lab, 0, 0, 0, c).rotation.y = -0.6;
    const cap = (s) => { const pr = [[0, 0.03], [R * 0.86, 0.03], [R * 0.97, 0.018], [R, 0]].map((q) => new THREE.Vector2(q[0], q[1])); const o = mesh(new THREE.LatheGeometry(pr.reverse(), 40), s > 0 ? tip : end, 0, s * l * 0.475, 0, c); if (s < 0) o.rotation.x = PI; };
    cap(1); cap(-1);
    mesh(cyl(R * 0.36, Lc * 0.05, 28), tip, 0, l * 0.475 + 0.03 + Lc * 0.02, 0, c);
  }
  const sh = groundShadow(g, tot + 0.7, R * 5);
  return { group: g, half: tot / 2 + 0.1, height: y + R, wide: R * 1.3, wireY: 0.06, update: (s) => sh(s.b) };
}

/* ---------- المفتاح السكيني ---------- */
function knife({ span = 0.85, closed = false, reach = 9 }) {
  const g = new THREE.Group(), k = min(clamp(span * 1.5, 1.2, 1.7), max(0.8, reach / 0.62)), i = new THREE.Group(); i.scale.setScalar(k); g.add(i);
  mesh(rbox(1.16, 0.1, 0.44, 0.08), mat({ f: '#f3ead6', c: '#efe9dc', r: 0.22, cc: 0.8 }), 0, 0.05, 0, i);
  const cu = copper();
  for (const s of [-1, 1]) { for (const z of [-0.035, 0.035]) mesh(rbox(0.13, 0.2, 0.018, 0.02, 0.004), cu, s * 0.34, 0.2, z, i); mesh(rbox(0.2, 0.02, 0.16, 0.02, 0.004), cu, s * 0.4, 0.108, 0, i); screw(i, s * 0.5, 0.1, 0, 0.8); }
  const arm = new THREE.Group(); arm.position.set(-0.34, 0.235, 0); i.add(arm);
  mesh(rbox(0.74, 0.075, 0.028, 0.012, 0.005), cu, 0.34, 0, 0, arm);
  const h = mesh(new THREE.LatheGeometry([[0, 0], [0.045, 0.01], [0.04, 0.06], [0.055, 0.2], [0.045, 0.27], [0, 0.29]].map((q) => new THREE.Vector2(...q)), 24), mat({ f: '#d8453a', c: '#a3201b', r: 0.25, cc: 1 }), 0.7, 0, 0, arm); h.rotation.z = -PI / 2;
  mesh(cyl(0.02, 0.1, 14), steel(), 0, 0, 0, arm).rotation.x = PI / 2;
  let a = closed ? 0 : 0.85; arm.rotation.z = a; const sh = groundShadow(g, 1.6 * k, 0.85 * k);
  return { group: g, half: 0.5 * k, height: 0.75 * k, wide: 0.26 * k, wireY: 0.1 * k, update(s) { a += ((s.closed ? 0 : 0.85) - a) * 0.22; arm.rotation.z = a; sh(s.b); } };
}

/* ---------- المقاومة ---------- */
const BAND = ['#111111', '#6b3a16', '#c8201c', '#e8761a', '#f0cf1e', '#1f8a3b', '#2257c4', '#7a3aa8', '#8a8d90', '#f5f5f5'];
export const bandsOf = (R) => { const e = Math.floor(Math.log10(R) + 1e-9) - 1, d = round(R / 10 ** e); return [BAND[(d / 10 | 0) % 10], BAND[d % 10], e >= 0 ? BAND[min(9, e)] : e === -1 ? '#c9a13c' : '#c9ccd0', '#c9a13c']; };
function resistor({ span = 1, R = 10, reach = 9 }) {
  const g = new THREE.Group(), k = min(clamp(span * 1.5, 1.3, 1.9), max(0.8, reach / 0.6)), i = new THREE.Group(); i.scale.setScalar(k); i.position.y = 0.16 * k; g.add(i);
  const pr = [[0, -0.34], [0.05, -0.34], [0.115, -0.32], [0.135, -0.27], [0.135, -0.2], [0.112, -0.15], [0.112, 0.15], [0.135, 0.2], [0.135, 0.27], [0.115, 0.32], [0.05, 0.34], [0, 0.34]];
  mesh(new THREE.LatheGeometry(pr.map((q) => new THREE.Vector2(...q)), 40), mat({ f: '#ecc98f', c: '#d9b98a', r: 0.35, cc: 0.7 }), 0, 0, 0, i).rotation.z = PI / 2;
  const cs = bandsOf(R); [[-0.235, 0.1375], [-0.1, 0.1145], [0.0, 0.1145], [0.235, 0.1375]].forEach(([x, r], j) => { mesh(new THREE.CylinderGeometry(r, r, 0.052, 40, 1, true), mat({ f: cs[j], c: cs[j], r: 0.3, cc: 0.7, m: j === 3 ? 0.7 : 0 }), x, 0, 0, i).rotation.z = PI / 2; });
  for (const s of [-1, 1]) { mesh(cyl(0.018, 0.2, 12), steel(), s * 0.42, 0, 0, i).rotation.z = PI / 2; mesh(cyl(0.018, 0.14, 12), steel(), s * 0.515, -0.07, 0, i); }
  const sh = groundShadow(g, 1.4 * k, 0.6 * k, 0.5);
  return { group: g, half: 0.52 * k, height: 0.3 * k, wide: 0.16 * k, wireY: 0.05, update: (s) => sh(s.b) };
}

/* ---------- الثنائي والـLED ---------- */
// P ذهبي، N أزرق مثل الملزمة، الإلكترون كرة زرقاء بيها ناقص، الفجوة حلقة فارغة
const JL = 3.1, JH = 1.15, JD = 1.0, NCAR = 26;
const signs = () => { const S = new THREE.Shape(), a = 0.3; [[-a, 1], [a, 1], [a, a], [1, a], [1, -a], [a, -a], [a, -1], [-a, -1], [-a, -a], [-1, -a], [-1, a], [-a, a]].forEach((q, i) => (i ? S.lineTo(...q) : S.moveTo(...q))); return [new THREE.ShapeGeometry(S), new THREE.PlaneGeometry(2, 0.6)]; };
/* الوصلة PN مكبّرة فوق القطعة. a طرف P (الأنود) على اليسار، b طرف N على اليمين */
export function junction(parent, y0, light) {
  const g = new THREE.Group(); g.position.y = y0; g.visible = false; parent.add(g); const FR = { side: THREE.FrontSide, dw: false };
  const side = (s, f) => { const o = mesh(rbox(JL / 2 - 0.004, JH, JD, 0.05, 0.02), mat({ f, c: f, o: 0.3, fo: 0.34, r: 0.12, cc: 1, env: 0.8, ...FR }), s * JL / 4, 0, 0, g); o.castShadow = o.receiveShadow = false; o.renderOrder = 3; return o; }; side(-1, '#f59a14'); side(1, '#2f8fe8');
  const back = new THREE.Mesh(new THREE.PlaneGeometry(JL + 0.36, JH + 0.3), new THREE.MeshBasicMaterial({ color: 0x0b1f45, transparent: true, opacity: 0.88, side: THREE.DoubleSide, toneMapped: false })); back.position.set(0, 0, -JD / 2 - 0.05); back.renderOrder = 1; g.add(back);
  const con = steel(); for (const s of [-1, 1]) mesh(rbox(0.07, JH * 1.04, JD * 1.04, 0.03, 0.01), con, s * (JL / 2 + 0.035), 0, 0, g);
  const zm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), zone = new THREE.Mesh(new THREE.BoxGeometry(1, JH * 0.985, JD * 0.985), zm); zone.renderOrder = 2; g.add(zone);
  const beam = new THREE.MeshBasicMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.35, depthWrite: false }); const beams = new THREE.Group(); g.add(beams); for (const s of [-1, 1]) { const A = new V3(s * 0.22, -y0 + 0.3, 0), B = new V3(s * JL / 2, -JH / 2, 0), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, d.length(), 6), beam); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); beams.add(o); }
  const inst = (geo, m, n, o = 5) => { const q = new THREE.InstancedMesh(geo, m, n); q.frustumCulled = false; q.renderOrder = o; g.add(q); return q; }, flatM = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false, transparent: true });
  const [plus, minus] = signs(), eM = mat({ f: '#2f6fff', c: '#2f6fff', r: 0.22, cc: 1, env: 0.8, o: 1 }); eM.emissive = new THREE.Color(0x1f5cff); eM.emissiveIntensity = 0.35;
  const el = inst(new THREE.SphereGeometry(1, 16, 12), eM, NCAR), ho = inst(new THREE.TorusGeometry(1, 0.27, 10, 24), mat({ f: '#ffd27a', c: '#ffd27a', m: 0, r: 0.4, o: 1 }), NCAR), es = inst(minus, flatM(0xffffff), NCAR, 6), ip = inst(plus, flatM(0xe0301e), 24, 6), im = inst(minus, flatM(0x1f5fe0), 24, 6), disc = new THREE.CircleGeometry(1, 22), dp = inst(disc, flatM(0xffe3df), 24, 4), dm = inst(disc, flatM(0xdce8ff), 24, 4);
  const arr = flatM(0x12a08a), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 10).rotateZ(PI / 2), arr), head = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 18).rotateZ(PI / 2), arr); g.add(shaft, head); // سهم المجال من N إلى P
  const cur = new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: 0, toneMapped: false }), cs = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, JL * 0.62, 10).rotateZ(PI / 2), cur), ch = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 18).rotateZ(-PI / 2), cur); cs.position.set(-0.05, -JH / 2 - 0.2, JD / 2); ch.position.set(JL * 0.31, -JH / 2 - 0.2, JD / 2); g.add(cs, ch);
  const flash = [], pool = (n) => { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, ...ADD, color: light ?? 0xffd9a0, opacity: 0 })); s.renderOrder = 7; g.add(s); flash.push({ s, t: 9, v: new V3() }); } }; pool(light ? 34 : 12); let fi = 0;
  const car = Array.from({ length: NCAR * 2 }, (_, i) => ({ u: ((i % NCAR) + 0.5) / NCAR, y: (halton(i % NCAR + 1, 2) - 0.5) * JH * 0.8, z: (halton(i % NCAR + 1, 3) - 0.5) * JD * 0.78, p: rnd() * 6, m: 0, h: i >= NCAR })); car.forEach((c, i) => { c.u = halton(i % NCAR + 3, 5) * 0.96 + 0.02; });
  const P0 = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new V3(), S = new V3(), id = new THREE.Quaternion(), put = (o, i, x, y, z, s, q) => { M.compose(P.set(x, y, z), q, S.setScalar(max(1e-4, s))); o.setMatrixAt(i, M); }; let w = 0.6, k = 0, flow = 0, t0 = 0;
  const api = { group: g, beam: beams, y0, half: JL / 2, w: () => w, update(s) {
    k += ((s.dive ? 1 : 0) - k) * 0.12; g.visible = k > 0.01; if (!g.visible) { t0 = s.t; return; } const dt = clamp(s.t - t0, 0, 0.05); t0 = s.t; const Zm = s.zoom || 1, O = s.off; g.scale.setScalar(max(0.001, k * Zm)); g.position.set(O ? O.x * k : 0, lerp(y0 * 0.4, y0 + (Zm - 1) * 0.62, k), O ? O.z * k : 0);
    const aim = clamp(0.62 * s.dep, 0.12, 1.85); w += (aim - w) * 0.09; const i = max(0, s.i), f1 = i > 2e-5 ? clamp(0.25 + 0.2 * Math.log10(i / 2e-5), 0, 1) : 0; flow += (f1 - flow) * 0.12;
    zone.scale.x = w; g.getWorldQuaternion(Q).invert(); Q.multiply(s.camQ); P0.set(0, 0, 1).applyQuaternion(Q); let e = 0, h = 0;
    for (const c of car) {
      c.m += ((flow > 0.03 ? 1 : 0) - c.m) * 0.1; c.u += dt * flow * 0.62 * (0.7 + 0.6 * ((c.p * 7) % 1)); const sg = c.h ? -1 : 1, x0 = sg * JL / 2 * 0.97, x1 = lerp(sg * (w / 2 + 0.07), 0, c.m * smooth(0.02, 0.1, flow));
      if (c.u >= 1) { if (flow > 0.04 && !c.h) { const n = light ? 2 : 1; for (let q = 0; q < n; q++) { const F = flash[fi++ % flash.length]; F.t = 0; F.s.position.set(0, c.y, c.z); const a = rnd() * PI * 2; F.v.set(cos(a) * 0.55, 0.75 + rnd() * 0.7, sin(a) * 0.55).multiplyScalar(light ? 1.5 : 0); } } c.u -= 1; c.y = (rnd() - 0.5) * JH * 0.8; c.z = (rnd() - 0.5) * JD * 0.78; }
      const j = 0.028, x = lerp(x0, x1, c.u) + j * sin(s.t * 3.1 + c.p), y = c.y + j * sin(s.t * 2.7 + c.p * 2), z = c.z + j * cos(s.t * 2.3 + c.p * 3), gr = smooth(0, 0.05, c.u) * (flow > 0.03 ? 1 - smooth(0.97, 1, c.u) : 1); c.h ? put(ho, h++, x, y, z, 0.058 * gr, Q) : (put(es, e, x + P0.x * 0.066, y + P0.y * 0.066, z + P0.z * 0.066, 0.032 * gr, Q), put(el, e++, x, y, z, 0.062 * gr, id));
    }
    for (let n = 0; n < 24; n++) { const cx = 0.09 + 0.2 * (n % 4), cy = ((n >> 2) - 2.5) / 6 * JH * 0.92, r = 0.066 * smooth(cx - 0.02, cx + 0.07, w / 2), z = JD * 0.42; put(dp, n, cx, cy, z, r, Q); put(ip, n, cx, cy, z + 0.012, r * 0.6, Q); put(dm, n, -cx, cy, z, r, Q); put(im, n, -cx, cy, z + 0.012, r * 0.6, Q); }
    for (const o of [el, es, ho, ip, im, dp, dm]) o.instanceMatrix.needsUpdate = true;
    const L = max(0.12, w); shaft.scale.x = L * 0.8; head.position.set(-L / 2, JH / 2 + 0.13, JD * 0.3); shaft.position.set(0.03, JH / 2 + 0.13, JD * 0.3); shaft.visible = head.visible = w > 0.2; cur.opacity = clamp(flow * 1.6);
    for (const F of flash) { F.t += dt; const T = light ? 1.1 : 0.34, a = F.t < T ? 1 - F.t / T : 0; F.s.material.opacity = a * (light ? 1 : 0.9); F.s.visible = a > 0; F.s.position.addScaledVector(F.v, dt); F.s.scale.setScalar(light ? 0.2 + 0.1 * a : 0.5 * a + 0.05); }
  },
  labels: () => (k < 0.75 ? [] : [['P', new V3(-JL / 2 + 0.24, JH / 2 + 0.06, 0)], ['N', new V3(JL / 2 - 0.24, JH / 2 + 0.06, 0)], [flow > 0.05 ? (light ? 'إعادة التحام تولّد ضوء' : 'إعادة التحام') : 'منطقة الاستنزاف', new V3(0, JH / 2 + 0.24, 0)], ...(flow > 0.05 ? [['التيار الاصطلاحي', new V3(-0.75, -JH / 2 - 0.36, JD / 2)]] : [])]) }; return api;
}
function led({ d, reach = 9 }) { // شكله الحقيقي: جسم زجاجي بحافة، وسلكين، الأنود أطول والكاثود بيه الصفيحة الكبيرة
  const g = new THREE.Group(), k = 1.75, i = new THREE.Group(); i.scale.setScalar(k); g.add(i); const y = 0.2;
  const m = mat({ f: d.hex, c: d.hex, r: 0.07, o: 0.62, fo: 0.9, cc: 1, env: 1.2 }); m.emissive = new THREE.Color(d.glow); m.emissiveIntensity = 0;
  const pr = [[0, 0], [0.175, 0], [0.18, 0.008], [0.18, 0.035], [0.172, 0.045], [0.15, 0.047], [0.15, 0.27]]; for (let a = 0; a <= 12; a++) pr.push([0.15 * cos(a / 12 * PI / 2), 0.27 + 0.15 * sin(a / 12 * PI / 2)]); mesh(new THREE.LatheGeometry(pr.map((q) => new THREE.Vector2(max(0, q[0]), q[1])), 48), m, 0, y, 0, i).renderOrder = 3;
  const st = steel(), leg = (s) => { const c = new THREE.CatmullRomCurve3([new V3(s * 0.05, y + 0.06, 0), new V3(s * 0.05, y - 0.03, 0), new V3(s * 0.075, 0.09, 0), new V3(s * 0.16, 0.045, 0), new V3(s * 0.33, 0.042, 0)]); mesh(new THREE.TubeGeometry(c, 30, 0.014, 10), st, 0, 0, 0, i); }; leg(-1); leg(1);
  mesh(new THREE.BoxGeometry(0.018, 0.17, 0.03), st, -0.045, y + 0.13, 0, i); mesh(new THREE.BoxGeometry(0.05, 0.03, 0.03), st, -0.03, y + 0.21, 0, i); mesh(new THREE.BoxGeometry(0.03, 0.13, 0.03), st, 0.045, y + 0.11, 0, i); const cup = mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.05, 20, 1, true), st, 0.035, y + 0.195, 0, i); st.side = THREE.DoubleSide;
  const chip = new THREE.MeshBasicMaterial({ color: 0x555a66, toneMapped: false }); mesh(new THREE.BoxGeometry(0.026, 0.018, 0.026), chip, 0.035, y + 0.19, 0, i); const off = new THREE.Color(0x555a66), on = new THREE.Color(0xffffff).lerp(new THREE.Color(d.glow), 0.35);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: d.glow, ...ADD, opacity: 0 })); halo.position.y = y + 0.24; i.add(halo); const pl = new THREE.PointLight(d.glow, 0, 6, 1.6); pl.position.y = y + 0.5; i.add(pl);
  const sh = groundShadow(g, 0.9 * k, 0.6 * k), J = junction(g, (y + 0.42) * k + 0.92, d.glow);
  return { group: g, half: 0.33 * k, height: (y + 0.42) * k, wide: 0.19 * k, wireY: 0.07, J, update(s) { const q = Math.pow(clamp(max(0, s.i) / 0.02, 0, 1.5), 0.55); m.emissiveIntensity = q * 1.7; chip.color.copy(off).lerp(on, min(1, q)); halo.material.opacity = min(1, q); halo.scale.setScalar(0.35 + q * 1.25); pl.intensity = q * 1.7; sh(s.b); J.update(s); } };
}
function diode({ span = 0.8, reach = 9 }) {
  const g = new THREE.Group(), k = min(clamp(span * 1.4, 1.1, 1.6), max(0.8, reach / 0.5)), i = new THREE.Group(); i.scale.setScalar(k); i.position.y = 0.13 * k; g.add(i);
  mesh(cyl(0.1, 0.42, 32), mat({ f: '#3a3f4a', c: '#121316', r: 0.35, cc: 0.6 }), 0, 0, 0, i).rotation.z = PI / 2;
  mesh(cyl(0.1015, 0.07, 32), mat({ f: '#e8edf2', c: '#d9dcdf', m: 0.7, r: 0.3 }), 0.13, 0, 0, i).rotation.z = PI / 2; // الحلقة عند الكاثود
  for (const s of [-1, 1]) mesh(cyl(0.018, 0.24, 12), steel(), s * 0.32, 0, 0, i).rotation.z = PI / 2;
  const sh = groundShadow(g, 1.1 * k, 0.5 * k, 0.5), J = junction(g, 0.24 * k + 1.0);
  return { group: g, half: 0.42 * k, height: 0.24 * k, wide: 0.13 * k, wireY: 0.08, J, update: (s) => { sh(s.b); J.update(s); } };
}

/* ---------- الأميتر ---------- */
function ammeter() {
  const g = new THREE.Group(), w = 1.35, d = 1.12, h = 0.34; mesh(rbox(w, h, d, 0.12, 0.03), mat({ f: '#0f8a9d', c: '#0c7486', r: 0.3, cc: 0.8 }), 0, h / 2, 0, g);
  const face = canvasTex(540, 380, (c, W, H) => {
    c.fillStyle = '#fdfcf6'; c.fillRect(0, 0, W, H); c.translate(W / 2, H * 0.92); c.strokeStyle = c.fillStyle = '#13233d'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 250, PI * 1.22, PI * 1.78); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 34px Cairo, sans-serif';
    for (let i = 0; i <= 20; i++) { const a = PI * (1.22 + 0.56 * i / 20), l = i % 5 ? 18 : 34; c.beginPath(); c.moveTo(cos(a) * 250, sin(a) * 250); c.lineTo(cos(a) * (250 + l), sin(a) * (250 + l)); c.stroke(); if (i % 5 === 0) c.fillText(String(i * 5), cos(a) * 316, sin(a) * 316); } c.font = '800 74px Cairo, sans-serif'; c.fillText('mA', 0, -120);
  });
  const f = mesh(new THREE.PlaneGeometry(w * 0.88, d * 0.74), mat({ f: '#ffffff', c: '#ffffff', map: face, r: 0.35, cc: 0.6 }), 0, h + 0.004, -d * 0.08, g); f.rotation.x = -PI / 2; f.castShadow = false;
  const n = new THREE.Group(); n.position.set(0, h + 0.03, d * 0.23); g.add(n); mesh(new THREE.BoxGeometry(0.022, 0.012, 0.52), mat({ f: '#d8302a', c: '#d8302a', r: 0.4 }), 0, 0, -0.27, n); mesh(cyl(0.06, 0.05, 20), bakelite(), 0, 0, 0, n);
  const plate = mesh(rbox(w * 0.9, 0.05, 0.2, 0.05, 0.01), bakelite(), 0, h, d * 0.37, g); plate.castShadow = false; screw(g, -w * 0.38, h + 0.02, d * 0.37, 0.8); screw(g, w * 0.38, h + 0.02, d * 0.37, 0.8); const sh = groundShadow(g, w * 1.5, d * 1.5); let a = 0.88;
  return { group: g, half: w / 2, height: h + 0.1, wide: d / 2, wireY: 0.07, update(s) { const t = lerp(0.88, -0.88, clamp(s.i / 0.1, -0.03, 1.06)); a += (t - a) * 0.14; n.rotation.y = a; sh(s.b); } };
}
export const BUILD = { cell: battery, key: knife, res: resistor, led, diode, amp: ammeter };
export { TEX, mesh, cyl, rbox, screw, brass, copper, steel };
