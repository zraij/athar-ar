// خلية كلفانية بكأسين وجسر ملحي، مبنية بالكود. الأنود يسار والكاثود يمين مثل رسم الملزمة.
// كل خلية وصف (spec) بملف lessons.js: المعادن والأيونات والجهود، فنفس الملف يخدم صفحات ثانية.
import * as THREE from 'three';
const { PI, sin, cos, min, max, abs, floor, log, hypot } = Math, V3 = THREE.Vector3;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

// حبيبات عشوائية ناعمة لسطح المعدن
const grain = (x, y, z) => { const o = (x, y, z) => { const a = floor(x), b = floor(y), c = floor(z), u = smooth(0, 1, x - a), v = smooth(0, 1, y - b), w = smooth(0, 1, z - c), h = (i, j, k) => hash((a + i) * 1.7 + (b + j) * 13.3 + (c + k) * 37.9); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w); }; return 0.62 * o(x, y, z) + 0.38 * o(x * 2.3 + 7, y * 2.3 + 1, z * 2.3); };
/* ---------- أبعاد المجسم ---------- */
const XB = 1.8, R = 1.1, Y0 = -1.62, HB = 1.9, YL = -0.42, XE = XB + 0.42, XL = XB - 0.6, PW = 0.5, PT = 0.13, YT = 0.62, YP = -1.34, YM = 1.84, RM = 0.64;
export const SIZE = { w: 6.5, h: 4.5, cy: 0.38, base: Y0 - 0.14, depth: 2.9 };

/* ---------- الكيمياء: معادلة نيرنست مثل الملزمة ---------- */
export function solve(spec, s) {
  const ox = s.cA + s.cC * s.x, red = s.cC * (1 - s.x), Q = ox / red, E0 = spec.anode.Eox + spec.cathode.Ered, on = s.bridge && s.wire, E = E0 - 0.026 / spec.n * log(Q);
  return { ox, red, Q, E0, on, E: on ? E : 0, Enernst: E, dG: -spec.n * 96500 * E / 1000 };
}

/* ---------- كتابة الصيغ على القماش: _ سفلي و ^ علوي ---------- */
function chem(g, str, x, y, size, color, align = 'center') {
  const t = [...str.matchAll(/([_^])(\{[^}]*\}|.)|[^_^]+/g)].map((m) => (m[1] ? [m[1], m[2].replace(/[{}]/g, '')] : ['', m[0]])), F = (k) => `800 ${k ? size * 0.62 : size}px Cairo, sans-serif`; g.direction = 'ltr'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = color;
  let w = 0; for (const [k, v] of t) { g.font = F(k); w += g.measureText(v).width; } let p = align === 'center' ? x - w / 2 : x; for (const [k, v] of t) { g.font = F(k); g.fillText(v, p, y + (k === '_' ? size * 0.2 : k === '^' ? -size * 0.38 : 0)); p += g.measureText(v).width; } return w;
}
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// كرة أيون مرسومة جاهزة حتى تبقى واضحة وخفيفة على الموبايل
const ball = (col, label, ink = '#fff', k = 0.4) => canvas(160, 160, (g, w) => {
  const c = new THREE.Color(col), q = (f, l) => '#' + c.clone().lerp(new THREE.Color(l), f).getHexString(), r = g.createRadialGradient(w * 0.36, w * 0.3, w * 0.04, w * 0.5, w * 0.5, w * 0.5); r.addColorStop(0, q(0.7, '#ffffff')); r.addColorStop(0.3, q(0.22, '#ffffff')); r.addColorStop(0.72, q(0, '#000')); r.addColorStop(1, q(0.45, '#000000'));
  g.fillStyle = r; g.beginPath(); g.arc(w / 2, w / 2, w * 0.475, 0, PI * 2); g.fill(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4; chem(g, label, w / 2, w * (0.5 + k * 0.36), w * k, ink);
});
class Swarm { // مجموعة كرات تواجه الكاميرا دائماً
  constructor(root, n, tex, size) { const m = this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.35, transparent: true, toneMapped: false }), n); m.frustumCulled = false; m.renderOrder = 5; m.count = 0; root.add(m); this.max = n; this.s = size; this.M = new THREE.Matrix4(); this.P = new V3(); this.S = new V3(); }
  begin(q) { this.q = q; this.n = 0; } put(x, y, z, k = 1) { if (k < 0.02 || this.n >= this.max) return; this.M.compose(this.P.set(x, y, z), this.q, this.S.setScalar(this.s * k)); this.m.setMatrixAt(this.n++, this.M); } end() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; }
}

