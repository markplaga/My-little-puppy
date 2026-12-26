// A tug toy: a stick you steer, a string that swings, and a knotted rope on the end that the puppy may hold on to.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class Toy {
  constructor(scene) {
    this.on = false; this.string = true; this.grab = null; this.N = 11; this.seg = .125; this.tip = V(1, 2.6, 1); this.aim = V(1, 2.6, 1); this.pts = Array.from({ length: this.N }, (_, i) => V(1, 2.6 - i * this.seg, 1)); this.old = this.pts.map(p => p.clone()); this.pos = this.pts[this.N - 1]; this.speed = 0; this.cool = 0;
    const g = this.group = new THREE.Group(); scene.add(g); g.visible = false; const std = (c, r = .6, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
    this.stick = new THREE.Mesh(new THREE.CylinderGeometry(.022, .045, 1, 12).translate(0, -.5, 0), std(0xb98a55, .45)); this.stick.castShadow = true; g.add(this.stick);
    this.grip = new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .14, 14).translate(0, -.93, 0), std(0xc4442f, .7)); g.add(this.grip);
    this.line = new THREE.Mesh(new THREE.BufferGeometry(), std(0xe9e2d2, .9)); this.line.frustumCulled = false; this.line.castShadow = true; g.add(this.line);
    const L = this.lure = new THREE.Group(); g.add(L); const wool = [0xd8412f, 0xf1ead9, 0x2f7f9c].map(c => std(c, .95)), put = (geo, m, y = 0) => { const e = new THREE.Mesh(geo, m); e.position.y = y; e.castShadow = e.receiveShadow = true; L.add(e); return e; };
    // three strands twisted together, a knot at each end, and a frayed tassel
    for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 17 + k * 2.094; p.push(V(Math.cos(a) * .042, .19 - t * .52, Math.sin(a) * .042)); } put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 80, .043, 7), wool[k]); }
    for (const [y, r] of [[.17, .062], [-.33, .070]]) for (let k = 0; k < 3; k++) { const e = put(new THREE.TorusGeometry(r, .047, 8, 22), wool[k], y + (k - 1) * .035); e.rotation.set(1.2 + k * .35, k * 2.1, 0); }
    this.leaves = []; for (let i = 0; i < 36; i++) { const p = [], a = i * 2.4, r = .02 + (i % 5) * .013, w = .16 + (i % 7) * .012; for (let j = 0; j < 5; j++) { const t = j / 4; p.push(V(Math.cos(a + t * .8) * (r + t * t * .075), -t * w, Math.sin(a + t * .8) * (r + t * t * .075))); } this.leaves.push(put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 8, .0125, 4), wool[i % 3], -.37)); }
  }
  show(v, at) { this.on = v; this.group.visible = v; if (v && at) { this.aim.copy(at); this.tip.copy(at); this.pts.forEach((p, i) => { p.set(at.x, Math.max(.1, at.y - i * this.seg), at.z); this.old[i].copy(p); }); } }
  hit(v) { this.cool = .22; const n = this.N; for (let i = n - 3; i < n; i++) this.old[i].copy(this.pts[i]).addScaledVector(v, -.011); }
  update(dt, cam) {
    if (!this.on) return; this.cool -= dt; const g = this.grab?.(); if (g && g.distanceTo(this.aim) > 3.4) { this.grab = null; this.cool = .8; } const n = this.N, b4 = this.pos.clone(), S = Math.max(1, Math.ceil(dt / .008)), h = dt / S;
    for (let s = 0; s < S; s++) { this.tip.lerp(this.aim, 1 - Math.exp(-h * 16)); if (g) { const q = this.tip.clone().sub(g), m = this.seg * (n - 1) * 1.02; if (q.length() > m) this.tip.copy(g).add(q.setLength(m)); } for (let i = 1; i < n; i++) { const p = this.pts[i], o = this.old[i], d = i === n - 1 ? .995 : .985, x = p.clone(); p.add(p.clone().sub(o).multiplyScalar(d)); p.y -= 19 * h * h * (i === n - 1 ? 1 : .8); o.copy(x); } this.pts[0].copy(this.tip);
      for (let k = 0; k < 10; k++) for (let i = 0; i < n - 1; i++) { const a = this.pts[i], b = this.pts[i + 1], d = b.clone().sub(a), l = d.length() || 1e-4, e = (l - this.seg) / l; if (i) { a.addScaledVector(d, e * .5); b.addScaledVector(d, -e * .5); } else b.addScaledVector(d, -e); } for (const p of this.pts) if (p.y < .09) p.y = .09; if (g) this.pos.lerp(g, 1 - Math.exp(-h * 40)); }
    this.speed += (b4.distanceTo(this.pos) / Math.max(dt, .001) - this.speed) * Math.min(1, dt * 10);
    // the hand is somewhere near the lower corner of the view
    const hand = V(.95, .02, -1).applyMatrix4(cam.matrixWorld).sub(cam.position).normalize().multiplyScalar(cam.position.distanceTo(this.tip) * .55).add(cam.position); hand.y = Math.max(.5, hand.y); const d = this.tip.clone().sub(hand), l = Math.min(d.length(), 7); d.normalize();
    this.stick.position.copy(this.tip); this.stick.quaternion.setFromUnitVectors(V(0, 1, 0), d); this.stick.scale.set(1, l, 1); this.grip.position.copy(this.tip); this.grip.quaternion.copy(this.stick.quaternion); this.grip.scale.set(1, l, 1);
    this.line.geometry.dispose(); this.line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(this.pts), 24, .0085, 5);
    const dn = this.pos.clone().sub(this.pts[n - 2]).normalize(), vel = this.pos.clone().sub(b4).multiplyScalar(1 / Math.max(dt, .001)); dn.addScaledVector(vel, -.06).normalize(); this.lure.position.copy(this.pos); this.lure.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), dn), Math.min(1, dt * 14)); this.leaves.forEach((m, i) => m.rotation.x = Math.min(.4, this.speed * .02) * Math.sin(performance.now() * .012 + i)); if (g) this.lure.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 1.5)), .5); else if (this.pos.y < .5) this.lure.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -1.35), .6);
  }
}

