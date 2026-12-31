// فيزياء الدائرة: بطارية ومقاومة وثنائي على التوالي
const VT = 0.025693;                                       // kT/q عند 300 K تقريباً
export const MAT = { si: { name: 'سليكون', vb: 0.7, is: 7.02767e-9, n: 1.80803 }, ge: { name: 'جرمانيوم', vb: 0.3, is: 2e-7, n: 1 } };
const led = (vf, n) => ({ vb: vf, n, is: 0.02 / Math.expm1(vf / (n * VT)) });       // vf عند 20 mA
export const LED = { red: { name: 'أحمر', hex: '#e02a20', glow: 0xff2a18, ...led(1.9, 1.9) }, yellow: { name: 'أصفر', hex: '#f2b10c', glow: 0xffc21a, ...led(2.05, 2) }, green: { name: 'أخضر', hex: '#1fa544', glow: 0x3dff5c, ...led(2.2, 2.2) }, blue: { name: 'أزرق', hex: '#2459e8', glow: 0x3f7bff, ...led(3.2, 2.8) } };
export const iOf = (d, v) => d.is * Math.expm1(Math.min(80, v / (d.n * VT)));
// bias: 1 أمامي، 0 مفتوح، -1 عكسي
export function solve(d, V, R, bias) {
  if (!bias || V <= 0) return { i: 0, vd: 0, vr: 0 }; const E = bias * V; let a = Math.min(0, E), b = Math.max(0, E); for (let k = 0; k < 70; k++) { const m = (a + b) / 2; (E - m) / R > iOf(d, m) ? a = m : b = m; } const vd = (a + b) / 2, i = iOf(d, vd); return { i, vd, vr: i * R };
}
// عرض منطقة الاستنزاف نسبةً لعرضها بدون جهد (√ حاجز الجهد الكلي)
export const depletion = (d, vd) => Math.sqrt(Math.max(0.05, (d.vb * 1.18 - vd) / (d.vb * 1.18)));
