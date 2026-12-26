// Builds a puppy: one skinned skin mesh, up to 210,000 strands of fur, ears that hang or stand, eyes with lids, whiskers, tongue and teeth.
import * as THREE from 'three';
import { JOINTS, BONES, B, TAIL_END, JAW_OPEN } from './skeleton.js';
import { ell, cone, dist, smin, mesh } from './sdf.js';
import { furMaterial, skinMaterial, eyeMaterial, lidMaterial, depthMaterial } from './fur.js';

const { sin, cos, abs, min, max, sqrt, hypot, exp, PI } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const LK = .085; function lock(x, y, z) { // the nearest of a set of scattered points: the middle of a lock of fur
  const a = Math.floor(x / LK - .5), b = Math.floor(y / LK - .5), c = Math.floor(z / LK - .5); let m = 9, r = null;
  for (let i = a; i < a + 2; i++) for (let j = b; j < b + 2; j++) for (let k = c; k < c + 2; k++) { const X = (i + hash(i, j, k)) * LK, Y = (j + hash(i + 71, j, k)) * LK, Z = (k + hash(i, j + 71, k)) * LK, d = (X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2; if (d < m) { m = d; r = [X, Y, Z]; } }
  return r;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); x -= i; y -= j; z -= k;
  x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
  const l = (a, b, c) => mix(mix(hash(a, b, c), hash(a + 1, b, c), x), mix(hash(a, b + 1, c), hash(a + 1, b + 1, c), x), y);
  return mix(l(i, j, k), l(i, j, k + 1), z);
}
const lin = c => c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);

export const EYE = { x: .158, y: 1.712, z: 1.292, r: .096 };
export const MOUTH = [0, 1.50, 1.61]; // between the front teeth

/* ---------- shape ---------- */
function solid(o) {
  const G = [], g = (k, ...prims) => G.push({ k, prims });
  const f = o.face ?? 1, m = o.muzzle ?? 1;
  g(.16,
    ell('pelvis', [0, 1.07, -.66], [.30, .32, .32]), ell('spine1', [0, 1.05, -.32], [.32, .33, .38]),
    ell('spine2', [0, 1.02, .05], [.34, .36, .40]), ell('chest', [0, 1.03, .40], [.32, .38, .35]),
    cone('neck', [0, 1.20, .48], [0, 1.47, .86], .32, .27));
  g(.10,
    ell('head', [0, 1.70, 1.05], [.375 * f, .345, .37]),
    ell('head', [.18, 1.565, 1.12], [.19 * f, .17, .21]), ell('head', [-.18, 1.565, 1.12], [.19 * f, .17, .21]),
    ell('head', [.09, 1.83, 1.19], [.17, .17, .2]), ell('head', [-.09, 1.83, 1.19], [.17, .17, .2]),
    cone('head', [0, 1.640, 1.28], [0, 1.610, 1.520], .150 * m, .122 * m), // the bridge of the nose
    ell('head', [.078 * m, 1.550, 1.465], [.108 * m, .092, .155], { kk: .035 }), ell('head', [-.078 * m, 1.550, 1.465], [.108 * m, .092, .155], { kk: .035 }));
  const jr = (y, z) => { const c = cos(JAW_OPEN), s = sin(JAW_OPEN), J = JOINTS.jaw; y -= J[1]; z -= J[2]; return [0, J[1] + c * y - s * z, J[2] + s * y + c * z]; };
  g(.05, cone('jaw', jr(1.45, 1.17), jr(1.450, 1.400), .130, .074), ell('jaw', jr(1.450, 1.460), [.080, .046, .078], { rx: JAW_OPEN }));
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const p = [];
    p.push(cone('hum' + s, [.165 * k, 1.08, .45], [.215 * k, .68, .37], .21, .158), cone('rad' + s, [.22 * k, .67, .365], [.205 * k, .26, .465], .155, .128),
      cone('paw' + s, [.21 * k, .2, .48], [.21 * k, .118, .56], .124, .116));
    [[-.080, .635], [-.029, .685], [.029, .685], [.080, .635]].forEach(([x, z]) => p.push(ell('paw' + s, [.21 * k + x, .080, z], [.043, .068, .070], { kk: .03 })));
    g(.09, ...p);
    const h = [];
    h.push(cone('fem' + s, [.165 * k, 1.0, -.60], [.245 * k, .69, -.40], .235, .15), cone('tib' + s, [.25 * k, .67, -.38], [.23 * k, .35, -.77], .17, .108),
      cone('met' + s, [.23 * k, .33, -.79], [.23 * k, .13, -.66], .100, .094), cone('toe' + s, [.23 * k, .105, -.64], [.23 * k, .098, -.56], .090, .096));
    [[-.074, -.480], [-.027, -.435], [.027, -.435], [.074, -.480]].forEach(([x, z]) => h.push(ell('toe' + s, [.23 * k + x, .076, z], [.041, .063, .066], { kk: .03 })));
    g(.09, ...h);
  }
  const t = [], T = i => i < 8 ? JOINTS['tail' + i] : TAIL_END;
  for (let i = 0; i < 8; i++) t.push(cone('tail' + i, T(i), T(i + 1), .100 - i * .007, .093 - i * .007));
  g(.05, ...t);
  for (const q of G) { // bounding balls, to skip far groups
    let lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const p of q.prims) for (const [c, r] of p.t ? [[p.a, p.ra], [p.b, p.rb]] : [[p.c, max(...p.r)]]) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], c[i] - r); hi[i] = max(hi[i], c[i] + r); }
    q.c = lo.map((v, i) => (v + hi[i]) / 2); q.R = hypot(...hi.map((v, i) => (v - lo[i]) / 2));
  }
  const E2 = EYE.r * 1.03;
  const field = (x, y, z) => {
    let d = 9;
    for (const q of G) {
      const far = hypot(x - q.c[0], y - q.c[1], z - q.c[2]) - q.R; if (far > d + .1 && far > .05) { continue; }
      let e = 9; for (const p of q.prims) { const v = dist(p, x, y, z); e = e > 8 ? v : smin(e, v, p.kk ?? q.k); }
      d = d > 8 ? e : smin(d, e, .07);
    }
    if (z > 1.1 && y > 1.4) { const e = hypot(abs(x) - EYE.x, y - EYE.y, z - EYE.z) - E2; d = max(d, -e); }
    return d;
  };
  return { field, prims: G.flatMap(q => q.prims) };
}

