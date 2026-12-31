// الملزمة الحيّة، الفصل السابع. المراحل: بداية ← رسم ← انفتاح ← تجربة ← ركوب
import { SCENES, byId, PANEL, pathOf, pointAt } from './scenes.js';
import { solve, depletion, iOf, MAT, LED } from './sim.js';
import { Stage, toW } from './stage.js';
import { clamp } from './parts.js';
import { Ride, Z } from './ride.js';
import { Camera } from './camera.js';
import { Hand } from './hand.js';

const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const BASE = { V: 3, R: 100, bias: 1, mat: 'si', col: 'red' };
let S = byId(location.hash.slice(1)) || SCENES[0], st = { ...BASE }, G, ride, cam, hand, phase = 'start', mode = 'touch', auto = false, last = 0, clock = 0, tr = 0, imgs = {}, tip = null, lostT = 0, page = 0;

/* ---------- الفيزياء ---------- */
function calc() { st.led = S.id === 'led'; st.d = st.led ? LED[st.col] : MAT[st.mat]; st.vb = st.d.vb; st.sim = solve(st.d, st.V, st.R, st.bias); st.dep = depletion(st.d, st.sim.vd); }
const amps = (i) => { const a = Math.abs(i), s = i < 0 ? '−' : ''; return a < 5e-12 ? '0 A' : a < 1e-6 ? s + (a * 1e9).toPrecision(2) + ' nA' : a < 1e-3 ? s + (a * 1e6).toPrecision(3) + ' µA' : s + (a * 1e3).toFixed(1) + ' mA'; }, volts = (v) => (v < -0.004 ? '−' : '') + Math.abs(v).toFixed(2) + ' V';
const light = () => Math.round(Math.max(0, st.sim.i) / 0.02 * 100);
function hint() {
  const { i } = st.sim; if (G.lens) return st.bias < 0 ? 'انحياز عكسي: منطقة الاستنزاف اتسعت وحاجز الجهد زاد' : i > 2e-4 ? 'الكرات الزرق إلكترونات، والحلقات فجوات' : 'حاجز الجهد يمنع العبور، والملتقى خالي من الشحنات الحرة'; if (st.bias === 0) return 'المفتاح K مفتوح، فماكو تيار. سدّه حتى تشتغل'; if (st.bias < 0) return st.led ? 'انحياز عكسي: ماكو تيار وماكو ضوء. رجّعه أمامي' : `انحياز عكسي: تيار صغير جداً يُهمل، والأميتر على الصفر`;
  if (st.led && i > 0.03) return 'انتبه: فوق 30 mA يتلف الثنائي. زيد المقاومة R'; if (i < 2e-4) return st.led ? `الفولطية ما تكفي: هذا اللون يحتاج ${st.vb.toFixed(1)} V تقريباً` : `الفولطية أقل من حاجز الجهد ${st.vb} V، زيدها شوية`;
  return st.led ? 'انحياز أمامي: الثنائي يضوي، وكل ما زاد التيار زاد الضوء' : `انحياز أمامي: تيار كبير، والثنائي عليه ${st.sim.vd.toFixed(1)} V بس`;
}

