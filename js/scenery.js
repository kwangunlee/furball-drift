// 코스마다 다른 풍경. 한 코스를 성격이 다른 구역 셋으로 나누고, 길 가까이에 자주 지나치는 물건을 세워 속도가 느껴지게 한다.
// 참고한 원칙은 docs/courses.md에 적어 두었다. 모양과 이름은 모두 이 게임용으로 새로 만든 것.
import * as T from '../vendor/three.min.js';
import { Parts, rbox, warp, tube, ball, lowball, cyl, cone, ring, std, rock } from './shapes.js';
import { neonTex, signTex } from './tex.js';
import { track, LIMIT, TUNNEL, RAMPS, wrap } from './track.js';
const TAU = Math.PI * 2, hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const hot = (k = 1.7) => new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(k, k, k) }); // 1보다 밝아서 화면 효과가 빛 번짐을 만든다

// 창문에 불이 켜진 건물. 상자 하나로 수백 채를 그린다
function towerMat() {
  const m = new T.MeshStandardMaterial({ roughness: .35, metalness: .25, envMapIntensity: .8 });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vB,vN2,vS;varying float vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vB=position*vS;vN2=normal;vR=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);');
    s.fragmentShader = 'varying vec3 vB,vN2,vS;varying float vR;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(abs(vN2.y)<.5){vec2 g=vec2(abs(vN2.x)>.5?vB.z:vB.x,vB.y),k=vR<.35?vec2(3.4,3.1):vR<.7?vec2(1.9,3.3):vec2(5.,2.2),c=g/k,i=floor(c),f=fract(c);float a=fract(sin(dot(i+floor(vR*91.),vec2(12.9898,78.233)))*43758.5453);
      float w=step(.14,f.x)*step(f.x,.86)*step(.24,f.y)*step(f.y,.8)*step(2.5,vB.y);vec3 l=mix(vec3(1.,.66,.34),vec3(.42,.82,1.),step(.55,fract(vR*7.3)));l=mix(l,vec3(1.,.42,.8),step(.93,a));diffuseColor.rgb*=1.-w*.5;totalEmissiveRadiance+=l*w*step(.46,a)*(.35+a*.9);
      totalEmissiveRadiance+=l.bgr*1.6*step(vS.y-.7,vB.y);}`); };
  m.customProgramCacheKey = () => 'tower'; return m;
}
// 수평선에 두르는 먼 산. 성긴 뼈대를 만들고 곡면으로 다듬어 능선이 부드럽게 이어진다
function range(c, { R = 430, depth = 90, h, cols, M = 150, seed = 1 }) {
  const P = [], K = cols.map(q => new T.Color(q)), rows = [-.12, .2, .52, .82, 1.12, .8, .3], v = new T.Color(), p = [], col = [], id = [];
  for (let n = 0; n < M; n++) { const a = n / M * TAU, H = Math.max(0, h(a, n)); P.push(rows.map((f, j) => { const w = hash(n * 7 + j * 31 + seed) - .5, r = R + depth * j / 5 + w * depth * .26, b = a + w * .025; return [Math.cos(b) * r * 1.06, -4 + H * f * (1 + w * .34), Math.sin(b) * r, f * (1 + w * .3) * Math.min(1, H / 60)]; })); }
  const W = [[1 / 6, 2 / 3, 1 / 6, 0], [1 / 48, 23 / 48, 23 / 48, 1 / 48]], J = (rows.length - 1) * 2 + 1, last = rows.length - 1;
  for (let i = 0; i < M * 2; i++) for (let j = 0; j < J; j++) { const q = [0, 0, 0, 0], I = i >> 1, Y = j >> 1; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const k = W[i & 1][a] * W[j & 1][b]; if (k) { const s = P[(I + a - 1 + M) % M][Math.max(0, Math.min(last, Y + b - 1))]; for (let d = 0; d < 4; d++) q[d] += s[d] * k; } } p.push(q[0], q[1], q[2]); const e = Math.max(0, Math.min(1.999, q[3] * 2)), n = Math.floor(e), u = e - n; v.copy(K[n]).lerp(K[Math.min(2, n + 1)], u * u * (3 - 2 * u)); col.push(v.r, v.g, v.b); }
  for (let i = 0; i < M * 2; i++) for (let j = 0; j < J - 1; j++) { const a = i * J + j, b = (i + 1) % (M * 2) * J + j; id.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(id); g.computeVertexNormals();
  const m = c.still(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1, envMapIntensity: .5, fog: false }), false); m.receiveShadow = false; m.frustumCulled = false; return m;
}
// 울퉁불퉁한 동굴: 안벽, 바깥 바위산, 입구
function cave(c, { inner, outer, rough = 1, glow = 0, H = 14, flat = true }) {
  const { at, still, seg } = c, a0 = Math.round(TUNNEL[0] / seg), a1 = Math.round(TUNNEL[1] / seg), A = 24, shell = (R, H, wob, cols, over, flip) => {
    const p = [], col = [], id = [], v = new T.Color(), K = cols.map(q => new T.Color(q));
    for (let i = a0 - over; i <= a1 + over; i++) { const q = at(i * seg), X = -Math.cos(q.h), Z = Math.sin(q.h), end = over ? Math.min(1, Math.min(i - a0 + over, a1 + over - i) / over * .5 + .62) : 1; for (let j = 0; j <= A; j++) { const t = Math.PI * (1 - j / A), n = (hash(i * 13 + j * 57) - .5) * wob + Math.sin(i * .7 + j * .9) * wob * .5, r = R * (1 + (end - 1) * .3) + n, y = Math.sin(t) * (H * end + n) - 1.2; p.push(q.x + X * Math.cos(t) * r, q.y + y, q.z + Z * Math.cos(t) * r); v.copy(K[0]).lerp(K[1], hash(i * 3 + j * 11)); col.push(v.r, v.g, v.b); } }
    const n = a1 - a0 + over * 2; for (let i = 0; i < n; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, t = [a, a + A + 1, a + 1, a + 1, a + A + 1, a + A + 2]; id.push(...(flip ? t.reverse() : t)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(id); const f = flat ? g.toNonIndexed() : g; f.computeVertexNormals(); return f;
  };
  still(shell(LIMIT + 2.2, H, 1.7 * rough, inner, 0), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: flat ? .95 : .25, emissive: glow || '#000', emissiveIntensity: glow ? .5 : 0 }), true);
  still(shell(LIMIT + 7, H + 6, 3.6 * rough, outer, 3, true), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }), false);
  for (const e of [a0, a1]) for (let j = 0; j <= 11; j++) { const t = Math.PI * j / 11, q = at(e * seg), k = 2.6 + hash(e + j * 3) * 1.8, l = Math.cos(t) * (LIMIT + 4.4), y = Math.sin(t) * (H + 2.8) - .8; c.stone.add(rock(j + e), outer[j % 2], q.x - Math.cos(q.h) * l, q.y + y, q.z + Math.sin(q.h) * l, k, k, k, j, j * 2); }
}
const catHead = (P, c1, c2, x, y, z, k, a, dark = '#2a2036') => { const S = Math.sin(a), C = Math.cos(a), at = (u, v, w) => [x + (C * u + S * w) * k, y + v * k, z + (-S * u + C * w) * k]; P.add(ball, c1, x, y, z, 1.15 * k, k, k, 0, a); for (const s of [-1, 1]) P.add(cone, c1, ...at(s * .66, .92, 0), .42 * k, .8 * k, .3 * k, 0, a).add(cone, c2, ...at(s * .66, .88, .1), .24 * k, .52 * k, .26 * k, 0, a).add(ball, dark, ...at(s * .42, .12, .9), .13 * k, .18 * k, .08 * k, 0, a); P.add(ball, c2, ...at(0, -.12, .98), .1 * k, .07 * k, .06 * k, 0, a); };

// c: 섬을 만드는 도구 모음. 돌려주는 값은 매 화면 부를 함수들
export function dress(c) {
  const { TH, at, ground, height, inT, still, split, inst, scene, deco, shiny, glow, neon, r, spots, len, seg, mark: [tx, tz], ty } = c, moving = [], fr = f => f * len, theme = track.theme;
  c.stone = new Parts(); const stone = c.stone, lite = new Parts(), add = f => moving.push(f), Y = TH.yarn;
  // 길에서 d만큼 떨어진 자리. 다른 길과 겹치거나 터널이면 null
  const spot = (s, side, d, tun) => { if (!tun && inT(s)) return null; const q = at(s, side * d); if (ground(q.x, q.z).near < Math.min(d - 1.2, 40)) return null; q.g = c.roadside(q, d); q.side = side; q.face = q.h + side * Math.PI / 2; return q; }; // face: 길을 바라보는 방향(+z)
  const along = (f0, f1, gap, f) => { let i = 0; for (let s = fr(f0); s < fr(f1); s += gap, i++) f(s, i % 2 ? 1 : -1, i); };
  const near = (s, list, d) => list.some(z => Math.abs(((s - z + len * 1.5) % len) - len / 2) < d);
  const over = (s, f) => { if (inT(s) || near(s, [0], 14)) return; const q = at(s), X = -Math.cos(q.h), Z = Math.sin(q.h); f((l, y) => [q.x + X * l, q.y + y, q.z + Z * l], q, (l, y, d) => [q.x + X * l + Math.sin(q.h) * d, q.y + y, q.z + Z * l + Math.cos(q.h) * d]); };
  const free = (n, d, lo, hi, gap, f) => { const L = []; for (let i = 0; i < 2500 && L.length < n; i++) { const x = (r() - .5) * 400, z = (r() - .5) * 370, g = ground(x, z); if (g.near < lo || g.near > hi || g.r > d || Math.hypot(x - tx, z - tz) < 30 || L.some(q => Math.hypot(q[0] - x, q[1] - z) < gap)) continue; L.push([x, z]); f(x, height(x, z), z, L.length - 1); } return L; };

  if (theme === 'day') {
    range(c, { h: a => 46 * Math.max(0, Math.sin(a * 3 + 1) * Math.sin(a * 5.3)) ** .7 + 10 * Math.max(0, Math.sin(a * 11)), cols: ['#8fc7c4', '#7fb8a8', '#b8d8c4'] });
    // 구역 1 바닷가: 파라솔과 서핑보드
    along(.0, .2, 9, (s, e, i) => { const q = spot(s, e, LIMIT + 5 + (i % 3) * 2); if (!q) return; const k = Y[i % 4]; deco.add(cyl, '#fff3e0', q.x, q.g + 1.9, q.z, .09, 3.8, .09); for (let j = 0; j < 8; j++) deco.add(new T.ConeGeometry(2.5, 1.1, 5, 2, true, j * .7854, .7854), j % 2 ? '#fff8ea' : k, q.x, q.g + 3.9, q.z); if (i % 2) deco.add(ball, Y[(i + 1) % 4], q.x + 2, q.g + 1.5, q.z + .6, .55, 1.9, .12, .2, i); });
    // 구역 2 꽃밭과 풍차
    const vane = new Parts(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; vane.add(rbox(.3, 7.4, .2, .08), '#a96c3d', -Math.sin(a) * 3.7, Math.cos(a) * 3.7, 0, 1, 1, 1, 0, 0, a).add(rbox(1.7, 5.6, .12, .05), i % 2 ? '#fff3e0' : '#ff8aa5', -Math.sin(a) * 4.4 + Math.cos(a) * .9, Math.cos(a) * 4.4 + Math.sin(a) * .9, .05, 1, 1, 1, 0, 0, a); } vane.add(ball, '#ffc93c', 0, 0, .2, .7);
    const vg = vane.geo(), vm = std({ roughness: .7, side: T.DoubleSide }), put = []; for (const [f, e] of [[.25, -1], [.31, 1], [.4, -1], [.5, 1], [.79, 1], [.9, -1]]) { const q = spot(fr(f), e, LIMIT + 11) || spot(fr(f), -e, LIMIT + 11); if (!q) continue; deco.add(new T.CylinderGeometry(1.6, 2.8, 10, 18), '#fff3e0', q.x, q.g + 5, q.z).add(cone, Y[put.length % 4], q.x, q.g + 11.5, q.z, 2.3, 3.4, 2.3).add(rbox(1.3, 2.3, .3, .1), '#8a5230', q.x + Math.sin(q.face) * 2.6, q.g + 1.1, q.z + Math.cos(q.face) * 2.6, 1, 1, 1, 0, q.face); const m = new T.Mesh(vg, vm); m.position.set(q.x + Math.sin(q.face) * 2.6, q.g + 9.6, q.z + Math.cos(q.face) * 2.6); m.rotation.set(0, q.face, 0); m.castShadow = true; scene.add(m); put.push(m);
      deco.add(tube([[q.x, q.g + 9.6, q.z], [m.position.x, m.position.y, m.position.z]], .22, 1, 8), '#804728');
    }
    add(t => put.forEach((m, i) => { m.rotation.z = t * (.7 + i * .06); }));
    const tulip = new Parts().add(cyl, '#4c8a2c', 0, .35, 0, .03, .7, .03).add(lowball, '#ffffff', 0, .85, 0, .2, .26, .2), bed = []; along(.2, .56, 2.3, (s, e, i) => { for (let j = 0; j < 3; j++) { const q = spot(s + j * .7, e, LIMIT + 2.4 + j * .9); if (q) bed.push({ x: q.x, y: q.g, z: q.z, a: i, k: 1.5, c: new T.Color(['#ff4f7a', '#ffd23c', '#ff8ac2', '#a06bff'][(i >> 3) % 4]) }); } }); inst(tulip.geo(), std({ roughness: .8 }), bed, false);
    // 풍선 아치
    for (const f of [.07, .24, .44, .56, .81]) over(fr(f), p => { for (let i = 0; i <= 26; i++) { const a = Math.PI * i / 26; deco.add(lowball, Y[(i >> 1) % 4], ...p(Math.cos(a) * (LIMIT + .8), Math.sin(a) * 11.5 + (i % 2) * .5), 1.15, 1.25, 1.15); } });
    // 등대와 돛단배, 물 위로 뛰는 고래 고양이
    const coast = track.mirror ? 1 : -1, L = at(fr(.1), coast * 48), ly = height(L.x, L.z);
    deco.add(new T.CylinderGeometry(3.7, 4.6, 2.5, 16), '#78646c', L.x, ly - 1, L.z); for (let i = 0; i < 6; i++) deco.add(new T.CylinderGeometry(3 - i * .28, 3.28 - i * .28, 4, 20), i % 2 ? '#fff8ea' : '#f0506e', L.x, ly + 2 + i * 4, L.z); deco.add(cyl, '#3b2340', L.x, ly + 24.4, L.z, 2.6, .8, 2.6).add(cone, '#f0506e', L.x, ly + 29.6, L.z, 2.2, 3, 2.2); glow.add(ball, '#fff', L.x, ly + 26.4, L.z, 1.5);
    const boats = [0, 1, 2, 3, 4].map(i => { const p = new Parts().add(warp(rbox(2.6, 1.6, 7, .7, 4), v => { v.x *= 1 - Math.max(0, v.z) * .2; }), '#fff8ea', 0, .5, 0).add(cyl, '#a96c3d', 0, 5, 0, .13, 9, .13).add(new T.ConeGeometry(3.4, 8, 3), Y[i % 4], 0, 5.4, -1.4, .12, 1, .9), m = still(p.geo(), std({ roughness: .6 }), false); m.matrixAutoUpdate = true; return m; }); add(t => boats.forEach((m, i) => { const a = i * 1.3 + t * .012; m.position.set(Math.cos(a) * 285, -.4 + Math.sin(t + i) * .18, Math.sin(a) * 262); m.rotation.set(Math.sin(t * .9 + i) * .06, Math.atan2(-285 * Math.sin(a), 262 * Math.cos(a)), Math.sin(t * .7 + i) * .08, 'YXZ'); }));
    const w = new Parts(); catHead(w, '#5aa9d6', '#ff9ab0', 0, 0, 5, 6, 0); w.add(ball, '#5aa9d6', 0, -1, -4, 6, 5.4, 11).add(ball, '#eaf6ff', 0, -3, -3, 5, 4.4, 10); for (const s of [-1, 1]) w.add(ball, '#4a95c4', s * 6, -2, 0, 3.6, .7, 2, 0, s * .4, s * -.5).add(ball, '#4a95c4', s * 3, 1.5, -17, 3.4, .7, 2, 0, s * -.6, 0); const whale = still(w.geo(), std({ roughness: .3 }), false); whale.matrixAutoUpdate = true; const B = at(fr(.15), coast * 113); add(t => { const u = (t % 9) / 9 * 2, a = B.h; whale.visible = u < 1; whale.position.set(B.x + Math.sin(a) * (u - .5) * 60, Math.sin(u * Math.PI) * 26 - 10, B.z + Math.cos(a) * (u - .5) * 60); whale.rotation.set((u - .5) * 2.4, a, 0, 'YXZ'); });
  }

  if (theme === 'dusk') {
    range(c, { h: a => 26 + 34 * Math.round(2 + 2 * Math.sin(a * 5 + Math.sin(a * 9))) / 4, cols: ['#d98a5e', '#c4704e', '#e8a874'], depth: 70 });
    range(c, { R: 520, h: a => 70 + 34 * Math.round(3 * Math.sin(a * 7 + 2)) / 3, cols: ['#e0a27e', '#d08c74', '#eab694'], seed: 9 });
    // 길을 가로지르는 바위 문
    for (const f of [.07, .245, .47, .56, .9]) over(fr(f), (p, q) => { const k = 1 + hash(f * 99) * .3, pts = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return p(Math.cos(a) * (LIMIT + 3.6), Math.sin(a) * 13.5 * k - .5); }); stone.add(warp(tube(pts, 2.7, 26, 9), v => { const n = (hash(Math.round(v.x * 1.3) + Math.round(v.y * 1.1) * 17 + Math.round(v.z * 1.3) * 31) - .5) * 1.5; v.x += n; v.y += n * .8; v.z += n; }), TH.rock[(f * 100 | 0) % 3]); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) stone.add(rock(i + e), TH.rock[i], ...p(e * (LIMIT + 4 + i * 2), 1), 3 - i * .6); void q; });
    // 탑처럼 솟은 줄무늬 바위
    along(.12, 1, 21, (s, e, i) => { const q = spot(s, e, LIMIT + 6 + (i * 7) % 9); if (!q || r() < .3) return; const h = 7 + r() * 13, R = 2 + r() * 2.4; for (let j = 0; j < 5; j++) stone.add(warp(new T.CylinderGeometry(1, 1.08, 1, 9), v => { const n = 1 + (hash(Math.round(v.x * 9) + j * 5 + i) - .5) * .35; v.x *= n; v.z *= n; }), ['#c98452', '#e0a56c', '#b06a42'][j % 3], q.x, q.g + h * (j + .5) / 5 - .6, q.z, R * (1.25 - j * .13 + (j === 4 ? .3 : 0)), h / 5 + .1, R * (1.2 - j * .13 + (j === 4 ? .3 : 0)), 0, j + i); });
    // 고양이 귀 피라미드
    free(5, .84, 40, 90, 46, (x, y, z, i) => { const k = 24 + i * 5 % 14, g = new T.ConeGeometry(1, 1, 4, 9).toNonIndexed(); warp(g, v => { v.y = Math.round((v.y + .5) * 9) / 9 - .5; }); stone.add(g, i % 2 ? '#e6b878' : '#d8a463', x, y + k * .42, z, k, k * .95, k, 0, .78 + i); for (const s of [-1, 1]) deco.add(cone, '#ffd166', x + s * k * .1 * Math.cos(i), y + k * .93, z - s * k * .1 * Math.sin(i), k * .07, k * .16, k * .05, 0, i); });
    // 구역 1 시장 천막, 구역 3 오아시스
    along(.13, .33, 12, (s, e, i) => { const q = spot(s, e, LIMIT + 5.4); if (!q) return; const a = q.face, X = Math.cos(a), Z = -Math.sin(a), F = [Math.sin(a), Math.cos(a)], k = Y[i % 4]; for (const u of [-3, 3]) for (const v of [-1.8, 1.8]) deco.add(cyl, '#8a5230', q.x + X * u + F[0] * v, q.g + 1.9, q.z + Z * u + F[1] * v, .11, 3.8 - v * .3, .11); for (let j = 0; j < 7; j++) deco.add(rbox(.98, .12, 4.6, .04, 1), j % 2 ? '#fff3e0' : k, q.x + X * (j - 3), q.g + 3.8, q.z + Z * (j - 3), 1, 1, 1, .16, a); deco.add(rbox(6, 1, 1.4, .1), '#a96c3d', q.x + F[0], q.g + .6, q.z + F[1], 1, 1, 1, 0, a); for (let j = 0; j < 5; j++) deco.add(ball, Y[(i + j) % 4], q.x + X * (j - 2) * 1.1 + F[0], q.g + 1.4, q.z + Z * (j - 2) * 1.1 + F[1], .42, .5, .42); });
    const flag = new Parts(); along(.0, 1, 26, (s, e, i) => { const q = spot(s, -e, LIMIT + 2); if (q) { deco.add(cyl, '#8a5230', q.x, q.y + 3.4, q.z, .1, 6.8, .1); flag.add(warp(new T.PlaneGeometry(.9, 4, 1, 6), v => { v.z += Math.sin(v.y * 2) * .16; }), Y[i % 4], q.x + Math.sin(q.h) * .6, q.y + 4.6, q.z + Math.cos(q.h) * .6, 1, 1, 1, 0, q.h - Math.PI / 2); } }); still(flag.geo(), std({ side: T.DoubleSide, roughness: .9 }));
    // 돌아다니는 회오리
    const dm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: c.time }, vertexShader: 'uniform float t;varying vec2 u;void main(){u=uv;vec3 p=position;float k=uv.y;p.x+=sin(t*3.+k*5.)*k*1.6;p.z+=cos(t*2.6+k*5.)*k*1.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float t;varying vec2 u;void main(){float s=sin((u.x*3.+u.y*5.-t*2.4)*6.283)*.5+.5;float a=(.16+.34*s*s)*smoothstep(0.,.08,u.y)*(1.-smoothstep(.55,1.,u.y));gl_FragColor=vec4(.93,.72,.46,a);\n#include <colorspace_fragment>\n}' }), dg = new T.CylinderGeometry(6.5, .9, 20, 22, 14, true).translate(0, 10, 0);
    [.2, .45, .62, .88].forEach((f, i) => { const m = new T.Mesh(dg, dm); m.frustumCulled = false; scene.add(m); add((t, cam) => { const s = fr(f) + Math.sin(t * .21 + i * 2) * 45, q = at(s, (i % 2 ? 1 : -1) * (LIMIT + 11 + Math.sin(t * .5 + i) * 4)); m.position.set(q.x, q.y - 1, q.z); m.visible = Math.hypot(q.x - cam.x, q.z - cam.z) < 220; }); });
  }

  if (theme === 'night') {
    range(c, { h: a => 40 + 26 * Math.sin(a * 4) + 14 * Math.sin(a * 9 + 1), cols: ['#1b2350', '#222c62', '#2c3878'] });
    // 길 위에 촘촘히 걸린 등불 줄
    for (let f = .03; f < 1; f += .045) over(fr(f), p => { for (const s of [-1, 1]) deco.add(cyl, '#4a3b63', ...p(s * (LIMIT + 1.2), 5), .14, 10, .14); const y = u => 9.8 - Math.sin(u * Math.PI) * 1.6; deco.add(tube([0, .25, .5, .75, 1].map(u => p((u - .5) * 2 * (LIMIT + 1.2), y(u))), .05, 14, 4), '#fff3e0'); for (let i = 1; i < 9; i++) { const u = i / 9; lite.add(ball, Y[(i + Math.round(f * 40)) % 4], ...p((u - .5) * 2 * (LIMIT + 1.2), y(u) - .7), .62, .54, .62); } });
    // 포장마차
    along(.02, .98, 17, (s, e, i) => { if (near(s, [0], 40)) return; const q = spot(s, e, LIMIT + 5.6); if (!q || r() < .35) return; const a = q.face, X = Math.cos(a), Z = -Math.sin(a), F = [Math.sin(a), Math.cos(a)], k = Y[i % 4]; deco.add(rbox(5.6, 1.3, 2, .12), '#7a4a34', q.x, q.g + .7, q.z, 1, 1, 1, 0, a); for (const u of [-2.6, 2.6]) deco.add(cyl, '#4a3b63', q.x + X * u, q.g + 2, q.z + Z * u, .1, 4, .1); for (let j = 0; j < 6; j++) deco.add(rbox(.96, .14, 3.4, .04, 1), j % 2 ? '#fff3e0' : k, q.x + X * (j - 2.5), q.g + 3.9, q.z + Z * (j - 2.5), 1, 1, 1, .22, a); for (let j = 0; j < 4; j++) lite.add(lowball, '#ffc870', q.x + X * (j - 1.5) * 1.3 + F[0] * 1.6, q.g + 3.2, q.z + Z * (j - 1.5) * 1.3 + F[1] * 1.6, .27); });
    // 하늘을 헤엄치는 등불 물고기
    const fish = Y.map((k, i) => { const p = new Parts().add(ball, k, 0, 0, 0, 1.5, 2, 4.4).add(ball, '#fff3c0', 0, -.4, .4, 1.36, 1.6, 4); for (const s of [-1, 1]) p.add(ball, '#2a2036', s * 1.05, .5, 2.9, .26, .34, .3).add(cone, k, s * 1.8, -.2, .4, 1, 2.4, .2, 0, 0, s * 1.9); p.add(new T.ConeGeometry(2.4, 3.6, 3), k, 0, 0, -5.4, .16, 1, 1, Math.PI / 2).add(cone, k, 0, 2.2, -.4, .2, 1.8, 1.4); const m = still(p.geo(), new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.15, 1.15, 1.15) }), false); m.matrixAutoUpdate = true; m.frustumCulled = false; return [m, i]; });
    add(t => fish.forEach(([m, i]) => { const s = fr(i * .25) + t * 9, q = at(s, Math.sin(t * .3 + i * 2) * 14), n = at(s + 4, Math.sin(t * .3 + .13 + i * 2) * 14); m.position.set(q.x, q.y + 20 + Math.sin(t * .8 + i) * 2.5, q.z); m.rotation.set(0, Math.atan2(n.x - q.x, n.z - q.z) + Math.sin(t * 3 + i) * .14, 0); }));
  }

  if (theme === 'city') {
    const list = [], far = [], tint = ['#4d4a72', '#5b5486', '#3f4668', '#6a5a7e', '#46406a'], tg = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), tm = towerMat(), box = (L, x, y, z, w, h, d, a, i) => L.push({ x, y, z, a, s: [w, h, d], c: new T.Color(tint[i % 5]) });
    // 길 양쪽에 바짝 붙은 빌딩 골짜기
    for (const e of [-1, 1]) for (let s = 6, i = 0; s < len - 6; i++) { const w = 11 + r() * 9, d = 11 + r() * 6, q = spot(s + w / 2, e, LIMIT + 8.5 + d / 2); s += w + 1.5; if (!q || Math.hypot(q.x - tx, q.z - tz) < 26) continue; if (list.some(b => Math.hypot(b.x - q.x, b.z - q.z) < 11)) continue; const h = 14 + r() ** 1.7 * 46; box(list, q.x, q.g - 2, q.z, d, h, w, q.h, i); if (h > 34 && r() < .6) box(list, q.x, q.g + h - 2.2, q.z, d * .6, 9 + r() * 10, w * .6, q.h, i + 2); }
    free(70, .93, 40, 120, 17, (x, y, z, i) => { const w = 12 + r() * 9; box(list, x, y - 2, z, w, 26 + r() ** 1.5 * 60, w, i, i); });
    for (let i = 0; i < 150; i++) { const a = i / 150 * TAU + r() * .03, R = 300 + (i % 3) * 45 + r() * 20, w = 18 + r() * 16; box(far, Math.cos(a) * R * 1.05, -3, Math.sin(a) * R, w, 24 + r() ** 2 * 105, w, -a, i); }
    c.towers = [list, far].map((L, i) => { const map = new Map(); L.forEach(q => { const k = i ? Math.floor(Math.atan2(q.z, q.x) * 2) : Math.floor(q.x / 90) + ',' + Math.floor(q.z / 90); (map.get(k) || map.set(k, []).get(k)).push(q); }); return [...map.values()].map(l => inst(tg, tm, l, !i)); });
    // 네온 간판
    const words = [['냥이호텔', '#ff4fa0'], ['털실백화점', '#35d6ff'], ['참치24시', '#ffd94a'], ['야옹극장', '#9a6bff'], ['꾹꾹안마', '#3dffb0'], ['방울시계', '#ff8a3c'], ['달밤분식', '#ff4f6a'], ['캣타워부동산', '#5fa8ff']], sm = words.map(([w, k]) => new T.MeshBasicMaterial({ map: neonTex(w, k), color: new T.Color(1.35, 1.35, 1.35) })), pg = new T.PlaneGeometry(2.6, 10.4), lists = words.map(() => []);
    along(0, 1, 13, (s, e, i) => {
      const q = spot(s, e, LIMIT + 6.6); if (!q || near(s, [0], 45)) return;
      const y = q.y + 9 + (i * 5) % 7, a = q.h + Math.PI - e * .5, foot = q.g - .55;
      lists[i % 8].push({ x: q.x + Math.sin(a) * .24, y, z: q.z + Math.cos(a) * .24, a, k: 1 });
      deco.add(rbox(3, 10.8, .4, .1), '#241d3c', q.x, y, q.z, 1, 1, 1, 0, a)
        .add(cyl, '#3a3358', q.x, (y + foot) * .5, q.z, .2, y - foot, .2);
    });
    lists.forEach((l, i) => inst(pg, sm[i], l, false));
    // 빛의 문: 번갈아 빛나는 네온 틀이 길 위를 지나간다
    for (let f = .02, i = 0; f < 1; f += .031, i++) over(fr(f), (p, q, p3) => { const k = Y[i % 4], L = LIMIT + 1, H = 11, t = (a, b) => lite.add(tube([a, b], .17, 1, 5), k); if (i % 3 === 0) { for (const s of [-1, 1]) { deco.add(cyl, '#3a3358', ...p(s * L, H / 2), .4, H, .4); t(p(s * L * .985, .4), p(s * L * .985, H)); } deco.add(rbox(L * 2, 1, 1, .2), '#3a3358', q.x, q.y + H, q.z, 1, 1, 1, 0, q.h); t(p(-L, H - .7), p(L, H - .7)); for (let j = -2; j <= 2; j++) for (const s of [-1, 1]) lite.add(rbox(1.7, .34, .16, .05), i % 2 ? '#ffe27a' : '#8ff0ff', ...p3(j * 3.6 + s * .55, H + 1.5, -.5), 1, 1, 1, 0, q.h, s * .7); deco.add(rbox(L * 1.5, 2.6, .5, .15), '#1d1732', q.x, q.y + H + 1.6, q.z, 1, 1, 1, 0, q.h); } else for (const s of [-1, 1]) { const b = p(s * (L + .6), 0), h = 8.4; deco.add(cyl, '#3a3358', b[0], b[1] + h / 2, b[2], .13, h, .13); lite.add(tube([p(s * (L + .6), h), p(s * (L - 1), h + .7), p(s * (L - 3), h + .6)], .2, 5, 5), i % 2 ? '#ffd9a0' : '#a8e8ff'); spots.push({ ...at(fr(f), s * (LIMIT - 5)), c: i % 2 ? '#ffb060' : '#58b8ff' }); } });
    // 지하도: 줄지은 빛의 띠
    const [i0, i1] = TUNNEL.map(s => Math.round(s / seg)), W = LIMIT + 1.6; c.ribbon([[-W, -.6, 0], [-W, 6.5, .3], [-W + 3, 9.4, .4], [W - 3, 9.4, .6], [W, 6.5, .7], [W, -.6, 1]].reverse(), new T.MeshStandardMaterial({ color: '#57527a', roughness: .35, metalness: .2, side: T.DoubleSide }), .1, true, i0, i1);
    c.ribbon([[-W - 5, -3, 0], [-W - 3, 10, .3], [0, 13.5, .5], [W + 3, 10, .7], [W + 5, -3, 1]].reverse(), new T.MeshStandardMaterial({ color: '#2d3f4a', roughness: .9, side: T.DoubleSide }), .1, true, i0 - 1, i1 + 1);
    for (let s = TUNNEL[0], i = 0; s <= TUNNEL[1]; s += 5.5, i++) { const q = at(s), X = -Math.cos(q.h), Z = Math.sin(q.h), P = (l, y) => [q.x + X * l, q.y + y, q.z + Z * l], k = Y[(i >> 1) % 4]; for (const e of [-1, 1]) lite.add(tube([P(e * (W - .2), .6), P(e * (W - .2), 6.4), P(e * (W - 3.1), 9.2)], .16, 4, 5), k); if (i % 2) lite.add(rbox(7, .16, 1.1, .05), '#d8f4ff', ...P(0, 9.25), 1, 1, 1, 0, q.h); if (i % 3 === 0) spots.push({ ...q, c: k }); }
    // 섬을 도는 고가 전철
    const RX = 208, RZ = 191, HY = 13; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, x = Math.cos(a) * RX, z = Math.sin(a) * RZ; if (i % 3 === 0) deco.add(cyl, '#4a4468', x, HY / 2 - 3, z, 1, HY + 6, 1); } deco.add(tube(Array.from({ length: 72 }, (_, i) => [Math.cos(i / 72 * TAU) * RX, HY, Math.sin(i / 72 * TAU) * RZ]), .9, 220, 5, true), '#5a5478'); lite.add(tube(Array.from({ length: 72 }, (_, i) => [Math.cos(i / 72 * TAU) * (RX - 1), HY + .2, Math.sin(i / 72 * TAU) * (RZ - 1)]), .16, 220, 4, true), '#ff6fd8');
    const car = [0, 1, 2, 3, 4, 5].map(i => { const p = new Parts().add(rbox(3.6, 3.6, 13, .9, 4), i ? '#f2ecff' : '#ffd94a', 0, 2.2, 0).add(rbox(3.7, .5, 12.6, .2), '#ff4f9a', 0, .9, 0), l = new Parts(); for (let j = -4; j <= 4; j++) for (const s of [-1, 1]) l.add(rbox(.1, 1.3, 1, .04), '#ffe9b0', s * 1.82, 2.8, j * 1.35); if (!i) { for (const s of [-1, 1]) { p.add(cone, '#ffd94a', s * 1.2, 4.7, 5.4, .7, 1.6, .5); l.add(ball, '#ffffff', s * 1, 1.6, 6.5, .4, .4, .2); } } const g = new T.Group(); g.add(new T.Mesh(p.geo(), std({ roughness: .3 })), new T.Mesh(l.geo(), hot(1.5))); scene.add(g); return g; });
    add(t => car.forEach((g, i) => { const a = t * .16 - i * .0705; g.position.set(Math.cos(a) * RX, HY + .6, Math.sin(a) * RZ); g.rotation.y = Math.atan2(-Math.sin(a) * RX, Math.cos(a) * RZ); }));
    // 한가운데 고양이 탑과 도는 홀로그램
    deco.add(new T.CylinderGeometry(7, 12, 46, 8), '#3f3868', tx, ty + 23, tz).add(cyl, '#5a5088', tx, ty + 47, tz, 11, 2.4, 11); for (let i = 0; i < 9; i++) lite.add(ring, Y[i % 4], tx, ty + 5 + i * 4.8, tz, 11.7 - i * .56, 11.7 - i * .56, .9, Math.PI / 2);
    const h = new Parts(); catHead(h, '#59e0ff', '#ff7ad0', 0, 0, 0, 9, 0, '#ffffff'); const holo = still(h.geo(), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, uniforms: { t: c.time }, vertexShader: 'varying vec3 c,n,v,p;void main(){c=color;p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float t;varying vec3 c,n,v,p;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6),l=.55+.45*step(.35,fract(p.y*1.4-t*1.3));gl_FragColor=vec4(c*(f*1.5+.24)*l,1.);}' }), false); holo.matrixAutoUpdate = true; add(t => { holo.position.set(tx, ty + 62 + Math.sin(t) * 1.4, tz); holo.rotation.y = t * .5; });
    // 하늘을 가르는 탐조등
    const beam = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float k;void main(){k=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(vec3(.45,.4,1.)*pow(1.-k,1.6)*.26,1.);}' }), bg = new T.CylinderGeometry(9, 1.2, 190, 14, 1, true).translate(0, 95, 0); [[0, 0], [150, -160], [-170, 140], [165, 150]].forEach(([x, z], i) => { const m = new T.Mesh(bg, beam); m.position.set(i ? x : tx, i ? 0 : ty + 46, i ? z : tz); scene.add(m); add(t => { m.rotation.set(Math.sin(t * .35 + i * 2) * .5, 0, Math.cos(t * .27 + i) * .5); }); });
  }

  if (theme === 'snow') {
    range(c, { h: (a, n) => 62 + 46 * Math.abs(Math.sin(a * 4.5 + 1)) + 34 * hash(n * 3.7), cols: ['#7f9ccc', '#a9bfe4', '#ffffff'], R: 390, depth: 130 });
    range(c, { h: (a, n) => 120 + 56 * Math.abs(Math.sin(a * 3 + 2)) + 40 * hash(n * 1.9), cols: ['#a3b8de', '#c2d2ee', '#fbf4fa'], R: 560, depth: 130, seed: 5 });
    // 눈 덮인 전나무 숲
    const tree = new Parts(); tree.add(cyl, '#6b4a34', 0, .9, 0, .34, 2, .34); for (let i = 0; i < 4; i++) { const g = warp(new T.ConeGeometry(2.5 - i * .52, 2.7, 11, 2), v => { if (v.y < -1) { const a = Math.atan2(v.z, v.x); v.y -= .22 * (1 + Math.sin(a * 5 + i)); } }); tree.add(g, ['#1f5a52', '#27695c', '#2f7867', '#388572'][i], 0, 2.7 + i * 1.65, 0); tree.add(warp(new T.ConeGeometry(2.1 - i * .46, 1.9, 11, 1, true), v => { if (v.y < 0) v.y -= .16 * Math.sin(Math.atan2(v.z, v.x) * 4 + i); }), '#f4f9ff', 0, 3.16 + i * 1.65, 0); }
    const pines = []; along(0, 1, 5.2, (s, e, i) => { const q = spot(s, e, LIMIT + 4.6 + ((i * 7) % 5) * 1.3); if (q && r() < .74 && !near(s, [0], 42)) pines.push({ x: q.x, y: q.g - .3, z: q.z, a: r() * 6, k: .95 + r() * .75 }); }); free(230, .92, 26, 110, 6.5, (x, y, z) => { if (y > .8) pines.push({ x, y: y - .3, z, a: r() * 6, k: 1.1 + r() * .9 }); });
    // 고양이 눈사람
    along(.02, 1, 31, (s, e, i) => { const q = spot(s, e, LIMIT + 2.6); if (!q) return; const a = q.face, k = 1 + r() * .35, C = Y[i % 4]; deco.add(ball, '#f6faff', q.x, q.g + 1 * k, q.z, 1.35 * k, 1.2 * k, 1.35 * k); catHead(deco, '#fbfdff', '#ff9ab0', q.x, q.g + 2.75 * k, q.z, .92 * k, a); deco.add(new T.TorusGeometry(.8, .24, 7, 18), C, q.x, q.g + 2 * k, q.z, k, k, 1.2 * k, Math.PI / 2).add(cone, C, q.x, q.g + 4 * k, q.z, .5 * k, 1.1 * k, .5 * k); });
    // 구역 1 산장 마을
    const cabins = [], gable = warp(new T.BoxGeometry(8.35, 3.25, 7), v => { if (v.y > 0) v.z *= .01; });
    along(.02, .34, 19, (s, e, i) => {
      const q = spot(s, e, LIMIT + 14); if (!q || near(s, [0], 26)) return;
      const a = q.face, F = [Math.sin(a), Math.cos(a)], X = [Math.cos(a), -Math.sin(a)], H = 4.6;
      const local = (u, v, w) => [q.x + X[0] * u + F[0] * w, q.g + v, q.z + X[1] * u + F[1] * w];
      const groundY = [q.g], frontY = [];
      for (const u of [-4.2, 0, 4.2]) for (const w of [-3.5, 0, 3.5]) {
        const [x, , z] = local(u, 0, w), y = height(x, z); groundY.push(y); if (w > 0) frontY.push(y);
      }
      // Sink the footings on the low side and keep the front door clear of the slope.
      q.g = Math.max(Math.max(...frontY) - .12, q.g - .6, Math.max(...groundY) - 3.7);
      const base = q.g - Math.min(...groundY) + .75;
      deco.add(new T.BoxGeometry(8.18, base, 6.85), '#817886', ...local(0, .16 - base * .5, 0), 1, 1, 1, 0, a);
      cabins.push(q);
      for (let j = 0; j < 5; j++) deco.add(rbox(8.4, .98, 7, .34, 2), j % 2 ? '#9a6238' : '#8a5530', ...local(0, .3 + j * .92, 0), 1, 1, 1, 0, a);
      deco.add(gable, '#8a5530', ...local(0, H + 1.31, 0), 1, 1, 1, 0, a);
      for (const v of [-1, 1]) {
        deco.add(rbox(10, .5, 5.6, .2).rotateX(v * .72), '#6b3f28', ...local(0, H + 1.4, v * 2.1), 1, 1, 1, 0, a)
          .add(rbox(10.2, .55, 5.7, .26).rotateX(v * .72), '#fbfdff', ...local(0, H + 1.9, v * 2.2), 1, 1, 1, 0, a);
      }
      for (const u of [-2.6, 2.6]) {
        glow.add(rbox(1.5, 1.4, .2, .1), '#fff', ...local(u, 2.6, 3.5), 1, 1, 1, 0, a);
        deco.add(new T.BoxGeometry(.11, 1.5, .12), '#683521', ...local(u, 2.6, 3.62), 1, 1, 1, 0, a)
          .add(new T.BoxGeometry(1.65, .1, .12), '#683521', ...local(u, 2.6, 3.62), 1, 1, 1, 0, a);
      }
      deco.add(rbox(1.5, 2.6, .3, .1), Y[i % 4], ...local(0, 1.5, 3.5), 1, 1, 1, 0, a)
        .add(rbox(1.2, 3.4, 1.2, .1), '#7d8496', ...local(2.8, H + 3.6, 0), 1, 1, 1, 0, a);
      for (let n = 0; n < 9; n++) {
        const [x, top, z] = local(0, .18 - n * .36, 3.77 + n * .42);
        const h = top - height(x, z) + .55; if (h < .35) break;
        deco.add(new T.BoxGeometry(2.2, h, .46), '#765043', x, top - h * .5, z, 1, 1, 1, 0, a)
          .add(new T.BoxGeometry(2.26, .1, .49), '#eff7ff', x, top, z, 1, 1, 1, 0, a);
      }
    });
    c.spread(tree.geo(), std({ roughness: .9, side: T.DoubleSide }), pines.filter(p => cabins.every(q => Math.hypot(p.x - q.x, p.z - q.z) > 7.4)));
    // 구역 2 얼음 기둥이 솟은 언 호수
    const ice = new Parts(), spike = (x, y, z, k, i) => { for (let j = 0; j < 5; j++) { const a = j * 1.3 + i, t = j ? .32 + hash(j + i) * .22 : .06; ice.add(new T.ConeGeometry(.62, 1, 6), ['#a8e4ff', '#d8f6ff', '#7fcfff'][j % 3], x + Math.cos(a) * k * (j ? .4 : 0), y + k * (j ? .5 : .95), z + Math.sin(a) * k * (j ? .4 : 0), k * .5, k * (j ? 1.3 : 2.2), k * .5, Math.sin(a) * t, 0, -Math.cos(a) * t); } };
    for (const [a, b] of track.def.ice) along(a, b, 8, (s, e, i) => { const q = spot(s, e, LIMIT + 3.4 + (i % 3) * 1.4); if (q) spike(q.x, q.g - .4, q.z, 1.6 + r() * 2.2, i); });
    for (const [a, b] of c.ICE) c.ribbon([-1, -.5, 0, .5, 1].map(u => [u * 9.4, .075, u]), new T.MeshStandardMaterial({ color: '#8fd4f8', roughness: .06, metalness: .1, envMapIntensity: 1.9, transparent: true, opacity: .62, polygonOffset: true, polygonOffsetFactor: -2 }), .1, false, Math.round(a / seg), Math.round(b / seg));
    // 구역 3 얼음 동굴
    cave(c, { inner: ['#5fb0ea', '#bfeaff'], outer: ['#eef5ff', '#c9dbf4'], glow: '#2a6fc0', flat: true, H: 13 }); for (let s = TUNNEL[0] + 3, i = 0; s < TUNNEL[1] - 2; s += 4.2, i++) { const e = i % 2 ? 1 : -1, q = at(s, e * (LIMIT + .2)), u = at(s, (hash(i) - .5) * 18); spike(q.x, q.y, q.z, 1 + hash(i * 3) * 1.3, i); ice.add(new T.ConeGeometry(.5, 1, 6), '#d8f6ff', u.x, u.y + 11.2, u.z, 1.1, 3 + hash(i * 5) * 2, 1.1, Math.PI); lite.add(lowball, ['#8ff0ff', '#c0a8ff'][i % 2], q.x, q.y + 3.4, q.z, .32); if (i % 3 === 0) spots.push({ ...at(s, e * 6), c: i % 2 ? '#58b8ff' : '#8a7aff' }); }
    split(ice.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .05, envMapIntensity: 1.7, emissive: '#1f5fae', emissiveIntensity: .28 }));
    // 나무 문과 고드름
    for (const f of [.045, .17, .27, .52, .6, .79]) over(fr(f), (p, q, p3) => { const L = LIMIT + 1.2, H = 10.6; for (const s of [-1, 1]) deco.add(cyl, '#8a5a3c', ...p(s * L, H / 2 - .3), .55, H, .55).add(ball, '#fbfdff', ...p(s * L, H + .5), 1, .6, 1).add(tube([p(s * L, H - 3), p(s * (L - 3), H - .4)], .3, 3, 6), '#8a5a3c'); deco.add(rbox(L * 2 + 3, 1, 1, .3), '#a06a44', q.x, q.y + H, q.z, 1, 1, 1, 0, q.h).add(rbox(L * 2 + 3.4, .55, 1.5, .26), '#fbfdff', q.x, q.y + H + .7, q.z, 1, 1, 1, 0, q.h); for (let i = -8; i <= 8; i++) { deco.add(cone, '#d8f2ff', ...p(i * 1.7, H - 1.2), .16, 1.1 + (i & 3) * .3, .16, Math.PI); if (i % 2) lite.add(lowball, Y[(i + 9) % 4], ...p3(i * 1.7, H - .1, -.7), .3); } });
    // 하늘을 오가는 곤돌라
    const A = [-150, 46, 60], Bz = [150, 52, -40], dir = Math.atan2(Bz[0] - A[0], Bz[2] - A[2]); const cable = new T.CatmullRomCurve3([A, [0, 40, 10], Bz].map(p => new T.Vector3(...p)));
    deco.add(new T.TubeGeometry(cable, 48, .14, 4), '#4a5670'); for (const q of [A, Bz]) { const y = height(q[0], q[2]); deco.add(cyl, '#5f6b86', q[0], (q[1] + y) / 2, q[2], .8, q[1] - y, .8); } const gon = [0, 1, 2, 3, 4].map(i => { const p = new Parts().add(rbox(4, 3.4, 5, .7, 3), Y[i % 4], 0, -4.4, 0).add(rbox(4.1, 1.3, 3.6, .2), '#dff4ff', 0, -4, 0).add(cyl, '#4a5670', 0, -1.4, 0, .12, 2.9, .12); for (const s of [-1, 1]) p.add(cone, Y[i % 4], s * 1.2, -2.2, 0, .55, 1.1, .4); const m = still(p.geo(), std({ roughness: .35 }), false); m.matrixAutoUpdate = true; return m; }); add(t => gon.forEach((m, i) => { cable.getPointAt((t * .016 + i * .2) % 1, m.position); m.rotation.set(0, dir, Math.sin(t * .9 + i) * .05); }));
    // 얼음 고양이 성
    const cas = new Parts(), tower = (x, z, h, R) => { cas.add(new T.CylinderGeometry(R * .86, R, h, 10), '#b8e4fb', tx + x, ty + h / 2, tz + z).add(new T.ConeGeometry(R * 1.2, R * 2.6, 10), '#6fb6f0', tx + x, ty + h + R * 1.3, tz + z); for (let i = 0; i < 6; i++) lite.add(rbox(.9, 1.7, .3, .1), '#ffe9a8', tx + x + Math.sin(i * 1.05) * R * .93, ty + h * .7, tz + z + Math.cos(i * 1.05) * R * .93, 1, 1, 1, 0, i * 1.05); }; tower(0, 0, 26, 8); tower(13, 3, 17, 4.4); tower(-12, 5, 20, 4.6); tower(4, -13, 14, 4); tower(-6, 14, 12, 3.8); catHead(cas, '#d8f4ff', '#8fc8f4', tx, ty + 34, tz, 7.6, Math.atan2(-tx, -tz)); cas.add(cyl, '#d8ecfb', tx, ty + 1, tz, 19, 4, 19); still(cas.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, envMapIntensity: 1.6, emissive: '#2a6fc0', emissiveIntensity: .2 }));
  }

  if (theme === 'jungle') {
    range(c, { h: a => 52 + 30 * Math.sin(a * 5 + 1) + 18 * Math.sin(a * 11), cols: ['#5fa684', '#76b894', '#a4d4b0'] });
    range(c, { h: a => 86 + 54 * Math.max(0, Math.cos(a * 1.5 + .6)) ** 8 + 24 * Math.sin(a * 7), cols: ['#86c0a4', '#9bccb0', '#bfe2c8'], R: 540, seed: 4 });
    // 길 위로 가지를 뻗은 거목
    const big = c.giants; along(.0, 1, 12.5, (s, e, i) => { const q = spot(s, e, LIMIT + 5.2 + (i % 4)); if (!q || near(s, [0], 40)) return; big.push({ x: q.x, y: q.g - .4, z: q.z, a: r() * 6, k: 2.3 + r() * .9, c: new T.Color().setHSL(.2 + r() * .12, .4, .5 + r() * .3) }); for (let j = 0; j < 4; j++) { const a = j * 1.57 + i; deco.add(tube([[q.x + Math.cos(a) * .5, q.g + 3.4, q.z + Math.sin(a) * .5], [q.x + Math.cos(a) * 1.7, q.g + 1, q.z + Math.sin(a) * 1.7], [q.x + Math.cos(a) * 3.6, q.g - .4, q.z + Math.sin(a) * 3.6]], .5, 5, 6), '#6b4a30'); } });
    // 덩굴
    for (let f = .03, i = 0; f < 1; f += .034, i++) over(fr(f), p => { const y = u => 12.6 - Math.sin(u * Math.PI) * (1.2 + (i % 3) * .5), P = u => p((u - .5) * 2 * (LIMIT + 4), y(u)); deco.add(tube([0, .2, .4, .6, .8, 1].map(P), .19, 16, 5), '#4f7a34'); for (let j = 1; j < 12; j++) { const u = j / 12, b = P(u), l = .8 + hash(i * 9 + j) * 1.6; deco.add(cyl, '#5f8f3c', b[0], b[1] - l / 2, b[2], .055, l, .055).add(lowball, j % 3 ? '#6fae3f' : Y[(i + j) % 4], b[0], b[1] - l, b[2], .4, .3, .4); } });
    // 버섯
    const shroom = (x, y, z, k, col, a) => { deco.add(warp(new T.CylinderGeometry(.5, .8, 2.4, 12, 4), v => { v.x *= 1 + v.y * v.y * .08; }), '#fff0d6', x, y + 1.2 * k, z, k); deco.add(warp(new T.SphereGeometry(1, 18, 9, 0, TAU, 0, Math.PI / 2), v => { v.y *= .8; }), col, x, y + 2.1 * k, z, 2.1 * k, 1.7 * k, 2.1 * k); lite.add(new T.CylinderGeometry(1.9, 1.2, .3, 16), '#ffe2a0', x, y + 2 * k, z, k * .98, k, k * .98); for (let j = 0; j < 6; j++) deco.add(lowball, '#fff8ea', x + Math.cos(a + j) * k * 1.4, y + (2.75 + (j % 2) * .2) * k, z + Math.sin(a + j) * k * 1.4, .32 * k, .18 * k, .32 * k); };
    along(.02, 1, 14, (s, e, i) => { const q = spot(s, -e, LIMIT + 2.8 + (i % 3) * 1.2); if (q && r() < .8) shroom(q.x, q.g - .2, q.z, .7 + r() * 1.3, ['#e0455a', '#ff8a3c', '#a35be0', '#2bb5a8'][i % 4], i); });
    // 구역 2 고양이 유적
    along(.3, .57, 10, (s, e, i) => { const q = spot(s, e, LIMIT + 3.8); if (!q) return; const k = i % 3; if (k === 0) { for (let j = 0; j < 3; j++) stone.add(rbox(2.6 - j * .2, 1.9, 2.6 - j * .2, .24), ['#a5a784', '#8f9472', '#b8b792'][j], q.x, q.g + .8 + j * 1.85, q.z, 1, 1, 1, 0, q.face + j * .12); catHead(stone, '#b8b792', '#7fa05a', q.x, q.g + 7.02, q.z, 1.7, q.face, '#3f4a30'); } else { const h = 4 + hash(i) * 5, rows = Math.ceil(h / 1.5); for (let j = 0; j < rows; j++) stone.add(new T.CylinderGeometry(.95, 1, 1.53, 10), j % 3 ? '#a5a784' : '#939a74', q.x, q.g + j * 1.5 + .6, q.z); if (h > 6.5) stone.add(rbox(2.9, .8, 2.9, .15), '#b8b792', q.x, q.g + rows * 1.5 + .2, q.z, 1, 1, 1, 0, q.face); } });
    for (const f of [.315, .43, .53]) over(fr(f), (p, q) => { for (const s of [-1, 1]) for (let j = 0; j < 6; j++) stone.add(rbox(2.7, 1.95, 2.7, .25), ['#a5a784', '#8f9472', '#b8b792'][(j + (s > 0 ? 1 : 0)) % 3], ...p(s * (LIMIT + 2), 1 + j * 1.9), 1, 1, 1, 0, q.h + (hash(j + s) - .5) * .12); for (let j = -5; j <= 5; j++) stone.add(rbox(3.2, 2.2, 2.9, .25), ['#a5a784', '#b8b792'][j & 1], ...p(j * 3.1, 12.6 + (hash(j + 7) - .5) * .3), 1, 1, 1, 0, q.h); catHead(stone, '#b8b792', '#7fa05a', ...p(0, 15.8), 2.4, q.h + Math.PI, '#3f4a30'); });
    // 구역 3 수정 동굴과 입구의 폭포
    cave(c, { inner: ['#4a3d68', '#6a5890'], outer: ['#5f7a48', '#7d8a5c'], H: 15 }); const gem = ['#59e8ff', '#ff72d2', '#a884ff', '#7dffb8'], crystal = (x, y, z, k, col, down) => { for (let j = 0; j < 5; j++) { const a = j * 1.3 + x, t = j ? .55 : .05, h = k * (j ? 1.7 : 3); lite.add(new T.CylinderGeometry(.02, .3, 1, 6), col, x + Math.cos(a) * k * (j ? .45 : 0), y + (down ? -1 : 1) * h * .42, z + Math.sin(a) * k * (j ? .45 : 0), k, h, k, Math.sin(a) * t + (down ? Math.PI : 0), 0, -Math.cos(a) * t); } };
    for (let s = TUNNEL[0] + 4, i = 0; s < TUNNEL[1] - 3; s += 5, i++) { const e = i % 2 ? 1 : -1, q = at(s, e * (LIMIT + .6)), u = at(s + 2, (hash(i * 7) - .5) * 20), k = gem[(i >> 1) % 4]; crystal(q.x, q.y, q.z, 1.1 + hash(i) * 1.2, k); if (i % 2) crystal(u.x, u.y + 13.4, u.z, .8 + hash(i * 3) * .7, gem[(i + 1) % 4], true); if (i % 2 === 0) spots.push({ ...at(s, e * 5.5), c: k }); }
    const fall = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: c.time, nT: { value: c.nt } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;uniform sampler2D nT;varying vec2 u;void main(){float n=texture2D(nT,vec2(u.x*1.4,u.y*.32+t*.75)).b*.6+texture2D(nT,vec2(u.x*4.,u.y*.8+t*1.3)).a*.5;float e=smoothstep(0.,.14,u.x)*(1.-smoothstep(.86,1.,u.x));vec3 c=mix(vec3(.35,.75,.85),vec3(1.),smoothstep(.45,.75,n));gl_FragColor=vec4(c,e*(.62+.3*n)*smoothstep(0.,.05,u.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    for (const [s, e] of [[TUNNEL[0] - 2, -1], [TUNNEL[0] - 2, 1], [TUNNEL[1] + 2, -1], [TUNNEL[1] + 2, 1]]) { const q = at(s, e * (LIMIT + 7)), m = new T.Mesh(new T.PlaneGeometry(10, 26, 1, 1), fall); m.position.set(q.x, q.y + 11, q.z); m.rotation.y = q.h; m.renderOrder = 2; scene.add(m);
      const back = s < TUNNEL[0] ? 3.8 : -3.8;
      stone.add(new T.CylinderGeometry(5.4, 6.3, 26, 9), TH.rock[0], q.x + Math.sin(q.h) * back, q.y + 10.6, q.z + Math.cos(q.h) * back, 1, 1, .63, 0, q.h);
      for (let i = 0; i < 5; i++) stone.add(rock(i + e), TH.rock[i % 3], q.x + (i - 2) * 2.6 * Math.cos(q.h), q.y + (i % 2 ? 0 : 23.6), q.z - (i - 2) * 2.6 * Math.sin(q.h), 2.6); }
    // 고양이 신전
    for (let j = 0; j < 6; j++) stone.add(rbox(42 - j * 6, 5, 42 - j * 6, .5), ['#a5a784', '#8f9472', '#b8b792'][j % 3], tx, ty + 2 + j * 5, tz, 1, 1, 1, 0, .4); for (let j = 0; j < 4; j++) { const a = .4 + j * Math.PI / 2; stone.add(rbox(6, 30, 4, .3), '#c4c29a', tx + Math.sin(a) * 14, ty + 13, tz + Math.cos(a) * 14, 1, 1, 1, -.52, a); const m = new T.Mesh(new T.PlaneGeometry(4.4, 33), fall); m.position.set(tx + Math.sin(a) * 15.6, ty + 15.4, tz + Math.cos(a) * 15.6); m.rotation.set(-.52, a, 0, 'YXZ'); m.renderOrder = 2; scene.add(m); } catHead(stone, '#c4c29a', '#7fa05a', tx, ty + 39, tz, 8.5, Math.atan2(-tx + 60, -tz - 40), '#3f4a30'); for (let i = 0; i < 4; i++) crystal(tx + Math.cos(i * 1.57 + 1.2) * 11, ty + 30, tz + Math.sin(i * 1.57 + 1.2) * 11, 2.4, gem[i]);
  }

  // 낮은 폭죽. 밤 코스와 마지막 바퀴에 터진다
  if (theme === 'night' || theme === 'city') {
    const N = 46, S = 4, m = new T.InstancedMesh(lowball, new T.MeshBasicMaterial({ color: new T.Color(2, 2, 2) }), N * S), o = new T.Object3D(); m.frustumCulled = false; scene.add(m); const shots = Array.from({ length: S }, (_, i) => ({ t0: -i * .8, x: 0, y: 0, z: 0, c: new T.Color('#fff') }));
    add((t, cam, last) => { m.visible = theme === 'night' || last; if (!m.visible) return; shots.forEach((f, j) => { let u = (t - f.t0) / 1.9; if (u > 1 || u < 0) { f.t0 = t; u = 0; const a = Math.random() * TAU, R = 90 + Math.random() * 70; f.x = cam.x + Math.cos(a) * R; f.z = cam.z + Math.sin(a) * R; f.y = 48 + Math.random() * 34; f.c.set(Y[Math.random() * 4 | 0]); } for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - y * y), a = i * 2.4, R = 24 * (1 - (1 - u) ** 3); o.position.set(f.x + Math.cos(a) * q * R, f.y + y * R - u * u * 9, f.z + Math.sin(a) * q * R); o.scale.setScalar(Math.max(.001, .75 * (1 - u) ** .7)); o.updateMatrix(); m.setMatrixAt(j * N + i, o.matrix); m.setColorAt(j * N + i, f.c); } }); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  }
  if (stone.p.length) split(stone.geo(), std({ roughness: .95 })); if (lite.p.length) split(lite.geo(), hot(theme === 'day' ? 1 : 1.75), false);
  return moving;
}
export { signTex, RAMPS, wrap };
