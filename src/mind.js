// Moods, attention and choices. On a walk `way` (src/walk.js) says where it may go and what comes next. Runs the current action, walks and trots, watches you or the toy, and decides what to do next.
import * as THREE from 'three';
import { ACTIONS, pose } from './actions.js';
import { REST } from './rig.js';
import { THOUGHTS } from './talk.js';
import { B as BI, JOINTS } from './skeleton.js';
import { MOUTH as MO } from './puppy.js';
import { fancy } from './friend.js';
const { sin, cos, PI, max, min, abs, random, hypot, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }, pick = a => a[random() * a.length | 0], clamp = (x, a, b) => min(b, max(a, x));

const MOUTH = MO.map((v, i) => v - JOINTS.head[i]); // seen from the head's own joint
const COSY = ['sit', 'stand', 'lie', 'splat', 'sleep', 'yawn', 'bark', 'howl', 'roll', 'dead', 'paw', 'five', 'tilt', 'scratch', 'shake', 'chomp', 'tug', 'turn', 'boop', 'beg', 'eat', 'sniff', 'stretch', 'wrapped', 'unbox', 'meet', 'askplay', 'sing'], PANTS = ['stand', 'sit', 'lie', 'splat', 'bow'];
export class Mind {
  constructor(rig, voice, toy, camera, think) {
    Object.assign(this, { rig, voice, toy, camera, think }); this.play = .6; this.love = .55; this.energy = .8; this.joy = .4; this.heat = 0; this.MOUTH = MOUTH; this.radius = 3.4; this.blocks = [];
    this.queue = []; this.petT = 0; this.sincePet = 99; this.thoughtT = 1.5; this.lookAt = V(0, 2, 6); this.watch = 'you'; this.watchT = 4; this.auto = true; this.bright = .6; this.cursorT = 0; this.start('sit');
  }
  // the dog bed, in places that have one: some things are done in it, others outside it
  get inBed() { return !!this.bed && hypot(this.rig.pos.x - this.bed.x, this.rig.pos.z - this.bed.z) < 1.25; }
  get palInBed() { return !!this.bed && !!this.pal && hypot(this.pal.rig.pos.x - this.bed.x, this.pal.rig.pos.z - this.bed.z) < 1.25; } // one bed, one puppy: the other lies down where it is
  start(name, o = {}) {
    if (name === 'bedin' && this.palInBed && !this.inBed) name = 'lie';
    if (this.bed && !(this.palInBed && !this.inBed && ['sleep', 'splat'].includes(name)) && !['bedin', 'bedout'].includes(name)) { if (this.inBed ? !COSY.includes(name) : ['sleep', 'splat'].includes(name)) { this.after = [name, o]; name = this.inBed ? 'bedout' : 'bedin'; o = {}; } else this.after = null; }
    this.a?.def.end?.(this.a); if (this.toy?.grab && name !== 'tug') this.toy.grab = null;
    const r = this.rig; r.rate = {}; r.breathRate = 1; r.gait = null; this.from = this.a?.name ?? 'sit';
    this.a = { name, def: ACTIONS[name], t: 0, dt: 0, rig: r, mind: this, first: true, side: random() < .5 ? 1 : -1, mem: {}, from: this.from, dur: undefined, ...o };
    if (name === 'walk' && !o.to) this.a.to = this.spot(); this.onstart?.(name);
  }
  // what the person asked for: finish neatly, then do it
  ask(name, o = {}) { this.queue = []; const lying = ['sleep', 'roll', 'dead'].includes(this.a.name) && !['sleep', 'roll', 'dead'].includes(name); if (lying && this.a.t > 1) { this.start('lie', { dur: .8 }); this.queue = [[name, o]]; } else this.start(name, { asked: true, ...o }); this.thoughtT = max(this.thoughtT, 3); }
  spot() { if (this.way) return this.way.spot(); for (let i = 0; i < 30; i++) { const a = random() * 2 * PI, r = this.radius * (.25 + .75 * random()), p = V(sin(a) * r, 0, cos(a) * r); if (p.distanceTo(this.rig.pos) > 1.2 && !this.blocks.some(b => hypot(p.x - b[0], p.z - b[1]) < b[2] + .9)) return p; } return V(); }
  say(k) { this.voice?.[k]?.(); } happy(x) { this.joy = max(this.joy, x); }

