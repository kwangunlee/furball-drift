import * as T from '../vendor/three.min.js';
import { orb, Parts, MAT, std, tube, ball, ring, cyl, cone } from './shapes.js';
import { CHARS, Racer } from './racer.js';
import { buildIsland, sky, SUN, useTheme } from './island.js';
import { dotTex, FONT, tex } from './tex.js';
import { at, project, BOXES, COINS, wrap, HALF, track, load, RAMPS, ds, TUNNEL, GUST, within } from './track.js';
import { chargeLevel, PAW } from './sim.js';
import { Stage } from './stage.js';
import { Post } from './post.js';
import { Air, Trails, Exhaust } from './air.js';
import { KARTS } from './career.js';
import { PLAIN } from './wear.js';
import { wearGeo } from './dress.js';
import { burrGeo, pawGeo, featherGeo } from './props.js';
const SPARK = ['#ffffff', '#3cc8ff', '#ff9a1f', '#ff4fa8'], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.random, NP = 420, NS = 700;
const UP = new T.Vector3(0, 1, 0), POP = { yarn: ['#ff7a98', '#e8385e', '#ffd0db'], soap: ['#d8f8ff', '#ffffff', '#9fe6f7'], burr: ['#96a742', '#7d8f35', '#8a4620'] };
const DENSE = [.12, .4, .75, 1];
const LOCK = new URLSearchParams(location.search).get('q');

const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
// Match the road crown, raised curbs and take-off surfaces, without changing race physics.
function surface(s, lat) {
  const d = Math.abs(lat), u = d / HALF;
  let rise = d < HALF ? .05 * (1 - u * u) : Math.min(.12, .02 + (d - HALF) * .021);
  rise += .135 * smooth(HALF - .26, HALF + .14, d) * (1 - smooth(HALF + .5, HALF + 1, d));
  for (const r of RAMPS) {
    const z = ds(s, r.s) - .6;
    if (z < -4.6 || z > 4.6) continue;
    const x = Math.abs(lat - r.lat);
    const ramp = track.theme === 'jungle'
      ? 1.15 * Math.max(0, 1 - (x / (r.w + .6)) ** 2 - (z / 4.6) ** 2) ** .35
      : (.018 + 1.222 * smooth(-2.6, 2.6, z)) * (1 - smooth(2.5, 4.2, z)) * (1 - smooth(r.w - .2, r.w + .45, x));
    rise = Math.max(rise, ramp);
  }
  return rise;
}