function weights(prims, x, y, z) {
  const best = new Map();
  for (const p of prims) { const d = dist(p, x, y, z), i = B[p.bone]; if (!(best.get(i) <= d)) best.set(i, d); }
  const a = [...best].sort((u, v) => u[1] - v[1]).slice(0, 4), m = a[0][1], k = y > 1.35 && z > 1 ? .018 : .045;
  let s = 0; const w = a.map(([, d]) => { const e = exp(-(d - m) / k); s += e; return e; });
  return [a.map(q => q[0]), w.map(v => v / s)];
}

/* ---------- fur length, lie and colour ---------- */
const NOSE = [0, 1.63, 1.63];
function fur(bone, p, n, o) { // [length, lie direction]
  const [x, y, z] = p, F = o.fluff;
  if (bone === 'head' || bone === 'jaw') {
    const r = hypot(x, y - NOSE[1], z - NOSE[2]);
    let L = mix(.016, .040, ss(.10, .36, r)); L = mix(L, .10 * F, ss(.38, .62, r));
    L += .12 * (o.cheek ?? 0) * ss(.22, .34, abs(x)) * ss(1.78, 1.58, y);
    if (bone === 'jaw') L = mix(.030, .10 * F, ss(1.42, 1.2, z));
    const e = hypot(abs(x) - EYE.x, y - EYE.y, z - EYE.z); L *= mix(.5, 1, ss(.10, .20, e));
    return [L, [x * 1.1, y - NOSE[1] + (bone === 'jaw' ? -.2 : 0), z - NOSE[2] - .02]];
  }
  if (bone === 'neck') { const fr = ss(-.35, .45, n[2] - n[1] * .4); return [mix(.19, .25, fr) * F, [n[0] * .75 * fr, mix(-.45, -.62, fr), mix(-1, .12, fr)]]; }
  if (bone[0] === 't' && bone[1] === 'a') return [mix(.15, .24, clamp((-z - .9) / .7)) * F * o.tail, [n[0] * .35, n[1] * .35, -1]];
  const s = bone.slice(0, 3);
  if (s === 'hum') return [.15 * F, [0, -1, -.2]];
  if (s === 'rad') return [mix(.060, .14 * F, ss(.30, .65, y)), [0, -1, -.1]];
  if (s === 'paw' || s === 'toe') return [y < .05 && n[1] < -.4 ? .012 : .035, [0, -.5, .8]];
  if (s === 'met') return [.05, [0, -1, .3]];
  if (s === 'fem') return [.18 * F, [0, -.8, -.6]];
  if (s === 'tib') return [mix(.06, .13 * F, ss(.45, .65, y)), [0, -1, -.3]];
  const belly = ss(-.2, -.8, n[1]), front = ss(.45, .7, z) * ss(1.3, 1.1, y);
  return [(.23 + .05 * belly + .06 * front * ss(.8, 1, y)) * F, [mix(n[0] * .1, x * 2.6, front), mix(-.35, -.62, front), mix(-1, .05, front)]];
}

