// الصفحة على طاولة الطالب: فيديو الكاميرا خلفية، وحساس دوران الهاتف يحرّك النظر حولها
import * as THREE from 'three';
const Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0), FLAT = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), D = Math.PI / 180;
export class Room {
  constructor(video) { this.v = video; this.on = false; this.raw = null; this.q = new THREE.Quaternion(); this.q0 = null; this.e = new THREE.Euler(); this.a = new THREE.Quaternion(); this.turn = (e) => this.read(e); }
  async start() {
    const O = window.DeviceOrientationEvent; if (O?.requestPermission) { try { await O.requestPermission(); } catch { /* يكمل بدون حساس */ } }
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
    this.s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    const v = this.v; v.srcObject = this.s; v.muted = true; v.playsInline = true; v.hidden = false; await v.play(); this.raw = null; this.q0 = null; this.on = true; addEventListener('deviceorientation', this.turn);
  }
  stop() { removeEventListener('deviceorientation', this.turn); this.s?.getTracks().forEach((t) => t.stop()); this.s = null; this.v.srcObject = null; this.v.hidden = true; this.on = false; this.raw = this.q0 = null; }
  read(e) { if (e.alpha === null || e.beta === null) return; const o = (screen.orientation?.angle ?? window.orientation ?? 0) * D; this.e.set(e.beta * D, e.alpha * D, -e.gamma * D, 'YXZ'); this.a.setFromEuler(this.e).multiply(FLAT).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -o)); if (!this.raw) { this.raw = this.a.clone(); this.q.copy(this.a); } else this.raw.copy(this.a); }
  // يثبّت الصفحة بالمكان اللي تباوع عليه الكاميرا، لازم الهاتف يكون نازل على الطاولة
  place() { if (!this.raw) return false; const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.raw); if (f.y > -0.34) return false; const u = new THREE.Vector3(0, 1, 0).applyQuaternion(this.raw), h = Math.hypot(f.x, f.z) > 0.25 ? f : u; this.yaw = new THREE.Quaternion().setFromAxisAngle(UP, -Math.atan2(-h.x, -h.z)); this.q0 = this.yaw.clone().multiply(this.raw); this.q.copy(this.q0); return true; }
  tick(dt) { if (!this.on || !this.raw) return; if (!this.q0) this.place(); if (this.q0) this.q.slerp(this.yaw.clone().multiply(this.raw), Math.min(1, dt * 18)); }
  get live() { return this.on && !!this.q0; }
  get waiting() { return this.on && !!this.raw && !this.q0; }
}
