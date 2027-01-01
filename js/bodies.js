// 카트 차체 여섯 가지. 바퀴와 운전석 위치는 모두 같아서 동작을 함께 쓴다.
import * as T from '../vendor/three.min.js';
import { Parts, rbox, warp, tube, orb as ball, lowball, cyl, cone, ring, slab } from './shapes.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dark = '#2b2733', cr = '#dfe3ea', seat = '#6b4a3a', side = [-1, 1];
const paw = (p, col, x, y, z, s, rx = 0) => { p.add(ball, col, x, y, z, s, s * .32, s * .85, rx); for (const [u, v] of [[-1.1, .9], [-.4, 1.4], [.4, 1.4], [1.1, .9]]) p.add(ball, col, x + u * s, y - Math.sin(rx) * v * s, z + Math.cos(rx) * v * s, s * .34, s * .27, s * .42, rx); };
// 바닥, 좌석, 차축, 앞뒤 보호대
function frame(m, k, pipes = true) {
  m.add(rbox(1.5, .2, 3.1, .09), dark, 0, .38, .05).add(warp(rbox(.92, .85, .2, .09, 3), v => { v.x *= 1 - clamp(v.y, 0, 1) * .3; }), seat, 0, 1.1, -.8, 1, 1, 1, -.2).add(rbox(.95, .2, .8, .09), seat, 0, .72, -.36);
  for (const s of side) { k.add(tube([[s * .4, .42, 1.12], [s * 1, .42, 1.12]], .06, 4), cr).add(tube([[s * .4, .5, -1.1], [s * 1.06, .5, -1.1]], .07, 4), cr); if (pipes) k.add(tube([[s * .28, .72, -1.1], [s * .42, .8, -1.5], [s * .44, 1.02, -1.78]], .1), cr).add(cyl, dark, s * .445, 1.045, -1.81, .082, .06, .082, -.7); }
  k.add(tube([[-.62, .42, 1.55], [-.52, .44, 2.1], [0, .46, 2.24], [.52, .44, 2.1], [.62, .42, 1.55]], .075, 18), cr).add(tube([[-.8, .5, -1.5], [-.7, .5, -1.86], [.7, .5, -1.86], [.8, .5, -1.5]], .07, 14), cr).add(cyl, cr, 0, 1.035, .525, .042, .69, .042, .62 - Math.PI / 2);
}
const BODY = [
  // 솜방망이
  (c, p, m, k) => {
  // 앞코: 앞으로 갈수록 좁고 낮아지는 유선형
  p.add(warp(rbox(1.36, .56, 1.75, .24, 3), v => { const t = clamp((v.z + .87) / 1.75, 0, 1); v.x *= 1 - t * .42; v.y = v.y * (1 - t * .36) - t * t * .13; }), c.cart, 0, .68, 1.12);
  p.add(warp(rbox(.34, .1, 1.5, .045), v => { v.y -= clamp((v.z + .75) / 1.5, 0, 1) ** 2 * .22; }), c.trim, 0, .945, 1.05);
  for (const s of [-1, 1]) {
    p.add(warp(rbox(.5, .44, 1.75, .2, 3), v => { v.x += s * Math.cos(v.z * 1.5) * .1; }), c.cart, s * .84, .56, .02);
    p.add(rbox(.1, .1, 1.3, .045), c.trim, s * 1.13, .62, .02);
    for (const [x, y, z, R, w] of [[1.0, .42, 1.12, .56, .42], [1.06, .5, -1.1, .65, .52]]) p.add(warp(slab(w, .12, 2, .055, 14), v => { const a = v.z * 1.05, q = R + v.y; v.y = Math.cos(a) * q; v.z = Math.sin(a) * q; }), c.cart, s * x, y, z);
    k.add(tube([[s * .5, 1.0, -1.45], [s * .5, 1.26, -1.75]], .045, 6), cr);
  }
  p.add(warp(rbox(1.7, .09, .44, .04, 3), v => { v.y += v.x * v.x * .16; v.z += v.x * v.x * .12; }), c.trim, 0, 1.24, -1.78, 1, 1, 1, -.2);
  p.add(warp(rbox(1.5, .62, 1.15, .28, 3), v => { const q = clamp((-v.z + .5) / 1.1, 0, 1); v.x *= 1 - q * .22; v.y = v.y * (1 - q * .3) - q * .05; }), c.cart, 0, .84, -1.2); // 둥근 꼬리
  for (const s of [-1, 1]) p.add(ball, c.cart, s * .4, 1.12, -1.02, .27, .2, .42).add(ball, '#2b2733', s * .4, 1.15, -.86, .17, .14, .3);
  p.add(warp(rbox(1.0, .95, .26, .12, 3), v => { v.x *= 1 - clamp(v.y, 0, 1) * .3; }), c.cart, 0, 1.12, -.92, 1, 1, 1, -.2);
  // 발바닥 문장
  p.add(ball, c.trim, 0, .915, 1.0, .19, .06, .16); for (const [x, z] of [[-.21, 1.17], [-.075, 1.27], [.075, 1.27], [.21, 1.17]]) p.add(ball, c.trim, x, .895 - (z - 1) * .12, z, .066, .05, .08);
  frame(m, k);
  },
  // 골판지 상자: 접힌 날개, 테이프, 고양이 귀
  (c, p, m, k) => {
    frame(m, k, false); const a = '#cf9f63', b = '#b98549', in_ = '#e0b67c';
    m.add(rbox(1.62, .74, .1, .03), a, 0, .8, 1.72).add(rbox(1.62, .8, .1, .03), a, 0, .82, -1.5).add(rbox(1.62, .08, 1.15, .03), a, 0, 1.16, 1.16, 1, 1, 1, .04);
    for (const s of side) {
      m.add(rbox(.1, .74, 3.24, .03), a, s * .8, .8, .1).add(rbox(.07, .5, 1.6, .02), in_, s * 1.02, 1.16, -.45, 1, 1, 1, 0, 0, s * -.95).add(rbox(.02, .1, 3, .01), b, s * .86, .55, .1);
      m.add(new T.ConeGeometry(.34, .62, 3), a, s * .5, 1.42, 1.62, 1, 1, .3).add(new T.ConeGeometry(.2, .38, 3), '#f0a3a0', s * .5, 1.38, 1.7, 1, 1, .2);
      m.add(cyl, '#d9b483', s * .45, .95, -1.75, .17, .62, .17, 1.4).add(cyl, dark, s * .45, .9, -2.05, .13, .06, .13, 1.4); // 휴지심 배기통
      for (const z of [-.9, .1, 1.1]) m.add(rbox(.02, .26, .05, .01), b, s * .86, .92, z).add(rbox(.02, .05, .2, .01), b, s * .86, 1.05, z);
    }
    m.add(rbox(1.5, .06, .5, .02), in_, 0, 1.32, -1.74, 1, 1, 1, -.7);
    p.add(rbox(.34, .05, 1.2, .02), c.cart, 0, 1.2, 1.15, 1, 1, 1, .04).add(rbox(.34, .5, .05, .02), c.cart, 0, .96, 1.78).add(rbox(.34, .82, .04, .015), c.cart, 0, .82, -1.56);
    for (const s of side) p.add(rbox(.04, .34, .34, .015), c.cart, s * .87, .8, .75).add(ball, dark, s * .36, .92, 1.78, .1, .13, .03); paw(p, c.trim, 0, 1.25, 1.0, .16, .04);
  },
  // 털슬리퍼: 둥근 앞코, 복슬한 테두리, 토끼 귀
  (c, p, m, k) => {
    frame(m, k); m.add(warp(rbox(1.72, .26, 3.7, .12, 3), v => { const q = 1 - (v.z / 2.4) ** 2 * .35; v.x *= q; }), '#f3dfc4', 0, .42, .08);
    m.add(warp(new T.SphereGeometry(1, 28, 16), v => { v.y = Math.max(v.y, -.3); }), c.cart, 0, .66, 1.0, .96, .72, 1.12);
    m.add(warp(rbox(1.62, .72, 1.7, .32, 4), v => { const q = clamp((-v.z) / .85, 0, 1); v.x *= 1 - q * .16; }), c.cart, 0, .8, -.98);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, z = -.38 + Math.cos(a) * 1.02, x = Math.sin(a) * .86; m.add(lowball, '#fff8ee', x, 1.1 + (z > .2 ? .12 : 0), z, .21 + (i % 3) * .02); }
    for (const s of side) { m.add(ball, c.cart, s * .3, 1.72, .95, .14, .46, .1, -.35, 0, s * -.25).add(ball, '#ffb9c8', s * .3, 1.72, 1.02, .08, .34, .06, -.35, 0, s * -.25); p.add(ball, dark, s * .3, .98, 1.86, .085, .11, .05).add(ball, '#ffffff', s * .3 + .03, 1.03, 1.9, .03); m.add(ball, '#ffb3bf', s * .5, .82, 1.84, .12, .07, .05); }
    p.add(ball, '#ff7d93', 0, .88, 2.06, .1, .07, .06); m.add(ball, '#fff8ee', 0, 1.16, -1.84, .32);
    for (const s of side) m.add(rbox(.46, .3, 1.2, .14, 3), c.trim, s * .95, .52, .02);
  },
  // 통조림 로켓: 둥근 캔 앞머리, 큰 분사구, 지느러미
  (c, p, m, k) => {
    frame(m, k, false); k.add(cyl, '#e9edf2', 0, .74, 1.12, .92, .5, .92, .06).add(ring, '#f7f9fb', 0, .99, 1.13, .87, .87, .4, Math.PI / 2 + .06).add(ring, '#c5cbd6', 0, .5, 1.1, .9, .9, .4, Math.PI / 2 + .06);
    p.add(new T.CylinderGeometry(.935, .935, .34, 32, 1, true), c.cart, 0, .74, 1.12, 1, 1, 1, .06).add(new T.CylinderGeometry(.945, .945, .09, 32, 1, true), c.trim, 0, .74, 1.12, 1, 1, 1, .06);
    k.add(new T.TorusGeometry(.17, .035, 6, 20), '#c5cbd6', 0, 1.04, 1.42, 1, 1, 1, Math.PI / 2).add(cyl, '#c5cbd6', 0, 1.02, 1.18, .07, .05, .07);
    p.add(ball, c.trim, 0, 1.0, .82, .28, .03, .15).add(cone, c.trim, .33, 1.0, .82, .14, .2, .03, 0, 0, 1.57); // 뚜껑의 물고기 그림
    p.add(warp(rbox(1.5, .66, 1.5, .3, 4), v => { v.x *= 1 - clamp(-v.z, 0, 1) * .12; }), c.cart, 0, .8, -1.0);
    for (const s of side) {
      k.add(cyl, '#dfe3ea', s * .52, .98, -1.35, .33, 1.1, .33, Math.PI / 2).add(new T.CylinderGeometry(.42, .3, .34, 20, 1, true), '#aeb5c2', s * .52, .98, -1.98, 1, 1, 1, -Math.PI / 2).add(ring, '#f7f9fb', s * .52, .98, -1.0, .33, .33, .5); p.add(ball, '#ff9a2e', s * .52, .98, -1.92, .24, .24, .06);
      p.add(new T.CapsuleGeometry(.24, 1.15, 5, 14), c.cart, s * .95, .58, .02, 1, 1, 1, Math.PI / 2).add(rbox(.05, .5, .72, .02), c.trim, s * .95, 1.0, -1.45, 1, 1, 1, .5, 0, s * -.25);
    }
    p.add(warp(rbox(.08, .85, .9, .03), v => { v.z -= v.y * .55; }), c.trim, 0, 1.55, -1.5);
  },
  // 뜨개 바구니: 엮은 테두리, 털실공, 뜨개바늘 날개
  (c, p, m, k) => {
    frame(m, k);
    // 한 줄로 이어서 엮은 테두리와 그 사이를 지나는 세로 줄
    const wicker = (i, j, d) => {
      const a = i * Math.PI / 12, x = Math.sin(a), z = Math.cos(a);
      return [x * ((.84 + j * .035) * (1 + .26 * z * z) + d), .5 + j * .145, .05 + z * ((1.68 + j * .03) * (1 + .26 * x * x) + d)];
    };
    for (let j = 0; j < 5; j++) {
      const row = Array.from({ length: 48 }, (_, i) => wicker(i / 2, j, Math.cos(i * Math.PI / 2 + j * Math.PI) * .026));
      m.add(tube(row, .088, 96, 7, true), j % 2 ? '#c8894b' : '#dfab68');
    }
    for (let i = 0; i < 24; i++) {
      const rib = Array.from({ length: 5 }, (_, j) => wicker(i, j, (i + j) % 2 ? .065 : -.065));
      m.add(tube(rib, .046, 12, 5), '#a96836');
    }
    m.add(rbox(1.5, .5, .1, .04), '#8a5a2c', 0, .75, 1.55).add(rbox(1.2, .1, 1.0, .04), '#8a5a2c', 0, .95, 1.1);
    const yarn = (x, y, z, r, col, col2) => { m.add(ball, col, x, y, z, r); for (let i = 0; i < 7; i++) m.add(new T.TorusGeometry(r * .97, r * .075, 5, 22), i % 2 ? col : col2, x, y, z, 1, 1, 1, i * .9, i * 1.4); };
    yarn(-.36, 1.2, 1.12, .42, c.cart, c.trim); yarn(.42, 1.14, 1.2, .34, c.trim, c.cart); yarn(.02, 1.1, 1.56, .26, '#fff3e0', c.cart); yarn(-.5, 1.15, -1.35, .32, c.trim, c.cart); yarn(.5, 1.15, -1.35, .32, c.cart, c.trim);
    for (const s of side) { p.add(cyl, c.cart, 0, 1.75, -1.62, .05, 2.5, .05, 0, 0, s * 1.05).add(ball, c.trim, s * 1.12, 2.38, -1.62, .15); m.add(rbox(.42, .28, 1.2, .12, 3), c.cart, s * .98, .5, .02); }
    m.add(new T.TorusGeometry(.86, .07, 8, 30, Math.PI), '#8a5a2c', 0, 1.1, -1.05, 1, .75, 1);
  },
  // 황금 방울: 물방울 모양 금빛 차체, 리본, 왕관 날개
  (c, p, m, k, g) => {
    frame(m, k); const gold = '#ffc62e';
    g.add(warp(new T.SphereGeometry(1, 32, 20), v => { const t = clamp(v.z, 0, 1); v.x *= 1 - t * t * .35; v.y *= v.y > 0 ? 1 - t * .3 : .75; }), gold, 0, .66, .85, .86, .56, 1.45);
    g.add(warp(rbox(1.56, .74, 1.45, .36, 5), v => { const q = clamp((-v.z + .4) / 1.1, 0, 1); v.x *= 1 - q * .2; v.y *= 1 - q * .18; }), gold, 0, .84, -1.05);
    g.add(ring, '#ffe07a', 0, .66, 1.18, .78, .5, .35); p.add(rbox(1.1, .05, .1, .02), dark, 0, .6, 2.12).add(ball, dark, 0, .6, 2.14, .14, .14, .1);
    for (const s of side) {
      g.add(warp(rbox(.44, .34, 1.7, .16, 4), v => { v.x += s * Math.cos(v.z * 1.6) * .1; }), gold, s * .88, .54, .02); for (const [x, y, z, R, w] of [[1.0, .42, 1.12, .56, .4], [1.06, .5, -1.1, .65, .5]]) g.add(warp(slab(w, .12, 2, .055, 14), v => { const a = v.z * .85, q = R + v.y; v.y = Math.cos(a) * q; v.z = Math.sin(a) * q; }), gold, s * x, y, z);
      p.add(rbox(.06, .1, 1.5, .03), c.cart, s * 1.12, .62, .02).add(ball, c.cart, s * .3, 1.24, .52, .3, .17, .1, 0, 0, s * .35); k.add(tube([[s * .5, 1.0, -1.45], [s * .55, 1.4, -1.7]], .05, 6), cr);
    }
    p.add(ball, c.cart, 0, 1.22, .54, .12, .12, .12).add(warp(rbox(1.9, .1, .46, .04, 3), v => { v.y += v.x * v.x * .1; }), c.cart, 0, 1.42, -1.72, 1, 1, 1, -.2);
    for (let i = -2; i < 3; i++) g.add(cone, gold, i * .36, 1.72 + i * i * .05, -1.74, .15, .42, .1).add(ball, ['#ff5d7d', '#4fd6e8', '#ff5d7d'][(i + 2) % 3], i * .36, 1.96 + i * i * .05, -1.74, .075);
  },
];
export function cartGeo(c, kind = 0) {
  const p = new Parts(), m = new Parts(), k = new Parts(), g = new Parts(); BODY[kind](c, p, m, k, g);
  const [x, y, z] = [[.34, .695, 1.86], [.6, .72, 1.78], [.36, .62, 2.02], [.36, .62, 1.98], [.36, .66, 1.8], [.36, .74, 2.02]][kind];
  const lights = new Parts(), tail = new Parts(), plateY = kind === 3 ? .54 : .66;
  // 번호판과 뒷등이 보호대에 붙도록 한다. 로켓은 분사구 아래에 단다.
  m.add(rbox(1.46, .21, .34, .075, 1), dark, 0, plateY - .035, -1.765)
   .add(rbox(.72, .38, .15, .065, 2), dark, 0, plateY, -1.89);
  for (const s of side) {
    k.add(cyl, cr, s * x, y, z - .075, .15, .2, .15, Math.PI / 2);
    lights.add(lowball, '#fff3c0', s * x, y, z + .015, .128, .128, .07);
    tail.add(rbox(.265, .115, .065, .032, 2), '#ff2a2a', s * .535, plateY - .035, -1.941);
  }
  return { paint: p.geo(), matte: m.geo(), metal: k.geo(), gold: g.p.length ? g.geo() : null, lights: lights.geo(), tail: tail.geo(), plateY };
}
export function wheelGeo(c, R, W) {
  // 무늬 끝까지가 바퀴 반지름이다
  const pr = [[.62, -.5], [.85, -.5], [.93, -.41], [.95, -.28], [.95, .28], [.93, .41], [.85, .5], [.62, .5]].map(([r, y]) => new T.Vector2(r * R, y * W));
  const tyre = new Parts().add(new T.LatheGeometry(pr, 24), '#292735', 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2);
  const block = new T.BoxGeometry(W * .4, .032, R * .2), spoke = new T.BoxGeometry(.052, R * .45, R * .18);
  const rim = new Parts(), stripe = new T.RingGeometry(R * .72, R * .79, 24), cap = new T.CylinderGeometry(1, 1, 1, 8);
  for (const s of side) {
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, r = R - .022;
      tyre.add(block, '#403d49', s * W * .22, Math.cos(a) * r, Math.sin(a) * r, 1, 1, 1, a, s * .27);
    }
    tyre.add(stripe, c.trim, s * (W * .5 + .002), 0, 0, 1, 1, 1, 0, s * Math.PI / 2);
    rim.add(ring, cr, s * W * .47, 0, 0, R * .56, R * .56, .16, 0, Math.PI / 2)
       .add(cyl, c.cart, s * W * .46, 0, 0, R * .215, .08, R * .215, 0, 0, Math.PI / 2)
       .add(cap, cr, s * W * .46 + s * .04, 0, 0, R * .098, .025, R * .098, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4;
      rim.add(spoke, cr, s * W * .43, Math.cos(a) * R * .35, Math.sin(a) * R * .35, 1, 1, 1, a);
    }
  }
  rim.add(cyl, '#4a4653', 0, 0, 0, R * .625, W * .7, R * .625, 0, 0, Math.PI / 2);
  return [tyre.geo(), rim.geo()];
}
