// 동물과 카트. 부위를 따로 움직일 수 있게 조립하고, 스프링으로 흔들리게 한다.
import * as T from '../vendor/three.min.js';
import { Parts, Blob, rbox, warp, tube, orb as ball, lowball, cyl, cone, ring, MAT, std, furry } from './shapes.js';
import { cartGeo, wheelGeo } from './bodies.js';
import { knitTex, signTex } from './tex.js';
import { wrap } from './track.js';
import { OUCH } from './sim.js';
import { CHARS } from './cast.js';
import { eyeGeo, eyeSeat, friendGeo } from './friends.js';
import { wearGeo, seat } from './dress.js';
import { cleanLook, COLORS } from './wear.js';
import { magnetGeo, rodGeo, canGeo, coilGeo, cloudGeo, zGeo, wrapGeo } from './props.js';
export { CHARS };
const spring = (o, k, target, dt, stiff = 90, damp = 9) => { o[k + 'V'] = (o[k + 'V'] || 0) + ((target - (o[k] || 0)) * stiff - (o[k + 'V'] || 0) * damp) * dt; return o[k] = (o[k] || 0) + o[k + 'V'] * dt; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const solid = (parent, geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = mat !== MAT.metal && mat !== MAT.glossy; m.receiveShadow = true; m.fine = !m.castShadow; parent.add(m); return m; };
// 고른 색을 입힌 캐릭터. 무늬가 몸 색에서 온 친구는 무늬도 같이 어두워진다
const shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
export function tinted(ci, look) {
  const c = { ...CHARS[ci] }, f = COLORS.fur[look.fur], p = COLORS.paint[look.paint]; c.key = c.id + (f || p ? `~${look.fur}.${look.paint}` : '');
  if (f) { if (c.hair) c.dress = c.fur = f; else { c.fur = f; if (c.skin) c.skin = f; if (/cat|dog|squirrel|bear|otter|frog/.test(c.id)) c.dark = shade(f, c.id === 'frog' || c.id === 'cat' ? .5 : .36); } }
  if (p) { c.cart = p; c.ink = look.paint === 10 ? '#7a5a46' : shade(p, .8); } return c;
}
const cache = new Map(), once = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));

// 머리 뒤까지 이어지는 줄무늬. 털 색을 바꿔도 같은 위치에 그린다.
function headCoat(head, c) {
  const geo = head.geo();
  if (c.id !== 'cat' && c.id !== 'squirrel') return geo;
  const { position, color } = geo.attributes, dark = new T.Color(c.dark), light = new T.Color(c.belly), tone = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i)), y = position.getY(i), z = position.getZ(i);
    if (z > .05 || y < .45) continue;
    const middle = x < .113, end = middle ? .46 : .6;
    const width = clamp((y - end) * 2.7, 0, 1) * (middle ? .09 : .078);
    const d = middle ? x : Math.abs(x - (.21 - z * .085));
    const a = clamp((width - d) * 19, 0, 1);
    tone.fromBufferAttribute(color, i).lerp(middle && c.id === 'squirrel' ? light : dark, a);
    color.setXYZ(i, tone.r, tone.g, tone.b);
  }
  return geo;
}

