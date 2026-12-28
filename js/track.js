// 트랙: 닫힌 곡선을 같은 간격의 점으로 나눈 것. 화면 코드에 의존하지 않는다.
// load(번호, 거울)로 바꾼다. track, PADS 같은 값은 바뀐 트랙을 그대로 가리킨다.
export const TRACKS = [
  { id: 'island', name: '햇살 섬', note: '바닷가와 꽃밭을 달려요', theme: 'day', mark: [15, -45],
    pts: [[-60, 2, -120], [20, 2, -125], [95, 3, -115], [140, 9, -70], [130, 16, -15], [80, 15, 5], [45, 9, 45], [85, 3, 85], [70, 2, 130], [10, 2, 135], [-30, 5, 95], [-35, 12, 40], [-80, 18, 15], [-135, 12, 35], [-165, 4, -20], [-130, 2, -85]],
    pads: [[.1, 3], [.36, -3], [.57, 2], [.87, -2]], ramps: [[.315, 0], [.61, 0], [.93, 0]], tunnel: [.655, .735], boxes: [.17, .42, .535, .8] },
  { id: 'dune', name: '노을 사막', note: '모래바람이 등을 밀어요', gust: [[.02, .12], [.72, .82]], theme: 'dusk', mark: [-60, 48],
    pts: [[-70, 2, -125], [10, 2, -130], [90, 4, -120], [145, 8, -75], [150, 12, -10], [105, 14, 30], [60, 10, 0], [20, 6, -45], [-30, 8, -60], [-60, 14, -20], [-20, 18, 25], [40, 12, 70], [60, 5, 120], [5, 2, 140], [-70, 3, 130], [-130, 8, 90], [-150, 10, 25], [-150, 5, -45], [-125, 2, -100]],
    pads: [[.06, -3], [.375, 3], [.575, -2], [.78, 3]], ramps: [[.33, 0], [.51, 0], [.85, 0]], tunnel: [.665, .735], boxes: [.11, .4, .635, .81] },
  { id: 'lantern', name: '달빛 축제', note: '꼬불꼬불 드리프트', theme: 'night', mark: [60, 75],
    pts: [[-50, 3, -125], [30, 3, -128], [105, 3, -110], [140, 5, -60], [95, 8, -25], [45, 9, -55], [0, 10, -35], [25, 12, 15], [90, 12, 30], [140, 9, 60], [120, 4, 115], [60, 3, 130], [15, 6, 90], [-30, 9, 65], [-60, 6, 110], [-115, 3, 120], [-155, 4, 70], [-130, 8, 25], [-75, 12, 10], [-65, 12, -40], [-105, 8, -65], [-120, 4, -110]],
    pads: [[.08, 3], [.24, -3], [.585, 2], [.9, -2]], ramps: [[.37, 0], [.545, 0], [.8, 0]], tunnel: [.665, .74], boxes: [.12, .34, .505, .765] },
  // gust: 뒤에서 바람이 미는 구간 · ice: 드리프트가 빨리 차는 얼음 구간 · jump: 점프 높이 배율
  { id: 'city', name: '도심 질주', note: '부스트 발판이 가득한 밤 도시', theme: 'city', mark: [-20, -10],
    pts: [[-70, 2, -130], [0, 2, -130], [70, 2, -130], [135, 2, -123], [147, 3, -75], [138, 4, -28], [90, 5, -18], [66, 5, 15], [92, 5, 48], [140, 4, 62], [146, 3, 108], [105, 2, 131], [40, 2, 128], [-20, 2, 128], [-80, 2, 129], [-128, 2, 118], [-134, 3, 70], [-100, 5, 38], [-84, 6, 0], [-112, 5, -36], [-146, 3, -66], [-134, 2, -118]],
    pads: [[.035, 4], [.075, -4], [.215, -3], [.3, 3], [.47, -3], [.5, 4], [.6, -4], [.635, 4], [.86, 3]], ramps: [[.112, 0], [.378, 0], [.55, 0]], tunnel: [.685, .765], boxes: [.15, .34, .58, .83] },
  { id: 'snow', name: '눈꽃 고개', note: '얼음길에서 미끄러져요', theme: 'snow', mark: [70, -60], ice: [[.355, .435], [.9, .985]],
    pts: [[-60, 4, -130], [15, 4, -134], [90, 6, -126], [140, 10, -88], [142, 15, -30], [110, 20, 10], [60, 24, -10], [15, 27, -45], [-28, 27, -40], [-38, 24, 5], [0, 20, 40], [55, 16, 55], [100, 12, 85], [80, 8, 130], [20, 6, 138], [-50, 6, 132], [-110, 7, 118], [-140, 9, 65], [-112, 12, 15], [-120, 10, -40], [-148, 6, -85], [-120, 4, -125]],
    pads: [[.04, -3], [.2, 3], [.5, -3], [.62, 3], [.77, -3]], ramps: [[.09, 0], [.3, 0], [.465, 0], [.82, 0]], tunnel: [.65, .735], boxes: [.13, .26, .57, .87] },
  { id: 'jungle', name: '수정 동굴 정글', note: '버섯을 밟으면 높이 뛰어올라요', theme: 'jungle', mark: [-50, 25], jump: 1.28,
    pts: [[-60, 3, -132], [10, 3, -128], [70, 4, -138], [130, 6, -118], [146, 9, -65], [108, 12, -35], [55, 13, -48], [22, 13, -15], [52, 12, 22], [108, 10, 25], [148, 8, 62], [128, 6, 112], [75, 5, 128], [35, 5, 92], [-10, 6, 85], [-40, 7, 122], [-95, 7, 134], [-142, 6, 98], [-128, 7, 45], [-110, 9, 0], [-150, 7, -42], [-135, 4, -105]],
    pads: [[.03, 3], [.135, -3], [.25, 3], [.48, -3], [.68, 3], [.92, -3]], ramps: [[.075, 0], [.367, 0], [.778, 0]], tunnel: [.6, .755], boxes: [.17, .33, .55, .865] },
];
export const HALF = 9.5;    // 도로 절반 폭
export const LIMIT = 14.5;  // 울타리까지의 거리
export const N = 640;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);

