// 섬: 땅, 도로, 바다, 나무, 풀, 구조물
import * as T from '../vendor/three.min.js';
import { Parts, rbox, warp, tube, ball, lowball, cyl, cone, ring, MAT, std, rock, cells, KEEP_A } from './shapes.js';
import { rng, tex, noiseTex, grassTex, roadTex, roadGlow, knitTex, leafTex, frondTex, signTex } from './tex.js';
import { track, at, HALF, LIMIT, PADS, RAMPS, TUNNEL, MARK, ICE, N } from './track.js';
import { THEME } from './theme.js';
import { CHARS } from './racer.js';
import { dress } from './scenery.js';
export const SUN = new T.Vector3(...THEME.day.sun).normalize();
let TH = THEME.day;
export function useTheme(name) { TH = THEME[name]; SUN.set(...TH.sun).normalize(); return TH; }
const G = 160, W = 520, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const glsl = v => `vec3(${v.map(n => (+n).toFixed(3)).join()})`;
function ground(x, z) {
  let w = 0, y = 0, near = 1e9;
  for (let i = 0; i < N; i += 4) { const p = track.pts[i], d = (p.x - x) ** 2 + (p.z - z) ** 2, k = 1 / (d * d + 1); near = Math.min(near, d); w += k; y += k * p.y; }
  near = Math.sqrt(near); y /= w; const out = sm(LIMIT + 1, LIMIT + 34, near), r = Math.hypot(x / 224, z / 206) + Math.sin(Math.atan2(z, x) * 5) * .025;
  y += -.55 + out * (1.5 + 4 * TH.hills * Math.sin(x * .045) * Math.cos(z * .05) + 1.6 * Math.sin(x * .11 + z * .07)) + 13 * Math.exp(-((x - MARK[0]) ** 2 + (z - MARK[1]) ** 2) / 900) * out;
  const e = sm(.82, 1, r); return { y: Math.max(y, .9) * (1 - e) - 5 * e, near, r };
}
const time = { value: 0 }; // 모든 바람과 물결이 같이 쓰는 시계
function windy(mat, amp, byUv) { // 꼭대기로 갈수록 많이 흔들린다
  mat.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 ip = vec3(instanceMatrix[3]); float wv = sin(uT * 1.9 + ip.x * .13 + ip.z * .17) + .5 * sin(uT * 4.3 + ip.x * .5 + position.x * 2.); float hh = ${byUv ? 'uv.y' : 'max(0., position.y) * .16'}; transformed.x += wv * hh * hh * ${amp.toFixed(2)}; transformed.z += wv * hh * hh * ${(amp * .6).toFixed(2)};`); };
  if (!byUv) { const go = mat.onBeforeCompile; Object.assign(mat, { alphaToCoverage: true, ...KEEP_A }); mat.onBeforeCompile = s => { go(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n    normal = normalize(vNormal); nonPerturbedNormal = normal;'); }; } // 잎은 앞뒤 가리지 않고 덩어리째 부드럽게 빛을 받고, 가장자리도 매끈하다
  mat.customProgramCacheKey = () => 'wind' + amp + byUv; return mat;
}
export function sky() { // 구름 낀 하늘. 트랙을 바꿀 때 한 번만 그려서 반사와 배경에 쓴다
  const K = TH.sky, m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { sun: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 sun;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);} float f3(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.05+1.7;a*=.5;}return s;} float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(${glsl(K.hz)},${glsl(K.zn)},pow(y,.55));c=mix(c,${glsl(K.hot)},.5*pow(1.-y,9.));float s=max(dot(v,sun),0.);
    float az=atan(v.z,v.x);vec2 q=vec2(cos(az),sin(az))*2.2+vec2(v.y*2.,-v.y*2.);float top=fb(q*1.5+9.);float base=smoothstep(.02,.07,v.y)*(1.-smoothstep(.1+top*.32,.17+top*.36,v.y));float puff=f3(v*vec3(5.2,11.,5.2)+3.)*1.02;float cl=smoothstep(.46,.62,puff*.75+top*.33)*base;
    float lit=smoothstep(.35,.75,puff+(v.y-.1)*1.2);vec3 cc=mix(${glsl(K.cd)},${glsl(K.cl)},lit);cc+=${glsl(K.rim)}*pow(s,6.);
    ${K.star ? 'vec3 sp=v*95.,sc=floor(sp);float sr=h3(sc);c+=vec3(.9,.95,1.2)*(1.-smoothstep(.02,.22,length(fract(sp)-.5)))*step(.982,sr)*(.4+1.6*fract(sr*91.))*smoothstep(.02,.2,v.y);' : ''}
    vec2 u=v.xz/(y+.18);float ci=smoothstep(.5,.85,fb(u*vec2(.8,2.4)+4.))*.4*smoothstep(.15,.4,v.y);c=mix(c,${glsl(K.cl)}*1.07,ci);c=mix(c,cc,cl*.96);
    c+=${glsl(K.glow)}*(pow(s,12.)*.18+pow(s,90.)*.35)+${glsl(K.disc)}*smoothstep(${K.size},${K.size + (1 - K.size) * .4},s);if(v.y<0.)c=mix(${glsl(K.hz)},${glsl(K.gd)},smoothstep(0.,.25,-v.y));gl_FragColor=vec4(c,1.);}` });
  return new T.Mesh(new T.SphereGeometry(50, 48, 32), m);
}
export function buildIsland(scene, cube) {
  const nt = noiseTex(), still = (geo, mat, cast = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); return m; }, split = (geo, mat, cast) => cells(geo).forEach(g => still(g, mat, cast));
  const theme = track.theme, night = theme === 'night', dusk = theme === 'dusk', city = theme === 'city', snow = theme === 'snow', jungle = theme === 'jungle', old = !city && !snow && !jungle, spots = [], giants = [], frac = s => s / 866 * track.len, neon = new Parts();
  const trees = [];
  const o = new T.Object3D(), inst = (geo, mat, list, cast = true) => {
    if (!list.length) return null; const m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(q.rx || 0, q.a, 0); if (q.s) o.scale.set(...q.s); else o.scale.setScalar(q.k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q.c) m.setColorAt(i, q.c); });
    m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.full = list.length; scene.add(m); return m;
  }, spread = (geo, mat, list, cast) => { const map = new Map(); list.forEach(q => { const k = Math.floor(q.x / 75) + ',' + Math.floor(q.z / 75); (map.get(k) || map.set(k, []).get(k)).push(q); }); const out = [...map.values()].map(l => inst(geo, mat, l, cast)); trees.push(...out); return out; };
  // --- 땅 ---
  const pos = [], wt = [], idx = [], H = new Uint8Array((G + 1) ** 2 * 4), hs = new Float32Array((G + 1) ** 2);
  for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const x = (i / G - .5) * W, z = (j / G - .5) * W, g = ground(x, z), k = j * (G + 1) + i; hs[k] = g.y; pos.push(x, g.y, z); H.set([Math.max(0, Math.min(255, (g.y + 5) / 8 * 255)), 0, 0, 255], k * 4); wt.push(sm(2.2, .9, g.y + Math.sin(x * .2) * .3)); if (i < G && j < G) idx.push(k, k + G + 1, k + 1, k + 1, k + G + 1, k + G + 2); }
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); tg.setAttribute('sand', new T.Float32BufferAttribute(wt, 1)); tg.setIndex(idx); tg.computeVertexNormals();
  // Follow the same diagonal as the terrain triangles, including on steep banks.
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const height = (x, z) => {
    const u = clamp((x / W + .5) * G, 0, G), v = clamp((z / W + .5) * G, 0, G);
    const i = Math.min(G - 1, u | 0), j = Math.min(G - 1, v | 0), a = u - i, b = v - j, k = j * (G + 1) + i;
    return a + b <= 1 ? hs[k] * (1 - a - b) + hs[k + 1] * a + hs[k + G + 1] * b
      : hs[k + G + 2] * (a + b - 1) + hs[k + G + 1] * (1 - a) + hs[k + 1] * (1 - b);
  };
  const land = new T.MeshStandardMaterial({ roughness: .95, envMapIntensity: .55 }), gt = grassTex();
  land.onBeforeCompile = s => { s.uniforms.gT = { value: gt }; s.uniforms.nT = { value: nt };
    s.vertexShader = 'attribute float sand;varying float vS;varying vec3 vW,vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sand;vW=position;vG=normal;');
    s.fragmentShader = 'uniform sampler2D gT,nT;varying float vS;varying vec3 vW,vG;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec4 n1=texture2D(nT,vW.xz*.0105),n2=texture2D(nT,vW.xz*.07);vec3 g=mix(texture2D(gT,vW.xz*.19).rgb,texture2D(gT,vW.zx*.043).rgb,.4);g*=mix(vec3(.8,.98,.72),vec3(1.34,1.2,.86),smoothstep(.3,.7,n1.b));g*=${glsl(TH.grass)};
      float stripe=.5+.5*sin((vW.x+vW.z)*.5+3.*n1.b);g*=.93+.08*smoothstep(.3,.7,stripe)+.06*n2.a;
      ${city ? 'vec2 tl=abs(fract(vW.xz/2.6)-.5);float jo=smoothstep(.46,.49,max(tl.x,tl.y));vec2 tc=floor(vW.xz/2.6);g=mix(vec3(.2,.19,.29),vec3(.3,.27,.4),fract(sin(dot(tc,vec2(12.9,78.2)))*43758.5))*(1.-jo*.5)*(.8+.4*n1.b);' : ''}${snow ? 'g=mix(vec3(.78,.86,.98),vec3(1.,.99,1.),smoothstep(.3,.7,n1.b))*(.9+.16*n2.a)*(.97+.05*sin((vW.x*.6+vW.z)*.9+n1.b*14.));' : ''}
      vec3 sd=${snow ? 'vec3(.8,.88,.97)' : city ? 'vec3(.3,.28,.4)' : 'vec3(.86,.68,.42)'}*(.84+.3*n2.a)*(1.-.1*smoothstep(.5,.7,.5+.5*sin(vW.y*22.+n2.b*9.)));sd*=mix(.6,1.,smoothstep(-.4,.5,vW.y));vec3 rk=mix(${dusk ? 'vec3(.62,.32,.18),vec3(.86,.54,.32)' : snow ? 'vec3(.4,.47,.6),vec3(.86,.92,1.)' : jungle ? 'vec3(.24,.3,.18),vec3(.46,.5,.32)' : 'vec3(.4,.33,.3),vec3(.68,.58,.48)'},texture2D(nT,vec2(vW.x+vW.z,vW.y*3.)*.05).b);
      float st=1.-smoothstep(.62,.76,normalize(vG).y);diffuseColor.rgb=mix(mix(g,sd,smoothstep(.3,.7,vS+(n2.b-.5)*.5+${TH.sand.toFixed(2)}*${dusk ? '(1.-smoothstep(.6,.74,n1.b))' : '(1.-smoothstep(.42,.62,n1.b))'})),rk,st);`); };
  split(tg, land, false);
  // --- 도로와 갓길 ---
  const ribbon = (rows, mat, vScale, cast = false, from = 0, to = N) => { // rows: [옆 위치, 높이, u]
    const p = [], uv = [], id = [], sand = [], R = rows.length; for (let i = from; i <= to; i++) { const s = i * track.seg, q = at(s), c = Math.cos(q.h), n = Math.sin(q.h); for (const [l, y, u] of rows) { p.push(q.x - c * l, q.y + y, q.z + n * l); uv.push(u, s * vScale); sand.push(0); } }
    for (let i = 0; i < to - from; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j; id.push(a, a + 1, a + R, a + 1, a + R + 1, a + R); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('sand', new T.Float32BufferAttribute(sand, 1)); g.setIndex(id); g.computeVertexNormals(); return still(g, mat, cast);
  };
  const vS = Math.round(track.len / 16) / track.len, rt = roadTex(theme, TH.lane), rg = TH.wet ? roadGlow(TH.lane) : null;
  ribbon([-1, -.6, -.2, .2, .6, 1].map(u => [u * HALF, .05 - u * u * .05, u / 2 + .5]), new T.MeshStandardMaterial({ color: TH.road, map: rt, bumpMap: rt, bumpScale: 1.2, roughness: TH.wet ? .3 : .72, envMapIntensity: TH.wet ? 1.5 : .8, ...(rg ? { emissive: '#ffffff', emissiveMap: rg, emissiveIntensity: 1.5 } : {}) }), vS);
  const shoulder = [[HALF + .75, .02], [HALF + 2.5, .06], [LIMIT + .5, .12], [LIMIT + 4, -.35], [LIMIT + 6.5, -2.4], [LIMIT + 7, -4.8]];
  for (const s of [-1, 1]) ribbon(shoulder.map(([l, y]) => [l * s, y, 0]).sort((a, b) => a[0] - b[0]), land, 1);
  const roadside = (q, d) => {
    const base = height(q.x, q.z);
    for (let i = 1; i < shoulder.length; i++) {
      const [l, y] = shoulder[i]; if (d > l) continue;
      const [prev, h] = shoulder[i - 1];
      return Math.max(base, q.y + h + (y - h) * (d - prev) / (l - prev));
    }
    return base;
  };
  const curbT = tex((() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d'); x.fillStyle = TH.kerb[0]; x.fillRect(0, 0, 16, 64); x.fillStyle = TH.kerb[1]; x.fillRect(0, 0, 16, 32); return c; })()), curbM = new T.MeshStandardMaterial({ map: curbT, roughness: .35, ...(city ? { emissive: '#ffffff', emissiveMap: curbT, emissiveIntensity: .7 } : {}) });
  for (const s of [-1, 1]) ribbon([[HALF - .1, 0], [HALF + .08, .13], [HALF + .5, .16], [HALF + .78, .1], [HALF + .9, -.1]].map(([l, y]) => [l * s, y, 0]).sort((a, b) => a[0] - b[0]), curbM, Math.round(track.len / 4) / track.len);
  // 출발선
  const chk = tex((() => { const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d'); for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) { x.fillStyle = (i + j) % 2 ? '#fffaf0' : '#1d1a24'; x.fillRect(i * 16, j * 16, 16, 16); } return c; })(), { repeat: false });
  // Ribbon markings follow both the bend and the crown instead of a tangent plane.
  const flat = (w, l, mat, s, lat, up) => {
    const g = new T.PlaneGeometry(w, l, 10, 8), { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const d = lat + w * (.5 - uv.getX(i)), q = at(s + l * (.5 - uv.getY(i)), d);
      position.setXYZ(i, q.x, q.y + up - (d / HALF) ** 2 * .05, q.z);
    }
    g.computeVertexNormals(); still(g, mat, false);
  };
  flat(HALF * 2, 3, new T.MeshStandardMaterial({ map: chk, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0, .07);
  // --- 부스트 발판, 점프대 ---
  const arrow = signArrow(), padM = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { t: time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;varying vec2 u;void main(){float a=fract(u.y*3.-abs(u.x-.5)*1.6+t*2.2);float k=smoothstep(.0,.12,a)*(1.-smoothstep(.5,.62,a));float e=smoothstep(0.,.06,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));vec3 c=mix(vec3(1.,.16,.34),vec3(1.8,1.35,.3),k);gl_FragColor=vec4(c+vec3(1.,.8,.3)*(1.-e),.94);}' });
  for (const p of PADS) flat(4.8, 6.8, padM, p.s, p.lat, .085);
  for (const r of RAMPS) {
    const q = at(r.s + .6, r.lat), g = new T.Group(); g.position.set(q.x, q.y, q.z); g.rotation.set(-Math.atan(q.slope), q.h, 0, 'YXZ');
    if (jungle) { // 밟으면 튀어오르는 버섯
      const p = new Parts().add(warp(new T.SphereGeometry(1, 28, 10, 0, 6.2832, 0, Math.PI / 2), v => { v.y = v.y ** .7; }), TH.ramp, 0, 0, 0, r.w + .6, 1.15, 4.6); for (let i = 0; i < 11; i++) { const a = i * 2.4, d = .25 + (i % 4) * .19; p.add(lowball, '#fff8ea', Math.cos(a) * d * r.w, 1.15 * Math.sqrt(1 - d * d) ** .7 - .05, Math.sin(a) * d * 4.4, .62, .16, .62); }
      const m = new T.Mesh(p.geo(), std({ roughness: .4, emissive: '#5a0f1a', emissiveIntensity: .5 })); m.castShadow = m.receiveShadow = true; g.add(m); scene.add(g); continue;
    }
    const b = new T.Mesh(warp(rbox(r.w * 2, 1.3, 5, .12, 5), v => { v.y = -.1 + (v.y + .65) * (.06 + .94 * sm(-2.6, 2.6, v.z)); }), new T.MeshStandardMaterial({ color: TH.ramp, roughness: .67 })); b.castShadow = b.receiveShadow = true;
    const top = new T.Mesh(warp(new T.PlaneGeometry(r.w * 1.8, 4.7, 1, 12).rotateX(-Math.PI / 2), v => { v.y = -.06 + 1.3 * (.06 + .94 * sm(-2.6, 2.6, v.z)); }), new T.MeshStandardMaterial({ map: arrow, roughness: .82, envMapIntensity: .65, emissive: '#ffffff', emissiveMap: arrow, emissiveIntensity: night || city ? .9 : .25 })); g.add(b, top); scene.add(g);
  }
  // --- 뜨개질 터널 ---
  const [i0, i1] = TUNNEL.map(s => Math.round(s / track.seg)), arch = (R, h) => Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (1 - i / 20); return [Math.cos(a) * R, Math.sin(a) * h - .8, i / 20 * 5]; }), kn = knitTex(TH.knit[0], TH.knit[1]);
  if (old) ribbon(arch(LIMIT + 1.6, 12).reverse(), new T.MeshStandardMaterial({ map: kn, bumpMap: kn, bumpScale: 3, roughness: 1, side: T.DoubleSide }), 1 / 9, true, i0, i1);
  const deco = new Parts(), shiny = new Parts(), glow = new Parts();
  for (let j = 0; old && j <= 7; j++) { const i = Math.round(i0 + (i1 - i0) * j / 7), q = at(i * track.seg); deco.add(new T.TorusGeometry(1, .055, 10, 30, Math.PI), i === i0 || i > i1 - 5 ? TH.knit[1] : TH.knit[2], q.x, q.y - .8, q.z, LIMIT + 1.6, 12, 11, 0, q.h); for (const a of [.6, 1.2, 1.94, 2.54]) glow.add(ball, '#fff', q.x - Math.cos(q.h) * Math.cos(a) * 13.4, q.y + Math.sin(a) * 11 - .8, q.z + Math.sin(q.h) * Math.cos(a) * 13.4, .42); }
  // --- 털실 울타리 ---
  const cols = TH.yarn, inT = s => s > TUNNEL[0] - 4 && s < TUNNEL[1] + 4, r = rng(12);
  const sections = Math.round(track.len / 6), interval = track.len / sections;
  for (const side of [-1, 1]) for (let n = 0; n < sections; n++) {
    const s = n * interval, next = (n + 1) * interval;
    if (inT(s)) continue; const l = side * (LIMIT + .9), a = at(s, l), b = at(next, l), c = cols[n % 4];
    if (city) { deco.add(rbox(.4, 1.3, .5, .1), '#4a4468', a.x, a.y + .6, a.z, 1, 1, 1, 0, a.h); if (!inT(next)) { neon.add(tube([[a.x, a.y + 1.2, a.z], [b.x, b.y + 1.2, b.z]], .1, 1, 5), cols[(n >> 2) % 4]); deco.add(tube([[a.x, a.y + .6, a.z], [b.x, b.y + .6, b.z]], .2, 1, 5), '#5f5888'); } continue; }
    if (snow) { deco.add(cyl, TH.post, a.x, a.y + .6, a.z, .22, 1.7, .22).add(lowball, '#fbfdff', a.x, a.y + 1.5, a.z, .42, .3, .42); if (!inT(next)) for (const y of [.55, 1.1]) deco.add(tube([[a.x, a.y + y, a.z], [b.x, b.y + y, b.z]], .11, 1, 5), y > 1 ? c : '#8a5a3c'); continue; }
    deco.add(cyl, TH.post, a.x, a.y + .55, a.z, .17, 1.5, .17); (night ? neon : deco).add(ball, c, a.x, a.y + 1.5, a.z, .5); if (!night) for (let j = 0; j < 2; j++) deco.add(new T.TorusGeometry(.485, .05, 4, 12), '#fff3e0', a.x, a.y + 1.5, a.z, 1, 1, 1, j * 1.4 + n, j * 2 + n);
    if (!inT(next)) for (const y of [.6, 1.15]) deco.add(tube([[a.x, a.y + y, a.z], [(a.x + b.x) / 2, (a.y + b.y) / 2 + y - .2, (a.z + b.z) / 2], [b.x, b.y + y, b.z]], .075, 3, 4), y > 1 ? '#fff3e0' : c);
  }
  // --- 밤에는 길가에 등롱을 켠다 ---
  if (night) {
    for (let s = 9, n = 0; s < track.len - 8; s += 19, n++) { if (inT(s)) continue; const e = n % 2 ? 1 : -1, a = at(s, e * (LIMIT + 1.6)), q = at(s, e * (HALF - 1)), c = ['#ffb84d', '#ff6f91', '#6fd6ff', '#b58cff'][n % 4], X = Math.cos(q.h) * e, Z = -Math.sin(q.h) * e; deco.add(cyl, '#4a3b63', a.x, a.y + 3, a.z, .14, 6, .14).add(tube([[a.x, a.y + 5.9, a.z], [a.x + X * .8, a.y + 6.4, a.z + Z * .8], [a.x + X * 1.9, a.y + 6.1, a.z + Z * 1.9]], .08, 8, 5), '#4a3b63'); neon.add(ball, c, a.x + X * 1.9, a.y + 5.2, a.z + Z * 1.9, .75, .62, .75); deco.add(cyl, '#fff3e0', a.x + X * 1.9, a.y + 5.85, a.z + Z * 1.9, .34, .14, .34).add(cyl, '#fff3e0', a.x + X * 1.9, a.y + 4.55, a.z + Z * 1.9, .34, .14, .34); spots.push({ ...q, c }); }
  }
  // --- 급커브 안내판과 광고판 (가게 이름은 지어낸 것) ---
  const signPost = (x, z, top, radius, color) => {
    const bottom = Math.min(height(x, z) - .25, top - .5);
    deco.add(cyl, color, x, (top + bottom) * .5, z, radius, top - bottom, radius);
  };
  for (let i = 0; i < N; i += 9) { const p = track.pts[i]; if (Math.abs(p.curv) < .024 || inT(i * track.seg)) continue; const side = Math.sign(p.curv), q = at(i * track.seg, side * (LIMIT + 2.4)), yaw = q.h + Math.PI, X = Math.cos(q.h), Z = -Math.sin(q.h);
    for (const u of [-1.65, 1.65]) signPost(q.x + X * u, q.z + Z * u, q.y + 1.15, .105, TH.post);
    shiny.add(rbox(5, 2.1, .2, .095), city ? '#3a1470' : '#e8323c', q.x, q.y + 2, q.z, 1, 1, 1, 0, yaw); for (const o of [-1.4, 0, 1.4]) for (const k of [-1, 1]) (night || city ? neon : shiny).add(rbox(1.2, .36, .34, .05), city ? '#ffe27a' : '#fffaf0', q.x + X * side * (o + .05), q.y + 2 + k * .36, q.z + Z * side * (o + .05), 1, 1, 1, 0, yaw, k * side * .76); }
  const board = (s0, side, txt, bg, fg) => { const s = frac(s0); if (inT(s)) return; if (ground(at(s, side * (LIMIT + 5)).x, at(s, side * (LIMIT + 5)).z).near < LIMIT + 3) side = -side; const q = at(s, side * (LIMIT + 5)), g = new T.Group(); g.position.set(q.x, q.y, q.z); g.rotation.y = q.h + Math.PI - side * .45; const f = new T.Mesh(rbox(9.6, 3, .3, .12), std({ vertexColors: false, color: '#fff3e0', roughness: .4 })), m = new T.Mesh(new T.PlaneGeometry(9.1, 2.5), new T.MeshStandardMaterial({ map: signTex(txt, bg, fg, 768, 212), roughness: .5 })); f.position.y = 4; m.position.set(0, 4, .17); f.castShadow = true; g.add(f, m); const X = Math.cos(g.rotation.y), Z = -Math.sin(g.rotation.y);
    for (const x of [-3.4, 3.4]) signPost(q.x + X * x + Z * .24, q.z + Z * x - X * .24, q.y + 5.2, .18, TH.post);
    for (const y of [3, 5]) deco.add(new T.BoxGeometry(9.1, .2, .16), TH.post, q.x + Z * .2, q.y + y, q.z - X * .2, 1, 1, 1, 0, g.rotation.y);
    scene.add(g);
  };
  ({
    day: [['포근 털실상회', '#8f4fc9', '#fff3e0'], ['꾹꾹 정비소', '#1b8fa8', '#fff3e0'], ['참치 한 캔 휴게소', '#f7b916', '#5b3320'], ['낮잠 호텔', '#33408f', '#ffe08a'], ['그루밍 살롱', '#e8477a', '#fff3e0']],
    dusk: [['선인장 빙수', '#2f8f6b', '#fff3e0'], ['모래찜질 여관', '#b5477e', '#ffe6bd'], ['낙타 말고 고양이', '#e8743b', '#fff3e0'], ['노을 사진관', '#5a3f8f', '#ffd08a'], ['발바닥 오아시스', '#1b8fa8', '#fff3e0']],
    night: [['달토끼 붕어빵', '#e8477a', '#fff3e0'], ['반딧불 우체국', '#1b6f8f', '#fff6c9'], ['야식 참치집', '#f7b916', '#3b2340'], ['별 헤는 찻집', '#4b3aa8', '#ffe08a'], ['등롱 수리점', '#d9542b', '#fff3e0']],
    city: [], snow: [['눈사람 병원', '#2f7fe0', '#fff6e6'], ['군고구마 산장', '#c4532d', '#fff3e0'], ['발바닥 스키교실', '#e0405a', '#fff6e6'], ['털장갑 공방', '#3fae7a', '#fff6e6'], ['얼음낚시 참치', '#1b6f8f', '#fff6c9']],
    jungle: [['바나나 정비소', '#ffc93c', '#5b3320'], ['덩굴 그네 놀이터', '#3f8f4a', '#fff6c9'], ['탐험가 도시락', '#e0455a', '#fff3e0'], ['앵무새 방송국', '#1b8fa8', '#fff3e0'], ['버섯 찜질방', '#7a4fd6', '#fff3e0']],
  })[track.theme].forEach((b, i) => board([95, 205, 330, 505, 745][i], i % 2 ? -1 : 1, ...b));
  // --- 출발문: 고양이 귀가 달린 문 ---
  const st = at(0), rt2 = l => at(0, l);
  for (const l of [-LIMIT + .2, LIMIT - .2]) { const p = rt2(l); shiny.add(cyl, '#fff6e6', p.x, p.y + 4.4, p.z, .62, 8.8, .62); for (let j = 0; j < 5; j++) shiny.add(ring, j % 2 ? '#f0506e' : '#ffc93c', p.x, p.y + .8 + j * 1.75, p.z, .66, .66, 1.1, Math.PI / 2); shiny.add(cone, '#f39a35', p.x, p.y + 12.6, p.z, 2.1, 3.6, .95, 0, st.h).add(cone, '#ffb9ad', p.x - Math.sin(st.h) * .2, p.y + 12.2, p.z - Math.cos(st.h) * .2, 1.3, 2.4, .85, 0, st.h); }
  shiny.add(rbox(LIMIT * 2 + 2.6, 3.4, 1.3, .5, 5), '#f39a35', st.x, st.y + 9.7, st.z, 1, 1, 1, 0, st.h);
  const banner = signTex('털뭉치 드리프트', '#3b2340', '#ffe9b8', 1024, 116); for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(21.5, 2.45), new T.MeshStandardMaterial({ map: banner, roughness: .5 })); m.position.set(st.x + Math.sin(st.h) * .67 * s, st.y + 9.7, st.z + Math.cos(st.h) * .67 * s); m.rotation.y = st.h + (s > 0 ? 0 : Math.PI); scene.add(m); }
  // 만국기
  for (const s of [30, 60, frac(420), frac(780)]) { if (inT(s)) continue; const a = at(s, -LIMIT - 1), b = at(s, LIMIT + 1); for (const p of [a, b]) deco.add(cyl, '#fff3e0', p.x, p.y + 4, p.z, .13, 8, .13); for (let i = 1; i < 16; i++) { const u = i / 16, y = 7.8 - Math.sin(u * Math.PI) * 1.8; deco.add(new T.ConeGeometry(.5, 1.05, 3), cols[i % 4], a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + y - .5, a.z + (b.z - a.z) * u, 1, 1, .12, Math.PI, a.h); } deco.add(tube([0, .25, .5, .75, 1].map(u => [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + 7.85 - Math.sin(u * Math.PI) * 1.8, a.z + (b.z - a.z) * u]), .04, 16, 4), '#fff3e0'); }
  // --- 랜드마크: 낮은 고양이 탑, 노을은 모래성, 밤은 털실 관람차 ---
  const [tx, tz] = MARK, ty = height(tx, tz) - 1; let wheel = null;
  if (night) {
    wheel = new T.Group(); wheel.position.set(tx, ty + 27, tz); const a = Math.atan2(-tx, -tz + 60), W1 = new Parts(), W2 = new Parts(), seats = new Parts(); wheel.rotation.y = a; wheel.spin = new T.Group(); wheel.add(wheel.spin); scene.add(wheel);
    for (const z of [-1.6, 1.6]) { W1.add(new T.TorusGeometry(21, .35, 8, 60), '#e9e4ff', 0, 0, z).add(new T.TorusGeometry(12, .22, 6, 44), '#b58cff', 0, 0, z); for (let i = 0; i < 12; i++) W1.add(cyl, '#d8d0ff', Math.cos(i * .5236) * 10.5, Math.sin(i * .5236) * 10.5, z, .14, 21, .14, 0, 0, i * .5236 - Math.PI / 2); }
    for (let i = 0; i < 48; i++) for (const z of [-1.95, 1.95]) W2.add(lowball, ['#ffd166', '#ff6f91', '#6fd6ff', '#b58cff'][i % 4], Math.cos(i * .1309) * 21, Math.sin(i * .1309) * 21, z, .42); W2.add(ball, '#ffd166', 0, 0, 2, 2.4, 2.4, .8).add(ball, '#ffd166', 0, 0, -2, 2.4, 2.4, .8);
    for (let i = 0; i < 12; i++) { const c = ['#f0506e', '#ffc93c', '#2bb5c0', '#8f6be0'][i % 4]; seats.add(ball, c, Math.cos(i * .5236) * 21, Math.sin(i * .5236) * 21, 0, 2.1, 2.1, 2.1); for (let j = 0; j < 4; j++) seats.add(new T.TorusGeometry(2.08, .14, 5, 24), j % 2 ? c : '#fff3e0', Math.cos(i * .5236) * 21, Math.sin(i * .5236) * 21, 0, 1, 1, 1, j * .9 + i, j * 1.3); }
    for (const [p, mat] of [[W1, std({ roughness: .4 })], [W2, new T.MeshBasicMaterial({ vertexColors: true })], [seats, std({ roughness: .8, emissive: '#33244f', emissiveIntensity: .8 })]]) wheel.spin.add(new T.Mesh(p.geo(), mat));
    for (const z of [-4, 4]) for (const x of [-1, 1]) { const X = Math.cos(a) * x * 6 + Math.sin(a) * z * .5, Z = -Math.sin(a) * x * 6 + Math.cos(a) * z * .5; deco.add(tube([[tx + X * 1.7, ty, tz + Z * 1.7], [tx + X * .8, ty + 14, tz + Z * .8], [tx + Math.sin(a) * z * .7, ty + 27, tz + Math.cos(a) * z * .7]], .6, 4, 8), '#6d5bb5'); }
    deco.add(cyl, '#4a3b8f', tx, ty + 1, tz, 14, 2, 14);
  } else if (dusk) {
    const S1 = '#e8bd7c', S2 = '#d49f5b', S3 = '#f3d7a1', keep = (x, z, h, R, roof) => { deco.add(new T.CylinderGeometry(.9, 1.08, 1, 20), S1, tx + x, ty + h / 2, tz + z, R, h, R); for (let y = 3; y < h; y += 4) deco.add(ring, S2, tx + x, ty + y, tz + z, R * (1.05 - y / h * .15), R * (1.05 - y / h * .15), 1.4, Math.PI / 2); for (let i = 0; i < 10; i++) deco.add(rbox(.9, 1.3, .7, .15), S3, tx + x + Math.cos(i * .628) * R * .88, ty + h + .5, tz + z + Math.sin(i * .628) * R * .88, R / 4, 1, R / 4, 0, -i * .628); if (roof) deco.add(cone, roof, tx + x, ty + h + R * .95, tz + z, R * .8, R * 1.8, R * .8).add(cyl, '#fff3e0', tx + x, ty + h + R * 2.2, tz + z, .1, 3, .1).add(new T.ConeGeometry(.8, 2, 3), '#e8743b', tx + x + 1, ty + h + R * 2.2 + 1, tz + z, 1, 1, .15, 0, 0, -1.57); };
    keep(0, 0, 30, 7, ''); keep(11, 3, 17, 4.4, '#b5477e'); keep(-11, 2, 20, 4.6, '#2f8f6b'); keep(5, -11, 13, 4, '#e8743b'); keep(-6, 11, 14, 4, '#5a3f8f'); deco.add(cyl, S2, tx, ty + 1.5, tz, 18, 4, 18);
    deco.add(ball, S1, tx, ty + 36, tz, 7.4, 6.4, 6.6); for (const s of [-1, 1]) deco.add(cone, S1, tx + s * 4.4, ty + 42, tz, 2.4, 5, 1.8, 0, 0, s * -.25).add(cone, '#e9967a', tx + s * 4.4, ty + 41.6, tz - 1, 1.4, 3.4, 1.2, 0, 0, s * -.25); // 고양이 머리 모양 꼭대기
    for (const e of [-1, 1]) { deco.add(ball, '#5b3320', tx - 2.6, ty + 36.8, tz + e * 5.9, 1, 1.3, .6).add(ball, '#5b3320', tx + 2.6, ty + 36.8, tz + e * 5.9, 1, 1.3, .6).add(ball, '#e9967a', tx, ty + 35, tz + e * 6.6, .7, .5, .4); for (const s of [-1, 1]) deco.add(tube([[tx + s * 3, ty + 35, tz + e * 6], [tx + s * 8.5, ty + 35.6, tz + e * 5.6]], .13, 4, 4), S3); }
  } else if (theme === 'day') {
      const post = (x, z, y0, y1, R) => { deco.add(cyl, '#d9b27a', x, (y0 + y1) / 2, z, R, y1 - y0, R); for (let y = y0 + .6; y < y1; y += 1.1) deco.add(ring, y * 10 % 2 > 1 ? '#c49a60' : '#e6c48e', x, y, z, R * .97, R * .97, 1.6, Math.PI / 2); };
    post(tx, tz, ty, ty + 38, 2.6); post(tx + 9, tz + 3, ty, ty + 17, 1.7); post(tx - 7, tz + 6, ty + 17, ty + 27, 1.5);
    for (const [x, z, y, R, c] of [[0, 0, 1, 13, '#f0506e'], [6, 2, 17, 8.5, '#2bb5c0'], [-5, 4, 27, 7.5, '#ffc93c'], [0, 0, 38, 7, '#8f6be0']]) deco.add(cyl, '#fff3e0', tx + x, ty + y, tz + z, R, 1.3, R).add(cyl, c, tx + x, ty + y + .8, tz + z, R * .94, .6, R * .94).add(ring, c, tx + x, ty + y, tz + z, R, R, 3, Math.PI / 2);
    deco.add(rbox(8, 7, 7, 1, 5), '#f39a35', tx + 6, ty + 21.5, tz + 2).add(cyl, '#3b2340', tx + 6, ty + 21.3, tz - 1.45, 2, .3, 2, Math.PI / 2).add(ball, '#f0506e', tx, ty + 43, tz, 4.6).add(ball, '#fff3e0', tx - 5, ty + 30, tz + 4, 2.1, 2, 2.1); for (const s of [-1, 1]) deco.add(cone, '#f39a35', tx + 6 + s * 2.6, ty + 26, tz + 2, 1.7, 3, 1.3); for (let i = 0; i < 6; i++) deco.add(new T.TorusGeometry(4.55, .24, 8, 40), i % 2 ? '#ff8aa5' : '#c42a4d', tx, ty + 43, tz, 1, 1, 1, i * .9, i * 1.3);
  }
  // --- 마을: 버섯처럼 둥근 집 ---
  const houses = !old || track.n ? [] : [[-60, -60], [-85, -45], [-40, -75], [70, -55], [85, -40], [20, 85], [0, 70], [38, 95], [-100, -20], [55, -80]].map(([x, z]) => [track.mirror ? -x : x, z]);
  for (let i = 0; old && track.n && i < 900 && houses.length < 12; i++) { const x = (r() - .5) * 330, z = (r() - .5) * 300, g = ground(x, z); if (g.near > LIMIT + 9 && g.near < 48 && g.r < .8 && Math.hypot(x - tx, z - tz) > 34 && !houses.some(h => Math.hypot(h[0] - x, h[1] - z) < 26)) houses.push([x, z]); }
  houses.forEach(([x, z], i) => { const g = ground(x, z); if (g.near < LIMIT + 8) return; const y = height(x, z) - .5, c = [...cols, '#f39a35'][i % 5], a = i * 1.3, k = .9 + (i % 3) * .2, R = 3.6 * k; deco.add(warp(new T.CylinderGeometry(1, 1.08, 1, 24, 4), v => { const b = 1 + Math.cos(v.y * 3) * .07; v.x *= b; v.z *= b; }), '#fff1da', x, y + 2.6 * k, z, R, 5.2 * k, R); deco.add(warp(new T.ConeGeometry(1, 1, 28, 8), v => { const q = Math.pow(.5 - v.y, .62), o = Math.max(.001, .5 - v.y); v.x *= q / o; v.z *= q / o; }), c, x, y + 7.4 * k, z, R * 1.4, 4.8 * k, R * 1.4); for (const s of [-1, 1]) deco.add(cone, c, x + Math.cos(a) * s * R * .62, y + 9.2 * k, z - Math.sin(a) * s * R * .62, .9 * k, 2 * k, .55 * k, 0, a); const fx = Math.sin(a), fz = Math.cos(a); deco.add(rbox(1.7, 2.9, .3, .14), '#8a5230', x + fx * R * 1.05, y + 1.8 * k, z + fz * R * 1.05, 1, 1, 1, 0, a); for (const s of [-1, 1]) glow.add(ball, '#fff', x + Math.sin(a + s * .75) * R * 1.03, y + 3.3 * k, z + Math.cos(a + s * .75) * R * 1.03, .55, .62, .2, 0, a + s * .75); });
  // --- 코스마다 다른 풍경 ---
  const moving = dress({ TH, time, nt, at, ground, height, roadside, inT, still, split, inst, spread, scene, deco, shiny, glow, neon, r, spots, giants, ribbon, ICE, len: track.len, seg: track.seg, mark: MARK, ty });
  if (spots.length) {
    const pool = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, vertexShader: 'varying vec2 u;varying vec3 c;void main(){u=uv-.5;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;varying vec3 c;void main(){float a=smoothstep(.5,0.,length(u));gl_FragColor=vec4(c*a*a*.55,1.);}' }), spots.length), q = new T.Object3D();
    spots.forEach((p, i) => { q.position.set(p.x, p.y + .16, p.z); q.rotation.set(-Math.atan(p.slope), p.h, 0, 'YXZ'); q.scale.set(15, 1, 18); q.updateMatrix(); pool.setMatrixAt(i, q.matrix); pool.setColorAt(i, new T.Color(p.c)); }); pool.frustumCulled = false; pool.renderOrder = 2; scene.add(pool);
  }
  // --- 바위 ---
  const rk = new Parts(); for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = .86 + r() * .16, x = Math.cos(a) * 224 * d, z = Math.sin(a) * 206 * d, y = height(x, z); if (y < -3) continue; const k = 1 + r() ** 3 * 5; rk.add(rock(i), TH.rock[i % 3], x, y + k * .15, z, k, k * .8, k, 0, r() * 6); }
  for (let i = 0; i < 70; i++) { const s = r() * track.len, q = at(s, (r() < .5 ? -1 : 1) * (LIMIT + 3 + r() * 9)), k = .35 + r() * .8; if (inT(s) || ground(q.x, q.z).near < LIMIT + 2) continue; rk.add(rock(i), TH.rock[i % 2], q.x, height(q.x, q.z), q.z, k); }
  split(rk.geo(), MAT.rough);
  split(deco.geo(), std({ roughness: .75 })); split(shiny.geo(), std({ roughness: .28 })); split(glow.geo(), new T.MeshStandardMaterial({ color: '#ffe9a8', emissive: '#ffcf5a', emissiveIntensity: night || city ? 2.2 : 1.3 }), false); if (neon.p.length) split(neon.geo(), new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.5, 1.5, 1.5) }), false);
  // --- 나무 ---
  const plants = { round: [], palm: [], pink: [] };
  for (let i = 0; i < (city || snow ? 0 : jungle ? 5200 : 2600); i++) { const x = (r() - .5) * 450, z = (r() - .5) * 420, g = ground(x, z), dt = Math.hypot(x - tx, z - tz); if (g.near < LIMIT + (jungle ? 9 : 6.5) || g.r > .93 || g.y < 1 || dt < (track.n ? 25 : 17) || houses.some(h => Math.hypot(h[0] - x, h[1] - z) < 9)) continue; const palm = g.r > .78 || (dusk && r() < .35), k = .8 + r() * .55; if (r() > (palm ? .3 : .17)) continue; const L = palm ? plants.palm : r() < .2 ? plants.pink : plants.round; if (L.some(q => Math.hypot(q.x - x, q.z - z) < 5.5)) continue; L.push({ x, z, y: height(x, z) - .15, a: r() * 6.3, k, c: new T.Color().setHSL(.1 + r() * .07, .3, .72 + r() * .24) }); }
  const trunk = warp(new T.CylinderGeometry(.26, .55, 4.4, 10, 8), v => { const q = (v.y + 2.2) / 4.4; v.x += Math.sin(q * 3) * .22; if (q < .15) { v.x *= 1.35; v.z *= 1.35; } }).translate(0, 2.1, 0), canopy = leafBlob([[0, 5.7, 0, 2.3], [1.5, 4.8, .6, 1.6], [-1.4, 5, -.7, 1.65], [.2, 4.7, -1.5, 1.5], [-.5, 4.6, 1.5, 1.45], [.2, 7.3, 0, 1.4]], 150), bark = new T.MeshStandardMaterial({ color: city ? '#be8b6e' : '#7d5236', roughness: 1 });
  const leafM = (...h) => windy(new T.MeshStandardMaterial({ map: leafTex(...h), alphaTest: .42, side: T.DoubleSide, roughness: .85, envMapIntensity: .6 }), .5, false);
  for (const q of giants) plants.round.push(q);
  if (city) for (let s = 10, i = 0; s < track.len - 10; s += 13, i++) {
    const e = i % 2 ? -1 : 1, d = LIMIT + 3.2, q = at(s, e * d);
    if (inT(s) || ground(q.x, q.z).near < LIMIT + 1.5) continue;
    (i % 3 ? plants.round : plants.pink).push({ x: q.x, y: roadside(q, d) - .12, z: q.z, a: i, k: .72, c: new T.Color('#ffffff') });
  }
  spread(trunk, bark, [...(dusk ? plants.round.filter((_, i) => i % 2) : plants.round), ...plants.pink].map(q => ({ ...q, c: null })));
  if (dusk) { // 선인장
    const cg = new Parts(), cap = (x, y, z, R, h, rz = 0) => cg.add(new T.CapsuleGeometry(R, h, 5, 12), '#4f9a5b', x, y, z, 1, 1, 1, 0, 0, rz); cap(0, 2.3, 0, .62, 3.6); cap(1.05, 2.5, 0, .32, .9, 1.4); cap(1.55, 3.3, 0, .32, 1.1); cap(-.95, 1.9, 0, .3, .8, 1.5); cap(-1.35, 2.6, 0, .3, .9); for (let i = 0; i < 7; i++) cg.add(rbox(.09, 4, .09, .03), '#3a7d48', Math.cos(i * .9) * .6, 2.3, Math.sin(i * .9) * .6); for (const [x, y] of [[0, 4.8], [1.55, 4.25], [-1.35, 3.45]]) cg.add(lowball, '#ff6f9c', x, y, 0, .32, .22, .32).add(lowball, '#ffd94a', x, y + .16, 0, .14);
    spread(cg.geo(), std({ roughness: .8 }), plants.round.filter((_, i) => i % 2 === 0).map(q => ({ ...q, c: null })));
  } const leaves = [...spread(canopy, leafM(...TH.leaf), dusk ? plants.round.filter((_, i) => i % 2) : plants.round), ...spread(canopy, leafM(...TH.leaf2), plants.pink)];
  const pt = warp(new T.CylinderGeometry(.24, .42, 8.4, 10, 22), v => { const q = (v.y + 4.2) / 8.4, b = 1 + (Math.round(q * 22) % 2) * .13; v.x = v.x * b + q * q * 2; v.z *= b; }).translate(0, 4.1, 0); spread(pt, new T.MeshStandardMaterial({ color: '#a9835a', roughness: 1 }), plants.palm.map(q => ({ ...q, c: null })));
  const fr = []; for (let i = 0; i < 11; i++) { const g = new T.PlaneGeometry(4.6, 1.9, 7, 2).rotateX(-Math.PI / 2).translate(2.3, 0, 0), up = i % 2 ? .42 : .12, p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j); p.setY(j, x * up - x * x * .19 - Math.abs(z) * .32); } g.rotateY(i * 2.4).translate(2, 8.2, 0); g.computeVertexNormals(); fr.push(g); }
  spread(join(fr), windy(new T.MeshStandardMaterial({ map: frondTex(), alphaTest: .4, side: T.DoubleSide, roughness: .6 }), .22, false), plants.palm); spread(new Parts().add(lowball, '#7a4a26', 1.8, 7.9, .3, .32).add(lowball, '#7a4a26', 2.3, 7.85, .1, .3).add(lowball, '#8a5a30', 1.95, 7.85, -.35, .3).geo(), MAT.rough, plants.palm.map(q => ({ ...q, c: null })), false);
  // --- 길가 풀과 꽃: 구간별로 나눠서 가까운 곳만 그린다 ---
  const blade = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, g = new T.BufferGeometry(), d = .13 + (i % 3) * .08, h = .24 + (i % 4) * .06, x = Math.cos(a) * d, z = Math.sin(a) * d, u = Math.cos(a + 1.3) * .05, v = Math.sin(a + 1.3) * .05, X = x * 2.3, Z = z * 2.3; g.setAttribute('position', new T.Float32BufferAttribute([x - u, 0, z - v, x + u, 0, z + v, X, h, Z], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); g.setAttribute('color', new T.Float32BufferAttribute([.13, .3, .05, .13, .3, .05, .4, .62, .13], 3)); blade.push(g); }
  const bg = join(blade), bm = windy(new T.MeshStandardMaterial({ color: new T.Color(...(dusk ? [2.5, 1.35, .8] : TH.grass)), vertexColors: true, side: T.DoubleSide, roughness: .9, envMapIntensity: .5 }), .2, true), chunks = [], CH = 40;
  const petal = new T.CircleGeometry(.1, 5).rotateX(-Math.PI / 2), flower = new Parts().add(new T.CylinderGeometry(.02, .02, .5, 3, 1, true), '#4c8a2c', 0, .25, 0).add(petal, '#ffcf3a', 0, .54, 0, .8); for (let i = 0; i < 5; i++) flower.add(petal, '#ffffff', Math.cos(i * 1.257) * .13, .52, Math.sin(i * 1.257) * .13, 1.1, 1, 1.1, Math.sin(i * 1.257) * -.3, 0, Math.cos(i * 1.257) * .3); const fg = flower.geo(), fm = std({ roughness: .8, side: T.DoubleSide });
  if (!city && !snow) for (let c = 0; c < CH; c++) {
    const g = [], f = []; for (let i = 0; i < 640; i++) { const s = (c + r()) / CH * track.len, side = r() < .5 ? -1 : 1, l = side * (HALF + 1.2 + r() ** 1.3 * 12), q = at(s, l), d = Math.abs(l); if ((inT(s) && d > LIMIT) || (dusk && r() > .3)) continue; const y = roadside(q, d) - .045; (i % 26 === 0 ? f : g).push({ x: q.x, y, z: q.z, a: r() * 6.3, k: (.75 + r() * .9) * (jungle ? 1.9 : 1) }); }
    const fc = [new T.Color('#ffffff'), new T.Color('#ffb3d0'), new T.Color('#ffe27a'), new T.Color('#c9b3ff')]; f.forEach((q, i) => { q.c = fc[(i + c) % 4]; q.k *= .8; }); const q = at((c + .5) / CH * track.len); chunks.push({ x: q.x, z: q.z, g: inst(bg, bm, g, false), f: inst(fg, fm, f, false) });
  }
  // --- 관중 ---
  const fans = new Parts(), crowd = []; for (let w = 0; w < 3; w++) for (let j = 0; j < 7; j++) { const q = at(14 + j * 5.2, -LIMIT - 4 - w * 2.2); fans.add(rbox(2.2, 1.2 + w * 1.2, 5.3, .12), w % 2 ? '#fff3e0' : '#2bb5c0', q.x, q.y + w * .6, q.z, 1, 1, 1, 0, q.h); }
  still(fans.geo(), std({ roughness: .5 }));
  CHARS.forEach((c, ci) => { const list = [], N = 72; for (let i = ci; i < N; i += CHARS.length) { const seat = i * 5 % N, w = seat % 3, q = at(12.5 + seat * .49, -LIMIT - 4 - w * 2.2); list.push({ x: q.x, y: q.y + .6 + w * 1.2, z: q.z, a: q.h + Math.PI / 2 + (r() - .5) * .5, k: .82 + r() * .2, p: r() * 6 }); }
    const coat = c.dress || c.fur, face = c.wool ? c.belly : c.skin || c.fur, chin = c.hair ? c.skin : c.belly, E = c.ears, p = new Parts().add(lowball, coat, 0, .5, 0, .5, .58, .44).add(lowball, face, 0, 1.3, 0, .56, .5, .5).add(lowball, chin, 0, 1.17, .36, .27, .19, .2).add(lowball, c.id === 'penguin' ? c.dark : c.hair ? '#e4576e' : '#241820', 0, c.hair ? 1.12 : 1.27, .55, .07, .05, .05).add(lowball, c.hair ? coat : c.belly, 0, .45, .2, .34, .42, .3);
    for (const s of [-1, 1]) {
      p.add(lowball, '#241820', s * .22, E === 'none' && c.skin ? 1.78 : 1.42, E === 'none' && c.skin ? .3 : .45, .07, .09, .05).add(new T.CapsuleGeometry(.11, .45, 3, 8), c.patch ? c.dark : c.hair ? c.skin : c.fur, s * .55, 1.05, .05, 1, 1, 1, 0, 0, s * -.6);
      if (E === 'point' || E === 'tuft' || E === 'fin' || E === 'pony') p.add(new T.ConeGeometry(1, 1, 8), E === 'fin' ? c.dark : c.fur, s * .32, 1.86, 0, .19, .42, .12, 0, 0, s * -.2); else if (E === 'long') p.add(lowball, c.fur, s * .2, 2.1, 0, .12, .48, .09);
      else if (E === 'pig' || E === 'lock') p.add(lowball, c.hair, s * .58, E === 'pig' ? 1.35 : 1.15, -.05, .2, .38, .2); else if (E === 'none') c.skin && p.add(lowball, c.fur, s * .24, 1.75, .1, .2, .2, .2); else if (E !== 'nub') p.add(lowball, E === 'small' ? c.fur : c.dark, s * .44, E === 'round' || E === 'small' ? 1.72 : 1.35, 0, .17, E === 'flop' ? .32 : .17, .12);
    }
    if (c.wool) p.add(lowball, c.fur, 0, 1.62, -.08, .5, .32, .45); if (c.hair) p.add(lowball, c.hair, 0, 1.45, -.12, .6, .46, .48); if (E === 'lock') p.add(cyl, '#ffc93c', 0, 1.93, -.05, .24, .18, .24); if (c.id === 'penguin') p.add(lowball, '#ff5a5f', 0, 1.62, -.06, .54, .32, .5).add(lowball, '#fff6ea', 0, 1.98, -.06, .15); if (c.id === 'unicorn') p.add(new T.ConeGeometry(1, 1, 8), '#ffc93c', 0, 1.98, .28, .09, .5, .09, .4).add(lowball, '#62c8ff', 0, 1.65, -.3, .26, .34, .26);
    const m = inst(p.geo(), MAT.matte, list, false); m.list = list; crowd.push(m); });
  // --- 바다 ---
  const ht = new T.DataTexture(H, G + 1, G + 1); ht.magFilter = ht.minFilter = T.LinearFilter; ht.needsUpdate = true;
  const sea = new T.Mesh(new T.CircleGeometry(900, 96).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: time, nT: { value: nt }, hT: { value: ht }, sky: { value: cube }, sun: { value: SUN } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `uniform float t;uniform sampler2D nT,hT;uniform samplerCube sky;uniform vec3 sun;varying vec3 w;
    void main(){vec2 p=w.xz;float ds=distance(cameraPosition,w);vec2 a=texture2D(nT,p*.018+t*vec2(.011,.007)).rg-.5,b=texture2D(nT,p*.057-t*vec2(.02,.013)).rg-.5,c=texture2D(nT,p*.006+t*.003).rg-.5;vec3 n=normalize(vec3((a.x+b.x*.8+c.x)*.55,1.,(a.y+b.y*.8+c.y)*.55));n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(80.,600.,ds)*.75));
    vec3 v=normalize(cameraPosition-w);vec2 hu=p/${(W * (G + 1) / G).toFixed(3)}+.5;float h=(any(lessThan(hu,vec2(0.)))||any(greaterThan(hu,vec2(1.))))?-5.:texture2D(hT,hu).r*8.-5.;float dp=clamp((-.25-h)/4.7,0.,1.);
    vec3 col=mix(${glsl(TH.sea.a)},${glsl(TH.sea.b)},smoothstep(0.,.75,dp));col*=.72+.4*max(0.,dot(n,sun));float ca=pow(texture2D(nT,p*.05+a*.25+t*.012).b,3.)*2.2;col+=vec3(.5,.75,.6)*ca*(1.-smoothstep(.05,.55,dp))*.5;
    float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);col=mix(col,min(textureCube(sky,vec3(-r.x,r.yz)).rgb,vec3(1.6)),f*.8);vec3 hv=normalize(v+sun);col+=${glsl(TH.sky.glow)}*pow(max(dot(n,hv),0.),${dusk ? '160.' : '420.'})*3.5;
    float nn=texture2D(nT,p*.09+t*.01).b;float wave=sin(dp*46.+t*1.5+nn*6.);float fo=(1.-smoothstep(.0,.17,dp))*smoothstep(.1,.75,wave*.5+nn*.75)+(1.-smoothstep(.0,.035,dp))*.9+smoothstep(.69,.8,texture2D(nT,p*.022+a*.1+t*.006).b)*.22;col=mix(col,vec3(${night ? '.45,.6,.9' : '1.,1.,1.'}),clamp(fo,0.,.92));
    gl_FragColor=vec4(mix(col,${glsl(TH.sea.far)},smoothstep(200.,850.,ds)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); sea.position.y = -.25; scene.add(sea);
  // --- 열기구 ---
  const balloons = city || jungle ? [] : [[-95, 62, 70, '#f0506e', '#fff3e0'], [55, 78, -10, '#2bb5c0', '#ffe08a'], [120, 58, 90, '#ffc93c', '#f0506e'], [-20, 70, -190, '#8f6be0', '#fff3e0']].map(([x, y, z, a, b]) => { const p = new Parts(); for (let i = 0; i < 12; i++) p.add(warp(new T.SphereGeometry(1, 5, 20, i / 12 * 6.283, .5236), v => { if (v.y < 0) { const k = 1 + v.y * .35; v.x *= k; v.z *= k; v.y *= 1.2; } }), i % 2 ? a : b, 0, 0, 0, 8); for (const s of [-1, 1]) p.add(cone, a, s * 4, 8, 0, 2, 4.4, 1.2, 0, 0, s * -.35); p.add(rbox(3, 2.2, 3, .3), '#9a6236', 0, -14.5, 0); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add(tube([[u * 1.3, -13.5, v * 1.3], [u * 2.7, -8.6, v * 2.7]], .07, 2, 4), '#5b3a22'); const m = still(p.geo(), std({ roughness: .6, ...(night ? { emissive: '#7a4a2a', emissiveIntensity: .55 } : {}) }), false); m.matrixAutoUpdate = true; m.userData = { x, y, z }; return m; });
  let density = 1;
  return {
    // 트랙을 바꿀 때 그래픽 메모리를 돌려준다
    dispose() { const seen = new Set(Object.values(MAT)), keep = new Set([ball, lowball, cyl, cone, ring]); scene.traverse(m => { if (!m.geometry) return; if (!keep.has(m.geometry)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); if (seen.has(m.material)) return; seen.add(m.material); for (const k of ['map', 'bumpMap', 'emissiveMap']) m.material[k]?.dispose(); m.material.dispose(); }); [nt, gt, ht].forEach(t => t.dispose()); scene.removeFromParent(); },
    setDensity(d) { density = d; chunks.forEach(c => { c.g.count = Math.floor(c.g.full * d); }); leaves.forEach(m => { m.castShadow = d > .5; }); },
    update(t, cam, last) {
      moving.forEach(f => f(t, cam, last));
      time.value = t; const far = density > .6 ? 95 : 60, tf = density > .6 ? 420 : density > .3 ? 230 : 160; trees.forEach(m => { const q = m.boundingSphere.center; m.visible = Math.hypot(q.x - cam.x, q.z - cam.z) < tf; }); chunks.forEach(c => { const v = Math.hypot(c.x - cam.x, c.z - cam.z) < far; c.g.visible = v && density > 0; if (c.f) c.f.visible = v; });
      if (wheel) wheel.spin.rotation.z = t * .09;
      balloons.forEach((b, i) => { const u = b.userData; b.position.set(u.x + Math.sin(t * .07 + i) * 12, u.y + Math.sin(t * .4 + i * 2) * 3, u.z + Math.cos(t * .06 + i) * 12); b.rotation.y = t * .08 + i; });
      const q = at(25); if (Math.hypot(q.x - cam.x, q.z - cam.z) < 110) crowd.forEach(m => { m.visible = true; m.list.forEach((f, i) => { const phase = t * (4.3 + f.p * .12) + f.p, bounce = Math.sin(phase); o.position.set(f.x, f.y + Math.max(bounce, 0) * .44, f.z); o.rotation.set(0, f.a, Math.sin(phase * .5) * .12); o.scale.setScalar(f.k); o.scale.y *= 1 + bounce * .065; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }); else crowd.forEach(m => { m.visible = false; });
    },
  };
}
function join(list) { const out = new T.BufferGeometry(), gs = list.map(g => g.index ? g.toNonIndexed() : g); for (const k of Object.keys(gs[0].attributes)) out.setAttribute(k, new T.Float32BufferAttribute(gs.flatMap(g => [...g.attributes[k].array]), gs[0].attributes[k].itemSize)); return out; }
function leafBlob(blobs, n) { // 잎 카드를 공 모양으로 붙이고, 빛은 덩어리째 받게 한다
  const p = [], nn = [], uv = [], r = rng(5), c = new T.Vector3(0, 5, 0), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
  for (let i = 0; i < n; i++) { const b = blobs[i % blobs.length], y = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - y * y), d = b[3] * (.62 + r() * .4), P = [b[0] + Math.cos(a) * s * d, b[1] + y * d * .9, b[2] + Math.sin(a) * s * d], k = .95 + r() * .65; q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => v.set(x * k, z * k, 0).applyQuaternion(q).toArray().map((w, j) => w + P[j])); for (const j of [0, 1, 2, 0, 2, 3]) { p.push(...C[j]); v.set(...C[j]).sub(c); v.y += .9; v.normalize(); nn.push(v.x, v.y, v.z); uv.push([0, 1, 1, 0][j], [0, 0, 1, 1][j]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
}
function signArrow() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#12808f'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#ffe27a'; x.lineWidth = 26; x.lineJoin = 'round'; x.lineCap = 'round'; for (const y of [54, 128, 202]) { x.beginPath(); x.moveTo(50, y - 30); x.lineTo(128, y + 30); x.lineTo(206, y - 30); x.stroke(); } const t = tex(c, { repeat: false }); return t; }
