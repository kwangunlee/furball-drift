// 새 친구들의 몸: 공주, 남자아이, 여자아이, 수달, 개구리, 펭귄, 아기 공룡, 유니콘
// 좌표는 racer.js의 머리·몸통과 같다. +z가 앞, 카메라는 주로 뒤에서 보므로 뒷모습이 서로 달라야 한다.
import * as T from '../vendor/three.min.js';
import { Parts, Blob, rbox, tube, orb as ball, ball as bead, lowball, cyl, cone } from './shapes.js';
const side = [-1, 1], RAIN = ['#ff7eb0', '#ffb84d', '#ffe35c', '#6fe0a8', '#62c8ff', '#b48bff'];
// 눈. 개구리는 머리 위 혹에 달린다
export const eyeSeat = c => c.id === 'frog' ? [.345, .86, .27] : [.265, .5, c.id === 'penguin' ? .615 : c.hair ? .535 : c.patch ? .585 : .565];
export function eyeGeo(c) {
  const p = new Parts(), frog = c.id === 'frog', [X, , Z] = eyeSeat(c), k = frog ? 1.12 : 1, tilt = frog ? .22 : .32;
  for (const s of side) {
    p.add(ball, '#fffdf8', s * X, 0, Z, .135 * k, .165 * k, .085 * k, 0, s * tilt).add(bead, c.eye, s * (X - .015), -.005, Z + .052 * k, .1 * k, .13 * k, .048, 0, s * .25).add(bead, '#140c12', s * (X - .02), -.005, Z + .077 * k, .064 * k, .09 * k, .032, 0, s * .25);
    p.add(bead, '#ffffff', s * (X - .02) + .035, .055, Z + .103 * k, .035, .038, .014).add(lowball, '#ffffff', s * (X - .02) - .03, -.05, Z + .102 * k, .014);
    if (c.ears === 'lock' || c.ears === 'pig') for (const [a, b] of [[.13, .1], [.155, .03]]) p.add(tube([[s * (X + a * .6), b + .02, Z + .075], [s * (X + a + .05), b + .075, Z + .03]], .016, 3, 4), c.dark); // 속눈썹
  }
  return p;
}
const arm = (sleeve, hand, w = 1) => new Blob(5, .06).add(ball, sleeve, 0, 0, .06, .14 * w, .14, .16).add(ball, sleeve, 0, 0, .23, .125 * w, .125, .24).add(ball, hand, 0, 0, .49, .15, .135, .155);
const smile = (p, col, w = .13, y = .185, z = .575) => p.add(tube([[-w, y, z - .02], [-w * .5, y - .045, z + .012], [0, y - .058, z + .02], [w * .5, y - .045, z + .012], [w, y, z - .02]], .015, 10, 4), col);

