// 악기와 북. 소리 조각을 코드로 구워 두고(음원 파일 없음), 연주할 때는 빠르기만 바꿔 다시 튼다.
const SR = 32000, TAU = Math.PI * 2, SIN = new Float32Array(4097); for (let i = 0; i < 4097; i++) SIN[i] = Math.sin(i / 4096 * TAU);
const sn = p => { const x = (p - Math.floor(p)) * 4096, i = x | 0; return SIN[i] + (SIN[i + 1] - SIN[i]) * (x - i); };
let seed = 7; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 1073741823.5 - 1; };
const buf = s => new Float32Array(SR * s | 0);
// 두드리는 악기: [배음 비율, 크기, 줄어드는 시간]
const modal = (list, len, click = 0) => f => { const a = buf(len); for (const [r, g, d] of list) { if (f * r > SR * .45) continue; const k = Math.exp(-1 / (d * SR)); let e = g, p = 0; for (let i = 0; i < a.length; i++) { a[i] += SIN[p * 4096 | 0] * e; p += f * r / SR; if (p >= 1) p -= 1; e *= k; } } for (let i = 0; i < 90; i++) a[i] = a[i] * i / 90 + rnd() * click * (1 - i / 90); return a; };
// 부는 악기와 신시사이저: h는 배음 크기, soft는 배음이 차오르는 시간, vib는 떨림
const wave = ({ h, det = [0], soft = 0, vib = 0, air = 0, len = 1.5, sag = 0 }) => f => {
  const a = buf(len), n = h.length; for (const c of det) { let p = rnd() * .5 + .5; for (let i = 0; i < a.length; i++) { const t = i / SR, fr = f * 2 ** (c / 1200) * (1 + (t > .14 ? vib * Math.min(1, (t - .14) * 5) * sn(t * 5.6) : 0)); p += fr / SR; if (p >= 1) p -= 1; let y = 0; const b = soft ? 1 - Math.exp(-t / soft) : 1, dk = sag ? Math.exp(-t * sag) : 1; let g = 1; for (let k = 0; k < n && fr * (k + 1) < SR * .45; k++) { y += h[k] * g * SIN[(p * (k + 1) % 1) * 4096 | 0]; g *= .35 + .65 * b * dk; } a[i] += y / det.length; } }
  if (air) { let l = 0; for (let i = 0; i < a.length; i++) { l += (rnd() - l) * .35; a[i] += l * air * (1 + 3 * Math.exp(-i / SR * 30)); } } return a;
};
// 줄을 튕기는 악기
const string = ({ damp, len, bright, buzz = 0 }) => f => { const a = buf(len), N = SR / f + .5, n = Math.floor(N), fr = N - n, d = new Float32Array(n + 2); let l = 0, m = 0; for (let i = 0; i < d.length; i++) { l += (rnd() - l) * bright; d[i] = l; m += l; } m /= d.length; for (let i = 0; i < d.length; i++) d[i] -= m; const g = Math.exp(-6.9 / (f * damp)); let j = 0, y1 = 0; const L = n + 1; for (let i = 0; i < a.length; i++) { const x = d[(j + 1) % L] * fr + d[(j + 2) % L] * (1 - fr), y = (x + y1) * .5 * g; y1 = x; a[i] = d[j]; d[j] = y; j = (j + 1) % L; } if (buzz) for (let i = 0; i < a.length; i++) a[i] += Math.tanh(a[i] * 6) * buzz; return a; };
const MAKE = {
  whistle: wave({ h: [1, .07, .03], vib: .007, air: .035 }), flute: wave({ h: [1, .42, .16, .06, .02], vib: .005, air: .05, soft: .03 }),
  trumpet: wave({ h: [.7, .85, 1, .8, .62, .45, .32, .22, .15, .1], soft: .028, vib: .004 }), reed: wave({ h: [1, .55, .62, .3, .28, .14, .12, .07], det: [-7, 7], soft: .02 }), organ: wave({ h: [1, .8, .55, .4, .12, .22, .05, .12], len: .7 }),
  saw: wave({ h: Array.from({ length: 13 }, (_, k) => 1 / (k + 1) ** .95), det: [-11, 0, 11], soft: .012, sag: .7, vib: .003 }), pulse: wave({ h: Array.from({ length: 13 }, (_, k) => Math.sin(Math.PI * (k + 1) * .27) / (k + 1)), sag: 1.6, vib: .003 }),
  marimba: modal([[1, 1, .34], [3.93, .32, .09], [9.2, .1, .035]], .9, .12), steel: modal([[1, 1, .42], [2.003, .62, .34], [3.01, .3, .2], [4.02, .2, .13], [5.4, .08, .07]], 1.2, .06), glock: modal([[1, 1, .5], [2.76, .34, .2], [5.4, .16, .07]], 1.4, .08), box: modal([[1, 1, .55], [2, .3, .3], [3.01, .16, .16], [6.2, .1, .05]], 1.4, .1), piano: modal([[1, 1, .5], [2, .5, .32], [3, .28, .2], [4.01, .16, .13], [5.02, .1, .09], [7.03, .06, .05]], 1.2, .1),
  uke: string({ damp: .55, len: .8, bright: .55 }), oud: string({ damp: .8, len: 1, bright: .8, buzz: .12 }),
  bass: modal([[1, 1, .42], [2, .55, .24], [3, .26, .13], [4, .12, .08]], .9, .1), tuba: wave({ h: [1, .62, .3, .14, .06], soft: .02, len: .8, sag: 1.4 }), slap: modal([[1, 1, .36], [2, .7, .2], [3, .5, .12], [4, .36, .08], [5, .26, .06], [6, .2, .045], [7, .14, .035]], .8, .5), synbass: wave({ h: Array.from({ length: 9 }, (_, k) => 1 / (k + 1)), det: [-5, 5], len: .7, sag: 5 }),
};
const HOLD = new Set(['whistle', 'flute', 'trumpet', 'reed', 'organ', 'saw', 'pulse', 'tuba', 'synbass']); // 손을 떼면 멈추는 악기
const hit = (len, f) => () => { const a = buf(len), s = { l: 0, p: 0 }; for (let i = 0; i < a.length; i++) a[i] = f(i / SR, s); return a; };
const hiss = (s, k) => { const x = rnd(), h = x - s.l; s.l += (x - s.l) * k; return h; }; // 높은 쪽만 남긴 잡음
const metal = (fs, d, len, n) => hit(len, (t, s) => { let y = 0; for (const f of fs) y += sn(f * t); return (y / fs.length + hiss(s, .8) * n) * Math.exp(-t / d) * Math.min(1, t * 900); });
const DRUM = {
  k: hit(.32, (t, s) => { s.p += (46 + 130 * Math.exp(-t * 34)) / SR; return Math.tanh(sn(s.p) * 1.7) * Math.exp(-t * 11) + (t < .004 ? rnd() * .4 : 0); }),
  s: hit(.24, (t, s) => sn(t * 196) * .5 * Math.exp(-t * 26) + hiss(s, .35) * .85 * Math.exp(-t * 19)),
  c: hit(.26, (t, s) => { const b = t < .034 ? Math.exp(-(t % .0113) * 260) : Math.exp(-(t - .034) * 24); const x = rnd(); s.l += (x - s.l) * .42; s.p += (s.l - s.p) * .16; return (s.l - s.p) * b * 1.5; }),
  h: hit(.07, (t, s) => hiss(s, .85) * Math.exp(-t * 70)), o: hit(.26, (t, s) => hiss(s, .8) * Math.exp(-t * 15)), z: hit(.08, (t, s) => hiss(s, .6) * Math.min(1, t * 60) * Math.exp(-t * 48)),
  t: metal([5230, 6710, 7930, 9100], .05, .22, .8), j: metal([4180, 5270, 6640, 8110], .085, .35, .25), crash: hit(1.5, (t, s) => (hiss(s, .7) + sn(t * 5120) * .08 + sn(t * 7230) * .06) * Math.exp(-t * 3.4)),
  l: hit(.26, t => sn(t * 208 + .9 * (1 - Math.exp(-t * 40)) * .5) * Math.exp(-t * 15)), m: hit(.2, t => sn(t * 322 + .4 * (1 - Math.exp(-t * 50))) * Math.exp(-t * 21)), w: hit(.09, t => (sn(t * 1180) + sn(t * 1790) * .5) * Math.exp(-t * 62)), f: hit(.4, (t, s) => { s.p += (88 + 70 * Math.exp(-t * 22)) / SR; return Math.tanh(sn(s.p) * 1.5) * Math.exp(-t * 8.5); }),
};
// 섞는 자리: [크기, 왼쪽-오른쪽, 울림]
const MIX = { whistle: [.8, .06, .3], flute: [.85, .08, .3], trumpet: [.75, -.12, .22], reed: [.75, .3, .16], organ: [1.5, -.3, .12], saw: [.75, 0, .2], pulse: [.75, .25, .2], marimba: [1, .22, .16], steel: [.9, .16, .24], glock: [.7, -.34, .34], box: [.85, 0, .34], piano: [1.2, -.25, .12], uke: [1.35, -.24, .1], oud: [.9, .1, .16], bass: [1.1, 0, 0], tuba: [1.15, 0, .04], slap: [1, 0, 0], synbass: [1.1, 0, 0],
  k: [.8, 0, 0], s: [.72, .04, .12], c: [.72, -.06, .18], h: [.28, .3, 0], o: [.26, .3, .04], z: [.28, -.36, 0], t: [.36, .4, .08], j: [.36, -.4, .1], crash: [.34, .1, .1], l: [.5, .34, .06], m: [.42, -.34, .06], w: [.32, .45, .1], f: [.72, 0, .1] };

