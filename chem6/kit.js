// أدوات مشتركة لكل المجسمات: خامات، زجاج، كرات الأيونات، أشكال جاهزة، والصنف الأساسي
import * as THREE from 'three';
const { PI, sin, cos, min, max, abs, floor, log, hypot } = Math, V3 = THREE.Vector3;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

// حبيبات عشوائية ناعمة لسطح المعدن
export const grain = (x, y, z) => { const o = (x, y, z) => { const a = floor(x), b = floor(y), c = floor(z), u = smooth(0, 1, x - a), v = smooth(0, 1, y - b), w = smooth(0, 1, z - c), h = (i, j, k) => hash((a + i) * 1.7 + (b + j) * 13.3 + (c + k) * 37.9); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w); }; return 0.62 * o(x, y, z) + 0.38 * o(x * 2.3 + 7, y * 2.3 + 1, z * 2.3); };
/* ---------- كتابة الصيغ على القماش: _ سفلي و ^ علوي ---------- */
export function chem(g, str, x, y, size, color, align = 'center') {
  const t = [...str.matchAll(/([_^])(\{[^}]*\}|.)|[^_^]+/g)].map((m) => (m[1] ? [m[1], m[2].replace(/[{}]/g, '')] : ['', m[0]])), F = (k) => `800 ${k ? size * 0.62 : size}px Cairo, sans-serif`; g.direction = 'ltr'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = color;
  let w = 0; for (const [k, v] of t) { g.font = F(k); w += g.measureText(v).width; } let p = align === 'center' ? x - w / 2 : x; for (const [k, v] of t) { g.font = F(k); g.fillText(v, p, y + (k === '_' ? size * 0.2 : k === '^' ? -size * 0.38 : 0)); p += g.measureText(v).width; } return w;
}
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// كرة أيون مرسومة جاهزة حتى تبقى واضحة وخفيفة على الموبايل
export const ball = (col, label, ink = '#fff', k = 0.4) => canvas(160, 160, (g, w) => {
  const c = new THREE.Color(col), q = (f, l) => '#' + c.clone().lerp(new THREE.Color(l), f).getHexString(), r = g.createRadialGradient(w * 0.36, w * 0.3, w * 0.04, w * 0.5, w * 0.5, w * 0.5); r.addColorStop(0, q(0.7, '#ffffff')); r.addColorStop(0.3, q(0.22, '#ffffff')); r.addColorStop(0.72, q(0, '#000')); r.addColorStop(1, q(0.45, '#000000'));
  g.fillStyle = r; g.beginPath(); g.arc(w / 2, w / 2, w * 0.475, 0, PI * 2); g.fill(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4; chem(g, label, w / 2, w * (0.5 + k * 0.36), w * k, ink);
});
export class Swarm { // مجموعة كرات تواجه الكاميرا دائماً
  constructor(root, n, tex, size) { const m = this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.35, transparent: true, toneMapped: false }), n); m.frustumCulled = false; m.renderOrder = 5; m.count = 0; root.add(m); this.max = n; this.s = size; this.M = new THREE.Matrix4(); this.P = new V3(); this.S = new V3(); }
  begin(q) { this.q = q; this.n = 0; } put(x, y, z, k = 1) { if (k < 0.02 || this.n >= this.max) return; this.M.compose(this.P.set(x, y, z), this.q, this.S.setScalar(this.s * k)); this.m.setMatrixAt(this.n++, this.M); } end() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; }
}

