// 꾸미기 물건의 모양. 모자는 머리 위 테두리가 원점이고, 안경은 두 눈 사이가 원점이다. 카메라가 주로 뒤에서 보므로 뒷모습도 살린다.
import * as T from '../vendor/three.min.js';
import { Parts, Blob, pillow, rbox, tube, warp, orb as ball, lowball, cyl, cone } from './shapes.js';
const side = [-1, 1], ringG = (r, t, a = 6.2832, s = 30) => new T.TorusGeometry(r, t, 8, s, a), flat = Math.PI / 2;
const paw = (p, col, x, y, z, k, rx = 0, ry = 0) => { p.add(ball, col, x, y - .03 * k, z, .1 * k, .08 * k, .04 * k, rx, ry); for (const [a, b] of [[-.1, .06], [-.035, .11], [.035, .11], [.1, .06]]) p.add(lowball, col, x + a * k, y + b * k, z, .035 * k, .045 * k, .03 * k, rx, ry); return p; };
const starG = pillow(Array.from({ length: 10 }, (_, i) => { const a = -i * .6283, r = i % 2 ? .5 : 1; return [Math.sin(a) * r, Math.cos(a) * r]; }), .3);
const heartG = pillow(Array.from({ length: 26 }, (_, i) => { const a = -i / 26 * 6.2832; return [Math.sin(a) ** 3 * 1.02, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + .1]; }), .28);
const dome = (r, h, from = 0) => new T.SphereGeometry(r, 26, 12, 0, 6.2832, 0, 1.5708 - from).scale(1, h, 1);
// 모자마다 재질별로 나눠 담는다
const HAT = {
  cap(m) {
    m.matte.add(dome(.6, .78), '#e5484d', 0, 0, 0).add(ringG(.595, .035), '#c73a40', 0, .02, 0, 1, 1, 1, flat).add(ball, '#fff3e0', 0, .475, 0, .07, .04, .07);
    m.matte.add(warp(new T.CylinderGeometry(.5, .5, .06, 28, 1, false, -flat, Math.PI), v => { v.y -= v.x * v.x * .32; v.z *= .95; }), '#c73a40', 0, .04, .42, 1.06, 1, 1, .1);
    for (const a of [0, 1.047, 2.094]) m.matte.add(ringG(.602, .012, Math.PI, 20), '#ff8d86', 0, 0, 0, 1, .78, 1, 0, a);
    paw(m.matte, '#fff3e0', 0, .24, .56, 1.5, -.4);
  },
  ribbon(m) {
    for (const s of side) m.matte.add(ball, '#ff5f8f', s * .34, .3, -.02, .34, .25, .13, 0, 0, s * .35).add(ball, '#ff8fb2', s * .36, .31, .05, .21, .14, .09, 0, 0, s * .35).add(ball, '#e5487a', s * .2, .06, -.08, .11, .28, .06, .2, 0, s * .5);
    m.matte.add(ball, '#e5487a', 0, .27, .02, .13, .14, .13);
  },
  sprout(m) {
    m.matte.add(tube([[0, .02, 0], [.03, .22, -.02], [0, .4, 0]], .04, 10, 7), '#5fae3c').add(ball, '#7cc94f', -.21, .47, 0, .24, .075, .14, 0, 0, -.45).add(ball, '#97de62', .21, .5, 0, .24, .075, .14, 0, 0, .5);
    m.matte.add(ball, '#8a5a36', 0, .08, 0, .2, .09, .2);
  },
  party(m) {
    const H = 1.05; for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7; m.matte.add(new T.CylinderGeometry(.44 * (1 - b) + .02, .44 * (1 - a) + .02, H / 7, 26, 1, true), ['#ffd23e', '#35b8d8', '#ff6f91'][i % 3], .06 + a * .05, .03 + H * (a + b) / 2, 0); }
    m.fuzz.add(ball, '#fff6e2', .12, H + .1, 0, .15); for (let i = 0; i < 12; i++) m.fuzz.add(lowball, i % 2 ? '#ff6f91' : '#fff6e2', .06 + Math.sin(i * .5236) * .44, .05, Math.cos(i * .5236) * .44, .075);
  },
  flower(m) {
    m.matte.add(ringG(.56, .055), '#4f9e4a', 0, .06, 0, 1, 1, 1, flat);
    for (let i = 0; i < 11; i++) { const a = i * .5712, x = Math.sin(a) * .57, z = Math.cos(a) * .57, k = i % 2 ? .75 : 1, c = ['#ff8fb8', '#fff3e0', '#ffb84d', '#b79cf5'][i % 4]; for (let j = 0; j < 5; j++) { const b = j * 1.2566; m.matte.add(lowball, c, x + Math.cos(a) * Math.cos(b) * .085 * k + Math.sin(a) * .03, .09 + Math.sin(b) * .085 * k, z - Math.sin(a) * Math.cos(b) * .085 * k + Math.cos(a) * .03, .07 * k); } m.matte.add(lowball, '#ffd23e', x * 1.13, .09, z * 1.13, .05 * k).add(ball, '#6cbf55', Math.sin(a + .28) * .57, .02, Math.cos(a + .28) * .57, .1, .035, .06, 0, a, .4); }
  },
  straw(m) {
    m.matte.add(warp(new T.CylinderGeometry(1.02, 1.02, .05, 44, 2), v => { const r = Math.hypot(v.x, v.z); v.y += Math.sin(Math.atan2(v.x, v.z) * 3) * .06 * r - (r > .8 ? .05 : 0); }), '#efc877', 0, .04, 0).add(dome(.56, .72), '#f4d58c', 0, .05, 0);
    for (const [r, y] of [[.9, .055], [.76, .07]]) m.matte.add(ringG(r, .014), '#d9a94e', 0, y, 0, 1, 1, 1, flat); for (const [r, y] of [[.5, .24], [.4, .33], [.26, .4]]) m.matte.add(ringG(r, .013, 6.2832, 24), '#d9a94e', 0, y, 0, 1, 1, 1, flat);
    m.matte.add(new T.CylinderGeometry(.555, .575, .13, 30, 1, true), '#e5484d', 0, .13, 0); for (const s of side) m.matte.add(ball, '#e5484d', s * .13, .1, -.62, .06, .2, .03, .5, 0, s * .4);
  },
  phones(m) {
    m.glossy.add(ringG(.79, .06, Math.PI, 30), '#fff3e0', 0, -.36, 0, 1, 1.04, 1.5).add(ringG(.735, .035, Math.PI, 30), '#35b8d8', 0, -.36, 0, 1, 1.04, 2.2);
    for (const s of side) { m.glossy.add(cyl, '#35b8d8', s * .82, -.4, 0, .25, .15, .25, 0, 0, flat).add(cyl, '#fff3e0', s * .9, -.4, 0, .16, .06, .16, 0, 0, flat).add(cone, '#35b8d8', s * .6, .32, 0, .15, .32, .09, 0, 0, s * -.5); m.matte.add(ringG(.19, .08), '#4a4058', s * .73, -.4, 0, 1, 1, 1, 0, flat); }
  },
  chef(m) {
    m.matte.add(new T.CylinderGeometry(.55, .53, .36, 30), '#fffaf2', 0, .17, 0); for (let i = 0; i < 16; i++) m.matte.add(cyl, '#e9dfd3', Math.sin(i * .3927) * .545, .17, Math.cos(i * .3927) * .545, .012, .32, .012);
    const p = new Blob(6, .1); p.add(ball, '#fffdf8', 0, .55, 0, .5, .3, .5); for (let i = 0; i < 7; i++) p.add(ball, '#fffdf8', Math.sin(i * .8976) * .42, .55 + (i % 2) * .07, Math.cos(i * .8976) * .42, .29); const g = p.geo(); m.matte.add(g, '#fffdf8');
  },
  fish(m) { // 머리를 덥석 문 물고기
    const B = '#4aa8dc', b = new Blob(7, .08).add(ball, B, 0, .3, -.06, .62, .5, .78).add(ball, B, 0, .52, -.72, .32, .32, .5, .45); m.glossy.add(b.geo(), B);
    m.glossy.add(ball, '#fff3e0', 0, .06, .1, .58, .2, .72); m.glossy.add(ball, '#2f86bb', 0, 1.06, -1.42, .06, .42, .2, -.75).add(ball, '#2f86bb', 0, .5, -1.5, .06, .36, .18, .95).add(ball, '#2f86bb', 0, .76, -1.2, .09, .2, .26); for (const s of side) m.glossy.add(ball, '#ffffff', s * .44, .5, .4, .17, .17, .13, 0, s * .8).add(ball, '#17121a', s * .48, .5, .49, .09, .1, .06, 0, s * .8).add(ball, '#2f86bb', s * .64, .2, -.15, .06, .15, .24, 0, s * -.5, s * .9);
    m.glossy.add(ball, '#2f86bb', 0, .86, -.12, .06, .22, .38, -.25); for (let i = 0; i < 9; i++) m.matte.add(cone, '#ffffff', Math.sin((i - 4) * .3) * .56, -.02, .02 + Math.cos((i - 4) * .3) * .66, .05, .13, .04, Math.PI);
  },
  pirate(m) {
    m.matte.add(dome(.56, .8), '#332b3d', 0, .02, 0);
    m.matte.add(warp(new T.CylinderGeometry(.92, .62, .34, 48, 3, true), v => { const a = Math.atan2(v.x, v.z), k = (v.y + .17) / .34; v.y += .1 + k * (.2 * Math.cos(a * 3) + .06); const c = 1 - k * .2 * (1 - Math.cos(a * 3)); v.x *= c; v.z *= c; }), '#3f3550', 0, .02, 0).add(warp(new T.CylinderGeometry(.9, .6, .34, 48, 3, true).scale(-1, 1, 1), v => { const a = Math.atan2(v.x, v.z), k = (v.y + .17) / .34; v.y += .1 + k * (.2 * Math.cos(a * 3) + .06); const c = 1 - k * .2 * (1 - Math.cos(a * 3)); v.x *= c; v.z *= c; }), '#2a2233', 0, .02, 0);
    const rim = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832, c = .92 * (1 - .2 * (1 - Math.cos(a * 3))); rim.push([Math.sin(a) * c, .3 + .2 * Math.cos(a * 3) + .06, Math.cos(a) * c]); } m.gold.add(tube(rim, .03, 72, 6, true), '#ffc93c'); paw(m.matte, '#fff6ea', 0, .3, .82, 2, .2); paw(m.matte, '#fff6ea', 0, .5, -.52, 1.5, -.3, Math.PI);
  },
  wizard(m) {
    m.matte.add(warp(new T.CylinderGeometry(.98, .98, .05, 44, 2), v => { const r = Math.hypot(v.x, v.z); v.y += Math.sin(Math.atan2(v.x, v.z) * 2 + 1) * .1 * r * r; }), '#5a45b8', 0, .04, 0);
    m.matte.add(warp(new T.ConeGeometry(.6, 1.5, 32, 10), v => { const k = (v.y + .75) / 1.5; v.x += k * k * .22; v.z -= k * k * k * .5; v.y -= k * k * k * .18; }), '#6f58d6', 0, .78, 0).add(new T.CylinderGeometry(.555, .6, .15, 30, 1, true), '#ffc93c', 0, .13, 0);
    for (const [x, y, z, k, a] of [[.02, .42, -.5, .12, Math.PI], [-.34, .7, -.22, .08, 4.1], [.36, .52, -.18, .1, 2.1], [.05, .55, .42, .11, 0], [.12, 1, -.34, .07, Math.PI]]) m.gold.add(starG, '#ffd95e', x, y, z, k, k, k * .5, 0, a);
  },
  crown(m) {
    m.gold.add(new T.CylinderGeometry(.56, .52, .24, 36, 1, true), '#ffc93c', 0, .12, 0).add(new T.CylinderGeometry(.55, .51, .24, 36, 1, true).scale(-1, 1, 1), '#e0a21e', 0, .12, 0).add(ringG(.52, .05), '#ffd95e', 0, .01, 0, 1, 1, 1, flat).add(ringG(.56, .035), '#ffd95e', 0, .24, 0, 1, 1, 1, flat);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472, x = Math.sin(a) * .57, z = Math.cos(a) * .57; m.gold.add(cone, '#ffc93c', x, .38, z, .1, .3, .05, 0, a).add(starG, '#ffe27a', x, .6, z, .13, .13, .1, 0, a); m.glossy.add(ball, ['#ff5f8f', '#35b8ff', '#7be0a0'][i % 3], x * .97, .12, z * .97, .075); }
    m.fuzz.add(ball, '#c23b6a', 0, .16, 0, .46, .26, .46);
  },
  detective(m) { // 앞뒤로 챙이 있고 위에 리본을 묶은 모자
    const A = '#b98a57', B = '#8a5f38'; m.matte.add(dome(.6, .8), A, 0, 0, 0); for (let i = 0; i < 8; i++) m.matte.add(ringG(.603, .014, Math.PI, 20), i % 2 ? B : '#e3c394', 0, 0, 0, 1, .8, 1, 0, i * .3927); m.matte.add(ringG(.598, .03), B, 0, .03, 0, 1, 1, 1, flat);
    for (const [z, a] of [[.42, 0], [-.42, Math.PI]]) m.matte.add(warp(new T.CylinderGeometry(.5, .5, .055, 28, 1, false, -flat, Math.PI), v => { v.y -= v.x * v.x * .36 + v.z * v.z * .16; }), B, 0, .05, z, 1, 1, .95, 0, a);
    for (const s of side) m.matte.add(ball, A, s * .5, .22, 0, .14, .24, .26, 0, 0, s * -.35).add(ball, '#e5484d', s * .13, .52, 0, .14, .075, .07, 0, 0, s * .4); m.matte.add(ball, '#c73a40', 0, .5, 0, .06);
  },
  dinohood(m) { // 머리를 덮는 아기 공룡 모자
    const G = '#7ccf5c', D = '#4f9e4a', b = new Blob(8, .1).add(ball, G, 0, .12, -.06, .68, .5, .64).add(ball, G, 0, .24, .4, .42, .24, .34); m.matte.add(b.geo(), G); m.matte.add(ringG(.64, .06), D, 0, 0, -.04, 1, 1, 1, flat);
    for (const s of side) m.glossy.add(ball, '#ffffff', s * .3, .52, .28, .13, .14, .1, -.3, s * .4).add(ball, '#1d1420', s * .32, .53, .37, .065, .08, .05, -.3, s * .4); for (const s of side) m.matte.add(lowball, D, s * .13, .33, .7, .035).add(cone, '#fffaf0', s * .22, .05, .62, .06, .13, .05, Math.PI);
    for (const [y, z, a, k] of [[.68, .12, .15, .8], [.7, -.2, -.35, 1], [.52, -.52, -.95, 1.05], [.22, -.72, -1.4, .9]]) m.matte.add(cone, '#ffb02e', 0, y, z, .15 * k, .32 * k, .08, a);
  },
};
const lens = (m, s, g, col, k = 1) => m.glossy.add(g, col, s * m.X, 0, .1, k, k, 1, 0, s * .24);
const FACE = {
  round(m) { for (const s of side) { m.gold.add(ringG(.205, .026, 6.2832, 28), '#ffc93c', s * m.X, 0, .12, 1, 1, 1, 0, s * .24).add(tube([[s * (m.X + .19), .03, .07], [s * .68, .05, -.22]], .018, 6, 5), '#ffc93c'); m.glossy.add(cyl, '#ffffff', s * m.X + .07, .09, .145, .018, .11, .008, 0, 0, -.7); } m.gold.add(tube([[-m.X + .19, .02, .165], [0, .07, .2], [m.X - .19, .02, .165]], .02, 8, 6), '#ffc93c'); },
  shades(m) { for (const s of side) { lens(m, s, rbox(.4, .28, .08, .038, 3), '#1c1824'); m.glossy.add(rbox(.13, .03, .02, .009, 1), '#8f88a8', s * m.X - .06, .07, .15, 1, 1, 1, 0, s * .24, .5).add(tube([[s * (m.X + .18), .06, .07], [s * .7, .05, -.24]], .022, 6, 5), '#1c1824'); } m.glossy.add(rbox(.2, .06, .06, .025, 1), '#1c1824', 0, .07, .16); },
  heart(m) { for (const s of side) { m.glossy.add(heartG, '#ff4f86', s * m.X, .0, .1, .215, .215, .22, 0, s * .24).add(ball, '#ffd0e0', s * m.X - .08, .07, .155, .035, .055, .015, 0, 0, .5).add(tube([[s * (m.X + .2), .04, .07], [s * .7, .05, -.24]], .02, 6, 5), '#ff4f86'); } m.glossy.add(tube([[-.08, .02, .16], [0, .06, .18], [.08, .02, .16]], .025, 6, 6), '#ff4f86'); },
  nose(m) { m.glossy.add(ball, '#f2303c', 0, m.ny, m.nz + .05, .15).add(lowball, '#ffc9c9', -.05, m.ny + .06, m.nz + .17, .03); },
  stache(m) { for (const s of side) m.matte.add(tube([[0, m.ny - .1, m.nz + .03], [s * .13, m.ny - .15, m.nz + .03], [s * .26, m.ny - .13, m.nz - .03], [s * .36, m.ny - .01, m.nz - .09]], .05, 14, 7), '#4a2c1e').add(ball, '#4a2c1e', s * .1, m.ny - .125, m.nz + .03, .11, .065, .06, 0, 0, s * -.2).add(lowball, '#4a2c1e', s * .36, m.ny, m.nz - .09, .05); },
  patch(m) { m.matte.add(ball, '#2c2433', -m.X, 0, .06, .22, .23, .1, 0, -.24).add(tube([[-m.X, .14, .12], [.1, .28, .07], [.5, .36, -.25], [.45, .3, -.85], [0, .16, -1.14], [-.5, .04, -.85], [-.68, 0, -.3], [-m.X - .14, .02, .06]], .025, 40, 5), '#2c2433'); paw(m.matte, '#ff8fb2', -m.X, 0, .165, .75, 0, -.24); },
  goggles(m) { for (const s of side) { m.matte.add(ringG(.215, .06, 6.2832, 28), '#8a5a36', s * m.X, 0, .1, 1, 1, 1.3, 0, s * .24); m.gold.add(ringG(.2, .025, 6.2832, 28), '#ffc93c', s * m.X, 0, .17, 1, 1, 1, 0, s * .24); m.glossy.add(cyl, '#ffb347', s * m.X, 0, .13, .195, .05, .195, flat, 0, s * -.24).add(cyl, '#fff3c4', s * m.X - .06, .06, .17, .02, .13, .01, 0, 0, -.7); m.matte.add(tube([[s * (m.X + .2), .02, .05], [s * .72, .04, -.28], [s * .62, .06, -.8], [0, .08, -1.16]], .06, 18, 6), '#5b3320'); } m.matte.add(rbox(.16, .09, .08, .03, 1), '#8a5a36', 0, .02, .16); },
  mask(m) { for (const s of side) { const w = new Blob(6, .05).add(ball, '#7a4fd0', s * m.X, .0, .05, .27, .21, .1, 0, s * .3).add(ball, '#7a4fd0', s * (m.X + .24), .13, -.04, .16, .12, .07, 0, s * .7, s * .5); m.matte.add(w.geo(), '#7a4fd0'); m.glossy.add(ball, '#fffdf8', s * m.X, -.01, .125, .125, .1, .05, 0, s * .3).add(ball, '#2a1636', s * (m.X - .02), -.01, .165, .06, .075, .025, 0, s * .25).add(lowball, '#ffffff', s * (m.X - .02) + .03, .03, .187, .02); m.gold.add(ringG(.13, .02, 6.2832, 24), '#ffd95e', s * m.X, -.01, .135, 1, .82, 1, 0, s * .3).add(starG, '#ffe27a', s * (m.X + .27), .19, .06, .075, .075, .05, 0, s * .6); m.matte.add(tube([[s * (m.X + .24), .08, 0], [s * .72, .05, -.4], [0, .06, -1.14]], .022, 14, 5), '#ffd95e'); } m.matte.add(ball, '#7a4fd0', 0, .02, .1, .1, .09, .07); m.gold.add(starG, '#ffe27a', 0, .12, .16, .06, .06, .05); },
  stars(m) { for (const s of side) m.glossy.add(starG, s < 0 ? '#ffd23e' : '#6fd0ff', s * (m.X + .19), -.2, .0, .1, .1, .06, 0, s * .75, s * .2).add(starG, '#ff7aa8', s * (m.X + .27), -.07, -.06, .055, .055, .05, 0, s * .85); },
};
const BACK = {
  bow(m) { for (const s of side) m.matte.add(ball, '#e5484d', s * .19, .72, .42, .18, .13, .09, 0, s * .3, s * .15).add(ball, '#e5484d', s * .17, .84, -.5, .2, .15, .08, 0, 0, s * .3); m.matte.add(ball, '#ffd23e', 0, .72, .47, .07).add(ball, '#ffd23e', 0, .84, -.54, .075); },
  pack(m) { m.matte.add(rbox(.62, .66, .34, .13, 3), '#e9573f', 0, .5, -.58).add(rbox(.46, .27, .14, .06, 2), '#ffb03a', 0, .34, -.77).add(rbox(.64, .28, .37, .12, 2), '#c9402c', 0, .73, -.58).add(rbox(.12, .16, .05, .02, 1), '#fff3e0', 0, .6, -.78).add(ringG(.1, .025), '#c9402c', 0, .89, -.56); for (const s of side) m.matte.add(tube([[s * .22, .8, -.42], [s * .27, .92, -.05], [s * .3, .7, .33], [s * .34, .36, .3], [s * .3, .24, -.3]], .045, 18, 6), '#c9402c'); m.matte.add(cone, '#6fd0ff', .3, .98, -.6, .035, .22, .035).add(cyl, '#6fd0ff', .3, .78, -.6, .035, .3, .035); },
  balloon(m) { const p = new Blob(7, .06).add(ball, '#ff6f91', 0, 0, 0, .46, .5, .46); m.glossy.add(p.geo(), '#ff6f91'); for (const s of side) m.glossy.add(cone, '#ff6f91', s * .27, .5, 0, .16, .34, .1, 0, 0, s * -.35).add(ball, '#3b2340', s * .15, .05, -.44, .04, .055, .025).add(ball, '#3b2340', s * .15, .05, .44, .04, .055, .025); for (const z of side) m.glossy.add(ball, '#fff3e0', 0, -.06, z * .455, .04, .03, .02); m.glossy.add(cone, '#e5487a', 0, -.54, 0, .08, .12, .08); },
  key(m) { m.gold.add(cyl, '#ffc93c', 0, 0, -.18, .055, .4, .055, flat).add(cyl, '#e0a21e', 0, 0, -.02, .13, .07, .13, flat); for (const s of side) m.gold.add(ringG(.17, .055), '#ffc93c', s * .2, 0, -.42).add(ball, '#ffc93c', s * .03, 0, -.42, .08); },
  cape() {},
  muffler(m) { // 두툼하게 두른 목도리. 끝자락은 뒤로 늘어진다
    const A = '#5fb6ef', B = '#fff8ee'; m.matte.add(ringG(.4, .16, 6.2832, 32), A, 0, 0, 0, 1, .95, 1.05, flat).add(ringG(.37, .13, 6.2832, 32), '#4a9fdb', 0, .15, 0, 1, .95, 1, flat);
    for (let i = 0; i < 12; i++) { const a = i * .5236; m.matte.add(ringG(.165, .02, 6.2832, 10), B, Math.sin(a) * .4, 0, Math.cos(a) * .38, 1, 1.06, 1, 0, a + flat); }
    for (const [x, L, a] of [[-.2, .82, .1], [.12, .62, -.12]]) { m.matte.add(rbox(.3, L, .1, .045, 2), A, x, -.04 - L / 2, -.52, 1, 1, 1, .12, 0, a); for (const y of [.14, .28]) m.matte.add(rbox(.31, .06, .115, .02, 1), B, x + a * (L - y), .02 - L + y, -.56 - L * .03, 1, 1, 1, .12, 0, a); for (let j = -2; j < 3; j++) m.matte.add(lowball, B, x + a * L + j * .06, -.08 - L, -.57, .034, .08, .034); }
  },
  bellneck(m) { m.matte.add(ringG(.4, .085, 6.2832, 32), '#e5484d', 0, .03, 0, 1, .95, 1, flat); m.gold.add(ball, '#ffc93c', 0, -.16, .46, .21).add(ringG(.205, .028, 6.2832, 24), '#e0a21e', 0, -.16, .46, 1, 1, 1, flat).add(ball, '#ffc93c', 0, -.02, -.46, .13); m.glossy.add(ball, '#5b3310', 0, -.25, .6, .045).add(rbox(.03, .13, .03, .01, 1), '#5b3310', 0, -.31, .58); for (let i = 0; i < 9; i++) if (i % 9 !== 0) m.gold.add(starG, '#ffe27a', Math.sin(i * .698) * .48, .03, Math.cos(i * .698) * .46, .05, .05, .04, 0, i * .698); },
  sack(m) { // 땅콩이 삐져나온 자루
    const b = new Blob(8, .1).add(ball, '#d8b07a', 0, .42, -.78, .52, .5, .42).add(ball, '#d8b07a', .05, .85, -.7, .27, .22, .24); m.matte.add(b.geo(), '#d8b07a').add(ringG(.23, .055), '#b0452f', .06, 1, -.68, 1, 1, 1, flat - .1).add(ball, '#c79a5e', .07, 1.16, -.68, .27, .16, .24);
    const nut = (x, y, z, a, k = 1) => m.matte.add(ball, '#e3b065', x + Math.sin(a) * .07 * k, y + Math.cos(a) * .07 * k, z, .085 * k).add(ball, '#e3b065', x - Math.sin(a) * .08 * k, y - Math.cos(a) * .08 * k, z, .1 * k).add(ball, '#d39c4e', x, y, z, .06 * k); nut(-.04, 1.33, -.66, .5); nut(.17, 1.31, -.7, -.6); nut(.07, 1.36, -.56, 1.4, .8); nut(0, .48, -1.2, .35, 1.9); for (const s of side) m.matte.add(tube([[s * .22, .86, -.5], [s * .28, .95, -.05], [s * .27, .66, .34], [s * .34, .3, .24], [s * .32, .2, -.4]], .04, 16, 6), '#b0452f');
  },
  wings(m) { for (let i = 0; i < 6; i++) { const a = -.35 + i * .3, L = .95 - Math.abs(i - 3) * .13; m.fuzz.add(ball, i % 2 ? '#ffffff' : '#fdf3ea', Math.cos(a) * L * .55, Math.sin(a) * L * .55, -.02 * i, L * .5, .15, .065, 0, 0, a); } m.fuzz.add(ball, '#ffffff', .12, .08, 0, .2, .24, .1); for (let i = 0; i < 4; i++) m.fuzz.add(ball, '#eadfe8', .3 + i * .1, .02 + i * .1, -.07, .17, .09, .05, 0, 0, .1 + i * .28); },
  fairy(m) { m.glossy.add(ball, '#ff9f3e', .5, .34, 0, .52, .4, .035, 0, 0, .5).add(ball, '#ffd95c', .52, .36, 0, .38, .27, .045, 0, 0, .5).add(ball, '#ff6fa8', .38, -.24, 0, .38, .29, .035, 0, 0, -.55).add(ball, '#ffc2dc', .39, -.25, 0, .25, .18, .045, 0, 0, -.55); for (const [x, y, r] of [[.82, .62, .07], [.9, .42, .055], [.66, .74, .05], [.62, -.42, .05]]) m.glossy.add(ball, '#fff6ea', x, y, 0, r, r, .05); },
};
// 캐릭터마다 머리 크기와 눈, 코 자리가 다르다. [높이, 앞뒤, 크기]
const SEAT = { princess: [.95, -.12, 1.1], boy: [.88, -.1, 1.14], girl: [.98, -.1, 1.09], sheep: [1.0, -.05, 1.06], frog: [.98, -.17, .8], penguin: [.86, -.02, 1], otter: [.8, -.02, 1], panda: [.88, -.02, 1], unicorn: [.93, -.12, 1.06], dino: [.88, -.05, 1.02] };
const NOSE = { princess: [.33, .59], boy: [.33, .59], girl: [.33, .59], otter: [.345, .7], frog: [.36, .62], penguin: [.3, .78], dino: [.33, .73], unicorn: [.3, .69] };
export const seat = c => SEAT[c.id] || [.86, -.02, 1];
export function wearGeo(slot, id, c) {
  const m = { matte: new Parts(), glossy: new Parts(), gold: new Parts(), fuzz: new Parts() }, frog = c.id === 'frog';
  if (slot === 'face') { const e = frog ? .86 : .5, ez = frog ? .27 : c.id === 'penguin' ? .585 : c.hair ? .535 : c.patch ? .585 : .565, n = NOSE[c.id] || [.31, .7]; Object.assign(m, { X: frog ? .345 : .265, ny: n[0] - e, nz: n[1] - ez, eye: [0, e, ez] }); }
  ({ hat: HAT, face: FACE, back: BACK })[slot][id](m);
  return { parts: [['matte', 'matte'], ['glossy', 'glossy'], ['gold', 'gold'], ['fuzz', 'rough']].filter(([k]) => !m[k].empty).map(([k, mat]) => [m[k].geo(), mat]), eye: m.eye };
}
