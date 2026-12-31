// التتبع: يلگي إطار الرسم على ورقة الملزمة بصورة الكاميرا ويحسب وضعه بالفراغ
// كل صفحة حية بيها 4 مربعات بزوايا الإطار، وأرقامها تحدد أي صفحة. عرض الإطار = 10 وحدات والمركز بنصه.
import { PANEL, MARK } from './scenes.js';
export const CODES = [0x7418,0xe07e,0xa742,0xef8c,0xdda1,0x4b1e,0x5774,0x22dc];      // 0-3 صفحة الثنائي، 4-7 صفحة LED: فوق يسار، فوق يمين، جوه يمين، جوه يسار
const { abs, hypot, min, max, round, floor, sqrt, exp, PI } = Math;
const clamp = (x, a, b) => min(b, max(a, x));

/* ---------- مواقع زوايا المربعات بوحدات المشهد ---------- */
const U = 10 / PANEL.w, PH = 10 * PANEL.h / PANEL.w, m0 = MARK.inset, m1 = PANEL.w - MARK.inset - MARK.size, m2 = PANEL.h - MARK.inset - MARK.size, S = MARK.size;
export const MARKS = [[m0, m0], [m1, m0], [m1, m2], [m0, m2]].map(([x, y]) => [[x, y], [x + S, y], [x + S, y + S], [x, y + S]].map(([a, b]) => [a * U - 5, b * U - PH / 2]));
const rot = (c) => { let v = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) v = (v << 1) | ((c >> (15 - ((3 - x) * 4 + y))) & 1); return v; };
const ROTS = CODES.map((c) => { const o = [c]; for (let i = 0; i < 3; i++) o.push(rot(o[i])); return o; });
const bits = (x) => { let n = 0; while (x) { x &= x - 1; n++; } return n; };

/* ---------- جبر صغير ---------- */
function solve(A, b, n) { // غاوس مع اختيار المحور
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (abs(A[r * n + i]) > abs(A[p * n + i])) p = r;
    if (abs(A[p * n + i]) < 1e-14) return null;
    if (p !== i) { for (let c = 0; c < n; c++) { const t = A[i * n + c]; A[i * n + c] = A[p * n + c]; A[p * n + c] = t; } const t = b[i]; b[i] = b[p]; b[p] = t; }
    for (let r = i + 1; r < n; r++) { const f = A[r * n + i] / A[i * n + i]; if (!f) continue; for (let c = i; c < n; c++) A[r * n + c] -= f * A[i * n + c]; b[r] -= f * b[i]; }
  }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i * n + c] * b[c]; b[i] = s / A[i * n + i]; }
  return b;
}
// src و dst قوائم نقاط [x,y]
export function homography(src, dst) {
  const norm = (P) => { let x = 0, y = 0, s = 0; for (const p of P) { x += p[0]; y += p[1]; } x /= P.length; y /= P.length; for (const p of P) s += hypot(p[0] - x, p[1] - y); return [x, y, P.length * Math.SQRT2 / (s || 1)]; };
  const [ax, ay, as] = norm(src), [bx, by, bs] = norm(dst), A = new Float64Array(64), b = new Float64Array(8), r = new Float64Array(9);
  const row = (v) => { for (let i = 0; i < 8; i++) { b[i] += v[i] * v[8]; for (let j = 0; j < 8; j++) A[i * 8 + j] += v[i] * v[j]; } };
  for (let i = 0; i < src.length; i++) {
    const X = (src[i][0] - ax) * as, Y = (src[i][1] - ay) * as, u = (dst[i][0] - bx) * bs, v = (dst[i][1] - by) * bs;
    r.set([X, Y, 1, 0, 0, 0, -u * X, -u * Y, u]); row(r); r.set([0, 0, 0, X, Y, 1, -v * X, -v * Y, v]); row(r);
  }
  const h = solve(A, b, 8); if (!h) return null; const H = [...h, 1];
  // رجّع التطبيع: inv(Tb) * H * Ta
  const M = []; for (let i = 0; i < 3; i++) { const a = H[i * 3], c = H[i * 3 + 1], d = H[i * 3 + 2]; M.push(a * as, c * as, d - a * as * ax - c * as * ay); }
  const o = []; for (let j = 0; j < 3; j++) { o[j] = M[j] / bs + bx * M[6 + j]; o[3 + j] = M[3 + j] / bs + by * M[6 + j]; o[6 + j] = M[6 + j]; }
  const k = o[8]; return abs(k) < 1e-12 ? o : o.map((q) => q / k);
}
export const apply = (H, x, y) => { const w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };

