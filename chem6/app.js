// أثر أكاديمي، كيمياء السادس العلمي: مجسم على الصفحة بالكاميرا، أو بدون كاميرا، مع شرح خطوات وتحكم
import * as THREE from 'three';
import { Galvanic, FOCUS, SIZE, clamp, lerp } from './galvanic.js';
import { LESSONS } from './lessons.js';

const P = new URLSearchParams(location.search), L = LESSONS[P.get('p')] || Object.values(LESSONS)[0], B = document.body, $ = (q) => document.querySelector(q), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }, ic = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { cam: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>', cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>', reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/>', tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.5" cy="8.5" r="1.2"/>', pin: '<path d="M12 21V11M7 16l5-5 5 5M5 4h14"/>', page: '<path d="M6 3h9l4 4v14H6zM15 3v4h4"/>', book: '<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>', home: '<path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5"/>' };
const C = [0.001, 0.01, 0.1, 0.5, 1], BOOK = { cA: 1, cC: 1, x: 0, bridge: true, wire: true }, S = { ...BOOK, names: true, run: false, step: -1, part: null };

await Promise.all([document.fonts.load('800 40px Cairo', 'Zn 1'), document.fonts.load('800 40px Cairo', 'ص')]).catch(() => {});
B.innerHTML = `<div id="ar" class="hide"></div><div id="view"></div><div id="lab"><svg></svg></div>
<header id="hd"><div id="who"><b>${L.title}</b><span>الأستاذ أسامة وحيد، أثر أكاديمي</span></div><button class="rb" id="bh" aria-label="الصفحة الأولى">${ic(I.home)}</button><button class="rb" id="br" aria-label="رجّع وضع المجسم">${ic(I.reset)}</button></header>
<div id="leg">${L.legend.map(([c, t]) => `<span><i style="background:${c}"></i><b>${t}</b></span>`).join('')}</div>
<div id="scan"><i></i><span>وجّه الكاميرا على رسم «${L.title}» بالصفحة</span></div><button class="big" id="sk">${ic(I.cube)}شوفه بدون الصفحة</button>
<section id="pn" aria-label="اللوحة"><div id="st" aria-live="polite"><b></b><p></p></div><div id="tour"></div><div id="cards"></div><div id="ctl"></div><div id="bar"></div></section>
<div id="home"><div class="t"><b>الأستاذ أسامة وحيد</b><br>الكيمياء للسادس العلمي</div><h1>${L.title}</h1><p>${L.intro}</p><button class="big a" id="go">${ic(I.cam)}<span>افتح الكاميرا على الصفحة</span></button><button class="big b" id="g3">${ic(I.cube)}شوف المجسم بدون كاميرا</button><small>${L.unit}. © أثر أكاديمي</small></div>
<div id="msg" role="alert"><div></div><button>شوف المجسم بدون كاميرا</button></div>`;

