// الكاميرا الحية: ترسم اللقطة ورا المجسم وتعطيها للمتتبّع بنفس اللحظة، حتى ما يزحف المجسم عن الورقة
import { Tracker } from './track.js';

export class Camera {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.s = document.createElement('canvas'); this.sg = this.s.getContext('2d', { willReadFrequently: true }); this.v = null; this.stream = null; this.mode = null; this.frozen = false; this.last = -1; this.big = false; this.light = 1;
  }
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } });
    const v = this.v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = this.stream; await v.play(); this.mode = 'live'; this.frozen = false; this.t = new Tracker(); this.last = -1; this.pt = performance.now();
  }
  stop() { this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; if (this.v) { this.v.srcObject = null; this.v = null; } this.mode = null; this.frozen = false; }
  fit(w, h, long) { const k = Math.min(1, long / Math.max(w, h)); return [Math.round(w * k), Math.round(h * k)]; }
  // لقطة جديدة؟ يرجع: undefined ماكو جديد، null ما لگى الورقة، أو المتتبّع
  frame() {
    const v = this.v; if (this.mode !== 'live' || this.frozen || !v || v.readyState < 2 || v.currentTime === this.last) return undefined; this.last = v.currentTime; const now = performance.now(), dt = Math.min(0.2, Math.max(0.008, (now - this.pt) / 1000)); this.pt = now;
    if (this.c.width !== v.videoWidth || this.c.height !== v.videoHeight) { this.c.width = v.videoWidth; this.c.height = v.videoHeight; this.t.reset(); } this.g.drawImage(v, 0, 0);
    const r = this.track(v, v.videoWidth, v.videoHeight, this.big ? 900 : 640, dt); this.big = r ? r.side < (this.big ? 26 : 19) : !this.big && this.n++ % 3 === 0; return r;
  }
  n = 0;
  track(src, w, h, long, dt) {
    const [a, b] = this.fit(w, h, long); if (this.s.width !== a || this.s.height !== b) { this.s.width = a; this.s.height = b; this.t.flt = null; } this.sg.drawImage(src, 0, 0, a, b); const d = this.sg.getImageData(0, 0, a, b).data; const r = this.t.update(d, a, b, dt);
    if (r) { let m = 0; const q = r.quad; for (const [u, z] of [[0.5, 0.08], [0.5, 0.92], [0.06, 0.5], [0.94, 0.5], [0.3, 0.3], [0.7, 0.7]]) { const x = (q[0][0] * (1 - u) + q[1][0] * u) * (1 - z) + (q[3][0] * (1 - u) + q[2][0] * u) * z, y = (q[0][1] * (1 - u) + q[1][1] * u) * (1 - z) + (q[3][1] * (1 - u) + q[2][1] * u) * z, i = ((y | 0) * a + (x | 0)) * 4; if (i >= 0 && i < d.length) m = Math.max(m, d[i + 1]); } this.light += (Math.min(1.12, Math.max(0.55, m / 205)) - this.light) * 0.06; } return r;
  }
}