/* ---------- الصورة ---------- */
let G, B, I, L, Q , SW = 0, SH = 0;
export function setFrame(rgba, w, h) { // رمادي + عتبة محلية
  if (w !== SW || h !== SH) { SW = w; SH = h; G = new Uint8Array(w * h); B = new Uint8Array(w * h); L = new Int32Array(w * h); Q = new Int32Array(w * h); I = new Uint32Array((w + 1) * (h + 1)); }
  for (let i = 0, j = 0, n = w * h; i < n; i++, j += 4) { const r = rgba[j], g = rgba[j + 1], b = rgba[j + 2]; G[i] = (r * 77 + g * 151 + b * 28) >> 8; }
  const W1 = w + 1; for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += G[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } }
  const r = max(6, round(max(w, h) / 26));
  for (let y = 0; y < h; y++) {
    const y0 = max(0, y - r), y1 = min(h, y + r + 1); for (let x = 0; x < w; x++) {
      const x0 = max(0, x - r), x1 = min(w, x + r + 1), n = (x1 - x0) * (y1 - y0), s = I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0];
      B[y * w + x] = G[y * w + x] * n < s * 0.84 - n * 2 ? 1 : 0;
    }
  }
}
export const frameSize = () => [SW, SH];
const gray = (x, y) => { x = clamp(x - 0.5, 0, SW - 1.001); y = clamp(y - 0.5, 0, SH - 1.001); const a = x | 0, b = y | 0, u = x - a, v = y - b, i = b * SW + a; return (G[i] * (1 - u) + G[i + 1] * u) * (1 - v) + (G[i + SW] * (1 - u) + G[i + SW + 1] * u) * v; };

