// الصفحات الحية للفصل السابع: نفس الهندسة تطبع الورقة المنقّطة وتبني اللوحة
// القياسات بالملم داخل إطار الرسم
export const PANEL = { w: 182, h: 130 }, PAGE = { w: 210, h: 297, x: 14, y: 100 };   // مكان الإطار على الورقة
export const MARK = { size: 13, inset: 2.5 };
const T = Math.PI * 2, pl = (...a) => a, arc = (cx, cy, r, a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const wave = (k) => { const o = []; for (let i = 0; i <= 36; i++) { const t = i / 36; o.push([2.6 * Math.sin(t * Math.PI * 5), k * (13.5 + 15.5 * t)]); } const [x, y] = o[o.length - 1]; return [...o, [x, y + k * 3.4], [x - 2.4, y + k * 0.4], [x, y + k * 3.4], [x + 2.4, y + k * 0.4]]; };
// رموز الدائرة: x مع اتجاه التيار الاصطلاحي، half نصف الطول، strokes [من، إلى] جزء من طول الرمز
export const SYM = {
  cell: { half: 6, s: [[pl([-6, -4], [-6, 4]), 0, 0.15], [pl([-2, -8.5], [-2, 8.5]), 0.2, 0.42], [pl([2, -4], [2, 4]), 0.5, 0.65], [pl([6, -8.5], [6, 8.5]), 0.75, 1]] },          // القطب السالب قصير، الموجب طويل
  key: { half: 9, s: [[arc(-9 + 1.6, 0, 1.6, -Math.PI, Math.PI), 0, 0.15], [pl([-5.8, -0.6], [6.4, -4.2]), 0.15, 0.85], [arc(9 - 1.6, 0, 1.6, -Math.PI, Math.PI), 0.82, 1]] },
  diode: { half: 7, s: [[pl([-7, -7.5], [-7, 7.5]), 0, 0.2], [pl([-7, -7.5], [6.6, 0]), 0.15, 0.95], [pl([-7, 7.5], [6.6, 0]), 0.15, 0.95], [pl([7, -8], [7, 8]), 0.85, 1]] },
  // مثل شكل الأستاذ: طبقة P، الملتقى المضيء، طبقة N، والضوء أسهم متموجة من الجهتين
  led: { half: 10.5, layers: [-10.5, -3.5, 3.5, 10.5], wide: 11, s: [[pl([-10.5, 0], [-10.5, 11], [10.5, 11], [10.5, 0]), 0, 0.7], [pl([-10.5, 0], [-10.5, -11], [10.5, -11], [10.5, 0]), 0, 0.7], [pl([-3.5, -11], [-3.5, 11]), 0.3, 0.6], [pl([3.5, -11], [3.5, 11]), 0.55, 0.8], [wave(1), 0.6, 1], [wave(-1), 0.6, 1]] },
  res: { half: 13, s: [[pl([-13, 0], [-10.8, -4.6], [-6.5, 4.6], [-2.2, -4.6], [2.2, 4.6], [6.5, -4.6], [10.8, 4.6], [13, 0]), 0, 1]] },
  amp: { half: 8, s: [[arc(0, 0, 8, Math.PI, 0), 0, 1], [arc(0, 0, 8, -Math.PI, 0), 0, 1], [pl([-3.2, 4], [0, -4.4], [3.2, 4]), 0.25, 0.75, 1], [pl([-2, 1.1], [2, 1.1]), 0.45, 0.6, 1]] },   // 1: يبقى عدل مهما دار الرمز
};
const X0 = 32, X1 = 150, Y0 = 34, Y1 = 103, C4 = (x0, x1) => [[x1, Y0], [x1, Y1], [x0, Y1], [x0, Y0]];
const battery = { id: 'V', kind: 'cell', at: [X0, 68.5], a: -T / 4, label: [X0 - 17, 68.5], signs: [[X0 - 9, 59.5], [X0 - 9, 78]] };
export const SCENES = [
  { id: 'diode', n: 1, marks: 0, title: 'الثنائي البلوري pn', sub: 'الانحياز الأمامي والعكسي', mid: 91, start: [52, Y0], corners: C4(X0, X1), name: [112, 17], pn: [[100, 45], [124, 45]],     // تبدأ من النقطة الحمراء عند K وتمشي مع التيار
    parts: [{ id: 'K', kind: 'key', at: [61, Y0], a: 0, label: [61, Y0 - 13.5] }, { id: 'D', kind: 'diode', at: [112, Y0], a: 0, label: [112, Y0 - 13.5], pn: [[101, Y0 + 13.5], [123, Y0 + 13.5]] }, { id: 'R', kind: 'res', at: [X1, 68.5], a: T / 4, label: [X1 + 13, 68.5] }, { id: 'A', kind: 'amp', at: [91, Y1], a: T / 2, label: null }, battery] },
  { id: 'led', n: 2, marks: 4, title: 'الثنائي الباعث للضوء LED', sub: 'من أين يأتي الضوء؟', mid: 72, start: [58, Y0], corners: C4(X0, 141), name: [163, 68], pn: [[160, 46], [160, 92]],                       // شكل صفحة 16: البطارية يسار، الطبقات يمين، والمقاومة جوّه
    parts: [{ id: 'D', kind: 'led', at: [141, 68.5], a: T / 4, label: null, pn: [[141, 61.5], [141, 75.5]] }, { id: 'R', kind: 'res', at: [86, Y1], a: T / 2, label: [86, Y1 + 11] }, battery] },
];
export const byId = (id) => SCENES.find((s) => s.id === id);

/* المسار الكامل للإصبع: أسلاك ورموز بالترتيب، s بالملم من البداية */
export function pathOf(S) {
  const items = []; let at = S.start, len = 0, ci = 0; const R = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const wire = (pts) => { const P = [at, ...pts]; let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (l > 0.01) items.push({ wire: true, pts: P, s0: len, s1: len += l }); at = P[P.length - 1]; };
  for (const p of S.parts) {
    const sy = SYM[p.kind], u = R([1, 0], p.a), A = [p.at[0] - u[0] * sy.half, p.at[1] - u[1] * sy.half], B = [p.at[0] + u[0] * sy.half, p.at[1] + u[1] * sy.half];
    const w = []; while (ci < 4 && Math.abs(A[0] - at[0]) > 0.5 && Math.abs(A[1] - at[1]) > 0.5) { w.push(S.corners[ci]); at = w.length > 1 ? at : at; ci++; const c = w[w.length - 1]; if (Math.abs(A[0] - c[0]) < 0.5 || Math.abs(A[1] - c[1]) < 0.5) break; } if (Math.hypot(A[0] - at[0], A[1] - at[1]) > 0.05) wire([...w, A]);
    const strokes = sy.s.map(([pts, f0, f1, up]) => ({ pts: pts.map((q) => { const r = up ? q : R(q, p.a); return [p.at[0] + r[0], p.at[1] + r[1]]; }), f0, f1 }));
    items.push({ part: p, pts: [A, B], strokes, s0: len, s1: len += sy.half * 2 }); at = B;
  }
  wire([S.corners[3], S.start]); return { items, len };
}
// نقطة على المسار
export function pointAt(P, s) {
  s = Math.max(0, Math.min(P.len, s)); const it = P.items.find((i) => s <= i.s1) || P.items[P.items.length - 1]; let d = s - it.s0; for (let i = 1; i < it.pts.length; i++) { const a = it.pts[i - 1], b = it.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === it.pts.length - 1) { const t = l ? Math.min(1, d / l) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } d -= l; } return it.pts[0];
}