function animalGeo(c) {
  if (c.id in { princess: 1, boy: 1, girl: 1, otter: 1, frog: 1, penguin: 1, dino: 1, unicorn: 1 }) return friendGeo(c);
  const torso = new Blob(7, .1).add(ball, c.fur, 0, .42, 0, .5, .58, .44).add(ball, c.belly, 0, .38, .13, .38, .47, .36);
  const head = new Blob(c.patch ? 13 : 10, c.wool ? .05 : .11), face = new Parts(), arm = new Blob(5, .06), ear = new Blob(5, .05), paw = c.patch || c.id === 'fox' || c.id === 'cat' || c.id === 'raccoon' ? (c.id === 'cat' ? c.belly : c.dark) : c.fur;
  if (c.wool) { head.add(ball, c.belly, 0, .42, .1, .56, .54, .54); for (let i = 0; i < 22; i++) { const y = 1 - i / 22 * 1.35, r = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.4, z = Math.sin(a) * r; if (z > .5 && y < .55) continue; head.add(lowball, c.fur, Math.cos(a) * r * .56, .5 + y * .5, z * .52 - .08, .24); } }
  else {
    head.add(ball, c.fur, 0, .44, 0, .7, .61, .61).add(ball, c.fur, 0, .3, .06, .74, .42, .56);
    for (const s of [-1, 1]) { head.add(ball, c.belly, s * .15, .22, .47, .23, .19, .2); if (c.id === 'fox') head.add(ball, c.belly, s * .42, .24, .26, .33, .26, .34); if (c.patch) head.add(ball, c.dark, s * .29, .47, .42, .21, .25, .2, 0, s * .4, s * -.5); }
    head.add(ball, c.belly, 0, .1, .4, .24, .13, .2);
    if (c.id === 'cat') for (const [x, w] of [[0, .06], [-.17, .05], [.17, .05]]) head.add(ball, c.dark, x, .93 - Math.abs(x) * .3, .24, w, .16, .26, -.5);
    if (c.id === 'raccoon') { // 눈가의 까만 띠와 그 위의 하얀 눈썹
      for (const s of [-1, 1]) head.add(ball, c.dark, s * .3, .46, .4, .27, .17, .2, 0, s * .4, s * -.35).add(ball, c.belly, s * .3, .7, .36, .24, .075, .18, -.2, s * .3, s * -.2).add(ball, c.belly, s * .55, .3, .2, .2, .2, .24);
      head.add(ball, c.dark, 0, .66, .42, .07, .2, .16, -.3);
    }
    if (c.id === 'squirrel') for (const s of [-1, 0, 1]) head.add(ball, s ? c.dark : c.belly, s * .15, .96, .12, .055, .13, .36, -.35);
  }
  const Z = c.wool ? .02 : 0;
  face.add(ball, c.id === 'cat' || c.id === 'rabbit' ? '#ec7089' : '#2a1d22', 0, .31, .685 + Z, .085, .06, .055).add(tube([[-.13, .185, .64 + Z], [-.07, .145, .67 + Z], [0, .2, .685 + Z], [.07, .145, .67 + Z], [.13, .185, .64 + Z]], .014, 10, 4), '#4a2630').add(ball, '#e4576e', 0, .125, .625 + Z, .055, .04, .04);
  for (const s of [-1, 1]) {
    face.add(ball, '#ff9d94', s * .47, .24, .46, .09, .055, .04, 0, s * .7).add(rbox(.17, .035, .04, .016, 1), c.dark, s * .27, .74, .55, 1, 1, 1, -.3, 0, s * -.18);
    if (c.id === 'cat' || c.id === 'midnight') for (let i = 0; i < 3; i++) face.add(tube([[s * .3, .26 - i * .04, .58], [s * .85, .33 - i * .1, .45]], .006, 4, 4), '#fff8ec');
  }
  if (c.id === 'midnight') face.add(tube(Array.from({ length: 9 }, (_, i) => { const a = -2.2 + i * .55; return [Math.cos(a) * .1 - .02, .82 + Math.sin(a) * .1, .5 - Math.sin(a) * .045]; }), .024, 18, 6), '#ffd76a'); // 이마의 초승달
  arm.add(ball, c.patch ? c.dark : c.fur, 0, 0, .06, .14, .14, .16).add(ball, c.patch ? c.dark : c.fur, 0, 0, .23, .125, .125, .24).add(ball, paw, 0, 0, .49, .155, .14, .16);
  if (c.ears === 'point') ear.add(cone, c.fur, 0, .2, 0, .24, .5, .15).add(cone, c.id === 'fox' ? c.dark : c.id === 'midnight' ? '#8d84cf' : '#f5a99b', 0, .17, .06, .15, .36, .1);
  if (c.ears === 'tuft') ear.add(ball, c.fur, 0, .1, 0, .18, .23, .11).add(cone, c.dark, 0, .38, 0, .09, .34, .07);
  if (c.ears === 'round') ear.add(ball, c.dark, 0, .08, 0, .23, .23, .13).add(ball, c.patch ? '#4a4652' : c.belly, 0, .08, .07, .14, .14, .09);
  if (c.ears === 'long') ear.add(new T.CapsuleGeometry(.15, .7, 4, 10), c.fur, 0, .42, 0, 1, 1, .65).add(new T.CapsuleGeometry(.085, .55, 3, 8), c.dark, 0, .42, .06, 1, 1, .55);
  if (c.ears === 'flop') ear.add(ball, c.dark, 0, -.28, 0, .13, .4, .23);
  if (c.ears === 'side') ear.add(ball, c.belly, 0, -.02, 0, .27, .1, .15).add(ball, '#eb9f96', .03, 0, .07, .17, .06, .1);
  const n = c.tail === 'puff' ? 1 : c.tail === 'big' ? 4 : 5;
  const tail = Array.from({ length: n }, (_, i) => { const last = i === n - 1, col = c.rings ? (i % 2 ? c.dark : c.fur) : c.tail === 'big' ? (i > 2 ? (c.id === 'fox' ? c.belly : c.dark) : c.fur) : last && c.id === 'cat' ? c.belly : c.fur, r = c.tail === 'puff' ? .25 : c.tail === 'big' ? [.2, .32, .36, .27][i] : .125; return new Blob(4).add(ball, col, 0, .1, 0, r, r + (n > 1 ? .08 : 0), r).geo(); });
  return { torso: torso.geo(), head: headCoat(head, c), face: face.geo(), eye: eyeGeo(c).geo(), arm: arm.geo(), ear: ear.geo(), tail, extra: [], slick: {} };
}
const lightMat = new T.MeshStandardMaterial({ color: '#fff3c0', emissive: '#ffe9a0', emissiveIntensity: .9, roughness: .1 }), tailMat = new T.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff1a10', emissiveIntensity: .8, roughness: .2 });
const GLOW = ['#000000', '#1fb6ff', '#ff8a00', '#ff2f92'].map(c => new T.Color(c)), EARX = { point: [.42, .9], tuft: [.4, .9], round: [.48, .88], long: [.24, .92], flop: [.66, .68], side: [.6, .52], lock: [.62, .5], nub: [.65, .42], pig: [.68, .78], small: [.58, .76], fin: [.44, .9], pony: [.36, .92] };
const HANG = { lock: 1, pig: 1 }, SLIME = std({ roughness: .3, envMapIntensity: 1.1 });
const star = once('star', () => { const g = new Parts(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.add(cone, '#ffd94a', Math.sin(a) * .1, Math.cos(a) * .1, 0, .075, .2, .05, 0, 0, -a); } return g.add(ball, '#ffd94a', 0, 0, 0, .09, .09, .05).geo(); });