/* ---------- الواجهة ---------- */
const seg = (k, name, opts, v) => `<div class="seg" data-k="${k}"><span>${name}</span><div>${opts.map(([o, t]) => `<button data-v="${o}" aria-pressed="${String(o) === String(v)}">${t}</button>`).join('')}</div></div>`;
const sl = (k, name, a, b, s, v, u) => `<label class="sl" data-k="${k}"><span>${name}</span><input type="range" id="s${k}${phase}" min="${a}" max="${b}" step="${s}" value="${v}" dir="rtl" style="--p:${(v - a) / (b - a) * 100}%"><span class="num">${v} ${u}</span></label>`;
const BIAS = () => (S.id === 'led' ? [[1, 'أمامي'], [-1, 'عكسي']] : [[1, 'أمامي'], [0, 'مفتوح'], [-1, 'عكسي']]), vmax = () => (S.id === 'led' ? 6 : 12);
function controls() {
  const bias = seg('bias', 'الانحياز', BIAS(), st.bias), v = sl('V', 'الفولطية', 0, vmax(), 0.1, st.V, 'V'), kind = st.led ? seg('col', 'لون الضوء', Object.entries(LED).map(([k, q]) => [k, `<i style="background:${q.hex}"></i>${q.name}`]), st.col) : seg('mat', 'المادة', Object.entries(MAT).map(([k, q]) => [k, `${q.name} <span class="num">${q.vb} V</span>`]), st.mat);
  $('ctl').innerHTML = bias + v + sl('R', 'المقاومة', 100, 1000, 10, st.R, 'Ω') + kind; $('ctl2').innerHTML = seg('cmd', 'حركتك', [[-1, 'ارجع'], [0, 'قف'], [1, 'امشِ'], [2, 'أسرع']], ride?.cmd ?? 1) + bias + v + kind;
}
function set(k, v) {
  if (k === 'cmd') { ride.cmd = +v; return controls(); } const was = st.d; st[k] = isNaN(v) ? v : +v; calc(); if (phase !== 'trace' && G.parts.size && (k === 'R' || st.d !== was)) { const id = k === 'R' ? 'R' : 'D'; if (id === 'R' || st.led) G.addPart(S.parts.find((p) => p.id === id), st); } values();
}
for (const id of ['ctl', 'ctl2']) {
  $(id).onclick = (e) => { const b = e.target.closest('button'); if (b) { set(b.closest('[data-k]').dataset.k, b.dataset.v); controls(); } };
  $(id).oninput = (e) => { const i = e.target, k = i.closest('[data-k]').dataset.k; set(k, i.value); i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'); i.nextElementSibling.textContent = `${+i.value} ${k === 'V' ? 'V' : 'Ω'}`; };
}
let shown = '';
function values() {
  const { i, vd, vr } = st.sim, dz = st.dep < 0.75 ? 'ضيقة' : st.dep > 1.08 ? 'متسعة' : 'طبيعية', C = [['التيار', amps(i), st.bias < 0 && !st.led ? 'عكسي يُهمل' : ''], ['جهد الثنائي', volts(vd), ''], ['جهد المقاومة', volts(vr), ''], st.led ? ['شدة الضوء', light() + '%', i > 0.03 ? 'خطر' : ''] : ['الاستنزاف', dz, '']], h = C.map((c) => `<div><span>${c[0]}</span><b class="num">${c[1]}</b>${c[2] ? `<small>${c[2]}</small>` : ''}</div>`).join(''); if (h !== shown) { $('cards').innerHTML = shown = h; graph(); }
}
function graph() {
  const s = $('graph'), W = s.clientWidth || 340, H = 104, T = (x, y, t, c = '#b9c8e4', a = 'middle', z = 12) => `<text x="${x}" y="${y}" fill="${c}" font-size="${z}" font-family="Cairo" font-weight="700" text-anchor="${a}">${t}</text>`, i = st.sim.i * 1e3; let h = '';
  if (st.led) { // شدة الضوء تتناسب طردياً مع التيار
    const X = (q) => 44 + q / 60 * (W - 70), Y = (q) => H - 20 - q / 60 * (H - 34), x = clamp(i, 0, 60); h = `<path d="M44 8V${H - 20}H${W - 14}" stroke="#6f87b5" fill="none" stroke-width="1.5"/><rect x="${X(30)}" y="8" width="${X(60) - X(30)}" height="${H - 28}" fill="#ff5b4a" opacity=".13"/><path d="M${X(0)} ${Y(0)}L${X(60)} ${Y(60)}" stroke="${st.d.hex}" stroke-width="3"/><path d="M${X(x)} ${H - 20}V${Y(x)}H44" stroke="#ffdf8a" stroke-dasharray="3 4" fill="none"/><circle cx="${X(x)}" cy="${Y(x)}" r="6.5" fill="#ffdf8a" stroke="#081733" stroke-width="2"/>` + T(W - 16, H - 25, 'I (mA)', '#fff', 'end') + T(50, 19, 'شدة الضوء', '#fff', 'start') + [0, 20, 30, 40].map((q) => T(X(q), H - 5, q)).join('');
  } else { // منحني التيار والفولطية للثنائي
    const x0 = W * 0.42, y0 = H - 24, m = [5, 10, 25, 50, 100, 150, 250].find((q) => q >= i * 1.12) || 250, vm = 1, X = (v) => (v >= 0 ? x0 + v / vm * (W - x0 - 18) : x0 + v / 12 * (x0 - 16)), Y = (q) => (q >= 0 ? y0 - q / m * (y0 - 14) : y0 + 5); let d = '', b = ''; for (let k = 0; k <= 70; k++) { const v = k / 70 * vm, q = iOf(st.d, v) * 1e3; if (q > m * 1.05) break; d += `${k ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(q).toFixed(1)}`; } b = `M${x0} ${y0}Q${x0 - 4} ${y0 + 5} ${x0 - 14} ${y0 + 5}H12`;
    const v = st.sim.vd; h = `<path d="M10 ${y0}H${W - 8}M${x0} 6V${H - 6}" stroke="#6f87b5" stroke-width="1.5"/><path d="M${X(st.vb)} ${y0}V14" stroke="#ffdf8a" stroke-dasharray="3 4"/><path d="${d}" stroke="#ff6b57" stroke-width="3" fill="none"/><path d="${b}" stroke="#5b9dff" stroke-width="3" fill="none"/><circle cx="${X(clamp(v, -12, vm))}" cy="${st.bias < 0 ? y0 + 5 : Y(i)}" r="6.5" fill="#ffdf8a" stroke="#081733" stroke-width="2"/>` + T(X(st.vb), H - 8, st.vb + ' V', '#ffdf8a') + T(W - 10, y0 - 6, 'V', '#fff', 'end') + T(x0 + 7, 16, `I  ${m} mA`, '#fff', 'start') + T(X(0.3), H - 8, 'أمامي', '#ff9c8d') + T(16, y0 - 7, 'عكسي', '#8fbcff', 'start');
  } s.innerHTML = h;
}
function fit() { G.size(innerWidth, innerHeight); rooms(); if (phase === 'live') graph(); }
function rooms() { const wide = innerWidth >= 900 && innerWidth > innerHeight; G.head = $('top').offsetHeight + 12; G.foot = phase === 'start' ? innerHeight * 0.42 : wide ? 20 : $('panel').offsetHeight; if (ride) { ride.head = G.head; ride.foot = wide ? 20 : $('panel').offsetHeight; } }
let toastT; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 5200); }
const say = (a, b) => { if ($('ttl').textContent !== a) $('ttl').textContent = a; if ($('hint').textContent !== b) $('hint').textContent = b; };