const mat = (c, r = .8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });

// A tennis ball: hold it, throw it, and the puppy brings it back. Rolls and bounces; `mouth` gives the place where it is carried.
export class Ball {
  constructor(scene) {
    this.on = false; this.R = .235; this.seq = 0; this.remote = false; this.taken = false; this.net = null; this.others = []; this.mouth = null; this.fresh = false; this.pos = V(0, 1, 3); this.vel = V(); this.aim = V(); this.speed = 0; this.cool = 0; this.held = false; this.radius = 4; this.blocks = []; this.N = 1; this.seg = 0;
    const g = this.group = new THREE.Group(); g.visible = false; scene.add(g); const R = this.R, ball = this.ball = new THREE.Group(); g.add(ball);
    const c = document.createElement('canvas'), W = c.width = 512, H = c.height = 256, x = c.getContext('2d'), d = x.createImageData(W, H), h = x.createImageData(W, H); // felt, and the white seam that winds round it
    const seam = Array.from({ length: 400 }, (_, i) => { const t = i / 400 * 2 * Math.PI, a = .75, b = .25; return V(a * Math.cos(t) + b * Math.cos(3 * t), 2 * Math.sqrt(a * b) * Math.sin(2 * t), a * Math.sin(t) - b * Math.sin(3 * t)); });
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / W * 2 * Math.PI, v = j / H * Math.PI, X = -Math.cos(u) * Math.sin(v), Y = Math.cos(v), Z = Math.sin(u) * Math.sin(v); let m = -1; for (let k = 0; k < 400; k += 2) { const q = seam[k], e = q.x * X + q.y * Y + q.z * Z; if (e > m) m = e; } const w = m > .9955, n = Math.random(), f = .80 + .20 * n, k = (j * W + i) * 4; d.data.set(w ? [236, 236, 226, 255] : [212 * f, 232 * f, 62 * f, 255], k); const z = w ? 40 : 110 + 145 * n; h.data.set([z, z, z, 255], k); }
    const tex = q => { const e = document.createElement('canvas'); e.width = W; e.height = H; e.getContext('2d').putImageData(q, 0, 0); return new THREE.CanvasTexture(e); }, map = tex(d); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), mat(0xffffff, 1, { map, bumpMap: tex(h), bumpScale: 2.5 })); m.castShadow = m.receiveShadow = true; ball.add(m);
  }
  show(v, at) { this.on = v; this.group.visible = v; if (v && at) { this.pos.copy(at); this.vel.set(0, 0, 0); this.held = false; this.mouth = null; this.fresh = false; } }
  // with a friend there is one ball for both. Whoever touched it last moves it (`seq` counts the changes of hands); on the other page it is `remote` and only follows
  claim() { if (!this.remote) return; this.remote = this.taken = this.held = false; this.net = null; this.seq++; }
  tell() { const r = x => Math.round(x * 1000) / 1000, { pos: p, vel: v } = this; return [this.seq, +this.on, +this.held, +!!this.mouth, +this.fresh, r(p.x), r(p.y), r(p.z), r(v.x), r(v.y), r(v.z)]; }
  hear(b, host) { // true when it was news
    if (b[0] < this.seq || (b[0] === this.seq && !this.remote && host)) return false; const far = !this.net; this.remote = true; this.seq = b[0]; this.mouth = null; this.on = this.group.visible = !!b[1]; this.held = !!b[2]; this.taken = !!b[3]; if (!!b[4] !== this.was) this.fresh = this.was = !!b[4]; this.net = { p: V(b[5], Math.max(this.R, b[6]), b[7]), v: V(b[8], b[9], b[10]), t: 0 }; if (far && !this.group.visible) this.pos.copy(this.net.p); return true;
  }
  hit(v) { this.cool = .3; if (this.held || this.mouth || this.taken) return; this.claim(); this.fresh = true; this.vel.set(v.x * 1.15, 2 + v.y * .9, v.z * 1.25); }
  toss(to, T = .62) { this.claim(); this.held = false; this.mouth = null; this.fresh = true; this.vel.set((to.x - this.pos.x) / T, (this.R - this.pos.y) / T + 21 * T, (to.z - this.pos.z) / T); }
  update(dt, cam, rig) {
    if (!this.on) return; this.cool -= dt; const p = this.pos, v = this.vel, R = this.R, b4 = p.clone(), S = Math.max(1, Math.ceil(dt / .01)), h = dt / S;
    if (this.remote && this.net) { const n = this.net; n.t += dt; const q = this.taken && this.palMouth ? this.palMouth() : n.p.clone().addScaledVector(n.v, Math.min(n.t, .15)); q.y = Math.max(R, q.y); p.lerp(q, 1 - Math.exp(-dt * (this.taken ? 40 : 18))); v.copy(n.v); } else for (let i = 0; i < S; i++) {
      if (this.mouth) { p.lerp(this.mouth(), 1 - Math.exp(-h * 45)); v.set(0, 0, 0); } else if (this.held) { p.lerp(this.aim, 1 - Math.exp(-h * 18)); v.set(0, 0, 0); } else {
        v.y -= 42 * h; p.addScaledVector(v, h); if (p.y < R) { p.y = R; if (v.y < -1.4) { this.onbounce?.(-v.y); v.y *= -.62; } else v.y = 0; } if (p.y < R + .02) { const k = Math.exp(-h * 1.1); v.x *= k; v.z *= k; if (Math.hypot(v.x, v.z) < .12) v.x = v.z = 0; }
        const l = Math.hypot(p.x, p.z), m = this.radius + .7; if (l > m) { const nx = p.x / l, nz = p.z / l, d = v.x * nx + v.z * nz; if (d > 0) { p.x = nx * m; p.z = nz * m; v.x -= 1.6 * d * nx; v.z -= 1.6 * d * nz; } }
        for (const b of this.blocks) { const dx = p.x - b[0], dz = p.z - b[1], q = Math.hypot(dx, dz) || 1, r = b[2] + R; if (q < r) { const nx = dx / q, nz = dz / q, d = v.x * nx + v.z * nz; p.x = b[0] + nx * r; p.z = b[1] + nz * r; if (d < 0) { v.x -= 1.6 * d * nx; v.z -= 1.6 * d * nz; } } }
        if (rig && p.y < 1 && !this.mouth) for (const o of [rig, ...this.others]) for (const n of [-.75, -.25, .25]) { const c = o.local(0, 0, n), dx = p.x - c.x, dz = p.z - c.z, q = Math.hypot(dx, dz) || 1; if (q < .55) { p.x = c.x + dx / q * .55; p.z = c.z + dz / q * .55; v.x += dx / q * .5; v.z += dz / q * .5; } }
      }
    }
    const d = p.clone().sub(b4); this.speed += (d.length() / Math.max(dt, .001) - this.speed) * Math.min(1, dt * 10); const flat = Math.hypot(d.x, d.z); if (flat > 1e-5) this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(d.z, 0, -d.x).normalize(), flat / R)); this.ball.position.copy(p);
  }
}

