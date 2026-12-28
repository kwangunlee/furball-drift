// 공기: 눈, 꽃잎, 비, 바람 줄기. 카메라를 따라다니는 상자 안에서 되풀이되고, 달리는 만큼 길게 늘어나서 속도가 보인다
import * as T from '../vendor/three.min.js';
export class Air {
  constructor(scene, n) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), s = new Float32Array(n * 4), c = this.c = new Float32Array(n * 3).fill(1); for (let i = 0; i < n * 4; i++) s[i] = Math.random();
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('sd', new T.InstancedBufferAttribute(s, 4)); g.setAttribute('co', new T.InstancedBufferAttribute(c, 3)); g.instanceCount = n; this.n = n; this.g = g;
    this.off = new T.Vector3(); this.u = { cam: { value: new T.Vector3() }, off: { value: this.off }, rv: { value: new T.Vector3() }, B: { value: 40 }, size: { value: .1 }, a: { value: 1 }, sh: { value: .02 }, glow: { value: 0 }, t: { value: 0 } };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute vec4 sd;attribute vec3 co;uniform vec3 cam,off,rv;uniform float B,size,sh,a,t,glow;varying vec2 u;varying vec4 c;
      void main(){u=uv;vec3 r=(fract(sd.xyz+(off-cam)/B)-.5)*B;r.xz+=vec2(sin(t*1.3+sd.w*40.),cos(t*1.1+sd.w*31.))*.5;vec4 A=viewMatrix*vec4(cam+r,1.),Z=viewMatrix*vec4(cam+r-rv*sh,1.);A.z=min(A.z,-.4);Z.z=min(Z.z,-.4);
      vec2 d=Z.xy/-Z.z-A.xy/-A.z;d=length(d)>.0005?normalize(d):vec2(0.,1.);float w=size*(.6+sd.w*.9);vec3 p=mix(A.xyz,Z.xyz,uv.y);p.xy+=vec2(d.y,-d.x)*(uv.x-.5)*w+d*(uv.y-.5)*w;
      float e=max(abs(r.x),max(abs(r.y),abs(r.z)))/B;c=vec4(co*(1.+glow),a*smoothstep(1.5,6.,-A.z)*(1.-smoothstep(.36,.5,e))*mix(1.,.5+.5*sin(t*3.+sd.w*50.),min(glow,1.)));gl_Position=projectionMatrix*vec4(p,1.);}`,
      fragmentShader: 'varying vec2 u;varying vec4 c;void main(){vec2 q=abs(u-.5)*2.;float a=c.a*(1.-smoothstep(.35,1.,q.x))*(1.-smoothstep(.55,1.,q.y));if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  paint(cols) { const k = cols.map(c => new T.Color(c)); for (let i = 0; i < this.n; i++) k[i % k.length].toArray(this.c, i * 3); this.g.attributes.co.needsUpdate = true; }
  // wind, vel: 바람과 내 속도(초속 m)
  update(dt, cam, wind, vel, o) {
    const u = this.u; this.off.x += wind[0] * dt; this.off.y += wind[1] * dt; this.off.z += wind[2] * dt; u.t.value += dt; u.cam.value.copy(cam); u.rv.value.set(wind[0] - vel[0], wind[1] - vel[1], wind[2] - vel[2]);
    for (const k of ['B', 'size', 'a', 'sh', 'glow']) if (o[k] !== undefined) u[k].value = o[k]; this.g.instanceCount = Math.floor(this.n * (o.part ?? 1)); this.mesh.visible = u.a.value > .01;
  }
}
// 바퀴 뒤에 남는 빛의 띠
const K = 22;
export class Trails {
  constructor(scene, n) {
    this.n = n; const V = n * K * 2, g = this.g = new T.BufferGeometry(), id = []; this.p = new Float32Array(V * 3); this.k = new Float32Array(V * 4); for (let j = 0; j < n; j++) for (let i = 0; i < K - 1; i++) { const a = (j * K + i) * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('co', new T.BufferAttribute(this.k, 4).setUsage(T.DynamicDrawUsage)); g.setIndex(id); this.list = Array.from({ length: n }, () => []);
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 co;varying vec4 c;void main(){c=co;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 c;void main(){gl_FragColor=vec4(c.rgb*c.a*.8,1.);}' })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.mesh = m;
  }
  add(j, x, y, z, nx, nz, w, col) { const L = this.list[j]; L.unshift({ x, y, z, nx: nx * w, nz: nz * w, l: 1, c: col }); if (L.length > K) L.pop(); }
  clear() { this.list.forEach(L => { L.length = 0; }); }
  update(dt) {
    this.list.forEach((L, j) => { for (const q of L) q.l -= dt * 3.4; while (L.length && L.at(-1).l <= 0) L.pop(); const E = L.at(-1); for (let i = 0; i < K; i++) { const q = L[i] || E, a = (j * K + i) * 2; if (!q) { this.k.fill(0, a * 4, a * 4 + 8); continue; } const s = q.l * .7 + .3; this.p.set([q.x - q.nx * s, q.y, q.z - q.nz * s, q.x + q.nx * s, q.y, q.z + q.nz * s], a * 3); const e = L[i] ? q.l * q.l * (i ? 1 : .4) : 0; this.k.set([q.c.r, q.c.g, q.c.b, e, q.c.r, q.c.g, q.c.b, e], a * 4); } });
    this.g.attributes.position.needsUpdate = this.g.attributes.co.needsUpdate = true;
  }
}