/* ---------- المراحل ---------- */
function go(p) { phase = p; $('start').hidden = p !== 'start'; $('panel').hidden = p === 'start'; $('top').hidden = p === 'start'; $('pTrace').hidden = p !== 'trace'; $('pLive').hidden = !(p === 'live' || p === 'open'); $('pRide').hidden = p !== 'ride'; $('map').toggleAttribute('hidden', p !== 'ride'); $('bFreeze').hidden = mode !== 'cam'; if (p === 'live' || p === 'open' || p === 'ride') { controls(); shown = ''; values(); } requestAnimationFrame(rooms); }
async function image(id) { if (!imgs[id]) { const i = new Image(); i.src = `pages/${id}.jpg`; await i.decode(); imgs[id] = i; } return imgs[id]; }
async function open(id, p = 'trace') { S = byId(id); page = SCENES.indexOf(S); st = { ...BASE, V: S.id === 'led' ? 4 : 3 }; calc(); auto = false; tr = 0; const im = await image(id); G.load(S, im); G.setAR(mode === 'cam'); G.live = 0; G.still(); $('stl').textContent = S.title; go(p); bar(); }
const bar = () => { $('bar').firstChild.style.width = clamp(tr / G.path.len) * 100 + '%'; };
function advance(p) { // نقطة الإصبع بالملم ← يمشي الحبر
  if (phase !== 'trace' || !p) return; const P = G.path, tol = mode === 'cam' ? 13 : 10; let best = null, bd = tol; for (let s = Math.max(0, tr - 2); s <= Math.min(P.len, tr + (mode === 'cam' ? 42 : 20)); s += 1) { const q = pointAt(P, s), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd - 0.02 || (best !== null && d < bd + 0.6 && s > best && d < tol * 0.6)) { bd = Math.min(bd, d); best = s; } } if (best !== null && best > tr) ink(best);
}
function ink(s) { tr = Math.min(G.path.len, s); if (tr > G.path.len - 5) tr = G.path.len; G.draw(tr); bar(); if (tr >= G.path.len) finish(); }
let seq = null;
function finish() { auto = false; tip = null; navigator.vibrate?.(35); seq = { t: 0 }; G.build(st); go('open'); }
function sequence(dt) { // لون ← باب ← لوحة ← قطع
  if (!seq) return; const t = seq.t += still ? 9 : dt, g = clamp((t - 0.25) / 0.5); if (G.o <= 0 && g > G.gold) { G.draw(tr, g); if (g >= 1) G.paintDoors(); } G.live = clamp((t - 0.3) / 1.3); if (t > 0.85) { if (!seq.p) { G.paintDoors(); seq.p = 1; } G.o = clamp((t - 0.85) / 1.45); G.bend(G.o); } G.up = clamp((t - 1.55) / 1.0); G.built = Math.max(0, t - 2.35); if (G.built > 1.7) { G.built = 9; seq = null; if (phase === 'open') go('live'); }
}
function tap(id) {
  if (id === 'K') { st.last = st.bias || st.last || 1; set('bias', st.bias ? 0 : st.last); controls(); } else if (id === 'V') { set('bias', st.bias > 0 ? -1 : 1); controls(); } else if (id === 'D') lens(!G.lens); else if (id === 'R') { const e = $('ctl').querySelector('[data-k=R]'); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } else if (id === 'A') toast(`الأميتر يقرأ ${amps(Math.max(0, st.sim.i))}. غيّر الفولطية أو المقاومة وراقب المؤشر.`);
}
function lens(on) { G.lens = on; G.still(); $('bLens').textContent = on ? 'سد الملتقى' : 'افتح الملتقى pn'; }
async function flash(fn) { const f = $('flash'); f.style.transition = 'opacity .28s'; f.style.opacity = 1; await new Promise((r) => setTimeout(r, still ? 0 : 300)); await fn(); f.style.opacity = 0; await new Promise((r) => setTimeout(r, 300)); f.style.transition = 'none'; }
function board() { flash(() => { lens(false); ride ||= new Ride(G.r); ride.start(); if (mode === 'cam') $('cam').hidden = true; go('ride'); mapDraw(); }); }
function leave() { flash(() => { if (mode === 'cam') $('cam').hidden = false; go('live'); }); }