/* ---------- المشهد ---------- */
const cell = new Galvanic(L.cell), mid = new THREE.Group(), spin = new THREE.Group(), holder = new THREE.Group(); cell.root.position.y = -SIZE.cy; spin.add(cell.root); mid.add(spin); holder.add(mid);
let mode = 'home', R, cam, scene, ar = null, anchor = null, found = false, lostT = 0, dpr = Math.min(devicePixelRatio || 1, 2), zoom = 1, touched = false, last = performance.now(), slow = 0, tilt = null, pv = null, A = null, info = solveNow();
function solveNow() { return cell.sync(S); }
const sun = (c) => { const l = new THREE.DirectionalLight('#fff', 1.25); l.position.set(-3, 6, 7); l.target.position.set(0, 0, -6); c.add(l, l.target); };
const studio = () => { const e = new THREE.Scene(), box = (w, h, d, c, x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); return m; }; box(26, 16, 26, '#8d98a6', 0, 3, 0, 0.62).material.side = THREE.BackSide; box(26, 0.2, 26, '#5f6b7a', 0, -4.8, 0, 0.5); for (const z of [-5, 1, 7]) box(0.1, 7, 3.4, '#e9f3ff', -12.6, 4, z, 7); box(7, 0.1, 3, '#fff3e0', 3, 10.6, 3, 9); box(0.1, 5, 9, '#ffe6c8', 12.6, 3.5, 2, 2.2); box(10, 1.2, 0.1, '#ffffff', 1, 5.5, 12.6, 4); box(3, 8, 0.1, '#202a36', 7, 3, 12.5, 1); return e; };
const dress = (r, s, c) => { r.setPixelRatio(dpr); const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(studio(), 0.015).texture; pm.dispose(); s.add(new THREE.AmbientLight('#fff', 0.12)); if (!c.parent) s.add(c); sun(c); };
function preview() { if (!pv) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, 1, 0.1, 200); $('#view').append(r.domElement); dress(r, s, c); pv = { r, s, c }; } R = pv.r; scene = pv.s; cam = pv.c; scene.add(holder); holder.rotation.set(0, 0, 0); mid.position.set(0, 0, 0); $('#view').classList.remove('hide'); $('#ar').classList.add('hide'); size(); }
function size() { if (mode === 'ar' && ar) return ar.resize(); if (!pv) return; pv.r.setPixelRatio(dpr); pv.r.setSize(innerWidth, innerHeight, false); pv.c.aspect = innerWidth / innerHeight; pv.c.updateProjectionMatrix(); }
addEventListener('resize', size);
const area = () => { const h = innerHeight, w = innerWidth, land = w > h && h <= 520; if (mode === 'home') return { cx: w / 2, cy: h * 0.33, w: w * 0.96, h: h * 0.44 }; const p = $('#pn').getBoundingClientRect(), a = $('#leg').getBoundingClientRect().bottom + 4; if (land) return { cx: p.left / 2, cy: (a + h) / 2, w: p.left * 0.94, h: h - a - 8 }; return { cx: w / 2, cy: (a + p.top) / 2, w: w * 0.97, h: Math.max(150, p.top - a - 8) }; };
const foc = { x: 0, y: 0, z: 0, k: 1 };
function fit(k) { // يملي الفراغ بين العنوان واللوحة، ويقرّب على مكان الخطوة
  const g = area(); if (!A) A = { ...g }; for (const q in g) A[q] += (g[q] - A[q]) * k; const on = S.step >= 0 ? FOCUS[S.step] : null, kk = still ? 1 : 0.1, t = on ? on.p : [0, SIZE.cy, 0]; foc.x += (t[0] - foc.x) * kk; foc.y += (t[1] - SIZE.cy - foc.y) * kk; foc.z += (t[2] - foc.z) * kk; foc.k += ((on ? on.z : 1) - foc.k) * kk; if (mode === 'ar' && !B.classList.contains('pin')) return;
  const h = innerHeight, w = innerWidth, d = mode === 'ar' ? 1200 : 20, tan = Math.tan(cam.fov * Math.PI / 360), u = 2 * d * tan / h, s = Math.min(A.w / (SIZE.w * 1.07), A.h / (SIZE.h * 1.12)) * u * zoom * foc.k, x = (A.cx - w / 2) * u, y = -(A.cy - h / 2) * u; if (mode !== 'ar') cam.position.set(0, 0, d); holder.position.set(x, y, mode === 'ar' ? -d : 0); holder.rotation.set(0, 0, 0); holder.scale.setScalar(s); mid.position.set(0, 0, 0);
  const o = new THREE.Vector3(foc.x, foc.y, foc.z).applyQuaternion(spin.quaternion); mid.position.copy(o).multiplyScalar(-1);
}
/* ---------- اللمس: تدوير حر، تقريب، ولمس الأجزاء ---------- */
const pt = new Map(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ax = new THREE.Vector3(), ray = new THREE.Raycaster(); let vx = 0, vy = 0, pd = 0, moved = 0;
const turn = (dx, dy) => { mid.getWorldQuaternion(qb); cam.getWorldQuaternion(qa); qb.invert().multiply(qa); ax.set(0, 1, 0).applyQuaternion(qb); spin.quaternion.premultiply(qa.setFromAxisAngle(ax, dx)); ax.set(1, 0, 0).applyQuaternion(qb); spin.quaternion.premultiply(qa.setFromAxisAngle(ax, dy)); spin.quaternion.normalize(); };
const gap = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
for (const h of [$('#view'), $('#ar')]) {
  h.addEventListener('pointerdown', (e) => { if (mode === 'home') return; try { h.setPointerCapture(e.pointerId); } catch {} pt.set(e.pointerId, [e.clientX, e.clientY]); vx = vy = 0; if (pt.size === 1) moved = 0; else { moved = 99; pd = gap(); } });
  h.addEventListener('pointermove', (e) => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pt.size === 1) { if (moved > 7) { touched = true; vx = dx * 0.009; vy = dy * 0.009; turn(vx, vy); } } else { const d = gap(); if (pd) zoom = clamp(zoom * d / pd, 0.5, 4); pd = d; } });
  for (const n of ['pointerup', 'pointercancel']) h.addEventListener(n, (e) => { if (!pt.delete(e.pointerId)) return; pd = 0; if (n === 'pointerup' && !pt.size && moved <= 7) tap(e.clientX, e.clientY); });
  h.addEventListener('wheel', (e) => { e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0012), 0.5, 4); }, { passive: false });
}
function tap(x, y) { if (mode === 'ar' && !found && !B.classList.contains('pin')) return; const r = R.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); const H = ray.intersectObjects(cell.picks, false).map((h) => h.object.userData.part), k = H.find((p) => p !== 'solA' && p !== 'solC') || H[0]; S.part = k && k !== S.part ? k : null; if (S.part && S.step >= 0) tour(-1); say(); }
const onSheet = () => mode === 'ar' && !B.classList.contains('pin'), rest = () => (onSheet() ? [0, 0] : [0.24, -0.3]), face = () => { spin.quaternion.setFromEuler(new THREE.Euler(...rest(), 0)); zoom = 1; vx = vy = 0; touched = false; };