  /* toy, as the puppy sees it */
  get toyOn() { return !!this.toy?.on; }
  toyPos() { return this.toyOn ? this.toy.pos : this.rig.local(.15, 1.1, 1.3); }
  toyLocal() { return this.rig.toLocal(this.toyPos()); } toyDist() { const l = this.toyPos(); return hypot(l.x - this.rig.pos.x, l.z - this.rig.pos.z); } toyHigh() { return this.toyPos().y; }
  hitToy(r, bite) {
    if (!this.toyOn) return true; const paws = [this.rig.headPoint(...MOUTH), this.rig.w[BI.pawL], this.rig.w[BI.pawR]];
    for (const p of paws) if (p.distanceTo(this.toy.pos) < r) { if (this.toy.cool > 0) return true; if (bite && this.toy.string && random() < .7) this.toy.grab = () => this.rig.headPoint(...MOUTH); else this.toy.hit(V((random() - .5) * 8, 2 + random() * 3, 2 + random() * 3).applyAxisAngle(V(0, 1, 0), this.rig.heading)); this.voice?.tap(); this.play = max(.1, this.play - .015); this.hits = (this.hits || 0) + 1; this.onhit?.(this.hits); return true; }
    return false;
  }
  face(rate) { const t = this.toyOn ? this.toyPos() : this.lookAt, d = wrap(Math.atan2(t.x - this.rig.pos.x, t.z - this.rig.pos.z) - this.rig.heading); this.rig.heading += clamp(d, -1, 1) * min(1, rate * this.a.dt); }