// One instanced draw for chassis and wheel contact. A jumping vehicle leaves its shadow on the road.
function contactMesh() {
  const geo = new T.PlaneGeometry(4.2, 5).rotateX(-Math.PI / 2);
  geo.setAttribute('lift',new T.InstancedBufferAttribute(new Float32Array(8),1));
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-2,
    vertexShader:`attribute float lift; varying float a; varying vec2 p;
      void main(){ a=lift; p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader:`varying float a; varying vec2 p;
      void main(){
        vec2 q=abs(p);
        float body=1.-smoothstep(.16,1.,length(q*vec2(.53,.425)));
        float tire=1.-smoothstep(.08,.53,length((q-vec2(1.03,1.11))*vec2(1.,.83)));
        float opacity=body*(.14+.32*a)+tire*.46*a*a;
        gl_FragColor=vec4(.016,.012,.032,opacity);
        #include <colorspace_fragment>
      }`
  });
  const m = new T.InstancedMesh(geo,mat,8);
  m.frustumCulled=false; m.renderOrder=2; m.count=0;
  return m;
}

export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.08; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const s = this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, .3, 1400);
    // 하늘을 한 번 그려서 배경, 바다 반사, 카트 광택에 쓴다
    this.rt = new T.WebGLCubeRenderTarget(1024, { type: T.HalfFloatType }); this.pm = new T.PMREMGenerator(r); s.background = this.rt.texture;
    this.hemi = new T.HemisphereLight('#dff1ff', '#8fae6a', .55); s.add(this.hemi);
    const sun = this.sun = new T.DirectionalLight('#ffe9c4', 3.3); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 260 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sun.shadow.radius = 3; s.add(sun, sun.target);
    this.q = LOCK ? +LOCK : 3; this.contact = contactMesh(); s.add(this.contact); this.items(); this.particles(); this.skids(); this.coinMesh(); this.post = new Post(r); this.air = new Air(s, 340); this.gale = new Air(s, 90); this.gale.paint(['#ffffff', '#e4f6ff']); this.trails = new Trails(s, 16); this.exhaust = new Exhaust(s); this.rings(); this.setTrack(0, false);
    this.karts = []; this.shots = new Map(); this.time = 0; this.o = new T.Object3D(); this.camS = null; this.shake = 0; this.slow = 0; this.frames = 0; this.setQuality(this.q);
    canvas.addEventListener('webglcontextrestored', () => { this.bake(); this.dirty = true; }); // 탭이 그래픽 메모리를 비웠다 돌아오면 하늘을 다시 굽는다
    this.resize(); this.tale = new Stage(this);
  }
  bake() {
    const ss = new T.Scene(), dome = sky(); ss.add(dome); new T.CubeCamera(.1, 100, this.rt).update(this.r, ss); this.envRT?.dispose();
    this.envRT = this.pm.fromScene(ss, .02); this.env = this.scene.environment = this.envRT.texture; dome.geometry.dispose(); dome.material.dispose();
  }
  // 트랙을 바꾸면 땅과 빛을 새로 만든다. 만든 다음에는 새 World를 setWorld로 넘겨야 한다
  setTrack(n, mirror) {
    mirror = !!mirror; if (this.isle && track.n === n && track.mirror === mirror) return false;
    load(n, mirror); const th = this.th = useTheme(track.theme), s = this.scene; this.bake(); s.environmentIntensity = th.env; this.r.toneMappingExposure = th.expo; s.fog = new T.Fog(...th.fog);
    this.sun.color.set(th.light[0]); this.sun.intensity = th.light[1]; this.hemi.color.set(th.hemi[0]); this.hemi.groundColor.set(th.hemi[1]); this.hemi.intensity = th.hemi[2];
    this.isle?.dispose(); const g = new T.Group(); s.add(g); this.isle = buildIsland(g, this.rt.texture); this.isle.setDensity(DENSE[this.q]);
    this.coin.count = COINS.length; this.air.paint(th.air.c); this.wind = [...th.air.wind]; this.storm = 0; this.coinS = COINS.map(() => 1); this.place = null; this.slow = 0; this.frames = 0; return true;
  }
  // 3 최고 · 2 · 1 · 0 가벼움. 느리면 알아서 내려간다
  setQuality(q) {
    this.q = q; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.1, 1.35, 1.6][q]));
    const S = [512, 1024, 1536, 2048][q]; if (this.sun.shadow.mapSize.x !== S) { this.sun.shadow.mapSize.set(S, S); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.isle.setDensity(DENSE[q]); this.resize();
  }
  fit() { if (innerWidth !== this.w || innerHeight !== this.h) this.resize(); } // 매 화면 확인한다. 사파리는 돌린 뒤 크기를 늦게 알려줄 때가 있다
  resize() { const w = this.w = innerWidth, h = this.h = innerHeight; this.r.setSize(w, h, false); if (this.q > 0 && this.post.ok) this.post.size(this.r.domElement.width, this.r.domElement.height, this.q > 1 ? 4 : 2); this.cam.aspect = w / h; this.portrait = h > w; this.cam.updateProjectionMatrix(); this.dirty = true; }
  portraits(char, kart, look = PLAIN, name = '') { // kart가 없으면 캐릭터 얼굴 하나, 있으면 그 카트들에 탄 모습
    const r = this.r, s = new T.Scene(), c = new T.PerspectiveCamera(21, 1, .1, 50), S = 256; s.environment = this.env; s.environmentIntensity = .75; const d = new T.DirectionalLight('#fff0d0', 2.8), rim = new T.DirectionalLight('#9fd4ff', 2); d.position.set(3, 5, 6); rim.position.set(-4, 4, -5); s.add(d, rim);
    r.setPixelRatio(1); r.setSize(S * 2, S * 2, false); const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    const calm = { v: 0, steer: 0, drift: 0, lat: 0, spin: 0, boost: 0, big: 0, shield: 0, hop: 0, inv: 0 }, snap = (k, bg, f) => { for (let j = 0; j < 40; j++) k.update(calm, .03, { level: 0 }); k.blink = 1; k.eyes.scale.y = 1; k.head.rotation.set(-.02, .1, .06); s.background = new T.Color(bg).lerp(new T.Color('#fff6e2'), .62); s.add(k); f(k); r.render(s, c); x.drawImage(r.domElement, 0, 0, S, S); s.remove(k); return cv.toDataURL('image/jpeg', .9); };
    const expo = r.toneMappingExposure; r.toneMappingExposure = 1.08;
    const one = !kart && new Racer(char, 0, look); if (one) one.dress(look, name); // 얼굴은 달리는 카트를 건드리지 않게 따로 만든다
    const out = one ? snap(one, CHARS[char].cart, k => { k.setLod(12); k.visible = true; k.position.set(0, 0, 0); k.rotation.set(0, -.42, 0); k.scale.setScalar(1); const up = look.hat ? .16 : 0; c.position.set(.12, 2.6 + up, 7.5 + up * 6); c.lookAt(.12, 2.12 + up, 0); })
      : KARTS.map((q, i) => snap(this.racer(char, i, look, name), CHARS[char].cart, k => { k.setLod(6); k.visible = true; k.position.set(0, 0, 0); k.rotation.set(0, -.62, 0); c.position.set(0, 3.6, 15); c.lookAt(0, 1.32, 0); }));
    r.toneMappingExposure = expo; if (this.guest) this.guest = null; this.setQuality(this.q); return out;
  }
  // 꾸미기 물건 하나만 찍은 사진
  thumb(slot, id) {
    const r = this.r, s = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 50), S = 160; s.environment = this.env; s.environmentIntensity = .9; const d = new T.DirectionalLight('#fff0d0', 2.6); d.position.set(3, 5, 6); s.add(d); s.background = new T.Color('#fff1dc');
    const g = new T.Group(); if (id === 'cape') { const p = new T.PlaneGeometry(1.5, 1.8, 12, 10), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), k = (.9 - y) / 1.8; q.setXYZ(i, x * (.45 + k * .6), y, Math.sin(x * 7) * .1 * (.4 + k)); } p.computeVertexNormals(); const m = new T.Mesh(p, new T.MeshStandardMaterial({ color: '#d8344f', side: T.DoubleSide, roughness: .8 })), b = new T.Mesh(new T.TorusGeometry(.33, .09, 8, 24), new T.MeshStandardMaterial({ color: '#ffd25e', roughness: .4 })); b.position.y = .92; b.rotation.x = 1.2; g.add(m, b); }
    const parts = wearGeo(slot, id, { id: '-' }).parts, pair = id === 'wings' || id === 'fairy' ? [-1, 1] : [1]; for (const f of pair) { const h = new T.Group(); h.scale.x = f; h.position.x = pair[1] ? f * .08 : 0; for (const [geo, m] of parts) h.add(new T.Mesh(geo, MAT[m])); g.add(h); }
    if (id === 'pack' || id === 'key') g.rotation.y = Math.PI; s.add(g); const lo = [9, 9, 9], hi = [-9, -9, -9], v = new T.Vector3(), z = new T.Vector3(); g.updateMatrixWorld(true); g.traverse(m => { const q = m.geometry?.attributes.position; if (q) for (let i = 0; i < q.count; i += 3) v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).toArray().forEach((e, j) => { lo[j] = Math.min(lo[j], e); hi[j] = Math.max(hi[j], e); }); }); v.set(...lo.map((e, j) => (e + hi[j]) / 2)); z.set(...lo.map((e, j) => hi[j] - e)); const L = Math.max(z.x, z.y, z.z * .7) * 3 + z.z * .5; c.position.set(v.x + L * .3, v.y + L * .32, v.z + L * .92); c.lookAt(v);
    r.setPixelRatio(1); r.setSize(S * 2, S * 2, false); const cv = document.createElement('canvas'); cv.width = cv.height = S; r.render(s, c); cv.getContext('2d').drawImage(r.domElement, 0, 0, S, S); this.setQuality(this.q); return cv.toDataURL('image/jpeg', .9);
  }
  // 같은 캐릭터, 카트, 색이면 다시 쓴다. 모자 같은 것은 갈아 끼우기만 한다
  racer(char, kart = 0, look = PLAIN, name = '', racing = false) {
    const base = [char, kart, look.fur, look.paint].join(':');
    this.pool ||= new Map();
    // Teammates wearing the same paint must never share an animated scene node.
    let key = base, slot = 0;
    while (racing && this.pool.get(key)?.parent === this.scene) key = base + '#' + (++slot);
    let g = this.pool.get(key);
    if (!g) { g = new Racer(char, kart, look); if (this.pool.size > 60) for (const [k, o] of this.pool) if (!o.parent && !this.karts.includes(o) && o !== this.guest) { this.pool.delete(k); break; } } else this.pool.delete(key);
    this.pool.set(key, g); g.dress(look, name); return g;
  }
  items() {
    const s = this.scene, core = new Parts().add(ball, '#ffb400', 0, -.1, 0, .36, .28, .16); for (const [x, y] of [[-.3, .18], [-.11, .36], [.11, .36], [.3, .18]]) core.add(ball, '#ffbd1c', x * 1.2, y, 0, .126, .15, .12);
    core.add(ring, '#ffffff', 0, 0, 0, .9, .9, .42).add(ball, '#ffffff', .56, .66, .03, .097, .097, .08);
    this.core = new T.InstancedMesh(core.geo(), std({ roughness: .2, metalness: .1, emissive: '#5a3500', emissiveIntensity: .5 }), BOXES.length);
    this.glass = new T.InstancedMesh(new T.SphereGeometry(.95, 20, 12), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { e: { value: this.scene.background } }, vertexShader: 'varying vec3 n,v,p;void main(){vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*mat3(instanceMatrix)*normal;v=-q.xyz;p=position;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v,p;uniform samplerCube e;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-max(dot(N,V),0.),2.2);vec3 c=mix(vec3(1.,.3,.45),vec3(.35,.85,1.),smoothstep(-.03,.03,p.y));c=mix(c,textureCube(e,reflect(-V,N)).rgb,.35);float s=pow(max(dot(N,normalize(vec3(-.4,.75,.6))),0.),60.);gl_FragColor=vec4(c+s*1.5,.2+f*.7+s);\n#include <colorspace_fragment>\n}' }), BOXES.length);
    this.core.castShadow = true; for (const m of [this.core, this.glass]) { m.frustumCulled = false; s.add(m); } this.capSize = BOXES.map(() => 1);
    const y = new Parts().add(ball, '#e8385e', 0, 0, 0, .82); for (let i = 0; i < 14; i++) y.add(new T.TorusGeometry(.8, .055, 5, 20), ['#ff7a98', '#c21f47', '#ffb3c4'][i % 3], 0, 0, 0, 1, 1, 1, i * .9, i * 1.37); y.add(tube([[.5, .5, .4], [.9, .9, .1], [1.3, .4, -.5], [1.8, .7, -.8]], .05, 14, 5), '#ff7a98'); this.yarnG = y.geo(); this.bubM = new T.MeshStandardMaterial({ color: '#c8f4ff', roughness: .03, metalness: .1, transparent: true, opacity: .55, envMapIntensity: 2 });
  }
  coinMesh() {
    const p = new Parts().add(cyl, '#ffc21f', 0, 0, 0, .5, .13, .5, Math.PI / 2).add(ring, '#ffdc6b', 0, 0, 0, .5, .5, .75); for (const z of [-.075, .075]) { p.add(ball, '#d9820b', 0, -.09, z, .17, .13, .04); for (const [x, y] of [[-.2, .08], [-.07, .19], [.07, .19], [.2, .08]]) p.add(ball, '#d9820b', x, y, z, .062, .08, .035); }
    this.coin = new T.InstancedMesh(p.geo(), std({ roughness: .22, metalness: .45, emissive: '#8a4c00', emissiveIntensity: .55 }), 200); this.coin.frustumCulled = false; this.coin.castShadow = false; this.scene.add(this.coin);
    this.beam = new T.Mesh(new T.PlaneGeometry(9, 17).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=1.-u.y,w=.075+d*.33,x=abs(u.x-.5);float cone=1.-smoothstep(0.,w,abs(x-(.073+d*.038)));float a=cone*smoothstep(0.,.21,d)*(1.-smoothstep(.22,1.,d));gl_FragColor=vec4(vec3(1.,.88,.65)*a*.37,1.);}' })); this.beam.renderOrder = 3; this.beam.visible = false; this.scene.add(this.beam);
  }
  pickupScale(q, c, far) {
    const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz);
    if (d > far || dx * this.camForward.x + dz * this.camForward.z < -1) return 0;
    const near = this.portrait ? 9.2 : 6.6;
    return smooth(near, near + 3.9, d) * (1 - smooth(far - 20, far, d));
  }
  drawCoins(w, dt, show) {
    this.coin.visible = show; if (!show) return; const o = this.o, t = this.time, c = this.cam.position;
    this.coin.count = 0;
    const pull = w.karts.filter(k => k.mag > 0); COINS.forEach((q, i) => { const gone = w.coins[i] > 0, k = this.coinS[i], fresh = gone && k > .5 && w.coins[i] > 11, m = fresh && pull.find(o => Math.hypot(o.x - q.x, o.z - q.z) < 24); if (m) for (let n = 0; n < 6; n++) { const T_ = .3 + n * .03; this.puff(q.x, q.y + 1 + q.up, q.z, (m.x + Math.sin(m.h) * m.v * T_ - q.x) / T_, (m.y + 1.2 - q.y - 1) / T_, (m.z + Math.cos(m.h) * m.v * T_ - q.z) / T_, .5 - n * .05, T_, n % 2 ? '#fff3b0' : '#ffc21f'); } else if (fresh) for (let n = 0; n < 5; n++) this.puff(q.x, q.y + 1 + q.up, q.z, (R() - .5) * 7 + Math.sin(q.h) * 24, 3 + R() * 5, (R() - .5) * 7 + Math.cos(q.h) * 24, .22, .4, n % 2 ? '#fff3b0' : '#ffc21f', { grav: 9 }); this.coinS[i] = gone ? 0 : Math.min(1, k + dt * 4); const e = this.coinS[i] * this.pickupScale(q, c, 170);
      if (e < .01) return;
      o.position.set(q.x, q.y + 1 + q.up + Math.sin(t * 3 + i) * .08, q.z); o.rotation.set(0, q.h + t * 3.2 + q.s * .12, 0); o.scale.setScalar(Math.max(.001, e)); o.updateMatrix(); this.coin.setMatrixAt(this.coin.count++, o.matrix); });
    this.coin.instanceMatrix.needsUpdate = true;
  }
  shotMesh(type) {
    if (type === 'yarn') { const m = new T.Mesh(this.yarnG, MAT.rough); m.castShadow = true; return m; }
    if (type === 'burr') { const m = new T.Mesh(burrGeo(), MAT.matte); m.castShadow = true; return m; }
    const g = new T.Group(); if (type === 'paw') return this.pawMesh(g);
    for (let i = 0; i < 13; i++) { const b = new T.Mesh(ball, this.bubM), a = i * 2.4, d = i ? .4 + (i % 4) * .33 : 0; b.position.set(Math.cos(a) * d, .22, Math.sin(a) * d); b.k = .28 + (i % 4) * .13; b.castShadow = true; g.add(b); } return g;
  }
  // 왕발: 바닥에 먼저 뜨는 그림자(발바닥 무늬)와 하늘에서 내려오는 앞발
  pawMesh(g) {
    if (!this.pawTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), G = x.createRadialGradient(128, 128, 20, 128, 128, 126); G.addColorStop(0, 'rgba(60,16,40,.72)'); G.addColorStop(.82, 'rgba(60,16,40,.5)'); G.addColorStop(1, 'rgba(60,16,40,0)'); x.fillStyle = G; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#ff4a6e'; x.lineWidth = 11; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); x.fillStyle = '#ff7d97'; x.beginPath(); x.ellipse(128, 150, 42, 33, 0, 0, 7); x.fill(); for (const [a, b] of [[-54, -8], [-20, -42], [20, -42], [54, -8]]) { x.beginPath(); x.ellipse(128 + a, 118 + b, 16, 21, 0, 0, 7); x.fill(); } this.pawTex = tex(c, { repeat: false }); }
    const [foot, arm, pads] = pawGeo(), leg = new T.Group(); for (const [q, m] of [[foot, MAT.rough], [arm, MAT.rough], [pads, MAT.matte]]) { const o = new T.Mesh(q, m); o.castShadow = true; leg.add(o); }
    const mark = new T.Mesh(new T.PlaneGeometry(8.6, 8.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.pawTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, toneMapped: false })); mark.renderOrder = 4; g.add(mark, leg); g.mark = mark; g.leg = leg; g.type = 'paw'; leg.scale.setScalar(1.3); return g;
  }
  drawPaw(m, x, z, life) {
    const p = project(x, z, m.hint); m.hint = p.idx; const a = at(p.s, 0); m.position.set(x, a.y + .12, z); m.rotation.y = a.h + Math.PI; m.life = life; const u = Math.min(1, Math.max(0, life) / .24), k = 1 - Math.max(0, life) / PAW;
    m.leg.position.y = life > .24 ? 9 + (life - .24) * 5 + Math.sin(this.time * 9) * .25 : 9 * (1 - (1 - u) ** 2); m.mark.material.opacity = .35 + k * .6 + Math.sin(this.time * (14 + k * 26)) * .12; m.mark.scale.setScalar(1.25 - k * .25); m.leg.visible = life < 1.45;
  }
  stomp(m, focusK) { // 쿵: 먼지와 흔들림
    const { x, y, z } = m.position, d = Math.hypot(x - focusK.x, z - focusK.z); this.shake = Math.max(this.shake, .85 * clamp(1 - d / 70, 0, 1)); if (d > 120) return;
    for (let i = 0; i < 30; i++) { const a = i * .2094, s = 13 + R() * 8; this.puff(x + Math.cos(a) * 2, y + .5, z + Math.sin(a) * 2, Math.cos(a) * s, 1 + R() * 3, Math.sin(a) * s, 1.3, .6, i % 3 ? '#efe4d8' : '#d9c6b4', { glow: 0, grow: 2.4, a: .6 }); } for (let i = 0; i < 14; i++) this.puff(x, y + 1, z, (R() - .5) * 20, 6 + R() * 8, (R() - .5) * 20, .3, .8, SPARK[1 + i % 3], { grav: 16 });
  }
  // 빛나는 입자와 연기를 한 번에 그린다
  particles() {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.pa = new Float32Array(NP * 4); this.pc = new Float32Array(NP * 4); this.pv = new Float32Array(NP * 4);
    for (const [k, a] of [['iP', this.pa], ['iC', this.pc], ['iV', this.pv]]) g.setAttribute(k, new T.InstancedBufferAttribute(a, 4).setUsage(T.DynamicDrawUsage)); g.instanceCount = NP;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.NormalBlending, premultipliedAlpha: true, uniforms: { m: { value: dotTex() } }, vertexShader: 'attribute vec4 iP,iC,iV;varying vec2 u;varying vec4 c;varying float g;void main(){g=iV.w;c=iC;u=vec2((uv.x+(g>.5?0.:1.))*.5,uv.y);vec4 p=viewMatrix*vec4(iP.xyz,1.);vec2 q=position.xy*iP.w;vec3 vv=(viewMatrix*vec4(iV.xyz,0.)).xyz;float l=length(vv.xy);if(g>.5&&l>.01){vec2 d=vv.xy/l;q=vec2(q.x*d.y+q.y*d.x*(1.+l*.13),-q.x*d.x+q.y*d.y*(1.+l*.13));}p.xy+=q;c.a*=smoothstep(2.,9.,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D m;varying vec2 u;varying vec4 c;varying float g;void main(){float a=texture2D(m,u).a*c.a;vec3 k=c.rgb;if(g>.5)k=mix(k,vec3(1.),pow(texture2D(m,u).a,5.)*.45)*1.1;gl_FragColor=vec4(k*a,g>.5?a*.3:a);\n#include <colorspace_fragment>\n}' });
    m.blending = 5; Object.assign(m, { blendSrc: 201, blendDst: 205, blendEquation: 100 }); const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; this.scene.add(mesh); this.pg = g; this.pn = 0; this.ps = Array.from({ length: NP }, () => ({ life: 0 })); this.col = new Map();
  }
  puff(x, y, z, vx, vy, vz, size, life, color, { grav = 0, glow = 1, grow = 0, a = 1 } = {}) { let c = this.col.get(color); if (!c) this.col.set(color, c = new T.Color(color)); Object.assign(this.ps[this.pn++ % NP], { x, y, z, vx, vy, vz, size, life, max: life, grav, glow, grow, c, a }); }
  burst(k, colors, n = 26) { for (let i = 0; i < n; i++) { const a = i * 2.4, s = 5 + R() * 6; this.puff(k.x, k.y + 1.4 + (k.alt || 0), k.z, Math.cos(a) * s, 3 + R() * 7, Math.sin(a) * s, .2 + R() * .22, .6 + R() * .5, colors[i % colors.length], { grav: 13, glow: i % 3 ? 0 : 1 }); } for (let i = 0; i < 5; i++) this.puff(k.x, k.y + .6, k.z, (R() - .5) * 9, 1 + R() * 2, (R() - .5) * 9, .9, .6, '#e8dfe6', { glow: 0, grow: 2.5, a: .3 }); }
  skids() { const g = new T.BufferGeometry(); this.sp = new Float32Array(NS * 12); this.sa = new Float32Array(NS * 4); const id = []; for (let i = 0; i < NS; i++) id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setAttribute('position', new T.BufferAttribute(this.sp, 3)); g.setAttribute('a', new T.BufferAttribute(this.sa, 1)); g.setIndex(id); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: 'attribute float a;varying float k;void main(){k=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(.05,.04,.07,k);}' }); const q = new T.Mesh(g, m); q.frustumCulled = false; this.scene.add(q); this.sg = g; this.sn = 0; }
  skid(g, i, x, y, z, h) { const c = Math.cos(h) * .2, s = Math.sin(h) * .2, L = (g.sk ||= [])[i], now = [x - c, y, z + s, x + c, y, z - s]; if (L && Math.hypot(L[0] - now[0], L[2] - now[2]) < 3) { if (Math.hypot(L[0] - now[0], L[2] - now[2]) < .35) return; const n = this.sn++ % NS; this.sp.set([...L, ...now], n * 12); this.sa.fill(.42, n * 4, n * 4 + 4); this.sg.attributes.position.needsUpdate = this.sg.attributes.a.needsUpdate = true; } g.sk[i] = now; }
  setWorld(w, tags = {}) {
    this.tale?.close();
    this.shake = this.fxB = this.galeA = 0; this.airA = 1;
    this.ps.forEach(q => { q.life = 0; }); this.rg.forEach(m => { m.visible = false; m.life = 0; });
    this.capSize.fill(1); this.coinS.fill(1);
    this.karts.forEach(k => this.scene.remove(k)); this.shots.forEach(m => this.scene.remove(m)); this.shots.clear(); this.sa.fill(0); this.sg.attributes.a.needsUpdate = true; if (this.guest) { this.scene.remove(this.guest); this.guest = null; }
    this.karts = w.karts.map(k => { const g = this.racer(k.char, k.kart, k.look, k.name, true); g.a = { gifts: k.gifts }; g.sk = []; g.slope = undefined; if (g.tag) { g.remove(g.tag); g.tag = null; }
      if (tags[k.i]) { const c = document.createElement('canvas'); c.width = 256; c.height = 72; const x = c.getContext('2d'); x.fillStyle = '#3b2340'; x.beginPath(); x.roundRect?.(28, 4, 200, 60, 30); x.fill(); x.fillStyle = '#ffd166'; x.font = `38px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tags[k.i], 128, 36, 180); g.tag = new T.Sprite(new T.SpriteMaterial({ map: tex(c, { repeat: false }), depthTest: false, toneMapped: false })); g.tag.scale.set(3.4, .95, 1); g.tag.position.y = 4.4; g.add(g.tag); }
      this.scene.add(g); return g; });
    this.gone?.forEach(m => this.scene.remove(m)); this.gone = []; this.ropes?.forEach(m => { m.visible = false; }); this.camS = null; this.trails.clear(); this.storm = 0;
  }
  draw(w, focus, dt, mode) {
    this.contact.count = 0; this.exhaust.reset();
    this.core.visible = this.glass.visible = !['talk', 'podium', 'garage'].includes(mode);
    if (this.stage) this.stage.visible = mode === 'podium'; if (this.disc) this.disc.visible = mode === 'garage'; if (this.guest && mode !== 'garage') { this.scene.remove(this.guest); this.guest = null; }
    if (mode === 'talk') { this.drawCoins(w, dt, false); return this.tale.draw(w, dt); }
    if (mode === 'podium' || mode === 'garage') { this.beam.visible = false; this.drawCoins(w, dt, false); return mode === 'podium' ? this.podium(w, dt) : this.garage(w, dt); }
    this.time += dt; const t = this.time, o = this.o, me = w.karts[focus], cp = this.cam.position, ended = w.t > 0 && me.fin;
    this.camera(me, dt, mode, w);
    this.cam.getWorldDirection(this.camForward ||= new T.Vector3());
    const far = w.karts.map((k, i) => i === focus ? 1e9 : Math.hypot(k.x - cp.x, k.z - cp.z)), rank = far.map(d => far.filter(e => e < d).length); // 털은 가까운 카트에만
    w.karts.forEach((k, i) => {
      const g = this.karts[i], p = at(k.s), lv = chargeLevel(k.charge), d = Math.hypot(k.x - cp.x, k.z - cp.z);
      const hop = k.hop > 0 ? Math.sin(k.hop / .28 * Math.PI) * .62 : 0;
      const scale = mode === 'race' ? .88 : 1, yaw = wrap(k.h - p.h);
      const al = Math.cos(yaw), sd = Math.sin(yaw), span = 1.11 * scale;
      const axle = span / Math.max(.45, 1 + k.lat * p.curv);
      const ahead = at(k.s + axle), behind = at(k.s - axle);
      const front = ahead.y + surface(k.s + axle, k.lat), rear = behind.y + surface(k.s - axle, k.lat);
      const roadSlope = (front - rear) / (span * 2);
      const base = p.y + surface(k.s, k.lat), ground = Math.max((front + rear) / 2, base - .03);
      const y = Math.max(ground, p.y + .05 + k.alt) + .012 + hop;
      const lift = Math.max(0, y - ground - .012);
      g.position.set(k.x, y, k.z); g.scale.setScalar(scale);
      const tilt = roadSlope * (1 - smooth(.05, 1.1, lift));
      g.slope = (g.slope ?? tilt) + (tilt - (g.slope ?? tilt)) * (1 - Math.exp(-dt * 35));
      g.rotation.set(-Math.atan(g.slope * al), k.h, -Math.atan(g.slope * sd), 'YXZ');
      const L = this.q; g.setLod(i === focus && d < 40 ? [0, 6, 9, 12][L] : rank[i] < [0, 1, 2, 3][L] && d < 30 ? [0, 5, 5, 7][L] : 0); if (g.tag) { g.tag.scale.set(3.4, .95, 1).multiplyScalar(clamp(d / 26, 1, 3.4)); g.tag.visible = d > 9; } g.visible = !k.out && d < 260 && (i === focus || d > (this.portrait ? 9.5 : 7.1) || mode !== 'race'); // 카메라 바로 앞을 막는 카트는 숨긴다
      g.detail(i === focus ? 0 : d, this.q);
      if (k.out) return; let near = 0, nd = 7; for (const q of w.karts) if (q !== k && !q.out) { const e = Math.hypot(q.x - k.x, q.z - k.z); if (e < nd) { nd = e; near = wrap(Math.atan2(q.x - k.x, q.z - k.z) - k.h); } }
      const landed = d < 130 || i === focus ? g.update(k, dt, { level: lv, count: w.t < 0 && mode === 'race', near, end: ended && k.fin }) : false;
      if (g.visible && d < 66) {
        const i = this.contact.count++, angle = yaw + (g.a.yaw || 0);
        o.position.set(k.x, base + .026, k.z);
        o.rotation.set(-Math.atan(roadSlope * Math.cos(angle)), p.h + angle, -Math.atan(roadSlope * Math.sin(angle)), 'YXZ');
        o.scale.setScalar(scale * (1 + Math.min(.18, lift * .06)));
        o.updateMatrix(); this.contact.setMatrixAt(i, o.matrix);
        this.contact.geometry.attributes.lift.setX(i, 1 / (1 + lift * 1.5));
      }
      if (w.t < -3 || d > 85) return;
      const H = k.h + (g.a.yaw || 0), S = Math.sin(H), C = Math.cos(H), back = (side, b = 1.4, up = .25) => [
        k.x - (S * b + C * side) * scale,
        y + (up + g.slope * (side * Math.sin(H - p.h) - b * Math.cos(H - p.h))) * scale,
        k.z - (C * b - S * side) * scale], rate = n => R() < dt * n, off = Math.abs(k.lat) > HALF + .7 && k.alt < .05, big = k.big > 0;
      const charging = k.drift && !big && k.alt < .05;
      const charged = charging && lv > (g.a.chargeStage || 0);
      g.a.chargeStage = charging ? lv : 0;
      if (charging) for (const s of [-1, 1]) {
        if (hop < .08 && !off) {
          const [x,,z] = back(s * 1.06, 1.1);
          const mark = project(x, z, Math.floor(k.s / track.seg));
          this.skid(g, s > 0 ? 1 : 0, x, at(mark.s).y + surface(mark.s, mark.lat) + .016, z, H);
        } else g.sk = [];
        if (rate(26)) this.puff(...back(s * 1.1), S * k.v * .25 + (R() - .5) * 3, .8 + R(), C * k.v * .25 + (R() - .5) * 3, .7, .55, off ? '#b9a26a' : '#cfcad6', { glow: 0, grow: 2.6, a: .15 });
        if (!lv && rate(26)) this.puff(...back(s * 1.15), S * k.v * .5 + (R() - .5) * 6, 1.5 + R() * 3, C * k.v * .5 + (R() - .5) * 6, .13, .25, '#ffe9b0', { grav: 16 });
        if (charged && d < 48) for (let n = 0; n < 4 + lv * 2; n++) {
          const spread = s * (3 + R() * 6), speed = k.v * (.48 + R() * .27);
          this.puff(...back(s * 1.09, 1.13, .19), S * speed - C * spread, 1.5 + R() * 6, C * speed + S * spread,
            .17 + .04 * lv, .25 + R() * .1, n % 4 ? SPARK[lv] : '#fff4ce', { grav: 24, a: .9 });
        }
        if (lv) for (let n = 0; n < 2; n++) if (rate(44)) this.puff(...back(s * 1.15), S * k.v * .55 + (R() - .5) * 7 - C * s * 3, 2 + R() * 5, C * k.v * .55 + (R() - .5) * 7 + S * s * 3, .15 + lv * .05, .32, SPARK[lv], { grav: 16 });
        if (lv && rate(16)) this.puff(...back(s * 1.06, 1.1, .3), S * k.v * .9, .2, C * k.v * .9, .6 + lv * .15, .1, SPARK[lv], { a: .4 });
      } else g.sk = [];
      if (g.visible && d < 70 && (k.boost > 0 || (charging && lv)) && !big && k.v > 12) {
        const c = k.turbo > 0 ? '#38b6ff' : k.boost > 0 ? '#ff8a2a' : SPARK[lv];
        let col = this.col.get(c); if (!col) this.col.set(c, col = new T.Color(c));
        for (const s of [-1, 1]) {
          const q = back(s * 1.06, 1.14, .12);
          this.trails.add(i * 2 + (s > 0 ? 1 : 0), ...q, -C, S, k.turbo > 0 ? .37 : .26, col);
        }
      }
      if (k.gifts > (g.a.gifts || 0)) { if (k.gift === 'spring') { g.a.coil = .6; for (let n = 0; n < 18; n++) { const a = n * .349; this.puff(k.x, ground + .3, k.z, Math.cos(a) * 9 + S * k.v * .6, 2 + R() * 4, Math.sin(a) * 9 + C * k.v * .6, .3, .5, n % 2 ? '#5fd0ff' : '#ffffff', { grav: 10 }); } this.ring(k, '#5fd0ff'); } if (k.gift === 'cans' || k.gift === 'tuna') for (let n = 0; n < 9; n++) this.puff(...back((R() - .5) * 1.6, 1.5, 1), S * k.v * .55 + (R() - .5) * 7, 4 + R() * 4, C * k.v * .55 + (R() - .5) * 7, .22, .55, n % 2 ? '#3c9fb0' : '#ffd1c4', { grav: 15, glow: 0 }); } g.a.gifts = k.gifts;
      if (k.mag > 0 && rate(26)) { const a = R() * 6.283, r = 5 + R() * 3; this.puff(k.x + Math.cos(a) * r, y + 1 + R() * 2, k.z + Math.sin(a) * r, S * k.v - Math.cos(a) * r * 2.6, .3, C * k.v - Math.sin(a) * r * 2.6, .2, .36, R() < .5 ? '#ff6f86' : '#ffd94a', { a: .8 }); }
      if (k.nap > (k.woke || 0) && rate(9)) this.puff(k.x + (R() - .5) * 1.4, y + 3, k.z + (R() - .5) * 1.4, S * k.v * .8, 1.2, C * k.v * .8, .5, .8, '#cbbcfa', { glow: 0, grow: 1.2, a: .4 });
      if (k.spin > 0 && k.ow === 'soap' && rate(40)) this.puff(k.x + (R() - .5) * 3, y + R() * 3, k.z + (R() - .5) * 3, (R() - .5) * 3, 2 + R() * 2, (R() - .5) * 3, .3 + R() * .3, .7, R() < .5 ? '#d8f8ff' : '#ffffff', { a: .7 });
      if (k.boost > (g.a.bst || 0) + .25 && d < 60) this.ring(k, k.turbo > 0 ? '#59c8ff' : '#ffb45a'); g.a.bst = k.boost;
      this.exhaust.draw(g, k, t, dt);
      if (k.boost > 0 && !big && g.visible) for (const s of [-.44, .44]) {
        if (rate(35)) this.puff(...back(s, 2.08, .98), S * k.v * .53, .4 + R(), C * k.v * .53, .2 + R() * .24, .19,
          R() < .2 ? '#fff6d4' : k.turbo > 0 ? '#39ccff' : '#ff912d', { a: .62 });
      }
      if (off && k.v > 6 && hop < .08 && rate(34)) this.puff(...back(R() * 2 - 1), S * k.v * .3, 2.2 + R() * 2, C * k.v * .3, .55, .6, track.theme === 'snow' ? '#eff8ff' : track.theme === 'dusk' ? '#eab37b' : track.theme === 'city' ? '#a8b4cb' : R() < .4 ? '#7db544' : '#c2a873', { glow: 0, grow: 1.8, grav: 5, a: .65 });
      if (landed && g.visible) for (let n = 0; n < 14; n++) {
        const a = n * Math.PI / 7, x = Math.cos(a), z = Math.sin(a);
        const dust = track.theme === 'snow' ? '#dff5ff' : track.theme === 'dusk' ? '#ffcf90' : '#f5ede3';
        this.puff(k.x + x, ground + .18, k.z + z, x * 8 + S * k.v * .34, .75 + R(), z * 8 + C * k.v * .34,
          .56 + .27 * R(), .37, dust, { glow: 0, grow: 2.3, a: .37 });
        if (k.boost > .5) this.puff(k.x + x, ground + .36, k.z + z, x * 10 + S * k.v * .78, 2 + R() * 4, z * 10 + C * k.v * .78,
          .26, .39, n % 3 ? (k.turbo > 0 ? '#62cfff' : '#ffb332') : '#fff3c4', { grav: 17 });
      }
      if (landed && i === focus) this.shake = Math.max(this.shake, .22);
      if (k.trick && k.alt > 0 && rate(50)) this.puff(k.x + (R() - .5) * 2.6, y + R() * 2.4, k.z + (R() - .5) * 2.6, S * k.v * .5, 0, C * k.v * .5, .4, .5, SPARK[1 + (R() * 3 | 0)]);
      if (w.t < 0 && k.held && rate(50)) this.puff(...back(R() - .5, 1.7, .5), -S * 4, 1, -C * 4, .8, .6, '#efeaf4', { glow: 0, grow: 3, a: .5 });
    });
    this.contact.instanceMatrix.needsUpdate = this.contact.geometry.attributes.lift.needsUpdate = true;
    this.beam.visible = (track.theme === 'night' || track.theme === 'city') && !me.big && me.alt < .25 && !me.out;
    if (this.beam.visible) {
      const p = at(me.s), h = me.h + (this.karts[focus].a.yaw || 0), slope = p.slope * Math.cos(h - p.h);
      this.beam.position.set(me.x + Math.sin(h) * 9.6, p.y + .14 + slope * 9.6, me.z + Math.cos(h) * 9.6);
      this.beam.rotation.set(-Math.atan(slope), h, 0, 'YXZ');
    }
    this.drawCoins(w, dt, true); this.drawItems(w, dt, focus); this.drawParticles(dt); this.trails.update(dt); this.drawRings(dt); const last = me.prog >= track.len * (w.laps - 1) && w.t > 0; this.isle.update(t, cp, last); this.sky(me, dt, mode, last);
    const f = Math.sin(this.ch || 0) * 22, h = Math.cos(this.ch || 0) * 22, snap = 92 / this.sun.shadow.mapSize.x * 4, X = Math.round((me.x + f) / snap) * snap, Z = Math.round((me.z + h) / snap) * snap; this.sun.target.position.set(X, me.y, Z); this.sun.position.set(X + SUN.x * 130, me.y + SUN.y * 130, Z + SUN.z * 130);
    this.present(dt, me, mode === 'race');
    if (!LOCK && ++this.frames > 90) { this.slow = clamp(this.slow + (dt > .0235 ? 1 : -.7), 0, 60); if (this.slow > 45 && this.q > 0) { this.setQuality(this.q - 1); this.slow = 0; this.frames = 0; } }
  }
  // 시상식: 고양이 방석을 쌓아 만든 단상에 1~3위가 올라간다
  podium(w, dt) {
    this.time += dt; const t = this.time, B = at(33, -1.5), H = B.h - Math.PI / 2, S = Math.sin(H), C = Math.cos(H), pos = (x, y, z) => [B.x + C * x + S * z, B.y + y, B.z - S * x + C * z];
    if (!this.stage) {
      const p = new Parts(); [[0, 2.1, '#ffc93c'], [-4.1, 1.35, '#dfe3ea'], [4.1, .8, '#e08a4a']].forEach(([x, h, c], i) => { for (let y = 0; y < 3; y++) p.add(ball, y % 2 ? '#fff3e0' : c, x, h * (y + .5) / 3, 0, 2.25 - y * .06, h / 4.2, 2.6 - y * .06); p.add(cyl, c, x, h - .06, 0, 2, .14, 2.3); p.add(ball, '#3b2340', x, h * .5, 2.5, .3, .22, .14); for (let j = 0; j < 4; j++) p.add(ball, '#3b2340', x + (j - 1.5) * .22, h * .5 + .33 - Math.abs(j - 1.5) * .06, 2.48, .09, .11, .08); void i; });
      this.stage = new T.Mesh(p.geo(), std({ roughness: .6 })); this.stage.castShadow = this.stage.receiveShadow = true; this.scene.add(this.stage);
      const c = new Parts().add(new T.LatheGeometry([[0, 0], [.75, 0], [.8, .14], [.5, .24], [.17, .5], [.15, .85], [.42, 1.05], [.82, 1.5], [.95, 2.15], [.9, 2.2], [.8, 1.6], [0, 1.2]].map(v => new T.Vector2(...v)), 28), '#ffc62e'); for (const s of [-1, 1]) c.add(new T.TorusGeometry(.42, .085, 8, 20), '#ffd95e', s * .98, 1.65, 0, .8, 1, 1).add(cone, '#ffc62e', s * .55, 2.45, 0, .26, .55, .12, 0, 0, s * -.2); paw(c); // 고양이 귀가 달린 우승컵
      this.trophy = new T.Mesh(c.geo(), MAT.gold); this.trophy.castShadow = true; this.stage.add(this.trophy);
    }
    this.stage.position.set(B.x, B.y, B.z); this.stage.rotation.y = H; this.trophy.visible = !!this.ceremony; this.trophy.position.set(0, 6.5 + Math.sin(t * 2) * .15, 0); this.trophy.rotation.y = t * 1.2;
    this.shots.forEach(m => { m.visible = false; }); this.ropes?.forEach(m => { m.visible = false; }); this.gone?.forEach(m => { m.visible = false; });
    w.karts.forEach((k, i) => { const g = this.karts[i], r = (this.ceremony ? this.ceremony[i] : k.rank) - 1; g.visible = r < 3; if (r > 2) return; const [x, y] = [[0, 2.1], [-4.1, 1.35], [4.1, .8]][r]; g.position.set(...pos(x, y, 0)); g.scale.setScalar(1); g.rotation.set(0, H + [0, .28, -.28][r], 0); g.sk = []; g.setLod([0, 6, 9, 12][this.q]); g.detail(0, this.q); g.update({ v: 0, steer: 0, drift: 0, lat: 0, spin: 0, boost: 0, big: 0, shield: 0, hop: 0, inv: 0, alt: 0, vy: 0, rank: r + 1 }, dt, { level: 0, end: true }); });
    if (R() < dt * 90) this.puff(...pos((R() - .5) * 20, 8.5, (R() - .5) * 6), (R() - .5) * 2, -1, (R() - .5) * 2, .24, 3.2, ['#f0506e', '#ffc93c', '#2bb5c0', '#8f6be0', '#ffffff'][R() * 5 | 0], { glow: 0, grav: .8 });
    this.drawParticles(dt); const c = this.cam, wide = !this.portrait, a = Math.sin(t * .35) * .22; c.up.set(0, 1, 0); c.fov = 42; c.position.set(...pos(Math.sin(a) * 15 + (wide ? 4 : 0), 4.4 + Math.sin(t * .5) * .3, Math.cos(a) * (wide ? 24 : 25))); c.lookAt(new T.Vector3(...pos(wide ? 5.6 : 0, wide ? 2.6 : -3, 0))); c.updateProjectionMatrix();
    this.isle.update(t, c.position); this.sun.target.position.set(B.x, B.y, B.z); this.sun.position.set(B.x + SUN.x * 130, B.y + SUN.y * 130, B.z + SUN.z * 130); this.calm(dt);
  }
  // 차고: 방석 회전판 위에서 고른 카트를 보여준다. this.show = { char, kart }
  garage(w, dt) {
    this.time += dt; const t = this.time, B = at(33, -1.5), H = B.h - Math.PI / 2, S = Math.sin(H), C = Math.cos(H), pos = (x, y, z) => [B.x + C * x + S * z, B.y + y, B.z - S * x + C * z], g = this.racer(this.show.char, this.show.kart, this.show.look || PLAIN, this.show.name);
    if (!this.disc) { const p = new Parts().add(new T.CylinderGeometry(3.5, 3.55, .5, 72), '#8f6be0', 0, .3, 0).add(new T.TorusGeometry(3.42, .24, 14, 90), '#ffc93c', 0, .5, 0, 1, 1, 1, Math.PI / 2).add(new T.CylinderGeometry(3.25, 3.25, .1, 72), '#fff3e0', 0, .56, 0); for (let i = 0; i < 24; i++) p.add(orb, i % 2 ? '#f0506e' : '#fff3e0', Math.cos(i * .2618) * 3.56, .16, Math.sin(i * .2618) * 3.56, .1); this.disc = new T.Mesh(p.geo(), std({ roughness: .6 })); this.disc.castShadow = this.disc.receiveShadow = true; this.scene.add(this.disc); }
    this.disc.visible = true; this.disc.position.set(B.x, B.y, B.z); this.shots.forEach(m => { m.visible = false; }); this.ropes?.forEach(m => { m.visible = false; }); this.gone?.forEach(m => { m.visible = false; }); this.karts.forEach(k => { k.visible = false; });
    if (this.guest !== g) { if (this.guest) this.scene.remove(this.guest); this.guest = g; this.scene.add(g); g.a = {}; g.pop = .5; g.hail = 1; for (let i = 0; i < 26; i++) this.puff(...pos(0, 1.4, 0), Math.cos(i) * 7, 3 + R() * 5, Math.sin(i) * 7, .3, .6, SPARK[1 + i % 3], { grav: 12 }); }
    g.pop = Math.max(0, (g.pop || 0) - dt); g.hail = Math.max(0, (g.hail || 0) - dt); const aim = this.aim === undefined || this.aim === null ? null : this.aim + Math.sin(t * .7) * .3; this.yaw ??= .55; if (aim === null) this.yaw += dt * .45; else { const e = aim - this.yaw; this.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 5); } const a = H + this.yaw; g.visible = true; // 입어 보는 동안은 그 부위가 보이는 쪽으로 돌려 세운다
    g.position.set(...pos(0, .62 + Math.sin(g.pop * 6.28) * .7, 0)); g.scale.setScalar(1); g.rotation.set(0, a, 0); this.disc.rotation.y = a; g.sk = []; g.setLod([0, 6, 9, 12][this.q]); g.detail(0, this.q);
    g.update({ v: 0, steer: Math.sin(t * .8) * .4, drift: 0, lat: 0, spin: 0, boost: 0, big: 0, shield: 0, hop: 0, inv: 0, alt: 0, vy: 0, rank: 1 }, dt, { level: 0, end: g.hail > 0 });
    this.drawParticles(dt); const c = this.cam, wide = !this.portrait; c.up.set(0, 1, 0); c.fov = 40; c.position.set(...pos(wide ? 2.8 : 0, wide ? 4.1 : 5.4, wide ? 14 : 24)); c.lookAt(new T.Vector3(...pos(wide ? 3.4 : 0, wide ? 1.75 : -3.75, 0))); c.updateProjectionMatrix();
    this.isle.update(t, c.position); this.sun.target.position.set(B.x, B.y, B.z); this.sun.position.set(B.x + SUN.x * 130, B.y + SUN.y * 130, B.z + SUN.z * 130); this.calm(dt);
  }
  // 속도에 따라 화면 가장자리가 번지고, 부스트가 터지면 번쩍인다
  present(dt, me, race) {
    const g = this.th.grade; if (!this.q || !this.post.ok) return this.r.render(this.scene, this.cam);
    const S = this.camS || {}, v = race ? clamp((me.v - 20) / 26, 0, 1) : 0, want = race ? v * .055 + (me.boost > 0 ? .05 : 0) + (me.turbo > 0 ? .036 : 0) + (S.kick || 0) * .044 : 0; this.fxB = (this.fxB || 0) + (want - (this.fxB || 0)) * Math.min(1, dt * 7);
    this.cam.updateMatrixWorld();
    const p = this.v3.set(SUN.x, SUN.y, SUN.z).multiplyScalar(500).add(this.cam.position).project(this.cam), front = p.z < 1 && Math.abs(p.x) < 1.6 && Math.abs(p.y) < 1.6, sun = front ? [p.x * .5 + .5, p.y * .5 + .5, g.shaft * clamp(1.7 - Math.max(Math.abs(p.x), Math.abs(p.y)), 0, 1)] : [0, 0, 0];
    const target = race ? this.v3.set(me.x, me.y + me.alt + 1.32, me.z).project(this.cam) : null;
    const kart = target ? [.5 + target.x * .5, .5 + target.y * .5] : [.5, .35];
    this.post.render(this.scene, this.cam, this.q, g, { blur: this.fxB, ab: race && me.boost > 0 ? .22 + (me.turbo > 0 ? .2 : 0) : 0, flash: (S.kick || 0) ** 3 * .18, ctr: [.5, .56], kart, sun, t: this.time });
  }
  calm(dt) { this.gale.mesh.visible = false; this.trails.clear(); this.trails.update(dt); this.drawRings(dt); this.air.update(dt, this.cam.position, this.th.air.wind, [0, 0, 0], { B: 34, size: this.th.air.size, a: .8, sh: .01, glow: this.th.air.glow, part: .4 }); this.present(dt, null, false); }
  // 눈, 꽃잎, 비와 바람 줄기. 마지막 바퀴에는 날씨가 세진다
  sky(me, dt, mode, last) {
    const A = this.th.air, race = mode === 'race', city = track.theme === 'city', in_ = me.s > TUNNEL[0] + 4 && me.s < TUNNEL[1] - 4; this.storm += ((last ? 1 : 0) - this.storm) * Math.min(1, dt * .8); const m = this.storm, W = A.wind, S = Math.sin(me.h), C = Math.cos(me.h), vel = race ? [S * me.v, 0, C * me.v] : [0, 0, 0], gust = within(GUST, me.s);
    if (city && last && !this.rain) { this.rain = true; this.air.paint(['#bcd8ff', '#d8c8ff']); } if (!last && this.rain) { this.rain = false; this.air.paint(A.c); }
    const wind = city ? [W[0], W[1] - 34 * m, W[2]] : W.map(v => v * (1 + m * 1.6)); this.airA = (this.airA ?? 1) + ((in_ ? 0 : 1) - (this.airA ?? 1)) * Math.min(1, dt * 5);
    this.air.update(dt, this.cam.position, wind, vel, { B: 38, size: A.size * (city && last ? .5 : 1 + m * .25), a: (city && last ? .55 : .9) * this.airA, sh: .018 + (city ? m * .02 : 0), glow: A.glow, part: (.45 + m * .55) * [.3, .5, .8, 1][this.q] });
    const v = race ? clamp((me.v - 24) / 30, 0, 1) * .3 + (me.boost > 0 ? .3 : 0) + (gust ? .25 : 0) : 0; this.galeA = (this.galeA || 0) + (v - (this.galeA || 0)) * Math.min(1, dt * 6); this.gale.update(dt, this.cam.position, [S * (gust ? 16 : 0), 0, C * (gust ? 16 : 0)], vel, { B: 44, size: .05, a: this.galeA, sh: .1, glow: 0 });
  }
  rings() { this.v3 = new T.Vector3(); this.rg = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.TorusGeometry(1, .045, 6, 40), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.visible = false; m.life = 0; this.scene.add(m); return m; }); this.rn = 0; }
  ring(k, c) { const m = this.rg[this.rn++ % 4]; m.material.color.set(c).multiplyScalar(1.6); m.life = 1; m.kart = k; }
  drawRings(dt) { for (const m of this.rg) { m.life -= dt * 2.6; m.visible = m.life > 0; if (!m.visible) continue; const k = m.kart, u = 1 - m.life; m.position.set(k.x - Math.sin(k.h) * (1 + u * 5), k.y + 1.5 + k.alt, k.z - Math.cos(k.h) * (1 + u * 5)); m.rotation.y = k.h; m.scale.setScalar(.8 + u * 2.4); m.material.opacity = m.life ** 2 * .5; } }
  cheer() { if (this.guest) { this.guest.pop = .5; this.guest.hail = 1.4; const p = this.guest.position; for (let i = 0; i < 40; i++) this.puff(p.x, p.y + 1.4, p.z, Math.cos(i) * 8, 4 + R() * 6, Math.sin(i) * 8, .16, .8, ['#ffc93c', '#f0506e', '#35b8ff', '#ffffff'][i % 4], { grav: 12 }); } }
  // 깃털 낚싯대: 당기는 카트와 걸린 카트를 잇는 줄
  drawRopes(w, t) {
    this.ropes ||= new Map(); w.karts.forEach((k, i) => {
      const o = k.pull > 0 ? w.karts[k.hook] : null; let g = this.ropes.get(i); if (!o) { if (g) g.visible = false; return; }
      if (!g) { g = new T.Group(); g.line = new T.Mesh(cyl, new T.MeshBasicMaterial({ color: '#fff6c8', toneMapped: false })); g.toy = new T.Mesh(featherGeo(), MAT.matte); g.toy.scale.setScalar(1.6); g.add(g.line, g.toy); this.ropes.set(i, g); this.scene.add(g); }
      g.visible = true; const a = this.karts[i].position, b = this.karts[o.i].position, H = Math.cos(k.h), S = Math.sin(k.h), A = this.v3.set(a.x + H * .97 + S * 1.8, a.y + 3.1, a.z - S * .97 + H * 1.8), B = new T.Vector3(b.x - Math.sin(o.h) * 1.7, b.y + 1.3 + Math.sin(t * 12) * .08, b.z - Math.cos(o.h) * 1.7), L = A.distanceTo(B), u = Math.min(1, (2.6 - k.pull) * 5); B.lerpVectors(A, B, u);
      g.line.position.copy(A).add(B).multiplyScalar(.5); g.line.scale.set(.06, L * u, .06); g.line.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize()); g.toy.position.copy(B); g.toy.rotation.set(Math.sin(t * 9) * .3, t * 3, 0);
      if (R() < .5) { const q = R(); this.puff(A.x + (B.x - A.x) * q, A.y + (B.y - A.y) * q, A.z + (B.z - A.z) * q, 0, .5, 0, .22, .3, '#fff0a0'); }
    });
  }
  drawItems(w, dt, focus = 0) {
    const o = this.o, t = this.time, ids = new Set(w.shots.map(s => s.id)), me = w.karts[focus];
    this.shots.forEach((m, id) => { if (ids.has(id)) return; this.shots.delete(id); const p = m.position; if (m.type === 'paw') { m.out = 0; this.gone.push(m); this.stomp(m, me); return; } this.scene.remove(m); const c = POP[m.type]; if (c && t - m.born > .3) for (let i = 0; i < 16; i++) this.puff(p.x, p.y + .8, p.z, (R() - .5) * 13, 2 + R() * 8, (R() - .5) * 13, m.type === 'soap' ? .45 : .26, .6, c[i % c.length], { grav: m.type === 'soap' ? 3 : 14, glow: m.type === 'soap' ? 1 : 0 }); });
    this.gone = (this.gone || []).filter(m => { m.out += dt; const u = m.out; m.leg.visible = true; m.leg.position.y = u < .6 ? 0 : 60 * (u - .6) ** 2 * 1.6; m.leg.scale.set(1.3, u < .12 ? 1.02 : 1.3, 1.3); m.mark.material.opacity = Math.max(0, .9 - u * 1.5); if (u < 1.5) return true; this.scene.remove(m); return false; }); this.drawRopes(w, t);
    for (const s of w.shots) { let m = this.shots.get(s.id); if (!m) { m = this.shotMesh(s.type); m.hint = -1; m.born = t; m.type = s.type; this.scene.add(m); this.shots.set(s.id, m); } m.visible = true; if (s.type === 'paw') { this.drawPaw(m, s.x, s.z, s.life); continue; } const p = project(s.x, s.z, m.hint); m.hint = p.idx; const y = at(p.s).y, e = Math.min(1, (t - m.born) * 5); m.scale.setScalar(e); if (s.type === 'yarn') { m.position.set(s.x, y + .85 + Math.abs(Math.sin(t * 11)) * .35, s.z); m.rotation.set(t * 15, at(p.s).h, 0, 'YXZ'); if (R() < dt * 50) this.puff(s.x, y + .7, s.z, 0, .5, 0, .6, .5, '#ff7a98', { a: .6 }); } else if (s.type === 'burr') { const f = Math.min(1, (t - m.born) * 3); m.position.set(s.x, y + .02 + Math.sin(f * Math.PI) * 1.6, s.z); m.rotation.set(0, s.id * 2.4, Math.sin(t * 3 + s.id) * .05); m.scale.setScalar(e * 1.05); } else { m.position.set(s.x, y + .05, s.z); m.children.forEach((b, i) => b.scale.setScalar(b.k * (1 + Math.sin(t * 4 + i) * .12))); } }
    this.core.count = this.glass.count = 0;
    BOXES.forEach((b, i) => { const c = this.capSize[i], g = w.boxes[i] ? 0 : 1; this.capSize[i] += (g - c) * Math.min(1, dt * (g ? 7 : 22)); if (c > .6 && !g && this.capSize[i] < .6) for (let n = 0; n < 12; n++) this.puff(b.x, b.y + 1.5, b.z, (R() - .5) * 13, R() * 8, (R() - .5) * 13, .3, .5, ['#ff6f8d', '#6fdcff', '#ffd94a'][n % 3], { grav: 12 }); const e = this.capSize[i] * this.pickupScale(b, this.cam.position, 200);
      if (e < .01) return;
      o.position.set(b.x, b.y + 1.55 + Math.sin(t * 2.4 + i) * .16, b.z); o.rotation.set(-.17, b.h + Math.PI + Math.sin(t * 1.7 + i) * .26, Math.sin(t * 2.1 + i) * .14, 'YXZ'); o.scale.set(e, e * (1 + Math.sin(t * 4.8 + i) * .035), e); o.updateMatrix(); this.core.setMatrixAt(this.core.count++, o.matrix); this.glass.setMatrixAt(this.glass.count++, o.matrix); }); this.core.instanceMatrix.needsUpdate = this.glass.instanceMatrix.needsUpdate = true;
  }
  drawParticles(dt) {
    this.ps.forEach((p, i) => { const j = i * 4; if (p.life <= 0) { this.pa[j + 3] = 0; return; } p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = Math.max(0, p.life / p.max); this.pa.set([p.x, p.y, p.z, p.grow ? p.size * (1 + (1 - u) * p.grow) : p.size * (.35 + u * .65)], j); this.pc.set([p.c.r, p.c.g, p.c.b, p.a * (p.glow ? Math.min(1, u * 2) : u)], j); this.pv.set([p.vx, p.vy, p.vz, p.glow], j); });
    for (const k of ['iP', 'iC', 'iV']) this.pg.attributes[k].needsUpdate = true;
  }
  camera(k, dt, mode, w) {
    const c = this.cam, p = this.portrait, y = k.y, race = mode === 'race'; let S = this.camS, h = k.h, dist = p ? 13.75 : 10.65, up = p ? 6.95 : 4.95, side = 0, lookUp = p ? 1.16 : 1.62, fov = race ? 58 : 44;
    if (mode === 'demo') { h += 2.72 + Math.sin(this.time * .16) * .32; dist = p ? 18.5 : 10.5; up = p ? 3.4 : 2.6; lookUp = p ? -.85 : 1.6; side = p ? 0 : 3.1; }
    if (mode === 'end') { h += 2.6 + Math.sin(this.time * .5) * .7; dist = 7.6; up = 2.5; fov = 46; }
    if (race && w.t < -3) { const u = clamp((w.t + 6.5) / 3.3, 0, 1), e = u * u * (3 - 2 * u); h += (1 - e) * 3.5; dist += (1 - e) * 7 - Math.sin(u * 3.14) * 3; up += (1 - e) * 5 - Math.sin(u * 3.14) * 1.7; S = null; } // 출발 전 한 바퀴 훑기
    if (!S) S = this.camS = { h, y, back: 0, roll: 0, lx: 0, fov, k }; if (S.k !== k) { S.k = k; S.h = h; S.y = y; }
    const e = v => 1 - Math.exp(-v * dt), drift = race ? k.drift : 0;
    if (race && w.t > 0 && k.spin <= 0) { const a = at(k.s + 8 + k.v * .32), o = wrap(a.h - h); h += o * .39 * (1 - smooth(.92, 1.54, Math.abs(o))); } // 다음 커브가 미리 보이게 고개를 돌린다
    S.h = wrap(S.h + wrap(h - S.h) * e(race ? 5 : 2.4)); S.y += (y + k.alt * .53 - S.y) * e(k.alt > 0 ? 6 : 12); this.ch = S.h;
    // 부스트가 터지는 순간 카메라가 뒤로 밀렸다가 따라붙는다
    const boost = k.boost > 0 || k.big > 0; if (boost && !S.was && race) S.kick = 1; S.was = boost; S.kick = Math.max(0, (S.kick || 0) - dt * 1.5); S.back += ((race && boost ? .34 : 0) + S.kick * .72 + (k.big > 0 ? 3 : 0) - S.back) * e(8);
    S.roll += ((race ? k.steer * -.014 + drift * -.026 : 0) - S.roll) * e(5); S.lx += ((race ? k.steer * -.35 - drift * .6 : -side) - S.lx) * e(4); S.fov += (fov + (race ? clamp(k.v / 36, 0, 1) * 5 + (boost ? 5 : 0) + (k.turbo > 0 ? 3 : 0) + S.kick * 2 : 0) - S.fov) * e(boost ? 9 : 3.5);
    this.shake = Math.max(0, this.shake - dt); const sh = this.shake * .55 + (race && boost ? (k.turbo > 0 ? .04 : .022) : 0), D = dist + S.back, sn = Math.sin(S.h), cs = Math.cos(S.h), t = this.time;
    c.position.set(k.x - sn * D - cs * -S.lx * .7 + Math.sin(t * 61) * sh, Math.max(1, S.y + up + (k.big > 0 ? 1.6 : 0) + Math.sin(t * 53) * sh), k.z - cs * D + sn * -S.lx * .7);
    const f = race ? 8.4 : 0;
    const grade = race ? clamp((at(k.s + f).y - at(k.s - 5).y) / (f + 5), -.14, .14) : 0;
    S.grade = (S.grade ?? grade) + (grade - (S.grade ?? grade)) * e(6);
    c.position.y -= S.grade * D * .61;
    c.up.set(Math.sin(S.roll) * cs, Math.cos(S.roll), -Math.sin(S.roll) * sn); c.lookAt(k.x + sn * f - cs * -S.lx, S.y + lookUp + S.grade * f * .72, k.z + cs * f + sn * -S.lx); c.fov = S.fov + (p && race ? 6 : 0); c.updateProjectionMatrix();
  }
}
function paw(p) { for (const z of [-1, 1]) { p.add(ball, '#fff3c0', 0, 1.55, z * .83, .2, .16, .05); for (const [x, y] of [[-.22, 1.75], [-.08, 1.87], [.08, 1.87], [.22, 1.75]]) p.add(ball, '#fff3c0', x, y, z * .88, .07, .09, .04); } }
