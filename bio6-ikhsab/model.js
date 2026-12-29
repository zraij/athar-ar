// الإخصاب والزيجة - مقطع في قناة البيض. t من 0 الى 7
import { THREE, V3, Qz, E, seg, mix, vmix, add, clamp, PAL, ring, backdrop, organWall, drawRest, divide, rnd, chScale, rest, cellMat } from '../bio6-ar/bio.js';
export const id = 'ikhsab', title = 'الإخصاب والزيجة', MAX = 7, radius = 2.3, defaults = { t: 0, sperms: 9, names: true, membrane: true };
export const stages = [{ n: 'النطف تصل البيضة', short: 'الوصول' }, { n: 'نطفة واحدة تدخل', short: 'الدخول' }, { n: 'النواتان تتقاربان', short: 'النواتان' }, { n: 'الزيجة (الزايكوت)', short: 'الزيجة' }, { n: 'خليتان', short: 'خليتان' }, { n: '4 خلايا', short: '4 خلايا' }, { n: 'كتلة خلايا', short: 'كتلة' }, { n: 'جنين مبكر', short: 'جنين' }];
const REST = ['النطف (1س) تسبح نحو البيضة الناضجة (1س) داخل قناة البيض.', 'نطفة واحدة فقط تدخل البيضة، وتبقى النطف الأخرى خارجها.', 'نواة النطفة (أزرق) ونواة البيضة (أحمر)، في كل منهما نصف عدد الكروموسومات.',
  'اتحدت النواتان وعاد العدد الكامل 2س. الزيجة أول خلية جنينية، وفيها المادة الوراثية للأبوين.', 'الزيجة انقسمت انقساماً اعتيادياً، وكل خلية فيها 2س.', 'انقسام اعتيادي ثاني: أربع خلايا، والحجم الكلي لا يزداد.', 'يزداد عدد الخلايا ويصغر حجمها، ويبقى الحجم الكلي ثابتاً تقريباً.', 'جنين مبكر: طبقة خلايا تحيط بتجويف، وبداخله كتلة خلايا.'];
const MOVE = [['الاختراق', 'رأس نطفة واحدة يخترق غلاف البيضة.'], ['نواة النطفة تتحرر', 'يختفي الذنب، ونواة النطفة تكبر وتتجه نحو نواة البيضة.'], ['اتحاد النواتين', '1س من الأب + 1س من الأم = 2س'], ['انقسام اعتيادي أول', 'الكروموسومات تتضاعف وتنفصل، وتأخذ كل خلية 2س.'], ['انقسام اعتيادي ثاني', 'كل خلية من الخليتين تنقسم إلى خليتين.'], ['انقسامات متتالية', '4 ثم 8 ثم 16 خلية.'], ['تكوين الجنين المبكر', 'الخلايا تترتب حول تجويف مملوء بسائل.']];
export function phase(t) { const i = Math.round(t); if (Math.abs(t - i) < .06) return { i, title: stages[i].n, text: REST[i], still: true }; const j = Math.floor(t); return { i: j, title: MOVE[j][0], text: MOVE[j][1], still: false }; }
export function cards(s) {
  const t = s.t, z = t >= 2.75, n = t < 3.8 ? 1 : t < 4.8 ? 2 : t < 5.3 ? 4 : t < 5.75 ? 8 : 16, inn = t >= .85 ? 1 : 0;
  return [{ k: 'المجموعة', v: z ? '2س' : '1س + 1س', law: '1س + 1س = 2س', hot: z }, t < 3 ? { k: 'النطف الداخلة', v: `${inn} من ${s.sperms}`, law: 'نطفة واحدة فقط', hot: inn } : { k: 'عدد الخلايا', v: t > 6.4 ? 'كثيرة' : n, law: t > 6.4 ? 'حول تجويف' : n > 1 ? `2 × ${n / 2} = ${n}` : 'خلية واحدة', hot: n > 1 },
  { k: 'كروموسومات الخلية', v: z ? 4 : '2 + 2', law: z ? 'في النموذج 2س = 4' : 'في النموذج 1س = 2', hot: z }, { k: 'في الإنسان', v: z ? 46 : '23 + 23', law: '23 + 23 = 46' }];
}
export const controls = [{ key: 'sperms', type: 'range', label: 'عدد النطف حول البيضة', min: 1, max: 18, step: 1 }];
export const quiz = [
  { q: 'إذا أصبح عدد النطف حول البيضة 18، كم نطفة تدخلها؟', o: ['1', '9', '18'], a: 0, t: 1, s: { sperms: 18 } },
  { q: 'كم تصبح المجموعة الكروموسومية بعد اتحاد النواتين؟', o: ['1س', '2س', '4س'], a: 1, t: 3 },
  { q: 'أي انقسام يحوّل الزيجة إلى خليتين؟', o: ['اختزالي أول', 'اختزالي ثاني', 'اعتيادي'], a: 2, t: 3.55 }];