  /* getting about */
  gait(kind, speed) {
    const G = kind === 'run' ? { duty: .42, off: { HL: 0, HR: .12, FL: .52, FR: .64 }, lift: .30, stride: 2.5 } : kind === 'trot' ? { duty: .5, off: { HL: 0, FR: 0, HR: .5, FL: .5 }, lift: .20, stride: 1.55 } : { duty: .66, off: { HL: 0, FL: .25, HR: .5, FR: .75 }, lift: .13, stride: 1.12 };
    const r = this.rig; if (!r.gait) { r.gait = { phase: 0 }; r.set({ ...REST }); } Object.assign(r.gait, G); r.gait.speed = speed; r.gait.freq = max(.5, speed / G.stride); r.gait.phase = (r.gait.phase + this.a.dt * r.gait.freq) % 1;
    const ph = r.gait.phase * 2 * PI, run = kind === 'run', trot = kind === 'trot';
    r.set({ hipY: 1.10 + (run ? .10 * sin(ph + 1) : trot ? .04 * sin(ph * 2) : .022 * sin(ph * 2)), chestY: 1.17 + (run ? .11 * sin(ph - 1.6) : trot ? .04 * sin(ph * 2 + .5) : .022 * sin(ph * 2 + 1.5)), arch: run ? .34 * sin(ph + 2.4) : 0, roll: run ? 0 : .045 * sin(ph), bendY: run ? 0 : .10 * sin(ph + .6), twist: run ? 0 : -.06 * sin(ph),
      jump: run ? max(0, sin(ph - .6)) * .10 : 0, tailP: run ? .25 : .62, tailC: run ? .1 : 1.0, tailW: .14, neckF: .04 + .02 * sin(ph * 2), headP: .02 * sin(ph * 2 + 1), headFree: 0, z: 0, x: 0, neckP: 0, headR: 0, earB: 0, jaw: 0, tongue: 0 }); // everything that attend() adds to has to start from rest again
    for (const k of ['hipY', 'chestY', 'arch', 'roll', 'bendY', 'twist', 'jump']) r.rate[k] = 18;
  }
  slide(d) { const r = this.rig; r.pos.addScaledVector(r.fwd, d); const l = hypot(r.pos.x, r.pos.z), R = this.radius + .8; if (this.a.out) return; if (this.way) return this.way.hold(r.pos); if (l > R) r.pos.multiplyScalar(R / l); for (const b of this.blocks) { if (b.bed && this.a.free) continue; const dx = r.pos.x - b[0], dz = r.pos.z - b[1], q = hypot(dx, dz) || 1, m = b[2] + .65; if (q < m) { const o = min(m, q + (this.pal ? max(.2, abs(d)) : 9)); r.pos.x = b[0] + dx / q * o; r.pos.z = b[1] + dz / q * o; } } }
  // two animals never stand in one another: each moves itself out of the way
  shove(dt) {
    if (!this.pal || this.a.free || this.a.out || !this.pal.seen) return; const r = this.rig, P = this.pal.rig, BODY = [[-.55, .42], [.1, .42], [.75, .40], [1.35, .34]]; let x = 0, z = 0, deep = 0; if (hypot(r.pos.x - P.pos.x, r.pos.z - P.pos.z) > 3.6) return;
    for (const [i, ri] of BODY) for (const [j, rj] of BODY) { const p = r.local(0, 0, i), q = P.local(0, 0, j), dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || .01, o = ri + rj - d; if (o > deep) { deep = o; x = dx / d * o; z = dz / d * o; } }
    if (deep < (this.a.def.move ? .01 : .12)) return; const k = min(1, dt * (this.a.def.move ? 22 : 9)), c = .22 / max(.22, deep * k); r.pos.x += (x || .01) * k * c; r.pos.z += z * k * c; if (this.way) return this.way.hold(r.pos); const l = hypot(r.pos.x, r.pos.z), R = this.radius + .8; if (l > R) { r.pos.x *= R / l; r.pos.z *= R / l; }
  }
  go(to, kind, top, a) { // returns the distance left
    const r = this.rig, d = V().subVectors(to, r.pos); d.y = 0; const dist = d.length(), want = Math.atan2(d.x, d.z);
    let off = wrap(want - r.heading); for (const b of this.blocks) { if (b.bed && a.free) continue; const f = r.toLocal(V(b[0], 0, b[1])); if (f.z > 0 && f.z < b[2] + 1.4 && abs(f.x) < b[2] + .5 && dist > f.z) off -= (f.x > 0 ? 1 : -1) * 1.1; }
    if (this.pal?.seen && (!a.def.pal || a.def.dodge) && !a.free) { const f = r.toLocal(this.pal.rig.pos); if (f.z > 0 && f.z < 2.6 && abs(f.x) < 1.2 && dist > f.z) off -= (f.x > 0 ? 1 : -1) * 1.3; }
    a.v = (a.v ?? 0) + (top * clamp(1.15 - abs(off) * .75, .22, 1) * clamp(dist * 1.6, .35, 1) - (a.v ?? 0)) * min(1, a.dt * 4); r.heading += clamp(off * 3.2, -3.2, 3.2) * a.dt * (kind === 'walk' ? .75 : 1.2);
    this.gait(kind, max(.35, a.v)); r.set({ bendY: r.t.bendY + clamp(off, -1, 1) * .5, headY: clamp(off * .6, -.6, .6) }); this.slide(a.v * a.dt); return dist;
  }
  // where to bring things and be told how good one is: in front of the person
  you(k = .6) { if (this.way) return this.way.you(); const c = this.camera.position.clone(); c.y = 0; return c.setLength(min(this.radius * .85, c.length() * k)); }
  stroll(a) { a.to ??= this.spot(); const d = this.go(a.to, 'walk', 1.35, a); return d < .3 || a.t > 9; }
  zoom(a) { if (a.first) { a.n = 0; a.to = this.spot(); } const d = this.go(a.to, 'run', 6, a); this.rig.pupilT = 1; if (d < .8 || a.t > (a.last ?? 0) + 2) { a.last = a.t; a.n++; a.to = this.spot(); } return a.t > (a.dur ?? 5); }