// A little bone biscuit, offered by hand.
export class Treat {
  constructor(scene) {
    this.on = false; this.food = true; this.pos = V(0, 1.4, 2); this.aim = V(0, 1.4, 2); this.speed = 0; this.cool = 0; this.N = 1; this.seg = 0; this.left = 1; this.wait = 0; this.eaten = 0; this.mouth = null;
    const g = this.group = new THREE.Group(); g.visible = false; scene.add(g); const s = new THREE.Shape(); s.moveTo(-.11, .042); s.lineTo(.11, .042); s.bezierCurveTo(.09, .13, .20, .14, .205, .055); s.bezierCurveTo(.25, .03, .25, -.03, .205, -.055); s.bezierCurveTo(.20, -.14, .09, -.13, .11, -.042); s.lineTo(-.11, -.042); s.bezierCurveTo(-.09, -.13, -.20, -.14, -.205, -.055); s.bezierCurveTo(-.25, -.03, -.25, .03, -.205, .055); s.bezierCurveTo(-.20, .14, -.09, .13, -.11, .042);
    const geo = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .016, bevelThickness: .018, bevelSegments: 4, curveSegments: 16 }).translate(0, 0, -.017), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c98a45'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { x.fillStyle = ['#a9662a55', '#e0ad6a55', '#8a4d1e44'][i % 3]; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, .6 + Math.random() * 2.2, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace;
    const m = this.mesh = new THREE.Mesh(geo, mat(0xffffff, .85, { map: t, bumpMap: t, bumpScale: 1.5 })); m.castShadow = true; g.add(m);
    this.crumbs = Array.from({ length: 14 }, () => { const e = new THREE.Mesh(new THREE.IcosahedronGeometry(.013 + Math.random() * .012, 0), mat(0xb97a3a, .9)); e.visible = false; e.v = V(); g.add(e); return e; });
  }
  get ready() { return this.wait <= 0 && this.left > 0; }
  show(v, at) { this.on = v; this.group.visible = v; if (v && at) { this.aim.copy(at); this.pos.copy(at); this.left = 1; this.wait = 0; this.mouth = null; } }
  hit() {}
  bite() { this.left = Math.max(0, this.left - .34); if (this.left < .05) this.left = 0; for (let i = 0; i < 5; i++) { const c = this.crumbs[(this.ci = ((this.ci ?? 0) + 1) % this.crumbs.length)]; c.visible = true; c.position.copy(this.pos); c.v.set(Math.random() - .5, .8 + Math.random(), Math.random() - .5).multiplyScalar(1.6); } }
  finish() { this.eaten++; this.left = 0; this.wait = 2.2; this.mouth = null; }
  update(dt, cam) {
    if (!this.on) return; const b4 = this.pos.clone(); if (this.wait > 0 && (this.wait -= dt) <= 0) { this.left = 1; this.pos.copy(this.aim); }
    this.pos.lerp(this.mouth ?? this.aim, 1 - Math.exp(-dt * (this.mouth ? 12 : 14))); this.speed += (b4.distanceTo(this.pos) / Math.max(dt, .001) - this.speed) * Math.min(1, dt * 10); const m = this.mesh, s = this.left; m.visible = s > 0 && this.wait <= 0; m.scale.set(.35 + .65 * s, .5 + .5 * s, 1).multiplyScalar(s > 0 ? 1 : .001); m.position.copy(this.pos); m.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.1, .5, .35 + .08 * Math.sin(performance.now() * .003))));
    for (const c of this.crumbs) if (c.visible) { c.v.y -= 30 * dt; c.position.addScaledVector(c.v, dt); if (c.position.y < .03) { c.position.y = .03; c.v.set(0, 0, 0); c.life = (c.life ?? 5) - dt; if (c.life < 0) { c.visible = false; c.life = 5; } } }
  }
}
