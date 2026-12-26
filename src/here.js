// Your own room: the picture from the device's camera, with the puppy standing on your real floor.
// The motion sensor says how the device is held; nothing measures the floor, so the size is set by pinching. The picture never leaves the device.
import * as THREE from 'three';
const { sin, cos, PI, max, min, tan, atan, atan2, hypot, random, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => min(b, max(a, x)), UP = V(0, 1, 0), RAD = PI / 180;
const LONG = 62 * RAD, NEAR = 3, FAR = 20; // what a phone camera sees along the long side of a video; how near and far the puppy keeps, in units of 10 cm

export const WHY = { none: 'This browser can’t open a camera here. Open the page itself in Safari or Chrome.', no: 'The camera is switched off for this page. Allow it in your browser’s settings, then try again.', busy: 'The camera didn’t start. Close other apps that use it, then try again.', lost: 'The camera stopped, so we’re back inside.' };

export class Here {
  constructor({ camera, tall, lost }) { Object.assign(this, { camera, lost, tall: clamp(tall || 8, 3, 16) }); this.me = V(0, this.tall, 0); this.blocks = [[0, 0, NEAR - .5]]; // your feet: it walks around them
    this.q = new THREE.Quaternion(); this.want = null; this.yaw = 0; this.pitch = .62; this.turned = new THREE.Quaternion(); this.fit = new THREE.Vector2(1, 1); this.tint = V(1, 1, 1); this.bright = .6; this.lookT = 0; this.gone = 0; }
  // has to be called straight from a tap: iPhones ask about the motion sensor only then
  async open() {
    if (!navigator.mediaDevices?.getUserMedia) throw 'none';
    const O = window.DeviceOrientationEvent; if (O?.requestPermission) await O.requestPermission().catch(() => {}); // refused? then no readings come, and dragging lines it up
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); } catch (e) { throw ['NotAllowedError', 'SecurityError'].includes(e.name) ? 'no' : e.name === 'NotFoundError' ? 'none' : 'busy'; }
    const v = this.video = document.createElement('video'); v.muted = v.playsInline = v.autoplay = true; v.setAttribute('playsinline', ''); v.className = 'eye'; v.setAttribute('aria-hidden', 'true'); document.body.append(v); v.srcObject = this.stream;
    try { await v.play(); for (let i = 0; i < 60 && !v.videoWidth; i++) await new Promise(r => setTimeout(r, 50)); if (!v.videoWidth) throw 0; } catch { this.close(); throw 'busy'; }
    this.stream.getVideoTracks()[0].addEventListener('ended', this.onend = () => this.lost()); document.addEventListener('visibilitychange', this.onsee = () => { if (!document.hidden) v.play().catch(() => {}); });
    this.map = new THREE.VideoTexture(v); this.map.colorSpace = THREE.NoColorSpace; this.map.generateMipmaps = false; this.map.needsUpdate = true; const c = this.small = document.createElement('canvas'); c.width = c.height = 16; this.ctx = c.getContext('2d', { willReadFrequently: true });
    addEventListener('deviceorientation', this.onturn = e => this.hold3(e)); for (let i = 0; i < 16 && !this.want; i++) await new Promise(r => setTimeout(r, 50));
    return this;
  }
  close() { this.stream?.getTracks().forEach(t => { t.removeEventListener('ended', this.onend); t.stop(); }); if (this.video) { this.video.srcObject = null; this.video.remove(); } this.map?.dispose(); removeEventListener('deviceorientation', this.onturn); document.removeEventListener('visibilitychange', this.onsee); }
  get senses() { return !!this.want; }

  // how the device is held, as a turn of the camera with y up
  hold3(e) {
    if (e.beta == null || e.gamma == null) return; const a = (screen.orientation?.angle ?? window.orientation ?? 0) * RAD, first = !this.want;
    this.want = new THREE.Quaternion().setFromEuler(new THREE.Euler(e.beta * RAD, (e.alpha ?? 0) * RAD, -e.gamma * RAD, 'YXZ')).multiply(new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -a));
    if (first) { const f = V(0, 1, -1).applyQuaternion(this.want); this.yaw = -atan2(-f.x, -f.z); this.q.copy(this.want); } // ahead is wherever the device points now
  }
  drag(dx, dy) { this.yaw += dx * .003; if (!this.senses) this.pitch = clamp(this.pitch + -dy * .003, .05, 1.45); }
  // bigger or smaller, without moving on the screen: the camera comes closer to the puppy
  size(k, p) { const t = clamp(this.tall * k, 3, 16); k = t / this.tall; this.tall = this.me.y = t; this.me.x = p.x + (this.me.x - p.x) * k; this.me.z = p.z + (this.me.z - p.z) * k; this.blocks[0][0] = this.me.x; this.blocks[0][1] = this.me.z; }

  view(dt, W, H) {
    const c = this.camera, v = this.video; if (this.want) this.q.slerp(this.want, 1 - exp(-dt * 28)); else this.q.setFromAxisAngle(V(1, 0, 0), -this.pitch);
    c.position.copy(this.me); c.quaternion.copy(this.turned.setFromAxisAngle(UP, this.yaw)).multiply(this.q);
    const w = v.videoWidth || 16, h = v.videoHeight || 9, k = max(W / w, H / h), y = H / k; this.fit.set(W / k / w, y / h); const fov = 2 * atan(y / 2 / (max(w, h) / 2 / tan(LONG / 2))) / RAD; if (Math.abs(fov - c.fov) > .01 || c.aspect !== W / H) { c.fov = fov; c.aspect = W / H; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    if ((this.lookT -= dt) < 0) { this.lookT = .4; this.weigh(); } this.tint.lerp(this.aimed ?? this.tint, 1 - exp(-dt * 2));
  }
  // the light in the room: a dark room makes a dark puppy, a yellow lamp a warmer one
  weigh() { try { this.ctx.drawImage(this.video, 0, 0, 16, 16); const d = this.ctx.getImageData(0, 0, 16, 16).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) m[j] += d[i + j] / 255 / 256; const l = max(.02, m[0] * .3 + m[1] * .59 + m[2] * .11), k = clamp((l / .42) ** 1.3, .22, 1.1); this.bright = clamp(l * 1.4, .05, 1); this.aimed = V(...m.map(x => k * (1 + clamp(x / l - 1, -.5, .5) * .4))); } catch {} }

  /* the floor, as the puppy's mind asks about it (`mind.way`) */
  floor(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), this.camera); const d = r.ray.direction, p = V(d.x, 0, d.z); if (p.length() < .001) p.set(0, 0, -1); const l = d.y < -.02 ? this.me.y / -d.y * p.length() : 99; return this.hold(p.setLength(l).add(V(this.me.x, 0, this.me.z))); }
  hold(p) { const x = p.x - this.me.x, z = p.z - this.me.z, l = hypot(x, z) || 1, k = clamp(l, NEAR, FAR) / l; p.x = this.me.x + x * k; p.z = this.me.z + z * k; p.y = 0; return p; }
  spot() { return this.floor((random() - .5) * 1.3, -.65 + random() * .85); }
  you() { return this.floor(0, -.6); }
  sees(p) { const q = p.clone().setY(1).project(this.camera); return q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.1; }
  // when you walk or look away for a while, it comes along
  follow(dt, mind) { if (this.sees(mind.rig.pos)) { this.gone = 0; return; } if ((this.gone += dt) > 2 && mind.auto && !mind.toyOn && ['sit', 'stand', 'lie', 'splat', 'walk', 'sniff', 'tilt'].includes(mind.a.name)) { this.gone = 0; mind.start('trot', { to: this.you() }); } }
}
