// What a kitten does when a puppy is in the room. `mind.pal` is the other animal ({ rig, seen, action, dog }) or null; every action marked `pal` ends at once without it.
// `mind.trust` starts low: first it is enormous, then curious, and in the end it sleeps against the puppy.
import * as THREE from 'three';
import { ACTIONS, pose } from './actions.js';
const { sin, cos, max, min, abs, random, hypot } = Math, clamp = (x, a, b) => min(b, max(a, x)), wrap = a => Math.atan2(sin(a), cos(a)), pick = a => a[random() * a.length | 0], ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LOW = ['lie', 'loaf', 'sleep', 'curl', 'splat', 'cuddle', 'dead'], gap = m => hypot(m.pal.rig.pos.x - m.rig.pos.x, m.pal.rig.pos.z - m.rig.pos.z), still = r => { if (r.gait) { r.gait = null; r.rate = {}; } }, trust = (m, x) => { m.trust = clamp((m.trust ?? .5) + x, 0, 1); };
const facing = (a, at, rate = 4) => { const r = a.rig, d = wrap(Math.atan2(at.x - r.pos.x, at.z - r.pos.z) - r.heading); r.heading += clamp(d * rate, -4, 4) * a.dt; return abs(d); };
const upTo = (a, kind, v) => { const m = a.mind, n = m.pal.rig.headPoint(0, .05, .62).setY(0), d = m.rig.pos.clone().sub(n).setY(0); if (d.length() < .1) d.set(0, 0, 1); return m.go(n.addScaledVector(d.normalize(), a.wash ? 1.82 : 1.94), kind, v, a); };
const act = (label, run, o = {}) => ({ label, look: .8, pal: true, ...o, run: a => a.mind.pal ? run(a, a.mind, a.rig, a.mind.pal) : true });
// nose to nose, or washing the other one's ear
function noses(a, t, D) {
  const { rig: r, mind: m } = a, down = a.p === 'lie' || a.p === 'loaf', s = pose(a.p), on = ss(0, .6, t) * ss(D, D - .5, t), c = sin(t * 14), k = a.wash ? max(0, sin(t * 8)) : 0, shy = 1 - (m.trust ?? .5); still(r); if (!down) facing(a, m.pal.rig.at('head')); if (a.wash) m.purr(.8);
  r.set({ ...s, neckF: (.13 - .05 * shy * sin(t * 1.6)) * on, headP: (a.wash ? .12 + .14 * k : .03 * c) * on, headR: (a.wash ? .22 : .10) * sin(t * 1.5) * on, jaw: a.wash ? (.14 + .12 * k) * on : 0, tongue: k * on, chestY: s.chestY - (down ? 0 : .10 * shy * on), hipY: s.hipY - (down ? 0 : .06 * shy * on), earB: a.wash ? .15 * on : -.12, tailP: down ? s.tailP : .25 + .6 * (m.trust ?? .5), tailW: .2, lidL: a.wash ? .4 : .95, lidR: a.wash ? .4 : .95 }); return t > D || gap(m) > 4.6;
}
const greet = wash => (a, m) => { a.st ??= 0; a.wash = wash; a.p = 'stand'; if (!a.st) { const v = .9 + (m.trust ?? .5); if (upTo(a, 'walk', v) < .35 || a.t > 9) { a.st = 1; a.s0 = a.t; m.tell?.(wash ? 'lick' : 'hello'); } return false; } if (!noses(a, a.t - a.s0, wash ? 4.2 : 3.4)) return false; trust(m, .18); if (!wash && random() < .5 && !m.queue.length && m.auto) m.queue = [['rub']]; return true; };
Object.assign(ACTIONS, {
  spook: act('Puff up', (a, m, r, P) => { if (a.first) m.tell?.('hiss'); facing(a, P.rig.pos, 5); a.dur ??= 3.4; return ACTIONS.arch.run(a); }, { look: .7 }),
  hello: act('Say hello', greet(false), { move: true }),
  meet: act('Say hello back', a => { a.p ??= ['sit', 'lie', 'loaf'].includes(a.from) ? a.from : 'stand'; const end = noses(a, a.t, a.dur ?? 5); if (end) trust(a.mind, .12); return end; }),
  wash: act('Wash its ears', greet(true), { move: true }),
  // along its side, tail up, leaning in
  rub: act('Rub against it', (a, m, r, P) => {
    a.st ??= 0; a.k ??= P.rig.toLocal(r.pos).x > 0 ? 1 : -1; a.s0 ??= 0; const since = a.t - a.s0, to = n => { a.st = n; a.s0 = a.t; }; if (a.first) m.tell?.('stay');
    if (a.st === 0) { if (m.go(P.rig.local(1.15 * a.k, 0, 2.1), 'walk', 1.6, a) < .35 || since > 7) to(1); return false; }
    m.purr(1); const left = m.go(P.rig.local(.92 * a.k, 0, -2.0), 'walk', 1.05, a), by = clamp(1.6 - hypot(r.pos.x - P.rig.pos.x, r.pos.z - P.rig.pos.z) * .7, 0, 1), side = P.rig.toLocal(r.pos).x * cos(r.heading - P.rig.heading) > 0 ? -1 : 1; // which side of the kitten the puppy is on
    r.set({ headR: -side * .42 * by, roll: r.t.roll - side * .10 * by, tailP: 1.05, tailC: .25, lidL: .82 - .6 * by, lidR: .82 - .6 * by, earB: .2 * by }); if (left < .4 || since > 7) { trust(m, .10); m.queue.push(['sit', { dur: 5 }]); return true; } return false; }, { move: true, look: .2 }),
  // that tail has been moving all day
  tailbat: act('Catch its tail', (a, m, r, P) => {
    a.st ??= 0; a.s0 ??= 0; const since = a.t - a.s0, tip = P.rig.at('tail6'); r.pupilT = 1;
    if (a.st === 0) { const w = P.rig.local(.35, 0, -3.15), low = gap(m) < 3.4, d = m.go(w, low ? 'walk' : 'trot', low ? 1.1 : 2.6, a); if (low) r.set({ hipY: r.t.hipY - .22, chestY: r.t.chestY - .34, tailP: .05, tailC: -.1 }); r.set({ lidL: 1, lidR: 1 }); if (d < .4 || since > 7) { a.st = 1; a.s0 = a.t; still(r); } return false; }
    const l = r.toLocal(tip), k = a.mem.k ??= l.x > 0 ? 1 : -1, s = k > 0 ? 'FL' : 'FR', u = since % .62, wind = ss(0, .16, u) * ss(.24, .17, u), hit = ss(.17, .24, u) * ss(.52, .34, u), rest = 1 - wind - hit, o = {}; facing(a, tip, 5);
    if (since < 2.46) { Object.assign(o, { [s + 'g']: 0, [s + 'x']: k * .24 * wind + clamp(l.x, -.5, .5) * hit + rest * k * .18, [s + 'y']: wind * 1.1 + clamp(l.y, .12, 1.6) * hit + rest * .55, [s + 'z']: .62 * wind + clamp(l.z, .6, 1.3) * hit + rest * .65, [s + 'p']: .9 * wind - .5 * hit }); for (const q of 'xyzp') r.rate[s + q] = 30; if (hit > .7 && a.n !== (since / .62 | 0)) { a.n = since / .62 | 0; m.say('tap'); m.play = max(.1, m.play - .02); if (a.n === 1) m.tell?.('tail'); } } else for (const q of 'xyzp') r.rate[s + q] = undefined;
    r.set({ ...pose('sit'), ...o, lidL: 1, lidR: 1, tailW: .3, tailF: 5, twist: -k * .12 * hit, z: .2 + .1 * hit }); return since > 2.7; }, { move: true, look: 1 }),
  // creep up, wiggle, and land beside it
  ambush: act('Ambush', (a, m, r, P) => { const d = gap(m), left = m.go(P.rig.pos, 'walk', d > 4 ? 1.8 : 1.0, a); r.set({ hipY: r.t.hipY - .28, chestY: r.t.chestY - .42, tailP: .05, tailC: -.1, tailW: .22, headP: 0, neckP: -.2, lidL: 1, lidR: 1 }); r.pupilT = 1; if (left < 3.6 && a.t > .8) { m.queue = [['leap', { mem: { d: clamp(d - 1.9, .5, 2.4), h: .7 } }]]; return true; } return a.t > 9; }, { move: true, look: 1 }),
  leap: act('Leap', (a, m) => { m.watch = 'pal'; m.watchT = 2; if (a.t > 1.75 && !a.told) { a.told = true; m.tell?.('boo'); } if (!ACTIONS.pounce.run(a)) return false; if (m.auto) m.queue = [['flee', { n: 0 }]]; return true; }, { look: 1 }),
  tag: act('Chase it', (a, m, r, P) => { a.n ??= 0; if (a.first) m.tell?.('tag', a.n); const d = gap(m); r.pupilT = 1; m.go(P.rig.local(0, 0, -.5), d > 2.3 ? 'run' : 'trot', d > 2.3 ? 5.2 + .25 * a.t : 3.4, a); r.set({ lidL: 1, lidR: 1 }); if (d < 1.75 + .12 * a.t && a.t > .8) { m.say('trill'); m.tell?.('caught', a.n + 1); m.queue = a.n >= 3 ? [['sit', { dur: 1.5 }], ['groom', { dur: 5 }]] : [['flee', { n: a.n + 1 }]]; return true; } if (a.t > 9) { m.tell?.('phew'); return true; } return false; }, { move: true }),
  flee: act('Run away', (a, m, r, P) => { const p = P.rig.pos, best = () => { let b = null, s = -99; for (let i = 0; i < 10; i++) { const q = m.spot(), to = q.clone().sub(r.pos).normalize(), at = p.clone().sub(r.pos).normalize(), v = q.distanceTo(p) - 1.6 * to.dot(at); if (v > s) { s = v; b = q; } } return b; }; a.to ??= best(); a.s0 ??= 0; r.pupilT = 1; if (m.go(a.to, 'run', max(3, 5 - .2 * a.t), a) < .8 || a.t - a.s0 > 1.8) { a.to = best(); a.s0 = a.t; } r.set({ lidL: 1, lidR: 1, fluff: .35 }); if (a.t > (a.dur ?? 9)) { r.t.fluff = 0; m.queue = [['stand', { dur: 1 }], ['groom', { dur: 5 }]]; return true; } return false; }, { move: true, dodge: true, look: .5 }),
  // lie down against it, purr, and let the eyes fall shut
  cuddle: act('Curl up together', (a, m, r, P) => {
    a.st ??= 0; a.k ??= P.rig.toLocal(r.pos).x > 0 ? 1 : -1; a.s0 ??= 0; const since = a.t - a.s0, to = n => { a.st = n; a.s0 = a.t; }; if (a.first) m.tell?.('cuddle');
    if (a.st === 0) { if (m.go(P.rig.local(1.75 * a.k, 0, 0), 'walk', 1.6, a) < .3 || since > 8) to(1); }
    else if (a.st === 1) { still(r); const q = wrap(P.rig.heading - r.heading), at = P.rig.local(.98 * a.k, 0, .04), k = min(1, a.dt * 1.6); r.heading += clamp(q * 3, -2.2, 2.2) * a.dt; if (abs(q) < .5) { r.pos.x += (at.x - r.pos.x) * k; r.pos.z += (at.z - r.pos.z) * k; } r.set(pose('stand')); if ((abs(q) < .12 && hypot(at.x - r.pos.x, at.z - r.pos.z) < .1) || since > 4.5) to(2); }
    else { const on = ss(.4, 1.6, since), low = ss(3, 7, since); m.purr(1); r.set({ ...pose('loaf'), headR: .26 * a.k * on, headY: -.16 * a.k * on, headP: -.12 * low, neckP: -.16 * low, roll: .06 * a.k * on, lidL: .7 - .6 * low, lidR: .7 - .6 * low, tailW: .08 }); if (since > (a.dur ?? 16)) { trust(m, .2); m.queue = [['loaf', { dur: 6 }]]; return true; } }
    return gap(m) > 5 && a.st > 0; }, { move: true, look: .3 }),
});
export const PAL = ['hello', 'rub', 'wash', 'cuddle', 'tailbat', 'ambush', 'tag', 'spook'];
// what the puppy just did, and how a kitten takes it
export function answer(m, k, n) {
  const a = m.a, busy = !m.pal || m.petting || ['wrapped', 'unbox', 'bedin', 'bedout', 'eat'].includes(a.name) || (a.asked && a.t < 3 && !a.def.pal), low = LOW.includes(a.name), t = m.trust ?? .5; if (busy) return; n = clamp(n | 0, 0, 4); m.watch = 'pal'; m.watchT = 6;
  if (k === 'hello' || k === 'lick') { if (['hello', 'wash'].includes(a.name) && a.st !== 1) return; if (t < .25 && random() < .6 && m.auto) { trust(m, .1); m.start('spook'); } else if (a.name === 'sleep') m.start('loaf', { dur: 6 }); else m.start('meet', { dur: 5.5 }); return; } if (!m.auto) return;
  if (k === 'play') { if (low && random() < .4) return; m.start(t < .3 ? 'spook' : pick(['ambush', 'tag', 'tailbat', 'flee'])); } else if (k === 'tag') { if (!['flee', 'tag'].includes(a.name)) m.start('flee', { n }); } else if (k === 'caught') { trust(m, .05); if (n > 3) { m.start('sit', { dur: 1.5 }); m.queue = [['groom', { dur: 5 }]]; } else m.start('tag', { n }); } else if (k === 'phew') { if (a.name === 'flee') m.start('groom', { dur: 5 }); }
  else if (k === 'cuddle') { if (!low) m.start('loaf', { dur: 22 }); else a.dur = max(a.dur ?? 0, a.t + 22); m.purr(1); trust(m, .1); } else if (k === 'sing') { m.start(t < .3 ? 'spook' : 'meow'); }
}
// left alone, what it feels like doing about the puppy
export const fancy = m => { const t = m.trust ?? .5, low = LOW.includes(m.pal.action), w = { spook: t < .3 ? 1.4 : .05, hello: 1.6, rub: 1.6 * t, wash: (low ? 1.6 : .4) * t, cuddle: (low ? 3 : .3) * t, tailbat: 1.5 * m.play, ambush: 1.3 * m.play * (.4 + t), tag: 1.1 * m.play * m.energy * t }; let s = random() * Object.values(w).reduce((x, y) => x + y); for (const k in w) if ((s -= w[k]) < 0) return k; return 'hello'; };
const SAY = [[/\b(tag|chase (him|her|it|them|the (puppy|dog)|each other|your friend))\b/, 'tag', 'It has long legs. I have better corners.'], [/\b(cuddle|snuggle|curl up)\b/, 'cuddle', 'It is large and warm. I’ll allow it.'], [/\b(wash|kiss|lick|clean) (him|her|it|them|the (puppy|dog)|your friend|the other)\b/, 'wash', 'Somebody has to. Look at those ears.'], [/\b(ambush|scare (him|her|it|them|the (puppy|dog)))\b/, 'ambush', 'Shh. I am grass.'], [/\b(his|her|its|the|their) tail\b/, 'tailbat', 'That tail has it coming.'], [/\bplay (together|with)\b|\bgo play\b/, 'tailbat', 'I’ll start with the end that moves.'], [/\brub\b/, 'rub', 'Now it belongs to me.'], [/\b(say (hi|hello)|friends?|meet)\b/, 'hello', 'Slowly. Nose first. No sudden wagging.']];
export const together = text => SAY.find(([re]) => re.test(text.toLowerCase()));