  /* one step */
  update(dt) {
    const r = this.rig, a = this.a; a.dt = dt; const d = a.def; this.sincePet += dt; this.joy = max(this.petting ? .9 : 0, this.joy - dt * .10); this.heat = clamp(this.heat + dt * (d.move && a.name !== 'walk' ? .09 : -.035), 0, 1); r.lag = 0;
    const quiet = ['sleep', 'dead', 'wrapped'].includes(a.name); r.wagT = quiet ? 0 : clamp(.10 + .5 * max(0, this.love - .45) + this.joy * .85, 0, 1) * (['sniff', 'dig', 'howl', 'yawn', 'scratch'].includes(a.name) ? .4 : 1); r.pantT = quiet ? 0 : PANTS.includes(a.name) ? clamp(this.heat * 1.5 + this.joy * .55 - .22, 0, 1) : d.move && a.name !== 'fetch' ? .55 : 0;
    const turn = wrap(r.heading - r.lastHeading) / max(dt, .001); r.tailLag += (clamp(turn * .35, -.9, .9) - r.tailLag) * min(1, dt * 5); r.lastHeading = r.heading;
    if (!d.move && r.gait) { r.gait = null; r.rate = {}; }
    r.pupilT = clamp(1.05 - this.bright * .7 + this.play * .12, .25, 1);
    let done = d.run(a); a.first = false; a.t += dt;
    this.shove(dt); if (this.petting) this.petted(dt);
    this.attend(dt, a); if (done) this.next();
    if (this.toyOn && this.auto && d.idle && a.t > .5 && a.name !== 'sleep') this.hunt(dt); else this.huntT = 0;
    this.energy = clamp(this.energy + dt * (a.name === 'sleep' ? .03 : d.move ? -.006 : -.0012), .05, 1); this.play = clamp(this.play + dt * .003, 0, 1); this.love = clamp(this.love - dt * .0008, 0, 1);
    this.thoughtT -= dt; if (this.thoughtT < 0) { this.thoughtT = 9 + random() * 7; this.think(pick(THOUGHTS[this.petting ? 'pet' : this.toyOn ? this.toy.food ? 'treat' : this.toy.R ? 'ball' : 'toy' : this.pal?.cat && THOUGHTS[a.name + 'Cat'] ? a.name + 'Cat' : a.name] ?? THOUGHTS.idle)); }
  }
  petted(dt) { this.sincePet = 0; this.love = min(1, this.love + dt * .06); const r = this.rig, w = sin(r.time * 1.6); if (['stand', 'sit', 'lie', 'splat'].includes(this.a.name)) { const c = r.toLocal(this.petAt ?? r.pos), side = clamp(c.x * 2, -1, 1); r.t.lidL = r.t.lidR = .42; r.t.headP = (r.t.headP || 0) + .16; r.t.headR = -side * .30 + .06 * w; r.t.x = (r.t.x || 0) + side * .10; r.t.roll = (r.t.roll || 0) - side * .06; r.t.neckF = .06; r.t.chestY += .04; r.t.earB = .3; this.a.dur = max(this.a.dur ?? 0, this.a.t + 1.2); } }
  attend(dt, a) { // where the eyes and head go
    const r = this.rig; this.watchT -= dt; if (this.watchT < 0) { this.watchT = 1.6 + random() * 4; this.watch = this.pal && random() < .45 ? 'pal' : random() < .62 ? 'you' : 'about'; if (this.watch === 'about') this.spotAt = r.local((random() - .5) * 7, .3 + random() * 2.4, 2 + random() * 4); }
    const tgt = this.pal && a.def.pal ? this.pal.rig.at('head') : this.toyOn && a.name !== 'sleep' ? this.toyPos() : (this.cursorT -= dt) > 0 && this.cursor && a.name !== 'sleep' ? this.cursor : this.watch === 'pal' && this.pal ? this.pal.rig.at('head') : this.watch === 'you' || !this.spotAt ? this.camera.position : this.spotAt; this.lookAt.lerp(tgt, 1 - exp(-dt * (this.toyOn ? 14 : 7)));
    r.gaze.copy(this.lookAt); const look = (d => d === undefined ? 1 : d)(a.def.look) * (this.petting ? .35 : 1); r.gazeW += ((a.def.look === 0 ? .25 : 1) - r.gazeW) * min(1, dt * 5);
    if (look > 0) {
      const h = r.headPoint(), v = this.lookAt.clone().sub(h); let yaw = wrap(Math.atan2(v.x, v.z) - r.heading), pit = Math.atan2(v.y, hypot(v.x, v.z)); if (abs(yaw) > 2.2) yaw = pit = 0;
      yaw = clamp(yaw, -1.25, 1.25) * look; pit = clamp(pit, -.8, .85) * look;
      if (a.name === 'roll') { const c = clamp(yaw, -.5, .5); r.t.headY += c * .5; } else { r.t.headY += yaw * .85; r.t.headP += pit * .85; r.t.neckP += pit * .15; }
      r.base.headY = r.base.headP = this.toyOn ? 14 : 8;
    }
  }
  offered(dt) { // somebody is holding out food
    const d = this.toyDist(), l = this.toyLocal(), h = this.toyHigh(), r = this.rig; this.huntT = (this.huntT || 0) + dt; r.pupilT = .9; r.t.lidL = r.t.lidR = .95; if (!this.toy.ready || this.huntT < .3) return;
    if (d > 2.75) { const p = this.toyPos().clone().setY(0), k = p.clone().sub(r.pos); return this.start('trot', { to: p.addScaledVector(k, -1.85 / max(d, .1)) }); } if (l.z < .2 || abs(Math.atan2(l.x, l.z)) > .8) return this.start('turn'); if (h > 2.25) return this.start('beg', { dur: 2.4 }); this.start('eat');
  }
  hunt(dt) {
    if (this.toy.food) return this.offered(dt); const d = this.toyDist(), l = this.toyLocal(), h = this.toyHigh(), sp = this.toy.speed; this.huntT = (this.huntT || 0) + dt; const r = this.rig; r.pupilT = 1; r.t.lidL = r.t.lidR = 1;
    if (this.toy.R) return this.fetching(dt); if (this.huntT < .35) return; const ahead = l.z > .2 && abs(Math.atan2(l.x, l.z)) < .8;
    if (d < 2.35 && !ahead) return this.start('turn'); if (this.toy.cool > 0) return;
    if (d < 2.35 && h < 2.95) return this.start(h > 1 || random() < .8 ? 'chomp' : 'pounce');
    if (d < 3.2 && h < 1.3 && random() < dt) return this.start('pounce');
    if (d >= 2.35 && (random() < dt * 2.4 || sp > 6)) return this.start('rush'); if (random() < dt * .12) this.start('bow');
  }
  fetching(dt) { // the ball: run after every throw, and in between ask for the next one
    const b = this.toy; if (b.held) { this.happy(.9); this.huntT = 0; return; } if (b.taken) { this.happy(.8); if (this.pal && this.huntT > .4 && random() < dt * 1.5) this.start('follow'); return; } if (b.fresh) { if (this.huntT > .25) this.start('fetch'); return; } this.happy(.55);
    if (this.huntT > 1.5 && random() < dt * .16) return this.start(pick(['bow', 'bark', 'tilt', 'spin', 'jump'])); if (this.huntT > 5 && random() < dt * .25) { b.fresh = true; } // nobody throws? then it plays by itself
  }
  next() {
    const n = this.a.name; if (this.after) { const q = this.after; this.after = null; return this.start(q[0], q[1]); } if (this.queue.length) { const q = this.queue.shift(); return this.start(q[0], q[1]); } if (this.way?.next) return this.way.next(this);
    if (this.toy?.grab) return this.start('tug');
    if (this.toyOn && this.auto) return this.start(['chomp', 'tug', 'pounce', 'rush', 'trot'].includes(n) ? 'stand' : 'sit', { dur: 6 });
    if (n === 'sleep') { this.queue = [['yawn'], ['stretch']]; return this.start('lie', { dur: 1.2 }); } if (n === 'roll' || n === 'dead') return this.start('lie', { dur: 3 });
    if (!this.auto) return this.start(['walk', 'hop', 'stand', 'chase', 'spin', 'bow', 'dig', 'shake', 'jump'].includes(n) ? 'stand' : n === 'lie' || n === 'splat' ? n : 'sit', { dur: 8 });
    if (this.pal?.seen && (this.palT = (this.palT ?? 1) + 1) > 1 && random() < .55) { this.palT = 0; const k = fancy(this); if (!this.palInBed || ['hello', 'sing', 'askplay'].includes(k)) return this.start(k); }
    const w = { sit: 2.2, stand: 1, walk: 3.2, lie: 1.1, splat: .9, stretch: .7, yawn: .5 + (1 - this.energy), roll: .7 * this.love + .2, scratch: .5, shake: .35, bark: .35, sniff: 1.6, chase: .5 * this.play, hop: .8 * this.play * this.energy, bow: .7 * this.play, jump: .4 * this.play, dig: .5, spin: .25, tilt: .7, howl: .08, kiss: .9 * this.love, sleep: this.energy < .35 ? 4 : .12, beg: .25 };
    if (this.bed) { w.splat *= 1.8; w.sleep *= 2; } delete w[n]; if (['walk', 'hop', 'chase'].includes(n)) { delete w.walk; delete w.hop; w.sit *= 2; } if (['lie', 'splat'].includes(n)) { w.stretch *= 2; w.roll *= 2; w.sleep *= 2; }
    let s = random() * Object.values(w).reduce((x, y) => x + y); for (const k in w) if ((s -= w[k]) < 0) { if (k === 'kiss') { this.queue = [['kiss']]; const c = this.camera.position.clone(); c.y = 0; return this.start('walk', { to: this.way ? this.you() : c.setLength(min(this.radius * .8, c.length())) }); } return this.start(k); }
    this.start('sit');
  }
  come() { this.happy(1); this.ask('trot', { to: this.you() }); this.queue = [['kiss']]; }
}
// getting about with a purpose
ACTIONS.trot = { label: 'Come here', look: .6, move: true, run: a =>  a.mind.go(a.to ??= a.mind.spot(), 'trot', 3, a) < .35 || a.t > 5 };
ACTIONS.rush = { label: 'Run after it', look: 1, move: true, run: a => { const m = a.mind; if (!m.toyOn) return true; const p = m.toyPos().clone(); p.y = 0; const d = m.toyDist(), left = m.go(p, d > 3.6 ? 'run' : 'trot', d > 3.6 ? 5 : 3, a); m.happy(.9); a.rig.pupilT = 1; a.rig.t.lidL = a.rig.t.lidR = 1; return left < 1.95 || a.t > 5; } };
// fetch: run to the ball, pick it up, carry it back to the person, drop it at their feet
ACTIONS.fetch = { label: 'Fetch', look: .6, move: true, run: a => {
  const m = a.mind, r = a.rig, y = m.toy; if (!m.toyOn || !y.R || y.held || y.taken) return true; a.st ??= 0; a.s0 ??= 0; const since = a.t - a.s0, to = n => { a.st = n; a.s0 = a.t; }, still = () => { if (r.gait) { r.gait = null; r.rate = {}; } };
  const bend = k => r.set({ ...pose('stand'), chestY: 1.17 - .42 * k, hipY: 1.10, FLz: .56 + .16 * k, headP: -.50 * k, neckP: -.55 * k, neckF: .08 * k, lidL: 1, lidR: 1 }), hold = () => r.headPoint(MOUTH[0], MOUTH[1] - .06, MOUTH[2] + .04);
  if (a.st === 0) { const l = m.toyLocal(), d = m.go(y.pos.clone().setY(0), m.toyDist() > 2.6 ? 'run' : 'trot', m.toyDist() > 2.6 ? 6 : 2.6, a); m.happy(1); if (d < 1.75 && y.pos.y < .7 && y.speed < 5 && l.z > .3 && abs(l.x) < .6) to(1); else if (d < 1.2 && l.z < .6) { r.pos.addScaledVector(r.fwd, -1.5 * a.dt); } if (since > 9) { y.fresh = false; return true; } }
  else if (a.st === 1) { still(); const k = min(1, since / .28); bend(k); r.set({ jaw: .95 * k }); m.face(6); if (since > .34 && !y.mouth) { if (m.toyDist() > 2.4) to(0); else { y.claim(); y.mouth = hold; m.voice?.tap(); m.hits = (m.hits || 0) + 1; } } if (since > .75) { to(2); a.v = 0; a.home = m.you(); } }
  else if (a.st === 2) { if (!y.mouth) return true; const d = m.go(a.home, 'trot', 3.1, a); r.set({ jaw: .62, headP: r.t.headP + .10, lidL: .95, lidR: .95 }); m.happy(1); if (d < .4 || since > 8) to(3); }
  else if (a.st === 3) { still(); const c = m.camera.position, q = wrap(Math.atan2(c.x - r.pos.x, c.z - r.pos.z) - r.heading); r.heading += clamp(q * 5, -4, 4) * a.dt; r.set({ ...pose('stand'), jaw: .62 }); if (abs(q) < .25 || since > 1.6) to(4); }
  else { const k = min(1, since / .4) * (since > .8 ? max(0, 1 - (since - .8) / .4) : 1); bend(k * .8); r.set({ jaw: since < .45 ? .62 : .3 }); if (since > .45 && y.mouth) { y.mouth = null; y.fresh = false; y.vel.copy(r.fwd).multiplyScalar(1.6); m.love = min(1, m.love + .02); m.happy(1.3); m.fetched = (m.fetched || 0) + 1; m.onfetch?.(m.fetched); } if (since > 1.25) { m.queue = [['sit', { dur: 5 }]]; return true; } }
  return false; }, end: a => { if (a.mind.toy?.R) a.mind.toy.mouth = null; } };
