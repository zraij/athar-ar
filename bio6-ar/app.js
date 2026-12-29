// أثر أكاديمي - تشغيل المجسم: معاينة بدون كاميرا، واقع معزز على الصفحة، ومجسم مثبت قدام الكاميرا
import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import { Kit, clamp } from './bio.js';
const $ = q => document.querySelector(q), B = document.body, el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const ic = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', cam: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>', cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>', reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/>', tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.5" cy="8.5" r="1.2"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', pin: '<path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v9"/>', q: '<path d="M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 2.2M12 18h.01"/><circle cx="12" cy="12" r="9.2"/>', page: '<path d="M6 3h9l4 4v14H6zM15 3v4h4"/>' };
export async function run(M, cfg) {
  const teacher = cfg.teacher, S = { ...M.defaults, solo: false }, P = new URLSearchParams(location.search);
  await Promise.all([document.fonts.load('800 40px Cairo', '2س'), document.fonts.load('700 20px Cairo', 'نص 1')]).catch(() => { });
  B.innerHTML = `<div id="ar"></div><div id="view"></div><div id="lab"><svg></svg></div>
<header id="hd"><div id="who"><b>${M.title}</b><span>${teacher} • أثر أكاديمي</span></div><button class="rb" id="bh" aria-label="الصفحة الأولى">${ic('<path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5"/>')}</button><button class="rb" id="br" aria-label="رجّع وضع المجسم">${ic(I.reset)}</button></header>
<div id="scan"><i></i><span>وجّه الكاميرة على صفحة «${M.title}» حتى تظهر كاملة</span></div><button class="big b" id="sk" style="background:var(--pan)">${ic(I.cube)}شوفه بدون الصفحة</button>
<section id="pn"><div id="ctl"><div id="cards"></div></div><div id="st" aria-live="polite"><div><b></b><p></p></div><button class="pb" aria-label="تشغيل">${ic(I.play)}</button></div><div id="sl"><input type="range" min="0" max="${M.MAX}" step="0.01" value="0" aria-label="المرحلة"></div><div id="chips"></div>
<div id="qz"><p></p><div class="o"></div><div class="ft"><span></span><button class="nx">التالي</button></div></div><div id="bar"></div></section>
<div id="home"><div class="t"><b>${teacher}</b><br>أحياء • السادس العلمي • الفصل الثالث</div><h1>${M.title}</h1><p>${cfg.intro}</p><button class="big a" id="go">${ic(I.cam)}افتح الكاميرة على الصفحة</button><button class="big b" id="g3">${ic(I.cube)}شوف المجسم بدون كاميرة</button><small>© أثر أكاديمي</small></div>
<div id="msg" role="alert"><div></div><button>شوف المجسم بدون كاميرة</button></div>`;
  // ---------- المشهد
  const K = new Kit(), model = M.build(K), spin = new THREE.Group(), holder = new THREE.Group(); spin.add(K.root); holder.add(spin);
  let mode = 'home', R = null, cam = null, scene = null, ar = null, anchor = null, found = false, everFound = false, dpr = Math.min(devicePixelRatio || 1, 2), zoom = 1, playing = true, hold = 0, target = null, last = performance.now(), T0 = last, touched = false, slow = 0, lostT = 0;
  const lights = c => { const l = new THREE.DirectionalLight('#fff', 1.25); l.position.set(-3, 5, 6); l.target.position.set(0, 0, -5); c.add(l, l.target); };
  const dress = (r, s, c) => { r.setPixelRatio(dpr); const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); s.add(new THREE.AmbientLight('#fff', .2)); if (!c.parent) s.add(c); lights(c); };
  let pv = null;
  function preview() {
    if (!pv) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 200); $('#view').append(r.domElement); dress(r, s, c); pv = { r, s, c }; }
    R = pv.r; scene = pv.s; cam = pv.c; scene.add(holder); holder.position.set(0, 0, 0); holder.rotation.set(0, 0, 0); holder.scale.setScalar(1); $('#view').classList.remove('hide'); $('#ar').classList.add('hide'); size();
  }
  // المساحة الفارغة بين الشريط العلوي واللوحة
  const area = () => { const h = innerHeight, w = innerWidth, land = w > h && h <= 520, pn = $('#pn').getBoundingClientRect(); if (mode === 'home') return { cx: w / 2, cy: h * .33, d: Math.min(w * .98, h * .50) }; if (land) return { cx: w * .26, cy: h * .56, d: Math.min(w * .48, h * .84) }; const a = 64, b = (B.classList.contains('look') ? h - 90 : pn.top) - 6; return { cx: w / 2, cy: (a + b) / 2, d: Math.min(w * .98, Math.max(150, b - a)) }; };
  let A = null;
  const size = () => { if (mode === 'ar' && ar) { ar.resize(); return; } if (!pv) return; pv.r.setPixelRatio(dpr); pv.r.setSize(innerWidth, innerHeight, false); pv.c.aspect = innerWidth / innerHeight; pv.c.updateProjectionMatrix(); };
  addEventListener('resize', size);
  function fit(k) {
    const g = area(); if (!A) A = { ...g }; for (const q in g) A[q] += (g[q] - A[q]) * k;
    const h = innerHeight, w = innerWidth;
    if (mode === 'ar' && !B.classList.contains('three')) return;
    const d = mode === 'ar' ? 1200 : 20, tan = Math.tan(cam.fov * Math.PI / 360), wr = d * tan * A.d / h; // نصف القطر بالعالم
    const s = wr / (M.radius * 1.04) * zoom; if (mode === 'ar') { holder.position.set((A.cx - w / 2) / h * 2 * d * tan, -(A.cy - h / 2) / h * 2 * d * tan, -d); holder.rotation.set(0, 0, 0); holder.scale.setScalar(s); }
    else { cam.position.set(0, 0, d); holder.position.set((A.cx - w / 2) / h * 2 * d * tan, -(A.cy - h / 2) / h * 2 * d * tan, 0); holder.scale.setScalar(s); }
  }
  // ---------- اللمس: دوران حر + تقريب باصبعين
  const pt = new Map(); let vx = 0, vy = 0, pd = 0; const ax = new THREE.Vector3(), qq = new THREE.Quaternion(), wq = new THREE.Quaternion();
  const turn = (dx, dy) => { holder.getWorldQuaternion(wq); cam.getWorldQuaternion(qq); wq.invert().multiply(qq); ax.set(0, 1, 0).applyQuaternion(wq); spin.quaternion.premultiply(qq.setFromAxisAngle(ax, dx)); ax.set(1, 0, 0).applyQuaternion(wq); spin.quaternion.premultiply(qq.setFromAxisAngle(ax, dy)); spin.quaternion.normalize(); };
  for (const h of [$('#view'), $('#ar')]) {
    h.style.touchAction = 'none';
    h.addEventListener('pointerdown', e => { if (mode === 'home') return; try { h.setPointerCapture(e.pointerId); } catch { } pt.set(e.pointerId, [e.clientX, e.clientY]); touched = true; vx = vy = 0; if (pt.size === 2) { const [a, b] = [...pt.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    h.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { vx = dx * .009; vy = dy * .009; turn(vx, vy); } else if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom = clamp(zoom * d / pd, .5, 3); pd = d; } });
    for (const n of ['pointerup', 'pointercancel']) h.addEventListener(n, e => { pt.delete(e.pointerId); pd = 0; });
    h.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * .0012), .5, 3); }, { passive: false });
  }
  const face = () => { spin.quaternion.setFromEuler(new THREE.Euler(-.14, .16, 0)); zoom = 1; vx = vy = 0; touched = false; };
  // ---------- الواجهة
  const inp = $('#sl input'), chips = M.stages.map((s, i) => { const b = el('button', '', s.short); b.onclick = () => goTo(i); b.setAttribute('aria-label', s.n); $('#chips').append(b); return b; });
  const setPlay = v => { playing = v; $('.pb').innerHTML = ic(v ? I.pause : I.play); $('.pb').setAttribute('aria-label', v ? 'إيقاف' : 'تشغيل'); };
  const goTo = t => { setPlay(false); target = t; };
  inp.addEventListener('input', () => { setPlay(false); target = null; S.t = +inp.value; });
  inp.addEventListener('change', () => { const r = Math.round(S.t); if (Math.abs(r - S.t) < .12) target = r; });
  $('.pb').onclick = () => { if (!playing && S.t > M.MAX - .02) S.t = 0; target = null; hold = 0; setPlay(!playing); };
  const btn = (k, i, t, f) => { const b = el('button', '', ic(I[i]) + `<span>${t}</span>`); b.id = k; b.onclick = () => f(b); $('#bar').append(b); return b; };
  btn('b1', 'tune', 'تحكم', b => { B.classList.toggle('open'); b.classList.toggle('on', B.classList.contains('open')); });
  const bn = btn('b2', 'tag', 'الأسماء', b => { S.names = !S.names; b.classList.toggle('on', S.names); }); bn.classList.toggle('on', S.names);
  btn('b4', 'pin', 'الكاميرة', () => { if (mode !== 'ar') return start(); B.classList.contains('three') ? unpin() : pin(); });
  btn('b5', 'q', 'اختبرني', () => { const on = !B.classList.contains('quiz'); B.classList.toggle('quiz', on); $('#b5').classList.toggle('on', on); if (on) ask(0); });
  const lab4 = () => { const b = $('#b4'), t = mode !== 'ar' ? ['cam', 'الكاميرة'] : B.classList.contains('three') ? ['page', 'عالصفحة'] : ['pin', 'ثبّته']; b.innerHTML = ic(I[t[0]]) + `<span>${t[1]}</span>`; };
  const up = [];
  for (const c of M.controls) {
    const r = el('div', 'row', `<label>${c.label}</label>`);
    if (c.type === 'chips') { const o = el('div', 'op'), bs = c.opts.map(([v, t]) => { const b = el('button', '', t); b.onclick = () => { S[c.key] = v; }; o.append(b); return [b, v]; }); r.append(o); up.push(() => bs.forEach(([b, v]) => b.classList.toggle('on', S[c.key] === v))); }
    else { const i = el('input'); Object.assign(i, { type: 'range', min: c.min, max: c.max, step: c.step, value: S[c.key] }); i.setAttribute('aria-label', c.label); const o = el('output'); i.oninput = () => { S[c.key] = +i.value; }; r.append(i, o); up.push(() => { i.value = S[c.key]; o.textContent = S[c.key]; i.style.setProperty('--p', (S[c.key] - c.min) / (c.max - c.min) * 100 + '%'); }); }
    $('#ctl').append(r);
  }
  { const r = el('div', 'row', '<label>أظهر</label>'), o = el('div', 'op'); for (const [k, t] of [['membrane', 'الغشاء'], ['solo', 'العضو حوله']]) { const b = el('button', '', t); b.onclick = () => { S[k] = !S[k]; }; o.append(b); up.push(() => b.classList.toggle('on', k === 'solo' ? !S.solo : S[k])); } r.append(o); $('#ctl').append(r); }
  let key = '', cEl = [];
  function ui() {
    const ph = M.phase(S.t), k = ph.title + ph.still; if (k !== key) { key = k; $('#st b').textContent = ph.title; $('#st p').textContent = ph.text; }
    const n = Math.round(S.t); chips.forEach((b, i) => b.classList.toggle('on', i === n)); if (document.activeElement !== inp || playing || target != null) inp.value = S.t; inp.style.setProperty('--p', S.t / M.MAX * 100 + '%');
    M.cards(S).forEach((c, i) => { let e = cEl[i]; if (!e) { e = cEl[i] = el('div', 'cd', '<small></small><b></b><i></i>'); $('#cards').append(e); } const [a, b, d] = e.children; if (a.textContent !== c.k) a.textContent = c.k; if (b.textContent !== String(c.v)) { if (b.textContent) { e.classList.remove('fl'); void e.offsetWidth; e.classList.add('fl'); } b.textContent = c.v; } if (d.textContent !== c.law) d.textContent = c.law; e.classList.toggle('hot', !!c.hot); });
    up.forEach(f => f());
  }
  // ---------- اختبرني
  let qi = 0, score = 0, done = false;
  function ask(i) { qi = i; done = false; if (!i) score = 0; const q = M.quiz[i], o = $('#qz .o'); $('#qz p').textContent = q.q; o.innerHTML = ''; $('#qz .ft span').textContent = `سؤال ${i + 1} من ${M.quiz.length}`; $('#qz .nx').style.visibility = 'hidden';
    q.o.forEach((t, j) => { const b = el('button', '', t); b.onclick = () => { if (done) return; done = true; const ok = j === q.a; if (ok) score++; b.classList.add(ok ? 'ok' : 'no'); o.children[q.a].classList.add('ok'); $('#qz .ft span').textContent = ok ? 'صح! شوف المجسم.' : 'الجواب الصح بالأخضر، وشوفه عالمجسم.'; Object.assign(S, q.s || {}); goTo(q.t); const n = $('#qz .nx'); n.style.visibility = 'visible'; n.textContent = i + 1 < M.quiz.length ? 'التالي' : 'النتيجة'; }; o.append(b); }); }
  $('#qz .nx').onclick = () => { if (qi < 0) { B.classList.remove('quiz'); $('#b5').classList.remove('on'); return; } if (qi + 1 < M.quiz.length) return ask(qi + 1); qi = -1; $('#qz p').textContent = score === M.quiz.length ? `عاشت إيدك! ${score} من ${M.quiz.length}` : `جاوبت ${score} من ${M.quiz.length}. راجع المراحل وجرّب مرة ثانية.`; $('#qz .o').innerHTML = ''; $('#qz .ft span').textContent = ''; $('#qz .nx').textContent = 'رجوع للمجسم'; };
  // ---------- الاسماء
  const svg = $('#lab svg'), tags = [], v = new THREE.Vector3();
  function labels(on) {
    const L = on ? model.labels(S) : [], w = innerWidth, h = innerHeight, land = w > h && h <= 520, top = 66, bot = (land ? h : $('#pn').getBoundingClientRect().top) - 8, W = land ? w * .52 : w, a = [];
    for (const [p, t] of L) { v.set(...p).applyMatrix4(K.root.matrixWorld).project(cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; if (v.z < 1 && x > 0 && x < W && y > top - 20 && y < bot + 10) a.push({ t, x, y, L: x < W / 2 }); }
    if (a.length > 1 && a.every(q => q.L === a[0].L)) { const s = [...a].sort((p, q) => p.x - q.x); (a[0].L ? s[s.length - 1] : s[0]).L = !a[0].L; }
    while (tags.length < a.length) { const d = el('div', 'tag'), ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 4); $('#lab').append(d); svg.append(ln, c); tags.push({ d, ln, c }); }
    tags.forEach((g, i) => { const s = i < a.length ? '' : 'none'; g.d.style.display = g.ln.style.display = g.c.style.display = s; });
    a.forEach((q, i) => { const g = tags[i]; if (g.d.textContent !== q.t) { g.d.textContent = q.t; g.w = 0; } if (!g.w) { g.w = g.d.offsetWidth; g.h = g.d.offsetHeight; } q.g = g; });
    for (const s of [true, false]) { let y = top; a.filter(q => q.L === s).sort((p, q) => p.y - q.y).forEach(q => { const { g } = q; let ty = clamp(q.y - g.h / 2 - 22, y, bot - g.h); y = ty + g.h + 6; const x = s ? 8 : W - 8 - g.w; g.d.style.transform = `translate(${x}px,${ty}px)`; const ex = s ? x + g.w : x; g.ln.setAttribute('x1', ex); g.ln.setAttribute('y1', ty + g.h / 2); g.ln.setAttribute('x2', q.x); g.ln.setAttribute('y2', q.y); g.c.setAttribute('cx', q.x); g.c.setAttribute('cy', q.y); }); }
  }
  // ---------- الواقع المعزز
  const say = t => { $('#msg div').textContent = t; $('#msg').classList.add('on'); };
  $('#msg button').onclick = () => { $('#msg').classList.remove('on'); three(); };
  const place = () => { anchor.group.add(holder); const q = cfg.place; holder.position.set(q.x, q.y, q.s * M.radius * .34 + .04); holder.rotation.set(.32, 0, 0); };
  const pin = () => { B.classList.add('three'); B.classList.remove('look'); cam.add(holder); A = null; lab4(); };
  const unpin = () => { B.classList.remove('three'); place(); face(); B.classList.toggle('look', !found); lab4(); };
  function three() { stopAR(); mode = '3d'; B.classList.remove('look', 'three'); $('#home').classList.add('hide'); preview(); A = null; lab4(); }
  function stopAR() { if (!ar) return; const a = ar; ar = null; anchor = null; found = false; try { a.stop(); } catch { } a.renderer.dispose(); $('#ar').innerHTML = ''; }
  async function start() {
    $('#go').textContent = 'لحظة…'; const back = () => { $('#go').innerHTML = ic(I.cam) + 'افتح الكاميرة على الصفحة'; };
    if (!navigator.mediaDevices?.getUserMedia) { back(); return say('هذا المتصفح ما يفتح الكاميرة. افتح الرابط بـ Chrome أو Safari.'); }
    try {
      const { MindARThree } = await import('../lib/mindar-image-three.prod.js'); $('#ar').classList.remove('hide'); $('#view').classList.add('hide'); if (!$('#dim')) { const d = el('div'); d.id = 'dim'; $('#ar').append(d); }
      const a = new MindARThree({ container: $('#ar'), imageTargetSrc: cfg.targets, uiLoading: 'no', uiScanning: 'no', uiError: 'no', filterMinCF: .0008, filterBeta: .004, warmupTolerance: 3, missTolerance: 12 });
      ar = a; await a.start(); a.video.play?.().catch(() => { }); if (ar !== a) return;
      anchor = a.addAnchor(0); R = a.renderer; scene = a.scene; cam = a.camera; mode = 'ar'; dress(R, scene, cam); place(); face(); a.resize(); touched = true;
      anchor.onTargetFound = () => { found = true; if (!everFound) { everFound = true; S.t = 0; hold = 1.2; setPlay(true); } B.classList.remove('look'); }; anchor.onTargetLost = () => { found = false; lostT = performance.now(); };
      B.classList.add('look'); B.classList.remove('three'); $('#home').classList.add('hide'); lab4(); back();
    } catch (e) { console.warn('ar', e); back(); stopAR(); mode = 'home'; preview(); say('ما انفتحت الكاميرة. اسمح للموقع باستعمال الكاميرة من إعدادات المتصفح وجرّب مرة ثانية.'); }
  }
  $('#go').onclick = start; $('#g3').onclick = three; $('#sk').onclick = pin; $('#br').onclick = face;
  $('#bh').onclick = () => { stopAR(); mode = 'home'; B.classList.remove('look', 'three', 'open', 'quiz'); $('#b1').classList.remove('on'); $('#b5').classList.remove('on'); $('#home').classList.remove('hide'); preview(); face(); A = null; S.t = 0; setPlay(true); };
  // ---------- الحلقة
  function step(now) {
    const dt = Math.min(.05, (now - last) / 1000), raw = now - last; last = now; const time = (now - T0) / 1000;
    if (target != null) { const d = target - S.t, v = Math.max(.35, Math.abs(d)) * 1.15 * dt; if (Math.abs(d) <= v) { S.t = target; target = null; } else S.t += Math.sign(d) * v; }
    else if (playing && mode !== 'q') { if (hold > 0) hold -= dt; else { const a = S.t, n = Math.floor(a + 1e-6) + 1; S.t = Math.min(M.MAX, a + dt * .24); if (S.t >= n - 1e-6 || S.t >= M.MAX) { S.t = Math.min(n, M.MAX); hold = 2.2; if (S.t >= M.MAX) { if (mode === 'home') { hold = 0; if (time % 9 < .06) S.t = 0; } else setPlay(false); } } } }
    if (!pt.size && (Math.abs(vx) + Math.abs(vy) > 1e-4)) { turn(vx, vy); vx *= .94; vy *= .94; }
    if (!touched && mode !== 'ar') spin.quaternion.setFromEuler(new THREE.Euler(-.14 + .05 * Math.sin(time * .5), .30 * Math.sin(time * .42), 0));
    const pinned = B.classList.contains('three'); if (mode === 'ar' && !pinned) { holder.scale.setScalar(cfg.place.s * zoom); if (!found && now - lostT > 1500) B.classList.add('look'); }
    B.classList.toggle('home', mode === 'home'); fit(mode === 'home' ? 1 : .16); const show = mode !== 'ar' || pinned || found;
    if (show) { cam.updateMatrixWorld(); K.begin(time); model.draw(S, time); K.end(cam); }
    if (mode !== 'home') { labels(S.names && show && !B.classList.contains('quiz')); ui(); } else labels(false);
    R.render(scene, cam);
    if (raw > 55 && !P.has('hq') && document.visibilityState === 'visible') { if (++slow === 45) { dpr = Math.min(dpr, 1.25); K.simple = true; R.setPixelRatio(dpr); size(); } } else if (slow < 45) slow = Math.max(0, slow - .5);
    requestAnimationFrame(step);
  }
  B.classList.add('home');
  try { preview(); } catch (e) { console.warn('webgl', e); $('#msg div').textContent = 'هذا المتصفح ما يدعم عرض المجسمات. حدّث المتصفح، أو افتح الرابط بـ Chrome أو Safari على موبايل ثاني.'; $('#msg button').remove(); $('#msg').classList.add('on'); $('#go').remove(); $('#g3').remove(); return; }
  face(); setPlay(true); lab4();
  if (P.has('preview')) three();
  window.__ar = { S, K, get mode() { return mode; }, get found() { return found; }, goTo, holder, spin, pin, unpin };
  requestAnimationFrame(step);
}
