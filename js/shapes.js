// 조립용 도형과 재질
import * as T from '../vendor/three.min.js';
import { noise } from './tex.js';
const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), M = new T.Matrix4();
export class Parts {
  get empty() { return !this.p.length; }
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new T.Color(color);
    g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { this.p.push(p[i]); this.n.push(n[i]); }
    for (let i = 0; i < p.length; i += 3) this.c.push(c.r, c.g, c.b);
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    return g;
  }
}
// 모서리가 둥근 상자
export function rbox(w, h, d, r = .1, q = 2) {
  const g = new T.BoxGeometry(2, 2, 2, q * 2 + 1, q * 2 + 1, q * 2 + 1), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const base = [], off = [p.getX(i), p.getY(i), p.getZ(i)].map((v, a) => { const k = Math.round((v + 1) / 2 * (q * 2 + 1)); base[a] = (k <= q ? -1 : 1) * (H[a] - r); return k <= q ? k / q - 1 : (k - q - 1) / q; });
    const l = Math.hypot(...off) || 1; p.setXYZ(i, ...base.map((b, a) => b + off[a] / l * r)); n.setXYZ(i, ...off.map(o => o / l));
  }
  return g;
}
export function warp(g, f) { const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
export const tube = (pts, r, seg = 14, rs = 6, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), seg, r, rs, closed);
export const orb = new T.SphereGeometry(1, 22, 15), ball = new T.SphereGeometry(1, 16, 11), lowball = new T.SphereGeometry(1, 9, 6), cyl = new T.CylinderGeometry(1, 1, 1, 18), cone = new T.ConeGeometry(1, 1, 16), ring = new T.TorusGeometry(1, .2, 6, 30);
// 휘어서 쓰는 모서리 둥근 판 (흙받이 같은 것)
export function slab(w, h, d, r = .05, seg = 12) { const p = [], id = [], Q = 12; for (let i = 0; i <= seg + 2; i++) { const k = i === 0 || i === seg + 2 ? .72 : 1, z = i === 0 ? -d / 2 : i === seg + 2 ? d / 2 : (-.5 + (i - 1) / seg) * (d - r * 1.4); for (let j = 0; j < Q; j++) { const a = (j + .5) / Q * 6.2832, c = Math.cos(a), s = Math.sin(a); p.push((Math.sign(c) * (w / 2 - r) + c * r) * (k === 1 ? 1 : 1 - r / w * 1.2), (Math.sign(s) * (h / 2 - r) + s * r) * k, z); } } for (let i = 0; i < seg + 2; i++) for (let j = 0; j < Q; j++) { const a = i * Q + j, b = i * Q + (j + 1) % Q; id.push(a, b, a + Q, b, b + Q, a + Q); } for (let j = 1; j < Q - 1; j++) { const e = (seg + 2) * Q; id.push(0, j + 1, j, e, e + j, e + j + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length), 3)); g.setIndex(id); g.computeVertexNormals(); return g; }
// 테두리 점들을 도톰하게 부풀린 방석 모양 (별, 하트)
export function pillow(pts, d = .3) { const n = pts.length, p = [], id = [], R = [[1, 0], [.86, .62], [.5, .93]]; for (const s of [1, -1]) { const b = p.length / 3; for (const [r, z] of R) for (const [x, y] of pts) p.push(x * r, y * r, z * d * s); p.push(0, 0, d * s); const c = b + R.length * n; for (let k = 0; k < R.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = b + k * n + i, B = b + k * n + j, t = k === R.length - 1 ? [[A, B, c]] : [[A, B, A + n], [B, B + n, A + n]]; for (const f of t) id.push(...(s > 0 ? f : [f[0], f[2], f[1]])); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length), 3)); g.setIndex(id); g.computeVertexNormals(); return g; }
// 공 여러 개를 이음새 없이 녹여 붙인 한 덩어리. 가운데서 사방으로 선을 쏘아 겉면을 찾는다 (안쪽이 다 보이는 모양이어야 한다)
const domes = new Map();
function dome(d) { let o = domes.get(d); if (o) return o; const p = new T.IcosahedronGeometry(1, d).attributes.position, v = [], id = [], m = new Map(); for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], k = q.map(x => Math.round(x * 4096)).join(); let n = m.get(k); if (n === undefined) { m.set(k, n = v.length); v.push(q); } id.push(n); } domes.set(d, o = { v, id }); return o; }
export class Blob extends Parts {
  constructor(detail = 8, melt = .09, soft = 90) { super(); this.e = []; this.detail = detail; this.melt = melt; this.soft = soft; }
  add(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    if (geo !== ball && geo !== lowball && geo !== orb) return super.add(geo, color, x, y, z, sx, sy, sz, rx, ry, rz);
    const c = new T.Color(color), m = rx || ry || rz ? M.makeRotationFromEuler(E.set(rx, ry, rz)).elements.slice(0, 11) : null; this.e.push([x, y, z, sx, sy, sz, m, c]); return this;
  }
  get empty() { return !this.e.length && !this.p.length; }
  geo() {
    const L = this.e, n = L.length; if (!n) return super.geo(); const D = new Float64Array(n), k = this.melt; let w = 0, cx = 0, cy = 0, cz = 0; for (const [x, y, z, a, b, c] of L) { const v = a * b * c; w += v; cx += x * v; cy += y * v; cz += z * v; } cx /= w; cy /= w; cz /= w;
    const dist = (x, y, z) => { let s = 9; for (let i = 0; i < n; i++) { const q = L[i], m = q[6]; let a = x - q[0], b = y - q[1], c = z - q[2]; if (m) { const u = a * m[0] + b * m[1] + c * m[2], v = a * m[4] + b * m[5] + c * m[6]; c = a * m[8] + b * m[9] + c * m[10]; a = u; b = v; } a /= q[3]; b /= q[4]; c /= q[5]; const k0 = Math.sqrt(a * a + b * b + c * c), d = D[i] = k0 < 1e-4 ? -Math.min(q[3], q[4], q[5]) : k0 * (k0 - 1) / Math.sqrt((a / q[3]) ** 2 + (b / q[4]) ** 2 + (c / q[5]) ** 2), h = Math.max(k - Math.abs(d - s), 0) / k; s = Math.min(d, s) - h * h * k * .25; } return s; };
        const { v, id } = dome(this.detail), P = [], N = [], C = [], h = .01;
    for (const [dx, dy, dz] of v) {
      // 먼저 공마다 선이 빠져나가는 곳을 바로 계산하고, 녹아 붙은 만큼만 몇 걸음 더 찾는다
      let r = 0; for (const q of L) { const m = q[6]; let a = cx - q[0], b = cy - q[1], c = cz - q[2], u = dx, v = dy, w = dz; if (m) { [a, b, c] = [a * m[0] + b * m[1] + c * m[2], a * m[4] + b * m[5] + c * m[6], a * m[8] + b * m[9] + c * m[10]]; [u, v, w] = [u * m[0] + v * m[1] + w * m[2], u * m[4] + v * m[5] + w * m[6], u * m[8] + v * m[9] + w * m[10]]; } a /= q[3]; b /= q[4]; c /= q[5]; u /= q[3]; v /= q[4]; w /= q[5]; const A = u * u + v * v + w * w, B = a * u + b * v + c * w, C = a * a + b * b + c * c - 1, e = B * B - A * C; if (e > 0) r = Math.max(r, (Math.sqrt(e) - B) / A); }
      r += k * .5; for (let i = 0; i < 9; i++) { const d = dist(cx + dx * r, cy + dy * r, cz + dz * r); r -= d * .92; if (Math.abs(d) < .002) break; } const x = cx + dx * r, y = cy + dy * r, z = cz + dz * r; dist(x, y, z);
      let lo = 9, a = 0, b = 0, c = 0, sum = 0; for (let i = 0; i < n; i++) lo = Math.min(lo, D[i]); for (let i = 0; i < n; i++) { const e = Math.exp((lo - D[i]) * this.soft) * (1 + i * .02), q = L[i][7]; a += q.r * e; b += q.g * e; c += q.b * e; sum += e; } C.push([a / sum, b / sum, c / sum]);
      const n1 = dist(x + h, y - h, z - h), n2 = dist(x - h, y - h, z + h), n3 = dist(x - h, y + h, z - h), n4 = dist(x + h, y + h, z + h), nx = n1 - n2 - n3 + n4, ny = -n1 - n2 + n3 + n4, nz = -n1 + n2 - n3 + n4, l = Math.hypot(nx, ny, nz) || 1; P.push([x, y, z]); N.push([nx / l, ny / l, nz / l]);
    }
    for (const i of id) { const a = P[i], b = N[i], c = C[i]; this.p.push(a[0], a[1], a[2]); this.n.push(b[0], b[1], b[2]); this.c.push(c[0], c[1], c[2]); } this.e = []; return super.geo();
  }
}
// 큰 덩어리를 칸으로 나눠서 화면 밖은 그리지 않게 한다
export function cells(geo, size = 70) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, map = new Map();
  for (let i = 0; i < p.length; i += 9) { const k = Math.floor(p[i] / size) + ',' + Math.floor(p[i + 2] / size); (map.get(k) || map.set(k, []).get(k)).push(i / 3); }
  return [...map.values()].map(t => { const o = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const n = a.itemSize, src = a.array, out = new Float32Array(t.length * 3 * n); t.forEach((v, i) => out.set(src.subarray(v * n, (v + 3) * n), i * 3 * n)); o.setAttribute(k, new T.BufferAttribute(out, n)); } return o; });
}
export const std = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...o });
export const MAT = {
  paint: std({ roughness: .16, metalness: .05, envMapIntensity: 1.25 }), matte: std({ roughness: .72 }), metal: std({ roughness: .2, metalness: .95 }), glossy: std({ roughness: .06 }), gold: std({ roughness: .17, metalness: .72, envMapIntensity: 1.5 }),
  rough: std({ roughness: .95 }),
};
// 울퉁불퉁한 바위
const nz = noise(64, 6, 3, 77);
export const rock = seed => warp(new T.IcosahedronGeometry(1, 2), v => { const a = Math.atan2(v.z, v.x) / 6.283 * 64 + seed * 13, b = v.y * 20 + seed * 7 + 64; const k = .68 + nz[((b & 63) * 64) + (a & 63)] * .65; v.multiplyScalar(k); v.y *= .75; });

