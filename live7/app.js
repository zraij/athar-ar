// الصفحات الحية، الفصل السابع. الباركود يفتح الصفحة مباشرة: رسم ← انفتاح ← تجربة ← داخل المجسم
import * as THREE from 'three';
import { SCENES, byId, pathOf, pointAt } from './scenes.js';
import { solve, depletion, iOf, MAT, LED } from './sim.js';
import { Stage } from './stage.js';
import { clamp } from './parts.js';
import { UI } from './models.js';
import { Ride } from './ride.js';
import { Room } from './room.js';

const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const BASE = { V: 3, R: 100, bias: 1, mat: 'si', col: 'red' };
let S = byId(location.hash.slice(1)) || SCENES[0], st = { ...BASE }, G, ride, room, phase = 'load', auto = false, last = 0, clock = 0, tr = 0, imgs = {}, ui = null;

/* ---------- الفيزياء ---------- */
function calc() { if (ui) return; st.led = S.id === 'led'; st.d = st.led ? LED[st.col] : MAT[st.mat]; st.vb = st.d.vb; st.sim = solve(st.d, st.V, st.R, st.bias); st.dep = depletion(st.d, st.sim.vd); }
const amps = (i) => { const a = Math.abs(i), s = i < 0 ? '−' : ''; return a < 5e-12 ? '0 A' : a < 1e-6 ? s + (a * 1e9).toPrecision(2) + ' nA' : a < 1e-3 ? s + (a * 1e6).toPrecision(3) + ' µA' : s + (a * 1e3).toFixed(1) + ' mA'; }, volts = (v) => (v < -0.004 ? '−' : '') + Math.abs(v).toFixed(2) + ' V';
const light = () => Math.round(Math.max(0, st.sim.i) / 0.02 * 100);
function hint() {
  const { i } = st.sim; if (G.lens) return st.bias < 0 ? 'انحياز عكسي: منطقة الاستنزاف اتسعت وحاجز الجهد زاد' : i > 2e-4 ? 'الكرات الزرق إلكترونات، والحلقات فجوات' : 'حاجز الجهد يمنع العبور، والملتقى خالي من الشحنات الحرة'; if (st.bias === 0) return 'المفتاح K مفتوح، فماكو تيار. سدّه حتى تشتغل'; if (st.bias < 0) return st.led ? 'انحياز عكسي: ماكو تيار وماكو ضوء. رجّعه أمامي' : `انحياز عكسي: تيار صغير جداً يُهمل، والأميتر على الصفر`;
  if (st.led && i > 0.03) return 'انتبه: فوق 30 mA يتلف الثنائي. زيد المقاومة R'; if (i < 2e-4) return st.led ? `الفولطية ما تكفي: هذا اللون يحتاج ${st.vb.toFixed(1)} V تقريباً` : `الفولطية أقل من حاجز الجهد ${st.vb} V، زيدها شوية`;
  return st.led ? 'انحياز أمامي: الثنائي يضوي، وكل ما زاد التيار زاد الضوء' : `انحياز أمامي: تيار كبير، والثنائي عليه ${st.sim.vd.toFixed(1)} V بس`;
}

