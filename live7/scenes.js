// الصفحات الحية للفصل السابع: نفس الهندسة تطبع الورقة المنقّطة وتبني اللوحة
// القياسات بالملم داخل إطار الرسم
export const PANEL = { w: 182, h: 130 }, PAGE = { w: 210, h: 297, x: 14, y: 100 };   // مكان الإطار على الورقة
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
const box = (x0, y0, x1, y1) => [[x0, y1], [x1, y1], [x1, y0], [x0, y0], [x0, y1]];   // يبدأ من الزاوية السفلى اليسرى
// ترتيب القطع مع التيار الاصطلاحي. الدائرتان بنفس ترتيب كتاب الوزارة: شكل 27 وشكل 32
export const SCENES = [
  { id: 'bands', n: 1, model: 'bands', title: 'حزم الطاقة', sub: 'سخّن المادة وشوف الإلكترون يعبر الثغرة', cam: { phi: 1.16, w: 9.6, h: 6.6, y: 2.1, lens: 3.3 }, start: [38, 112],
    strokes: [{ pts: [[38, 112], [38, 20], [34.5, 26], [38, 20], [41.5, 26]], c: '#0b2559' }, { pts: box(38, 84, 128, 104), c: '#d98310' }, { pts: box(38, 36, 128, 56), c: '#1b6fd8' }] },
  { id: 'crystal', n: 2, model: 'crystal', title: 'بلورة السليكون والتطعيم', sub: 'ضيف أنتيمون أو بورون وشوف النوع N والنوع P', cam: { phi: 0.72, w: 10.2, h: 6.4, y: 0.5, lens: 4.4 }, start: [91, 77.5],
    strokes: [[91, 63.5], [115.5, 63.5], [91, 39], [66.5, 63.5], [91, 88]].map(([x, y], i) => ({ pts: arc(x, y, 14, [T / 4, T / 2, T / 4, 0, -T / 4][i], [T / 4, T / 2, T / 4, 0, -T / 4][i] + T, 40), c: i ? '#d98310' : '#7c3aa8' })) },
  { id: 'diode', n: 3, title: 'الثنائي البلوري pn', sub: 'الانحياز الأمامي والعكسي', mid: 91, start: [52, Y0], corners: C4(X0, X1),     // تبدأ من النقطة الحمراء وتمشي مع التيار
    parts: [{ id: 'K', kind: 'key', at: [70, Y0], a: 0, label: [70, Y0 - 13.5] }, { id: 'D', kind: 'diode', at: [115, Y0], a: 0, label: [115, Y0 - 13.5], pn: [[103, Y0 + 13.5], [127, Y0 + 13.5]] }, { id: 'A', kind: 'amp', at: [122, Y1], a: T / 2, label: null },
      { id: 'V', kind: 'cell', at: [72, Y1], a: T / 2, label: [72, Y1 - 15], signs: [[58.5, Y1 - 8.5], [85.5, Y1 - 8.5]] }, { id: 'R', kind: 'res', at: [X0, 68.5], a: -T / 4, label: [X0 - 13, 68.5] }],
    tags: { K: [70, 19], A: [122, 121], R: [50, 68.5], V: [72, 86], D: [115, 17], P: [103, 46], N: [127, 46], a: [52, 92], b: [92, 92] } },
  { id: 'led', n: 4, title: 'الثنائي الباعث للضوء LED', sub: 'من أين يأتي الضوء؟', mid: 105, start: [134, Y0], corners: C4(148, 56),
    parts: [{ id: 'R', kind: 'res', at: [103, Y0], a: T / 2, label: [103, Y0 + 11] }, { id: 'D', kind: 'led', at: [56, 68.5], a: T / 4, label: null, pn: [[49, 61.5], [63, 75.5]] },
      { id: 'V', kind: 'cell', at: [148, 68.5], a: -T / 4, label: [163, 68.5], signs: [[138.5, 59.5], [138.5, 78]] }],
    tags: { R: [106, 48], V: [125, 68.5], D: [33, 68.5], P: [70, 50], N: [70, 88], a: [162, 56], b: [162, 82], ray: [82, 69] } },
  { id: 'transistor', n: 5, model: 'transistor', title: 'الترانزستور', sub: 'الباعث والقاعدة والجامع من الداخل', cam: { phi: 0.98, w: 10.4, h: 5.2, y: 0.9, lens: 3.4 }, start: [14, 72],
    strokes: [{ pts: [[14, 72], [32, 72]], c: '#5b6b86' }, { pts: [[32, 72], [32, 50], [150, 50], [150, 94], [32, 94], [32, 72]], c: '#1b6fd8' }, { pts: [[79, 50], [79, 94]], c: '#d98310' }, { pts: [[91, 94], [91, 50]], c: '#d98310' }, { pts: [[85, 50], [85, 30]], c: '#5b6b86' }, { pts: [[150, 72], [168, 72]], c: '#5b6b86' }] },
];
export const byId = (id) => SCENES.find((s) => s.id === id);

/* المسار الكامل للإصبع: أسلاك ورموز بالترتيب، s بالملم من البداية */
export function pathOf(S) {
  if (S.strokes) { let len = 0; const items = S.strokes.map(({ pts, c }) => { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { wire: true, pts, c, s0: len, s1: len += l }; }); return { items, len }; }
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