/* ---------- الأجسام المتصلة وحدودها ---------- */
function blobs(bin, lo, hi) {
  const w = SW, h = SH, out = []; L.fill(0); let id = 0;
  for (let s = 0, n = w * h; s < n; s++) {
    if (!bin[s] || L[s]) continue; id++; let top = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, c = 0; Q[top++] = s; L[s] = id;
    while (top) { const p = Q[--top], x = p % w, y = (p / w) | 0; c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x > 0 && bin[p - 1] && !L[p - 1]) { L[p - 1] = id; Q[top++] = p - 1; } if (x < w - 1 && bin[p + 1] && !L[p + 1]) { L[p + 1] = id; Q[top++] = p + 1; } if (y > 0 && bin[p - w] && !L[p - w]) { L[p - w] = id; Q[top++] = p - w; } if (y < h - 1 && bin[p + w] && !L[p + w]) { L[p + w] = id; Q[top++] = p + w; } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (min(bw, bh) < lo || max(bw, bh) > hi) continue; out.push({ id, s, c, x0, y0, x1, y1, bw, bh });
  } return out;
}
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
function border(b) { // المشي على الحد الخارجي
  const w = SW, h = SH, id = b.id, at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && L[y * w + x] === id, x0 = b.s % w, y0 = (b.s / w) | 0, P = []; let x = x0, y = y0, d = 7, n = 0; const lim = 4 * (b.bw + b.bh) + 40;
  do { P.push([x + 0.5, y + 0.5]); let k = 0; d = (d + 6) % 8; for (; k < 8; k++) { if (at(x + DX[d], y + DY[d])) break; d = (d + 1) % 8; } if (k === 8) break; x += DX[d]; y += DY[d]; } while ((x !== x0 || y !== y0) && n++ < lim); return P;
}
const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
function quadOf(P) { // أبعد نقاط الحد عن بعضها = زوايا المربع
  let cx = 0, cy = 0; for (const p of P) { cx += p[0]; cy += p[1]; } cx /= P.length; cy /= P.length; const far = (f) => { let b = 0, v = -1e9; for (let i = 0; i < P.length; i++) { const q = f(P[i]); if (q > v) { v = q; b = i; } } return [b, v]; };
  const [a] = far((p) => (p[0] - cx) ** 2 + (p[1] - cy) ** 2), A = P[a], [c, dd] = far((p) => (p[0] - A[0]) ** 2 + (p[1] - A[1]) ** 2), C = P[c], D = sqrt(dd) || 1, side = (p) => ((C[0] - A[0]) * (p[1] - A[1]) - (C[1] - A[1]) * (p[0] - A[0])) / D, [b, vb] = far(side), [e, ve] = far((p) => -side(p));
  if (vb < D * 0.15 || ve < D * 0.15) return null; const idx = [a, b, c, e].sort((x, y) => x - y), q = idx.map((i) => P[i]); let m = 0;
  for (let k = 0; k < 4; k++) { const s = q[k], t = q[(k + 1) % 4], l = hypot(t[0] - s[0], t[1] - s[1]) || 1; for (let i = idx[k], end = k < 3 ? idx[k + 1] : idx[0] + P.length; i <= end; i++) { const p = P[i % P.length]; m = max(m, abs((t[0] - s[0]) * (p[1] - s[1]) - (t[1] - s[1]) * (p[0] - s[0])) / l); } }
  if (m > 1.4 + D * 0.045) return null; return area(q) < 0 ? q.reverse() : q;
}
/* تدقيق الأضلاع: أعلى فرق إضاءة على العمود، وبعدها خط بأقل خطأ. sign=+1 الداخل أغمق */
function refine(q, reach, sign, n = 14, cut = 0.16) {
  const lines = []; let sup = 1; for (let k = 0; k < 4; k++) {
    const a = q[k], b = q[(k + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; let pts = []; // العمود لبرّه
    for (let i = 0; i < n; i++) {
      const t = cut + (1 - 2 * cut) * i / (n - 1), x = a[0] + dx * t, y = a[1] + dy * t; if (x < 2 || y < 2 || x > SW - 2 || y > SH - 2) continue; let best = 6, bs = null; const g = (s) => sign * (gray(x + nx * (s + 0.75), y + ny * (s + 0.75)) - gray(x + nx * (s - 0.75), y + ny * (s - 0.75)));
      for (let s = -reach; s <= reach; s += 0.5) { const v = g(s); if (v > best) { best = v; bs = s; } }
      if (bs === null) continue; const p = g(bs - 0.5), r = g(bs + 0.5), den = p - 2 * best + r, off = den < 0 ? clamp(0.25 * (p - r) / den, -0.5, 0.5) : 0; pts.push([x + nx * (bs + off), y + ny * (bs + off)]);
    }
    const all = n; let fit = null; for (let it = 0; it < 3 && pts.length >= 4; it++) { let mx = 0, my = 0, xx = 0, xy = 0, yy = 0; for (const p of pts) { mx += p[0]; my += p[1]; } mx /= pts.length; my /= pts.length; for (const p of pts) { const u = p[0] - mx, v = p[1] - my; xx += u * u; xy += u * v; yy += v * v; } const th = 0.5 * Math.atan2(2 * xy, xx - yy); fit = [mx, my, Math.cos(th), Math.sin(th)]; const e = pts.map((p) => abs((p[0] - mx) * fit[3] - (p[1] - my) * fit[2])), s = e.slice().sort((u, v) => u - v)[e.length >> 1]; pts = pts.filter((_, i) => e[i] <= max(0.35, s * 2.5)); }
    lines.push(fit && pts.length >= 4 ? fit : null); sup = min(sup, pts.length / all);
  }
  if (lines.some((l) => !l)) return null;
  const X = (a, b) => { const d = a[2] * b[3] - a[3] * b[2]; if (abs(d) < 0.05) return null; const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / d; return [a[0] + a[2] * t, a[1] + a[3] * t]; };
  const o = [0, 1, 2, 3].map((k) => X(lines[(k + 3) % 4], lines[k])); if (!o.every(Boolean)) return null; o.sup = sup; return o;
}

/* ---------- مربعات ورقة الرسم ---------- */
const UNIT = [[0, 0], [1, 0], [1, 1], [0, 1]];
export function findMarkers() {
  const got = [], lo = max(7, max(SW, SH) / 80);
  for (const b of blobs(B, lo, max(SW, SH) * 0.3)) {
    const f = b.c / (b.bw * b.bh); if (f < 0.28 || b.bw / b.bh > 4 || b.bh / b.bw > 4) continue; const P = border(b); let q = P.length > 20 && quadOf(P); if (!q) continue;
    const side = sqrt(abs(area(q))); if (side < lo) continue; const r = refine(q, max(1.5, side * 0.1), 1, 12, 0.14); if (!r || r.some((p, i) => hypot(p[0] - q[i][0], p[1] - q[i][1]) > side * 0.3)) continue; q = r;
    const H = homography(UNIT, q); if (!H) continue; const v = new Float32Array(36); let mn = 255, mx = 0;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { let s = 0; for (const [u, w] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) { const p = apply(H, (x + u) / 6, (y + w) / 6); s += gray(p[0], p[1]); } s /= 5; v[y * 6 + x] = s; mn = min(mn, s); mx = max(mx, s); }
    if (mx - mn < 40) continue; const th = (mn + mx) / 2; let bad = 0, code = 0; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const d = v[y * 6 + x] < th ? 1 : 0; if (x === 0 || y === 0 || x === 5 || y === 5) bad += 1 - d; else code = (code << 1) | d; }
    if (bad > 2) continue; let hit = null; ROTS.forEach((R, id) => R.forEach((c, k) => { const e = bits(c ^ code); if (e <= 2 && (!hit || e < hit.e)) hit = { id, k, e }; })); if (!hit) continue;
    const old = got.find((m) => m.id === hit.id); const m = { id: hit.id, e: hit.e, side, q: [0, 1, 2, 3].map((i) => q[(i + hit.k) % 4]) }; if (!old) got.push(m); else if (m.e < old.e) got[got.indexOf(old)] = m;
  } return got;
}

/* ---------- الوضع بالفراغ ---------- */
// البعد البؤري يتعلّم من ميلان الورقة، ويبدأ من قيمة الموبايل المعتادة
export class Focal {
  constructor(long) { this.long = long; const g = 1 / (0.78 * 0.78), w = 1e-3; this.a = w; this.b = w * g; }
  add(H, cx, cy) {
    const s = this.long, h = [(H[0] - cx * H[6]) / s, (H[1] - cx * H[7]) / s, 0, (H[3] - cy * H[6]) / s, (H[4] - cy * H[7]) / s, 0, H[6], H[7]], n = h[0] ** 2 + h[1] ** 2 + h[3] ** 2 + h[4] ** 2 || 1;
    const a1 = (h[0] * h[1] + h[3] * h[4]) / n, b1 = h[6] * h[7] / n, a2 = (h[0] ** 2 + h[3] ** 2 - h[1] ** 2 - h[4] ** 2) / n, b2 = (h[6] ** 2 - h[7] ** 2) / n;
    // a·g + b = 0 مع g = 1/f². الوزن حسب قوة الميلان (b)
    const A = b1 * b1 + b2 * b2, C = a1 * b1 + a2 * b2; if (A < 1e-9) return; const f2 = -C / A; if (f2 < 0.25 || f2 > 2.2) return; const w = min(1, A * 12) * 0.02; this.a += w; this.b += w / f2; if (this.a > 0.6) { this.a *= 0.5; this.b *= 0.5; }
  }
  get f() { return clamp(1 / sqrt(this.b / this.a), 0.6, 1.3) * this.long; }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len3 = (a) => hypot(a[0], a[1], a[2]);
export function poseFromH(H, f, cx, cy) {
  const c = (j) => [(H[j] - cx * H[6 + j]) / f, (H[3 + j] - cy * H[6 + j]) / f, H[6 + j]]; let a = c(0), b = c(1), t = c(2); let k = 2 / (len3(a) + len3(b)); if (t[2] * k < 0) k = -k; a = a.map((x) => x * k); b = b.map((x) => x * k); t = t.map((x) => x * k);
  const m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], lm = len3(m), ld = len3(d); for (let i = 0; i < 3; i++) { m[i] /= lm; d[i] /= ld; } // تعامد متناظر
  a = m.map((x, i) => (x + d[i]) * Math.SQRT1_2); b = m.map((x, i) => (x - d[i]) * Math.SQRT1_2); const z = cross(a, b); return { R: [a[0], b[0], z[0], a[1], b[1], z[1], a[2], b[2], z[2]], t };
}
export function project(P, f, cx, cy, x, y) { const { R, t } = P, X = R[0] * x + R[1] * y + t[0], Y = R[3] * x + R[4] * y + t[1], Z = R[6] * x + R[7] * y + t[2]; return [cx + f * X / Z, cy + f * Y / Z]; }
export function polish(P, src, dst, f, cx, cy, iters = 5) { // تصغير خطأ الإسقاط
  let R = P.R.slice(), t = P.t.slice(), last = 1e18, best = { R, t }; for (let it = 0; it <= iters; it++) {
    const A = new Float64Array(36), g = new Float64Array(6); let e = 0; for (let i = 0; i < src.length; i++) {
      const x = src[i][0], y = src[i][1], rx = R[0] * x + R[1] * y, ry = R[3] * x + R[4] * y, rz = R[6] * x + R[7] * y, X = rx + t[0], Y = ry + t[1], Z = rz + t[2], iz = 1 / Z, u = f * X * iz + cx - dst[i][0], v = f * Y * iz + cy - dst[i][1]; e += u * u + v * v;
      const du = [f * iz, 0, -f * X * iz * iz], dv = [0, f * iz, -f * Y * iz * iz]; for (const [d, r] of [[du, u], [dv, v]]) { const J = [d[2] * ry - d[1] * rz, d[0] * rz - d[2] * rx, d[1] * rx - d[0] * ry, d[0], d[1], d[2]]; for (let a = 0; a < 6; a++) { g[a] -= J[a] * r; for (let b = 0; b < 6; b++) A[a * 6 + b] += J[a] * J[b]; } }
    }
    if (e < last) { last = e; best = { R, t, err: sqrt(e / src.length) }; } else if (e > last * 1.5) break; if (it === iters) break; for (let a = 0; a < 6; a++) A[a * 7] *= 1 + 1e-6; const s = solve(A, g, 6); if (!s) break;
    const th = hypot(s[0], s[1], s[2]), k = th < 1e-9 ? [0, 0, 0] : [s[0] / th, s[1] / th, s[2] / th], c = Math.cos(th), q = Math.sin(th), w = 1 - c, D = [c + k[0] * k[0] * w, k[0] * k[1] * w - k[2] * q, k[0] * k[2] * w + k[1] * q, k[1] * k[0] * w + k[2] * q, c + k[1] * k[1] * w, k[1] * k[2] * w - k[0] * q, k[2] * k[0] * w - k[1] * q, k[2] * k[1] * w + k[0] * q, c + k[2] * k[2] * w];
    const N = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) N[i * 3 + j] = D[i * 3] * R[j] + D[i * 3 + 1] * R[3 + j] + D[i * 3 + 2] * R[6 + j]; R = N; t = [t[0] + s[3], t[1] + s[4], t[2] + s[5]];
  } return best;
}