/* ---------- الواجهة ---------- */
const seg = (k, name, opts, v) => `<div class="seg" data-k="${k}"><span>${name}</span><div>${opts.map(([o, t]) => `<button data-v="${o}" aria-pressed="${String(o) === String(v)}">${t}</button>`).join('')}</div></div>`;
const sl = (k, name, a, b, s, v, u) => `<label class="sl" data-k="${k}" data-u="${u}"><span>${name}</span><input type="range" id="s${k}${phase}" min="${a}" max="${b}" step="${s}" value="${v}" dir="rtl" style="--p:${(v - a) / (b - a) * 100}%"><span class="num">${v} ${u}</span></label>`;
const BIAS = () => (S.id === 'led' ? [[1, 'أمامي'], [-1, 'عكسي']] : [[1, 'أمامي'], [0, 'مفتوح'], [-1, 'عكسي']]), vmax = () => (S.id === 'led' ? 6 : 12);
function controls() {
  if (ui) { $('ctl').innerHTML = ui.ctl(st, seg, sl); return; }
  const bias = seg('bias', 'الانحياز', BIAS(), st.bias), v = sl('V', 'الفولطية', 0, vmax(), 0.1, st.V, 'V'), kind = st.led ? seg('col', 'لون الضوء', Object.entries(LED).map(([k, q]) => [k, `<i style="background:${q.hex}"></i>${q.name}`]), st.col) : seg('mat', 'المادة', Object.entries(MAT).map(([k, q]) => [k, `${q.name} <span class="num">${q.vb} V</span>`]), st.mat);
  $('ctl').innerHTML = bias + v + sl('R', 'المقاومة', 100, 1000, 10, st.R, 'Ω') + kind; $('ctl2').innerHTML = seg('cmd', 'حركتك', [[-1, 'ارجع'], [0, 'قف'], [1, 'امشِ'], [2, 'أسرع']], ride?.cmd ?? 1) + bias + v + kind;
}
function set(k, v) {
  if (k === 'cmd') { ride.cmd = +v; return controls(); } const was = st.d; st[k] = v === '' || isNaN(v) ? v : +v; calc(); if (!ui && phase !== 'trace' && G.parts.size && (k === 'R' || st.d !== was)) { const id = k === 'R' ? 'R' : 'D'; if (id === 'R' || st.led) G.addPart(S.parts.find((p) => p.id === id), st); } values();
}
for (const id of ['ctl', 'ctl2']) {
  $(id).onclick = (e) => { const b = e.target.closest('button'); if (b) { set(b.closest('[data-k]').dataset.k, b.dataset.v); controls(); } };
  $(id).oninput = (e) => { const i = e.target, w = i.closest('[data-k]'); set(w.dataset.k, i.value); i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'); i.nextElementSibling.textContent = `${+i.value} ${w.dataset.u}`; };
}
let shown = '';
function values() {
  if (ui) { const h = ui.cards(st).map(([a, b, c]) => `<div><span>${a}</span><b class="num${/[\u0600-\u06ff]/.test(String(b)) ? ' ar' : ''}">${b}</b>${c ? `<small>${c}</small>` : ''}</div>`).join(''); if (h !== shown) { shown = h; $('cards').innerHTML = h; } return; } const { i, vd, vr } = st.sim, dz = st.dep < 0.75 ? 'ضيقة' : st.dep > 1.08 ? 'متسعة' : 'طبيعية', C = [['التيار', amps(i), st.bias < 0 && !st.led ? 'عكسي يُهمل' : ''], ['جهد الثنائي', volts(vd), ''], ['جهد المقاومة', volts(vr), ''], st.led ? ['شدة الضوء', light() + '%', i > 0.03 ? 'خطر' : ''] : ['الاستنزاف', dz, '']], h = C.map((c) => `<div><span>${c[0]}</span><b class="num">${c[1]}</b>${c[2] ? `<small>${c[2]}</small>` : ''}</div>`).join(''); if (h !== shown) { $('cards').innerHTML = shown = h; graph(); }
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
function fit() { G.size(innerWidth, innerHeight); rooms(); if (phase === 'live' && !ui) graph(); }
function rooms() { const wide = innerWidth >= 900 && innerWidth > innerHeight; G.head = $('top').offsetHeight + 12; G.foot = wide ? 20 : $('panel').offsetHeight; if (ride) { ride.head = G.head; ride.foot = G.foot; } }
let toastT; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 5200); }
const say = (a, b) => { if ($('ttl').textContent !== a) $('ttl').textContent = a; if ($('hint').textContent !== b) $('hint').textContent = b; };

