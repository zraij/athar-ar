// إصبع الطالب الحقيقي فوق الورقة (MediaPipe Hands). إذا ما اشتغل، يبقى اللمس على الشاشة
export class Hand {
  constructor(base) { this.base = base; this.ok = false; this.busy = false; this.tip = null; this.at = 0; }
  async start() {
    if (this.h) return; await new Promise((ok, no) => { if (window.Hands) return ok(); const s = document.createElement('script'); s.src = this.base + 'hands.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const h = this.h = new window.Hands({ locateFile: (f) => this.base + f }); h.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.55, minTrackingConfidence: 0.5 }); h.onResults((r) => { const l = r.multiHandLandmarks?.[0]; this.ok = true; this.tip = l ? this.point(l) : null; this.at = performance.now(); });
  }
  // السبابة ممدودة: نهايتها أبعد عن الرسغ من مفصلها الوسطي
  point(l) { const d = (a, b) => Math.hypot(l[a].x - l[b].x, l[a].y - l[b].y); return d(8, 0) > d(6, 0) * 1.05 ? [l[8].x, l[8].y] : null; }
  // لقطة وحدة كل مرة، الباقي ينترك حتى ما يثقل الهاتف
  async see(canvas) { if (!this.h || this.busy) return; this.busy = true; try { await this.h.send({ image: canvas }); } catch { this.h = null; } this.busy = false; }
  get fresh() { return this.tip && performance.now() - this.at < 350 ? this.tip : null; }
}
