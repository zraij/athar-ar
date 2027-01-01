// قطب الهيدروجين القياسي، صفحة 14: يعمل أنوداً أو كاثوداً، وأثر البلاتين الأسود
import * as THREE from 'three';
import { Base, lerp, smooth, hash, glass, std, rbox, soft, lathe, M1, ltr, seq } from './kit.js';
const { PI, sin, cos, min, abs, floor, log } = Math, Y0 = -1.62, YF = -0.62, YS = 0.02, R = 1.45, C = [0.001, 0.01, 0.1, 0.5, 1];

class Hydrogen extends Base {
  constructor() {
    super(); this.size = { w: 4.5, h: 4.55, cy: 0.5, base: Y0 - 0.14, depth: 3.1 }; this.low = ['hcl']; this.f = 40; this.b = 1; this.board(4.3, 3.1, Y0); this.contact(0, 0.03, 1.75); const c = this.cup = Object.assign(this.cup('hcl', 0, Y0, R, 2.3, YS - Y0), {}); c.tint('#bcd6ea', 0.17); this.stk = this.sticker(c.g, R, 0.98, { arc: 1.55 }); this.stk('HCl', '1 M');
    const pt = std('#cfd6de', { metalness: 0.95, roughness: 0.2 }); this.add('wire', new THREE.CylinderGeometry(0.045, 0.045, 2.55, 18), pt, 0, YF + 0.35 + 1.275, 0); this.foil = this.add('pt', rbox(0.66, 0.66, 0.07, 0.03, 0.014), std('#2c3138', { metalness: 0.5, roughness: 0.85 }), 0, YF, 0); this.c0 = new THREE.Color('#c3cbd4'); this.c1 = new THREE.Color('#23272d');
    // حبيبات البلاتين الأسود على الصفيحة
    this.gr = this.grains('pt', 260, 0.03); this.add('bell', lathe([[0.56, -1.12], [0.56, 1.02], [0.5, 1.25], [0.3, 1.4], [0.09, 1.44], [0.07, 1.52]], 64), glass(0.06), 0, 0, 0, this.root, 5); const q = soft([[0.52, 0.86, 0], [1.35, 0.86, 0], [1.35, 1.5, 0]], 0.2); this.add('gas', new THREE.TubeGeometry(q, 60, 0.1, 22), glass(0.12), 0, 0, 0, this.root, 5); this.in = soft([[1.35, 1.5, 0], [1.35, 0.86, 0], [0.34, 0.86, 0], [0.34, YF + 0.1, 0.05]], 0.18); this.in.L = this.in.getLength();
    this.add(null, rbox(0.3, 0.16, 0.24, 0.04), std('#123e8a'), 0, 1.95, 0); this.swarm('h2', 26, '#e9f1f8', 'H_2', 0.27, '#0f2f4c', 0.42); this.swarm('h', 24, '#ffb020', 'H', 0.19, '#3a2400', 0.5); this.swarm('p', 46, '#d3342f', 'H^+', 0.25, '#fff', 0.42); this.swarm('cl', 14, '#1f8f4d', 'Cl^−', 0.27, '#fff', 0.36); this.swarm('e', 30, '#1f63ff', 'e^−', 0.19, '#fff', 0.52);
    this.D = { role: 'ca', c: 1, black: true, on: true }; this.legend = [['#1f63ff', 'e<sup>−</sup>'], ['#e9f1f8', 'H<sub>2</sub>'], ['#d3342f', 'H<sup>+</sup>'], ['#1f8f4d', 'Cl<sup>−</sup>']];
    this.controls = [{ seg: 'role', label: 'يعمل', opts: [['ca', 'كاثوداً (اختزال)'], ['an', 'أنوداً (تأكسد)']] }, { range: 'c', label: `تركيز ${ltr('H<sup>+</sup>')}`, vals: C, out: (S) => `${S.c} M` }, { btns: [['black', (S) => ({ t: S.black ? 'شيل البلاتين الأسود' : 'رجّع البلاتين الأسود', alert: !S.black }), (S) => { S.black = !S.black; }]] }];
    this.parts = { wire: ['سلك البلاتين', 'يوفر وسيلة لحدوث توصيل كهربائي مع الدائرة الخارجية.'], pt: ['صفيحة البلاتين المغطاة بالبلاتين الأسود', 'البلاتين مادة خاملة لا تعاني تأكسداً واختزالاً، ويوفر سطحاً تتفكك عليه جزيئات الهيدروجين. والبلاتين الأسود يوفر مساحة سطحية أكبر للامتزاز.'], bell: ['الأنبوب الزجاجي', `يحيط بالقطب ويمر فيه غاز ${seq('H<sub>2</sub>')} على صفيحة البلاتين.`], gas: ['مدخل غاز الهيدروجين', `يدخل منه غاز ${seq('H<sub>2</sub>')} بضغط ${seq('1 atm')}.`], hcl: ['محلول حامض الهيدروكلوريك', `تركيزه 1M، وهو مصدر أيونات الهيدروجين ${seq('H<sup>+</sup>')}.`] };
    const z = [0, YF + 0.15, 0]; this.steps = [
      ['التركيب', 'مم يتركب القطب؟', `سلك بلاتين ينتهي بصفيحة بلاتين مغطاة بالبلاتين الأسود، مغمورة في ${seq('HCl (1M)')}، ويمر عليها غاز ${seq('H<sub>2</sub>')} بضغط ${seq('1 atm')}.`, { z: 1 }],
      ['البلاتين', 'لماذا البلاتين؟', 'لأنه مادة خاملة، ويقوم بمهمتين: يوفر سطحاً تتفكك عليه جزيئات الهيدروجين، ووسيلة توصيل كهربائي مع الدائرة الخارجية.', { p: z, z: 2.2, parts: ['pt', 'wire'], set: { black: true } }],
      ['الأسود', 'لماذا البلاتين الأسود؟', 'لتوفير مساحة سطحية أكبر للامتزاز.', { p: z, z: 3, parts: ['pt'], yaw: -0.35, set: { black: true } }],
      ['كاثود', 'حين يعمل كاثوداً', `يكتسب أيونا هيدروجين إلكترونين على سطح البلاتين. ${seq('2H<sup>+</sup><sub>(aq)</sub> + 2e<sup>−</sup> → H<sub>2(g)</sub>')}`, { p: z, z: 2, set: { role: 'ca', black: true } }],
      ['أنود', 'حين يعمل أنوداً', `يتفكك جزيء الهيدروجين ويعطي إلكترونين. ${seq('H<sub>2(g)</sub> → 2H<sup>+</sup><sub>(aq)</sub> + 2e<sup>−</sup>')}`, { p: z, z: 2, set: { role: 'an', black: true } }]];
  }
  cards(S) { const E = 0.026 * log(S.c); return [['جهد القطب', (abs(E) < 0.005 ? '0.00' : E.toFixed(2).replace('-', '−')) + ' V', 'E° − 0.013 ln Q'], ['الجهد القياسي', '0.00 V', 'E°'], [`تركيز ${ltr('H<sup>+</sup>')}`, M1(S.c), S.c === 1 ? 'قياسي' : 'غير قياسي', { ar: 1, off: S.c !== 1 }], [`ضغط ${ltr('H<sub>2</sub>')}`, '1 atm', '25 °C']]; }
  status(S) {
    if (!S.black) return ['صار التفاعل أبطأ', 'بدون البلاتين الأسود تقل المساحة السطحية المتاحة للامتزاز، فيقل عدد جزيئات الهيدروجين على السطح.', true]; if (S.c !== 1) return ['هذا لم يعد قطباً قياسياً', `القطب القياسي يكون عند تركيز ${seq('1M')} وضغط ${seq('1 atm')} وحرارة ${seq('25 °C')}، وعندها يكون جهده صفراً.`];
    return S.role === 'ca' ? ['القطب يعمل كاثوداً', `أيونات ${seq('H<sup>+</sup>')} تكتسب الإلكترونات ويتحرر غاز الهيدروجين. جرّب أن تجعله أنوداً من «تحكم».`] : ['القطب يعمل أنوداً', `جزيئات ${seq('H<sub>2</sub>')} تتفكك على البلاتين وتعطي الإلكترونات إلى السلك.`];
  }
  labels(S, step) { const Pt = [[0.3, YF + 0.05, 0.05], 'بلاتين مغطى بالبلاتين الأسود', 1], W = [[0, 1.7, 0.05], 'سلك بلاتين', -1], G = [[1.35, 1.5, 0], ltr('H<sub>2</sub> (1 atm)'), -1]; if (step === 1 || step === 2) return [[[0, YF - 0.33, 0.05], 'البلاتين الأسود', 1]]; if (step > 2) return []; return S.compact ? [W, G] : [W, G, S.black ? Pt : [[0.3, YF + 0.05, 0.05], 'بلاتين بدون الأسود', 1], [[-1.2, -0.75, 0.8], ltr('HCl (1M)'), 1]]; }
  draw(S, time, dt, cam, focus) {
    this.b += ((S.black ? 1 : 0) - this.b) * min(1, dt * 4); this.f += dt * lerp(0.28, 1, this.b) * 0.8; this.stk('HCl', M1(S.c)); this.foil.material.color.copy(this.c0).lerp(this.c1, this.b); this.foil.material.roughness = lerp(0.2, 0.9, this.b); this.foil.material.metalness = lerp(0.95, 0.4, this.b);
    if (this.bs !== this.b) { this.bs = this.b; for (let i = 0; i < 260; i++) { const s = i % 2 ? 1 : -1; this.gr.put(i, (hash(i) - 0.5) * 0.62, YF + (hash(i + 0.5) - 0.5) * 0.62, s * 0.045, this.b * (0.5 + hash(i * 3)), '#1c2026'); } this.gr.done(this.b > 0.02 ? 260 : 0); }
    this.hi(focus, time); this.begin(cam); const w = this.sw, f = this.f, P = this.P, spot = (k) => { const r = 0.72 + 0.5 * hash(k * 3.1), t = hash(k * 7.7 + 2) * PI * 2; return [r * cos(t), lerp(Y0 + 0.3, YS - 0.2, hash(k * 5.3)), r * sin(t)]; }, n = S.c >= 1 ? 9 : S.c >= 0.5 ? 7 : S.c >= 0.1 ? 5 : S.c >= 0.01 ? 3 : 1;
    for (let i = 0; i < n; i++) for (const [sw, o] of [[w.p, 11], [w.cl, 77]]) { const [x, y, z] = spot(i + o); sw.put(x + 0.06 * sin(time * 0.7 + i + o), y + 0.05 * sin(time * 0.9 + i * 2), z, 0.9); }
    // حدث واحد: جزيء يدخل، يمتز، يتفكك إلى ذرتين، ثم أيونان وإلكترونان. والكاثود نفسه بالعكس
    const T = 1.25, A = 3.2, Z = 8; for (let j = floor((f - Z - A) / T); j * T < f; j++) {
      let t = f - j * T - A; if (t < -A || t > Z - A) continue; if (S.role === 'ca') t = Z - 2 * A - t; const sx = (hash(j * 1.3) - 0.5) * 0.3, sy = YF + (hash(j * 2.1) - 0.5) * 0.36, sz = 0.13;
      if (t < 0) { const k = smooth(-A, -0.25, t); this.in.getPointAt(k, P); w.h2.put(lerp(P.x, sx, smooth(-0.9, 0, t)), lerp(P.y, sy, smooth(-0.9, 0, t)), lerp(P.z + 0.08, sz, smooth(-0.9, 0, t)), smooth(-A, -A + 0.35, t)); }
      else if (t < 0.9) { const k = smooth(0, 0.5, t) * 0.12; for (const s of [-1, 1]) w.h.put(sx + s * (0.07 + k), sy, sz, 1.05); }
      else { const u = t - 0.9; for (const s of [-1, 1]) { const q = spot(j % 91 + 200 + s * 37), k = smooth(0, 3, u); w.p.put(lerp(sx + s * 0.19, q[0], k), lerp(sy, q[1], k) - 0.5 * sin(k * PI) * (k < 1 ? 1 : 0), lerp(sz, Math.abs(q[2]), k), 1 - smooth(3, 3.8, u)); const d = u * 1.15 - (s > 0 ? 0.24 : 0); if (d > 0 && d < 3) { const xx = smooth(0, 0.35, d); w.e.put(lerp(sx + s * 0.1, 0, xx), d < 0.35 ? lerp(sy, YF + 0.36, xx) : YF + 0.36 + d - 0.35, lerp(sz, 0.1, xx), 1 - smooth(2.6, 3, d)); } } }
    }
    this.end();
  }
}
export const make = () => new Hydrogen();
