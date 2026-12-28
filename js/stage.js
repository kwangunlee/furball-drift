// 대화 장면: 배우들을 출발선 앞에 세우고, 말하는 배우를 차례로 비춘다.
import * as T from '../vendor/three.min.js';
import { Parts, MAT, orb as ball, rbox, cone } from './shapes.js';
import { at } from './track.js';
import { SUN } from './island.js';
const R = Math.random, ringG = (r, t, a = 6.2832) => new T.TorusGeometry(r, t, 10, 44, a), flat = Math.PI / 2, ease = u => u * u * (3 - 2 * u);
const STAND = [[-3, 0, .42], [3, 0, -.42], [6.7, -2.4, -.62], [-6.8, -2.4, .62], [.1, -4.6, 0], [10, -5, -.7], [-10, -5, .7]]; // [옆, 앞뒤, 바라보는 쪽]. 첫 자리는 나
const idle = () => ({ v: 0, steer: 0, drift: 0, lat: 0, spin: 0, boost: 0, big: 0, shield: 0, hop: 0, inv: 0, alt: 0, vy: 0, rank: 4 });
// 커다란 황금 방울: 둥근 몸통에 허리띠와 고양이 발자국, 빨간 리본
function bellGeo() {
  const g = new Parts().add(ball, '#ffc93c', 0, 0, 0, 1.5, 1.42, 1.5).add(ringG(1.5, .13), '#ffe27a', 0, .06, 0, 1, 1, 1, flat).add(ringG(1.5, .07), '#e0a21e', 0, -.2, 0, 1, 1, 1, flat).add(ringG(.34, .1), '#ffd95e', 0, 1.72, 0), m = new Parts();
  for (const s of [-1, 1]) { g.add(cone, '#ffc93c', s * .72, 1.35, 0, .42, .75, .22, 0, 0, s * -.42); m.add(ball, '#e5484d', s * .5, 1.5, .55, .5, .28, .16, .3, 0, s * .3).add(ball, '#c73a40', s * .3, 1.08, 1.02, .13, .42, .08, .5, 0, s * .4); }
  m.add(ball, '#c73a40', 0, 1.46, .64, .17).add(ball, '#5b3310', 0, -1.02, 1.0, .17).add(rbox(.1, .72, .1, .04, 1), '#5b3310', 0, -1.22, .74, 1, 1, 1, -.62); m.add(ball, '#d9820b', 0, .42, 1.42, .3, .22, .08, -.28); for (const [x, y] of [[-.32, .66], [-.11, .8], [.11, .8], [.32, .66]]) m.add(ball, '#d9820b', x, y, 1.33, .1, .12, .06, -.5);
  return [[g.geo(), MAT.gold], [m.geo(), MAT.glossy]];
}
// 울림 조각: 방울에서 떨어져 나온 반달 모양 소리
const shardGeo = () => new Parts().add(ringG(.62, .17, 2.6), '#ffd95e', 0, 0, 0, 1, 1, .8, 0, 0, -1.3).add(ringG(.95, .1, 2), '#fff0a8', .1, 0, 0, 1, 1, .8, 0, 0, -1).add(ball, '#fff6cf', -.12, 0, 0, .2, .2, .16).geo();

