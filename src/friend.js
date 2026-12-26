// Two people, two puppies, one place. Each page runs its own puppy and tells the other page what it does about twenty times a second.
// `Link` is the connection, `Guest` is the friend's puppy as seen from here, and the actions at the end are what two dogs do together.
import * as THREE from 'three';
import { ACTIONS, pose } from './actions.js';
import { KEYS, LEGS } from './rig.js';
import { MOUTH as MO } from './puppy.js';
import { JOINTS } from './skeleton.js';
const { sin, cos, PI, max, min, abs, random, hypot, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => min(b, max(a, x)), wrap = a => Math.atan2(sin(a), cos(a)), pick = a => a[random() * a.length | 0];
const MOUTH = MO.map((v, i) => v - JOINTS.head[i]), LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIX = 'pocket-puppy-', VERSION = 1;
export const tidy = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

// Everything that arrives was made on somebody else's computer: a list of `n` sane numbers, or nothing.
export const nums = (a, n, lim = 50) => Array.isArray(a) && a.length === n && a.every(x => typeof x === 'number' && isFinite(x)) ? a.map(x => clamp(x, -lim, lim)) : null;

/* the connection: WebRTC between the two browsers. PeerJS's free meeting point only introduces them. */
export class Link {
  constructor(onstate, onmessage) { this.onstate = onstate; this.onmessage = onmessage; this.state = 'off'; this.code = ''; this.host = false; this.token = Math.random().toString(36).slice(2); this.tries = 0;
    addEventListener('pagehide', () => this.send({ t: 'bye' })); document.addEventListener('visibilitychange', () => { if (!document.hidden && this.peer?.disconnected && !this.peer.destroyed) this.peer.reconnect(); }); }
  get on() { return this.state === 'on'; }
  set(s, why = '') { this.state = s; this.onstate(s, why); }
  async open(id) {
    if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const p = this.peer = new window.Peer(id, { debug: 0, ...window.puppyNet }); p.on('disconnected', () => { if (this.peer === p && !p.destroyed) setTimeout(() => { if (this.peer === p && p.disconnected && !p.destroyed) p.reconnect(); }, 2500); });
    clearTimeout(this.late); this.late = setTimeout(() => { if (this.peer === p && ['opening', 'joining'].includes(this.state)) this.fail('far'); }, 20000); return p;
  }
  fail(why) { const again = !this.host && this.tries > 0 && why !== 'full' && why !== 'bye'; this.drop(); if (again) { this.tries--; this.set('joining', 'again'); clearTimeout(this.retry); this.retry = setTimeout(() => this.join(this.code, true), 3000); } else this.set('off', why); }
  async invite() {
    this.leave(true); this.host = true; this.set('opening'); this.code = [...crypto.getRandomValues(new Uint8Array(8))].map(x => LETTERS[x % LETTERS.length]).join('');
    let p; try { p = await this.open(PREFIX + this.code); } catch { return this.fail('far'); }
    p.on('open', () => { if (this.peer === p && this.state === 'opening') this.set('waiting'); }); p.on('error', () => { if (this.peer === p && this.state === 'opening') this.fail('far'); });
    p.on('connection', c => { const who = String(c.metadata?.token || ''); if (this.c && who !== this.who) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 800); }); return; } this.who = who; this.meet(c); });
  }
  async join(code, again) {
    if (!again) { this.leave(true); this.tries = 0; } this.host = false; this.code = tidy(code); if (this.code.length !== 8) return this.set('off', 'code'); this.set('joining', again ? 'again' : '');
    let p; try { p = await this.open(undefined); } catch { return this.fail('far'); }
    p.on('open', () => { if (this.peer === p && !this.c) this.meet(p.connect(PREFIX + this.code, { reliable: true, serialization: 'json', metadata: { token: this.token } })); }); p.on('error', e => { if (this.peer === p && !this.on) this.fail(e.type === 'peer-unavailable' ? 'nobody' : 'far'); });
  }
  // from here on it does not matter what kind of connection `c` is, as long as it has send, on and close
  meet(c) {
    const old = this.c; this.c = c; old?.close();
    const open = () => { if (this.c !== c) return; clearTimeout(this.late); this.tries = 6; this.heard = performance.now(); clearInterval(this.beat); this.beat = setInterval(() => { this.send({ t: 'hm' }); if (performance.now() - this.heard > 15000) this.lost(); }, 2000); this.set('on'); };
    c.on('data', m => { if (this.c !== c || !m || typeof m !== 'object') return; this.heard = performance.now(); if (m.t === 'full') return this.fail('full'); if (m.t === 'bye') return this.lost(true); if (this.on) this.onmessage(m); });
    c.on('close', () => { if (this.c === c) this.lost(); }); c.on('error', () => {}); if (c.open) open(); else c.on('open', open);
  }
  send(m) { if (this.c?.open) try { this.c.send(m); } catch {} }
  lost(bye) { const c = this.c; this.c = null; clearInterval(this.beat); c?.close(); if (this.host) this.set('waiting', 'left'); else this.fail(bye ? 'bye' : 'lost'); }
  drop() { clearInterval(this.beat); clearTimeout(this.late); clearTimeout(this.retry); const { c, peer } = this; this.c = this.peer = null; c?.close(); peer?.destroy(); }
  leave(quiet) { const c = this.c, peer = this.peer; this.tries = 0; if (c) { this.send({ t: 'bye' }); this.c = this.peer = null; setTimeout(() => { c.close(); peer?.destroy(); }, 300); } this.drop(); if (!quiet) this.set('off'); }
}