ACTIONS.turn = { label: 'Look round', look: 1, run: a => { a.rig.set({ ...pose('stand'), lidL: 1, lidR: 1, tailW: .3 }); const l = a.mind.toyLocal(), s = Math.atan2(l.x, l.z); a.rig.heading += clamp(s * 5, -4, 4) * a.dt; return abs(s) < .3 || a.t > 1.6; } };
const front = (b, d) => new THREE.Vector3(b.x + sin(b.yaw) * d, 0, b.z + cos(b.yaw) * d);
ACTIONS.bedin = { label: 'To bed', look: .4, move: true, run: a => { // round to the low side, in, turn about
  const m = a.mind, b = m.bed; if (!b) return true; a.st ??= m.inBed ? 2 : 0; a.s0 ??= 0; const since = a.t - a.s0;
  if (a.st === 0 && m.palInBed) return true;
  if (a.st === 0) { if (m.go(front(b, 3.0), 'walk', 1.5, a) < .4 || since > 9) { a.st = 1; a.s0 = a.t; a.free = true; } } else if (a.st === 1) { if (m.go(front(b, 0), 'walk', 1.1, a) < .16 || since > 6) { a.st = 2; a.s0 = a.t; } }
  else { a.free = true; const d = wrap(b.yaw - a.rig.heading); m.gait('walk', .45); a.rig.heading += clamp(d * 3 + (a.side * .4), -2.4, 2.4) * a.dt; const k = min(1, a.dt * 3); a.rig.pos.x += (b.x - a.rig.pos.x) * k; a.rig.pos.z += (b.z - a.rig.pos.z) * k; return abs(d) < .22 || since > 5; } return false; } };
