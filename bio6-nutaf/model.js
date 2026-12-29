// تكوين النطف - مقطع في نبيب منوي. t من 0 الى 5
import { THREE, V3, Qz, E, seg, mix, vmix, add, clamp, PAL, ring, backdrop, organWall, drawRest, divide, rnd, chScale, rest } from '../bio6-ar/bio.js';
export const id = 'nutaf', title = 'تكوين النطف', MAX = 5, radius = 2.16, defaults = { t: 0, pairs: 2, names: true, membrane: true };
export const stages = [
  { n: 'خلية جرثومية', short: 'جرثومية', set: 2, cells: 1 }, { n: 'سليفات النطف', short: 'سليفات', set: 2, cells: 2 }, { n: 'خلية نطفية أولية', short: 'أولية', set: 2, cells: 1, dup: 1 },
  { n: 'خليتان نطفيتان ثانويتان', short: 'ثانوية', set: 1, cells: 2, dup: 1 }, { n: '4 أرومات نطف', short: 'أرومات', set: 1, cells: 4 }, { n: '4 نطف ناضجة', short: 'نطف', set: 1, cells: 4 }];
const REST = [
  'خلية ثنائية المجموعة الكروموسومية (2س) في بطانة النبيب المنوي داخل الخصية.', 'انقسمت الخلية الجرثومية انقساماً غير مباشر، فتكونت سليفات النطف وكلها 2س.',
  'توقفت السليفة عن الانقسام وكبر حجمها فأصبحت خلية نطفية أولية 2س، وكل كروموسوم فيها بكروماتيدين.', 'خليتان متساويتان في الحجم، في كل منهما نصف عدد الكروموسومات: 1س.',
  'أربع خلايا كروية متساوية في الحجم، كل منها 1س، وكل كروموسوم أصبح كروماتيداً واحداً.', 'أربع نطف ناضجة 1س. كل نطفة تتألف من رأس وقطعة وسطية وذنب.'];
const MOVE = [
  ['انقسام اعتيادي', 'الخلية الجرثومية تنقسم انقساماً غير مباشر، والعدد يبقى 2س.'], ['تضاعف ثم نمو', 'تتضاعف السليفات بانقسامات اعتيادية، ثم تنمو واحدة منها ويكبر حجمها.'],
  ['انقسام اختزالي أول', 'الكروموسومات المتماثلة تتقارن ثم تنفصل، فيقل العدد من 2س إلى 1س.'], ['انقسام اختزالي ثاني', 'الكروماتيدات تنفصل عن بعضها، والعدد يبقى 1س.'],
  ['التحول النطفي', 'يتغير شكل الأرومة الكروية وتركيبها، فيتكون الرأس والقطعة الوسطية والذنب.']];
export function phase(t) { const i = Math.round(t); if (Math.abs(t - i) < .06) return { i, title: stages[i].n, text: REST[i], still: true }; const j = Math.floor(t); return { i: j, title: MOVE[j][0], text: MOVE[j][1], still: false }; }
const setAt = t => t < 2.8 ? 2 : 1;
const cellsAt = t => t < .8 ? 1 : t < 1.4 ? 2 : t < 1.6 ? 4 : t < 2.8 ? 1 : t < 3.8 ? 2 : 4;
export function cards(s) {
  const t = s.t, k = setAt(t), n2 = s.pairs * 2, c = cellsAt(t);
  return [{ k: 'المجموعة', v: k + 'س', law: '1س = 2س ÷ 2', hot: k === 1 }, { k: 'عدد الخلايا', v: c, law: t >= 2 ? 'خلية أولية ← 4 نطف' : 'انقسام اعتيادي ×2' },
  { k: 'كروموسومات الخلية', v: k === 2 ? n2 : n2 / 2, law: k === 2 ? `2س = ${n2}` : `${n2} ÷ 2 = ${n2 / 2}`, hot: k === 1 }, { k: 'في خلية الإنسان', v: k === 2 ? 46 : 23, law: k === 2 ? '2س = 46' : '46 ÷ 2 = 23' }];
}
export const controls = [{ key: 'pairs', type: 'chips', label: '2س للخلية', opts: [[1, '2'], [2, '4'], [3, '6']] }];
export const quiz = [
  { q: 'خلية نطفية أولية فيها 2س = 6، كم كروموسوماً في الخلية النطفية الثانوية؟', o: ['3', '6', '12'], a: 0, t: 3, s: { pairs: 3 } },
  { q: 'أي انقسام يختزل العدد من 2س إلى 1س؟', o: ['الاعتيادي', 'الاختزالي الأول', 'الاختزالي الثاني'], a: 1, t: 2.55 },
  { q: 'ماذا ينتج من التحول النطفي؟', o: ['أرومات النطف', 'سليفات النطف', 'نطف ناضجة'], a: 2, t: 5 }];