/* ---------- المراحل ---------- */
function go(p) {
  phase = p; $('panel').hidden = $('top').hidden = false; $('load').hidden = true; $('pTrace').hidden = p !== 'trace'; $('pLive').hidden = !(p === 'live' || p === 'open'); $('pRide').hidden = p !== 'ride'; $('map').toggleAttribute('hidden', p !== 'ride'); $('graph').toggleAttribute('hidden', !!ui); $('pair').hidden = !!ui; $('bRide').textContent = ui ? ui.go[+G.lens] : 'اركب إلكترون وادخل السلك';
  if (p === 'live' || p === 'open' || p === 'ride') { controls(); shown = ''; values(); } rooms();
}
async function image(id) { if (!imgs[id]) { const i = new Image(); i.src = `pages/${id}.jpg`; await i.decode(); imgs[id] = i; } return imgs[id]; }
async function open(id) { S = byId(id); ui = S.model ? UI[S.model] : null; st = ui ? { ...ui.base } : { ...BASE, V: S.id === 'led' ? 4 : 3 }; calc(); auto = false; tr = 0; seq = null; const im = await image(id); G.load(S, im); G.live = 0; G.zoomD = 0; G.still(); if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id); document.title = S.title + '، صفحة حية'; go('trace'); bar(); }
const bar = () => { $('bar').firstChild.style.width = clamp(tr / G.path.len) * 100 + '%'; };
function advance(p) { // نقطة الإصبع بالملم ← يمشي الحبر
  if (phase !== 'trace' || !p) return; const P = G.path, tol = 10; let best = null, bd = tol; for (let s = Math.max(0, tr - 2); s <= Math.min(P.len, tr + 20); s += 1) { const q = pointAt(P, s), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd - 0.02 || (best !== null && d < bd + 0.6 && s > best && d < tol * 0.6)) { bd = Math.min(bd, d); best = s; } } if (best !== null && best > tr) ink(best);
}
function ink(s) { tr = Math.min(G.path.len, s); if (tr > G.path.len - 5) tr = G.path.len; G.draw(tr); bar(); if (tr >= G.path.len) finish(); }
let seq = null;
function finish() { auto = false; navigator.vibrate?.(35); seq = { t: 0 }; G.build(st); go('open'); }
function sequence(dt) { // لون ← باب ← لوحة ← قطع
  if (!seq) return; const t = seq.t += still ? 9 : dt, g = clamp((t - 0.25) / 0.5); if (G.o <= 0 && g > G.gold) { G.draw(tr, g); if (g >= 1) G.paintDoors(); } G.live = clamp((t - 0.3) / 1.3); if (t > 0.85) { if (!seq.p) { G.paintDoors(); seq.p = 1; } G.o = clamp((t - 0.85) / 1.45); G.bend(G.o); } G.up = clamp((t - 1.55) / 1.0); G.built = Math.max(0, t - 2.35); if (G.built > 1.7) { G.built = 9; seq = null; if (phase === 'open') go('live'); }
}
function tap(id) {
  if (id === 'K') { st.last = st.bias || st.last || 1; set('bias', st.bias ? 0 : st.last); controls(); } else if (id === 'V') { set('bias', st.bias > 0 ? -1 : 1); controls(); } else if (id === 'D') lens(!G.lens); else if (id === 'R') { const e = $('ctl').querySelector('[data-k=R]'); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } else if (id === 'A') toast(`الأميتر يقرأ ${amps(Math.max(0, st.sim.i))}. غيّر الفولطية أو المقاومة وراقب المؤشر.`);
}
function lens(on) { G.lens = on; G.still(); $('bLens').textContent = on ? 'سد الملتقى' : 'افتح الملتقى pn'; if (ui) $('bRide').textContent = ui.go[+on]; }
async function flash(fn) { const f = $('flash'); f.style.transition = 'opacity .28s'; f.style.opacity = 1; await new Promise((r) => setTimeout(r, still ? 0 : 300)); await fn(); f.style.opacity = 0; await new Promise((r) => setTimeout(r, 300)); f.style.transition = 'none'; }
function board() { if (ui) return lens(!G.lens); flash(() => { lens(false); ride ||= new Ride(G.r); ride.start(); $('cam').style.visibility = 'hidden'; go('ride'); mapDraw(); }); }
function leave() { flash(() => { $('cam').style.visibility = ''; go('live'); }); }

/* ---------- الخارطة الصغيرة ---------- */
let mapP;
function mapDraw() { const P = G.path, L = (a) => a.map((q) => q.join()).join(' '); mapP = P; $('map').innerHTML = '<g fill="none" stroke="#dbe6fa" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">' + P.items.map((i) => (i.wire ? [i.pts] : i.strokes.map((s) => s.pts)).map((a) => `<polyline points="${L(a)}"/>`).join('')).join('') + '</g><circle id="dot" r="7.5" fill="#4f93ff" stroke="#fff" stroke-width="3"/>'; }
function mapDot() { // الإلكترون يمشي عكس التيار الاصطلاحي
  const f = (id) => mapP.items.find((i) => i.part?.id === id), [w, t] = ride.where(), V = f('V'), R = f('R'), D = f('D'), L = mapP.len, k = { w1: [V.s0, D.s1], d: [D.s1, D.s0], w2: [D.s0, R.s1], r: [R.s1, R.s0], w3: [R.s0, V.s1] }[w], b = k[1] > k[0] ? k[1] - L : k[1], s = (((k[0] + (b - k[0]) * t) % L) + L) % L, p = pointAt(mapP, s), o = $('dot'); o.setAttribute('cx', p[0]); o.setAttribute('cy', p[1]);
}