const C = {
  golden: {
    name: 'Biscuit', kind: 'a golden retriever puppy with cream feathering and dark brown eyes', pattern: 'golden', ears: 'hang', earLen: 1, earCol: [.74, .51, .29], under: .9, tuft: [.95, .84, .66], lip: [.10, .07, .07], fluff: 1.05, tail: 1.05, face: 1.02, muzzle: 1.04, eye: [[.40, .20, .07], [.20, .09, .03]], lid: [.09, .06, .05], nose: [.10, .08, .085], pad: [.20, .15, .15],
    base: [.86, .64, .37], light: [.95, .81, .58], dark: [.72, .47, .24], white: [.97, .90, .77], inner: [.86, .62, .52],
  },
  beagle: {
    name: 'Waffles', kind: 'a tricolor beagle puppy with long velvet ears and hazel eyes', pattern: 'beagle', ears: 'hang', earLen: 1.22, earCol: [.54, .33, .19], under: .35, tuft: [.80, .60, .42], lip: [.12, .08, .08], fluff: .56, tail: .62, face: .98, muzzle: .98, eye: [[.46, .25, .08], [.24, .11, .03]], lid: [.09, .06, .05], nose: [.10, .08, .085], pad: [.26, .19, .19],
    base: [.68, .43, .25], light: [.78, .56, .37], dark: [.115, .095, .09], white: [.965, .95, .92], inner: [.84, .58, .50],
  },
  cavalier: {
    name: 'Charlie', kind: 'a Cavalier King Charles spaniel puppy, chestnut and white, with long silky ears and big dark eyes', pattern: 'blenheim', ears: 'hang', earLen: 1.22, earWide: 1.22, earFur: 2.3, earCol: [.56, .29, .14], under: .5, tuft: [.80, .58, .40], lip: [.10, .07, .07], fluff: 1.0, tail: 1.45, face: 1.0, muzzle: .90, eye: [[.30, .14, .05], [.14, .06, .02]], lid: [.07, .045, .04], nose: [.075, .06, .065], pad: [.24, .17, .17],
    base: [.66, .36, .18], light: [.75, .46, .26], dark: [.52, .26, .12], white: [.975, .96, .93], inner: [.84, .60, .52],
  },
  husky: {
    name: 'Koda', kind: 'a fluffy husky puppy with a white mask and ice-blue eyes', pattern: 'husky', ears: 'stand', cheek: 1, curl: 2.6, under: .55, tuft: [.92, .90, .87], lip: [.08, .06, .07], fluff: 1.22, tail: 1.55, face: 1.05, muzzle: .94, eye: [[.42, .70, .95], [.62, .84, .98]], lid: [.06, .05, .055], nose: [.09, .075, .085], pad: [.24, .19, .20],
    base: [.36, .36, .385], light: [.55, .555, .58], dark: [.16, .16, .175], white: [.965, .965, .96], inner: [.80, .60, .57],
  },
  labrador: {
    name: 'Pepper', kind: 'a shiny black labrador puppy with amber-brown eyes', pattern: 'solid', ears: 'hang', earLen: .92, earCol: [.105, .095, .10], under: .30, tuft: [.24, .22, .22], lip: [.05, .04, .045], fluff: .66, tail: .60, face: 1.02, muzzle: 1.10, eye: [[.55, .29, .08], [.30, .14, .03]], lid: [.04, .035, .04], nose: [.075, .065, .07], pad: [.17, .14, .145],
    gloss: 1, base: [.14, .13, .135], light: [.215, .20, .205], dark: [.085, .08, .085], white: [.19, .175, .18], inner: [.34, .24, .24],
  },
};
export const COATS = C;
function paint(kind, bone, p, n, rnd) {
  const c = C[kind], [x, y, z] = p, ax = abs(x), w = (noise(x * 7 + 5, y * 7, z * 7) - .5), s = bone.slice(0, 3);
  const head = bone === 'head' || bone === 'jaw', leg = ['hum', 'rad', 'paw', 'fem', 'tib', 'met', 'toe'].includes(s), up = n[1] + w * .5;
  let col = mix3(c.base, c.light, clamp(.25 + w * .8 + ss(.1, -.9, n[1]) * .8)), d = 0, wh = 0;
  const brow = hypot((ax - .115) / .062, (y - 1.862) / .036), snout = ss(.30, .20, hypot(x * .9, (y - 1.57) * 1.1, max(0, 1.44 - z)) + w * .05); // the two dots over the eyes; the muzzle
  if (c.pattern === 'golden') {
    if (head) { wh = max(snout * .55, bone === 'jaw' ? .6 : 0, ss(1.9, .6, brow) * .30); d = ss(.10, .02, ax) * ss(1.70, 1.82, y) * .22; }
    else if (s === 'tai') wh = ss(.2, -.7, n[1]) * .7; else if (leg) wh = ss(.7, .1, y) * .45 + ss(0, -1, n[2]) * .35;
    else { wh = max(ss(-.1, -.8, n[1]) * .8, ss(.42, .68, z) * ss(1.36, 1.1, y) * .6); d = ss(.5, 1, n[1]) * .30; }
  } else if (c.pattern === 'beagle') {
    if (head) { wh = max(snout, bone === 'jaw' ? 1 : 0, ss(.062, .030, ax + w * .03 - .03 * ss(1.80, 1.66, y)) * ss(2.02, 1.92, y) * ss(1.1, 1.2, z)); }
    else if (s === 'tai') { d = ss(-1.66, -1.54, z + w * .06); wh = 1 - d; }
    else if (leg) { wh = ss(.90, .78, y + w * .14); d = ss(1.00, 1.12, y + w * .16) * ss(.72, .52, z + w * .1); }
    else { d = ss(1.00, 1.10, y + w * .16) * ss(.72, .52, z + w * .1); wh = max(ss(.92, .84, y + w * .14), ss(.40, .55, n[2]) * ss(.36, .24, ax + w * .1) * ss(.50, .62, z), bone === 'neck' ? ss(.05, -.30, n[1] - n[2] * .5 + w * .4) : 0); d *= 1 - wh; }
  } else if (c.pattern === 'blenheim') { // chestnut patches on pearly white, and the spot on the crown
    const spot = ss(1.15, .8, hypot(x / .062, (z - 1.24) / .085) + w * .25) * ss(1.80, 1.90, y), patch = ss(.50, .56, noise(x * 2.1 + 3.3, y * 1.7 + 1, z * 2.3 + 6.4) + w * .10);
    if (head) { const blaze = ss(.030, .0, ax + w * .03 - .045 - .075 * ss(1.86, 2.02, y)) * ss(.70, .82, z); wh = max(snout, bone === 'jaw' ? 1 : 0, blaze * (1 - spot)); d = spot * .4; }
    else if (s === 'tai') { wh = ss(-1.10, -1.30, z + w * .1); }
    else if (leg) { wh = max(ss(.95, .80, y + w * .2), 1 - patch); }
    else if (bone === 'neck') { wh = max(ss(.25, -.15, n[1] - n[2] * .5 + w * .4), ss(.09, .04, ax + w * .05) * .9); }
    else { wh = max(ss(.95, .82, y + w * .2), 1 - patch, ss(.40, .55, n[2]) * ss(.45, .6, z)); }
  } else if (c.pattern === 'husky') {
    if (head) { // a dark cap that comes down in a point between white brows
      const cap = max(ss(.075, .045, ax + w * .02) * ss(1.64, 1.72, y) * ss(1.60, 1.45, z), ss(1.865, 1.915, y + w * .04), ss(1.02, .94, z + w * .05) * ss(1.45, 1.6, y), ss(.315, .345, ax + w * .02) * ss(1.70, 1.80, y));
      d = cap * .85; wh = 1 - cap; if (bone === 'jaw') { wh = 1; d = 0; }
    } else if (s === 'tai') { d = ss(-.2, .5, n[1]) * .6 + ss(-1.68, -1.78, z) * .4; wh = ss(.1, -.4, n[1]) * .9; }
    else if (leg) { const h = s === 'fem' || s === 'tib' ? .72 : .92; wh = ss(h, h - .2, y + w * .16); d = ss(.15, .85, up) * .8; }
    else if (bone === 'neck') { wh = ss(.10, -.25, n[1] - n[2] * .6 + w * .4); d = (1 - wh) * .6; }
    else { wh = max(ss(-.02, -.42, up), ss(.35, .7, n[2]) * ss(.40, .26, ax) * ss(.45, .6, z)); d = ss(.15, .85, up) * .8; }
  } else if (head) wh = ss(1.9, .6, brow) * .15;
  col = mix3(col, c.dark, clamp(d) * (.8 + rnd * .2)); return mix3(col, c.white, clamp(wh));
}