const X2 = .66, R2 = .47, R4 = .335, X4 = [-1.02, -.34, .34, 1.02], up = t => mix(-.86, -.12, E(t, 0, 2));
const lists = p => { const L = []; const S = [0, 1, 2]; for (let i = 0; i < p; i++) L.push({ s: S[i], c: 0 }, { s: S[i], c: 1 }); return L; };
export function build(K) {
  const root = K.root, wall = organWall(1.78, 2.12, .86, ['#9a4f0c', '#cf8420', '#4f7a24'], { bump: .04 }); wall.renderOrder = 2; root.add(wall);
  const bd = backdrop(1.86, '#0e5f49', '#04251f', .94); bd.position.z = -.36; root.add(bd);
  const A = [], N = []; for (let k = 0; k < 2; k++) for (let i = 0; i < 34; i++) { const a = (i + k * .5) / 34 * Math.PI * 2, r = 1.63 - k * .03 + rnd(i + k * 50) * .03; A.push({ p: [Math.cos(a) * r, Math.sin(a) * r, k ? -.2 : .13], r: .148 + rnd(i * 3 + k) * .022, c: i % 3 ? PAL.emer : PAL.green }); }
  for (let i = 0; i < 25; i++) { const a = i / 25 * Math.PI * 2 + .05, r = 1.38; if (Math.abs(a - Math.PI * 1.5) < .55) continue; A.push({ p: [Math.cos(a) * r, Math.sin(a) * r, -.17], r: .125, c: PAL.teal }); }
  A.forEach(c => N.push({ p: add(c.p, [0, 0, c.r * .2]), r: c.r * .5, c: ['#c9b25a', '#fff2b0'] }));
  const lining = ring(K, A, { dw: 0 }), nuc = ring(K, N, { uA0: .9, ro: 4, sg: 12 }); root.add(nuc, lining); lining.renderOrder = 5;
  const vess = new THREE.Group(), vm = new THREE.MeshPhysicalMaterial({ color: '#c8641a', emissive: '#4a1a00', emissiveIntensity: .3, roughness: .4, clearcoat: .7 });
  for (let k = 0; k < 5; k++) { class Cu extends THREE.Curve { getPoint(s) { const a = k * 1.257 + s * 1.5, b = -1.0 + s * 2.6 + .3 * Math.sin(s * 7 + k); return new V3(Math.cos(a) * (1.95 + Math.cos(b) * .20), Math.sin(a) * (1.95 + Math.cos(b) * .20), Math.sin(b) * .47); } } vess.add(new THREE.Mesh(new THREE.TubeGeometry(new Cu(), 60, .018, 7), vm)); } root.add(vess);
  const deco = [wall, bd, lining, nuc, vess];
  function draw(s, time) {
    const t = clamp(s.t, 0, MAX), L = lists(s.pairs), hideM = !s.membrane, y = up(t), z = .22, c = [0, y, z]; bd.material.uniforms.uT.value = time;
    deco.forEach(d => d.visible = !s.solo); lining.material.uniforms.uTime.value = time;
    const pulse = .06 + .05 * Math.sin(time * 2);
    if (t < 1) divide(K, { p: c, A: [1, 0, 0], R0: .54, R1: .45, D1: .96, list: L, type: 'mit', k: t, col: 'emer', col2: 'green', hideM });
    else if (t < 1.5) { const k = (t - 1) * 2; for (const q of [-1, 1]) divide(K, { p: add([q * mix(.48, .50, E(k, .5, 1)), y, z], [0, 0, 0]), A: [0, 1, 0], R0: .45, R1: .36, D1: .76, list: L, type: 'mit', k, col: 'green', col2: 'green', hideM, seed: q < 0 ? 0 : 3 }); }
    else if (t < 2) {
      const k = (t - 1.5) * 2, g = E(k, .1, .9), o = E(k, 0, .62); let i = 0;
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const h = [a * .50, y + b * .38, z];
        if (i++ === 0) drawRest(K, { p: vmix(h, c, g), R: mix(.36, .76, g), list: L, dup: E(k, .45, .9), col: 'green', mixc: 'teal', mk: g, hideM, seed: 0 });
        else drawRest(K, { p: add(h, [a * .5 * o, b * .38 * o, -.35 * o]), R: .36 * (1 - o * .999), list: L, dup: 0, col: 'green', hideM, seed: 3 }); }
    } else if (t < 3) divide(K, { p: c, A: [1, 0, 0], R0: .76, R1: R2, D1: X2 * 2, list: L, type: 'm1', k: t - 2, col: 'teal', col2: 'blue', hideM });
    else {
      const ch = [[], []]; for (let i = 0; i < L.length; i += 2) { const w = (i / 2) % 2; ch[0].push(L[i + (w ? 1 : 0)]); ch[1].push(L[i + (w ? 0 : 1)]); }
      const m = t - 4;
      if (t < 4) for (const q of [0, 1]) divide(K, { p: [(q ? 1 : -1) * mix(X2, .68, E(t, 3.5, 4)), y + .0, z], A: [1, 0, 0], R0: R2, R1: R4, D1: .68, list: ch[q], type: 'm2', k: t - 3, col: 'blue', col2: 'blue', hideM, seed: q ? 3 : 0 });
      else for (let i = 0; i < 4; i++) {
        const li = ch[i >> 1], x = X4[i], lift = E(m, .1, .9), rise = [.36, .58, .58, .36][i], p0 = [x, y, z], sway = Math.sin(time * 1.3 + i * 1.7) * .05 * lift, hp = [x * mix(1, .86, lift) + sway, y + rise * lift + Math.sin(time * 1.1 + i) * .025 * lift, z], hd = E(m, .12, .5), hs = .23, q = Qz(-sway * 1.6 + (i - 1.5) * -.07 * lift);
        const k = E(m, .10, .72), rn = mix(R4 * .56, .15, E(m, 0, .45)), sc = chScale(R4 * .56, li.length) * mix(1, .62, E(m, .1, .5));
        // السايتوبلازم الزائد ينزل على الذنب ويختفي
        K.cell({ p: add(hp, [0, -mix(0, .42, k), 0]), R: R4 * (1 - .999 * E(m, .22, .82)), col: 'blue', al: hideM ? .1 : 1, organ: hideM ? 0 : 1 - E(m, .2, .6), seed: i % 2 ? 3 : 0, nuc: m < .4 ? rn * (1 - E(m, .15, .4)) : 0, np: hp });
        K.sperm({ p: hp, q, s: hs, head: hd, mid: E(m, .38, .7), grow: E(m, .42, .98), cap: E(m, .45, .8), amp: .13, len: 4.9, ph: i * 1.9 });
        li.forEach((cc, j) => { const r = rest(j, li.length, rn, time, i % 2 ? 3 : 0); K.chrom({ ...cc, p: add(hp, vmix(r.p, [(j - (li.length - 1) / 2) * .075, .015, .0], E(m, .15, .5))), q: r.q.clone().slerp(q, E(m, .15, .5)), sc: sc * mix(1, .92, E(m, .5, 1)), dup: 0 }); });
      }
    }
    if (s.badges !== false) {
      const col2 = '#0E6B3B', col1 = '#C8452F', B = (x, yy, k, al = 1) => K.badge(k + 'س', [x, yy, z + .55], .21, al, k === 2 ? col2 : col1);
      if (t < 1) { const a = E(t, .7, .95); B(0, y + .74, 2, 1 - a); for (const q of [-1, 1]) B(q * .48, y + .66, 2, a); }
      else if (t < 1.5) { const a = 1 - E(t, 1.2, 1.35); for (const q of [-1, 1]) B(q * .48, y + .66, 2, a); }
      else if (t < 3) { const a = E(t, 1.75, 1.95) * (1 - E(t, 2.56, 2.68)); B(0, y + .96, 2, a); for (const q of [-1, 1]) B(q * X2, y + .68, 1, E(t, 2.68, 2.85)); }
      else if (t < 4) { for (const q of [-1, 1]) B(q * X2, y + .68, 1, 1 - E(t, 3.4, 3.6)); X4.forEach(x => B(x, y + .52, 1, E(t, 3.75, 3.95))); }
      else X4.forEach((x, i) => B(x * mix(1, .86, E(t, 4.1, 4.9)), y + .52 + [.36, .58, .58, .36][i] * E(t, 4.1, 4.9) - .08 * E(t, 4.1, 4.9), 1));
    }
  }
  function labels(s) {
    const t = s.t, y = up(t), z = .22, i = Math.round(t); const w = [[-1.72, 1.02, .35], 'جدار النبيب المنوي'], g = [[1.55, .62, .22], 'خلايا جرثومية'];
    if (Math.abs(t - i) > .3) { if (t > 2.2 && t < 2.8) return [[[0, y + .3, z + .2], 'كروموسومات متماثلة'], [[-.62, y, z + .1], 'خيوط المغزل']]; if (t > 3.3 && t < 3.7) return [[[-.62, y + .1, z + .2], 'كروماتيدات'], [[.9, y - .1, z + .1], 'خيوط المغزل']]; if (t > 4.3 && t < 4.7) return [[[X4[3] * .93, y + .3, z], 'رأس'], [[X4[0] * .95, y - .2, z], 'ذنب']]; return [w, g]; }
    return [[w, g, [[.2, y + .1, z + .3], 'نواة']], [w, [[.43, y + .1, z + .3], 'سليفة النطفة']], [w, [[.3, y + .15, z + .4], 'كروموسومان متماثلان'], [[-.6, y - .3, z + .3], 'خلية نطفية أولية']], [[[X2, y + .15, z + .3], 'خلية نطفية ثانوية'], [[-X2 - .06, y + .05, z + .3], 'كروموسوم بكروماتيدين']], [[[X4[3], y, z + .3], 'أرومة نطفة'], [[X4[0], y + .05, z + .2], 'كروماتيد واحد']],
    [[[.88, y + .52, z + .1], 'رأس'], [[-.86, y + .16, z + .1], 'قطعة وسطية'], [[.88, y - .35, z], 'ذنب']]][i];
  }
  return { draw, labels };
}