export class Stage {
  constructor(view) { this.v = view; this.actors = []; this.prop = {}; }
  // cast: [{ key, char, kart, look, name }]. 첫 번째가 나
  open(cast) {
    this.close(); const v = this.v; v.karts.forEach(g => { g.visible = false; }); v.shots.forEach(m => { m.visible = false; }); v.ropes?.forEach(m => { m.visible = false; }); v.gone?.forEach(m => { m.visible = false; });
    this.actors = cast.map((c, i) => { const g = v.racer(c.char, c.kart, c.look, c.name); if (g.tag) { g.remove(g.tag); g.tag = null; } g.a = {}; g.sk = []; g.visible = true; v.scene.add(g); return { ...c, g, at: STAND[i] || [0, -9, 0], k: idle(), hop: 0, mood: '' }; });
    this.who = null; this.shot = null; this.t = 0; this.cut = 0; this.bell = 0; this.bellOn = false; this.shard = 0; this.shardOn = false;
  }
  line({ who, mood }) {
    const a = this.actors.find(a => a.key === who) || null; this.cut = 0; if (a !== this.who || !this.shot) this.shot = R() < .5 ? -1 : 1; this.who = a; this.say = true;
    if (a) { a.mood = mood; if (/shock|happy/.test(mood)) a.hop = .5; } this.actors.forEach(b => { if (b !== a && /shock|angry/.test(b.mood)) b.mood = ''; });
    const had = this.bellOn; this.bellOn = /bell|ring/.test(mood); this.ringing = /ring/.test(mood) ? 1.6 : 0; if (/ring/.test(mood)) this.actors.forEach((b, i) => { b.mood = 'happy'; b.hop = .3 + i * .1; }); this.shardOn = /shard/.test(mood); if (had && !this.bellOn && /gone/.test(mood)) this.vanish = true; this.focus = this.bellOn || /gone/.test(mood);
  }
  close() { const v = this.v; this.actors.forEach(a => v.scene.remove(a.g)); this.actors = []; for (const p of Object.values(this.prop)) p.visible = false; }
  make(k, f) { if (!this.prop[k]) { this.prop[k] = f(); this.v.scene.add(this.prop[k]); } return this.prop[k]; }
  draw(w, dt) {
    const v = this.v; v.time += dt; this.t += dt; this.cut += dt; const t = v.time, B = at(9, 0), H = B.h, S = Math.sin(H), C = Math.cos(H), pos = (x, y, z) => [B.x + C * x + S * z, B.y + y, B.z - S * x + C * z]; // z가 앞(길 방향), x는 옆
    v.beam.visible = false; v.coin.visible = false;
    for (const a of this.actors) {
      const [x, z, r] = a.at, me = a === this.who, talk = me && this.say, happy = /happy/.test(a.mood), sad = /sad/.test(a.mood), mad = /angry/.test(a.mood); a.hop = Math.max(0, a.hop - dt); a.k.rank = sad ? 8 : 1;
      const up = Math.abs(Math.sin(a.hop * 6.2832)) * .55 + (talk ? Math.abs(Math.sin(t * 9)) * .06 : 0), sp = this.who && !me ? Math.atan2(this.who.at[0] - x, 3 + this.who.at[1] - z) : 0;
      a.g.position.set(...pos(x, .06 + up, z)); a.g.scale.setScalar(1); a.g.rotation.set(0, H + r + (mad ? Math.sin(t * 40) * .025 : 0), 0); a.g.setLod([0, 6, 9, 12][v.q]); a.g.detail(0, v.q); a.g.sk = [];
      a.g.update(a.k, dt, { level: 0, end: happy || sad, say: talk, look: me ? Math.sin(t * 1.3) * .12 - r * .3 : Math.max(-1.1, Math.min(1.1, sp - r)) });
    }
    // 방울과 조각
    const bell = this.make('bell', () => { const g = new T.Group(); for (const [q, m] of bellGeo()) { const o = new T.Mesh(q, m); o.castShadow = true; g.add(o); } return g; }); this.bell += ((this.bellOn ? 1 : 0) - this.bell) * Math.min(1, dt * (this.bellOn ? 5 : 9)); bell.visible = this.bell > .02; const by = 5.1 + Math.sin(t * 1.6) * .18; this.ringing = Math.max(0, (this.ringing || 0) - dt);
    if (this.vanish) { this.vanish = false; const p = pos(0, by, 1); for (let i = 0; i < 40; i++) v.puff(...p, Math.cos(i) * 6, (R() - .5) * 9, Math.sin(i) * 6, 1.1, .9, i % 2 ? '#3d3658' : '#6b6390', { glow: 0, grow: 1.8, a: .6 }); }
    if (bell.visible) { bell.position.set(...pos(0, by, 1)); bell.scale.setScalar(this.bell * 1.15); bell.rotation.set(0, H + Math.sin(t * .8) * .35, Math.sin(t * 13) * .32 * Math.min(1, this.ringing)); if (this.bellOn && R() < dt * 26) { const a = R() * 6.283; v.puff(...pos(Math.cos(a) * 2.3, by + Math.sin(a) * 2.2, 1.4), 0, .8, 0, .2 + R() * .2, .8, R() < .5 ? '#fff3b0' : '#ffd23e'); } if (this.ringing > 0 && R() < dt * 90) { const a = R() * 6.283, p = pos(0, by, 1), q = pos(Math.cos(a) * 9, by + Math.sin(a) * 9, 1); v.puff(...p, q[0] - p[0], q[1] - p[1], q[2] - p[2], .34, .9, ['#ffd23e', '#ff8fb2', '#7fe0ff', '#ffffff'][R() * 4 | 0]); } }
    const sh = this.make('shard', () => { const m = new T.Mesh(shardGeo(), MAT.gold); m.castShadow = true; return m; }); this.shard += ((this.shardOn ? 1 : 0) - this.shard) * Math.min(1, dt * 6); sh.visible = this.shard > .02;
    if (sh.visible) { const a = this.who?.at || [0, 0], sx = a[0] - Math.sign(a[0] || 1) * (v.portrait ? 1.35 : 2), p = pos(sx, 2.95 + Math.sin(t * 2) * .1, a[1] + 1.6); sh.position.set(...p); sh.scale.setScalar(this.shard * .6); sh.rotation.set(0, H + t * 1.4, 0); if (R() < dt * 30) v.puff(p[0] + (R() - .5) * 1.5, p[1] + (R() - .5) * 1.5, p[2] + (R() - .5) * 1.5, 0, .6, 0, .09 + R() * .09, .7, '#ffe98a'); }
    if (this.party && R() < dt * 40) v.puff(...pos((R() - .5) * 22, 9, (R() - .5) * 10), (R() - .5) * 2, -1, (R() - .5) * 2, .24, 3.2, ['#f0506e', '#ffc93c', '#2bb5c0', '#8f6be0', '#ffffff'][R() * 5 | 0], { glow: 0, grav: .8 });
    v.drawParticles(dt);
    // 카메라: 말하는 배우는 가까이, 이야기꾼과 방울은 넓게. 한 줄마다 살짝 다가간다
    const c = v.cam, tall = v.portrait, u = ease(Math.min(1, this.cut / 5)); let P, L, fov = 34;
    if (this.focus) { P = pos(Math.sin(t * .2) * 2.5, 3.6, (tall ? 21 : 15) - u * 1.6); L = pos(0, tall ? 2.6 : 3.5, 0); fov = 40; }
    else if (!this.who) { const a = Math.sin(this.t * .22) * .5; P = pos(Math.sin(a) * 17, 5.2 - u * .7, (tall ? 24 : 17) * Math.cos(a) - u * 1.5); L = pos(0, tall ? -1.2 : .9, -1.5); fov = 40; }
    else { const [x, z, r] = this.who.at, D = (tall ? 10.6 : 8.6) - u * .9, a = r * .75 + this.shot * .16; P = pos(x + Math.sin(a) * D, 2.7, z + Math.cos(a) * D); L = pos(x * .97, tall ? .75 : 1.45, z); }
    c.up.set(0, 1, 0); c.fov = fov; c.position.set(...P); c.lookAt(new T.Vector3(...L)); c.updateProjectionMatrix();
    v.isle.update(t, c.position); v.sun.target.position.set(B.x, B.y, B.z); v.sun.position.set(B.x + SUN.x * 130, B.y + SUN.y * 130, B.z + SUN.z * 130); v.calm(dt);
  }
}
