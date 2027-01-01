// خلية كلفانية بكأسين وجسر ملحي، مبنية بالكود. الأنود يسار والكاثود يمين مثل رسم الملزمة.
// كل خلية وصف (spec) بملف cells.js: المعادن والأيونات والجهود، فنفس الملف يخدم أكثر من صفحة.
import * as THREE from 'three';
import { Base, clamp, lerp, smooth, hash, grain, glass, liquid, brushed, std, rbox, soft, lathe, canvas, chem, M1, ltr, seq } from './kit.js';
import { CELLS } from './cells.js';
const { PI, sin, cos, min, max, abs, floor, log } = Math, V3 = THREE.Vector3;

/* ---------- أبعاد المجسم ---------- */
const XB = 1.8, R = 1.1, Y0 = -1.62, HB = 1.9, YL = -0.42, XE = XB + 0.42, XL = XB - 0.6, PW = 0.5, PT = 0.13, YT = 0.62, YP = -1.34, YM = 1.84, RM = 0.64;
const SIZE = { w: 6.5, h: 4.5, cy: 0.38, base: Y0 - 0.14, depth: 2.9 };

/* ---------- الكيمياء: معادلة نيرنست مثل الملزمة ---------- */
// nu: معامل أيون القطب بالمعادلة، فمثلاً 2Ag+ يعني nu = 2
export function solve(spec, s) {
  const a = spec.anode.nu || 1, c = spec.cathode.nu || 1, ox = s.cA + s.cC * s.x * a / c, red = s.cC * (1 - s.x), Q = Math.pow(ox, a) / Math.pow(red, c), E0 = spec.anode.Eox + spec.cathode.Ered, on = s.bridge && s.wire, E = E0 - 0.026 / spec.n * log(Q);
  return { ox, red, Q, E0, on, E: on ? E : 0, Enernst: E, dG: -spec.n * 96500 * E / 1000 };
}