// 털: 같은 모양을 조금씩 부풀려 여러 겹 그린다. 가닥 자리를 흩뜨려 격자가 보이지 않게 하고, 멀리서는 부드러운 솜처럼 뭉갠다
const furCache = new Map(); export const KEEP_A = { blending: 5, blendSrc: 201, blendDst: 200, blendSrcAlpha: 200, blendDstAlpha: 201 }; // 색은 그대로 덮고, 투명도는 가장자리를 부드럽게 하는 데만 쓴다
export function furMat(layers, len, dens) {
  const key = [layers, len, dens].join(); if (furCache.has(key)) return furCache.get(key);
  const m = std({ roughness: .95, envMapIntensity: .85, alphaToCoverage: true, ...KEEP_A });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vH; varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vH = float(gl_InstanceID + 1) / ${layers.toFixed(1)}; vP = position; vec3 sway = vec3(sin(position.y * 5. + position.z * 3.), -1.1, -.75 + .3 * sin(position.x * 6. + position.y * 4.)) * .42;
      transformed += (normal * vH * (1. - .18 * vH) + sway * vH * vH) * ${len.toFixed(3)};`);
    s.fragmentShader = `varying float vH; varying vec3 vP;
      vec3 h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 fq = mat3(.74, .43, -.52, -.57, .81, -.13, .36, .4, .84) * vP * ${(dens * 1.55).toFixed(1)}; float fz = clamp((length(fwidth(fq)) - .55) * 1.1, 0., 1.), al = pow(max(0., 1. - vH), 1.4), tone = .5;
      if (fz < .98) { vec3 fc = floor(fq), fh = h3(fc); float tall = .45 + .55 * fh.x, u = vH / tall, dd = length(fract(fq) - .5 - (fh - .5) * .34); float st = (1. - smoothstep(-.12, .12, dd - .66 * (1. - .72 * u * u))) * step(u, 1.); al = mix(st, al, fz); tone = mix(fh.y, .5, fz); }
      if (al < .3) discard; diffuseColor.a = al;
      float clump = sin(vP.x * 9. + sin(vP.y * 7.) * 1.6) * sin(vP.y * 8. + sin(vP.z * 9.) * 1.4);
      diffuseColor.rgb *= (.83 + .23 * vH) * (.955 + .09 * tone) * (1. + .045 * clump);`)
      .replace('#include <opaque_fragment>', `{ float rim = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6); outgoingLight += diffuseColor.rgb * rim * .24 * vH; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fur2' + key; furCache.set(key, m); return m;
}
const furRoot = std({ roughness: 1, color: '#d2c8c4' }), furFar = std({ roughness: .95 });
export function furry(geo, len = .085, dens = 26) {
  const g = new T.Group(), base = new T.Mesh(geo, furRoot); base.castShadow = true; g.add(base);
  const shells = new T.InstancedMesh(geo, furMat(12, len, dens), 12); for (let i = 0; i < 12; i++) shells.setMatrixAt(i, M.identity()); shells.frustumCulled = false; shells.receiveShadow = true; g.add(shells);
  g.lod = n => { shells.visible = n > 0; base.material = n ? furRoot : furFar; if (n) { shells.count = n; shells.material = furMat(n, len, dens); } };
  return g;
}
