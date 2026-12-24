// A puppy as a present: a white box tied with red velvet, that opens when it is tapped, and a note.
// The words come from <script id="gift" type="application/json"> in the page, or from the address: #gift&to=Ann&from=Bo&note=Hello
import * as THREE from 'three';
import { ACTIONS, pose } from './actions.js';
const { sin, cos, PI, min, max, abs, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function readGift() {
  let g = null; try { g = JSON.parse(document.getElementById('gift')?.textContent || 'null'); } catch {}
  if (!g && /^#gift\b/.test(location.hash)) g = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  if (!g) return null; const t = (s, n) => String(s ?? '').slice(0, n).trim(); return { to: t(g.to, 24), from: t(g.from, 40), note: t(g.note, 600) || 'Someone thought you two should meet.', pup: g.pup, place: g.place || 'fireside' };
}
const HAND = 'Caveat, "Segoe Print", cursive', S = 2.5, H = 1.5, LID = .46, OUT = 1.34;

// a ribbon: a strip along a line, `at(u)` gives the middle, `across(u)` the direction of its width
function strip(at, across, width, o = {}) {
  const n = o.n ?? 48, m = 10, p = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m * 2 - 1, notch = o.cut ? (1 - abs(v)) * o.cut * ss(.8, 1, u) : 0, c = at(u - notch), a = across(u).clone().normalize(), w = width(u); c.addScaledVector(a, v * w / 2); if (o.fold) c.y += o.fold(u, v); p.push(c.x, c.y, c.z); uv.push(u * (o.len ?? 3), v * .5); if (i < n && j < m) { const k = i * (m + 1) + j; ix.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function noise(f, n = 128) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = f(i % n, floor(i / n)); d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
export const velvet = () => { const b = noise(() => 90 + Math.random() * 165); b.repeat.set(2, 2); return new THREE.MeshPhysicalMaterial({ color: 0x8c0613, roughness: .92, sheen: 1, sheenColor: new THREE.Color(0xc8283a), sheenRoughness: .38, bumpMap: b, bumpScale: .5, side: THREE.DoubleSide }); };

export function bow(mat, k = 1) { // loops lie along x; returns { g, loops, knot }
  const g = new THREE.Group(), loops = []; const loop = (L, h, w, ry, rz) => { const geo = strip(u => V(L * sin(PI * u) ** .8, h * sin(2 * PI * u) * (.35 + .65 * sin(PI * u)), 0), () => V(0, 0, 1), u => w * (.34 + .66 * sin(PI * u) ** .55), { len: 3, fold: (u, v) => .035 * cos(v * 7) * (1 - sin(PI * u)) + .03 * v * v * sin(PI * u) }); const e = new THREE.Mesh(geo, mat), p = new THREE.Group(); e.rotation.z = rz; p.rotation.y = ry; p.add(e); p.position.y = .10; e.castShadow = e.receiveShadow = true; g.add(p); loops.push(p); };
  loop(.98, .27, .44, .10, .30); loop(.98, .27, .44, PI + .10, .30); loop(.70, .22, .38, 1.02, .62); loop(.70, .22, .38, PI + .98, .62);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.17, 24, 16).scale(1, .78, 1.12), mat); knot.position.y = .14; knot.castShadow = true; g.add(knot); g.scale.setScalar(k); return { g, loops, knot };
}

export class Present {
  constructor(gift) {
    this.gift = gift; this.t = 0; this.state = 'closed'; this.wig = 2.2; const root = this.group = new THREE.Group(), red = this.red = velvet();
    const paper = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: .62, bumpMap: noise((x, y) => 128 + 50 * sin(x * .8) * sin(y * .8) + Math.random() * 60), bumpScale: .25 }); paper.bumpMap.repeat.set(3, 3);
    const sq = (s, r) => { const a = s / 2, q = new THREE.Shape(); q.moveTo(-a + r, -a); q.lineTo(a - r, -a); q.quadraticCurveTo(a, -a, a, -a + r); q.lineTo(a, a - r); q.quadraticCurveTo(a, a, a - r, a); q.lineTo(-a + r, a); q.quadraticCurveTo(-a, a, -a, a - r); q.lineTo(-a, -a + r); q.quadraticCurveTo(-a, -a, -a + r, -a); return q; };
    const mesh = (g, m, p = root) => { const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = true; p.add(e); return e; }, up = (s, h, b) => new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 5 }).rotateX(-PI / 2).translate(0, b, 0);
    const wall = sq(S, .022); wall.holes.push(sq(S - .10, .015)); mesh(up(wall, H, .015), paper).position.y = .02; mesh(new THREE.BoxGeometry(S - .1, .04, S - .1), paper).position.y = .24;
    // tissue paper, tucked in round the edge
    const tis = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide, flatShading: true }); this.tissue = new THREE.Group(); root.add(this.tissue); for (let s = 0; s < 4; s++) { const g = new THREE.PlaneGeometry(S - .16, .62, 70, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .31, k = y / .62, e = (sin(x * 6 + s * 2) + sin(x * 14.3 + s) * .5) * .07, cr = q => abs(((q % 1) + 1) % 1 - .5) * 2; p.setXYZ(i, x, y * (s ? 1 : .80) + e * k, (cr(x * 1.9 + y * 2.3 + s * .3) * .09 + cr(x * 3.7 - y * 3.1 + s) * .06 + cr(x * 1.3 - y * 6.1) * .04 + Math.random() * .008) * k - .20 * k * k); } g.computeVertexNormals(); const e = mesh(g, tis, this.tissue), a = s * PI / 2; e.position.set(sin(a) * (S / 2 - .09), H - .42, cos(a) * (S / 2 - .09)); e.rotation.y = a; }
    this.tissue.visible = false;
    // the lid, with its ribbon, bow and tag
    const lid = this.lid = new THREE.Group(); lid.position.y = H - LID + .12; root.add(lid); mesh(up(sq(S + .14, .026), LID, .016), paper, lid); const W = .40, top = LID + .012, half = S / 2 + .07;
    for (const r of [0, PI / 2]) { const e = mesh(new THREE.BoxGeometry(S + .19, .022, W), red, lid); e.position.y = top; e.rotation.y = r; for (const k of [1, -1]) { const d = mesh(new THREE.BoxGeometry(.022, LID + .02, W), red, lid); d.position.set(cos(r) * k * (half + .012), LID / 2, -sin(r) * k * (half + .012)); d.rotation.y = r; } }
    this.bands = [0, 1, 2, 3].map(i => { const p = new THREE.Group(), q = new THREE.Group(), a = i * PI / 2; p.rotation.y = a; q.position.set(0, .03, S / 2 + .012); p.add(q); root.add(p); const L = H - LID + .16, e = mesh(new THREE.PlaneGeometry(W, L, 4, 30).translate(0, L / 2, 0), red, q); q.geo = e.geometry; return q; });
    const b = this.bow = bow(red); b.g.position.y = top; b.g.rotation.y = .12; lid.add(b.g);
    this.tails = [[-1, 1], [1, .86]].map(([k, l]) => { const c = new THREE.CatmullRomCurve3([V(0, .13, 0), V(.20 * k, .10, .34), V(.40 * k, .045, .72 * l + .1), V(.50 * k, .06, 1.14), V(.545 * k, .06, 1.29), V(.565 * k, -.01, OUT + .06), V(.60 * k, -.34, OUT + .06), V(.58 * k, -.70 * l, OUT + .06)]); const e = mesh(strip(u => c.getPoint(clamp(u, 0, 1)), u => { const t = c.getTangent(clamp(u, 0, 1)); return t.y < -.6 ? V(1, 0, 0) : V(1, 0, -t.x / max(.4, t.z)); }, u => .16 + .20 * ss(0, .3, u), { n: 60, cut: .07, len: 4, fold: (u, v) => .018 * sin(u * 14) * (1 - ss(.55, .7, u)) }), red, lid); e.position.y = top - .03; return e; });
    this.tag(); const l = this.key = new THREE.SpotLight(0xffe0bd, 150, 22, .42, .9); l.position.set(-3.2, 6.2, 8.5); l.target.position.set(0, .8, 0); root.add(l, l.target);
    // the puppy wears a small bow of the same ribbon
    const c = this.collar = new THREE.Group(), cb = bow(red, .30); cb.g.rotation.x = PI / 2; c.add(cb.g); for (const k of [1, -1]) { const g = strip(u => V(k * (.03 + .13 * u + .02 * sin(u * 5)), -.30 * u, .03 + .02 * sin(u * 7)), () => V(1, .25 * k, 0), u => .06 + .07 * u, { cut: .12, len: 1, n: 20 }), e = mesh(g, red, c); e.castShadow = true; }
  }
  tag() { // a card on a thread, with the name on it
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 400; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), s = new THREE.Shape(); s.moveTo(-.48, -.3); s.lineTo(.48, -.3); s.lineTo(.48, .3); s.lineTo(-.48, .3); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / .96 + .5, p.getY(i) / .6 + .5);
    const e = this.card = new THREE.Mesh(g, m); e.castShadow = true; e.position.set(.80, -.10, OUT + .06); e.rotation.set(-.04, .03, -.09); this.lid.add(e); const y = LID, line = new THREE.CatmullRomCurve3([V(.05, y + .14, .1), V(.35, y + .06, .8), V(.60, y + .025, 1.30), V(.72, .3, OUT + .06), V(.78, .16, OUT + .08)]), th = new THREE.Mesh(new THREE.TubeGeometry(line, 30, .011, 6), this.red); this.lid.add(th);
    const paint = () => { x.fillStyle = '#fffaf2'; x.fillRect(0, 0, 640, 400); x.strokeStyle = '#a3111f'; x.lineWidth = 5; x.strokeRect(22, 22, 596, 356); x.fillStyle = '#5a2a2c'; x.textAlign = 'center'; x.textBaseline = 'middle'; const name = this.gift.to || 'You'; let z = 190; do { x.font = `700 ${z}px ${HAND}`; z -= 6; } while (x.measureText(name).width > 520 && z > 40); x.fillText(name, 320, 215); t.needsUpdate = true; }; paint(); document.fonts?.load(`700 100px Caveat`, this.gift.to || 'You').then(paint).catch(() => {});
  }
  // where it stands: just behind the puppy's playground, so there is room in front
  put(world, rig) { this.world = world; this.yaw = world.yaw + .30; const f = V(sin(this.yaw), 0, cos(this.yaw)); this.group.position.copy(f).multiplyScalar(-1.5); this.group.rotation.y = this.yaw; world.root.add(this.group); this.block(); if (this.state === 'closed') { rig.pos.copy(this.group.position); rig.heading = rig.lastHeading = this.yaw; } }
  block() { if (this.state !== 'open') return; const g = this.group, l = V(-3.0, 0, -1.2).applyAxisAngle(V(0, 1, 0), this.yaw).add(g.position); this.world.blocks.push([g.position.x, g.position.z, 1.5], [l.x, l.z, 1.35]); }
  wear(rig, B, pup) { const n = B.neck, c = this.collar; c.visible = pup.group.visible; c.quaternion.copy(rig.q[n]); c.position.set(...this.at).applyQuaternion(c.quaternion).add(rig.w[n]); }
  at = [0, -.06, .40];
  hit(ray) { return ray.intersectObject(this.group, true).length > 0; }
  open() { if (this.state !== 'closed') return false; this.state = 'opening'; this.t = 0; return true; }
  update(dt) {
    if (this.state === 'closed') { this.wig -= dt; const k = this.wig < 0 ? sin(-this.wig * 26) * max(0, 1 + this.wig / .7) : 0; if (this.wig < -.7) this.wig = 3.2 + Math.random() * 2.5; if (this.wig < 0 && !this.told) { this.told = true; this.onwiggle?.(); } else if (this.wig > 0) this.told = false; this.group.rotation.z = k * .014; this.group.rotation.x = k * .010; this.lid.rotation.z = k * .012; this.card.rotation.z = -.09 + k * .06; return; }
    if (this.state === 'open') return; this.t += dt; this.show(this.t); if (this.t > 3.4) { this.state = 'open'; }
  }
  show(t) { // t in seconds from the tap: the bow slips, the bands fall, the lid goes aside
    this.group.rotation.x = this.group.rotation.z = this.lid.rotation.z = 0; const a = ss(.1, 1.0, t); this.bow.loops.forEach((l, i) => { const k = max(.001, 1 - ss(.1 + i * .09, .75 + i * .09, t)); l.scale.set(k, .3 + .7 * k, .3 + .7 * k); l.visible = k > .02; }); this.bow.knot.scale.setScalar(max(.001, 1 - a)); this.bow.knot.visible = a < .98;
    this.bands.forEach((q, i) => { const k = clamp((t - .9 - i * .06) / .6, 0, 1), b = k * k; q.rotation.x = b * PI / 2 * .985; q.position.y = .03 + .22 * b; q.position.z = S / 2 + .012 + .03 * b; const p = q.geo.attributes.position; for (let n = 0; n < p.count; n++) { const y = n < 0 ? 0 : p.getY(n); p.setX(n, ((n % 5) / 4 - .5) * .40 + .10 * b * sin(y * 2.2 + i) * y); p.setZ(n, -b * .10 * (sin(y * 6.5 + i * 2) + 1) * ss(0, .3, y)); } p.needsUpdate = true; q.geo.computeVertexNormals(); });
    const u = ss(1.2, 2.0, t), w = ss(1.75, 3.1, t), d = ss(2.5, 3.3, t); this.lid.position.set(-3.0 * w, H - LID + .12 + 1.75 * u - (H - LID + 1.67) * d, -1.2 * w); this.lid.rotation.set(-.12 * u * (1 - d), .5 * w, .20 * sin(PI * w)); this.tissue.visible = t > 1.2;
  }
  finish() { this.show(9); this.state = 'open'; }
}