// 사람 얼굴: 작은 코, 볼, 눈썹
function person(c) {
  const head = new Blob(9, .1).add(ball, c.skin, 0, .44, 0, .66, .61, .58).add(ball, c.skin, 0, .27, 0, .62, .4, .55), face = new Parts();
  face.add(ball, c.skin, 0, .33, .575, .055, .045, .05); smile(face, '#8a3432', .13, .185, .552).add(ball, '#e4576e', 0, .148, .55, .06, .025, .03);
  for (const s of side) face.add(ball, '#ff9d94', s * .4, .24, .45, .1, .06, .045, 0, s * .7).add(rbox(.18, .042, .04, .018, 1), c.hair, s * .27, .755, .52, 1, 1, 1, -.3, 0, s * -.14);
  return { head, face, hair: new Blob(10, .1), torso: new Blob(7, .05), hard: new Parts(), gold: new Parts(), belt: new Parts(), soft: new Parts(), ear: new Blob(6, .1), tail: [] };
}
const BUILD = {
  princess(c) {
    const g = person(c), H = c.hair;
    // 뒤통수까지 덮는 긴 머리, 앞머리는 양옆으로 가른다
    g.hair.add(ball, H, 0, .56, -.17, .72, .62, .58).add(ball, H, -.3, .92, .22, .36, .2, .32, .35, 0, .35).add(ball, H, .24, .94, .22, .42, .2, .32, .35, 0, -.3);
    for (const s of side) g.hair.add(ball, H, s * .6, .56, .1, .17, .4, .28);
    // 별이 달린 왕관
    g.gold.add(new T.TorusGeometry(.33, .06, 8, 28), '#ffc93c', 0, 1.13, -.04, 1, 1, 1.2, Math.PI / 2);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, x = Math.sin(a) * .34, z = Math.cos(a) * .34 - .04, big = i === 0; g.gold.add(cone, '#ffc93c', x, 1.29 + (big ? .06 : 0), z, .1, big ? .42 : .3, .06, 0, a); g.hard.add(ball, ['#ff5f9e', '#59d8ff', '#fff3a0'][i % 3], x * 1.03, 1.46 + (big ? .1 : 0), z * 1.03, big ? .075 : .055); }
    for (const s of side) g.gold.add(ball, '#ffd75e', s * .64, .12, .16, .055);
    // 풍성한 드레스
    g.torso.add(ball, c.dress, 0, .42, 0, .46, .54, .4).add(ball, c.dress, 0, .1, .06, .74, .27, .62).add(new T.TorusGeometry(.6, .1, 7, 26), '#fff6ff', 0, .0, .06, 1.16, 1, 1, Math.PI / 2).add(ball, '#fff6ff', 0, .5, .24, .24, .28, .2);
    g.belt.add(new T.TorusGeometry(.43, .045, 6, 24), '#ffc93c', 0, .27, 0, 1, .92, 1, Math.PI / 2);
    g.arm = arm(c.skin, '#fff6ff').add(ball, c.dress, 0, .02, .04, .22, .2, .2);
    g.ear.add(ball, H, 0, -.2, .02, .14, .32, .15).add(ball, H, .02, -.52, .03, .13, .16, .13).add(ball, H, .05, -.7, .05, .08);
    g.tail = [[.44, .3, .24], [.42, .3, .22], [.36, .28, .2], [.25, .27, .15]].map(([x, y, z], i) => new Blob(5, .08).add(ball, H, 0, -.12, 0, x, y, z).add(ball, i % 2 ? '#7a3f80' : '#6b3570', x * .35, -.12, -z * .45, x * .4, y * .8, z * .7));
    g.tail[1].add(ball, '#ffc93c', 0, -.05, -.24, .09).add(ball, '#ff7eb0', -.17, -.02, -.2, .16, .12, .07, 0, 0, .4).add(ball, '#ff7eb0', .17, -.02, -.2, .16, .12, .07, 0, 0, -.4);
    return g;
  },
  boy(c) {
    const g = person(c), H = c.hair;
    g.hair.add(ball, H, 0, .62, -.13, .7, .56, .56);
    // 삐죽삐죽한 머리
    for (const [x, y, z, r, a, b] of [[-.36, .98, .26, .24, .6, .5], [-.08, 1.05, .32, .26, .75, .1], [.24, 1.0, .3, .25, .7, -.4], [.0, 1.2, -.02, .26, .1, -.25], [-.36, 1.1, -.12, .24, -.2, .6], [.38, 1.08, -.14, .24, -.2, -.65], [0, 1.08, -.42, .26, -.8, .1], [-.34, .78, -.55, .22, -1.2, .4], [.34, .76, -.56, .22, -1.2, -.4], [0, .58, -.68, .22, -1.6, 0]]) (g.spikes ||= new Blob(1, .1)).add(cone, H, x, y, z, r, .46, r, a, 0, b);
    for (const s of side) g.hair.add(ball, H, s * .62, .6, .08, .1, .24, .18);
    // 이마에 올린 고글
    g.soft.add(new T.TorusGeometry(.68, .055, 7, 34), '#6b3a22', 0, .84, -.05, 1.02, .93, 1.6, Math.PI / 2 - .2);
    for (const s of side) { g.gold.add(new T.TorusGeometry(.17, .05, 8, 22), '#ffb52e', s * .215, .95, .56, 1, 1, 1, -.35, s * .28); g.hard.add(ball, '#59d8ff', s * .215, .95, .55, .16, .16, .06, -.35, s * .28); }
    g.torso.add(ball, c.dress, 0, .42, 0, .5, .56, .43).add(ball, c.dress, 0, .74, -.26, .42, .2, .24).add(new T.TorusGeometry(.5, .07, 7, 26), '#fff3d8', 0, .36, 0, 1, .86, 1.1, Math.PI / 2).add(ball, '#ffc93c', 0, .52, .4, .13, .13, .05);
    for (const s of side) g.torso.add(cyl, '#fff3d8', s * .12, .62, .39, .02, .22, .02, .25);
    g.arm = arm(c.dress, c.skin).add(new T.TorusGeometry(.12, .045, 6, 14), '#fff3d8', 0, 0, .36);
    g.ear.add(ball, c.skin, 0, 0, 0, .1, .14, .08).add(ball, '#f0a884', .03, 0, .04, .055, .085, .05);
    return g;
  },
  girl(c) {
    const g = person(c), H = c.hair;
    g.hair.add(ball, H, 0, .6, -.14, .71, .59, .57).add(ball, H, 0, .95, .26, .5, .17, .3, .4).add(ball, H, -.34, .86, .33, .2, .17, .2, .3, 0, .5).add(ball, H, .34, .86, .33, .2, .17, .2, .3, 0, -.5);
    g.soft.add(new T.TorusGeometry(.69, .065, 7, 34, Math.PI), '#ff6f61', 0, .5, -.02, 1.04, 1.02, 1.7, -.16); // 머리띠
    for (const s of side) g.soft.add(ball, '#ff6f61', s * .16 + .3, 1.17, .04, .17, .12, .07, 0, 0, s * .5 - .3); g.soft.add(ball, '#fff3d8', .3, 1.16, .07, .07);
    for (const s of side) for (const [x, y] of [[.34, .33], [.4, .37], [.44, .3]]) g.face.add(lowball, '#c97f4f', s * x, y, .52 - (x - .34) * .75, .014);
    g.torso.add(ball, '#fff8ea', 0, .42, 0, .48, .56, .42).add(ball, c.dress, 0, .28, 0, .51, .42, .45).add(rbox(.44, .34, .1, .05), c.dress, 0, .56, .36, 1, 1, 1, -.25).add(rbox(.24, .15, .05, .03), '#ff6f61', 0, .5, .44, 1, 1, 1, -.2);
    for (const s of side) g.torso.add(tube([[s * .19, .68, .36], [s * .25, .86, .12], [s * .22, .78, -.28], [s * .12, .5, -.43]], .055, 14, 6), c.dress), g.belt.add(ball, '#ffc93c', s * .17, .67, .4, .05);
    g.arm = arm(c.skin, c.skin).add(ball, '#fff8ea', 0, .02, .05, .19, .17, .18);
    // 통통 튀는 양갈래
    g.ear.add(ball, '#ff6f61', 0, 0, 0, .12, .12, .12).add(ball, H, .1, -.12, 0, .22, .22, .2).add(ball, H, .15, -.4, -.01, .23, .24, .2).add(ball, H, .13, -.67, -.01, .16, .19, .14).add(cone, H, .1, -.88, 0, .09, .2, .08, Math.PI);
    return g;
  },
  otter(c) {
    const g = { torso: new Blob(7, .1), head: new Blob(10, .12), face: new Parts(), ear: new Blob(4, .05), soft: new Parts(), hard: new Parts() }, F = c.fur, B = c.belly;
    g.torso.add(ball, F, 0, .42, 0, .46, .6, .42).add(ball, B, 0, .4, .12, .36, .5, .35);
    g.head.add(ball, F, 0, .42, 0, .7, .54, .6).add(ball, F, 0, .26, .06, .76, .38, .56).add(ball, B, 0, .2, .3, .52, .28, .36).add(ball, B, 0, .02, .16, .4, .2, .36);
    for (const s of side) g.head.add(ball, B, s * .17, .22, .49, .25, .2, .2);
    g.face.add(ball, '#2a1d22', 0, .345, .69, .125, .085, .07).add(ball, '#ffffff', -.035, .38, .745, .03, .018, .014); smile(g.face, '#4a2630', .12, .19, .69).add(ball, '#e4576e', 0, .11, .63, .06, .045, .04).add(rbox(.1, .07, .03, .01, 1), '#fffdf5', 0, .15, .67);
    for (const s of side) { g.face.add(ball, '#ff9d94', s * .5, .24, .42, .09, .055, .04, 0, s * .8).add(rbox(.13, .035, .04, .016, 1), c.dark, s * .28, .73, .52, 1, 1, 1, -.3, 0, s * -.25); for (let i = 0; i < 3; i++) g.face.add(tube([[s * .3, .25 - i * .045, .6], [s * .88, .3 - i * .11, .46]], .008, 4, 4), '#fff8ec'); }
    // 머리에 얹은 조개껍데기
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .36; g.soft.add(ball, i % 2 ? '#ff9ebb' : '#ffc4d4', .3 + Math.sin(a) * .16, 1.02 + Math.cos(a) * .17, -.06, .07, .2, .07, 0, 0, -a); } g.soft.add(ball, '#ff7ea4', .3, .95, -.06, .1, .07, .08);
    g.arm = arm(F, c.dark);
    g.ear.add(ball, F, 0, .02, 0, .15, .15, .1).add(ball, '#c98f74', 0, .02, .05, .085, .085, .07);
    g.tail = [.23, .23, .2, .16, .11].map((r, i) => new Blob(4).add(ball, i > 3 ? c.dark : F, 0, .1, 0, r * 1.15, r + .08, r * .72));
    return g;
  },
  frog(c) {
    const g = { torso: new Blob(7, .1), head: new Blob(10, .12), face: new Parts(), ear: new Blob(4, .05), soft: new Parts(), hard: new Parts() }, F = c.fur, B = c.belly;
    g.torso.add(ball, F, 0, .42, 0, .52, .56, .45).add(ball, B, 0, .38, .13, .41, .47, .37); for (const [x, y] of [[-.2, .62], [.18, .5], [-.06, .3]]) g.torso.add(ball, c.dark, x, y, -.35, .1, .1, .08);
    g.head.add(ball, F, 0, .4, 0, .78, .47, .62).add(ball, B, 0, .2, .1, .7, .3, .54);
    for (const s of side) g.head.add(ball, F, s * .36, .82, .1, .27, .27, .25).add(ball, c.dark, s * .3, .66, -.46, .12, .1, .08);
    g.head.add(ball, c.dark, 0, .5, -.58, .15, .12, .08);
    g.face.add(tube([[-.54, .39, .435], [-.32, .275, .562], [0, .225, .637], [.32, .275, .562], [.54, .39, .435]], .02, 18, 5), '#1f5a24');
    for (const s of side) g.face.add(ball, '#ff9d94', s * .52, .24, .42, .11, .07, .04, 0, s * .8).add(ball, '#2f7a2b', s * .07, .43, .605, .022, .016, .012);
    // 연잎 모자와 연꽃
    g.soft.add(ball, '#2fa05a', 0, .97, -.3, .46, .05, .36, -.42).add(ball, '#49c06f', 0, .995, -.31, .34, .045, .26, -.42); for (let i = 0; i < 8; i++) { const a = i * .785; g.soft.add(ball, i % 2 ? '#ff8fc0' : '#ffc0dc', Math.sin(a) * .13, 1.1, -.32 + Math.cos(a) * .13, .07, .16, .05, Math.cos(a) * .6, 0, Math.sin(a) * -.6); } g.soft.add(ball, '#ffd84a', 0, 1.08, -.32, .09);
    g.arm = arm(F, F); for (const s of [-1, 0, 1]) g.arm.add(lowball, B, s * .1, -.02, .63, .055);
    return g;
  },
  penguin(c) {
    const g = { torso: new Blob(7, .1), head: new Blob(10, .12), face: new Parts(), ear: new Blob(4, .05), soft: new Parts(), hard: new Parts() }, F = c.fur, B = c.belly;
    g.torso.add(ball, F, 0, .42, 0, .55, .6, .47).add(ball, B, 0, .37, .19, .45, .52, .38);
    g.head.add(ball, F, 0, .44, 0, .68, .6, .6).add(ball, B, 0, .25, .25, .52, .36, .4); for (const s of side) g.head.add(ball, B, s * .24, .48, .27, .32, .33, .34);
    g.face.add(warpBeak(), c.dark, 0, .3, .62).add(ball, '#e07b18', 0, .235, .64, .12, .04, .1);
    for (const s of side) g.face.add(ball, '#ffb0aa', s * .44, .24, .43, .1, .06, .05, 0, s * .7).add(rbox(.14, .038, .04, .016, 1), F, s * .27, .74, .53, 1, 1, 1, -.3, 0, s * -.2);
    // 방울 달린 털모자
    g.wool = new Blob(9, .05).add(ball, '#ff5a5f', 0, .8, -.06, .64, .42, .58, -.12).add(new T.TorusGeometry(.6, .13, 8, 30), '#fff6ea', 0, .74, -.05, 1.02, .94, 1, Math.PI / 2 - .12).add(ball, '#fff6ea', 0, 1.32, -.12, .2);
    for (let i = 0; i < 10; i++) { const a = i * .628; g.wool.add(lowball, '#fff6ea', Math.sin(a) * .56, .98, -.08 + Math.cos(a) * .5, .07); }
    g.arm = new Blob(5, .05).add(ball, F, 0, 0, .24, .1, .19, .36).add(ball, B, 0, -.03, .24, .07, .15, .3);
    return g;
  },
  dino(c) {
    const g = { torso: new Blob(7, .1), head: new Blob(10, .12), face: new Parts(), ear: new Blob(4, .05), soft: new Parts(), hard: new Parts() }, F = c.fur, B = c.belly, D = c.dark;
    g.torso.add(ball, F, 0, .42, 0, .52, .59, .46).add(ball, B, 0, .37, .14, .39, .48, .37);
    g.head.add(ball, F, 0, .46, -.02, .69, .59, .6).add(ball, F, 0, .26, .2, .6, .34, .44).add(ball, B, 0, .17, .33, .47, .27, .37);
    smile(g.face, '#4a2a6e', .24, .2, .715); g.face.add(ball, '#e4576e', 0, .125, .7, .07, .035, .04); for (const s of side) g.face.add(ball, '#5a34a0', s * .09, .33, .725, .03, .022, .02).add(ball, '#ff9d94', s * .47, .24, .45, .1, .06, .05, 0, s * .8).add(cone, '#ffffff', s * .15, .14, .725, .035, .08, .03, Math.PI).add(rbox(.18, .05, .05, .02, 1), '#5a34a0', s * .27, .76, .55, 1, 1, 1, -.3, 0, s * .28);
    // 머리부터 등까지 이어지는 뿔
    for (const [y, z, a, k] of [[1.06, .2, .35, .8], [1.14, -.1, -.1, 1.05], [1.02, -.42, -.7, 1.15], [.72, -.63, -1.25, 1.05], [.4, -.65, -1.7, .85]]) g.soft.add(cone, D, 0, y, z, .17 * k, .36 * k, .09, a);
    g.back = [[.62, -.4, -1.3], [.34, -.47, -1.6]];
    for (const [x, y, z] of [[.42, .86, -.3], [-.46, .74, -.34], [.5, .56, -.38]]) g.head.add(lowball, '#a988f2', x, y, z, .11, .11, .07);
    g.arm = arm(F, F); for (const s of [-1, 0, 1]) g.arm.add(cone, '#fff3d8', s * .08, -.01, .66, .035, .09, .035, Math.PI / 2);
    g.ear.add(cone, D, 0, .12, 0, .11, .3, .08).add(ball, F, 0, 0, 0, .13, .1, .1);
    g.tail = [.33, .29, .24, .18, .12].map((r, i) => new Blob(4).add(ball, F, 0, .1, 0, r, r + .06, r)); g.spike = [.34, .29, .24, .18, .13];
    return g;
  },
  unicorn(c) {
    const g = { torso: new Blob(7, .1), head: new Blob(10, .12), face: new Parts(), ear: new Blob(4, .05), soft: new Parts(), hard: new Parts(), gold: new Parts(), hair: new Blob(11, .06) }, F = c.fur, B = c.belly;
    g.torso.add(ball, F, 0, .42, 0, .5, .58, .44).add(ball, B, 0, .38, .13, .37, .46, .36);
    g.head.add(ball, F, 0, .47, 0, .67, .6, .6).add(ball, F, 0, .28, .06, .66, .4, .54).add(ball, B, 0, .2, .38, .38, .24, .33);
    smile(g.face, '#c0557f', .13, .17, .69); for (const s of side) g.face.add(ball, '#e07ba4', s * .1, .29, .675, .028, .035, .02).add(ball, '#ff9dbb', s * .47, .25, .44, .1, .06, .05, 0, s * .7).add(rbox(.15, .036, .04, .016, 1), '#d58ab4', s * .27, .74, .53, 1, 1, 1, -.3, 0, s * -.18);
    g.gold.add(cone, '#ffc93c', 0, 1.3, .44, .15, .82, .15, .42); for (let i = 0; i < 5; i++) g.gold.add(new T.TorusGeometry(.128 - i * .024, .028, 5, 16), '#fff0a8', 0, 1.03 + i * .135, .32 + i * .06, 1, 1, 1, Math.PI / 2 + .42);
    // 무지개 갈기: 이마에서 목덜미까지
    [[-.3, .95, .34, .19], [.2, 1.04, .2, .21], [0, 1.1, -.02, .25], [0, 1.03, -.3, .27], [0, .84, -.52, .28], [0, .57, -.63, .27], [0, .28, -.63, .25]].forEach(([x, y, z, r], i) => g.hair.add(ball, RAIN[i % 6], x, y, z, r * 1.15, r, r).add(ball, RAIN[(i + 1) % 6], x + (i % 2 ? .2 : -.2), y - .05, z, r * .8));
    g.arm = arm(F, '#ff9fcf');
    g.ear.add(cone, F, 0, .14, 0, .15, .38, .1).add(cone, '#ff9fcf', 0, .12, .05, .09, .26, .07);
    g.tail = [.2, .3, .34, .27].map((r, i) => new Blob(5, .06).add(ball, RAIN[i + 1], 0, .1, 0, r, r + .08, r).add(ball, RAIN[(i + 3) % 6], r * .5, .12, -r * .3, r * .62, r * .8, r * .62).add(ball, RAIN[(i + 4) % 6], -r * .5, .06, r * .2, r * .6, r * .8, r * .6));
    return g;
  },
};
const warpBeak = () => { const g = new T.SphereGeometry(1, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z > 0 ? 1 - z * .45 : 1; p.setXYZ(i, p.getX(i) * .17 * k, p.getY(i) * .085 * k, z * .2); } g.computeVertexNormals(); return g; };

