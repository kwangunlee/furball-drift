// 화면 효과. 장면을 한 번 그림으로 받아서 빛 번짐, 속도 번짐, 색감을 입힌다
import * as T from '../vendor/three.min.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mat = (f, uniforms) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VS, fragmentShader: f });
const vec = (x, y, z) => ({ value: z === undefined ? new T.Vector2(x, y) : new T.Vector3(x, y, z) }), num = v => ({ value: v });
export class Post {
  constructor(r) {
    this.r = r; this.ok = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    this.cam = new T.PerspectiveCamera(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.quad);
    this.bright = mat('uniform sampler2D m;uniform vec2 p;uniform float cut;varying vec2 u;vec3 g(vec2 o){vec3 c=min(texture2D(m,u+o*p).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));return c*max(l-cut,0.)/max(l,.001);}void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}', { m: num(null), p: vec(0, 0), cut: num(1) });
    this.blur = mat('uniform sampler2D m;uniform vec2 p;varying vec2 u;void main(){vec3 c=texture2D(m,u).rgb*.227;c+=(texture2D(m,u+p*1.385).rgb+texture2D(m,u-p*1.385).rgb)*.316;c+=(texture2D(m,u+p*3.231).rgb+texture2D(m,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { m: num(null), p: vec(0, 0) });
    this.out = [6, 9, 12].map(n => mat(`uniform sampler2D m,a,b;uniform vec2 ctr,kart;uniform vec3 sun,lo,hi;uniform float asp,k,ab,con,sat,vig,bloom,flash,t;varying vec2 u;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
      void main(){vec2 d=u-ctr;float r=length(d*vec2(asp,1.)),w=k*smoothstep(.2,.95,r)*smoothstep(.12,.3,length((u-kart)*vec2(asp,1.15)));vec3 c=vec3(0.);
      if(w>.003){float j=h(gl_FragCoord.xy);vec3 q=vec3(0.);for(int i=0;i<${n};i++){float e=(float(i)+j)/${n}.;vec3 f=vec3(1.+ab*(1.-2.*e),1.,1.-ab*(1.-2.*e));c+=min(texture2D(m,u-d*w*e).rgb,vec3(6.))*f;q+=f;}c/=q;}else c=texture2D(m,u).rgb;
      c+=(texture2D(a,u).rgb*.55+texture2D(b,u).rgb*.75)*bloom;
      if(sun.z>.01){vec3 s=vec3(0.);for(int i=0;i<10;i++){float e=float(i)/10.;s+=texture2D(b,mix(u,sun.xy,e*.8)).rgb*(1.-e);}c+=s*.16*sun.z;}
      c*=1.+flash*(1.-r*.6);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 o=gl_FragColor.rgb;float l=dot(o,vec3(.3,.59,.11));o=mix(vec3(l),o,sat);o=mix(o,o*o*(3.-2.*o),con-1.+.25)*mix(lo,hi,smoothstep(.1,.8,l));o*=1.-vig*smoothstep(.45,1.25,r);gl_FragColor=vec4(o+(h(u*91.)-.5)/255.,1.);}`,
      { m: num(null), a: num(null), b: num(null), ctr: vec(.5, .5), kart: vec(.5, .3), sun: vec(0, 0, 0), lo: vec(1, 1, 1), hi: vec(1, 1, 1), asp: num(1), k: num(0), ab: num(0), con: num(1), sat: num(1), vig: num(0), bloom: num(0), flash: num(0), t: num(0) }));
  }
  size(w, h, samples) {
    const key = [w, h, samples].join(); if (this.key === key) return; this.key = key; this.free(); const rt = (d, o = {}) => new T.WebGLRenderTarget(Math.max(2, Math.ceil(w / d)), Math.max(2, Math.ceil(h / d)), { type: T.HalfFloatType, depthBuffer: false, ...o });
    this.main = rt(1, { depthBuffer: true, samples }); this.a = [rt(4), rt(4)]; this.b = [rt(14), rt(14)];
  }
  free() { [this.main, ...(this.a || []), ...(this.b || [])].forEach(t => t?.dispose()); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  soft([x, y], w) { const B = this.blur.uniforms; for (const [from, to, dx, dy] of [[x, y, 1, 0], [y, x, 0, 1]]) { B.m.value = from.texture; B.p.value.set(dx * w / x.width, dy * w / x.height); this.pass(this.blur, to); } }
  render(scene, cam, q, g, fx) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam);
    const B = this.bright.uniforms; B.m.value = this.main.texture; B.p.value.set(1 / this.main.width, 1 / this.main.height); B.cut.value = g.cut; this.pass(this.bright, this.a[0]); this.soft(this.a, 1);
    B.m.value = this.a[0].texture; B.p.value.set(1 / this.a[0].width, 1 / this.a[0].height); B.cut.value = 0; this.pass(this.bright, this.b[0]); this.soft(this.b, 1); this.soft(this.b, 1.6);
    const m = this.out[q - 1], U = m.uniforms; U.m.value = this.main.texture; U.a.value = this.a[0].texture; U.b.value = this.b[0].texture; U.asp.value = cam.aspect; U.lo.value.set(...g.lo); U.hi.value.set(...g.hi); for (const k of ['con', 'sat', 'vig', 'bloom']) U[k].value = g[k];
    U.k.value = fx.blur || 0; U.ab.value = fx.ab || 0; U.flash.value = fx.flash || 0; U.t.value = fx.t % 7; if (fx.ctr) U.ctr.value.set(...fx.ctr); if (fx.kart) U.kart.value.set(...fx.kart); U.sun.value.set(...(fx.sun || [0, 0, 0]));
    this.pass(m, null);
  }
}