const UP = new T.Vector3(0, 1, 0), V3 = new T.Vector3(), invTorso = new T.Quaternion();
export class Racer extends T.Group {
  constructor(ci, kind = 0, look = cleanLook()) {
    super(); const c = this.c = tinted(ci, look), id = c.key; this.a = {}; this.trickKind = ci % 4; this.blink = Math.random() * 3; this.t = ci * 1.7;
    const cg = once('cart' + id + kind, () => cartGeo(c, kind)), ag = once('ani' + id, () => animalGeo(c));
    this.flip = group(this, 0, .9, 0); this.chassis = group(this.flip, 0, -.9, 0); // 묘기는 무게중심을 축으로 돈다
    solid(this.chassis, cg.paint, MAT.paint); solid(this.chassis, cg.matte, MAT.matte); solid(this.chassis, cg.metal, MAT.metal); if (cg.gold) solid(this.chassis, cg.gold, MAT.gold); solid(this.chassis, cg.lights, lightMat); solid(this.chassis, cg.tail, tailMat);
    this.sw = group(this.chassis, 0, 1.235, .245); this.sw.rotation.x = .62; this.swi = group(this.sw); solid(this.swi, once('sw' + c.trim, () => new Parts().add(ring, '#2b2733', 0, 0, 0, .27, .27, .19).add(rbox(.5, .06, .04, .018, 1), '#c9ccd6').add(rbox(.06, .27, .04, .018, 1), '#c9ccd6', 0, -.13).add(lowball, c.trim, 0, 0, -.025, .075, .075, .04).geo()), MAT.matte);
    this.glowMat = new T.MeshBasicMaterial({ color: 0, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    this.wheels = [[-1, 1.12, .42, .4], [1, 1.12, .42, .4], [-1.06, -1.1, .5, .52], [1.06, -1.1, .5, .52]].map(([x, z, R, W], i) => {
      const [ty, ri] = once('w' + id + (i > 1), () => wheelGeo(c, R, W)), w = group(this.flip, x, R - .9, z); w.spin = group(w); solid(w.spin, ty, MAT.rough); solid(w.spin, ri, MAT.metal);
      if (i > 1) { const g = w.glow = new T.Mesh(once('glow', () => new T.TorusGeometry(.36, .055, 8, 28)), this.glowMat); g.visible = false; g.rotation.y = Math.PI / 2; g.position.x = Math.sign(x) * .27; w.spin.add(g); }
      return Object.assign(w, { base: R - .9, R, front: i < 2, side: Math.sign(x) });
    });
    // 운전자
    this.rider = group(this.chassis, 0, .8, -.36); this.furs = []; const fur = (p, g, l, d) => { const f = furry(g, l, d); p.add(f); this.furs.push(f); return f; };
    this.torso = group(this.rider); const skin = c.id === 'frog' ? SLIME : MAT.matte, hide = (p, g, key, l, d) => ag.slick[key] ? solid(p, g, skin) : fur(p, g, l, d);
    hide(this.torso, ag.torso, 'torso', .07, 30); if (ag.belt) solid(this.torso, ag.belt, MAT.gold); if (ag.spine) solid(this.torso, ag.spine, MAT.matte); this.neck = group(this.torso, 0, .82, .02); this.head = group(this.neck); hide(this.head, ag.head, 'head', c.wool ? .1 : .075, c.wool ? 17 : 28); if (ag.hair) fur(this.head, ag.hair, .055, 34); this.gear = group(this.head); if (ag.wool) fur(this.gear, ag.wool, .05, 24); for (const [g, m] of ag.extra) solid(c.id === 'unicorn' ? this.head : this.gear, g, MAT[m]); if (ag.spikes) this.spikes = fur(this.head, ag.spikes, .055, 34);
    solid(this.head, ag.face, MAT.glossy).scale.set(c.hair ? 1 : 1.05, 1, c.hair ? 1 : c.wool ? 1.02 : 1.075); this.eyes = group(this.head, 0, eyeSeat(c)[1], 0); this.eyes.add(new T.Mesh(ag.eye, MAT.glossy));
    this.ears = (ag.ear ? [-1, 1] : []).map(s => { const [x, y] = EARX[c.ears], e = group(this.head, s * x, y, -.03); e.s = s; e.rest = c.ears === 'side' ? s * -.25 : c.ears === 'flop' ? s * .22 : c.ears === 'pig' ? s * .3 : HANG[c.ears] ? 0 : s * -.22; if (s < 0) e.scale.x = -1; hide(e, ag.ear, 'ear', .05, 30); return e; });
    this.fur = fur; this.arms = [-1, 1].map(s => { const a = group(this.torso, s * .43, .505, .16); hide(a, ag.arm, 'arm', .05, 30); a.s = s; return a; });
    const long = c.tail === 'hair'; let p = long ? group(this.head, 0, .42, -.5) : group(this.torso, 0, c.tail === 'puff' ? .2 : .1, -.42); this.tail = ag.tail.map((g, i) => { if (i) p = group(p, 0, long ? -.36 : c.tail === 'big' ? .33 : c.tail === 'thick' ? .26 : .21, 0); if (ag.spike) solid(p, ag.spike[i], MAT.matte); fur(p, g, c.tail === 'big' ? .13 : .07, c.tail === 'big' ? 20 : 28); return p; });
    // 바람에 날리는 목도리
    const sg = new T.PlaneGeometry(.26, 1, 1, 8); this.scarf = new T.Mesh(sg, once('scarf' + id, () => new T.MeshStandardMaterial({ map: knitTex(c.cart, c.trim), side: T.DoubleSide, roughness: 1 }))); this.scarf.castShadow = true; this.scarf.frustumCulled = false; this.scarf.position.set(.2, .72, -.34); this.scarfMat = this.scarf.material; this.torso.add(this.scarf);
    this.collar = solid(this.torso, once('coll' + id, () => new Parts().add(new T.TorusGeometry(.35, .115, 10, 28), c.cart, 0, .79, 0, 1, .92, 1, Math.PI / 2).geo()), MAT.rough);
    this.plate = new T.Mesh(once('pg', () => new T.PlaneGeometry(.62, .3)), MAT.matte); this.plate.position.set(0, cg.plateY, -1.97); this.plate.rotation.y = Math.PI; this.chassis.add(this.plate);
    // 상태 표시: 방패, 털폭풍, 어지러움
    this.bubble = new T.Mesh(once('bub', () => new T.SphereGeometry(2.3, 32, 20)), once('bubm', () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 n,v,p;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;p=position;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float t;varying vec3 n,v,p;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.4);float w=.5+.5*sin(p.y*5.-t*6.);gl_FragColor=vec4(mix(vec3(1.,.68,.12),vec3(1.,.95,.6),f),f*.95+.05*w);}' }))); this.bubble.position.y = 1.2; this.add(this.bubble);
    this.fluff = group(this, 0, 1.95, 0); this.fluff.visible = false; this.fluffy = () => { this.fluffy = null; fur(this.fluff, once('fluff' + id, () => { const f = new Parts().add(ball, c.fur, 0, 0, 0, 1.6); for (let i = 0; i < 40; i++) { const y = 1 - 2 * (i + .5) / 40, r = Math.sqrt(1 - y * y), a = i * 2.4; f.add(lowball, i % 3 ? c.fur : c.belly, Math.cos(a) * r * 1.35, y * 1.35, Math.sin(a) * r * 1.35, .52); } return f.geo(); }), .42, 7).lod(this.lodN); }; // 털폭풍을 처음 쓸 때 만든다
    const glow = (k, g, m) => { const o = new T.Mesh(g, once('gm' + k, m)); return o; };
    this.item = {}; this.make = { // 처음 쓸 때 만든다
      mag: () => { const g = group(this, 0, 3.1, .5); g.add(new T.Mesh(magnetGeo(), MAT.glossy)); return g; }, cans: () => { const g = group(this, 0, 1.15, 0); for (let i = 0; i < 3; i++) { const m = new T.Mesh(canGeo(), MAT.glossy); m.castShadow = true; g.add(m); } return g; },
      rod: () => { const m = new T.Mesh(rodGeo(), MAT.matte); m.castShadow = true; this.add(m); return m; }, coil: () => { const m = new T.Mesh(coilGeo(), MAT.metal); this.add(m); return m; }, wrap: () => { const m = new T.Mesh(wrapGeo(), MAT.rough); this.flip.add(m); m.position.y = -.9; return m; },
      sud: () => { const m = glow('sud', once('sudg', () => new T.SphereGeometry(2.2, 28, 18)), () => new T.MeshStandardMaterial({ color: '#c8f4ff', roughness: .03, metalness: .1, transparent: true, opacity: .34, envMapIntensity: 2.4, depthWrite: false })); this.add(m); return m; },
      zz: () => { const g = group(this, 0, 3.35, -.2); g.add(new T.Mesh(cloudGeo(), glow('cl', cloudGeo(), () => std({ roughness: 1, emissive: '#6a58c0', emissiveIntensity: .22 })).material)); for (let i = 0; i < 3; i++) g.add(new T.Mesh(zGeo(), MAT.matte)); return g; } };
    this.stars = group(this.rider, 0, 2.05, 0); for (let i = 0; i < 5; i++) { const s = new T.Mesh(star, once('sm', () => new T.MeshStandardMaterial({ color: '#ffd94a', emissive: '#ffae00', emissiveIntensity: .7, roughness: .3 }))); s.position.set(Math.cos(i * 1.257) * .8, 0, Math.sin(i * 1.257) * .8); s.scale.setScalar(1.3); this.stars.add(s); }
    this.wear = {}; this.dress(look, c.name); this.setLod(12);
  }
  want(k, on) { let g = this.item[k]; if (on && !g) g = this.item[k] = this.make[k](); if (g) g.visible = !!on; return on ? g : null; }
  // 모자, 안경, 등에 메는 것과 번호판 이름. 색이 같으면 카트를 다시 만들지 않고 이것만 바꾼다
  dress(look, name) {
    const c = this.c, put = (slot, parent, f) => { const id = look[slot], w = this.wear[slot]; if ((w?.id || '') === id) return; if (w) w.g.removeFromParent(); this.wear[slot] = null; if (id) { const a = once(['w', slot, id, slot === 'back' ? '' : c.id].join('-'), () => wearGeo(slot, id, c)), g = group(parent); this.wear[slot] = { id, g }; f(g, a, id); if (slot === 'back' && ['wings', 'fairy', 'key'].includes(id)) g.position.z -= { hair: .32, big: .16 }[c.tail] || 0; this.det = -1; } };
    const mesh = (g, a) => a.parts.forEach(([geo, m]) => solid(g, geo, MAT[m]));
    put('hat', this.head, (g, a) => { const [y, z, k] = seat(c); g.position.set(0, y, z); g.scale.setScalar(k); mesh(g, a); }); this.gear.visible = !look.hat; if (this.spikes) this.spikes.visible = !look.hat || look.hat === 'flower' || look.hat === 'phones' || look.hat === 'sprout';
    put('face', this.head, (g, a) => { g.position.set(...a.eye); if (!c.hair) g.scale.setScalar(1.03); mesh(g, a); });
    put('back', this.torso, (g, a, id) => {
      const w = this.wear.back; if (id === 'wings' || id === 'fairy') { g.position.set(0, .92, -.66); const k = id === 'fairy' ? 1.55 : 1.6; w.flap = [-1, 1].map(s => { const f = group(g, s * .08); mesh(f, a); f.scale.set(s * k, k, k); return f; }); }
      else if (id === 'balloon') { g.removeFromParent(); this.chassis.add(g); g.position.set(.62, .85, -1.3); w.string = solid(g, once('string', () => new Parts().add(cyl, '#fff6ea', 0, .5, 0, .018, 1, .018).geo()), MAT.matte); w.ball = group(g); mesh(w.ball, a); }
      else if (id === 'muffler' || id === 'bellneck') { g.position.set(0, .79, 0); mesh(g, a); } else if (id === 'sack') { if (c.tail === 'big') { g.position.set(0, .38, -.12); g.scale.setScalar(1.12); } mesh(g, a); } else if (id === 'key') { g.position.set(0, .82, -.52); g.scale.setScalar(1.55); w.turn = group(g); mesh(w.turn, a); } else { if (id === 'pack') { g.position.set(0, .1, -.06); g.scale.setScalar(1.2); } mesh(g, a); }
    });
    this.collar.visible = this.scarf.visible = look.back !== 'muffler' && look.back !== 'bellneck';
    this.cape = look.back === 'cape'; this.scarf.material = this.cape ? once('cape', () => new T.MeshStandardMaterial({ map: knitTex('#d8344f', '#ffd25e'), side: T.DoubleSide, roughness: .9 })) : this.scarfMat; this.scarf.position.set(this.cape ? 0 : .2, this.cape ? .86 : .72, this.cape ? -.32 : -.34);
    name ||= c.name; if (this.name_ !== name) { this.name_ = name; const k = 'pl' + c.key + name; if (cache.size > 900) for (const q of cache.keys()) if (q.startsWith('pl')) { cache.delete(q); break; } this.plate.material = once(k, () => new T.MeshStandardMaterial({ map: signTex(name, '#fff6e2', c.ink || c.cart, 256, 128), roughness: .4 })); }
  }
  // 멀어지면 그림자와 자잘한 부품을 뺀다
  detail(d, q) {
    const n = d < 12 + q * 6 ? 2 : d < 22 + q * 9 ? 1 : 0; if (this.det === n) return; this.det = n;
    this.traverse(m => { if (!m.isMesh || m.isInstancedMesh) return; m.castWas ??= m.castShadow; m.castShadow = n === 2 && m.castWas; if (m.fine) m.visible = n > 0; });
  }
  setLod(n) { if (this.lodN !== n) { this.lodN = n; this.furs.forEach(f => f.lod(n)); } }
  // k: 카트 상태, env: { count: 출발 전, near: 옆 카트, end: 끝남 }
  update(k, dt, env) {
    dt = Math.min(dt, .034); const a = this.a, t = this.t += dt, c = this.c, v01 = clamp(k.v / 32, 0, 1.4), air = k.alt > .02;
    const acc = (k.v - (a.lv ?? k.v)) / Math.max(dt, .001); a.lv = k.v; a.acc = (a.acc || 0) + (clamp(acc, -40, 40) - (a.acc || 0)) * Math.min(1, dt * 8);
    const boosting = k.boost > 0; if (boosting && !a.wasB) { a.pitchV = (a.pitchV || 0) - 3.4; a.sqV = (a.sqV || 0) - 3; } a.wasB = boosting;
    if (!air && a.wasAir) { a.sqV = (a.sqV || 0) - 6.5; a.susV = (a.susV || 0) - 4; a.landed = true; } a.wasAir = air;
    if (k.hop > a.hop) a.sqV = (a.sqV || 0) + 2; a.hop = k.hop || 0;
    if (a.item && !k.item) a.toss = .45; a.item = k.item; a.toss = Math.max(0, (a.toss || 0) - dt);
    const lv = env.level, rev = env.count ? 1 : 0;
    // 차체: 속도 변화에 따라 앞뒤로, 회전에 따라 좌우로 기운다
    spring(a, 'pitch', clamp(-a.acc * .006, -.16, .12) + (boosting ? -.09 : 0) + (air ? clamp(-k.vy * .035, -.3, .3) : 0), dt, 120, 11);
    spring(a, 'roll', (k.drift ? k.drift * -.17 : k.steer * -.09 * v01), dt, 110, 10); spring(a, 'sus', 0, dt, 260, 15); spring(a, 'sq', 0, dt, 240, 13);
    spring(a, 'yaw', k.drift * -(.33 + lv * .04), dt, 90, 15);
    const shake = Math.sin(t * 47) * .011 * (1 + rev * 1.5 + (boosting ? 1.6 : 0)) + (Math.abs(k.lat) > 10.2 && !air ? Math.sin(t * 31) * .05 * v01 : 0), sq = clamp(a.sq, -.28, .28);
    const lift = clamp((k.alt || 0) * 1.8, 0, 1), pitch = Math.tanh(a.pitch * 4) * .058;
    const travel = clamp(a.sus * .34 + shake * .6, -.045, .043);
    this.chassis.scale.set(1 - sq * .2, 1 + sq * .45, 1 - sq * .12);
    this.chassis.position.y = -.9 + travel - sq * .35;
    this.chassis.rotation.set(pitch * (1 - lift), 0, a.roll * .22);
    // 드리프트할 때 바깥 바퀴를 축으로 안쪽을 살짝 든다. 점프는 바퀴와 차체가 함께 돈다.
    const bank = spring(a, 'bank', -k.drift * .046, dt, 150, 20);
    this.flip.rotation.set(lift * clamp(a.pitch, -.32, .32), a.yaw, bank, 'YXZ');
    this.flip.position.set(0, .9 + Math.abs(Math.sin(bank)) * 1.26, 0);
    if (air && k.trick) { a.trk = Math.min(1, (a.trk || 0) + dt * 2.1); const e = a.trk * a.trk * (3 - 2 * a.trk) * 6.283; if (this.trickKind === 0) this.flip.rotation.y += e; if (this.trickKind === 1) this.flip.rotation.z += e; if (this.trickKind === 2) this.flip.rotation.x -= e; if (this.trickKind === 3) { this.flip.rotation.y += e; this.flip.rotation.z += Math.sin(e) * .5; } } else a.trk = 0;
    this.flip.scale.set(1, 1, 1); const ow = k.spin > 0 ? k.ow : '', F = this.flip;
    if (ow) { // 맞은 종류마다 다르게 반응한다
      const q = clamp(1 - k.spin / OUCH[ow][0], 0, 1), ez = 1 - (1 - q) ** 2;
      if (ow === 'yarn') { F.rotation.y += ez * 12.566; F.rotation.z += Math.sin(q * 14) * (1 - q) * .3; F.position.y += Math.sin(Math.min(1, q * 1.7) * Math.PI) * .8; }
      if (ow === 'soap') { const f = Math.sin(Math.min(1, q * 1.12) * Math.PI); F.rotation.y += ez * 6.283; F.rotation.z += Math.sin(t * 6) * .22 * f; F.position.y += f * 1.5; }
      if (ow === 'ram') { F.rotation.y += ez * 6.283; F.rotation.z += Math.sin(q * 20) * (1 - q) * .4; F.position.y += Math.sin(Math.min(1, q * 1.6) * Math.PI) * .9; }
      if (ow === 'burr') { F.position.y += Math.abs(Math.sin(q * 9.42)) * (1 - q) * 1.1; F.rotation.z += Math.sin(q * 34) * (1 - q) * .32; F.rotation.y += Math.sin(q * 6.283) * .5; }
      if (ow === 'fluff') { F.rotation.x -= ez * 6.283; F.rotation.y += ez * 6.283; F.position.y += Math.sin(Math.min(1, q * 1.35) * Math.PI) * 2.6; }
      if (ow === 'paw') { const e = q - .6, sy = q < .6 ? .2 : clamp(1 - .8 * Math.exp(-e * 11) * Math.cos(e * 34), .2, 1.35); F.scale.set(1 + (1 - sy) * .42, sy, 1 + (1 - sy) * .42); F.position.y = .9 * sy; }
    }
    const it = (n, on, f) => { const g = this.want(n, on); if (g) f(g); };
    it('wrap', ow === 'yarn', g => { g.rotation.y = -t * 9; g.scale.setScalar(Math.min(1, k.spin * 4)); }); it('sud', ow === 'soap' && k.spin > .16, g => { g.position.y = 1.1 + F.position.y - .9; const w = Math.sin(t * 9) * .05; g.scale.set(1 + w, 1 - w, 1 + w); });
    it('mag', k.mag > 1.5 || (k.mag > 0 && t * 8 % 2 > 1), g => { g.position.y = 3.05 + Math.sin(t * 5) * .1; g.rotation.set(-.5, Math.sin(t * 2) * .5, 0); g.scale.setScalar(.95 + Math.sin(t * 14) * .05); });
    it('cans', k.item === 'cans' && k.left > 0, g => { g.rotation.y = t * 2.6; g.children.forEach((m, i) => { m.visible = i < k.left; m.position.set(Math.cos(i * 2.094) * 1.85, Math.sin(t * 5 + i * 2) * .14, Math.sin(i * 2.094) * 1.85); m.rotation.y = t * 3; }); });
    it('rod', k.pull > 0, g => { g.rotation.set(.12 + Math.sin(t * 21) * .035, 0, 0); });
    a.coil = Math.max(0, (a.coil || 0) - dt); it('coil', a.coil > 0 && k.alt > .05, g => { const h = Math.min(k.alt + .3, 2.6) * Math.min(1, a.coil * 5); g.scale.set(1, h, 1); g.position.y = .25 - h; });
    const doze = k.nap > (k.woke || 0) && !ow; it('zz', doze, g => { g.children[0].position.y = Math.sin(t * 3) * .06; for (let i = 1; i < 4; i++) { const u = (t * .7 + i / 3) % 1, m = g.children[i]; m.position.set(.35 + u * .8, .3 + u * 1.1, Math.sin(u * 5) * .15); m.rotation.set(0, Math.PI, Math.sin(t * 3 + i) * .2); m.scale.setScalar(.35 + u * .85); } });
    const turn = clamp(-k.steer * .42 - a.yaw * .55, -.7, .7);
    if (lv) this.glowMat.color.copy(GLOW[lv]).multiplyScalar(1.1 + Math.sin(t * 30) * .4);
    for (const w of this.wheels) {
      w.rotation.y = w.front ? turn : 0;
      w.spin.rotation.x += (k.v / w.R + (rev && !w.front ? 14 : 0)) * dt;
      w.position.y = w.base - lift * .09;
      if (w.glow) w.glow.visible = lv > 0;
    }
    // 운전자
    const steer = k.steer, hit = k.spin > 0, win = env.end && k.rank <= 3, sad = env.end && k.rank > 5, cheer = win || (air && k.trick && this.trickKind !== 1);
    this.swi.rotation.z = -turn * 1.5; spring(a, 'lean', steer * .17 + k.drift * .11 + (hit ? Math.sin(t * 22) * .3 : 0), dt, 70, 9); spring(a, 'bow', boosting ? -.22 : clamp(a.acc * -.009, -.15, .2) + (sad ? .3 : doze ? .34 + Math.sin(t * 3.4) * .1 : .04), dt, 70, 9);
    const bob = win ? Math.abs(Math.sin(t * 7)) * .24 : rev ? Math.abs(Math.sin(t * 5)) * .05 : Math.sin(t * 9) * .012 * (1 + v01);
    this.torso.rotation.set(a.bow, 0, a.lean); this.torso.position.y = bob + clamp(a.sus, -.1, .1) + lift * .1; const br = Math.sin(t * 3) * .014 - sq * .4; this.torso.scale.set(1 - br, 1 + br, 1 - br);
    let look = -steer * .5 - k.drift * .3 - a.yaw * .45; if (env.near && !k.drift && Math.sin(t * .9) > .2) look = clamp(env.near, -1.1, 1.1); if (env.look != null) look = env.look; if (rev) look = Math.sin(t * 1.6) * .6; if (win && env.look == null) look = Math.sin(t * 3) * .4;
    spring(a, 'hy', look, dt, 80, 12); spring(a, 'hz', a.lean * -.65 + (win ? Math.sin(t * 7) * .16 : 0), dt, 60, 7); spring(a, 'hx', -a.bow * .8 + (air ? -.18 : 0) + (sad ? .32 : doze ? .55 + Math.sin(t * 3.4) * .16 : 0) + (hit ? Math.sin(t * 25) * .2 : 0) + (env.say ? Math.sin(t * 13) * .16 : 0), dt, 80, 8); this.head.rotation.set(a.hx, a.hy, a.hz); this.head.scale.set(1 + br, 1 - br, 1 + br);
    // 손으로 잡는 핸들 위 두 점을 몸통 기준으로 옮긴다. 손을 흔들 때만 핸들을 놓는다.
    invTorso.copy(this.torso.quaternion).invert();
    for (const arm of this.arms) {
      const i = arm.s;
      let x, y, reach = 1;
      if (cheer) { x = -1.9 + Math.sin(t * 14 + i) * .25; y = i * .35; }
      else if (a.toss > 0 && i > 0) { x = -2.4 + (1 - a.toss / .45) * 3; y = 0; }
      else if (lv === 3 && i === k.drift) { x = -1.7 + Math.sin(t * 16) * .15; y = i * .3; }
      else if (env.say && i > 0) { x = -1.05 + Math.sin(t * 5.3) * .4; y = i * (.15 + Math.sin(t * 3.7) * .25); }
      else if (hit) { x = -1.3 + Math.sin(t * 24 + i * 2) * .5; y = i * .7; }
      else {
        const grip = V3.set(i * .27, 0, 0).applyQuaternion(this.swi.quaternion).applyQuaternion(this.sw.quaternion).add(this.sw.position);
        grip.sub(this.rider.position).sub(this.torso.position).applyQuaternion(invTorso).divide(this.torso.scale).sub(arm.position);
        x = Math.atan2(-grip.y, grip.z);
        y = Math.atan2(grip.x, Math.hypot(grip.y, grip.z));
        reach = clamp(grip.length() / .49, .75, 1.38);
      }
      const e = Math.min(1, dt * 24);
      arm.rotation.set(arm.rotation.x + (x - arm.rotation.x) * e, arm.rotation.y + (y - arm.rotation.y) * e, 0);
      arm.scale.z += (reach - arm.scale.z) * e;
    }
    // 귀와 꼬리는 한 박자 늦게 따라온다
    const wind = v01 * .28 + (boosting ? .28 : 0), long = c.ears === 'long' ? 1.6 : c.ears === 'flop' ? 1.3 : c.ears === 'pig' ? 1.7 : c.ears === 'lock' ? 1.1 : c.ears === 'nub' ? 0 : .7, hang = HANG[c.ears] ? -1 : 1; spring(a, 'ex', -wind * long + clamp(a.acc * -.012, -.4, .4) + (air ? k.vy * -.03 : 0) + a.sqV * .02, dt, 95, 6); spring(a, 'ez', a.lean * -1.2 * long, dt, 85, 6);
    this.ears.forEach((e, i) => { const tw = Math.max(0, Math.sin(t * 1.3 + i * 2.2) - .94) * 6 * Math.sin(t * 40); e.rotation.set(clamp(a.ex * hang, -1.2, 1.2) + (win ? Math.sin(t * 14) * .1 : 0), 0, e.rest + a.ez * .6 + e.s * ((c.ears === 'flop' || c.ears === 'pig' ? .5 + .2 * Math.sin(t * 19) : .1) * wind * 1.8 + tw * .1)); });
    spring(a, 'tz', a.lean * -1.5 + Math.sin(t * (win ? 13 : 3.4)) * (win ? .5 : .16), dt, 45, 5); const nT = this.tail.length; this.tail.forEach((g, i) => { if (c.tail === 'hair') { g.rotation.set((i ? .02 - wind * .16 : .34 + wind * 1.25 + clamp(a.acc * .01, -.2, .3) + (air ? k.vy * -.03 : 0)) + Math.sin(t * 8 - i * 1.1) * .06 * (.3 + v01), 0, a.tz * (i ? .22 : .3)); return; } const u = c.tail === 'big' ? .1 : c.tail === 'curl' ? -.62 : c.tail === 'thick' ? .16 : -.12; g.rotation.set(i ? u + Math.sin(t * 7 - i) * .07 * (1 + v01) - wind * .16 : (c.tail === 'big' ? -.35 : c.tail === 'curl' ? -.5 : c.tail === 'thick' ? -1.05 : -.75) - wind * .5, 0, a.tz * (i ? .55 : .5) / Math.max(1, nT / 3)); });
    if (this.scarf.visible) {
      const s = this.scarf.geometry.attributes.position, L = this.cape ? 1.15 : 1.25;
      const dr = 1 - clamp(v01 * 1.2 + (boosting ? .3 : 0), 0, 1);
      for (let j = 0; j <= 8; j++) {
        const u = j / 8, wave = Math.sin(t * 15 - u * 6) * .15 * u * (.35 + v01);
        const y = -u * L * dr * (this.cape ? .5 : .75) + wave;
        const z = -u * L * (1 - dr * .72) - (this.cape ? .34 * (1 - (1 - u) ** 6) : 0);
        for (let e = 0; e < 2; e++) {
          const x = (e - .5) * (this.cape ? .46 + u * .91 : .24) + wave * (this.cape ? .3 : .7) - a.lean * 1.2 * u * u;
          s.setXYZ(j * 2 + e, x, y + (this.cape ? Math.sin(t * 11 - u * 4 + e * 1.6) * .09 * u : 0), z);
        }
      }
      s.needsUpdate = true;
      this.scarf.geometry.computeVertexNormals();
    }
    const W = this.wear.back; if (W?.flap) { const f = W.id === 'fairy' ? 1 : .8, sp = air || boosting ? 22 : 5 + v01 * 5; a.fl = (a.fl || 0) + dt * sp; W.flap.forEach((g, i) => { g.rotation.set(-.12 - v01 * .1, (i ? 1 : -1) * (.32 + v01 * .25 + Math.sin(a.fl) * .42 * f), 0); }); }
    if (W?.turn) W.turn.rotation.z += dt * (1.2 + k.v * .16); if (W?.ball) { spring(a, 'bx', a.lean * -1.6, dt, 26, 3); spring(a, 'bz', -.12 - v01 * .55 + a.acc * -.006, dt, 26, 3); const L = 2.15, x = clamp(a.bx, -.9, .9) * L * .6, z = clamp(a.bz, -1, .4) * L, y = Math.sqrt(Math.max(.6, L * L - x * x - z * z)) + Math.sin(t * 2) * .05; W.ball.position.set(x, y, z); W.ball.rotation.set(z * .3, 0, -x * .3); V3.set(0, -.55, 0).applyQuaternion(W.ball.quaternion).add(W.ball.position); W.string.scale.y = V3.length(); W.string.quaternion.setFromUnitVectors(UP, V3.normalize()); }
    if (this.wear.hat) { spring(a, 'ht', a.lean * -.35 + a.sqV * .004, dt, 120, 8); this.wear.hat.g.rotation.set(clamp(a.ex * -.12, -.12, .16), 0, clamp(a.ht, -.2, .2)); }
    this.blink -= dt; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3; const sh = this.blink < .12 || hit || doze; this.eyes.scale.y += ((sh ? .1 : boosting || k.drift ? .8 : air ? 1.14 : 1) - this.eyes.scale.y) * Math.min(1, dt * 30);
    this.stars.visible = (hit && ow !== 'soap') || (!hit && k.inv > 1.4 && k.hits > 0 && !(k.shield > 0)); this.stars.rotation.y = t * 6;
    const big = k.big > 0; a.big = (a.big || 0) + ((big ? 1 : 0) - (a.big || 0)) * Math.min(1, dt * 9); if (big && this.fluffy) this.fluffy(); this.fluff.visible = a.big > .03; this.flip.visible = a.big < .8; this.fluff.scale.setScalar(Math.max(.01, a.big * (1 + Math.sin(t * 18) * .04))); if (big) { this.fluff.rotation.x += k.v * dt * .55; this.fluff.position.y = 1.9 + Math.abs(Math.sin(t * 9)) * .55; }
    this.bubble.visible = k.shield > 1.5 || (k.shield > 0 && t * 8 % 2 > 1); this.bubble.scale.setScalar(1 + Math.sin(t * 5) * .03); this.bubble.material.uniforms.t.value = t;
    const landed = a.landed; a.landed = false; return landed;
  }
}
export { wrap };