/* ---------- الأسماء على المجسم ---------- */
function tags() {
  const box = $('tags'), l = []; if ((phase === 'live' || phase === 'open') && G.built > (ui ? 1.5 : 0.6)) {
    if (ui) { if (G.model) for (const [t, v, c] of G.model.labels(st, G.lens)) l.push([t, G.onDeck(v), c]); }
    else { const at = (p, y) => G.onBoard(p, y), D = G.parts.get('D'), Q = S.tags; if (!G.lens) { if (S.id === 'diode') l.push(['K', at(Q.K), 'd'], [amps(Math.max(0, st.sim.i)), at(Q.A), '']); else l.push(['ضوء', at(Q.ray, 1.3), 'r' + (st.sim.i > 2e-4 ? '' : ' off')]);
      l.push([`R = ${st.R} Ω`, at(Q.R), ''], [`V = ${st.V} V`, at(Q.V), ''], [S.id === 'led' ? 'LED' : 'D', at(Q.D, 1.2), 'd'], ['P', at(Q.P), 'P'], ['N', at(Q.N), 'N'], [st.bias < 0 ? '−' : '+', at(Q.a), 'd'], [st.bias < 0 ? '+' : '−', at(Q.b), 'd']); } else if (D?.m.J) for (const [t, v] of D.m.J.labels()) l.push([t, G.screen(D.m.J.group.localToWorld(v.clone())), t.length === 1 ? 'big ' + t : 'r']); }
  } while (box.children.length < l.length) box.append(document.createElement('i')); while (box.children.length > l.length) box.lastChild.remove(); l.forEach(([t, p, c], i) => { const o = box.children[i]; if (o.textContent !== t) o.textContent = t; o.className = c; o.style.left = p.x + 'px'; o.style.top = p.y + 'px'; });
}

/* ---------- اللمس ---------- */
const cv = $('gl'), pts = new Map(); let moved = 0, pinch = 0, prev = null; const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = 0; prev = null; if (phase === 'trace') { auto = false; finger(e.clientX, e.clientY); } } else { pinch = gap(); moved = 99; } G.view.vt = G.view.vp = 0; };
cv.onpointermove = (e) => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const g = gap(); if (phase === 'live' || room.live) G.view.z = clamp(G.view.z * pinch / g, 0.4, 1.7); pinch = g; return; }
  if (phase === 'trace') for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) finger(q.clientX, q.clientY); else if (phase === 'live' && moved > 6) { G.view.vt = dx * (room.live ? 0.0075 : -0.0062); G.view.vp = -dy * 0.0052; } else if (phase === 'ride') { ride.look[0] = clamp(ride.look[0] + dx * 0.004, -1.2, 1.2); ride.look[1] = clamp(ride.look[1] + dy * 0.004, -0.8, 0.8); }
};
cv.onpointerup = cv.onpointercancel = (e) => { pts.delete(e.pointerId); prev = null; if (e.type === 'pointerup' && moved < 9 && phase === 'live' && !ui) { const id = G.pick(e.clientX, e.clientY); id ? tap(id) : G.lens && lens(false); } };
function finger(x, y) { const p = G.mm(x, y); if (!p) return; if (prev) { const n = Math.ceil(Math.hypot(p[0] - prev[0], p[1] - prev[1]) / 4); for (let i = 1; i < n && phase === 'trace'; i++) advance([prev[0] + (p[0] - prev[0]) * i / n, prev[1] + (p[1] - prev[1]) * i / n]); } prev = p; advance(p); }
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (phase === 'live') G.view.z = clamp(G.view.z * Math.exp(e.deltaY * 0.0012), 0.4, 1.7); }, { passive: false });