ACTIONS.bedout = { label: 'Out of bed', look: .5, move: true, run: a => { const m = a.mind, b = m.bed; if (!b) return true; a.free = true; return m.go(front(b, 3.4), 'walk', 1.5, a) < .55 || a.t > 6; } };
// a treat from the hand: reach, crunch, chew, lick the lips
ACTIONS.eat = { label: 'Eat', look: .55, run: a => {
  const { t, rig, mind } = a, y = mind.toy; if (!y?.food || !y.on) return true; if (a.first) { a.n = 0; a.low = clamp(1.9 - mind.toyHigh(), 0, 1.5); a.p = a.from === 'sit' || a.from === 'eat' ? 'sit' : 'stand'; mind.happy(1); }
  const near = min(1, t / .5) * (t < 2 ? 1 : max(0, 1 - (t - 2) * 2)), chew = t > .55 && t < 2.7 ? .5 + .5 * sin(t * 17) : 0, lick = t > 2.8 && t < 3.7 ? max(0, sin((t - 2.8) * 10.5)) : 0; y.mouth = t > .15 && a.n < 3 ? rig.headPoint(...MOUTH) : null;
  if (t > .6 + a.n * .42 && a.n < 3) { a.n++; y.bite(); mind.voice?.crunch(); if (a.n === 3) { y.finish(); mind.love = min(1, mind.love + .07); mind.happy(1.4); mind.energy = min(1, mind.energy + .05); mind.onfed?.(y.eaten); } }
  const s = pose(a.p); rig.set({ ...s, neckF: .10 * near, chestY: s.chestY - .16 * a.low * near, neckP: -.35 * a.low * near, headP: -.12 * a.low * near + .03 * chew, headR: .10 * sin(t * 4) * (chew > 0 ? 1 : 0), jaw: t < .55 ? .55 * near : .22 * chew + .20 * lick, tongue: lick * .9, lidL: t > .6 ? .12 : .9, lidR: t > .6 ? .12 : .9, earB: -.05 }); mind.face(4); return t > 3.9; } };
ACTIONS.boop = { label: 'Boop', look: .8, run: a => { const t = a.t, k = min(1, t / .07) * max(0, 1 - max(0, t - .22) / .5); a.p ??= ['stand', 'lie', 'splat'].includes(a.from) ? a.from : 'sit'; const s = pose(a.p); a.rig.set({ ...s, headP: .22 * k, neckF: -.10 * k, lidL: .86 - .86 * k, lidR: .86 - .86 * k, earB: .7 * k, jaw: 0, headR: .25 * max(0, sin((t - .5) * 4)) * (t > .5 ? 1 : 0), tongue: t > .8 && t < 1.35 ? 1.1 : 0 }); a.rig.rate.headP = 24; a.rig.rate.neckF = 24; return t > 1.7; } };