/* ---------- الخارطة الصغيرة ---------- */
let mapP;
function mapDraw() { const P = G.path, L = (a) => a.map((q) => q.join()).join(' '); mapP = P; $('map').innerHTML = '<g fill="none" stroke="#dbe6fa" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">' + P.items.map((i) => (i.wire ? [i.pts] : i.strokes.map((s) => s.pts)).map((a) => `<polyline points="${L(a)}"/>`).join('')).join('') + '</g><circle id="dot" r="7.5" fill="#4f93ff" stroke="#fff" stroke-width="3"/>'; }
function mapDot() { // الإلكترون يمشي عكس التيار الاصطلاحي
  const f = (id) => mapP.items.find((i) => i.part?.id === id), [w, t] = ride.where(), V = f('V'), R = f('R'), D = f('D'), L = mapP.len, k = { w1: [V.s0, R.s1], r: [R.s1, R.s0], w2: [R.s0, D.s1], d: [D.s1, D.s0], w3: [D.s0 + L, V.s1] }[w], s = (k[0] + (k[1] - k[0]) * t) % L, p = pointAt(mapP, s), o = $('dot'); o.setAttribute('cx', p[0]); o.setAttribute('cy', p[1]);
}

/* ---------- الأسماء على اللوحة ---------- */
function tags() {
  const box = $('tags'), l = []; if ((phase === 'live' || phase === 'open') && G.built > 0.6 && !(G.ar && (G.lost || !G.pose))) {
    const at = (p, y = 0.95) => G.screen(toW(p, y)), D = G.parts.get('D'); if (!G.lens) { const R = S.parts.find((p) => p.id === 'R'), V = S.parts.find((p) => p.id === 'V'); if (S.id === 'diode') l.push(['K', at([61, 20]), 'd'], [amps(Math.max(0, st.sim.i)), at([91, 121]), ''], [`R = ${st.R} Ω`, at([128, 68.5]), '']); else l.push([`R = ${st.R} Ω`, at([R.at[0], 88]), ''], ['ضوء', at([116, 60], 1.3), 'r' + (st.sim.i > 2e-4 ? '' : ' off')]);
      l.push([`V = ${st.V} V`, at([51, 68.5]), ''], [S.id === 'led' ? 'LED' : 'D', at(S.name, 1.2), 'd'], ['P', at(S.pn[0]), 'P'], ['N', at(S.pn[1]), 'N'], [st.bias < 0 ? '−' : '+', at([20, 56]), 'd'], [st.bias < 0 ? '+' : '−', at([20, 82]), 'd']); } else if (D?.m.J) for (const [t, v] of D.m.J.labels()) l.push([t, G.screen(D.m.J.group.localToWorld(v.clone())), t.length === 1 ? 'big ' + t : 'r']);
  } while (box.children.length < l.length) box.append(document.createElement('i')); while (box.children.length > l.length) box.lastChild.remove(); l.forEach(([t, p, c], i) => { const o = box.children[i]; if (o.textContent !== t) o.textContent = t; o.className = c; o.style.left = p.x + 'px'; o.style.top = p.y + 'px'; });
}

