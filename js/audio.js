// 소리는 전부 코드로 만든다 (음원 파일 없음). 곡도 이 게임용으로 새로 쓴 것.
import { arrange } from './songs.js';
import { Band, beatPos } from './band.js';
let ctx, master, music, engine, muted = false;
try { muted = localStorage.getItem('furball-mute') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(m) {
  muted = m; try { localStorage.setItem('furball-mute', m ? '1' : '0'); } catch {}
  if (master) master.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .03);
}
export function unlock() { // 화면을 처음 누를 때 불러야 소리가 난다
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = .38; music.connect(master); if (wanted) begin();
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export const wake = () => { if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); };
function note(f, t, d, type = 'triangle', vol = .2, to = f, out = master) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
}
let nbuf;
function noise(t, d, vol, freq, out = master) {
  if (!nbuf) { nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = nbuf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f).connect(g).connect(out); s.start(t, 0, d);
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
const SFX = {
  tap: t => note(620, t, .07, 'triangle', .2, 760),
  count: t => note(392, t, .22, 'square', .12),
  go: t => [523, 659, 784].forEach(f => note(f, t, .6, 'square', .08)),
  spark: (t, l) => note(500 + l * 260, t, .14, 'sawtooth', .09, 900 + l * 300),
  boost: t => { noise(t, .5, .5, 900); note(180, t, .45, 'sawtooth', .12, 620); },
  jump: t => note(260, t, .3, 'triangle', .25, 720),
  trick: t => [84, 88, 91, 96].forEach((m, i) => note(hz(m), t + i * .045, .16, 'triangle', .16)),
  pick: t => [72, 76, 79].forEach((m, i) => note(hz(m), t + i * .06, .14, 'triangle', .2)),
  ready: t => note(hz(86), t, .25, 'triangle', .22),
  throw: t => note(300, t, .22, 'sine', .3, 900),
  bell: t => [88, 93].forEach(m => note(hz(m), t, .8, 'sine', .15)),
  fluff: t => note(90, t, .8, 'sawtooth', .2, 480),
  // 아이템마다 쓰는 소리와 맞는 소리가 다르다
  spring: t => { note(170, t, .16, 'square', .1, 900); note(420, t + .1, .5, 'triangle', .24, 1500); for (let i = 0; i < 4; i++) note(700 - i * 90, t + .16 + i * .06, .07, 'sine', .12, 900 - i * 90); },
  magnet: t => { for (let i = 0; i < 5; i++) note(180 + i * 40, t + i * .07, .16, 'sawtooth', .07, 260 + i * 60); note(hz(83), t + .3, .3, 'triangle', .14); },
  rod: t => { noise(t, .22, .35, 2400); note(900, t, .22, 'sine', .2, 260); for (let i = 0; i < 9; i++) noise(t + .28 + i * .05, .03, .3, 3200); },
  nap: t => [76, 72, 69, 64].forEach((m, i) => note(hz(m), t + i * .17, .42, 'sine', .16)),
  fall: t => note(1500, t, 1.3, 'sine', .13, 190),
  stomp: (t, l = 1) => { const v = Math.max(.15, l); note(120, t, .5, 'sine', .7 * v, 34); noise(t, .35, .8 * v, 180); noise(t + .02, .2, .3 * v, 900); },
  hit_yarn: t => { for (let i = 0; i < 6; i++) note(760 - i * 90, t + i * .07, .1, 'square', .08, 560 - i * 70); noise(t, .2, .4, 700); },
  hit_soap: t => { for (let i = 0; i < 9; i++) note(500 + (i * 397) % 900, t + i * .045, .09, 'sine', .15, 900 + (i * 531) % 1100); },
  hit_burr: t => { noise(t, .06, .8, 2600); note(980, t, .12, 'square', .1, 420); note(860, t + .16, .1, 'square', .08, 380); },
  hit_fluff: t => { note(90, t, .3, 'sine', .5, 50); note(300, t + .05, .8, 'triangle', .2, 1300); },
  hit_paw: t => { note(110, t, .4, 'sine', .7, 32); noise(t, .3, .7, 260); note(240, t + .75, .22, 'square', .12, 980); },
  talk: (t, p = 440) => note(p, t, .055, 'triangle', .13, p * 1.18),
  star: (t, l = 0) => [79 + l * 3, 86 + l * 3].forEach((m, i) => note(hz(m), t + i * .07, .3, 'triangle', .22)),
  tick: t => note(1180, t, .05, 'square', .06),
  ring: t => [[84, 0], [91, .02], [96, .05], [84, .55], [91, .57], [96, .6]].forEach(([m, d]) => note(hz(m), t + d, 1.7, 'sine', .17)),
  out: t => { note(520, t, .5, 'triangle', .2, 130); noise(t + .1, .3, .3, 700); },
  hit_ram: t => { note(130, t, .25, 'sine', .6, 45); noise(t, .16, .7, 1500); note(620, t + .05, .3, 'square', .08, 240); },
  got: t => [79, 86].forEach((m, i) => note(hz(m), t + i * .08, .16, 'square', .07)),
  block: t => { note(hz(93), t, .6, 'sine', .22); note(hz(98), t + .02, .5, 'triangle', .1); noise(t, .08, .4, 4200); },
  warn: t => [0, .13].forEach(d => note(hz(88), t + d, .09, 'square', .08)),
  wear: t => [76, 81, 88].forEach((m, i) => note(hz(m), t + i * .05, .16, 'triangle', .16)),
  hit: t => { note(700, t, .7, 'square', .12, 110); noise(t, .25, .5, 500); },
  lap: t => [79, 84].forEach((m, i) => note(hz(m), t + i * .1, .25, 'square', .1)),
  coin: (t, l = 0) => { note(hz(88 + l), t, .07, 'square', .07); note(hz(93 + l), t + .06, .16, 'square', .07); },
  full: t => [81, 85, 88].forEach((m, i) => note(hz(m), t + i * .07, .2, 'triangle', .18)),
  rush: t => { noise(t, 1.1, .7, 600); noise(t, .6, .4, 2600); note(110, t, 1, 'sawtooth', .16, 880); note(220, t, .8, 'square', .06, 1320); },
  pass: t => note(hz(79), t, .12, 'triangle', .2, hz(86)),
  buy: t => [72, 76, 79, 84, 88].forEach((m, i) => note(hz(m), t + i * .07, .3, 'triangle', .18)),
  up: t => [76, 83].forEach((m, i) => note(hz(m), t + i * .08, .2, 'triangle', .2)),
  no: t => note(220, t, .18, 'square', .08, 150),
  cup: t => [[67, 0], [72, .14], [76, .28], [79, .42], [76, .6], [79, .74], [84, .9]].forEach(([m, d]) => { note(hz(m), t + d, .5, 'square', .09); note(hz(m - 12), t + d, .5, 'triangle', .14); }),
  end: t => [67, 72, 76, 79, 84].forEach((m, i) => note(hz(m), t + i * .12, .5, 'square', .09)),
};
export function sfx(n, x) { if (ctx?.state === 'running' && !muted) SFX[n]?.(ctx.currentTime, x); }

export function setEngine(on, v = 0, drifting = false) {
  if (!ctx) return;
  if (!engine) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(); o2.start(); noise(ctx.currentTime, .01, .001, 900);
    const w = ctx.createBufferSource(), wf = ctx.createBiquadFilter(), wg = ctx.createGain(); w.buffer = nbuf; w.loop = true; wf.type = 'bandpass'; wf.Q.value = .7; wg.gain.value = 0; w.connect(wf).connect(wg).connect(master); w.start(); engine = { o, o2, g, wf, wg };
  }
  const t = ctx.currentTime, f = 48 + v * 2.6 + (drifting ? 14 : 0);
  engine.o.frequency.setTargetAtTime(f, t, .05); engine.o2.frequency.setTargetAtTime(f * 1.5, t, .05);
  engine.g.gain.setTargetAtTime(on ? .09 : 0, t, .08); const u = Math.max(0, Math.min(1.4, (v - 14) / 28)); // 빠를수록 바람 소리가 커지고 높아진다
  engine.wf.frequency.setTargetAtTime(350 + u * 1100, t, .12); engine.wg.gain.setTargetAtTime(on ? u * u * .16 : 0, t, .15);
}
// --- 음악 ---
let band, song, wanted = null, timer, step = 0, next = 0, rate = 1;
const key = w => JSON.stringify(w);
// what: 'menu' | { track } | { cup, race, track }. go를 주면 전주가 끝나는 순간이 go초 뒤가 된다
export function startMusic(what, go = 0) {
  if (wanted && key(wanted) === key(what) && !go) return; stopMusic(); wanted = what; if (ctx) begin(go);
}
function begin(go = 0) {
  band ||= new Band(ctx, music); song = arrange(wanted); band.load(song); band.in.gain.value = song.vol; rate = 1; band.lift = 0; step = 0;
  const beat = 60 / song.bpm; next = ctx.currentTime + Math.max(.1, go - song.loop / 4 * beat); clearInterval(timer); timer = setInterval(tick, 60);
}
function tick() {
  if (ctx.state !== 'running') return; const beat = 60 / song.bpm / rate; if (next < ctx.currentTime - .02) next = ctx.currentTime + .05; // 화면이 잠깐 멈춰도 밀린 음을 한꺼번에 내지 않는다
  while (next < ctx.currentTime + .3) { const t = next + beatPos(step, song.swing) * beat, d = beat / 4; if (!muted) for (const e of song.steps[step]) band.play(e, t, d); step++; if (step % 4 === 0) next += beat; if (step >= song.steps.length) step = song.loop; }
}
// 마지막 바퀴: 빨라지고 조금 높아진다
export function hurry() { rate = 1.1; if (band) band.lift = 1; }
export function stopMusic() { clearInterval(timer); timer = null; wanted = null; band?.hush(); }
export const suspend = () => ctx?.suspend().catch(() => {});