function build(PTS) {
  const raw = [], n = PTS.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < 100; j++) {
    const p = [-1, 0, 1, 2].map(o => PTS[(i + o + n) % n]);
    raw.push([0, 1, 2].map(k => cr(p[0][k], p[1][k], p[2][k], p[3][k], j / 100)));
  }
  // 급하게 꺾이는 곳을 둥글린다
  for (let r = 0; r < 220; r++) {
    const c = raw.map(p => [...p]);
    raw.forEach((p, i) => { const a = c[(i + raw.length - 6) % raw.length], b = c[(i + 6) % raw.length]; for (let k = 0; k < 3; k++) p[k] = (a[k] + b[k] + 2 * c[i][k]) / 4; });
  }
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2]));
  }
  const len = cum.at(-1), pts = [];
  for (let i = 0, j = 0; i < N; i++) {
    const want = len * i / N;
    while (cum[j + 1] < want) j++;
    const t = (want - cum[j]) / (cum[j + 1] - cum[j]), a = raw[j], b = raw[(j + 1) % raw.length];
    pts.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t });
  }
  const seg = len / N;
  pts.forEach((p, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], d = Math.hypot(b.x - a.x, b.z - a.z);
    p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d;
    p.h = Math.atan2(p.tx, p.tz); p.slope = (b.y - a.y) / d;
  });
  // 양수 = 왼쪽으로 굽음
  pts.forEach((p, i) => { p.curv = wrap(pts[(i + 4) % N].h - pts[(i + N - 4) % N].h) / (8 * seg); });
  return { pts, len, seg };
}
export let track, PADS, RAMPS, TUNNEL, BOXES, COINS, MARK, ICE, GUST;
let pts, len, seg;
const mod = (a, b) => ((a % b) + b) % b;