export function friendGeo(c) {
  const g = BUILD[c.id](c), out = { eye: eyeGeo(c).geo(), extra: [] };
  if (g.back) for (const [y, z, a] of g.back) (g.spine ||= new Parts()).add(cone, c.dark, 0, y, z, .16, .32, .08, a);
  for (const k of ['torso', 'head', 'face', 'arm']) out[k] = g[k].geo();
  out.ear = g.ear.empty ? null : g.ear.geo(); out.tail = (g.tail || []).map(p => p.geo());
  // 털이 있는 부위는 fur, 나머지는 재질 이름대로 매끈하게 그린다
  if (g.hair && !g.hair.empty) out.hair = g.hair.geo(); if (g.spikes) out.spikes = g.spikes.geo(); if (g.wool) out.wool = g.wool.geo(); if (g.spine) out.spine = g.spine.geo(); if (g.spike) out.spike = g.spike.map(r => new Parts().add(cone, c.dark, 0, .1, -r * .95, .1, .24, .06, -1.45).geo());
  for (const [k, m] of [['gold', 'gold'], ['hard', 'glossy'], ['soft', 'matte']]) if (g[k] && !g[k].empty) out.extra.push([g[k].geo(), m]);
  if (g.belt && !g.belt.empty) out.belt = g.belt.geo();
  const slick = !!c.skin, hairy = c.ears === 'lock' || c.ears === 'pig'; out.slick = { torso: slick, head: slick, arm: slick, ear: slick && !hairy };
  return out;
}