/* ---------- الواجهة ---------- */
const btn = (k, i, t, f) => { const b = el('button', '', ic(I[i]) + `<span>${t}</span>`); b.id = k; b.onclick = () => f(b); $('#bar').append(b); return b; };
btn('b1', 'book', 'الشرح', () => tour(S.step >= 0 ? -1 : 0)); btn('b2', 'tune', 'تحكم', () => { const on = !B.classList.contains('ctl'); if (on && S.step >= 0) tour(-1); B.classList.toggle('ctl', on); $('#b2').classList.toggle('on', on); S.part = null; say(); }); btn('b3', 'tag', 'الأسماء', (b) => { S.names = !S.names; b.classList.toggle('on', S.names); $('#leg').style.visibility = S.names ? '' : 'hidden'; }).classList.add('on'); btn('b4', 'cam', 'الكاميرا', () => (mode !== 'ar' ? start() : B.classList.contains('pin') ? unpin() : pin()));
const lab4 = () => { const t = mode !== 'ar' ? ['cam', 'الكاميرا'] : B.classList.contains('pin') ? ['page', 'عالصفحة'] : ['pin', 'افصله']; $('#b4').innerHTML = ic(I[t[0]]) + `<span>${t[1]}</span>`; };
const chips = L.steps.map((s, i) => { const b = el('button', '', s[0]); b.onclick = () => tour(i); $('#tour').append(b); return b; });
function tour(i) { S.step = i; S.part = null; const on = i >= 0; if (on) { Object.assign(S, { bridge: true, wire: true, run: false }); B.classList.remove('ctl'); $('#b2').classList.remove('on'); spin.quaternion.setFromEuler(new THREE.Euler(onSheet() ? 0 : 0.2, i === 0 ? -0.18 : i === 2 ? 0.18 : 0, 0)); touched = true; zoom = 1; } else if (!B.classList.contains('home')) face(); B.classList.toggle('tour', on); $('#b1').classList.toggle('on', on); chips.forEach((b, k) => b.classList.toggle('on', k === i)); ui(); say(); }
const row = (k, label, n) => { const r = el('div', 'row', `<label for="r${k}">${label}</label><input id="r${k}" type="range" min="0" max="${n}" step="1"><output></output>`); $('#ctl').append(r); return [r.children[1], r.children[2]]; };
const eq = (t) => `<span dir="ltr">${t}</span>`, sA = row('cA', `تركيز ${eq(L.ions.ox)}`, C.length - 1), sC = row('cC', `تركيز ${eq(L.ions.red)}`, C.length - 1), sX = row('x', 'زمن العمل', 99);
sA[0].oninput = () => { S.cA = C[+sA[0].value]; change(); }; sC[0].oninput = () => { S.cC = C[+sC[0].value]; change(); }; sX[0].oninput = () => { S.run = false; S.x = +sX[0].value / 100; change(); };
const tg = el('div', 'tg', `<button id="tR"></button><button id="tB"></button><button id="tW"></button><button id="t0" class="ic" aria-label="رجّع قيم الملزمة">${ic(I.reset)}</button>`); $('#ctl').append(tg);
$('#tR').onclick = () => { if (!S.run && S.x > 0.985) S.x = 0; S.run = !S.run; if (S.run) Object.assign(S, { bridge: true, wire: true }); change(); }; $('#tB').onclick = () => { S.bridge = !S.bridge; S.run = false; change(); }; $('#tW').onclick = () => { S.wire = !S.wire; S.run = false; change(); }; $('#t0').onclick = () => { Object.assign(S, BOOK, { run: false }); change(); };
function change() { S.part = null; ui(); say(); }
const num = (v) => (v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toPrecision(1)).toString(), low = (v) => String(+(v >= 0.1 ? v.toFixed(2) : v.toPrecision(2)));
const cards = ['E<sub>cell</sub>|E° − 0.013 ln Q', 'E°<sub>cell</sub>|0.76 + 0.34', `Q|${L.ions.ox} / ${L.ions.red}`, 'ΔG|−nFE'].map((c, i) => { const [a, b] = c.split('|'), e = el('div', 'cd', `<small>${[`جهد الخلية`, 'الجهد القياسي', 'حاصل التفاعل', 'الطاقة الحرة'][i]}</small><b></b><i>${i === 3 ? 'ΔG = ' : ''}${b}</i>`); e.title = a; $('#cards').append(e); return e; });
function ui() {
  info = solveNow(); const c = info, v = [c.E.toFixed(2) + ' V', c.E0.toFixed(2) + ' V', num(c.Q), c.on ? '−' + Math.abs(c.dG).toFixed(1) + ' kJ' : '—']; cards.forEach((e, i) => { const b = e.children[1]; if (b.textContent !== v[i]) { if (b.textContent && !S.run) { e.classList.remove('fl'); void e.offsetWidth; e.classList.add('fl'); } b.textContent = v[i]; } }); cards[0].classList.toggle('off', !c.on);
  for (const [[i, o], k] of [[sA, S.cA], [sC, S.cC]]) { i.value = C.indexOf(k); i.style.setProperty('--p', i.value / i.max * 100 + '%'); o.textContent = `${k} M`; } sX[0].value = Math.round(S.x * 100); sX[0].style.setProperty('--p', S.x / 0.99 * 100 + '%'); sX[1].textContent = Math.round(S.x * 100) + '%'; const t = (q, a, h, r) => { const b = $(q); b.textContent = h; b.classList.toggle('on', a); b.classList.toggle('alert', !!r); }; t('#tR', S.run, S.run ? 'أوقف الزمن' : 'شغّل الزمن'); t('#tB', false, S.bridge ? 'ارفع الجسر' : 'رجّع الجسر', !S.bridge); t('#tW', false, S.wire ? 'افصل السلك' : 'وصّل السلك', !S.wire);
}
let said = ''; function say() {
  const c = info, conc = (S.cA !== 1 || S.cC !== 1) && !S.x; let t, p; if (S.step >= 0) [, t, p] = L.steps[S.step]; else if (S.part) [t, p] = L.parts[S.part]; else if (!S.wire) [t, p] = ['السلك مفصول، فتوقفت الخلية', 'لا طريق للإلكترونات من الأنود إلى الكاثود، فقراءة الفولتميتر صفر.']; else if (!S.bridge) [t, p] = ['بدون الجسر الملحي تتوقف الخلية', 'تتراكم شحنة موجبة في محلول الأنود وسالبة في محلول الكاثود، فيتوقف انتقال الإلكترونات.'];
  else if (S.x > 0.9) [t, p] = ['قاربت أيونات النحاس على النفاد', 'بهت اللون الأزرق، ونقص لوح الخارصين، وازداد لوح النحاس. إذا نفدت الأيونات تتوقف الخلية.']; else if (S.x > 0.01) [t, p] = ['الخلية تعمل مع الزمن', `يزداد تركيز ${eq(L.ions.ox)} وينقص تركيز ${eq(L.ions.red)}، فيقل جهد الخلية قليلاً وتضعف زرقة المحلول.`];
  else if (conc) [t, p] = c.Q > 1 ? ['قل الجهد عن 1.10 V', `لأن تركيز ${eq(L.ions.ox)} أكبر من تركيز ${eq(L.ions.red)}، حسب معادلة نيرنست.`] : c.Q < 1 ? ['زاد الجهد على 1.10 V', `لأن تركيز ${eq(L.ions.red)} أكبر من تركيز ${eq(L.ions.ox)}، حسب معادلة نيرنست.`] : ['بقي الجهد 1.10 V', `لأن التركيزين متساويان، فتكون ${eq('Q = 1')} و ${eq('ln 1 = 0')}.`];
  else [t, p] = ['الخلية تعمل تلقائياً', 'الإلكترونات تنتقل بالسلك من الخارصين إلى النحاس. دوّر المجسم بإصبعك، والمس أي جزء حتى تعرف وظيفته.'];
  const k = t + p; if (k === said) return; said = k; $('#st b').textContent = t; $('#st p').innerHTML = p; $('#st').classList.toggle('bad', !c.on && S.step < 0);
}
/* ---------- الأسماء بخطوط ---------- */
const svg = $('#lab svg'), tags = [], v = new THREE.Vector3();
function labels(on) {
  S.compact = B.classList.contains('ctl') || onSheet(); const Q = on ? cell.labels(S, S.step) : [], w = innerWidth, h = innerHeight, land = w > h && h <= 520, top = $('#leg').getBoundingClientRect().bottom + 6, pr = $('#pn').getBoundingClientRect(), bot = (land ? h : pr.top) - 8, W = land ? pr.left : w, a = [];
  for (const [p, t, d] of Q) { v.set(...p).applyMatrix4(cell.root.matrixWorld).project(cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; if (v.z < 1 && x > 0 && x < W && y > top - 30 && y < bot + 20) a.push({ t, x, y, d }); }
  while (tags.length < a.length) { const d = el('div', 'tag'), ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3.6); $('#lab').append(d); svg.append(ln, c); tags.push({ d, ln, c }); }
  tags.forEach((g, i) => { const s = i < a.length ? '' : 'none'; if (g.s !== s) { g.s = s; g.d.style.display = g.ln.style.display = g.c.style.display = s; } }); const put = [];
  a.forEach((q, i) => { const g = tags[i]; if (g.t !== q.t) { g.t = q.t; g.d.innerHTML = q.t; g.w = g.d.offsetWidth; g.h = g.d.offsetHeight; } const x = clamp(q.x - g.w / 2, 6, W - 6 - g.w); let y = q.d < 0 ? q.y - g.h - 12 : q.y + 9; for (let n = 0; n < 6 && put.some((b) => x < b.x + b.w + 4 && b.x < x + g.w + 4 && y < b.y + b.h + 3 && b.y < y + g.h + 3); n++) y += q.d * (g.h / 2 + 2); y = clamp(y, top, Math.max(top, bot - g.h)); put.push({ x, y, w: g.w, h: g.h }); g.d.style.transform = `translate(${x}px,${y}px)`; g.ln.setAttribute('x1', clamp(q.x, x + 8, x + g.w - 8)); g.ln.setAttribute('y1', q.d < 0 ? y + g.h : y); g.ln.setAttribute('x2', q.x); g.ln.setAttribute('y2', q.y); g.c.setAttribute('cx', q.x); g.c.setAttribute('cy', q.y); });
}
/* ---------- الواقع المعزز ---------- */
const warn = (t) => { $('#msg div').textContent = t; $('#msg').classList.add('on'); }; $('#msg button').onclick = () => { $('#msg').classList.remove('on'); three(); };
const place = () => { anchor.group.add(holder); tilt = null; A = null; };
function onPage(dt) { // واقف على الورقة، ويميل باتجاه عين الطالب حتى ما يشوفه من جوه
  const q = L.place, c = anchor.group.worldToLocal(cam.getWorldPosition(new THREE.Vector3())), a = Math.atan2(-(c.y - q.y), Math.max(1e-3, c.z)), want = clamp(a + 0.34, 0.34, Math.PI / 2); if (tilt === null) tilt = want; else if (Math.abs(want - tilt) > 0.35) onPage.go = true; if (onPage.go) { tilt += (want - tilt) * Math.min(1, dt * 2.5); if (Math.abs(want - tilt) < 0.03) onPage.go = false; }
  const s = q.s * zoom; holder.scale.setScalar(s); holder.rotation.set(tilt, 0, 0); holder.position.set(q.x, q.y, SIZE.depth / 2 * s * Math.cos(tilt) + 0.004); mid.position.set(0, SIZE.cy - SIZE.base, 0);
}
const pin = () => { B.classList.add('pin'); B.classList.remove('look'); cam.add(holder); A = null; lab4(); }, unpin = () => { B.classList.remove('pin'); place(); face(); B.classList.toggle('look', !found); lab4(); };
function three() { stop(); mode = '3d'; B.classList.remove('look', 'pin', 'home'); $('#home').classList.add('hide'); preview(); A = null; face(); lab4(); ui(); say(); }
function stop() { if (!ar) return; const a = ar; ar = null; anchor = null; found = false; try { a.stop(); } catch {} a.renderer.dispose(); $('#ar').innerHTML = ''; }
async function start() {
  const g = $('#go span'), t = g.textContent, back = () => { g.textContent = t; }; g.textContent = 'لحظة، نفتح الكاميرا'; if (!navigator.mediaDevices?.getUserMedia) { back(); return warn('هذا المتصفح ما يفتح الكاميرا. افتح الرابط بكروم أو سفاري.'); }
  try {
    const { MindARThree } = await import('../lib/mindar-image-three.prod.js'); $('#ar').classList.remove('hide'); $('#view').classList.add('hide'); if (!$('#dim')) { const d = el('div'); d.id = 'dim'; $('#ar').append(d); }
    const a = new MindARThree({ container: $('#ar'), imageTargetSrc: L.target, uiLoading: 'no', uiScanning: 'no', uiError: 'no', filterMinCF: 0.0006, filterBeta: 0.004, warmupTolerance: 3, missTolerance: 12 }); ar = a; await a.start(); a.video.play?.().catch(() => {}); if (ar !== a) return;
    anchor = a.addAnchor(0); R = a.renderer; scene = a.scene; cam = a.camera; mode = 'ar'; dress(R, scene, cam); place(); face(); a.resize(); anchor.onTargetFound = () => { found = true; tilt = null; B.classList.remove('look'); }; anchor.onTargetLost = () => { found = false; lostT = performance.now(); };
    B.classList.add('look'); B.classList.remove('pin', 'home'); $('#home').classList.add('hide'); lab4(); back(); ui(); say();
  } catch (e) { console.warn('ar', e); back(); stop(); mode = 'home'; preview(); warn('ما انفتحت الكاميرا. اسمح للموقع باستعمالها من إعدادات المتصفح وجرّب مرة ثانية.'); }
}
$('#go').onclick = start; $('#g3').onclick = three; $('#sk').onclick = pin; $('#br').onclick = () => { if (S.step >= 0) tour(S.step); else face(); };
$('#bh').onclick = () => { stop(); mode = 'home'; tour(-1); B.classList.remove('look', 'pin', 'ctl'); B.classList.add('home'); $('#b2').classList.remove('on'); Object.assign(S, BOOK, { run: false }); ui(); $('#home').classList.remove('hide'); preview(); face(); A = null; };