/* ---------- تنعيم يهدّي الرجفة وما يتأخر بالحركة ---------- */
class Euro { constructor(c, b) { this.c = c; this.b = b; } a(f, dt) { const r = 2 * PI * f * dt; return r / (r + 1); } step(x, dt) { if (this.x === undefined) { this.x = x; this.d = 0; return x; } const d = (x - this.x) / dt; this.d += (d - this.d) * this.a(1.5, dt); this.x += (x - this.x) * this.a(this.c + this.b * abs(this.d), dt); return this.x; } }

/* ---------- المتتبّع: لقطة تدخل، ووضع يطلع ---------- */
export class Tracker {
  constructor(still = false) { this.still = still; this.reset(); }
  reset() { this.kind = null; this.quad = null; this.flt = null; this.focal = null; this.seen = 0; this.pose = null; }
  // يرجع null إذا ما لگى الورقة
  update(rgba, w, h, dt = 0.033) {
    if (!this.focal || this.focal.long !== max(w, h)) this.focal = new Focal(max(w, h)); const cx = w / 2, cy = h / 2; setFrame(rgba, w, h); let src = null, dst = null, kind = null; const M = findMarkers();
    const g = [M.filter((m) => m.id < 4), M.filter((m) => m.id > 3)], page = g[1].length > g[0].length ? 1 : 0, set = g[page]; if (set.length >= 2) { src = []; dst = []; for (const m of set) { src.push(...MARKS[m.id % 4]); dst.push(...m.q); } kind = page; } if (!src) { this.lost(); return null; }
    let H = homography(src, dst); if (!H) { this.lost(); return null; } if (set.length >= 3) this.focal.add(H, cx, cy);
    const f = this.focal.f; let P = polish(poseFromH(H, f, cx, cy), src, dst, f, cx, cy); if (set.length > 2 && P.err > 4) { this.lost(); return null; }
    const ph = PH, C = [[-5, -ph / 2], [5, -ph / 2], [5, ph / 2], [-5, ph / 2]]; let q = C.map((p) => project(P, f, cx, cy, p[0], p[1]));
    if (this.kind !== kind) { this.flt = null; this.seen = 0; } if (!this.still) { const s = max(w, h); const jump = this.quad && this.flt && max(...q.map((p, i) => hypot(p[0] - this.quad[i][0], p[1] - this.quad[i][1]))) > s * 0.12; if (!this.flt || jump) this.flt = q.map(() => [new Euro(1.6, 38), new Euro(1.6, 38)]); q = q.map((p, i) => [this.flt[i][0].step(p[0] / s, dt) * s, this.flt[i][1].step(p[1] / s, dt) * s]); H = homography(C, q); P = polish(poseFromH(H, f, cx, cy), C, q, f, cx, cy, 4); }
    else H = homography(C, q);
    let mv = 0; if (this.quad) q.forEach((p, i) => { mv = max(mv, hypot(p[0] - this.quad[i][0], p[1] - this.quad[i][1])); }); this.move = this.quad ? mv / max(w, h) : 1; this.kind = kind; this.quad = q; this.H = H; this.ph = ph; this.seen++; this.miss = 0; this.side = min(...set.map((m) => m.side)); this.pose = { ...P, f, cx, cy, w, h }; return this;
  }
  lost() { this.miss = (this.miss || 0) + 1; if (this.miss > 12) { this.quad = null; this.flt = null; this.seen = 0; if (this.miss > 40) this.kind = null; } }
}

