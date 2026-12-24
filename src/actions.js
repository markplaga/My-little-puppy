// What the puppy can do. Each action is a function of time that sets pose targets; it returns true when finished.
// a = { t, dt, rig, mind, first, side, mem } -- `mem` is private to one run of the action.
import { REST } from './rig.js';
const { sin, cos, PI, max, min, abs, random } = Math;
const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (x, a, b, f = .2) => ss(a, a + f, x) * ss(b, b - f, x);
const legs = (o) => { const r = {}; for (const [k, v] of Object.entries(o)) for (const [i, n] of ['x', 'y', 'z', 'p', 'g', 'b'].entries()) if (v[i] !== undefined) r[k + n] = v[i]; return r; };

export const POSE = {
  stand: {},
  // puppies sit a little crooked, with the hind feet out to the sides
  sit: { hipY: .46, chestY: 1.10, z: .22, arch: -.10, neckP: .1, tailP: -.25, tailC: .3, tailY: 0, ...legs({ FL: [.18, 0, .42], FR: [-.18, 0, .42], HL: [.36, 0, .04, -.95], HR: [-.36, 0, .04, -.95] }) },
  bow: { hipY: 1.16, chestY: .52, arch: -.32, z: -.22, neckP: .2, headP: .1, tailP: .75, tailC: 1.0, ...legs({ FL: [.27, 0, 1.02], FR: [-.27, 0, 1.02], HL: [.27, 0, -.62], HR: [-.27, 0, -.62] }) },
  lie: { hipY: .43, chestY: .50, arch: .0, tailP: -.1, tailC: .1, tailY: .2, tailYC: .5, ...legs({ FL: [.21, 0, 1.02], FR: [-.21, 0, 1.02], HL: [.42, 0, -.22, -.95], HR: [-.42, 0, -.22, -.95] }) },
  splat: { hipY: .36, chestY: .47, arch: -.06, z: .05, tailP: -.1, tailC: .1, ...legs({ FL: [.30, 0, 1.00], FR: [-.30, 0, 1.00], HL: [.40, .02, -1.42, 1.35], HR: [-.40, .02, -1.42, 1.35] }) },
  curl: { hipY: .43, chestY: .46, roll: .55, bendY: 1.75, arch: .5, headFree: 1, headP: -.62, headY: .80, headR: .30, neckP: -.4, tailP: -.1, tailC: 0, tailY: -.9, tailYC: -2.6, tailW: .02, lidL: 0, lidR: 0,
    ...legs({ FL: [.20, .78, .72, .6, 0, 1], FR: [-.12, .74, .74, .6, 0, 1], HL: [.24, .72, -.22, .4, 0, 1], HR: [-.10, .72, -.20, .4, 0, 1] }) },
  back: { hipY: .46, chestY: .48, roll: PI * .94, arch: .30, headFree: 1, headP: -.35, tailP: -.6, tailC: .5,
    ...legs({ FL: [.24, .66, .60, 1.0, 0, 1], FR: [-.24, .66, .60, 1.0, 0, 1], HL: [.38, .55, -.44, .7, 0, 1], HR: [-.38, .55, -.44, .7, 0, 1] }) },
  tall: { hipY: 1.02, chestY: 1.96, z: .30, arch: .05, tailP: -.4, tailC: 1.0, ...legs({ HL: [.27, 0, -.22, -.2], HR: [-.27, 0, -.22, -.2], FL: [.18, 1.93, .62, .7, 0, 0], FR: [-.18, 1.93, .62, .7, 0, 0] }) },
  // sitting pretty: the weight on the rump, front paws tucked against the chest
  pretty: { hipY: .50, chestY: 1.42, z: -.08, arch: .10, tailP: -.35, tailC: .2, ...legs({ FL: [.17, 1.12, .42, .9, 0, 0], FR: [-.17, 1.12, .42, .9, 0, 0], HL: [.38, 0, -.10, -.95], HR: [-.38, 0, -.10, -.95] }) },
};
export const pose = n => ({ ...REST, ...POSE[n] });
const base = (rig, n, o) => rig.set({ ...REST, ...POSE[n], ...o });
const L = (s, o) => { const r = {}; for (const k in o) r[s + k] = o[k]; return r; };
const low = n => n === 'splat' ? 'splat' : n === 'lie' ? 'lie' : null;