/* a puppy, in numbers */
const r3 = x => Math.round(x * 1000) / 1000, xyz = v => [r3(v.x), r3(v.y), r3(v.z)];
export const pack = (rig, name, T) => ({ t: 's', T: r3(T), p: [r3(rig.pos.x), r3(rig.pos.z), r3(wrap(rig.heading))], q: KEYS.map(k => r3(rig.t[k])), r: Object.entries(rig.rate).map(([k, v]) => [KEYS.indexOf(k), v]), g: rig.gait ? [rig.gait.phase, rig.gait.speed, rig.gait.freq, rig.gait.duty, rig.gait.lift, ...LEGS.map(l => rig.gait.off[l])].map(r3) : 0, w: [rig.wagT, rig.pantT, rig.pupilT, rig.gazeW, rig.breathRate].map(r3), z: xyz(rig.gaze), a: name });
function unpack(m) {
  const p = nums(m.p, 3, 40), q = nums(m.q, KEYS.length, 8), w = nums(m.w, 5, 4), z = nums(m.z, 3, 400), g = m.g ? nums(m.g, 9, 12) : null; if (!p || !q || !w || !z || !Number.isFinite(m.T) || (m.g && (!g || g[2] < .1 || g[3] < .1 || g[3] > .95))) return null;
  const rate = {}; if (Array.isArray(m.r)) for (const e of m.r.slice(0, 70)) { const n = nums(e, 2, 80); if (n && KEYS[n[0]] && n[1] > 0) rate[KEYS[n[0]]] = n[1]; } return { T: m.T, p, q, w, z, g, rate, a: Object.hasOwn(ACTIONS, m.a) ? m.a : 'stand' };
}

// The friend's puppy. Its own page does the thinking; here the same skeleton follows the same targets, a tenth of a second behind, so that it moves smoothly.
export class Guest {
  constructor(pup, rig, kind) { Object.assign(this, { pup, rig, kind }); this.buf = []; this.clock = null; this.quiet = 0; this.action = 'stand'; this.seen = false; }
  push(m) { const s = unpack(m); if (!s) return; if (this.buf.length && s.T <= this.buf[this.buf.length - 1].T) this.buf = []; this.buf.push(s); if (this.buf.length > 40) this.buf.shift(); this.quiet = 0; if (s.a !== this.action) { this.action = s.a; this.onaction?.(s.a); } }
  update(dt) {
    const r = this.rig, buf = this.buf; this.quiet += dt; if (!buf.length) return; const last = buf[buf.length - 1], want = last.T - .12, off = want - this.clock;
    if (this.clock === null || abs(off) > 1) this.clock = want; else this.clock += dt * (1 + clamp(off * 1.5, -.4, .4)); while (buf.length > 2 && buf[1].T <= this.clock) buf.shift();
    const a = buf[0], b = buf[1] ?? a, u = b === a ? 1 : clamp((this.clock - a.T) / (b.T - a.T), 0, 1), mix = (x, y) => x + (y - x) * u, x = mix(a.p[0], b.p[0]), z = mix(a.p[1], b.p[1]), h = a.p[2] + wrap(b.p[2] - a.p[2]) * u, first = !this.seen || hypot(x - r.pos.x, z - r.pos.z) > 2.5;
    r.pos.set(x, 0, z); r.heading = h; KEYS.forEach((k, i) => r.t[k] = mix(a.q[i], b.q[i])); r.rate = b.rate; [r.wagT, r.pantT, r.pupilT, r.gazeW, r.breathRate] = b.w; r.gaze.set(mix(a.z[0], b.z[0]), mix(a.z[1], b.z[1]), mix(a.z[2], b.z[2]));
    const g = b.g ?? null; if (g && this.quiet < .6) { const p0 = a.g ? a.g[0] : g[0], d = ((g[0] - p0) % 1 + 1) % 1; r.gait = { phase: (p0 + d * u) % 1, speed: g[1], freq: g[2], duty: g[3], lift: g[4], off: Object.fromEntries(LEGS.map((l, i) => [l, g[5 + i]])) }; } else r.gait = null;
    if (first) { this.seen = true; r.lastHeading = h; r.snap(); } const turn = wrap(h - r.lastHeading) / max(dt, .001); r.tailLag += (clamp(turn * .35, -.9, .9) - r.tailLag) * min(1, dt * 5); r.lastHeading = h; r.update(dt);
  }
  get mouth() { return this.rig.headPoint(MOUTH[0], MOUTH[1] - .06, MOUTH[2] + .04); }
}