/* ================= المجسم ================= */
export class Galvanic extends Base {
  constructor(spec) {
    super(); this.spec = spec; this.size = SIZE; this.low = ['solA', 'solC']; this.flow = 40; this.lift = 0; this.cut = 0; this.needle = 0; this.shown = ''; this.etched = -1; this.sol = {}; this.stk = {};
    this.board(6.5, 2.9, Y0); for (const s of [-1, 1]) this.contact(s * XB, 0.03, 1.375); for (const [side, s] of [['anode', -1], ['cathode', 1]]) { const c = this.cup(side === 'anode' ? 'solA' : 'solC', s * XB, Y0, R, HB, YL - Y0); this.sol[side] = c; this.stk[side] = this.sticker(c.g, R, 0.9); if (spec[side].gas) this.pt(side, s); else this.plate(side, s); } this.meter(); this.bridge(); this.wires(); this.ions(); this.sync({ cA: 1, cC: 1, x: 0 }); this.texts();
  }
  // قطب الهيدروجين: سلك وصفيحة بلاتين داخل أنبوب زجاجي يدخله الغاز
  pt(side, s) {
    const x = s * XE, met = std('#c9d0d8', { metalness: 0.95, roughness: 0.22 }), y1 = -0.98, yt = 0.34; this.add(side, rbox(0.34, 0.36, 0.06, 0.02, 0.012), std('#3a4048', { metalness: 0.55, roughness: 0.8 }), x, y1, 0); this.add(side, new THREE.CylinderGeometry(0.03, 0.03, YT - y1 - 0.1, 14), met, x, (YT + y1 + 0.18) / 2, 0);
    this.add(side, lathe([[0.3, -1.25], [0.3, yt - 0.16], [0.26, yt - 0.06], [0.14, yt], [0.05, yt + 0.03]], 48), glass(0.06), x, 0, 0, this.root, 5); const c = soft([[x + s * 0.27, 0.04, 0], [x + s * 0.62, 0.04, 0], [x + s * 0.62, 0.34, 0]], 0.1); this.add(side, new THREE.TubeGeometry(c, 40, 0.075, 18), glass(0.1), 0, 0, 0, this.root, 5); this[side] = { x, gas: true, y1 }; this.gasTop = [x + s * 0.62, 0.36, 0];
  }
  plate(side, s) {
    const e = this.spec[side], m = std(e.color, { metalness: 0.9, roughness: e.rough, envMapIntensity: 1.25, bumpMap: brushed(), bumpScale: 0.004 }), wet = std(e.color, { metalness: 0.78, roughness: e.rough + 0.12, envMapIntensity: 1.1, bumpMap: brushed(), bumpScale: 0.006 }), x = s * XE, hs = YL - YP; this.add(side, rbox(PW, YT - YL + 0.02, PT, 0.03), m, x, (YT + YL) / 2, 0); const g = new THREE.BoxGeometry(PW, hs, PT, 22, 44, 5); g.userData.b = g.attributes.position.array.slice(); this.add(side, g, wet, x, (YL + YP) / 2, 0); this[side] = { g, wet, x, hs, c0: new THREE.Color(e.color), c1: new THREE.Color(e.worn) };
    const t = canvas(256, 200, (q, w, h) => { chem(q, e.sym, w / 2, h * 0.62, 120, '#fff'); q.globalAlpha = 0.95; }); this.add(null, new THREE.PlaneGeometry(0.44, 0.34), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), x, 0.17, PT / 2 + 0.006, this.root, 1);
  }
  etch(x) { // الأنود يتآكل والكاثود يتراكم عليه المعدن
    if (abs(x - this.etched) < 0.004) return; this.etched = x; for (const side of ['anode', 'cathode']) { const o = this[side]; if (o.gas) continue; const P = o.g.attributes.position, b = o.g.userData.b, an = side === 'anode'; for (let i = 0; i < P.count; i++) { const X = b[i * 3], Y = b[i * 3 + 1], Z = b[i * 3 + 2], n = grain(X * 9 + 3, Y * 7 + 5, Z * 9 + (an ? 0 : 40)), d = smooth(0, 0.12, o.hs / 2 - Y), k = an ? 1 - x * d * (0.3 + 0.5 * n) : 1 + x * d * (0.14 + 0.2 * n), kz = an ? 1 - x * d * (0.45 + 0.42 * n) : 1 + x * d * (0.9 + 1.5 * n); P.setXYZ(i, X * k, Y + (an ? x * d * (Y < -o.hs / 2 + 0.01 ? 0.12 + 0.1 * n : 0) : -(Y < -o.hs / 2 + 0.01 ? x * 0.05 * n : 0)), Z * kz); } P.needsUpdate = true; o.g.computeVertexNormals(); o.wet.color.copy(o.c0).lerp(o.c1, smooth(0, 0.5, x)); o.wet.roughness = lerp(this.spec[side].rough + 0.12, 0.8, x); }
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
    const a = this.spec.anode, c = this.spec.cathode, K = this.spec.bridge, S = (k, n, col, l, z, ink, f) => this.swarm(k, n, col, l, z, ink, f); S('e', 70, '#1f63ff', 'e^−', 0.17, '#fff', 0.52); S('A', 60, a.ionColor, a.ion, 0.23, '#fff', 0.38); S('C', 60, c.ionColor, c.ion, 0.23, '#fff', 0.38); S('a', 12, a.atomColor, a.sym, 0.23, a.gas ? '#0f2f4c' : '#fff', 0.44); S('c', 16, c.atomColor, c.sym, 0.23, c.gas ? '#0f2f4c' : '#fff', 0.44); S('k', 16, K.cationColor, K.cation, 0.19, '#fff', 0.44); S('n', 16, K.anionColor, K.anion, 0.22, '#fff', 0.34); if (this.spec.spectator) S('s', 20, this.spec.spectatorColor || '#c9a400', this.spec.spectator, 0.22, '#fff', 0.34);
    this.spot = (k, s) => { const r = Math.sqrt(hash(k * 3.1)) * (R - 0.3), t = hash(k * 7.7 + 2) * PI * 2; return [s * XB + r * cos(t), lerp(Y0 + 0.28, YL - 0.16, hash(k * 5.3 + 1)), r * sin(t)]; };
  }

  /* ---------- تحديث الحالة والحركة ---------- */
  sync(s) {
    const c = solve(this.spec, { bridge: true, wire: true, ...s }); for (const [side, k] of [['anode', c.ox], ['cathode', c.red]]) { const e = this.spec[side], o = this.sol[side], f = clamp((Math.log10(max(k, 1e-4)) + 3.2) / 3.2), g = Math.pow(f, 1.5); o.m.color.set(e.solColor); o.top.color.set(e.solColor).lerp(new THREE.Color('#ffffff'), 0.12); o.m.opacity = lerp(0.1, e.solOpacity, g); o.top.opacity = lerp(0.12, e.solOpacity * 0.9, g); this.stk[side](e.salt, M1(k)); } this.etch(s.x); return c;
  }
  draw(S, time, dt, cam, focus) {
    const c = this.sync(S), rate = c.on ? clamp(c.E / c.E0, 0, 1.3) : 0; this.flow += dt * rate; this.lift += ((S.bridge ? 0 : 1) - this.lift) * min(1, dt * 4); this.cut += ((S.wire ? 0 : 1) - this.cut) * min(1, dt * 5); this.needle += (c.E - this.needle) * min(1, dt * 5); if (abs(c.E - this.needle) < 0.004) this.needle = c.E;
    this.bg.position.set(0, this.lift * 1.36, this.lift * -1.25); this.wr.position.set(this.cut * 0.34, this.cut * 0.3, this.cut * 0.18); this.face(max(0, this.needle).toFixed(2)); this.ndl.rotation.z = (0.5 - clamp(this.needle / 1.5)) * PI * 0.6;
    this.hi(focus, time); this.begin(cam); const w = this.sw, f = this.flow, P = this.P, an = this.spec.anode, ca = this.spec.cathode, nA = an.nu || 1, nC = ca.nu || 1;
    // أيونات سابحة بالمحلول، عددها يتبع التركيز
    const num = (k) => Math.round(lerp(1, 9, clamp((Math.log10(max(k, 1e-4)) + 3) / 3.3))), wander = (sw, k, s, z) => { const [x, y, zz] = this.spot(k, s); sw.put(x + 0.07 * sin(time * 0.7 + k), y + 0.05 * sin(time * 0.9 + k * 2), zz + 0.07 * cos(time * 0.6 + k), z); }; for (let i = 0; i < num(c.ox); i++) wander(w.A, 11 + i, -1, 0.9); for (let i = 0; i < num(c.red); i++) wander(w.C, 61 + i, 1, 0.9); if (w.s) for (let i = 0; i < 4; i++) { wander(w.s, 131 + i, -1, 0.9); wander(w.s, 171 + i, 1, 0.9); }
    // كل حدث: الأنود يفقد إلكترونين ← سلك ← أيونات الكاثود تكتسبهما
    const T = 1.15, v = 1.15, up = YT + 0.12, sA = (j) => (an.gas ? [-XE + (hash(j) - 0.5) * 0.24, this.anode.y1 + (hash(j + 0.37) - 0.5) * 0.24, 0.1] : [-XE + (hash(j) - 0.5) * PW * 0.62 * (1 - 0.4 * S.x), lerp(YP + 0.14, YL - 0.14, hash(j + 0.37)), PT / 2 * (1 - 0.55 * S.x) + 0.05]), sC = (j, o) => (ca.gas ? [XE + (o - 0.5) * 0.2, this.cathode.y1 + (hash(j + 4.2) - 0.5) * 0.22, 0.1] : [XE + (hash(j + 9 + o * 3.3) - 0.5) * PW * 0.72, lerp(YP + 0.14, YL - 0.14, hash(j + 4.2 + o * 1.7)), PT / 2 * (1 + 1.6 * S.x) + 0.06]);
    const span = 11.6 / v; for (let j = floor((f - span - 3) / T); j * T < f + 1; j++) {
      const t = f - j * T, a = sA(j), B = nC > 1 ? [sC(j, 0), sC(j, 1)] : [sC(j, 0)], L = [up - a[1], this.ll, 2 * RM + 0.2, this.lr, up - B[0][1]], tot = L[0] + L[1] + L[2] + L[3] + L[4], arr = tot / v;
      if (an.gas) { if (t > -2.2 && t < 0) w.a.put(lerp(-XE - 0.1, a[0], smooth(-2.2, -0.3, t)), lerp(-0.42, a[1], smooth(-2.2, -0.3, t)), 0.1, smooth(-2.2, -1.7, t)); } else if (t > -0.7 && t < 0) w.a.put(a[0], a[1], a[2] + 0.02, smooth(-0.7, -0.2, t));
      if (t >= 0 && t < 4.6) for (let o = 0; o < nA; o++) { const q = this.spot(j % 97 + 300 + o * 131, -1), k = smooth(0, 4.2, t), m = 1 - Math.pow(1 - clamp(t / 4.4), 2); w.A.put(lerp(a[0] + (nA > 1 ? (o - 0.5) * 0.2 : 0), q[0], m), lerp(a[1], q[1], k), lerp(a[2], max(q[2], 0.1), m), 1 - smooth(3.7, 4.6, t)); }
      for (const o of [0, 1]) { const b = B[o % B.length]; let d = t * v - o * 0.21; if (d < 0 || d > tot) continue; const side = (o - 0.5) * 0.12; if (d < L[0]) { const k = d / L[0]; w.e.put(lerp(a[0], -XE, k) + side * (1 - k), a[1] + d, lerp(a[2], 0.16, smooth(0.75, 1, k)) + 0.02); continue; } d -= L[0]; if (d < L[1]) { this.cl.getPointAt(d / L[1], P); w.e.put(P.x, P.y, P.z + 0.05); continue; } d -= L[1]; if (d < L[2]) continue; d -= L[2]; if (d < L[3]) { this.cr.getPointAt(1 - d / L[3], P); w.e.put(P.x, P.y, P.z + 0.05, 1 - this.cut * 1.4); continue; } d -= L[3]; const k = clamp(d / L[4]); w.e.put(lerp(XE, b[0], k) + side * k, lerp(up, b[1], k), lerp(0.16, b[2], smooth(0, 0.25, k)) + 0.02); }
      const u = t - arr; B.forEach((b, o) => { if (u > -3.4 && u < 0) { const q = this.spot(j % 89 + 500 + o * 177, 1), k = smooth(-3.4, 0, u); w.C.put(lerp(q[0], b[0], k), lerp(q[1], b[1], k), lerp(max(q[2], 0.1), b[2], k), smooth(-3.4, -2.8, u)); } if (!ca.gas && u >= 0 && u < 2.6) w.c.put(b[0], b[1], b[2], 1 - smooth(1.6, 2.6, u)); }); if (ca.gas && u >= 0 && u < 3.2) w.c.put(XE + 0.05 * sin(u * 5 + j), lerp(B[0][1], 0.12, smooth(0, 3.2, u)), 0.1, 1 - smooth(2.7, 3.2, u));
    }
    // الجسر: الموجبة للكاثود والسالبة للأنود
    if (this.lift < 0.5) { const N = 7, L = this.bl; for (let i = 0; i < N; i++) { for (const [sw, dir, o] of [[w.k, 1, 0], [w.n, -1, 0.5]]) { const s = ((i + o) / N + f * 0.045) % 1, g = lerp(0.1, 1.13, s), k = smooth(0.1, 0.2, g) * (1 - smooth(1.05, 1.13, g)), q = min(1, g), p = dir > 0 ? q : 1 - q; this.bc.getPointAt(clamp(p), P); const ex = max(0, g - 1) * 3.4; sw.put(P.x + dir * ex * 0.5, P.y - ex * 0.35, P.z + (dir > 0 ? 0.045 : -0.045) + ex * 0.5, k * (ex ? 1 : 0.92)); } } }
    this.end(); return c;
  }
  // مواقع الأسماء: [النقطة، النص، الاتجاه: فوق -1، جوه 1]
  labels(S, step) {
    const s = this.spec, A = [[-XE, YM + 0.02, 0], s.anode.tag, -1], C = [[XE, YM + 0.02, 0], s.cathode.tag, -1], B = [[0, 0.94 - 0.18, 0], s.bridge.tag, 1], W = [[-1.35, YM - 0.02, 0], 'السلك الخارجي', -1], M = [[0, YM + RM, 0], 'الفولتميتر', -1], bt = Y0 - 0.16, H = this.gasTop ? [[this.gasTop, ltr('H<sub>2</sub> (1 atm)'), 1]] : [];
    if (!S.bridge) return [A, C, [[-XB, bt, 1.3], 'زيادة شحنة موجبة (+)', 1], [[XB, bt, 1.3], 'زيادة شحنة سالبة (−)', 1]]; if (!S.wire) return [A, C, B, [[XE + this.cut * 0.34, YT - 0.05 + this.cut * 0.3, 0.1], 'السلك مفصول', 1]];
    if (step === 0) return [[[-XE, YT + 0.2, 0], s.anode.tag, -1]]; if (step === 1) return [A, C, W, M]; if (step === 2) return [[[XE, YT + 0.2, 0], s.cathode.tag, -1]]; if (step === 3) return [B, [[-XL, -1.0, 0.2], `${s.bridge.anionHtml} إلى الأنود`, 1], [[XL, -1.0, 0.2], `${s.bridge.cationHtml} إلى الكاثود`, 1]]; return S.compact ? [A, C, B] : [A, C, M, W, B, ...H];
  }

  /* ---------- اللوحة: القيم والتحكم والنصوص ---------- */
  texts() {
    const s = this.spec, C = [0.001, 0.01, 0.1, 0.5, 1], on = { bridge: true, wire: true }, F = [{ p: [-XE + 0.25, -0.72, 0], z: 2.15, parts: ['anode'], yaw: -0.18, set: on }, { p: [0, 1.25, 0], z: 1.18, parts: ['wire'], set: on }, { p: [XE - 0.25, -0.72, 0], z: 2.15, parts: ['cathode'], yaw: 0.18, set: on }, { p: [0, 0.1, 0], z: 1.3, parts: ['bridge'], set: on }, { set: on }];
    this.D = { cA: 1, cC: 1, x: 0, bridge: true, wire: true }; this.legend = s.legend; this.parts = s.parts; this.steps = s.steps.map((q, i) => [...q, F[i]]);
    this.controls = [{ range: 'cA', label: `تركيز ${ltr(s.anode.ionHtml)}`, vals: C, out: (S) => `${S.cA} M` }, { range: 'cC', label: `تركيز ${ltr(s.cathode.ionHtml)}`, vals: C, out: (S) => `${S.cC} M` }, { range: 'x', label: 'زمن العمل', min: 0, max: 0.99, out: (S) => Math.round(S.x * 100) + '%' },
      { btns: [['run', (S) => ({ t: S.run ? 'أوقف الزمن' : 'شغّل الزمن', on: S.run }), (S) => { if (!S.run && S.x > 0.985) S.x = 0; S.run = !S.run; if (S.run) Object.assign(S, on); }], ['bridge', (S) => ({ t: S.bridge ? 'ارفع الجسر' : 'رجّع الجسر', alert: !S.bridge }), (S) => { S.bridge = !S.bridge; S.run = false; }], ['wire', (S) => ({ t: S.wire ? 'افصل السلك' : 'وصّل السلك', alert: !S.wire }), (S) => { S.wire = !S.wire; S.run = false; }]] }];
  }
  tick(S, dt) { if (!S.run) return false; S.x = min(0.99, S.x + dt / 14); if (S.x >= 0.99) S.run = false; return true; }
  cards(S) { const s = this.spec, c = solve(s, S), q = c.Q, n = (v) => (v >= 1e4 ? v.toExponential(0).replace('e+', 'e') : v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toPrecision(1)).toString(); return [['جهد الخلية', c.E.toFixed(2) + ' V', 'E° − 0.013 ln Q', { off: !c.on }], ['الجهد القياسي', c.E0.toFixed(2) + ' V', s.E0law], ['حاصل التفاعل', n(q), s.Qlaw], ['الطاقة الحرة', c.on ? '−' + abs(c.dG).toFixed(1) + ' kJ' : '—', 'ΔG = −nFE']]; }
  status(S) {
    const s = this.spec, c = solve(s, S), e0 = `${c.E0.toFixed(2)} V`, A = ltr(s.anode.ionHtml), K = ltr(s.cathode.ionHtml), one = (s.anode.nu || 1) === (s.cathode.nu || 1), conc = (S.cA !== 1 || S.cC !== 1) && !S.x; if (!S.wire) return ['السلك مفصول، فتوقفت الخلية', 'لا طريق للإلكترونات من الأنود إلى الكاثود، فقراءة الفولتميتر صفر.', true]; if (!S.bridge) return ['بدون الجسر الملحي تتوقف الخلية', 'تتراكم شحنة موجبة في محلول الأنود وسالبة في محلول الكاثود، فيتوقف انتقال الإلكترونات.', true];
    if (S.x > 0.9) return s.end; if (S.x > 0.01) return ['الخلية تعمل مع الزمن', `يزداد تركيز ${A} وينقص تركيز ${K}، فيقل جهد الخلية قليلاً. ${s.fade || ''}`]; const why = one ? [`لأن تركيز ${A} أكبر من تركيز ${K}`, `لأن تركيز ${K} أكبر من تركيز ${A}`, 'لأن التركيزين متساويان، فتكون'] : [`لأن ${seq(s.Qlaw)} صار أكبر من 1`, `لأن ${seq(s.Qlaw)} صار أصغر من 1`, 'لأن حاصل التفاعل'];
    if (conc) return c.Q > 1.0001 ? [`قل الجهد عن ${ltr(e0)}`, `${why[0]}، حسب معادلة نيرنست.`] : c.Q < 0.9999 ? [`زاد الجهد على ${ltr(e0)}`, `${why[1]}، حسب معادلة نيرنست.`] : [`بقي الجهد ${ltr(e0)}`, `${why[2]} ${seq('Q = 1')} و ${seq('ln 1 = 0')}.`]; return s.start;
  }
}
export const make = (k) => new Galvanic(CELLS[k]);