/* ---------- الأزرار ---------- */
$('bDraw').onclick = () => { auto = true; }; $('bClear').onclick = () => { auto = false; tr = 0; G.draw(0); bar(); }; $('bRide').onclick = board; $('bExit').onclick = leave; $('bAgain').onclick = () => { ride.start(); controls(); }; $('bLens').onclick = () => lens(!G.lens); $('bFlip').onclick = () => tap('V'); $('bBack').onclick = () => { lens(false); open(S.id); };
const menu = (on) => { $('menu').hidden = !on; }; document.querySelectorAll('.bMenu').forEach((b) => { b.onclick = () => menu(true); }); $('mX').onclick = () => { menu(false); if (phase === 'load') open(S.id); };
$('list').innerHTML = SCENES.map((s) => `<button data-id="${s.id}"><img src="pages/${s.id}.jpg" alt="" loading="lazy"><b>${s.title}</b><span>${s.sub}</span></button>`).join(''); $('list').onclick = (e) => { const b = e.target.closest('button'); if (b) { menu(false); lens(false); open(b.dataset.id); } };
async function camera() {
  if (room.on) { room.stop(); G.setRoom(null); } else { try { await room.start(); } catch (e) { return toast(e.name === 'NotAllowedError' ? 'الكاميرا مقفولة هنا. اسمح بيها، أو افتح الصفحة بكروم أو سفاري. والصفحة تشتغل بدونها.' : 'ما لگينا كاميرا بهذا الجهاز. الصفحة تشتغل بدونها.'); } G.setRoom(room); setTimeout(() => { if (room.on && !room.raw) toast('حساس الدوران مقفول بهذا المتصفح، فحرّك الصفحة بإصبعك.'); }, 1600); }
  document.querySelectorAll('.bCam').forEach((b) => { b.textContent = room.on ? 'بدون كاميرا' : 'على طاولتي بالكاميرا'; });
}
document.querySelectorAll('.bCam').forEach((b) => { b.onclick = camera; });

/* ---------- الدوران ---------- */
let hudT = 0;
function loop(ms) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; if (!G.pg || document.hidden) return; clock += dt; room.tick(dt); if (auto && phase === 'trace') ink(tr + dt * 130); sequence(dt);
  if (phase === 'ride') { ride.tick(dt, st, innerWidth, innerHeight); if ($('flash').style.transition === 'none' || !$('flash').style.transition) $('flash').style.opacity = clamp(ride.flash * 0.6); mapDot(); if ((hudT += dt) > 0.12) { hudT = 0; say(...ride.text(st)); } $('tags').replaceChildren(); return; }
  G.tick(dt, { ...st, tracing: phase === 'trace' }); tags(); if ((hudT += dt) > 0.12) { hudT = 0; say(S.title, room.waiting ? 'وجّه الهاتف على الطاولة حتى تنزل الصفحة عليها' : phase === 'trace' ? (tr < 4 ? 'مرّر إصبعك من النقطة الحمراء على الخط المنقّط' : 'كمّل على الخط المنقّط، وامشِ ويا النقطة المضوية') : phase === 'open' ? 'الصفحة تنفتح' : ui ? ui.hint(st, G.lens, G.model) : hint()); }
}
// متصفح بدون WebGL: تبقى الصفحة صورة ووياها السبب
function flat() { $('load').hidden = true; $('panel').hidden = $('top').hidden = cv.hidden = true; const s = byId(location.hash.slice(1)) || SCENES[0], i = new Image(); i.id = 'flat'; i.src = `pages/${s.id}.jpg`; i.alt = s.title; document.body.append(i); toast('هذا المتصفح ما يدعم المجسمات، فتظهر الصفحة صورة بس. افتح الباركود بكروم أو سفاري.'); }
async function boot() {
  await Promise.all(['800 60px Cairo', '700 40px Cairo'].map((f) => document.fonts.load(f, 'أثر mA').catch(() => 0))); try { G = new Stage(cv); } catch (e) { console.error(e); return flat(); } room = new Room($('cam')); calc(); addEventListener('resize', fit); new ResizeObserver(rooms).observe($('panel')); G.size(innerWidth, innerHeight); requestAnimationFrame(loop);
  const has = byId(location.hash.slice(1)); if (has) await open(has.id); else { $('load').hidden = true; menu(true); }
  addEventListener('hashchange', () => { const q = byId(location.hash.slice(1)); if (q && q !== S) { menu(false); lens(false); open(q.id); } }); window.live = { G, THREE, st: () => st, set, controls, ink, go, tap, lens, board, leave, open, camera, ride: () => ride, room, phase: () => phase, skip() { if (seq) seq.t = 20; } };
}
boot().catch((e) => { console.error(e); $('load').hidden = true; toast('المتصفح ما كدر يشغّل المجسمات. جرّب كروم أو سفاري بآخر تحديث.'); });