/* what two dogs do together. `pal` marks an action that looks at the other puppy; every one of them ends at once when it has gone home */
const nose = P => P.rig.headPoint(0, .05, .62), gap = m => hypot(m.pal.rig.pos.x - m.rig.pos.x, m.pal.rig.pos.z - m.rig.pos.z), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const still = r => { if (r.gait) { r.gait = null; r.rate = {}; } };
const facing = (a, at, rate = 4) => { const r = a.rig, d = wrap(Math.atan2(at.x - r.pos.x, at.z - r.pos.z) - r.heading); r.heading += clamp(d * rate, -4, 4) * a.dt; return abs(d); };
const upTo = (a, kind = 'trot', v = 2.8) => { const m = a.mind, n = nose(m.pal).setY(0), d = m.rig.pos.clone().sub(n).setY(0); if (d.length() < .1) d.set(0, 0, 1); return m.go(n.addScaledVector(d.normalize(), 1.98), kind, v, a); };
// nose to nose: small quick sniffs, or a lick
function noses(a, t, D) {
  const { rig: r, mind: m } = a, down = ['lie', 'splat'].includes(a.p), s = pose(a.p), on = ss(0, .4, t) * ss(D, D - .5, t), c = sin(t * 15), k = a.lick ? max(0, sin(t * 8.5)) : 0; still(r); m.happy(1); if (!down) facing(a, m.pal.rig.at('head'));
  if (!a.lick && on > .8 && (a.mem.n ??= 0) < t - .55) { a.mem.n = t; m.say('huff'); }
  r.set({ ...s, neckF: (.10 + .03 * sin(t * 2.1)) * on, headP: (a.lick ? .10 + .14 * k : .03 * c) * on, headR: .16 * sin(t * 1.7) * on, jaw: a.lick ? (.16 + .14 * k) * on : 0, tongue: 1.1 * k * on, earB: a.lick ? .3 * on : -.1, tailP: down ? s.tailP : .62, lidL: a.lick ? .55 : .92, lidR: a.lick ? .55 : .92 }); return t > D || gap(m) > 4.6;
}
const greet = lick => a => { const m = a.mind; if (!m.pal) return true; a.st ??= 0; a.lick = lick; a.p = 'stand'; if (a.first) m.tell?.(lick ? 'lick' : 'hello'); if (!a.st) { m.happy(1); if (upTo(a) < .35 || a.t > 6) { a.st = 1; a.s0 = a.t; } return false; } return noses(a, a.t - a.s0, lick ? 3.6 : 3.2); };
Object.assign(ACTIONS, {
  hello: { label: 'Say hello', look: .8, move: true, pal: true, run: greet(false) },
  lick: { label: 'Kiss', look: .8, move: true, pal: true, run: greet(true) },
  meet: { label: 'Say hello back', look: .8, pal: true, run: a => { if (!a.mind.pal) return true; a.p ??= ['sit', 'lie', 'splat'].includes(a.from) ? a.from : 'stand'; return noses(a, a.t, a.dur ?? 5); } },
  askplay: { label: 'Ask to play', look: 1, pal: true, run: a => { const m = a.mind; if (!m.pal) return true; m.happy(1); a.rig.set({ ...pose('stand'), lidL: 1, lidR: 1, jaw: .3 }); const d = facing(a, m.pal.rig.pos, 5); if (d < .25 || a.t > 1.6) { m.watch = 'pal'; m.watchT = 7; if (!a.back) m.tell?.('play'); m.queue = a.then ?? [['bow', { dur: 3 }], ['jump']]; return true; } return false; } },
  // tag: whoever is caught is it. The one who chases decides when it has caught the other.
  tag: { label: 'Tag', look: .8, move: true, pal: true, run: a => { const m = a.mind; if (!m.pal) return true; a.n ??= 0; if (a.first) m.tell?.('tag', a.n); const d = gap(m); m.happy(1); a.rig.pupilT = 1; m.go(m.pal.rig.local(0, 0, -.5), d > 2.3 ? 'run' : 'trot', d > 2.3 ? 5.4 + .25 * a.t : 3.6, a); a.rig.set({ jaw: .35, lidL: 1, lidR: 1 });
    if (d < 1.75 + .12 * a.t && a.t > .8) { m.say('yip'); m.tell?.('caught', a.n + 1); m.queue = a.n >= 3 ? [['askplay', { back: true, then: [['bow', { dur: 2.6 }]] }]] : [['flee', { n: a.n + 1 }]]; return true; } if (a.t > 9) { m.tell?.('phew'); return true; } return false; } },
  flee: { label: 'Run away', look: .5, move: true, pal: true, dodge: true, run: a => { const m = a.mind; if (!m.pal) return true; m.happy(1); const P = m.pal.rig.pos, best = () => { let b = null, s = -99; for (let i = 0; i < 10; i++) { const p = m.spot(), to = p.clone().sub(m.rig.pos).normalize(), at = P.clone().sub(m.rig.pos).normalize(), q = p.distanceTo(P) - 1.6 * to.dot(at); if (q > s) { s = q; b = p; } } return b; }; a.to ??= best(); a.s0 ??= 0; if (m.go(a.to, 'run', max(3, 4.8 - .2 * a.t), a) < .8 || a.t - a.s0 > 1.8) { a.to = best(); a.s0 = a.t; } a.rig.set({ jaw: .35, lidL: 1, lidR: 1 }); return a.t > 10; } },
  follow: { label: 'Follow', look: .8, move: true, pal: true, dodge: true, run: a => { const m = a.mind; if (!m.pal) return true; a.k ??= m.pal.rig.toLocal(m.rig.pos).x > 0 ? 1 : -1; const p = m.pal.rig.local(1.25 * a.k, 0, -.5), d = hypot(p.x - m.rig.pos.x, p.z - m.rig.pos.z); m.go(p, d > 2.4 ? 'run' : 'trot', d > 2.4 ? 5 : 3, a); return a.t > (a.dur ?? 3.5); } },
  // lie down side by side, and lean
  cuddle: { label: 'Cuddle up', look: .35, move: true, pal: true, run: a => {
    const m = a.mind, r = a.rig, P = m.pal; if (!P) return true; a.st ??= 0; a.k ??= P.rig.toLocal(r.pos).x > 0 ? 1 : -1; a.s0 ??= 0; const since = a.t - a.s0, to = n => { a.st = n; a.s0 = a.t; }; if (a.first) m.tell?.('cuddle');
    if (a.st === 0) { if (m.go(P.rig.local(1.75 * a.k, 0, 0), 'walk', 1.7, a) < .3 || since > 8) to(1); }
    else if (a.st === 1) { still(r); const q = wrap(P.rig.heading - r.heading), at = P.rig.local(1.0 * a.k, 0, .04), k = min(1, a.dt * 1.6); r.heading += clamp(q * 3, -2.2, 2.2) * a.dt; if (abs(q) < .5) { r.pos.x += (at.x - r.pos.x) * k; r.pos.z += (at.z - r.pos.z) * k; } r.set(pose('stand')); if ((abs(q) < .12 && hypot(at.x - r.pos.x, at.z - r.pos.z) < .1) || since > 4.5) to(2); }
    else { const on = ss(.4, 1.6, since), low = ss(3, 6, since); m.happy(.35); r.set({ ...pose('lie'), headR: .24 * a.k * on, headY: -.14 * a.k * on, headP: -.10 * low, neckP: -.18 * low, roll: .05 * a.k * on, lidL: .86 - .62 * low, lidR: .86 - .62 * low, tailW: .16 }); if (since > (a.dur ?? 14)) { m.queue = [['lie', { dur: 4 }]]; return true; } }
    return gap(m) > 5 && a.st > 0; } },
  sing: { label: 'Howl together', look: 0, pal: true, run: a => { if (!a.mind.pal) return true; a.mind.tell?.('sing'); a.mind.queue = [['howl']]; return true; } },
});
export const PAL = ['hello', 'lick', 'askplay', 'tag', 'cuddle', 'sing'];
// what the other puppy just asked for, and how this one answers
export function answer(m, k, n) {
  const a = m.a, busy = !m.pal || m.petting || ['wrapped', 'unbox', 'bedin', 'bedout', 'eat', 'tug', 'fetch'].includes(a.name) || (a.asked && a.t < 3 && !a.def.pal), low = ['lie', 'splat', 'sleep', 'cuddle'].includes(a.name); if (busy) return; n = clamp(n | 0, 0, 4); m.watch = 'pal'; m.watchT = 6;
  if (k === 'hiss') { m.joy = .1; m.say('whine'); if (!low) m.start('lie', { dur: 4.5 }); m.queue = [['tilt']]; return; } // a kitten made itself enormous: get small
  if (k === 'stay') { m.happy(.7); if (low) a.dur = max(a.dur ?? 0, a.t + 9); else m.start('sit', { dur: 10 }); return; }
  if (k === 'hello' || k === 'lick') { if (!['hello', 'lick'].includes(a.name) || a.st === 1) m.start(a.name === 'sleep' ? 'lie' : 'meet', a.name === 'sleep' ? { dur: 5 } : { dur: 6 }); return; } if (!m.auto) return;
  if (k === 'play') m.start('askplay', { back: true, then: random() < .5 ? [['bow', { dur: 2 }], ['tag']] : [['bow', { dur: 2.4 }], ['jump']] }); else if (k === 'tag') { if (!['flee', 'tag'].includes(a.name)) m.start('flee', { n }); } else if (k === 'caught') { if (n > 3) m.start('askplay', { back: true, then: [['bow', { dur: 2.6 }]] }); else m.start('tag', { n }); } else if (k === 'phew') { if (a.name === 'flee') m.start('shake'); }
  else if (k === 'cuddle') { if (!low) m.start('lie', { dur: 20 }); else a.dur = max(a.dur ?? 0, a.t + 20); } else if (k === 'sing') m.start('howl');
  else if (k === 'tail') { m.happy(.8); m.start(random() < .5 ? 'chase' : 'askplay', { back: true }); } else if (k === 'boo') { m.happy(1); m.say('yip'); m.start('jump'); m.queue = [['askplay', { back: true, then: [['bow', { dur: 2.4 }]] }]]; }
}
// left alone, it mostly wants to know what the other one is up to
export const fancy = m => { const w = { hello: 2, lick: .8 * m.love, askplay: 1.4 * m.play, tag: 1.1 * m.play * m.energy, cuddle: ['lie', 'splat', 'sleep'].includes(m.pal.action) ? 2.2 : .5, follow: ['walk', 'trot', 'hop'].includes(m.pal.action) ? 1.6 : .1, sing: m.pal.action === 'howl' ? 3 : .06 }; let s = random() * Object.values(w).reduce((x, y) => x + y); for (const k in w) if ((s -= w[k]) < 0) return k; return 'hello'; };
// what a person may say when there are two
const SAY = [[/\b(tag|chase (him|her|it|them|each other|your friend|the (cat|kitten)))\b/, 'tag', 'You can’t catch me! Wait. I’m catching.'], [/\b(cuddle|snuggle)\b/, 'cuddle', 'Move over a bit. No, closer.'], [/\b(kiss|lick) (him|her|them|your friend|the other)\b/, 'lick', 'I will wash their whole face.'], [/\b(play (together|with)|go play)\b/, 'askplay', 'Play? With THEM? YES.'], [/\b(sing together|howl together)\b/, 'sing', 'We are a choir now.'], [/\b(say (hi|hello)|friend|make friends|meet)\b/, 'hello', 'Hello! What do you smell like?']];
export const together = text => SAY.find(([re]) => re.test(text.toLowerCase()));