export class Band {
  constructor(ctx, out) {
    this.ctx = ctx; this.bank = new Map(); this.bus = new Map(); this.live = new Set(); this.lift = 0;
    this.in = ctx.createGain(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 3; c.attack.value = .006; c.release.value = .16; this.in.connect(c).connect(out);
    const hz = ctx.sampleRate, n = hz * .9 | 0, ir = ctx.createBuffer(2, n, hz); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += (rnd() - l) * .5; a[i] = i < 300 ? 0 : l * Math.exp(-i / hz * 6.5); } } // 작은 공연장 울림
    this.room = ctx.createConvolver(); this.room.buffer = ir; this.room.connect(this.in);
  }
  // 같은 조각을 다섯 음마다 하나씩만 굽는다. 북은 꼭대기, 악기는 들리는 크기로 맞춘다
  sample(id, m) { const base = DRUM[id] ? 0 : Math.round(m / 5) * 5, key = id + base; let s = this.bank.get(key); if (!s) { const a = DRUM[id] ? DRUM[id]() : MAKE[id](440 * 2 ** ((base - 69) / 12)); let p = 0; if (DRUM[id]) for (const v of a) p = Math.max(p, Math.abs(v)); else { const n = SR * .25 | 0; for (let i = 0; i < n; i++) p += a[i] * a[i]; p = Math.sqrt(p / n) / .22; let q = 0; for (const v of a) q = Math.max(q, Math.abs(v)); p = Math.max(p, q / 1.1); } const b = this.ctx.createBuffer(1, a.length, SR), d = b.getChannelData(0); for (let i = 0; i < a.length; i++) d[i] = a[i] / p * Math.min(1, (a.length - i) / 200); this.bank.set(key, s = [b, base]); } return s; }
  load(song) { for (const st of song.steps) for (const [id, m] of st) this.sample(id, m); }
  strip(id) { let g = this.bus.get(id); if (!g) { const [v, p, w] = MIX[id]; g = this.ctx.createGain(); g.gain.value = v; let e = g; if (this.ctx.createStereoPanner) { e = this.ctx.createStereoPanner(); e.pan.value = p; g.connect(e); } e.connect(this.in); if (w) { const s = this.ctx.createGain(); s.gain.value = w; e.connect(s).connect(this.room); } this.bus.set(id, g); } return g; }
  play([id, m, d, v, o], t, step) {
    const [b, base] = this.sample(id, m), c = this.ctx, s = c.createBufferSource(), g = c.createGain(), r = base ? 2 ** ((m - base + this.lift) / 12) : 1, len = b.duration / r; t += o; s.buffer = b; s.playbackRate.value = r;
    const hold = HOLD.has(id), end = hold ? Math.min(d * step, len - .05) : len; g.gain.setValueAtTime(hold ? 0 : v, t); if (hold) { g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setValueAtTime(v, t + Math.max(.013, end - .03)); g.gain.linearRampToValueAtTime(0, t + end + .04); }
    s.connect(g).connect(this.strip(id)); s.start(t); s.stop(t + (hold ? end + .05 : len)); this.live.add(s); s.onended = () => { this.live.delete(s); g.disconnect(); };
  }
  hush() { for (const s of this.live) try { s.stop(); } catch {} this.live.clear(); }
}
// 흔들 박자까지 넣은, 한 박 안에서의 위치
export const beatPos = (i, sw) => { const q = i % 4, h = .5 + sw; return [0, h / 2, h, (1 + h) / 2][q]; };
