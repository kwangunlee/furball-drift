// 아이템 모양: 밤송이, 왕발, 자석, 캔, 스프링, 졸음 구름
import * as T from '../vendor/three.min.js';
import { Parts, Blob, orb as ball, lowball, cyl, cone, tube, rbox } from './shapes.js';
const cache = new Map(), once = f => () => cache.get(f) || (cache.set(f, f()), cache.get(f));
// 가시를 바깥으로 눕히려면 축을 직접 돌려야 한다
const spike = (p, col, dir, at, w, l) => { const g = new T.ConeGeometry(w, l, 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir)); p.add(g, col, dir.x * at, .55 + dir.y * at, dir.z * at); };
export const burrGeo = once(() => {
  const p = new Parts().add(ball, '#7d8f35', 0, .55, 0, .52); for (let i = 0; i < 90; i++) { const y = 1 - 2 * (i + .5) / 90, r = Math.sqrt(1 - y * y), a = i * 2.4; if (y > .66) continue; spike(p, i % 3 ? '#8fa03c' : '#ccd672', new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), .64, .06, .38); }
  for (const [x, z, a] of [[-.17, .05, .3], [.18, -.04, -.35]]) p.add(ball, '#8a4620', x, .98, z, .22, .25, .2, 0, 0, a).add(lowball, '#f2c79a', x * .7, 1.1, z + .12, .06, .1, .05); return p.geo();
});
export const pawGeo = once(() => { // 하늘에서 내려오는 고양이 앞발. 아래로 뻗은 팔 끝이 원점이다
  const F = '#f7a64a', C = '#fff3e0', S = '#d97a24', arm = new Parts(), foot = new Blob(12, .5, 26), pads = new Parts(); foot.add(ball, C, 0, 1.35, 0, 2.5, 1.35, 2.2);
  for (const x of [-1.65, -.58, .58, 1.65]) foot.add(ball, C, x, 1.0, 1.75 - Math.abs(x) * .3, .86, 1, 1); foot.add(ball, F, 0, 3.1, -.35, 2.1, 1.7, 2);
  const R = y => 1.3 + y * .05, wall = new T.CylinderGeometry(R(36), R(0), 36, 26, 1, true); arm.add(wall, F, 0, 21, -.35);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const y = 5.5 + i * 3.6, r = R(y - 3) + .02; arm.add(new T.CylinderGeometry(r + .05, r, 1.15, 14, 1, true, 0, 1.5), S, 0, y, -.35, 1, 1, 1, 0, s > 0 ? .75 : 3.9, 0); } // 양옆 줄무늬
  pads.add(ball, '#ff8fa8', 0, .22, -.25, 1.05, .28, .85); for (const x of [-1.6, -.56, .56, 1.6]) pads.add(ball, '#ff8fa8', x, .25, 1.75 - Math.abs(x) * .3, .42, .24, .48);
  return [foot.geo(), arm.geo(), pads.geo()];
});
export const magnetGeo = once(() => { const p = new Parts().add(new T.TorusGeometry(.5, .2, 12, 26, Math.PI), '#e8354a', 0, .1, 0); for (const s of [-1, 1]) p.add(cyl, '#e8354a', s * .5, -.12, 0, .2, .45, .2).add(cyl, '#f2f4fa', s * .5, -.46, 0, .205, .26, .205); return p.add(ball, '#ff98a4', -.33, .5, .14, .05, .16, .05, 0, 0, -.8).geo(); });
export const rodGeo = once(() => new Parts().add(tube([[.75, 1.0, -.3], [.85, 2.2, .1], [1.0, 3.3, .75], [1.1, 3.75, 1.6]], .05, 16, 6), '#b9773f').add(cyl, '#3b2340', .75, .95, -.32, .1, .5, .1, .2).add(ball, '#ffc93c', 1.1, 3.75, 1.6, .09).geo());
export const canGeo = once(() => { const p = new Parts().add(cyl, '#ef6a6f', 0, 0, 0, .3, .3, .3).add(cyl, '#fff3e0', 0, 0, 0, .305, .11, .305); for (const y of [-.15, .15]) p.add(new T.TorusGeometry(.29, .035, 6, 22), '#e6e9f2', 0, y, 0, 1, 1, 1, Math.PI / 2); p.add(cyl, '#dfe3ee', 0, .15, 0, .27, .02, .27).add(ball, '#35a0b8', .0, 0, .31, .12, .05, .02).add(cone, '#35a0b8', -.14, 0, .305, .05, .08, .02, 0, 0, -1.57); return p.geo(); });
export const coilGeo = once(() => { const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.2832 * 4.5; pts.push([Math.cos(a) * .72, i / 60, Math.sin(a) * .72]); } return new Parts().add(tube(pts, .075, 150, 6), '#5fd0ff').geo(); });
export const cloudGeo = once(() => new Blob(9, .16).add(ball, '#d9ccff', 0, 0, 0, .62, .34, .42).add(ball, '#e6dcff', -.45, -.03, .02, .36, .26, .3).add(ball, '#cbbcfa', .46, -.02, 0, .38, .28, .32).add(ball, '#efe8ff', .1, .2, 0, .36, .3, .32).geo());
export const zGeo = once(() => new Parts().add(rbox(.34, .085, .07, .03, 1), '#8a6bf0', 0, .15, 0).add(rbox(.34, .085, .07, .03, 1), '#8a6bf0', 0, -.15, 0).add(rbox(.4, .085, .07, .03, 1), '#8a6bf0', 0, 0, 0, 1, 1, 1, 0, 0, .82).geo());
export const wrapGeo = once(() => { const p = new Parts(); for (let i = 0; i < 9; i++) p.add(new T.TorusGeometry(1.35, .06, 6, 34), ['#ff7a98', '#e8385e', '#ffb3c4'][i % 3], 0, .75 + (i - 4) * .12, -.1, 1, 1.15, 1, 1.5708 + Math.sin(i * 1.9) * .45, Math.cos(i * 2.3) * .4, 0); return p.geo(); });
export const featherGeo = once(() => { const p = new Parts().add(ball, '#ffc93c', 0, 0, 0, .13); for (const [x, c] of [[-.5, '#35c4d8'], [0, '#ff6f91'], [.5, '#8f6be0']]) p.add(ball, c, Math.sin(x) * .38, -.36, 0, .1, .4, .04, 0, 0, x); return p.geo(); });