// s 만큼 진행한 곳에서 오른쪽으로 lat 떨어진 점
export function at(s, lat = 0) {
  const f = mod(s, len) / seg, i = Math.floor(f) % N, t = f - Math.floor(f), a = pts[i], b = pts[(i + 1) % N];
  const h = a.h + wrap(b.h - a.h) * t;
  return { x: a.x + (b.x - a.x) * t - Math.cos(h) * lat, z: a.z + (b.z - a.z) * t + Math.sin(h) * lat, y: a.y + (b.y - a.y) * t, h, curv: a.curv, slope: a.slope };
}
// 좌표를 트랙 위치로. hint 주변만 찾아서 옆 도로로 건너뛰지 않는다.
export function project(x, z, hint = -1) {
  let best = 1e9, bi = 0;
  const from = hint < 0 ? 0 : hint - 24, to = hint < 0 ? N : hint + 25;
  for (let j = from; j < to; j++) {
    const i = mod(j, N), d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2;
    if (d < best) { best = d; bi = i; }
  }
  const p = pts[bi], dx = x - p.x, dz = z - p.z;
  return { idx: bi, s: mod(bi * seg + dx * p.tx + dz * p.tz, len), lat: -dx * p.tz + dz * p.tx };
}
export const ds = (a, b) => { const d = mod(a - b, len); return d > len / 2 ? d - len : d; };
export const within = (zones, s) => { const q = mod(s, len); return zones.some(z => q > z[0] && q < z[1]); };
const PACE = 36, RISE = 10.6, FALL = 11.5; // 기본 최고 속도로 점프대를 지날 때의 포물선
export function load(n = 0, mirror = false) {
  const d = TRACKS[n], m = mirror ? -1 : 1;
  if (track?.n === n && track.mirror === mirror) return track;
  track = Object.assign(build(d.pts.map(([x, y, z]) => [x * m, y, z])), { n, mirror, def: d, theme: d.theme }); ({ pts, len, seg } = track);
  MARK = [d.mark[0] * m, d.mark[1]];
  PADS = d.pads.map(([f, lat]) => ({ s: f * len, lat: lat * m }));
  RAMPS = d.ramps.map(([f, lat]) => ({ s: f * len, lat, w: 5 })); // 가운데 위치와 절반 폭
  TUNNEL = d.tunnel.map(f => f * len); [ICE, GUST] = [d.ice, d.gust].map(z => (z || []).map(q => q.map(f => f * len)));
  BOXES = d.boxes.flatMap(f => [-6.3, -2.1, 2.1, 6.3].map(lat => ({ s: f * len, lat, ...at(f * len, lat) })));
  // 토큰: 빈 구간에는 줄지어, 점프대 뒤에는 날아가는 길을 따라 놓는다
  COINS = []; const busy = [...PADS.map(p => p.s), ...RAMPS.map(r => r.s + 14), ...BOXES.map(b => b.s)];
  for (let s = 40, g = 0; s < len - 30; s += 26) {
    if (busy.some(b => Math.abs(ds(b, s + 7)) < 17)) continue;
    const c = at(s + 7).curv, side = Math.abs(c) > .012 ? -Math.sign(c) * 4.6 : [-4.6, 0, 4.6, 0][g % 4], to = Math.abs(c) > .012 ? side : side + [3, -3, -3, 3][g % 4]; g++;
    for (let i = 0; i < 5; i++) COINS.push({ s: s + i * 3.4, lat: side + (to - side) * i / 4, up: 0 });
    s += 14;
  }
  for (const r of RAMPS) for (let i = 1; i < 6; i++) { const t = i * 5 / PACE; COINS.push({ s: r.s + i * 5, lat: 0, up: RISE * (d.jump || 1) * t - FALL * t * t }); }
  COINS = COINS.map(c => ({ ...c, ...at(c.s, c.lat), s: mod(c.s, len) }));
  return track;
}
load(0);