const Lf = [{ s: 0, c: 1 }, { s: 1, c: 1 }], Lm = [{ s: 0, c: 0 }, { s: 1, c: 0 }], LZ = [{ s: 0, c: 0 }, { s: 0, c: 1 }, { s: 1, c: 0 }, { s: 1, c: 1 }];
const RE = 1.0, W0 = [-.885, .15, .44];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
export function build(K) {
  const root = K.root, wall = organWall(1.98, 2.24, .80, ['#8c2740', '#cf5a70', '#e67f88'], { fold: .30, nf: 15, bump: .028, sh: .42 }); wall.renderOrder = 2; root.add(wall);
  const bd = backdrop(2.05, '#5a2146', '#1c0a22', .94); bd.position.z = -.34; root.add(bd);
  const cor = []; const NB = 330; for (let i = 0; i < NB; i++) { const y = 1 - 2 * (i + .5) / NB, a = i * 2.39996, r = Math.sqrt(1 - y * y), q = 1.115; if (Math.sin(a) * r > .34 && r > 0) continue; const _ = 0, q2 = 1.115 + rnd(i) * .05; cor.push({ p: [Math.cos(a) * r * q2, y * q2, Math.sin(a) * r * q2], r: .045 + rnd(i + 7) * .055, c: rnd(i + 3) > .5 ? ['#2f7d2a', '#b7ee74'] : ['#4c9a2a', '#e4ff9c'] }); }
  const corona = ring(K, cor, { uA0: .62, uA1: 1, dw: 1 }); root.add(corona);
  const zona = new THREE.Mesh(K.sg, cellMat({ in: '#8fbf4a', rim: '#f4ffd0', uR: 1.10, uA0: .02, uA1: .6, uBk: .05, uPow: 3.2, uMot: .1 })); zona.material.uniforms.uW0.value.set(...W0); zona.renderOrder = 200; root.add(zona);
  // جنين مبكر: قشرة + كتلة داخلية
  const shell = [], inner = [], NS = 74; for (let i = 0; i < NS; i++) { const y = 1 - 2 * (i + .5) / NS, a = i * 2.39996, r = Math.sqrt(1 - y * y); shell.push({ p: [Math.cos(a) * r * .88, y * .88, Math.sin(a) * r * .88], r: .165, c: PAL.amber }); }
  for (let i = 0; i < 24; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / 24) * .5, l = i % 3; inner.push({ p: [Math.cos(a) * q, -.56 + l * .13 + q * q * .35, Math.sin(a) * q], r: .135, c: PAL.rose }); }
  const cut = shell.filter(c => !(c.p[2] > .30 && c.p[1] > -.62 && c.p[0] > -.72 && c.p[0] < .72)); // شباك حتى ينشاف التجويف
  const bl = new THREE.Group(), sh = ring(K, cut, { uA0: .80, uA1: 1, dw: 1 }), shn = ring(K, cut.map(c => ({ p: c.p.map(x => x * 1.10), r: .07, c: ['#fff0b8', '#fffbe6'] })), { uA0: .9, ro: 6 }), im = ring(K, inner, { uA0: .85, uA1: 1, dw: 1 }), cav = new THREE.Mesh(K.sl, cellMat({ in: '#7fd4ff', rim: '#d9f5ff', uR: .74, uA0: .10, uA1: .5, uPow: 2.4, uMot: .15 })); cav.renderOrder = 7; bl.add(sh, shn, im, cav); root.add(bl);
  const halo = new THREE.Mesh(K.sl, new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); halo.renderOrder = 210; root.add(halo);
  // مواقع النطف الاخرى: موزعة حول البيضة
  const spots = []; for (let i = 0; i < 18; i++) { const a = [2.35, .62, 5.5, 4.12, 1.35, 4.75, .02, 3.72, 5.95, 1.95, 4.35, 1.0, 5.1, .33, 3.45, 2.62, 4.55, 1.62][i], z = [.25, .45, .3, .5, -.1, .2, .5, -.3, -.25, .55, -.2, .1, .6, -.2, -.2, .6, .62, .4][i]; spots.push(norm([Math.cos(a), Math.sin(a), z])); }
  const S = .138, qTo = d => { const v = new V3(...d).negate(); return new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), v); };
  // مراكز الخلايا
  const P4 = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * .47, b * .47, .0]);
  const pos4 = i => [P4[i][0], P4[i][1], (i === 0 || i === 3 ? .16 : -.16)];
  const F16 = []; for (let i = 0; i < 16; i++) { const y = 1 - 2 * (i + .5) / 16, a = i * 2.39996 + .4, r = Math.sqrt(1 - y * y); F16.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), pairUp = L => { const u = L.map((_, i) => i), o = []; while (u.length) { const a = u.shift(); let b = 0; u.forEach((x, k) => { if (dist(L[a], L[x]) < dist(L[a], L[u[b]])) b = k; }); o.push([a, u.splice(b, 1)[0]]); } return o; };
  const mid = (a, b) => norm(add(a, b)), P2 = pairUp(F16), M8 = P2.map(([a, b]) => mid(F16[a], F16[b])), P3 = pairUp(M8), M4 = P3.map(([a, b]) => mid(M8[a], M8[b])), C4 = [0, 1, 2, 3].map(i => { const sx = i % 2 ? 1 : -1, sy = i > 1 ? -1 : 1; return [sx * .47, sy * .47, sx * sy * -.16]; });
  const own = []; { const f = [0, 1, 2, 3]; M4.forEach((m, k) => { let b = 0; f.forEach((x, j) => { if (dist(m, C4[x]) < dist(m, C4[f[b]])) b = j; }); own[k] = f.splice(b, 1)[0]; }); }
  function draw(s, time) {
    const t = clamp(s.t, 0, MAX), hideM = !s.membrane; bd.material.uniforms.uT.value = time; [wall, bd].forEach(d => d.visible = !s.solo);
    const ca = 1 - E(t, 3.05, 3.7); corona.visible = ca > .02; corona.scale.setScalar(mix(1.28, 1, ca)); corona.material.uniforms.uAl.value = ca * (hideM ? .15 : 1); corona.material.depthWrite = ca > .97 && !hideM; corona.rotation.z = time * .04 - (1 - ca) * .5;
    // شباك بالغلاف قدام حتى ينشاف داخل البيضة
    const zu = zona.material.uniforms; zu.uAl.value = 1 - E(t, 6.35, 6.8); zona.visible = zu.uAl.value > .02; zu.uWave.value = t > .82 && t < 1.95 ? seg(t, .82, 1.75) : 0; zu.uTime.value = time;
    // باقي النطف
    const n = s.sperms - 1, gone = E(t, 1.7, 2.7);
    for (let i = 0; i < n; i++) { const d0 = spots[i % 18], ap = E(t, .0, .85), d = norm([d0[0], d0[1], mix(Math.max(d0[2], .42), d0[2], ap)]), ap_ = E(t, .0, .85), far = mix(1.72 + (i % 3) * .13, 1.40, ap), r = far + gone * .9 + Math.sin(time * 1.6 + i * 2.1) * .03 * (1 + gone), sd = [-d[1], d[0], 0], w = Math.sin(time * 1.1 + i) * .04; K.sperm({ p: add(d.map(x => x * r), sd, w), q: qTo(norm(add(d, sd, w * 1.4))), s: S, col: 'blue', amp: .12, ph: i * 1.3, len: 4.4, al: 1 - gone }); }
    // النطفة الفائزة
    const en = E(t, 0, .95), dd = mix(1.86, .74, en), fade = E(t, 1.15, 1.75), wp = W0.map(x => x * dd), pro = E(t, 1.2, 1.7);
    const mp = vmix(W0.map(x => x * .74), [-.36, .0, .12], E(t, 1.35, 2)), fp = vmix([.30, .06, .1], [.36, .0, .12], E(t, 1.2, 2)), RN = .30;
    if (t < 1.8) { K.sperm({ p: t < 1 ? wp : mp, q: qTo(W0), s: S * 1.12, col: 'blue', pair: t > .7 ? 'egg' : undefined, head: 1 - pro, mid: 1 - fade, grow: 1 - fade, amp: .10 * (1 - en * .4), len: 4.6, al: 1 - fade, cap: 1 - E(t, .55, .95) }); }
    halo.position.set(...W0.map(x => x * 1.08)); const hg = E(t, .5, .85) * (1 - E(t, .95, 1.5)); halo.visible = hg > .02 && s.halo !== false; halo.scale.setScalar(.10 + .22 * hg + .015 * Math.sin(time * 6)); halo.material.opacity = .32 * hg;
    if (t < 3) {
      K.cell({ p: [0, 0, 0], R: RE, col: 'amber', a0: .2, al: hideM ? .15 : 1, organ: hideM ? 0 : 1, gran: 1, wob: .012, glow: .10 * hg, pair: 'egg' });
      const u = E(t, 2.2, 2.8), D = (fp[0] - mp[0]) * (1 - u), R = RN * mix(1, 1.32, u), cx = (fp[0] + mp[0]) / 2, scF = chScale(RN, 2);
      const merge = t > 2;
      if (merge) { const a = [cx - D / 2, 0, .12], b = [cx + D / 2, 0, .12]; if (u > .985) K.nucleus({ pair: 'egg', p: [0, 0, .12], R: RN * 1.32, glow: .12 }); else { K.nucleus({ pair: 'egg', p: a, R, n: [1, 0, 0], D, c: ['#a9cdf5', '#eaf5ff'] }); K.nucleus({ pair: 'egg', p: b, R, n: [-1, 0, 0], D, c: ['#f7b8c6', '#fff0f3'] }); } }
      else { if (pro > .02) K.nucleus({ pair: 'egg', p: mp, R: RN * pro, c: ['#a9cdf5', '#eaf5ff'] }); K.nucleus({ pair: 'egg', p: fp, R: RN, c: ['#f7b8c6', '#fff0f3'] }); }
      const rz = RN * 1.32, sz = chScale(rz, 4);
      const put = (L, base, off, k0) => L.forEach((c, i) => { const r = rest(i, 2, RN * k0, time, off), z = rest(i * 2 + off, 4, rz, time, 0), k = E(t, 2.25, 2.9); K.chrom({ ...c, p: vmix(add(base, r.p), add([0, 0, .12], z.p), k), q: r.q.clone().slerp(z.q, k), sc: mix(scF * k0, sz, k), dup: 0 }); });
      put(Lf, fp, 1, 1); if (t >= 1) put(Lm, mp, 0, mix(.32, 1, pro)); else put(Lm, wp, 0, .32);
    } else if (t < 4) divide(K, { p: [0, 0, mix(.0, 0, 1)], A: [1, 0, 0], R0: RE * mix(1, .93, E(t, 3, 3.3)), R1: .60, D1: 1.0, list: LZ, type: 'mit', k: t - 3, col: 'amber', col2: 'amber', hideM, a0: .2, gran: 1 });
    else if (t < 5) { const k = t - 4; for (const q of [-1, 1]) divide(K, { p: [q * mix(.50, .47, E(k, .5, 1)), 0, q * -.0], A: norm([0, .94, -.32 * q]), R0: .60, R1: .475, D1: 1.0, list: LZ, type: 'mit', k, col: 'amber', col2: 'amber', hideM, a0: .2, gran: 1, seed: q > 0 ? 3 : 0 }); }
    else {
      const k8 = E(t, 5.08, 5.42), k16 = E(t, 5.52, 5.92), mo = 1 - E(t, 6.12, 6.55), br = 1 + .012 * Math.sin(time * 1.7);
      if (mo > .01) for (let g = 0; g < 4; g++) for (let h = 0; h < 2; h++) for (let j = 0; j < 2; j++) {
        if ((h && k8 < .02) || (j && k16 < .02)) continue; const m = P3[g][h], f = P2[m][j], i = g * 4 + h * 2 + j;
        let p = vmix(vmix(C4[own[g]], M8[m].map(x => x * .60), k8), F16[f].map(x => x * .66), k16); const R = mix(mix(.475, .42, k8), .35, k16); p = vmix(p.map(x => x * 1.3), p, mo);
        K.cell({ p, R: R * br * mix(.35, 1, mo), col: 'amber', a0: .22, al: hideM ? .15 : 1, nuc: R * mix(.56, .48, k8), organ: hideM ? 0 : mix(1, .5, k8), seed: i });
        if (k8 < .6) LZ.forEach((c, q) => { const r = rest(q, 4, R * .56, time, 0); K.chrom({ ...c, p: add(p, r.p), q: r.q, sc: chScale(R * .56, 4) * (1 - E(k8, .1, .6)), dup: 0 }); });
      }
    }
    const bk = E(t, 6.25, 6.85); bl.visible = bk > .02; bl.scale.setScalar(mix(.6, 1.1, bk) * (1 + .01 * Math.sin(time * 1.6))); bl.rotation.y = Math.sin(time * .35) * .22; for (const m of [sh, shn, im, cav]) m.material.uniforms.uAl.value = bk * (hideM && (m === sh || m === cav) ? .15 : 1); sh.material.depthWrite = im.material.depthWrite = !hideM && bk > .9;
    if (s.badges !== false) {
      const g = '#0E6B3B', r = '#C8452F', B = (p, k, al = 1) => K.badge(k + 'س', p, .21, al, k === 2 ? g : r);
      if (t < 1.25) B(add(wp, [0, .34, .3]), 1, 1 - E(t, 1.05, 1.2)); if (t < 1.4) B([.32, .52, 1.15], 1, 1 - E(t, 1.2, 1.4));
      const a = E(t, 1.7, 1.95) * (1 - E(t, 2.3, 2.45)); B([mp[0], .52, 1.1], 1, a); B([fp[0], .52, 1.1], 1, a); B([0, .66, 1.1], 2, E(t, 2.75, 2.95) * (1 - E(t, 3.2, 3.4)));
      const b2 = E(t, 3.8, 3.97) * (1 - E(t, 4.2, 4.4)); for (const q of [-1, 1]) B([q * .5, .52, .75], 2, b2); const b4 = E(t, 4.85, 4.98) * (1 - E(t, 5.1, 5.25)); for (let i = 0; i < 4; i++) B([(i % 2 ? .5 : -.5), i > 1 ? -.08 : .90, .7], 2, b4);
    }
  }
  function labels(s) {
    const t = s.t, i = Math.round(t); const w = [[-1.72, 1.25, .35], 'جدار قناة البيض'];
    if (Math.abs(t - i) > .3) { if (t > 3 && t < 5) return [[[-.45, .05, .5], 'خيوط المغزل'], w]; if (t > 2 && t < 3) return [[[.3, .05, .4], 'اتحاد النواتين']]; return [w]; }
    return [[w, [[.36, .06, .4], 'نواة البيضة 1س'], [[-1.72, .25, .1], 'نطفة 1س'], [[.9, -.72, .3], 'خلايا حول البيضة']], [[[-.74, .1, .1], 'رأس النطفة داخل البيضة'], [[1.05, .72, .3], 'النطف الأخرى خارجها']], [[[-.36, 0, .4], 'نواة النطفة'], [[.36, 0, .4], 'نواة البيضة']], [[[.1, .1, .5], 'نواة الزيجة'], [[-.86, -.5, .2], 'زيجة 2س']], [[[.7, .2, .4], 'خلية 2س'], [[-1.0, .5, .1], 'غلاف']], [[[.6, .5, .4], 'خلية 2س']], [[[.6, .4, .4], 'كتلة خلايا'], [[-1.0, .4, .1], 'غلاف']], [[[-.75, .6, .3], 'طبقة خلايا محيطة'], [[.1, .25, .2], 'تجويف'], [[.25, -.5, .4], 'كتلة خلايا داخلية']]][i];
  }
  return { draw, labels };
}