/* ---------- اللمس ---------- */
const cv = $('gl'), pts = new Map(); let moved = 0, pinch = 0, prev = null; const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = 0; prev = null; if (phase === 'trace') { auto = false; finger(e.clientX, e.clientY); } } else { pinch = gap(); moved = 99; } G.view.vt = G.view.vp = 0; };
cv.onpointermove = (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const g = gap(); if (phase === 'live' && !G.ar) G.view.z = clamp(G.view.z * pinch / g, 0.4, 1.7); pinch = g; return; } if (phase === 'trace') for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) finger(q.clientX, q.clientY); else if (phase === 'live' && !G.ar && moved > 6) { G.view.vt = -dx * 0.0062; G.view.vp = -dy * 0.0052; } else if (phase === 'ride') ride.look = [clamp(ride.look[0] + dx * 0.004, -0.7, 0.7), clamp(ride.look[1] + dy * 0.004, -0.5, 0.5)]; };
cv.onpointerup = cv.onpointercancel = (e) => { pts.delete(e.pointerId); prev = null; tip = null; if (e.type === 'pointerup' && moved < 9 && phase === 'live') { const id = G.pick(e.clientX, e.clientY); id ? tap(id) : G.lens && lens(false); } };
function finger(x, y) { const p = G.mm(x, y); if (!p) return; if (prev) { const n = Math.ceil(Math.hypot(p[0] - prev[0], p[1] - prev[1]) / 4); for (let i = 1; i < n && phase === 'trace'; i++) advance([prev[0] + (p[0] - prev[0]) * i / n, prev[1] + (p[1] - prev[1]) * i / n]); } prev = p; advance(p); }
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (phase === 'live') G.view.z = clamp(G.view.z * Math.exp(e.deltaY * 0.0012), 0.4, 1.7); }, { passive: false });

/* ---------- الأزرار ---------- */
$('bDraw').onclick = () => { auto = true; }; $('bClear').onclick = () => { auto = false; ink(0); G.draw(0); }; $('bRide').onclick = board; $('bExit').onclick = leave; $('bAgain').onclick = () => { ride.start(); controls(); }; $('bLens').onclick = () => lens(!G.lens); $('bFlip').onclick = () => tap('V'); $('bBack').onclick = () => { lens(false); if (cam.frozen) freeze(false); open(S.id); };
const freeze = (on) => { cam.freeze(on); $('bFreeze').textContent = on ? 'رجّع الكاميرا' : 'ثبّت الصورة'; }; $('bFreeze').onclick = () => freeze(!cam.frozen);
document.querySelectorAll('.bMenu').forEach((b) => { b.onclick = () => { $('menu').hidden = false; }; }); $('mX').onclick = () => { $('menu').hidden = true; };
$('list').innerHTML = SCENES.map((s) => `<button data-id="${s.id}"><img src="pages/${s.id}.jpg" alt="" loading="lazy"><b>${s.title}</b><span>${s.sub}</span></button>`).join(''); $('list').onclick = (e) => { const b = e.target.closest('button'); if (b) { $('menu').hidden = true; lens(false); open(b.dataset.id, phase === 'start' ? 'start' : 'trace'); } };
$('goTouch').onclick = () => { mode = 'touch'; go('trace'); };
$('bHome').onclick = () => { lens(false); if (cam.stream) cam.stop(); mode = 'touch'; document.body.classList.remove('ar'); $('cam').hidden = true; G.lost = false; $('menu').hidden = true; open(S.id, 'start'); };
$('goCam').onclick = async () => {
  try { await cam.start(); } catch (e) { return toast(e.name === 'NotAllowedError' ? 'الكاميرا مقفولة هنا. اسمح بيها، أو افتح الصفحة بكروم أو سفاري. وتكدر تكمل باللمس على الشاشة.' : 'ما لگينا كاميرا بهذا الجهاز. كمّل باللمس على الشاشة.'); }
  mode = 'cam'; document.body.classList.add('ar'); $('cam').hidden = false; G.setAR(true); go('trace'); hand = new Hand('../live1/hands/'); hand.start().catch(() => { hand = null; });
};