/* ---------- الحلقة ---------- */
let hud = 0; function frame(now) {
  const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now; const t = now / 1000; if (S.run) { S.x = Math.min(0.99, S.x + dt / 14); if (S.x >= 0.99) S.run = false; if ((hud += dt) > 0.1 || !S.run) { hud = 0; ui(); say(); } }
  if (!pt.size && Math.abs(vx) + Math.abs(vy) > 1e-4) { turn(vx, vy); vx *= 0.94; vy *= 0.94; } if (!touched && !still && !onSheet()) spin.quaternion.setFromEuler(new THREE.Euler(0.24, -0.3 * Math.cos(t * 0.35), 0));
  const pinned = B.classList.contains('pin'); fit(mode === 'home' ? 1 : 0.16); if (mode === 'ar' && !pinned) { if (found) { anchor.group.updateWorldMatrix(true, false); onPage(dt); } else if (now - lostT > 1200) B.classList.add('look'); } const show = mode !== 'ar' || pinned || found;
  if (show) { cam.updateMatrixWorld(); holder.updateWorldMatrix(true, true); cell.shadow.visible = !(mode === 'ar' && pinned); cell.draw(S, t, dt, cam, S.step >= 0 ? FOCUS[S.step].parts : S.part ? [S.part] : null); } labels(S.names && show && mode !== 'home'); R.render(scene, cam);
  if (raw > 55 && !P.has('hq') && document.visibilityState === 'visible') { if (++slow === 45) { dpr = Math.min(dpr, 1.25); R.setPixelRatio(dpr); size(); } } else if (slow < 45) slow = Math.max(0, slow - 0.5); requestAnimationFrame(frame);
}
B.classList.add('home'); try { preview(); } catch (e) { console.warn('webgl', e); $('#msg button').remove(); warn('هذا المتصفح ما يدعم عرض المجسمات. حدّث المتصفح أو افتح الرابط بكروم أو سفاري.'); throw e; }
face(); lab4(); ui(); say(); if (P.has('preview')) three(); window.__ar = { S, cell, tour, three, pin, unpin, ui, say, get found() { return found; }, get mode() { return mode; }, get tilt() { return tilt; }, spin, holder }; requestAnimationFrame(frame);