/* ---------- مواد ---------- */
export function glass(op = 0.05, tint = '#dbeeff') { // حواف الزجاج أوضح من وجهه، واللمعة تبقى كاملة
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', 'float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6); vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; diffuseColor.a = clamp(opacity + fr * 0.42 + smoothstep(0.35, 1.2, max(sp.r, max(sp.g, sp.b))) * 0.6, 0.0, 0.92);\n#include <output_fragment>'); }; return m;
}
export const liquid = () => new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.08, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 0.5, clearcoat: 0.6 });
let BR;
export const brushed = () => (BR ||= (() => { const t = canvas(256, 256, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1100; i++) { const v = 105 + hash(i) * 110 | 0; g.fillStyle = `rgba(${v},${v},${v},.3)`; g.fillRect(hash(i + 0.3) * w, hash(i + 0.6) * h - 60, 1, 50 + hash(i + 0.9) * 150); } }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, ...o });
export function rbox(w, h, d, r = 0.05, b = 0.02) { const s = new THREE.Shape(), a = w / 2 - b, c = h / 2 - b; r = min(r, a, c); s.moveTo(-a + r, -c); s.lineTo(a - r, -c); s.quadraticCurveTo(a, -c, a, -c + r); s.lineTo(a, c - r); s.quadraticCurveTo(a, c, a - r, c); s.lineTo(-a + r, c); s.quadraticCurveTo(-a, c, -a, c - r); s.lineTo(-a, -c + r); s.quadraticCurveTo(-a, -c, -a + r, -c); const g = new THREE.ExtrudeGeometry(s, { depth: max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2 + b); return g; }
// منحنى بزوايا مدوّرة
export function soft(pts, r) { const P = pts.map((q) => new V3(...q)), c = new THREE.CurvePath(); let a = P[0]; for (let i = 1; i < P.length - 1; i++) { const u = P[i].clone().sub(P[i - 1]).normalize(), v = P[i + 1].clone().sub(P[i]).normalize(), s = P[i].clone().addScaledVector(u, -r), e = P[i].clone().addScaledVector(v, r); c.add(new THREE.LineCurve3(a, s)); c.add(new THREE.QuadraticBezierCurve3(s, P[i].clone(), e)); a = e; } c.add(new THREE.LineCurve3(a, P[P.length - 1])); return c; }


export const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
export const V = (x, y, z) => new V3(x, y, z);
export const lathe = (pts, n = 64, a = 0, b = PI * 2) => new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), n, a, b);
const blob = (c0, c1) => canvas(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, c0); r.addColorStop(0.62, c1); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