/* ---------- الكاميرا والإصبع ---------- */
function camTick(dt) {
  const T = cam.frame(); G.env += (cam.light - G.env) * 0.1; if (T === undefined) return; if (!T) { lostT += dt; if (lostT > 0.5) G.lost = true; return; } lostT = 0; G.lost = false; G.setPose(T.pose);
  if (T.kind !== page && T.seen > 4 && phase !== 'ride') { page = T.kind; seq = null; lens(false); open(SCENES[page].id); return; }
  if (phase !== 'trace' || !hand) return; hand.see(cam.s); const q = hand.fresh; if (!q) { if (!pts.size && performance.now() - hand.at > 900) prev = null; return; } const c = cam.c, s = Math.max(innerWidth / c.width, innerHeight / c.height); if (!pts.size) finger((q[0] - 0.5) * c.width * s + innerWidth / 2, (q[1] - 0.5) * c.height * s + innerHeight / 2 - G.shift);
}

/* ---------- الدوران ---------- */
let hudT = 0;
function loop(ms) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; if (!G.pg || document.hidden) return; clock += dt; if (mode === 'cam' && phase !== 'ride') camTick(dt); if (auto && phase === 'trace') ink(tr + dt * 100); sequence(dt); $('frame').hidden = !(mode === 'cam' && phase === 'trace' && (!G.pose || G.lost)); if (mode === 'cam') $('cam').style.transform = `translateY(${-G.shift}px)`;
  if (phase === 'ride') { ride.tick(dt, st, innerWidth, innerHeight); if ($('flash').style.transition === 'none' || !$('flash').style.transition) $('flash').style.opacity = clamp(ride.flash * 0.6); mapDot(); if ((hudT += dt) > 0.12) { hudT = 0; say(...ride.text(st)); } $('tags').replaceChildren(); return; }
  G.tick(dt, { ...st, tracing: phase === 'trace' }); tags(); if ((hudT += dt) > 0.12) { hudT = 0; say(S.title, mode === 'cam' && (!G.pose || G.lost) ? 'وجّه الكاميرا على إطار الرسم وخلي زواياه الأربعة تبين' : phase === 'trace' ? (tr < 4 ? 'مرّر إصبعك من النقطة الحمراء ويا التيار' : 'كمّل على الخط المنقّط لحد ما ترجع للنقطة') : phase === 'open' ? 'لحظة، الصفحة دتنفتح…' : hint()); }
}
async function boot() {
  await Promise.all(['800 60px Cairo', '700 40px Cairo'].map((f) => document.fonts.load(f, 'أثر mA').catch(() => 0))); G = new Stage(cv); cam = new Camera($('cam')); calc(); addEventListener('resize', fit); new ResizeObserver(rooms).observe($('panel')); G.size(innerWidth, innerHeight); requestAnimationFrame(loop); await open(S.id, 'start');
  addEventListener('hashchange', () => { const q = byId(location.hash.slice(1)); if (q && q !== S) open(q.id); }); window.live = { G, st: () => st, set, controls, ink, go, tap, lens, board, leave, open, ride: () => ride, hand: () => hand, cam, phase: () => phase, skip() { if (seq) seq.t = 20; } };
}
boot().catch((e) => { console.error(e); toast('المتصفح ما كدر يشغّل المجسمات. جرّب كروم أو سفاري بآخر تحديث.'); });