/* ---------- build ---------- */
export function buildPuppy(kind, { strands = 160000, cell = .021 } = {}) {
  const o = C[kind], { field, prims } = solid(o), R = rng(7);
  const pos = [], nor = [], idx = [], col = [], fl = [], kinds = [], si = [], sw = [], domin = [];
  const add = (p, n, c, len, k, ids, w) => {
    pos.push(...p); nor.push(...n); col.push(...lin(c)); fl.push(len); kinds.push(k);
    for (let i = 0; i < 4; i++) { si.push(ids[i] ?? 0); sw.push(w[i] ?? 0); } domin.push(BONES[ids[0]]); return pos.length / 3 - 1;
  };
  const m = mesh(field, [-.62, -.02, -2.0], [.62, 2.15, 1.86], cell);
  const J = JOINTS.jaw;
  for (let i = 0; i < m.pos.length; i += 3) {
    const p = [m.pos[i], m.pos[i + 1], m.pos[i + 2]], n = [m.nor[i], m.nor[i + 1], m.nor[i + 2]];
    const [ids, w] = weights(prims, ...p), b = BONES[ids[0]], s = b.slice(0, 3);
    let k = 0, c = paint(kind, b, p, n, .5), [L] = fur(b, p, n, o);
    const eye = hypot(abs(p[0]) - EYE.x, p[1] - EYE.y, p[2] - EYE.z);
    if (eye < EYE.r * 1.09) { k = 1; c = mix3(c, o.lid, .25); L = 0; }
    // the surfaces that face each other between the lips are the inside of the mouth
    if ((b === 'head' && n[1] < -.72 && p[2] > 1.17 && p[2] < 1.56 && abs(p[0]) < .115 * (o.muzzle ?? 1) && p[1] < 1.53) || (b === 'jaw' && n[1] > .5 && p[2] > 1.15 && abs(p[0]) < .078)) { k = 1; c = [.62, .30, .30]; L = 0; }
    if ((s === 'paw' || s === 'toe') && n[1] < -.35 && p[1] < .07) {
      const cx = abs(p[0]) - (s === 'paw' ? .21 : .23), z0 = s === 'paw' ? 0 : -1.11, z = p[2] - z0;
      const a = min(...[[-.080, .645], [-.029, .692], [.029, .692], [.080, .645]].map(([u, v]) => hypot((cx - u) / .028, (z - v) / .036)), hypot(cx / .066, (z - .560) / .046));
      if (a < 1.12) { k = 1; c = mix3(o.pad, [.5, .3, .28], ss(.75, 1.12, a) * .6); L = 0; }
    }
    add(p, n, c, L, k, ids, w);
  }
  for (const i of m.idx) idx.push(i);
  const bodyTris = idx.length / 3;

  // ears: a leaf, fur outside, bare pink skin inside. One kind stands up and is cupped, the other folds over and hangs by the cheek
  const hang = o.ears === 'hang', fold = new THREE.CatmullRomCurve3([[-.015, -.035, 0], [.075, .035, .015], [.165, -.03, .045], [.215, -.16, .075], [.220, -.31, .095], [.190, -.47, .105]].map(q => new THREE.Vector3(...q)));
  for (const [bone, k] of [['earL', 1], ['earR', -1]]) {
    const O = JOINTS[bone], U = 14, V = hang ? 20 : 14, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.06, .24 * k, -.14 * k, 'YZX')), v3 = new THREE.Vector3();
    const stand = (u, v, back) => {
      const w = .185 * (1 - v) ** .62 * (1 + .6 * v) * (1 - .1 * v), t = back * (.026 * (1 - u ** 4) * (1 - v ** 3) + .001);
      v3.set(u * w * (.70 + .30 * ss(0, .28, v)) + .02 * v * -k, v * .39 - .115 + .05 * u * u * (1 - v) ** 3, u * u * w * .85 - .05 * sin(v * PI) - t - .02).applyQuaternion(q); return [O[0] + v3.x, O[1] + v3.y, O[2] + v3.z];
    };
    const droop = (u, v, back) => { // u runs from back to front, v from the root to the tip
      v = clamp(v); const c = fold.getPoint(v), t = fold.getTangent(v), w = (.115 + .075 * ss(.1, .6, v)) * (o.earWide ?? 1) * sqrt(max(0, 1 - ss(.62, 1.0, v) ** 2 * .995)), out = (back ? .018 : -.004) * (1 - u ** 4) * (1 - v ** 6) - .035 * u * u * (1 - v * .5);
      return [O[0] + k * (c.x - t.y * out), O[1] + (c.y < 0 ? c.y * o.earLen : c.y) + t.x * out, O[2] - .03 + c.z + u * w];
    };
    const P = hang ? droop : stand;
    for (const back of [0, 1]) {
      const st = pos.length / 3;
      for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
        const u = i / U * 2 - 1, v = j / V, e = .01, p = P(u, v, back), vv = min(v, .97);
        const a = P(u + e, vv, back), b = P(u - e, vv, back), c = P(u, vv + e, back), d = P(u, vv - e, back);
        const t1 = a.map((x, i) => x - b[i]), t2 = c.map((x, i) => x - d[i]);
        let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]], l = hypot(...n) * (back ? -1 : 1) * (hang ? -k : 1) || 1; n = n.map(x => x / l);
        const edge = max(abs(u), v), base = ss(.0, .32, v), f = hang ? ss(.22, .55, v) : 0, e1 = hang ? ss(.0, .22, v) : mix(.15, 1, base), w = [e1 * (1 - f), 1 - e1, e1 * f];
        const outer = o.earCol ?? mix3(o.base, o.dark, .4 + .45 * ss(.45, 1, v));
        const cc = back ? outer : mix3(mix3(o.inner, [.55, .28, .25], ss(.5, 0, v) * .55), outer, ss(.82, 1, edge) * .8);
        add(p, n, cc, back ? .045 : .02, back ? 0 : 2, [B[bone], B.head, B['flap' + bone[3]]], w); domin[domin.length - 1] = back ? 'earBack' : 'earIn';
      }
      for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = st + j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; (hang && k > 0 ? !back : back) ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    }
  }
  // nose leather, meshed finely on its own
  {
    const [nx, ny, nz] = [0, 1.632, 1.636], N = [ell('head', [0, ny + .010, nz], [.070, .043, .040]), ell('head', [.038, ny, nz - .008], [.038, .038, .038]), ell('head', [-.038, ny, nz - .008], [.038, .038, .038]), cone('head', [0, ny, nz + .008], [0, ny - .048, nz - .004], .026, .012)];
    const f = (x, y, z) => { let d = 9; for (const p of N) d = d > 8 ? dist(p, x, y, z) : smin(d, dist(p, x, y, z), .016); const a = hypot((abs(x) - .033) / 1.25, (y - ny + .003) / .85, z - nz - .024) - .0130; return max(d, -a); };
    const q = mesh(f, [-.09, ny - .09, nz - .07], [.09, ny + .07, nz + .06], .0058), st = pos.length / 3;
    for (let i = 0; i < q.pos.length; i += 3) { const p = [q.pos[i], q.pos[i + 1], q.pos[i + 2]], a = hypot(abs(p[0]) - .033, p[1] - ny + .003, p[2] - nz - .020); add(p, [q.nor[i], q.nor[i + 1], q.nor[i + 2]], mix3([.02, .012, .012], o.nose, ss(.012, .022, a)), 0, 3, [B.head], [1]); }
    for (const i of q.idx) idx.push(st + i);
  }
  // mouth line under the nose, tongue, small teeth
  const tube = (pts, r, c, bone, k = 1, seg = 8) => {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, 14, 1, seg), P = g.attributes.position, st = pos.length / 3;
    for (let i = 0; i < P.count; i++) { const t = Math.floor(i / (seg + 1)) / 14, ce = cv.getPointAt(t), rr = r(t), n = [g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)]; add([ce.x + n[0] * rr[0], ce.y + n[1] * rr[1], ce.z + n[2] * (rr[2] ?? rr[1])], n, c, 0, k, [B[bone]], [1]); }
    for (const i of g.index.array) idx.push(st + i);
  };
  const lip = o.lip;
  const lay = pts => pts.map(p => { p = [...p]; for (let i = 0; i < 6; i++) { const d = field(...p), e = .004, g = [0, 1, 2].map(k => { const q = [...p]; q[k] += e; return field(...q) - d; }), l = hypot(...g) || 1; p = p.map((v, k) => v - g[k] / l * (d - .002)); } return p; }); // moves a line onto the skin
  tube(lay([[0, 1.592, 1.66], [0, 1.560, 1.66], [0, 1.530, 1.64]]), () => [.0045, .0045], lip, 'head');
  for (const k of [1, -1]) tube(lay([[0, 1.528, 1.64], [.036 * k, 1.494, 1.63], [.090 * k, 1.474, 1.59], [.150 * k, 1.478, 1.49], [.185 * k, 1.500, 1.38], [.210 * k, 1.535, 1.30]]), t => [.0065 * (1 - t * .5), .0065 * (1 - t * .5)], lip, 'head');
  const jr = (x, y, z) => { const c = cos(JAW_OPEN), s = sin(JAW_OPEN); y -= J[1]; z -= J[2]; return [x, J[1] + c * y - s * z, J[2] + s * y + c * z]; };
  const tongueFrom = pos.length / 3;
  tube([jr(0, 1.475, 1.18), jr(0, 1.498, 1.28), jr(0, 1.500, 1.39), jr(0, 1.494, 1.505)], t => [.060 * sqrt(1 - t ** 6 * .98), .013 * sqrt(1 - t ** 4 * .95)], [.88, .47, .48], 'jaw', 1, 12);
  const tongueTo = pos.length / 3;
  for (const k of [1, -1]) {
    tube([[.052 * k, 1.500, 1.535], [.053 * k, 1.482, 1.540], [.052 * k, 1.468, 1.537]], t => [.010 * (1 - t * .95), .010 * (1 - t * .95)], [.97, .95, .90], 'head', 3);
    tube([jr(.046 * k, 1.478, 1.505), jr(.047 * k, 1.496, 1.513), jr(.047 * k, 1.507, 1.511)], t => [.008 * (1 - t * .95), .008 * (1 - t * .95)], [.97, .95, .90], 'jaw', 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aFur', new THREE.Float32BufferAttribute(fl, 1)); geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kinds, 1));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); geo.setIndex(idx);

  /* fur */
  const tri = [], cum = []; let tot = 0;
  for (let t = 0; t < idx.length / 3; t++) {
    const [a, b, c] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]]; if (kinds[a] === 1 || kinds[a] === 3 || kinds[b] === 1 || kinds[c] === 1) continue;
    const L = fl[a]; if (L <= .001) continue; const A = a * 3, D = b * 3, E = c * 3;
    const u = [pos[D] - pos[A], pos[D + 1] - pos[A + 1], pos[D + 2] - pos[A + 2]], v = [pos[E] - pos[A], pos[E + 1] - pos[A + 1], pos[E + 2] - pos[A + 2]];
    const ar = hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    const face = pos[A + 1] > 1.35 && pos[A + 2] > .95, inn = kinds[a] === 2;
    tot += ar * (inn ? 2.3 : face ? mix(6.5, 2.4, ss(1.35, 1.1, pos[A + 2])) : 1); tri.push(t); cum.push(tot);
  }
  const whisk = 26, N = strands + whisk, root = new Float32Array(N * 3), nr = new Int8Array(N * 4), dr = new Int8Array(N * 4), par = new Float32Array(N * 4), sc = new Uint8Array(N * 4), sI = new Uint8Array(N * 4), sW = new Uint8Array(N * 4);
  const put = (i, p, n, d, L, w, k, c, tip, ids, ws) => {
    root.set(p, i * 3); let l = hypot(...n) || 1; nr.set([n[0] / l * 127, n[1] / l * 127, n[2] / l * 127, k * 40], i * 4); l = hypot(...d) || 1; dr.set([d[0] / l * 127, d[1] / l * 127, d[2] / l * 127, tip * 127], i * 4);
    par.set([L, R(), w, R()], i * 4); sc.set(lin(c).map(v => clamp(sqrt(v)) * 255), i * 4); sI.set(ids, i * 4); sW.set(ws.map(v => Math.round(v * 255)), i * 4);
  };
  for (let i = 0; i < strands; i++) {
    const r = R() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const h = lo + hi >> 1; cum[h] < r ? lo = h + 1 : hi = h; }
    const t = tri[lo] * 3, a = idx[t], b = idx[t + 1], c = idx[t + 2]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
    const I = (arr, k) => arr[a * 3 + k] * w + arr[b * 3 + k] * u + arr[c * 3 + k] * v, p = [I(pos, 0), I(pos, 1), I(pos, 2)], n = [I(nor, 0), I(nor, 1), I(nor, 2)];
    const ids = si.slice(a * 4, a * 4 + 4), ws = sw.slice(a * 4, a * 4 + 4); let bone = domin[a], L, d, cc, wd = 1, tip = 0;
    if (bone === 'earBack' || bone === 'earIn') {
      const k = p[0] > 0 ? 1 : -1, y = p[1]; cc = [I(col, 0), I(col, 1), I(col, 2)].map(q => q <= .0031 ? q * 12.92 : 1.055 * q ** (1 / 2.4) - .055);
      if (hang) { const t = ss(1.80, 1.45, y); L = bone === 'earIn' ? .03 : mix(.05, .085 + .05 * t, o.fluff - .4) * mix(1, o.earFur ?? 1, t); d = [k * ss(1.80, 1.90, y), -1, -.12]; if (bone === 'earIn') wd = .6; }
      else if (bone === 'earBack') { L = mix(.11, .05, ss(1.86, 2.02, y)); d = [k * .2, 1, -.2]; }
      else { const near = ss(2.14, 1.86, y), side = ss(.10, -.02, abs(p[0]) - .26); L = mix(.055, .20 * o.fluff, near * R() * (.45 + .55 * side)); d = [k * (.15 + .5 * side), .8, .25]; cc = o.tuft; wd = .45; if (R() < .55) { L = min(L, .05); cc = mix3(cc, o.inner, .62); } }
    } else {
      [L, d] = fur(bone, p, n, o); cc = paint(kind, bone, p, n, R());
      const g = (noise(p[0] * 16, p[1] * 16, p[2] * 16) - .5) * .7, g2 = (noise(p[0] * 16 + 40, p[1] * 16, p[2] * 16) - .5) * .7, e = L > .1 ? 1.15 : .35, wv = L > .15 ? (noise(p[0] * 5 + 9, p[1] * 5, p[2] * 5) - .5) * 1.5 : 0; d = [d[0] + g * e + wv, d[1] + g2 * e, d[2] + wv * .4];
      wd = mix(.42, 1, ss(.035, .14, L));
    }
    if (L > .085 && bone[0] !== 'e') { // locks: neighbors lean together toward their tips
      const l = hypot(...d) || 1, q = lock(p[0], p[1], p[2]), k = .42 / L; d = d.map((v, i) => v / l + clamp((q[i] - p[i]) * k, -.4, .4));
    }
    if (L > .05 && bone[0] !== 'e' && R() < .56) { tip = 1; L *= .60 + .2 * R(); wd *= .82; cc = mix3(cc, mix3(o.light, o.white, .25 * o.under), .30 * o.under); } // soft curly down under the guard hairs
    const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d = d.map((q, k) => q - n[k] * dn); // lie along the skin
    const guard = R() < .1 ? 1.25 : 1, sh = .94 + R() * .12; cc = cc.map(q => clamp(q * sh));
    put(whisk + i, p, n, d, L * (.62 + R() * .5) * guard, wd, 0, cc, tip, ids, ws);
  }
  for (let i = 0; i < whisk; i++) {
    const k = i % 2 ? 1 : -1, j = i >> 1, brow = j >= 11, row = j % 4, q = Math.floor(j / 4), W = mix3(o.dark, [.9, .88, .85], o.gloss ? .35 : .25);
    if (brow) put(i, [k * (.12 + .02 * (j - 11)), 1.845, 1.345], [k * .2, .5, .8], [k * (.5 + .1 * (j - 11)), 1, .25], .12 + R() * .06, 1, 1, W, .5, [B.head, 0, 0, 0], [1, 0, 0, 0]);
    else put(i, [k * (.105 + .022 * q), 1.585 - row * .019, 1.565 - q * .045], [k * .8, .1, .5], [k, .20 - row * .17 + (R() - .5) * .1, -.25 - q * .10], .15 + R() * .11, 1, 1, W, .5, [B.head, 0, 0, 0], [1, 0, 0, 0]);
  }
  const fg = new THREE.InstancedBufferGeometry(), SEG = 4, vp = [], vi = [];
  for (let j = 0; j <= SEG; j++) { vp.push(-1, j / SEG, 0, 1, j / SEG, 0); if (j < SEG) { const a = j * 2; vi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  fg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(vp, 3)); fg.setIndex(vi);
  const ia = (n, a, s, norm) => fg.setAttribute(n, new THREE.InstancedBufferAttribute(a, s, norm));
  ia('aRoot', root, 3); ia('aN', nr, 4, true); ia('aD', dr, 4, true); ia('aP', par, 4); ia('aC', sc, 4, true); ia('skinIndex', sI, 4, false); ia('skinWeight', sW, 4, true); fg.instanceCount = N;

  /* bones, objects */
  const bones = BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
  const inv = BONES.map(n => new THREE.Matrix4().makeTranslation(...JOINTS[n].map(v => -v))), skeleton = new THREE.Skeleton(bones, inv);
  const U = { uTime: { value: 0 }, uTouch: { value: new THREE.Vector4(0, -9, 0, 0) }, uStroke: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3() }, uPix: { value: .001 }, uSwell: { value: 0 }, uTongue: { value: 0 }, uGloss: { value: o.gloss ?? 0 }, uWet: { value: 0 }, uSnow: { value: 0 }, uWide: { value: sqrt(130000 / strands) } };
  const group = new THREE.Group(); group.name = kind;
  const skin = new THREE.SkinnedMesh(geo, skinMaterial(U)); skin.bind(skeleton, new THREE.Matrix4()); skin.castShadow = true; skin.receiveShadow = true; skin.customDepthMaterial = depthMaterial(U); skin.frustumCulled = false;
  const hair = new THREE.SkinnedMesh(fg, furMaterial(U)); hair.bind(skeleton, new THREE.Matrix4()); hair.receiveShadow = true; hair.frustumCulled = false; hair.renderOrder = 1;
  group.add(skin, hair);
  const tg = new Float32Array(pos.length / 3).fill(0); for (let i = tongueFrom; i < tongueTo; i++) tg[i] = clamp((pos[i * 3 + 2] - 1.25) / .21); geo.setAttribute('aTongue', new THREE.BufferAttribute(tg, 1));

  const eyes = [1, -1].map(k => {
    const pivot = new THREE.Group(); pivot.matrixAutoUpdate = false; group.add(pivot);
    const socket = new THREE.Group(); socket.position.set(EYE.x * k - 0, EYE.y - JOINTS.head[1], EYE.z - JOINTS.head[2]); socket.rotation.set(-.07, .26 * k, -.04 * k, 'YXZ'); pivot.add(socket);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(EYE.r, 40, 28), eyeMaterial(o.eye)); socket.add(ball); ball.receiveShadow = true;
    const NU = 28, NV = 7, lids = [1, -1].map(up => {
      const g = new THREE.BufferGeometry(), n = (NU + 1) * (NV + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const cc = new Float32Array(n * 3), ix = [], rim = lin(o.lid), out = lin(paint(kind, 'head', [EYE.x * k, EYE.y + up * .13, EYE.z + .1], [0, 0, 1], .5).map(v => v * .97));
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { cc.set(mix3(rim, out, ss(.10, .34, j / NV)), (j * (NU + 1) + i) * 3); if (j < NV && i < NU) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; up > 0 ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); } }
      g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.setIndex(ix); const me = new THREE.Mesh(g, lidMaterial()); me.receiveShadow = true; me.frustumCulled = false; socket.add(me); return { me, up };
    });
    // short fur on the lids
    const nF = 5200, lr = new Float32Array(nF * 3), ln = new Int8Array(nF * 4), ld = new Int8Array(nF * 4), lp = new Float32Array(nF * 4), lc = new Uint8Array(nF * 4);
    for (let i = 0; i < nF; i++) {
      const up = R() < .62 ? 1 : -1, a = (R() * 2 - 1) * .985, t = .035 + .9 * R() ** .8, el = mix(-.2 * (1 - a * a), up * 1.45, t ** 1.2), az = a * 1.16, sx = k * (az > 0 ? 1 : 1);
      const px = EYE.x * k + sin(az + .3 * k) * cos(el) * EYE.r * 1.1, py = EYE.y + sin(el) * EYE.r * 1.1, pz = EYE.z + cos(az) * cos(el) * EYE.r * 1.1, c = mix3(paint(kind, 'head', [px, py, pz], [0, 0, 1], R()), o.lid, ss(.20, .05, t) * .85);
      lr.set([a, up, t], i * 3); ln.set([0, 0, 127, 0], i * 4); ld.set([sx * 45 + (R() - .5) * 50, 0, 0, 64], i * 4); lp.set([mix(.012, .060, ss(.03, .55, t)) * (.7 + R() * .5), R(), .42, R()], i * 4); const jit = .88 + R() * .22; lc.set(lin(c.map(q => clamp(q * jit))).map(v => sqrt(clamp(v)) * 255), i * 4);
    }
    const lg = new THREE.InstancedBufferGeometry(); lg.setAttribute('position', fg.attributes.position); lg.setAttribute('normal', fg.attributes.normal); lg.setIndex(fg.index);
    for (const [n, a, s, q] of [['aRoot', lr, 3], ['aN', ln, 4, true], ['aD', ld, 4, true], ['aP', lp, 4], ['aC', lc, 4, true]]) lg.setAttribute(n, new THREE.InstancedBufferAttribute(a, s, !!q)); lg.instanceCount = nF;
    const LU = { uS: { value: socket.matrixWorld }, uOpen: { value: 1 }, uR: { value: EYE.r } }, lash = new THREE.Mesh(lg, furMaterial({ ...U, uWide: { value: 1 } }, LU)); lash.receiveShadow = true; lash.frustumCulled = false; lash.matrixAutoUpdate = false; group.add(lash);
    let last = -1;
    const setLid = open => { // 0 closed .. 1 wide
      open = clamp(open) ** .6; // puppies keep their eyes round until they are nearly shut
      open = Math.round(open * 200) / 200; if (open === last) return; last = open; LU.uOpen.value = open;
      for (const { me, up } of lids) {
        const P = me.geometry.attributes.position.array, Nn = me.geometry.attributes.normal.array;
        for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
          const a = (i / NU * 2 - 1), A = 1.16, az = a * A, arc = max(0, 1 - a * a), ed = up > 0 ? mix(-.20 * arc, .98 * arc ** .72 - .02, open) : mix(-.22 * arc, -.86 * arc ** .55, open);
          const t = j / NV, el = mix(ed, up * 1.45, t ** 1.2), az2 = az, r = EYE.r * (1.022 + .075 * ss(.05, .5, t) * ss(1.2, .55, t)), q = (j * (NU + 1) + i) * 3;
          const nx = sin(az2) * cos(el), ny = sin(el), nz = cos(az2) * cos(el); P[q] = nx * r; P[q + 1] = ny * r; P[q + 2] = nz * r; const rl = j === 0 ? .8 : 0; Nn[q] = nx; Nn[q + 1] = ny - up * rl; Nn[q + 2] = nz;
        }
        me.geometry.attributes.position.needsUpdate = me.geometry.attributes.normal.needsUpdate = true;
      }
    };
    setLid(1); return { pivot, socket, ball, setLid, k };
  });
  return { kind, hang, curl: o.curl ?? 0, group, skin, hair, bones, eyes, uniforms: U, strands, whisk, setDensity(f) { f = clamp(f, .1, 1); fg.instanceCount = whisk + Math.floor(strands * f); U.uWide.value = sqrt(130000 / (strands * f)); }, dispose() { geo.dispose(); fg.dispose(); } };
}