export const ACTIONS = {
  stand: { label: 'Stand', idle: true, run: a => { base(a.rig, 'stand'); return a.t > (a.dur ??= 3 + random() * 3); } },
  sit: { label: 'Sit', idle: true, look: 1, run: a => { base(a.rig, 'sit', { headR: .10 * sin(a.t * .5), x: .03 * a.side, roll: .04 * a.side }); return a.t > (a.dur ??= 6 + random() * 6); } },
  lie: { label: 'Lie down', idle: true, look: 1, run: a => { base(a.rig, 'lie', { lidL: .72, lidR: .72 }); return a.t > (a.dur ??= 8 + random() * 6); } },
  splat: { label: 'Sploot', idle: true, look: .7, run: a => { base(a.rig, 'splat', { lidL: .62 + .15 * sin(a.t * .4), lidR: .62 + .15 * sin(a.t * .4) }); return a.t > (a.dur ??= 10 + random() * 6); } },
  sleep: { label: 'Sleep', idle: true, look: 0, run: a => { base(a.rig, a.t < 1.1 ? 'lie' : 'curl', a.t < 1.1 ? { lidL: .3, lidR: .3 } : {}); a.rig.breathRate = .55; if (a.t > 6 && sin(a.t * .7) > .93) { a.rig.twL = max(a.rig.twL, .5 + .5 * sin(a.t * 19)); a.rig.t.FLz += .05 * sin(a.t * 21); a.rig.t.FRz -= .05 * sin(a.t * 21); if (!a.mem.d) { a.mem.d = 1; if (random() < .5) a.mind.say('huff'); } } else a.mem.d = 0; return a.t > (a.dur ??= 26); } }, // running in a dream

  bow: { label: 'Play bow', look: 1, run: a => { const t = a.t, D = a.dur ??= 3.4, k = ss(.05, .35, t) * ss(D, D - .45, t), w = sin(t * 9) * bump(t, .5, 2.6, .4); if (a.first) a.mind.happy(1); if (t > 1.1 && !a.mem.b) { a.mem.b = 1; a.mind.say('yip'); } const s = pose('stand'), b = pose('bow'), o = {}; for (const q in b) o[q] = s[q] + (b[q] - s[q]) * k; a.rig.set({ ...o, x: .06 * w, yaw: .05 * w, jaw: .55 * bump(t, 1.08, 1.32, .08), earB: -.2 * k, lidL: .95, lidR: .95 }); return t > D; } },

  stretch: { label: 'Stretch', look: 0, run: a => {
    const t = a.t; // front down, then hind legs one at a time
    if (t < 3.1) { const k = ss(0, 1.3, t) * ss(3.1, 2.5, t); base(a.rig, 'stand', { hipY: 1.12 + .08 * k, chestY: 1.17 - .64 * k, arch: -.34 * k, z: -.25 * k, headP: .45 * k, neckP: .2 * k, tailP: .35 + .5 * k, tailC: .9 + .5 * k, lidL: .86 - .84 * k, lidR: .86 - .84 * k, earB: .7 * k, jaw: .8 * bump(t, 1.2, 2.6, .4), tongue: .6 * bump(t, 1.4, 2.4, .3), ...L('FL', { z: .56 + .50 * k, p: 0 }), ...L('FR', { z: .56 + .50 * k }) }); }
    else { const u = t - 3.1, k = bump(u, 0, 2.6, .8), s = a.side > 0 ? 'HL' : 'HR'; base(a.rig, 'stand', { z: .28 * k, hipY: 1.12 - .06 * k, chestY: 1.17 + .08 * k, arch: -.32 * k, headP: .3 * k, lidL: .86 - .5 * k, lidR: .86 - .5 * k, ...L(s, { z: -.64 - .62 * k, y: .10 * k + .06 * k * sin(u * 26), p: .9 * k, g: k > .3 ? 0 : 1 }) }); }
    return t > 6; } },

  roll: { label: 'Belly rub', look: .35, run: a => {
    const t = a.t, D = a.dur ??= 9, s = a.side;
    if (t < .9) base(a.rig, 'lie');
    else if (t < D - 1.3) {
      const w = sin((t - .9) * 2.3) * ss(1.6, 2.4, t), pw = (o) => sin(t * 5 + o) * .06, kick = a.mind.petting ? .10 * sin(t * 24) : 0; if (t > 2) a.mind.happy(.7);
      base(a.rig, 'back', { roll: s * (PI * .94 + w * .30), bendY: w * .45, twist: -w * .3, x: -s * .55 * ss(.9, 2, t), headR: w * .3, headY: w * .3, lidL: .7 + .2 * w, lidR: .7 + .2 * w, earB: .25,
        FLy: .66 + pw(0), FRy: .66 + pw(2), HLy: .52 + pw(4) + kick, HRy: .52 + pw(1), FLz: .60 + pw(1), FRz: .60 - pw(1), HLz: -.42 + pw(3) - kick, HRz: -.42 - pw(3), jaw: .30 * ss(2, 3, t), tongue: .7 * ss(2, 3, t) });
    } else base(a.rig, 'lie', { x: -s * .55 });
    return t > D; } },

  paw: { label: 'Shake hands', look: 1, run: a => { // one paw held out, a little up and down
    const t = a.t, D = a.dur ??= 3.8, k = a.side, on = ss(.45, .8, t) * ss(D, D - .5, t), w = sin(t * 8) * bump(t, 1, D - .7, .3);
    base(a.rig, 'sit', { roll: -.07 * k * on, x: -.05 * k * on, headR: .16 * k * on, ...(on > .05 ? L(k > 0 ? 'FL' : 'FR', { g: 0, x: .20 * k, y: .30 + .62 * on + .10 * w, z: .55 + .50 * on, p: -.15 - .5 * on }) : {}) }); return t > D; } },

  five: { label: 'High five', look: 1, run: a => {
    const t = a.t, D = a.dur ??= 2.6, k = a.side, s = k > 0 ? 'FL' : 'FR', on = ss(.35, .6, t) * ss(D, D - .6, t), hit = bump(t, .95, 1.45, .14); for (const q of 'xyzp') a.rig.rate[s + q] = 24; if (hit > .8 && !a.mem.h) { a.mem.h = 1; a.mind.say('tap'); a.mind.happy(1); }
    base(a.rig, 'sit', { chestY: 1.10 + .10 * on, roll: -.06 * k * on, headP: .1 * on, earB: -.2 * on, jaw: .3 * on, tongue: .5 * on, ...(on > .05 ? L(s, { g: 0, x: .34 * k, y: .4 + 1.10 * on, z: .55 + .28 * on + .30 * hit, p: -1.2 * on }) : {}) }); return t > D; } },

  spin: { label: 'Spin', look: 0, move: true, run: a => { const D = a.dur ??= 2.3, u = min(1, a.t / D), on = bump(a.t, 0, D, .35), k = a.side; a.h0 ??= a.rig.heading; a.mind.happy(1); a.mind.gait('trot', 1.1 * on + .05); a.rig.heading = a.h0 + k * 4 * PI * ss(0, 1, u); a.rig.set({ bendY: k * .85 * on, headY: k * .5 * on, tailY: 0, jaw: .3, tongue: .5 }); return a.t > D + .15; } },

  bark: { label: 'Speak', look: 1, run: a => { const t = a.t; if (a.first) { a.n = 1 + (random() * 2.4 | 0); a.mind.voice?.bark(a.n); } let k = 0; for (let i = 0; i < a.n; i++) k = max(k, bump(t, .02 + i * .23, .19 + i * .23, .06)); a.rig.rate.headP = a.rig.rate.jaw = 30; const p = a.mem.p ??= ['sit', 'lie', 'splat'].includes(a.from) ? a.from : 'stand'; base(a.rig, p, { jaw: .75 * k, headP: .20 * k, neckF: .06 * k, chestY: pose(p).chestY + .05 * k, earB: .3 * k }); return t > .9 + a.n * .23; } },

  howl: { label: 'Howl', look: 0, run: a => { const t = a.t, k = bump(t, .3, 3.4, .5); if (t > .7 && !a.mem.h) { a.mem.h = 1; a.mind.say('howl'); } base(a.rig, 'sit', { headP: 1.05 * k, neckP: .25 * k, jaw: (.34 + .05 * sin(t * 5)) * bump(t, .7, 3.1, .3), earB: .5 * k, lidL: .86 - .80 * k, lidR: .86 - .80 * k, chestY: 1.10 + .06 * k }); return t > 3.9; } },

  beg: { label: 'Sit pretty', look: 1, run: a => { const t = a.t, D = a.dur ??= 4.2, on = t > .5 && t < D - .6, w = sin(t * 7) * .06; if (on && !a.mem.w) { a.mem.w = 1; a.mind.say('whine'); } base(a.rig, on ? 'pretty' : 'sit', on ? { FLy: 1.12 + w, FRy: 1.12 - w, x: .02 * sin(t * 3), roll: .03 * sin(t * 2.3), lidL: 1, lidR: 1 } : {}); return t > D; } },

  dead: { label: 'Play dead', look: 0, run: a => { const t = a.t, D = a.dur ??= 6, s = a.side; if (t < .7) base(a.rig, 'lie', { headP: .3, lidL: 1, lidR: 1 }); else if (t < D - .9) { const pk = bump(t, D - 2.6, D - 1.7, .2); a.rig.wagT = pk * .5; base(a.rig, 'back', { roll: s * PI * .56, x: -s * .35 * ss(.7, 1.6, t), headP: 0, headR: 0, tailP: -.2, tailC: 0, tongue: .85, jaw: .22, lidL: s < 0 ? pk : 0, lidR: s > 0 ? pk : 0, FLz: .78, FRz: .74, HLz: -.70, HRz: -.66, FLp: .5, FRp: .5 }); } else base(a.rig, 'lie', { x: -s * .35 }); return t > D; } }, // one eye checks whether it worked

  tilt: { label: 'Tilt head', look: 1, run: a => { const t = a.t, D = a.dur ??= 4.4, k = a.side * (t < D * .5 ? 1 : -1), on = ss(.1, .4, t) * ss(D, D - .4, t); if (a.first) a.mind.say('whine'); base(a.rig, a.mem.p ??= low(a.from) ?? (a.from === 'stand' ? 'stand' : 'sit'), { headR: .50 * k * on, headY: .08 * k * on, earB: -.4 * on, lidL: 1, lidR: 1 }); return t > D; } },

  dig: { label: 'Dig', look: 0, run: a => {
    const t = a.t, D = a.dur ??= 5, on = ss(.2, .7, t) * ss(D, D - .5, t), f = t * 17, o = {}; for (const s of ['FL', 'FR']) for (const q of 'yz') a.rig.rate[s + q] = 32;
    if (on > .3) for (const [s, k, ph] of [['FL', 1, 0], ['FR', -1, PI]]) Object.assign(o, L(s, { g: 0, x: .17 * k, y: .10 + .18 * max(0, sin(f + ph)), z: .78 + .24 * cos(f + ph), p: .5 * max(0, sin(f + ph)) }));
    if (on > .3 && (a.mem.n ??= 0) < t - .37) { a.mem.n = t; if (random() < .45) a.mind.say('huff'); }
    base(a.rig, 'stand', { hipY: 1.14, chestY: 1.17 - .40 * on, z: -.10 * on, headP: (-.50 + .04 * sin(f)) * on, neckP: -.5 * on, headY: .12 * sin(t * 2) * on, tailP: .75, twist: .06 * sin(f) * on, earB: .1, ...o }); return t > D; } },

  scratch: { label: 'Scratch ear', look: 0, run: a => {
    const t = a.t, D = a.dur ??= 4.6, k = a.side, s = k > 0 ? 'L' : 'R', on = ss(.6, 1.1, t) * ss(D, D - .6, t), f = sin(t * 34);
    base(a.rig, 'sit', { bendY: k * .5 * on, chestY: 1.10 - .16 * on, headR: k * .75 * on, headP: -.15 * on, headY: k * .30 * on, lidL: .86 - .75 * on, lidR: .86 - .75 * on, earB: .4 * on, ...(on > .3 ? L('H' + s, { g: 0, x: k * (.42 + .03 * f), y: .92 + .10 * f, z: .34, p: .1 }) : {}) });
    a.rig.rate[`H${s}y`] = on > .3 ? 34 : undefined; return t > D && !(a.rig.rate[`H${s}y`] = undefined); } },

  shake: { label: 'Shake off', look: 0, run: a => {
    const t = a.t, e = bump(t, .3, 1.7, .4), w = sin(t * 31), w2 = sin(t * 31 - 1.3), w3 = sin(t * 31 - 2.6); for (const q of ['headR', 'roll', 'twist', 'earL', 'earR']) a.rig.rate[q] = t > 2.0 ? undefined : 38;
    base(a.rig, 'stand', { headR: .62 * w * e, twist: .30 * w2 * e, roll: .13 * w3 * e, lidL: .86 - .8 * e, lidR: .86 - .8 * e, earL: w2 * e, earR: -w2 * e, tailW: .10 + .4 * e, tailF: 1.6 + 14 * e, fluff: .30 * ss(.4, 1.4, t), headP: -.1 * e }); return t > 2.4; } },

  yawn: { label: 'Yawn', look: .3, run: a => {
    const t = a.t, k = ss(.4, 1.3, t) * ss(2.9, 2.3, t); if (t > 1.2 && !a.mem.w) { a.mem.w = 1; a.mind.say('whine'); } base(a.rig, a.mem.p ??= low(a.from) ? 'lie' : 'sit', { jaw: 1 * k, tongue: .8 * k, headP: .38 * k, lidL: .86 - .86 * k, lidR: .86 - .86 * k, earB: .75 * k }); return t > 3.6; } },

  jump: { label: 'Jump for joy', look: 1, run: a => { // bounces on the spot with the front end leading, ears flying
    const t = a.t, N = a.n ??= 4, P = .56, i = Math.floor((t - .25) / P), u = t < .25 ? 0 : ((t - .25) / P) % 1, air = t > .25 && i < N ? max(0, sin(PI * min(1, u / .72))) : 0, dip = t < .25 ? ss(0, .25, t) : i < N ? ss(.70, .88, u) : ss(.35, 0, t - .25 - N * P); a.mind.happy(1); if (i >= 0 && i < N && i % 2 === 0 && a.mem.i !== i) { a.mem.i = i; a.mind.say('yip'); }
    a.rig.rate.jump = 40; a.rig.rate.chestY = a.rig.rate.hipY = 20; base(a.rig, 'stand', { jump: .55 * air, chestY: 1.17 + .26 * air - .16 * dip, hipY: 1.10 - .12 * dip, headP: .10 * air, FLz: .56 + .10 * air, FRz: .56 + .10 * air, FLp: .6 * air, FRp: .6 * air, HLp: .3 * air, HRp: .3 * air, jaw: .35, tongue: .6, lidL: .95, lidR: .95, yaw: .10 * a.side * sin(t * 5) }); return t > .75 + N * P; } },

  pounce: { label: 'Leap at it', look: 1, run: a => {
    const { t, rig, mind } = a, T = .42, F = .44; // front down like a play bow, then a bouncy leap that lands on both front paws
    if (t < T) { const k = ss(0, .25, t); base(rig, 'stand', { chestY: 1.17 - .42 * k, FLz: .56 + .30 * k, FRz: .56 + .30 * k, z: -.10 * k, headP: .1, tailP: .6, lidL: 1, lidR: 1, jaw: .3 }); mind.happy(1); rig.pupilT = 1; mind.face(6); a.mem.hit = false; }
    else { const u = (t - T) / F; if (a.mem.d === undefined) { a.mem.d = min(2.4, max(.9, mind.toyDist() - .8)); a.mem.h = min(1.1, max(.45, mind.toyHigh() * .6)); }
      if (u < 1) { mind.slide(a.mem.d / F * a.dt); const o = legs({ FL: [.18, .85, 1.12, .2, 0, 1], FR: [-.18, .85, 1.12, .2, 0, 1], HL: [.25, .62, -1.15, .5, 0, 1], HR: [-.25, .62, -1.15, .5, 0, 1] }); base(rig, 'stand', { ...o, jump: a.mem.h * 4 * u * (1 - u), hipY: 1.0, chestY: 1.35 - .5 * u, lidL: 1, lidR: 1, jaw: .4 }); if (u > .45 && !a.mem.hit) a.mem.hit = mind.hitToy(1.4); }
      else { const e = t - T - F; base(rig, 'stand', { chestY: 1.17 - .45 * ss(.7, .1, e), headP: -.25 * ss(.7, .1, e), FLz: .80, FRz: .80, lidL: 1, lidR: 1, jaw: .3 }); if (e > .05 && !a.mem.hit) a.mem.hit = mind.hitToy(1.3) || 1; } }
    return t > T + F + .9; } },

  chomp: { label: 'Snap', look: 1, run: a => { // lunge at the rope and close the mouth on it
    const { t, rig, mind } = a, h = mind.toyHigh(), p = a.mem.p ??= h > 2.15 ? 'tall' : 'stand', s = pose(p), lunge = ss(.18, .40, t) * ss(.85, .60, t), dy = p === 'tall' ? 0 : max(-.45, min(.20, (h - 1.55) * .5)); rig.rate.jaw = rig.rate.neckF = 28; rig.rate.chestY = rig.rate.z = 14;
    rig.set({ ...s, z: s.z + .22 * lunge, neckF: .14 * lunge, chestY: s.chestY + dy * ss(0, .3, t), hipY: s.hipY - .10 * lunge, neckP: min(0, dy) * .8, jaw: t < .42 ? .85 * ss(.05, .25, t) : .85 * ss(.52, .44, t), earB: .15, lidL: 1, lidR: 1, tailP: .6 }); rig.pupilT = 1; mind.happy(1); mind.face(5);
    if (t > .24 && t < .6 && !a.mem.hit && mind.hitToy(p === 'tall' ? .95 : .75, true)) a.mem.hit = 1; return t > .95; } },

  tug: { label: 'Tug', look: .3, run: a => { // legs braced, leaning back, shaking its head
    const { t, rig, mind } = a, y = mind.toy, D = a.dur ??= 2.4 + random() * 1.6; if (!mind.toyOn || !y.grab) return true; const w = sin(t * 13) * bump(t, .25, D, .3), pull = ss(0, .5, t) * (.8 + .2 * sin(t * 4)); if ((a.mem.g ??= -.2) < t) { a.mem.g = t + 1.3; mind.say('growl'); }
    y.grab = () => rig.headPoint(...mind.MOUTH); rig.rate.headY = rig.rate.headR = 24; base(rig, 'stand', { z: -.22 * pull, hipY: 1.10 - .22 * pull, chestY: 1.17 - .22 * pull, FLz: .82, FRz: .82, headY: .42 * w, headR: .30 * w, headP: .05, jaw: .16, neckF: .08, earB: .5, tailP: .6, lidL: .75, lidR: .75 }); mind.happy(1); mind.slide(-.25 * a.dt * pull);
    if (t > D) { y.grab = null; y.cool = .8; mind.play = max(.1, mind.play - .02); return true; } return false; }, end: a => { if (a.mind.toy) a.mind.toy.grab = null; } },

  chase: { label: 'Chase tail', look: 0, move: true, run: a => { const t = a.t, D = a.dur ??= 4.2, k = a.side, on = ss(.1, .6, t) * ss(D, D - .5, t); a.mind.gait('trot', .8 * on + .01); a.rig.heading += k * a.dt * 5.4 * on; a.mind.slide(.75 * a.dt * on); a.rig.set({ bendY: k * 1.10 * on, headFree: on, headY: k * .75 * on, headP: -.1 * on, jaw: .3 * on, tailP: .1, tailC: 0, tailY: -k * 1.0 * on, tailYC: -k * 1.2 * on, lidL: 1, lidR: 1 }); return t > D; } },

  kiss: { label: 'Give kisses', look: 1, run: a => { const t = a.t, D = a.dur ??= 4.6, on = ss(.2, .7, t) * ss(D, D - .6, t), c = max(0, sin(t * 8.5)); a.mind.happy(1); base(a.rig, 'stand', { headR: .22 * sin(t * 1.9) * on, headP: (.14 + .16 * c) * on, chestY: 1.17 + .08 * on, neckF: .12 * on, jaw: (.16 + .14 * c) * on, tongue: 1.15 * c * on, lidL: .86 - .45 * on, lidR: .86 - .45 * on, tailP: .6, earB: .35 * on, x: .06 * sin(t * 2.4) * on }); return t > D; } },

  sniff: { label: 'Sniff', look: 0, run: a => { const t = a.t, D = a.dur ??= 4, on = ss(0, .7, t) * ss(D, D - .6, t), c = sin(t * 15); if (on > .8 && (a.mem.n ??= 0) < t - .42) { a.mem.n = t; a.mind.say('huff'); } base(a.rig, 'stand', { chestY: 1.17 - .30 * on, headP: (-.60 + .02 * c) * on, neckP: -.75 * on, neckF: .08 * on, headY: .40 * sin(t * 1.3) * on, FLz: .56 + .08 * on, tailP: .5, earB: -.1 }); return t > D; } },

  hop: { label: 'Zoomies', look: 0, move: true, run: a => a.mind.zoom(a) },
  walk: { label: 'Walk', look: .5, move: true, run: a => a.mind.stroll(a) },
};
