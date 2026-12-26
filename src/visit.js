// A visitor of the other kind: a kitten who calls on the puppy, or a puppy who calls on the kitten, on one screen. It has its own mind, body and voice.
// This file is the same in My little kitten and My little puppy. `kit` holds the visitor's species (src/cat or src/dog), `home` what the page tells about its own animal.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, hypot, max, min, exp, random } = Math, pick = a => a[random() * a.length | 0], NOTHING = { on: false };
export class Visitor {
  // home: { animal() -> { rig, mind }, answer(mind, k, n), world, camera, toy(), think(text), gone(), sound() }
  constructor(kit, kind, strands, home) {
    Object.assign(this, { kit, kind, home, local: true, cat: kit.species === 'cat', name: kit.COATS[kind].name, first: true, sayT: 0 }); const A = kit.ACTIONS, body = this.pup = kit.build(kind, { strands }), rig = this.rig = new kit.Rig(body), voice = this.voice = new kit.Voice(), W = home.world;
    A.enter ??= { label: 'Come in', look: .6, move: true, run: a => { a.out = true; const m = a.mind, d = m.go(a.to, 'trot', 3.1, a); return d < .5 || a.t > 9; } };
    A.leave ??= { label: 'Go home', look: .2, move: true, run: a => { a.out = true; if (a.mind.go(a.to, 'trot', 3.4, a) > .6 && a.t < 9) return false; a.mind.onleft?.(); return true; } };
    const mind = this.mind = new kit.Mind(rig, voice, NOTHING, home.camera, t => home.think(t)); mind.auto = true; mind.trust = .15; mind.thoughtT = 12; mind.tell = (k, n = 0) => { const h = home.animal().mind; if (!this.busy(h)) home.answer(h, k, n); }; mind.onleft = () => { this.gone = true; home.gone(this); }; mind.radius = W.radius; mind.blocks = W.blocks; mind.bed = W.bed;
    mind.pal = { get rig() { return home.animal().rig; }, get action() { return home.animal().mind.a.name; }, seen: true, cat: !this.cat }; voice.on = home.sound(); this.enter();
  }
  get action() { return this.mind.a.name; } get seen() { return true; } get leaving() { return this.action === 'leave' || this.mind.after?.[0] === 'leave'; }
  get away() { return ['enter', 'leave'].includes(this.action) && hypot(this.rig.pos.x, this.rig.pos.z) > this.home.world.radius + 1; }
  busy(m) { return ['enter', 'leave', 'wrapped', 'unbox'].includes(m.a.name) || this.leaving; }
  // the way in and out is past the person, where nothing stands in the way
  door() { const c = this.home.camera, s = V(1, 0, 0).applyQuaternion(c.quaternion).setY(0).setLength(1.9), p = c.position.clone().setY(0); return p.add(s).addScaledVector(V(p.x, 0, p.z).normalize(), .8); }
  enter() { this.gone = false; const { rig, mind } = this, h = this.home.animal().rig, d = this.door(); rig.pos.copy(d); const to = d.clone().sub(h.pos).setY(0); to.setLength(min(3.3, to.length())).add(h.pos); const l = hypot(to.x, to.z), R = this.home.world.radius; if (l > R) to.multiplyScalar(R / l); rig.heading = rig.lastHeading = Math.atan2(to.x - d.x, to.z - d.z); mind.start('stand'); rig.set({ ...rig.t }); rig.snap(); mind.after = null; mind.start('enter', { to }); mind.queue = [['stand', { dur: 2 }]]; this.met = false; }
  // another place: it is simply there too
  settle() { const w = this.home.world, { rig, mind } = this, b = w.bed, s = V(2.3 * cos(w.yaw), 0, -2.3 * sin(w.yaw)); mind.radius = w.radius; mind.blocks = w.blocks; mind.bed = w.bed; mind.after = null; mind.queue = []; if (this.leaving) return mind.onleft(); if (b) s.set(b.x + sin(b.yaw) * 3.1, 0, b.z + cos(b.yaw) * 3.1); if (hypot(s.x, s.z) > w.radius) s.setLength(w.radius); rig.pos.copy(s); rig.heading = rig.lastHeading = w.yaw; mind.start('stand', { dur: 1.5 }); rig.snap(); this.met = true; }
  leave() { if (this.leaving) return; this.mind.queue = []; this.mind.petting = false; this.mind.start('leave', { to: this.door() }); }
  // spoken to by name ("Juniper, roll over"): it answers for itself. Returns what it thinks of that, or nothing when the words were not for it
  told(text) {
    const m = text.match(new RegExp(`^\\W*(?:(?:hey|hi|hello|and|now|ok|okay)\\W+)?(?:the )?(?:${this.name}|${this.cat ? 'kitty|kitten|cat' : 'puppy|pup|doggy|dog'})\\b\\W*(.*)$`, 'i')); if (!m || this.busy(this.mind)) return null; const { mind, voice } = this; mind.watch = 'you'; mind.watchT = 7; mind.thoughtT = 12;
    if (/\b(go home|goodbye|bye|leave)\b/i.test(m[1])) { this.leave(); return 'Bye! I’ll be back. I know the way.'; } const r = this.kit.reply(m[1] || 'hello', this.name); mind.love = min(1, mind.love + max(0, r.love || 0)); if (r.sound === 'purr') { mind.purr(1.2); voice.trill(); } else if (r.sound) voice[r.sound]?.(); mind.happy?.(1);
    if (r.act === 'come') mind.come(); else if (this.kit.ACTIONS[r.act]) mind.ask(r.act); return r.thought;
  }
  // what the page's own animal does to it
  hear(k, n) { if (!this.busy(this.mind)) this.kit.answer(this.mind, k, n); }
  pet(p) { this.petT = .5; this.mind.petAt = p; }
  // one of them is a cat, so the first meeting has rules: be enormous, think about it, then noses
  meet() { this.met = true; const h = this.home.animal().mind, c = this.cat ? this.mind : h; c.trust = .3; if (h.auto || this.cat) { if (!this.cat) { this.mind.queue = []; this.mind.start('stand', { dur: 7 }); } c.start('spook'); c.queue = [['sit', { dur: 2.4 }], ['hello']]; } this.home.think(pick(this.kit.THOUGHTS.company), true); }
  update(dt) {
    const { mind, rig, home } = this, h = home.animal(); mind.bright = home.world.bright; if (!this.met && this.action !== 'enter') this.meet();
    if (this.petT > 0) { this.petT -= dt; mind.petting = this.petT > 0; } const toy = home.toy(); this.share(toy, h);
    mind.update(dt); if (this.gone) return; rig.update(dt); if (this.cat) this.voice.tick(mind.purring, rig.breath); else this.voice.tick(rig.pant, rig.pantPh);
  }
  // a toy is for both; a treat is for the one it is held out to
  share(toy, h) {
    if (!toy.on || this.busy(this.mind)) { this.mind.toy = NOTHING; h.mind.toy = toy; return; } if (!toy.food) { this.mind.toy = h.mind.toy = toy; return; }
    if (this.action === 'eat' || h.mind.a.name === 'eat') return; const p = toy.pos, d = r => hypot(p.x - r.pos.x, p.z - r.pos.z), near = d(this.rig) - d(h.rig) + (this.fed ? -.5 : .5) < 0; this.fed = near; this.mind.toy = near ? toy : NOTHING; h.mind.toy = near ? NOTHING : toy;
  }
}