/* ---------- الصنف الأساسي ---------- */
export class Base {
  constructor() { this.root = new THREE.Group(); this.picks = []; this.glow = {}; this.q = new THREE.Quaternion(); this.qi = new THREE.Quaternion(); this.sw = {}; this.P = new V3(); }
  add(part, geo, mat, x = 0, y = 0, z = 0, parent = this.root, order) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.part = part; if (order != null) m.renderOrder = order; parent.add(m); if (part) { this.picks.push(m); if (mat.emissive) (this.glow[part] ||= new Set()).add(mat); } return m; }
  group(x = 0, y = 0, z = 0, parent = this.root) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  // لوح أبيض بحافة زرقاء وظل تحته
  board(w, d, y) { this.add(null, rbox(w, d, 0.12, 0.3, 0.03).rotateX(-PI / 2), std('#b4c4d6', { roughness: 0.55 }), 0, y - 0.08, 0); this.add(null, rbox(w + 0.08, d + 0.08, 0.05, 0.33, 0.015).rotateX(-PI / 2), std('#123e8a', { roughness: 0.4 }), 0, y - 0.125, 0); this.shadow = this.add(null, new THREE.PlaneGeometry(w * 1.27, d * 1.55).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: blob('rgba(0,0,0,.62)', 'rgba(0,0,0,.34)'), transparent: true, depthWrite: false, opacity: 0.55 }), 0.05, y - 0.16, 0.06, this.root, -2); this.yb = y; }
  contact(x, z, r, k = 1, rz = r) { return this.add(null, new THREE.PlaneGeometry(r * 2, rz * 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: (Base.cs ||= blob('rgba(20,40,70,.5)', 'rgba(20,40,70,.3)')), transparent: true, depthWrite: false, opacity: k }), x, this.yb - 0.012, z, this.root, -1); }
  // كأس زجاجي: يرجع المجموعة ومادة السائل
  cup(part, x, y, R, H, level, o = {}) {
    const g = this.group(x, y, o.z || 0), m = liquid(), top = liquid(), h = level - 0.075; this.add(part, lathe([[0, 0], [R - 0.14, 0], [R - 0.04, 0.03], [R, 0.13], [R, H - 0.1], [R + 0.03, H - 0.04], [R + 0.08, H], [R + 0.05, H + 0.02], [R - 0.03, H - 0.05], [R - 0.05, H - 0.12], [R - 0.05, 0.16], [R - 0.12, 0.075], [0, 0.07]], 72), glass(), 0, 0, 0, g, 6);
    const body = this.add(part, new THREE.CylinderGeometry(R - 0.055, R - 0.1, h, 64, 1, true), m, 0, 0.075 + h / 2, 0, g, 3), t = this.add(part, new THREE.CircleGeometry(R - 0.055, 64).rotateX(-PI / 2), top, 0, 0.075 + h, 0, g, 4), ring = this.add(null, new THREE.TorusGeometry(R - 0.065, 0.012, 8, 72).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55, depthWrite: false }), 0, 0.075 + h, 0, g, 4); this.add(null, new THREE.CircleGeometry(R - 0.12, 48).rotateX(-PI / 2), m, 0, 0.085, 0, g, 2);
    return { g, m, top, tint(c, op) { m.color.set(c); top.color.set(c).lerp(new THREE.Color('#fff'), 0.12); m.opacity = op; top.opacity = op * 0.95; }, fill(l) { const k = max(0.02, l - 0.075); body.scale.y = k / h; body.position.y = 0.075 + k / 2; t.position.y = ring.position.y = 0.075 + k; } };
  }
  // ملصق منحني على زجاج نصف قطره R
  sticker(parent, R, y, o = {}) { const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const A = o.arc || 1.9, h = o.h || 1.55; this.add(null, new THREE.CylinderGeometry(R + 0.006, R + 0.006, h, 48, 1, true, -A / 2, A), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), 0, y, 0, parent, 7); let was = '';
    return (salt, val, ticks = true) => { const k = salt + val; if (k === was) return; was = k; const g = c.getContext('2d'); g.clearRect(0, 0, 1024, 768); if (ticks) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = 560 - i * 56; g.beginPath(); g.moveTo(884, y); g.lineTo(i % 2 ? 930 : 964, y); g.stroke(); } } plate(g, 300, 566, 424, 160, salt, val); t.needsUpdate = true; }; }
  text(str, w, h, size, color = '#fff') { const t = canvas(512, Math.round(512 * h / w), (g, a, b) => chem(g, str, a / 2, b / 2 + size * 0.36, size, color)); return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); }
  swarm(k, n, color, label, size, ink = '#fff', z = 0.4) { return (this.sw[k] = new Swarm(this.root, n, ball(color, label, ink, z), size)); }
  begin(cam) { this.root.getWorldQuaternion(this.qi).invert(); cam.getWorldQuaternion(this.q).premultiply(this.qi); for (const k in this.sw) this.sw[k].begin(this.q); }
  end() { for (const k in this.sw) this.sw[k].end(); }
  hi(focus, time) { for (const k in this.glow) for (const m of this.glow[k]) { const on = focus?.includes(k); if (!on && !m.userData.lit) continue; m.userData.lit = on; m.emissive.set(on ? '#a9d4ff' : '#000'); m.emissiveIntensity = on ? 0.16 + 0.12 * sin(time * 5) : 0; } }
  // راسب: حبيبات مرصوصة بقعر وعاء نصف قطره r وقعره كروي (round) أو مستوي. amount: الكمية، fall: 1 كلها عائمة و 0 راسبة
  grains(part, n, size, parent = this.root, o = {}) {
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std('#ffffff', { roughness: 0.92, metalness: 0, flatShading: true }), n); m.frustumCulled = false; m.userData.part = part; m.renderOrder = o.order ?? 2; parent.add(m); if (part) { this.picks.push(m); (this.glow[part] ||= new Set()).add(m.material); } const M = new THREE.Matrix4(), P = new V3(), S = new V3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), cs = new Map(), col = (c) => cs.get(c) || (cs.set(c, new THREE.Color(c)), cs.get(c)); m.count = 0; m.setColorAt(0, C);
    return { m, put(i, x, y, z, k, c) { Q.setFromEuler(E.set(i * 1.7, i * 2.3, i * 0.9)); M.compose(P.set(x, y, z), Q, S.set(size * k * (0.8 + 0.5 * hash(i)), size * k * (0.7 + 0.5 * hash(i + 0.4)), size * k)); m.setMatrixAt(i, M); C.copy(col(c)).multiplyScalar(0.86 + 0.2 * hash(i + 0.8)); m.setColorAt(i, C); }, done(c) { m.count = c; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; },
      pile(R, H, amount, fall, top, colors, time = 0, round = true, layers = false) { const c = Math.round(n * clamp(amount)); for (let i = 0; i < c; i++) { const y = (i + 0.5) / n * H, r0 = round && y < R ? Math.sqrt(max(0, R * R - (R - y) * (R - y))) : R, a = hash(i * 3.3) * PI * 2, r = Math.sqrt(hash(i * 5.1 + 2)) * max(0, r0 - size * 0.7), f = clamp(fall * 1.5 - hash(i + 9) * 0.5), yy = lerp(max(y, size * 0.6), lerp(y, top, 0.1 + 0.9 * hash(i * 1.9)), f), R2 = lerp(r, Math.sqrt(hash(i * 7.9)) * R * 0.85, f); this.put(i, R2 * cos(a + f * sin(time + i)), yy, R2 * sin(a + f * sin(time + i)), 1, layers ? colors[min(colors.length - 1, floor(i / n * colors.length))] : colors[floor(hash(i * 2.7 + 1) * colors.length)]); } this.done(c); } };
  }
  // أنبوبة اختبار بسائل وراسب
  tube(part, x, y, z, R, H, o = {}) {
    const g = this.group(x, y, z), arc = (r, y0) => [...Array(9)].map((_, i) => [r * sin(i / 8 * PI / 2), y0 - r * cos(i / 8 * PI / 2)]), ri = R - 0.045, m = liquid(), top = liquid(), L = { h: 0 }; this.add(part, lathe([...arc(R, R), [R, H - 0.05], [R + 0.05, H], [R + 0.02, H + 0.03], [ri, H - 0.03], ...arc(ri, R).reverse()], 48), glass(0.05), 0, 0, 0, g, 6);
    const bot = this.add(part, lathe(arc(ri - 0.005, R), 40), m, 0, 0, 0, g, 3), body = this.add(part, new THREE.CylinderGeometry(ri - 0.005, ri - 0.005, 1, 40, 1, true), m, 0, 0, 0, g, 3), cap = this.add(part, new THREE.CircleGeometry(ri - 0.005, 40).rotateX(-PI / 2), top, 0, 0, 0, g, 4), ppt = this.grains(part, o.n || 150, o.size || R * 0.17, g); void bot;
    L.g = g; L.ppt = (amount, fall, colors, time, layers) => ppt.pile(ri - 0.02, o.pile || H * 0.34, amount, fall, max(L.h - 0.06, 0.1), colors, time, true, layers); L.fill = (h) => { if (abs(h - L.h) < 1e-3) return; L.h = h; const k = max(0.01, h - R); body.scale.y = k; body.position.y = R + k / 2; cap.position.y = R + k; }; L.tint = (c, op) => { m.color.set(c); top.color.copy(m.color).lerp(new THREE.Color('#fff'), 0.15); m.opacity = op; top.opacity = min(1, op * 1.1); }; L.fill(o.level || H * 0.6); L.tint('#cfe2f2', 0.2); return L;
  }
  // قطارة بسائل ملوّن، وقطراتها
  dropper(x, y, z, k = 1) { const g = this.group(x, y, z), m = liquid(); g.scale.setScalar(k); this.add(null, lathe([[0.03, 0], [0.045, 0.02], [0.05, 0.3], [0.11, 0.5], [0.11, 1.05], [0.07, 1.12], [0.07, 1.2]], 32), glass(0.12), 0, 0, 0, g, 6); this.add(null, lathe([[0, 0.03], [0.03, 0.04], [0.035, 0.3], [0.09, 0.5], [0.09, 0.86], [0, 0.86]], 28), m, 0, 0, 0, g, 3); this.add(null, lathe([[0.1, 1.1], [0.115, 1.16], [0.1, 1.2], [0.15, 1.36], [0.15, 1.5], [0.09, 1.66], [0, 1.69]], 32), std('#b9332b', { roughness: 0.55 }), 0, 0, 0, g); m.opacity = 0.85; const dr = [0, 1, 2].map(() => this.add(null, new THREE.SphereGeometry(0.05, 16, 12).scale(1, 1.3, 1), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.05, transparent: true, opacity: 0.9, clearcoat: 1 }), 0, 0, 0, this.root, 5));
    return { g, tint(c) { m.color.set(c); for (const d of dr) d.material.color.set(c); }, drip(on, time, y1) { dr.forEach((d, i) => { const p = (time * 1.5 + i / 3) % 1; d.visible = on > 0.05; d.position.set(g.position.x, lerp(g.position.y - 0.05, y1, p * p), g.position.z); d.scale.setScalar(k * (p > 0.96 ? 0.3 : 1)); }); } }; }
  // إلكترونات أو أيونات ماشية على منحنى: dir اتجاهها، phase المسافة المقطوعة
  run(sw, c, phase, gap, dir = 1, off = 0.05, k = 1) { const L = c.L || (c.L = c.getLength()), n = floor(L / gap), g = L / n; for (let i = 0; i < n; i++) { let d = ((i * g + phase) % L + L) % L; if (dir < 0) d = L - d; c.getPointAt(d / L, this.P); sw.put(this.P.x, this.P.y, this.P.z + off, k * smooth(0, 0.1, d) * (1 - smooth(L - 0.1, L, d))); } }
}
// بطاقة بيضاء بإطار أزرق مكتوب بيها الصيغة والقيمة
export function plate(g, x, y, w, h, salt, val) { g.fillStyle = 'rgba(255,255,255,.93)'; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.strokeStyle = '#123e8a'; g.lineWidth = 7; g.stroke(); const s = h * 0.475, a = salt ? chem(g, salt, 0, -999, s, '#0f2f4c', 'left') : 0; g.font = `800 ${s * 0.82}px Cairo, sans-serif`; g.direction = 'ltr'; const b = val ? g.measureText(val).width : 0, gap = salt && val ? 22 : 0, k = min(1, (w - 32) / (a + gap + b)); g.save(); g.translate(x + w / 2, y + h * 0.66); g.scale(k, 1); if (salt) chem(g, salt, -(a + gap + b) / 2, 0, s, '#0f2f4c', 'left'); if (val) { g.font = `800 ${s * 0.82}px Cairo, sans-serif`; g.fillStyle = '#b25f00'; g.textAlign = 'left'; g.direction = 'ltr'; g.fillText(val, -(a + gap + b) / 2 + a + gap, 0); } g.restore(); }
export const M1 = (c) => `${c >= 0.1 ? +c.toFixed(2) : +c.toPrecision(1)} M`;
export const seq = (t) => `<span class="eq" dir="ltr">${t}</span>`, ltr = (t) => `<span dir="ltr">${t}</span>`;
// نقطة على خط مكسور حسب المسافة
export class Path { constructor(P) { this.P = P.map((q) => new V3(...q)); this.l = [0]; for (let i = 1; i < P.length; i++) this.l.push(this.l[i - 1] + this.P[i].distanceTo(this.P[i - 1])); this.L = this.l[P.length - 1]; } at(d, o) { let i = 1; while (i < this.P.length - 1 && this.l[i] < d) i++; return o.lerpVectors(this.P[i - 1], this.P[i], clamp((d - this.l[i - 1]) / (this.l[i] - this.l[i - 1] || 1))); } }
