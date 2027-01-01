// المشهد: الطاولة والورقة، الحبر، البابين، البئر، اللوحة، القطع، والكاميرا
import * as THREE from 'three';
import { PANEL, PAGE, pathOf, pointAt } from './scenes.js';
import { makeModel } from './models.js';
import { mat, applyReal, disposeTree, canvasTex, buildTextures, TEX, ADD, lerp, clamp, smooth, mesh, cyl, rbox, screw, BUILD } from './parts.js';

const V3 = THREE.Vector3, { PI, sin, cos, min, max, abs, round } = Math, U = 10 / PANEL.w, HX = 5, HZ = PANEL.h * U / 2, PX = 6.5; // PX بكسل لكل ملم بقماش الحبر
export const toW = (p, y = 0) => new V3((p[0] - PANEL.w / 2) * U, y, (p[1] - PANEL.h / 2) * U);
const INK = { wire: '#b5622a', cell: '#d99a1c', key: '#8c5a2b', diode: '#6a3fd6', led: '#c2255c', res: '#1b6fd8', amp: '#0c7486' };
let sd = 5; const rnd = () => ((sd = (sd * 48271) % 2147483647) / 2147483647);
const backOut = (t) => { const c = 1.6, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.setClearColor(0, 0); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(34, 1, 0.1, 400); this.bg = new THREE.Color('#8a6242'); this.scene.background = this.bg; applyReal(1); buildTextures(); this.lights(); this.table();
    this.root = new THREE.Group(); this.scene.add(this.root); this.view = { t: 0, p: 0, z: 1, vt: 0, vp: 0 }; this.room = null; this.head = 76; this.foot = 150; this.env = 1; this.live = 0; this.zoomD = 0; this.lens = false; this.clock = 0;
  }
  lights() {
    const e = new THREE.Scene(), box = (w, h, d, c, x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); return m; };
    const room = box(24, 14, 24, '#a3a09b', 0, 5, 0, 0.95); room.material.side = THREE.BackSide; box(24, 0.2, 24, '#6b4a30', 0, -2, 0, 0.7); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(0.1, 3.4, 3, '#dcecff', -11.6, 3 + j * 3.8, -4 + i * 3.4, 9);
    box(4, 0.1, 1.2, '#ffe2b8', 4, 11.6, 2, 12); box(0.1, 3, 6, '#ffd9ab', 11.6, 4, 2, 2.6); box(9, 4.5, 0.1, '#dfe8f4', -1, 4.5, 11.6, 2.4); const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(e, 0.02).texture;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xd8cbbd, 0.22); this.scene.add(this.hemi); const k = this.key = new THREE.DirectionalLight(0xfff0dc, 1.05); k.position.set(-6, 13, -4); k.castShadow = true; k.shadow.mapSize.set(1536, 1536); Object.assign(k.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 30 }); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.02; k.shadow.radius = 4; this.scene.add(k);
  }
  wood(a, b, c, rep) {
    return canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const y = rnd() * h, k = 2 + rnd() * 9, f = 1 + (rnd() * 2 | 0), ph = rnd() * 6; g.strokeStyle = rnd() < 0.6 ? b : c; g.globalAlpha = 0.05 + rnd() * 0.2; g.lineWidth = 0.6 + rnd() * 3; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + k * sin(x / w * PI * 2 * f + ph)); g.stroke(); } g.globalAlpha = 1;
    }, { repeat: rep });
  }
  table() {
    const t = this.wood('#b98a5e', '#7a4f2c', '#e0b98e', [3, 3]), q = new THREE.Shape([[-60, -60], [60, -60], [60, 60], [-60, 60]].map((v) => new THREE.Vector2(...v))), h = 0.07; q.holes.push(new THREE.Path([[-HX + h, -HZ + h], [-HX + h, HZ - h], [HX - h, HZ - h], [HX - h, -HZ + h]].map((v) => new THREE.Vector2(...v)))); t.repeat.set(1 / 26, 1 / 26);
    const d = this.desk = mesh(new THREE.ShapeGeometry(q), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, envMapIntensity: 0.5 }), 0, -0.04, 0, this.scene); d.rotation.x = -PI / 2; d.castShadow = false; /* مقصوصة تحت الإطار حتى يبين البئر */ this.boardTex = this.wood('#6d4a35', '#3a2214', '#a57c5e', [1, 1]);
  }

  /* ---------- تحميل صفحة ---------- */
  load(S, image) {
    if (this.pg) { this.root.remove(this.pg); disposeTree(this.pg); } this.model = null; this.S = S; this.path = pathOf(S); this.pg = new THREE.Group(); this.root.add(this.pg); this.o = 0; this.up = 0; this.built = 0; this.lens = false; this.parts = new Map(); this.s = 0; this.gold = 0;
    const tx = new THREE.Texture(image); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.needsUpdate = true; this.pageTex = tx;
    // الورقة ومكان الإطار مقصوص منها
    const X = (mm) => (mm - PAGE.x - PANEL.w / 2) * U, Z = (mm) => (mm - PAGE.y - PANEL.h / 2) * U, sh = new THREE.Shape([[0, 0], [PAGE.w, 0], [PAGE.w, PAGE.h], [0, PAGE.h]].map((q) => new THREE.Vector2(X(q[0]), Z(q[1])))), e = 0.9 * U, hole = new THREE.Path([[-HX + e, -HZ + e], [-HX + e, HZ - e], [HX - e, HZ - e], [HX - e, -HZ + e]].map((q) => new THREE.Vector2(...q))); sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i); uv.setXY(i, (x / U + PAGE.x + PANEL.w / 2) / PAGE.w, 1 - (z / U + PAGE.y + PANEL.h / 2) / PAGE.h); P.setXYZ(i, x, 0, z); } g.computeVertexNormals();
    this.paper = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, toneMapped: false, color: '#f7f5f0' })); this.pg.add(this.paper);
    this.shade = new THREE.Mesh(g, new THREE.ShadowMaterial({ opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })); this.shade.position.y = 0.004; this.shade.receiveShadow = true; this.pg.add(this.shade); this.paperShadow = new THREE.Mesh(new THREE.PlaneGeometry(PAGE.w * U + 0.5, PAGE.h * U + 0.5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: TEX.shadow, color: 0, transparent: true, opacity: 0.3, depthWrite: false })); this.paperShadow.position.set(0.1, -0.03, Z(PAGE.h / 2) + 0.15); this.pg.add(this.paperShadow);
    // الحبر
    const c = this.inkC = document.createElement('canvas'); c.width = PANEL.w * PX; c.height = PANEL.h * PX; this.inkG = c.getContext('2d'); this.inkT = new THREE.CanvasTexture(c); this.inkT.colorSpace = THREE.SRGBColorSpace; this.inkT.anisotropy = 4;
    this.ink = new THREE.Mesh(new THREE.PlaneGeometry(10, HZ * 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: this.inkT, transparent: true, depthWrite: false, toneMapped: false })); this.ink.position.y = 0.012; this.ink.renderOrder = 2; this.pg.add(this.ink);
    this.tip = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, ...ADD, opacity: 0, depthTest: false })); this.tip.renderOrder = 9; this.pg.add(this.tip);
    this.jit = this.path.items.map((it) => (it.wire ? [it.pts] : it.strokes.map((s) => s.pts)).map((L) => { const o = []; let a = 0, b = 0; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 3)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n; a = a * 0.7 + (rnd() - 0.5) * 0.42; b = b * 0.7 + (rnd() - 0.5) * 0.42; o.push([p[0] + (q[0] - p[0]) * t + a, p[1] + (q[1] - p[1]) * t + b]); } } return o; }));
    this.doors(tx, image); this.well(); this.board(); this.draw(0);
  }

  /* ---------- الحبر يمشي ويا الإصبع ---------- */
  stroke(g, L, f0, f1, w, col) { // جزء من الخط
    if (f1 <= f0) return; let T = 0; const l = [0]; for (let i = 1; i < L.length; i++) l.push(T += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const a = f0 * T, b = f1 * T, at = (d) => { let i = 1; while (i < L.length - 1 && l[i] < d) i++; const t = (d - l[i - 1]) / (l[i] - l[i - 1] || 1); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t]; };
    g.strokeStyle = col; g.lineWidth = w * PX; g.beginPath(); const p = at(a); g.moveTo(p[0] * PX, p[1] * PX); for (let i = 0; i < L.length; i++) if (l[i] > a && l[i] < b) g.lineTo(L[i][0] * PX, L[i][1] * PX); const q = at(b); g.lineTo(q[0] * PX, q[1] * PX); g.stroke();
  }
  inkOn(g, s, gold = 0) { // gold: من أسود إلى لون كل قطعة
    g.lineCap = g.lineJoin = 'round'; const A = new THREE.Color('#131a2a'), mix = (c) => '#' + A.clone().lerp(new THREE.Color(c), gold).getHexString();
    this.path.items.forEach((it, i) => { if (s <= it.s0) return; const f = clamp((s - it.s0) / (it.s1 - it.s0)), col = mix(it.c || INK[it.wire ? 'wire' : it.part.kind]); this.jit[i].forEach((L, j) => { const a = it.wire ? 0 : it.strokes[j].f0, b = it.wire ? 1 : it.strokes[j].f1; this.stroke(g, L, 0, clamp((f - a) / (b - a || 1)), 1.7, col); }); if (it.wire && !gold && s < it.s1 + 16 && s < this.path.len) { const T = it.s1 - it.s0, e = min(s, it.s1), b = max(it.s0, s - 16); if (e > b) this.stroke(g, this.jit[i][0], (b - it.s0) / T, (e - it.s0) / T, 1.9, '#f5a81c'); } });
  }
  draw(s, gold = 0) { this.s = s; this.gold = gold; const g = this.inkG; g.clearRect(0, 0, this.inkC.width, this.inkC.height); this.inkOn(g, s, gold); this.inkT.needsUpdate = true; const p = toW(pointAt(this.path, s < this.path.len ? s + 0.6 : s), 0.05); this.tip.position.copy(p); }

  /* ---------- الصفحة تنفتح من النص ---------- */
  doors(tx, image) {
    const c = this.doorC = document.createElement('canvas'); c.width = this.inkC.width; c.height = this.inkC.height; this.doorT = new THREE.CanvasTexture(c); this.doorT.colorSpace = THREE.SRGBColorSpace; this.doorT.anisotropy = 8; this.image = image; this.paintDoors();
    this.door = [-1, 1].map((s) => { const g = new THREE.PlaneGeometry(1, 1, 26, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setX(i, s < 0 ? u / 2 : 1 - u / 2); } g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); const G = new THREE.Group(), f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.doorT, vertexColors: true, toneMapped: false, color: '#f7f5f0', side: s < 0 ? THREE.FrontSide : THREE.BackSide })), b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#efe9dc', vertexColors: true, toneMapped: false, side: s < 0 ? THREE.BackSide : THREE.FrontSide })); f.castShadow = true; G.add(f, b); this.pg.add(G); return { g, s, G }; }); this.bend(0);
  }
  paintDoors() { const g = this.doorC.getContext('2d'), k = this.image.width / PAGE.w; g.drawImage(this.image, PAGE.x * k, PAGE.y * k, PANEL.w * k, PANEL.h * k, 0, 0, this.doorC.width, this.doorC.height); if (this.path) this.inkOn(g, this.s || 0, this.gold); this.doorT.needsUpdate = true; }
  bend(o) {
    const L = HX - 0.05, h = HZ - 0.05, a0 = 2.72 * smooth(0.12, 1, o), a1 = 2.98 * smooth(0, 0.86, o); for (const D of this.door) {
      const p = D.g.attributes.position, n = 26; let x = 0, y = 0; const X = [0], Y = [0], C = [1]; for (let i = 1; i <= n; i++) { const a = lerp(a0, a1, Math.sqrt((i - 0.5) / n)); x += cos(a) * L / n; y += sin(a) * L / n; X.push(x); Y.push(y); C.push(a < PI / 2 ? lerp(1, 0.7, sin(a)) : lerp(0.93, 0.7, sin(a))); }
      for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) { const k = j * (n + 1) + i; p.setXYZ(k, D.s * (-X[i] + L), Y[i] + 0.006, j ? h : -h); D.g.attributes.color.setXYZ(k, C[i], C[i], C[i]); } p.needsUpdate = D.g.attributes.color.needsUpdate = true; D.g.computeVertexNormals(); 
    }
  }
  /* ---------- البئر المضوي تحت الورقة ---------- */
  well() {
    const t = canvasTex(512, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#49b6ff'); q.addColorStop(0.16, '#1a5fb0'); q.addColorStop(0.6, '#0a2550'); q.addColorStop(1, '#04102a'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,205,255,.4)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * w / 16, 0); g.lineTo(i * w / 16, h); g.stroke(); } for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(0, i * h / 5); g.lineTo(w, i * h / 5); g.stroke(); } });
    const G = this.wellG = new THREE.Group(), D = 1.9, w = HX * 2 - 0.09, h = HZ * 2 - 0.09, m = new THREE.MeshBasicMaterial({ map: t, side: THREE.FrontSide, toneMapped: false }), wall = (W, x, z, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(W, D), m); o.position.set(x, -D / 2, z); o.rotation.y = ry; G.add(o); }; wall(w, 0, -h / 2, 0); wall(w, 0, h / 2, PI); wall(h, -w / 2, 0, PI / 2); wall(h, w / 2, 0, -PI / 2);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#051633', toneMapped: false })); f.position.y = -D; G.add(f); G.visible = false; this.pg.add(G);
  }

  /* ---------- اللوحة والقطع ---------- */
  board() {
    const B = this.bd = new THREE.Group(); B.visible = false; this.pg.add(B); const w = 9.55, d = HZ * 2 - 0.42; if (this.S.model && !this.gridTex) this.gridTex = canvasTex(1024, 768, (g, W, H) => { g.fillStyle = '#10234a'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(130,175,240,.22)'; g.lineWidth = 1.5; for (let i = 0; i <= 32; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, H); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(W, i * 32); g.stroke(); } }); const plate = this.S.model ? { map: this.gridTex.clone(), roughness: 0.38, envMapIntensity: 0.5 } : { map: this.boardTex.clone(), roughness: 0.5, envMapIntensity: 0.62, color: '#efe4da' }; if (this.S.model) { plate.map.repeat.set(0.1, 0.13); plate.map.offset.set(0.5, 0.5); plate.map.wrapS = plate.map.wrapT = THREE.RepeatWrapping; } plate.map.needsUpdate = true; mesh(rbox(w, 0.26, d, 0.35, 0.03), new THREE.MeshStandardMaterial(plate), 0, 0, 0, B); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) screw(B, x * (w / 2 - 0.32), 0.13, z * (d / 2 - 0.32), 1.5);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, d * 1.1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: TEX.shadow, color: 0x2f9dff, ...ADD, opacity: 0.55, toneMapped: false })); under.position.y = -0.3; B.add(under); this.deck = new THREE.Group(); this.deck.position.y = 0.13; B.add(this.deck);
    const n = 150; this.dot = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ color: 0x4f93ff, toneMapped: false }), n); this.dot.frustumCulled = false; this.dot.count = 0; this.deck.add(this.dot); this.nd = n;
  }
  // يبني القطع مرة وحدة، ومرة ثانية بس للقطعة اللي تغيّرت
  build(state) { if (this.S.model) { this.model?.dispose(); this.model = makeModel(this.S.model, this.deck, state); return; } for (const p of this.S.parts) this.addPart(p, state); this.wires(); }
  addPart(p, st) {
    let E = this.parts.get(p.id); if (E) { this.deck.remove(E.g); disposeTree(E.g); } const o = { key: { span: 1, reach: 0.95, closed: st.bias !== 0 }, res: { span: 1.15, R: st.R, reach: 1.3 }, cell: { cells: 2, maxLen: 2.05 }, amp: {}, diode: { span: 1.12 }, led: { span: 1.12, d: st.d } }[p.kind], m = BUILD[p.kind](o), g = new THREE.Group(), c = toW(p.at); g.position.set(c.x, 0, c.z); g.add(m.group); m.group.rotation.y = -p.a + (p.kind === 'cell' ? PI : 0); if (m.J) { m.J.group.rotation.y = p.a; m.J.beam.visible = !p.a; } if (p.kind === 'amp') m.group.rotation.y = 0;
    const k = new THREE.Mesh(new THREE.BoxGeometry(max(m.half * 2, 1), max(m.height, 0.6), max(m.wide * 2, 1)), new THREE.MeshBasicMaterial({ visible: false })); k.position.y = m.height / 2; m.group.add(k); k.userData.id = p.id; this.deck.add(g); E = { p, g, m, pick: k, c, base: m.group.rotation.y, flip: E ? E.flip : 0, t: E ? 1 : 0 }; this.parts.set(p.id, E); return E;
  }
  wires() {
    if (this.wg) { this.deck.remove(this.wg); disposeTree(this.wg); } const G = this.wg = new THREE.Group(); this.deck.add(G); this.runs = []; const its = this.path.items, m = mat({ f: '#d98a5a', c: '#e39a68', m: 0.75, r: 0.3, env: 1.3 }), n = its.length;
    // السلك الأول والأخير سلك واحد يمر بالنقطة الحمراء
    const last = its[n - 1], first = its[0].wire ? its[0] : null, runs = its.filter((i) => i.wire && i !== last && i !== first).map((i) => ({ pts: i.pts, a: its[its.indexOf(i) - 1], b: its[its.indexOf(i) + 1] })); runs.push(first ? { pts: [...last.pts.slice(0, -1), ...first.pts.slice(1)], a: its[n - 2], b: its[1] } : { pts: last.pts, a: its[n - 2], b: its[0] });
    for (const w of runs) {
      let P = w.pts.map((q) => toW(q, 0)); const trim = (L, it) => { const E = this.parts.get(it.part.id), h = E.m.half + 0.02, d = L[1].clone().sub(L[0]).normalize(), s = E.c.clone().setY(0).addScaledVector(d, h); L[0] = s; }; trim(P, w.a); P.reverse(); trim(P, w.b); P.reverse();
      const Q = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i].clone().sub(P[i - 1]).normalize(), b = P[i + 1].clone().sub(P[i]).normalize(), r = 0.3, s = P[i].clone().addScaledVector(a, -r), e = P[i].clone().addScaledVector(b, r); for (let k = 0; k <= 8; k++) { const t = k / 8; Q.push(s.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(P[i], 2 * t * (1 - t)).addScaledVector(e, t * t)); } } Q.push(P[P.length - 1]); const D = []; for (let i = 1; i < Q.length; i++) { const l = Q[i].distanceTo(Q[i - 1]), k = max(1, Math.ceil(l / 0.25)); for (let j = i > 1 ? 1 : 0; j <= k; j++) D.push(Q[i - 1].clone().lerp(Q[i], j / k)); }
      const c = new THREE.CatmullRomCurve3(D, false, 'centripetal'), L = c.getLength(), t = new THREE.Mesh(new THREE.TubeGeometry(c, max(8, round(L / 0.08)), 0.058, 10), m); t.position.y = 0.075; t.castShadow = t.receiveShadow = true; G.add(t); this.runs.push({ c, L, t, off: 0, n: t.geometry.index.count });
    }
  }

  /* ---------- الكاميرا ---------- */
  size(w, h) { this.W = w; this.H = h; this.r.setPixelRatio(min(devicePixelRatio || 1, this.room ? 1.5 : 1.8)); this.r.setSize(w, h, false); }
  setRoom(room) { this.room = room; this.desk.visible = !room; this.scene.background = room ? null : this.bg; this.still(); this.root.rotation.y = 0; this.root.position.set(0, 0, 0); this.root.scale.setScalar(1); this.size(this.W, this.H); }
  // الكاميرا الحقيقية: الصفحة ثابتة بمكانها والنظر من حساس الهاتف
  roomCam(dt) {
    const c = this.cam, v = this.view, W = this.W, H = this.H, R = this.room, fov = 60, tn = Math.tan(fov * PI / 360); v.t += v.vt; v.vt *= Math.pow(0.9, dt * 60); this.zoomD += ((this.lens ? 1 : 0) - this.zoomD) * min(1, dt * 4); const l = smooth(0, 1, this.live), z = smooth(0, 1, this.zoomD), cw = this.S.cam, off = (this.foot - this.head) / 2; this.shift = (this.shift ?? off) + (off - (this.shift ?? off)) * min(1, dt * 5);
    const d = lerp(10.9, cw ? max(cw.w, 9.2) : 10.7, l) / (2 * tn * W / H) * v.z + 0.6, dir = new V3(0, tn * 2 * this.shift / H, -1).normalize().applyQuaternion(R.q0), T = new V3(0, lerp(0, cw ? cw.y * 0.7 : 0.6, l), lerp(-0.5, 0.1, l)); c.fov = fov; c.aspect = W / H; c.clearViewOffset(); c.up.set(0, 1, 0); c.position.copy(T).addScaledVector(dir, -d); c.quaternion.copy(R.q); c.updateProjectionMatrix(); c.updateMatrixWorld(true); this.dist = d;
    const s = lerp(1, this.model ? 10 / max(3, cw.lens * 2.2) : 2.3, z), f = this.focusAt(); this.root.rotation.y = v.t; this.root.scale.setScalar(s); this.root.position.set(0, 0, 0); if (f) { const q = f.clone().multiplyScalar(s).applyAxisAngle(new V3(0, 1, 0), v.t); this.root.position.copy(T.clone().setY(1.2).sub(q)).multiplyScalar(z); } this.root.updateMatrixWorld(true);
  }
  // مركز التقريب بإحداثيات الصفحة
  focusAt() { if (this.model) { const p = this.model.focus().clone(); p.y += this.bd.position.y + this.deck.position.y; return p; } const D = this.parts?.get('D'), J = D?.m.J; return D ? new V3(D.c.x, 0.75 + (J ? J.y0 * 0.9 : 0), D.c.z) : null; }
  camera(dt) {
    if (this.room?.live) return this.roomCam(dt); const c = this.cam, v = this.view, W = this.W, H = this.H, M = this.S?.cam; this.shift = undefined;
    v.t += v.vt; v.p += v.vp; const k = Math.pow(0.9, dt * 60); v.vt *= k; v.vp *= k; this.zoomD += ((this.lens ? 1 : 0) - this.zoomD) * min(1, dt * 4); const l = smooth(0, 1, this.live), z = smooth(0, 1, this.zoomD), free = max(140, H - this.head - this.foot), fov = 34, vh = 2 * Math.tan(fov * PI / 360), F = z > 0.001 ? this.focusAt() : null;
    const fit = (w, h) => max(w / (vh * W / H), h / (vh * free / H)); let phi = lerp(0.09, M ? M.phi : 0.66, l), th = 0, dist = lerp(fit(10.9, 9.2), M ? fit(M.w, M.h) + 1.2 : fit(10.7, 5.6) + 1.2, l); const T = new V3(0, lerp(0, M ? M.y + 0.6 : 0.6, l), lerp(-0.5, 0.1, l)); if (F) { T.lerp(F, z); phi = lerp(phi, M ? min(1.3, M.phi + 0.12) : 1.32, z); th = lerp(th, M ? 0.16 : 0.1, z); dist = lerp(dist, M ? fit(M.lens, M.lens * 0.74) : fit(3.9, 2.9), z); }
    v.p = clamp(phi + v.p, 0.02, 1.48) - phi; v.t = clamp(v.t, -2.6, 2.6); phi += v.p; th += v.t; dist *= v.z; c.fov = fov; c.aspect = W / H; c.position.set(T.x + dist * sin(phi) * sin(th), T.y + dist * cos(phi), T.z + dist * sin(phi) * cos(th)); c.up.set(-sin(th), 0, -cos(th)).lerp(new V3(0, 1, 0), smooth(0.02, 0.4, phi)).normalize(); c.lookAt(T); c.setViewOffset(W, H, 0, (this.foot - this.head) / 2, W, H); c.updateMatrixWorld(true); this.dist = dist;
  }
  still() { Object.assign(this.view, { t: 0, p: 0, z: 1, vt: 0, vp: 0 }); }
  ray(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), this.cam); return r; }
  // نقطة الشاشة ← ملم داخل الإطار
  mm(x, y) { const p = this.ray(x, y).ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), new V3()); if (p) this.root.worldToLocal(p); return p && [p.x / U + PANEL.w / 2, p.z / U + PANEL.h / 2]; }
  pick(x, y) { const h = this.ray(x, y).intersectObjects([...this.parts.values()].map((E) => E.pick), false)[0]; return h ? h.object.userData.id : null; }
  onBoard(p, y = 0.95) { return this.screen(this.root.localToWorld(toW(p, y))); }
  onDeck(v) { return this.screen(this.deck.localToWorld(v.clone())); }
  screen(v) { const q = v.clone().project(this.cam); return { x: (q.x + 1) / 2 * this.W, y: (1 - q.y) / 2 * this.H, ok: q.z < 1 }; }

  /* ---------- كل لقطة ---------- */
  tick(dt, st) {
    this.clock += dt; const t = this.clock; this.camera(dt); if (!this.pg) return; this.pg.visible = !this.room?.waiting; this.wellG.visible = this.o > 0.01; this.ink.visible = this.o <= 0; for (const D of this.door) D.G.visible = true; this.shade.visible = this.o > 0.02;
    this.r.toneMappingExposure = 1; const y = lerp(-1.75, 0.6, backOut(clamp(this.up))); this.bd.visible = this.up > 0.001; this.bd.position.y = y; const sim = st.sim || { i: 0, vd: 0 };
    if (this.bd.visible && this.model) this.model.update(dt, t, st, clamp((this.built - 0.1) / 1.3), this.cam.quaternion, this.lens);
    else if (this.bd.visible) {
      let i = 0; const q = this.cam.quaternion; for (const E of this.parts.values()) { const a = clamp((this.built - 0.35 - i++ * 0.13) / 0.32); if (E.t < a || a < 1) E.t = a; const s = E.t <= 0 ? 0.001 : backOut(E.t); E.g.scale.setScalar(max(0.001, s)); E.g.position.y = (1 - clamp(E.t)) * 1.3; if (E.p.kind === 'cell') { const aim = st.bias < 0 ? PI : 0; E.flip += (aim - E.flip) * min(1, dt * 7); E.m.group.rotation.y = E.base + E.flip; E.g.position.y += sin(E.flip) * 0.55; } E.m.update({ b: 1, t, camQ: q, V: sim.vd, i: sim.i, closed: st.bias !== 0, dive: this.lens, dep: st.dep, zoom: 1, off: null }); }
      const M = new THREE.Matrix4(), id = new THREE.Quaternion(), P = new V3(), S = new V3(), I = abs(sim.i), sp = I < 2e-5 ? 0 : 0.35 + 0.5 * Math.log10(I / 2e-5), vis = smooth(0, 0.5, sp); let n = 0; for (const w of this.runs) { w.t.geometry.setDrawRange(0, Math.floor(w.n * clamp(this.built / 0.7) / 3) * 3); if (vis < 0.01 || this.built < 1.6) continue; w.off = ((w.off - Math.sign(sim.i) * sp * dt) % 0.42 + 0.42) % 0.42; for (let d = w.off; d < w.L && n < this.nd; d += 0.42) { w.c.getPointAt(d / w.L, P); P.y = 0.14; M.compose(P, id, S.setScalar(0.072 * vis)); this.dot.setMatrixAt(n++, M); } } this.dot.count = n; this.dot.instanceMatrix.needsUpdate = true;
    }
    this.tip.material.opacity = this.o <= 0 && st.tracing ? 0.85 + 0.15 * sin(t * 9) : 0; this.tip.scale.setScalar(1.15); this.r.render(this.scene, this.cam);
  }
}