/* ---------- مواد ---------- */
function glass(op = 0.05, tint = '#dbeeff') { // حواف الزجاج أوضح من وجهه، واللمعة تبقى كاملة
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', 'float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6); vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; diffuseColor.a = clamp(opacity + fr * 0.42 + smoothstep(0.35, 1.2, max(sp.r, max(sp.g, sp.b))) * 0.6, 0.0, 0.92);\n#include <output_fragment>'); }; return m;
}
const liquid = () => new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.08, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 0.5, clearcoat: 0.6 });
let BR; const brushed = () => (BR ||= (() => { const t = canvas(256, 256, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1100; i++) { const v = 105 + hash(i) * 110 | 0; g.fillStyle = `rgba(${v},${v},${v},.3)`; g.fillRect(hash(i + 0.3) * w, hash(i + 0.6) * h - 60, 1, 50 + hash(i + 0.9) * 150); } }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, ...o });
function rbox(w, h, d, r = 0.05, b = 0.02) { const s = new THREE.Shape(), a = w / 2 - b, c = h / 2 - b; r = min(r, a, c); s.moveTo(-a + r, -c); s.lineTo(a - r, -c); s.quadraticCurveTo(a, -c, a, -c + r); s.lineTo(a, c - r); s.quadraticCurveTo(a, c, a - r, c); s.lineTo(-a + r, c); s.quadraticCurveTo(-a, c, -a, c - r); s.lineTo(-a, -c + r); s.quadraticCurveTo(-a, -c, -a + r, -c); const g = new THREE.ExtrudeGeometry(s, { depth: max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2 + b); return g; }
// منحنى بزوايا مدوّرة
function soft(pts, r) { const P = pts.map((q) => new V3(...q)), c = new THREE.CurvePath(); let a = P[0]; for (let i = 1; i < P.length - 1; i++) { const u = P[i].clone().sub(P[i - 1]).normalize(), v = P[i + 1].clone().sub(P[i]).normalize(), s = P[i].clone().addScaledVector(u, -r), e = P[i].clone().addScaledVector(v, r); c.add(new THREE.LineCurve3(a, s)); c.add(new THREE.QuadraticBezierCurve3(s, P[i].clone(), e)); a = e; } c.add(new THREE.LineCurve3(a, P[P.length - 1])); return c; }

/* ================= المجسم ================= */
export class Galvanic {
  constructor(spec) {
    this.spec = spec; this.root = new THREE.Group(); this.picks = []; this.glow = {}; this.flow = 40; this.lift = 0; this.cut = 0; this.needle = 0; this.shown = ''; this.etched = -1; this.q = new THREE.Quaternion(); this.qi = new THREE.Quaternion(); this.sol = {};
    this.board(); this.beaker('anode', -1); this.beaker('cathode', 1); this.plate('anode', -1); this.plate('cathode', 1); this.meter(); this.bridge(); this.wires(); this.ions(); this.sync({ cA: 1, cC: 1, x: 0 });
  }
  add(part, geo, mat, x = 0, y = 0, z = 0, parent = this.root, order) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.part = part; if (order != null) m.renderOrder = order; parent.add(m); if (part) { this.picks.push(m); if (mat.emissive) (this.glow[part] ||= new Set()).add(mat); } return m; }
  board() {
    this.add(null, rbox(6.5, 2.9, 0.12, 0.3, 0.03).rotateX(-PI / 2), std('#b4c4d6', { roughness: 0.55 }), 0, Y0 - 0.08, 0); this.add(null, rbox(6.58, 2.98, 0.05, 0.33, 0.015).rotateX(-PI / 2), std('#123e8a', { roughness: 0.4 }), 0, Y0 - 0.125, 0);
    const t = canvas(256, 128, (g, w, h) => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.62, 'rgba(0,0,0,.34)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.translate(w / 2, h / 2); g.scale(w / 2, h / 2); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); });
    this.shadow = this.add(null, new THREE.PlaneGeometry(8.2, 4.5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.55 }), 0.05, Y0 - 0.16, 0.06, this.root, -2);
    const d = canvas(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(20,40,70,.5)'); r.addColorStop(0.7, 'rgba(20,40,70,.3)'); r.addColorStop(1, 'rgba(20,40,70,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }); for (const s of [-1, 1]) this.add(null, new THREE.PlaneGeometry(2.75, 2.75).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: d, transparent: true, depthWrite: false }), s * XB, Y0 - 0.012, 0.03, this.root, -1);
  }
  beaker(side, s) {
    const r = [[0, 0], [R - 0.14, 0], [R - 0.04, 0.03], [R, 0.13], [R, HB - 0.1], [R + 0.03, HB - 0.04], [R + 0.08, HB], [R + 0.05, HB + 0.02], [R - 0.03, HB - 0.05], [R - 0.05, HB - 0.12], [R - 0.05, 0.16], [R - 0.12, 0.075], [0, 0.07]].map((q) => new THREE.Vector2(...q)), g = new THREE.Group(); g.position.set(s * XB, Y0, 0); this.root.add(g); const part = side === 'anode' ? 'solA' : 'solC';
    this.add(part, new THREE.LatheGeometry(r, 72), glass(), 0, 0, 0, g, 6);
    const h = YL - Y0 - 0.075, m = liquid(), top = liquid(); this.add(part, new THREE.CylinderGeometry(R - 0.055, R - 0.1, h, 64, 1, true), m, 0, 0.075 + h / 2, 0, g, 3); this.add(part, new THREE.CircleGeometry(R - 0.055, 64).rotateX(-PI / 2), top, 0, 0.075 + h, 0, g, 4); this.add(null, new THREE.TorusGeometry(R - 0.065, 0.012, 8, 72).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55, depthWrite: false }), 0, 0.075 + h, 0, g, 4); this.add(null, new THREE.CircleGeometry(R - 0.12, 48).rotateX(-PI / 2), m, 0, 0.085, 0, g, 2);
    // ملصق المحلول وتدريجات الكأس
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const A = 1.9; this.add(null, new THREE.CylinderGeometry(R + 0.006, R + 0.006, 1.55, 48, 1, true, -A / 2, A), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), 0, 0.9, 0, g, 7); this.sol[side] = { m, top, c, t };
  }
  sticker(side, conc) {
    const o = this.sol[side], g = o.c.getContext('2d'), e = this.spec[side], k = conc.toFixed(3); if (o.k === k) return; o.k = k; g.clearRect(0, 0, 1024, 768); g.strokeStyle = 'rgba(255,255,255,.85)'; g.fillStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const y = 560 - i * 56; g.beginPath(); g.moveTo(884, y); g.lineTo(i % 2 ? 930 : 964, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.93)'; g.beginPath(); g.roundRect(300, 566, 424, 160, 26); g.fill(); g.strokeStyle = '#123e8a'; g.lineWidth = 7; g.stroke(); const w = chem(g, e.salt, 0, -999, 76, '#0f2f4c', 'left'), f = conc >= 1 ? +conc.toFixed(2) : conc >= 0.1 ? +conc.toFixed(2) : +conc.toPrecision(1), v = `${f} M`; g.font = '800 62px Cairo, sans-serif'; const w2 = g.measureText(v).width, k2 = min(1, 392 / (w + 22 + w2)); g.save(); g.translate(512, 672); g.scale(k2, 1); chem(g, e.salt, -(w + 22 + w2) / 2, 0, 76, '#0f2f4c', 'left'); g.font = '800 62px Cairo, sans-serif'; g.fillStyle = '#b25f00'; g.textAlign = 'left'; g.direction = 'ltr'; g.fillText(v, -(w + 22 + w2) / 2 + w + 22, 0); g.restore(); o.t.needsUpdate = true;
  }
  plate(side, s) {
    const e = this.spec[side], m = std(e.color, { metalness: 0.9, roughness: e.rough, envMapIntensity: 1.25, bumpMap: brushed(), bumpScale: 0.004 }), wet = std(e.color, { metalness: 0.78, roughness: e.rough + 0.12, envMapIntensity: 1.1, bumpMap: brushed(), bumpScale: 0.006 }), x = s * XE, hs = YL - YP; this.add(side, rbox(PW, YT - YL + 0.02, PT, 0.03), m, x, (YT + YL) / 2, 0); const g = new THREE.BoxGeometry(PW, hs, PT, 22, 44, 5); g.userData.b = g.attributes.position.array.slice(); this.add(side, g, wet, x, (YL + YP) / 2, 0); this[side] = { g, wet, x, hs, c0: new THREE.Color(e.color), c1: new THREE.Color(e.worn) };
    const t = canvas(256, 200, (q, w, h) => { chem(q, e.sym, w / 2, h * 0.62, 120, '#fff'); q.globalAlpha = 0.95; }); this.add(null, new THREE.PlaneGeometry(0.44, 0.34), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), x, 0.17, PT / 2 + 0.006, this.root, 1);
  }
  etch(x) { // الأنود يتآكل والكاثود يتراكم عليه المعدن
    if (abs(x - this.etched) < 0.004) return; this.etched = x; for (const side of ['anode', 'cathode']) { const o = this[side], P = o.g.attributes.position, b = o.g.userData.b, an = side === 'anode'; for (let i = 0; i < P.count; i++) { const X = b[i * 3], Y = b[i * 3 + 1], Z = b[i * 3 + 2], n = grain(X * 9 + 3, Y * 7 + 5, Z * 9 + (an ? 0 : 40)), d = smooth(0, 0.12, o.hs / 2 - Y), k = an ? 1 - x * d * (0.3 + 0.5 * n) : 1 + x * d * (0.14 + 0.2 * n), kz = an ? 1 - x * d * (0.45 + 0.42 * n) : 1 + x * d * (0.9 + 1.5 * n); P.setXYZ(i, X * k, Y + (an ? x * d * (Y < -o.hs / 2 + 0.01 ? 0.12 + 0.1 * n : 0) : -(Y < -o.hs / 2 + 0.01 ? x * 0.05 * n : 0)), Z * kz); } P.needsUpdate = true; o.g.computeVertexNormals(); o.wet.color.copy(o.c0).lerp(o.c1, smooth(0, 0.5, x)); o.wet.roughness = lerp(this.spec[side].rough + 0.12, 0.8, x); }
  }
  meter() {
    const G = this.mg = new THREE.Group(); G.position.set(0, YM, -0.1); this.root.add(G); const dark = std('#123e8a', { roughness: 0.35, metalness: 0.25 }), steel = std('#d5dde6', { roughness: 0.22, metalness: 0.95 }); this.add('meter', new THREE.CylinderGeometry(RM, RM, 0.3, 64).rotateX(PI / 2), dark, 0, 0, 0, G); this.add('meter', new THREE.TorusGeometry(RM - 0.02, 0.05, 16, 72), steel, 0, 0, 0.15, G);
    this.add('meter', new THREE.CylinderGeometry(0.05, 0.05, YM - Y0 - 0.1, 20), steel, 0, (Y0 - YM) / 2 - 0.1, -0.3, G); this.add('meter', rbox(0.3, 0.5, 0.24, 0.05), dark, 0, -0.3, -0.24, G); this.add(null, new THREE.CylinderGeometry(0.26, 0.3, 0.07, 32), steel, 0, Y0 - YM + 0.03, -0.3, G);
    const c = document.createElement('canvas'); c.width = c.height = 640; this.dial = { c, t: new THREE.CanvasTexture(c) }; this.dial.t.colorSpace = THREE.SRGBColorSpace; this.dial.t.anisotropy = 8; this.add('meter', new THREE.CircleGeometry(RM - 0.055, 64), new THREE.MeshBasicMaterial({ map: this.dial.t, toneMapped: false }), 0, 0, 0.156, G); this.ndl = new THREE.Group(); this.ndl.position.set(0, -0.07, 0.17); G.add(this.ndl); this.add(null, new THREE.BoxGeometry(0.022, 0.4, 0.012), std('#d0281e', { emissive: '#6a0f08' }), 0, 0.2, 0, this.ndl); this.add(null, new THREE.CylinderGeometry(0.045, 0.045, 0.03, 24).rotateX(PI / 2), steel, 0, 0, 0.004, this.ndl); this.face('1.10');
    for (const s of [-1, 1]) this.add('meter', new THREE.CylinderGeometry(0.07, 0.07, 0.14, 24).rotateZ(PI / 2), std(s < 0 ? '#1b2530' : '#c62f2f', { roughness: 0.35 }), s * (RM + 0.05), 0, 0, G);
  }
  face(txt) {
    if (txt === this.shown) return; this.shown = txt; const g = this.dial.c.getContext('2d'), w = 640, cx = w / 2, cy = w / 2 + 35; g.fillStyle = '#fdfefe'; g.fillRect(0, 0, w, w); g.lineCap = 'butt'; for (let i = 0; i <= 15; i++) { const a = PI * 0.8 - i / 15 * PI * 0.6 + 0, big = i % 5 === 0, r1 = 250, r0 = big ? 200 : 222; g.strokeStyle = '#123e8a'; g.lineWidth = big ? 9 : 5; g.beginPath(); g.moveTo(cx + cos(a) * r0, cy - sin(a) * r0); g.lineTo(cx + cos(a) * r1, cy - sin(a) * r1); g.stroke(); if (big) { g.font = '800 46px Cairo, sans-serif'; g.fillStyle = '#0f2f4c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText((i / 10).toFixed(1).replace('.0', ''), cx + cos(a) * 164, cy - sin(a) * 164); } }
    g.fillStyle = '#0f2f4c'; g.beginPath(); g.roundRect(cx - 152, 436, 304, 118, 22); g.fill(); g.fillStyle = txt === '0.00' ? '#ff9a8a' : '#9dffb8'; g.font = '800 88px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(`${txt} V`, cx, 502); this.dial.t.needsUpdate = true;
  }
  bridge() {
    const G = this.bg = new THREE.Group(); this.root.add(G); const y = 0.94, b = -0.98, c = this.bc = soft([[-XL, b, 0], [-XL, y, 0], [XL, y, 0], [XL, b, 0]], 0.42); this.bl = c.getLength(); this.add('bridge', new THREE.TubeGeometry(c, 160, 0.125, 20), new THREE.MeshPhysicalMaterial({ color: '#bfe0f5', transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.2 }), 0, 0, 0, G, 1); this.add('bridge', new THREE.TubeGeometry(c, 160, 0.175, 28), glass(0.06), 0, 0, 0, G, 2); for (const s of [-1, 1]) this.add('bridge', new THREE.CylinderGeometry(0.155, 0.17, 0.12, 24), std('#f7f4ec', { roughness: 0.95 }), s * XL, b + 0.02, 0, G);
  }
  wires() {
    this.wl = new THREE.Group(); this.wr = new THREE.Group(); this.root.add(this.wl, this.wr); const z = 0, mk = (s, G, col) => { const c = soft([[s * XE, YT + 0.12, z], [s * XE, YM, z], [s * (RM + 0.1), YM, -0.1]], 0.34); this.add('wire', new THREE.TubeGeometry(c, 90, 0.042, 14), std(col, { roughness: 0.4 }), 0, 0, 0, G); this.add('wire', rbox(0.2, 0.3, 0.24, 0.05), std(col, { roughness: 0.4 }), s * XE, YT + 0.06, 0, G); this.add(null, rbox(0.15, 0.14, 0.27, 0.03), std('#d5dde6', { roughness: 0.25, metalness: 0.95 }), s * XE, YT - 0.1, 0, G); return c; }; this.cl = mk(-1, this.wl, '#1b2530'); this.cr = mk(1, this.wr, '#c62f2f'); this.ll = this.cl.getLength(); this.lr = this.cr.getLength();
  }
  ions() {
    const a = this.spec.anode, c = this.spec.cathode, K = this.spec.bridge, S = (n, col, l, z, ink, k) => new Swarm(this.root, n, ball(col, l, ink, k), z); this.sw = { e: S(70, '#1f63ff', 'e^−', 0.17, '#fff', 0.52), A: S(46, a.ionColor, a.ion, 0.23, '#fff', 0.38), C: S(46, c.ionColor, c.ion, 0.23, '#fff', 0.38), a: S(6, a.atomColor, a.sym, 0.23, '#fff', 0.44), c: S(8, c.atomColor, c.sym, 0.23, '#fff', 0.44), k: S(16, K.cationColor, K.cation, 0.19, '#fff', 0.44), n: S(16, K.anionColor, K.anion, 0.22, '#fff', 0.34), s: S(20, '#c9a400', this.spec.spectator, 0.22, '#fff', 0.34) }; this.spot = (k, s) => { const r = Math.sqrt(hash(k * 3.1)) * (R - 0.3), t = hash(k * 7.7 + 2) * PI * 2; return [s * XB + r * cos(t), lerp(Y0 + 0.28, YL - 0.16, hash(k * 5.3 + 1)), r * sin(t)]; };
  }

  /* ---------- تحديث الحالة والحركة ---------- */
  sync(s) {
    const c = solve(this.spec, { bridge: true, wire: true, ...s }); for (const [side, k] of [['anode', c.ox], ['cathode', c.red]]) { const e = this.spec[side], o = this.sol[side], f = clamp((Math.log10(max(k, 1e-4)) + 3.2) / 3.2), g = Math.pow(f, 1.5); o.m.color.set(e.solColor); o.top.color.set(e.solColor).lerp(new THREE.Color('#ffffff'), 0.12); o.m.opacity = lerp(0.1, e.solOpacity, g); o.top.opacity = lerp(0.12, e.solOpacity * 0.9, g); this.sticker(side, k); } this.etch(s.x); return c;
  }
  draw(S, time, dt, cam, focus) {
    const c = this.sync(S), rate = c.on ? clamp(c.E / c.E0, 0, 1.3) : 0; this.flow += dt * rate; this.lift += ((S.bridge ? 0 : 1) - this.lift) * min(1, dt * 4); this.cut += ((S.wire ? 0 : 1) - this.cut) * min(1, dt * 5); this.needle += (c.E - this.needle) * min(1, dt * 5); if (abs(c.E - this.needle) < 0.004) this.needle = c.E;
    this.bg.position.set(0, this.lift * 1.36, this.lift * -1.25); this.wr.position.set(this.cut * 0.34, this.cut * 0.3, this.cut * 0.18); this.face(max(0, this.needle).toFixed(2)); this.ndl.rotation.z = (0.5 - clamp(this.needle / 1.5)) * PI * 0.6;
    for (const k in this.glow) for (const m of this.glow[k]) { const on = focus?.includes(k); m.emissive.set(on ? '#a9d4ff' : '#000'); m.emissiveIntensity = on ? 0.16 + 0.12 * sin(time * 5) : 0; }
    this.root.getWorldQuaternion(this.qi).invert(); cam.getWorldQuaternion(this.q).premultiply(this.qi); const w = this.sw, f = this.flow, P = new V3(); for (const k in w) w[k].begin(this.q);
    // أيونات سابحة بالمحلول، عددها يتبع التركيز
    const num = (k) => Math.round(lerp(1, 9, clamp((Math.log10(max(k, 1e-4)) + 3) / 3.3))), wander = (sw, k, s, z) => { const [x, y, zz] = this.spot(k, s); sw.put(x + 0.07 * sin(time * 0.7 + k), y + 0.05 * sin(time * 0.9 + k * 2), zz + 0.07 * cos(time * 0.6 + k), z); }; for (let i = 0; i < num(c.ox); i++) wander(w.A, 11 + i, -1, 0.9); for (let i = 0; i < num(c.red); i++) wander(w.C, 61 + i, 1, 0.9); for (let i = 0; i < 4; i++) { wander(w.s, 131 + i, -1, 0.9); wander(w.s, 171 + i, 1, 0.9); }
    // كل حدث: ذرة تفقد إلكترونين ← سلك ← أيون يكتسبهما
    const T = 1.15, v = 1.15, up = YT + 0.12, sA = (j) => [-XE + (hash(j) - 0.5) * PW * 0.62 * (1 - 0.4 * S.x), lerp(YP + 0.14, YL - 0.14, hash(j + 0.37)), PT / 2 * (1 - 0.55 * S.x) + 0.05], sC = (j) => [XE + (hash(j + 9) - 0.5) * PW * 0.72, lerp(YP + 0.14, YL - 0.14, hash(j + 4.2)), PT / 2 * (1 + 1.6 * S.x) + 0.06];
    const Lp = (j) => { const a = sA(j), b = sC(j); return [up - a[1], this.ll, 2 * RM + 0.2, this.lr, up - b[1]]; }, span = 11.6 / v; for (let j = floor((f - span - 3) / T); j * T < f + 1; j++) {
      const t = f - j * T, a = sA(j), b = sC(j), L = Lp(j), tot = L[0] + L[1] + L[2] + L[3] + L[4], arr = tot / v; if (t > -0.7 && t < 0) w.a.put(a[0], a[1], a[2] + 0.02, smooth(-0.7, -0.2, t)); if (t >= 0 && t < 4.6) { const q = this.spot(j % 97 + 300, -1), k = smooth(0, 4.2, t), m = 1 - Math.pow(1 - clamp(t / 4.4), 2); w.A.put(lerp(a[0], q[0], m), lerp(a[1], q[1], k), lerp(a[2], max(q[2], 0.1), m), 1 - smooth(3.7, 4.6, t)); }
      for (const o of [0, 1]) { let d = t * v - o * 0.21; if (d < 0 || d > tot) continue; const side = (o - 0.5) * 0.12; if (d < L[0]) { const k = d / L[0]; w.e.put(lerp(a[0], -XE, k) + side * (1 - k), a[1] + d, lerp(a[2], 0.16, smooth(0.75, 1, k)) + 0.02); continue; } d -= L[0]; if (d < L[1]) { this.cl.getPointAt(d / L[1], P); w.e.put(P.x, P.y, P.z + 0.05); continue; } d -= L[1]; if (d < L[2]) continue; d -= L[2]; if (d < L[3]) { this.cr.getPointAt(1 - d / L[3], P); w.e.put(P.x, P.y, P.z + 0.05, 1 - this.cut * 1.4); continue; } d -= L[3]; const k = d / L[4]; w.e.put(lerp(XE, b[0], k) + side * k, up - d, lerp(0.16, b[2], smooth(0, 0.25, k)) + 0.02); }
      const u = t - arr; if (u > -3.4 && u < 0) { const q = this.spot(j % 89 + 500, 1), k = smooth(-3.4, 0, u); w.C.put(lerp(q[0], b[0], k), lerp(q[1], b[1], k), lerp(max(q[2], 0.1), b[2], k), smooth(-3.4, -2.8, u)); } if (u >= 0 && u < 2.6) w.c.put(b[0], b[1], b[2], 1 - smooth(1.6, 2.6, u));
    }
    // الجسر: الموجبة للكاثود والسالبة للأنود
    if (this.lift < 0.5) { const N = 7, L = this.bl; for (let i = 0; i < N; i++) { for (const [sw, dir, o] of [[w.k, 1, 0], [w.n, -1, 0.5]]) { const s = ((i + o) / N + f * 0.045) % 1, g = lerp(0.1, 1.13, s), k = smooth(0.1, 0.2, g) * (1 - smooth(1.05, 1.13, g)), q = min(1, g), p = dir > 0 ? q : 1 - q; this.bc.getPointAt(clamp(p), P); const ex = max(0, g - 1) * 3.4; sw.put(P.x + dir * ex * 0.5, P.y - ex * 0.35, P.z + (dir > 0 ? 0.045 : -0.045) + ex * 0.5, k * (ex ? 1 : 0.92)); } } }
    for (const k in w) w[k].end(); return c;
  }
  // مواقع الأسماء: [النقطة، النص، الاتجاه: فوق -1، جوه 1، بمكانها 0]
  labels(S, step) {
    const s = this.spec, A = [[-XE, YM + 0.02, 0], s.anode.tag, -1], C = [[XE, YM + 0.02, 0], s.cathode.tag, -1], B = [[0, 0.94 - 0.18, 0], s.bridge.tag, 1], W = [[-1.35, YM - 0.02, 0], 'السلك الخارجي', -1], M = [[0, YM + RM, 0], 'الفولتميتر', -1], bt = Y0 - 0.16;
    if (!S.bridge) return [A, C, [[-XB, bt, 1.3], 'زيادة شحنة موجبة (+)', 1], [[XB, bt, 1.3], 'زيادة شحنة سالبة (−)', 1]]; if (!S.wire) return [A, C, B, [[XE + this.cut * 0.34, YT - 0.05 + this.cut * 0.3, 0.1], 'السلك مفصول', 1]];
    if (step === 0) return [[[-XE, YT + 0.2, 0], s.anode.tag, -1]]; if (step === 1) return [A, C, W, M]; if (step === 2) return [[[XE, YT + 0.2, 0], s.cathode.tag, -1]]; if (step === 3) return [B, [[-XL, -1.0, 0.2], `${s.bridge.anionHtml} إلى الأنود`, 1], [[XL, -1.0, 0.2], `${s.bridge.cationHtml} إلى الكاثود`, 1]]; return S.compact ? [A, C, B] : [A, C, M, W, B];
  }
}
export const FOCUS = [{ p: [-XE + 0.25, -0.72, 0], z: 2.15, parts: ['anode'] }, { p: [0, 1.25, 0], z: 1.18, parts: ['wire'] }, { p: [XE - 0.25, -0.72, 0], z: 2.15, parts: ['cathode'] }, { p: [0, 0.1, 0], z: 1.3, parts: ['bridge'] }, { p: [0, SIZE.cy, 0], z: 1, parts: [] }];