// what the puppy does: wait in the dark, look over the edge, jump out
ACTIONS.wrapped = { label: 'Waiting', look: 0, run: a => { a.rig.set({ ...pose('lie'), lidL: 1, lidR: 1 }); return false; } };
ACTIONS.unbox = { label: 'Arriving', look: .55, run: a => {
  const { t, rig, mind } = a; if (a.first) a.p0 = rig.pos.clone(); const T = 6.0, k = ss(1.5, 2.6, t), peek = o => rig.set({ ...pose('stand'), hipY: .62 + .30 * k, chestY: .62 + .98 * k, z: -.42 + .16 * k, tailP: .7, tailC: .6, lidL: 1, lidR: 1, earB: -.1, FLx: .34, FRx: -.34, FLy: .35 + 1.25 * ss(0, .6, k), FRy: .35 + 1.25 * ss(0, .6, k), FLz: .52 + .76 * ss(.72, 1, k), FRz: .52 + .76 * ss(.72, 1, k), FLg: 0, FRg: 0, FLp: .5 * k, FRp: .5 * k, HLz: -.30, HRz: -.30, ...o }); rig.pupilT = .95;
  if (t < T) { const s = ss(2.4, 2.7, t) * ss(4.3, 3.9, t), q = ss(5.4, 5.9, t); peek({ headY: .55 * s * sin((t - 2.5) * 3.4), headR: .22 * ss(4.2, 4.5, t) * ss(5.4, 5.1, t), hipY: .62 + .30 * k - .22 * q, jaw: .5 * ss(4.5, 4.6, t) * ss(5.0, 4.85, t) }); if (t > 4.5 && !a.mem.m) { a.mem.m = 1; mind.voice?.bark(1); } return false; }
  const u = (t - T) / .62; if (u < 1) { const f = rig.fwd; rig.pos.copy(a.p0).addScaledVector(f, 2.75 * u); const h = 4 * u * (1 - u); rig.set({ ...pose('stand'), jump: 1.12 * h, hipY: 1.0, chestY: 1.35 - .5 * u, arch: -.15, tailP: .3, lidL: 1, lidR: 1, FLy: .85, FRy: .85, FLz: 1.1, FRz: 1.1, HLy: .92, HRy: .92, HLz: -.95, HRz: -.95, FLg: 0, FRg: 0, HLg: 0, HRg: 0, FLb: 1, FRb: 1, HLb: 1, HRb: 1 }); return false; }
  if (!a.mem.l) { a.mem.l = 1; mind.voice?.tap(false); mind.onlanded?.(); } rig.set({ ...pose('stand'), jump: 0, chestY: t - T < .9 ? .85 : 1.17 }); return t > T + 1.3; } };
