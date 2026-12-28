// 무늬도 전부 코드로 그린다 (이미지 파일 없음)
import * as T from '../vendor/three.min.js';
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; return t;
}
// 이어 붙여도 티가 안 나는 노이즈 (0~1)
export function noise(size, freq, oct, seed) {
  const out = new Float32Array(size * size); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++, freq *= 2, amp *= .5) {
    const r = rng(seed + o), g = Array.from({ length: freq * freq }, r); sum += amp;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size * freq, v = y / size * freq, i = u | 0, j = v | 0, s = (u - i) ** 2 * (3 - 2 * (u - i)), t = (v - j) ** 2 * (3 - 2 * (v - j)), i1 = (i + 1) % freq, j1 = (j + 1) % freq;
      const a = g[j * freq + i], b = g[j * freq + i1], c = g[j1 * freq + i], d = g[j1 * freq + i1];
      out[y * size + x] += amp * (a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t);
    }
  }
  return out.map(v => v / sum);
}
// RG = 물결 기울기, B = 큰 얼룩, A = 잔무늬
export function noiseTex() {
  const S = 256, a = noise(S, 8, 4, 1), b = noise(S, 4, 5, 9), c = noise(S, 32, 3, 5), d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, f = (X, Y) => a[(Y & 255) * S + (X & 255)];
    d.set([128 + (f(x + 1, y) - f(x - 1, y)) * 1400, 128 + (f(x, y + 1) - f(x, y - 1)) * 1400, b[i] * 255, c[i] * 255].map(v => Math.max(0, Math.min(255, v))), i * 4);
  }
  const t = new T.DataTexture(d, S, S); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const wrapDraw = (S, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
export const grassTex = () => tex(canvas(512, 512, (x, S) => {
  const r = rng(3); x.fillStyle = '#6da63a'; x.fillRect(0, 0, S, S); x.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const X = r() * S, Y = r() * S, a = r() * 6.3, l = 5 + r() * 11; x.strokeStyle = `hsl(${78 + r() * 26} ${45 + r() * 22}% ${27 + r() * 24 * (i / 5200 + .3)}%)`; x.lineWidth = 1 + r() * 1.8;
    const edge = X < 18 || Y < 18 || X > S - 18 || Y > S - 18, d = (ox, oy) => { x.beginPath(); x.moveTo(X + ox, Y + oy); x.lineTo(X + ox + Math.cos(a) * l, Y + oy + Math.sin(a) * l); x.stroke(); };
    edge ? wrapDraw(S, d) : d(0, 0);
  }
}));
// 가로 16m × 세로 16m
// 도로 무늬. 코스마다 재질이 다르고, 한 장이 도로 폭 전체와 앞뒤 16m를 덮는다
const ROAD = { // 바탕색, 얼룩 세기, 잔알 세기
  day: [[112, 108, 118], 26, 26], dusk: [[196, 166, 128], 34, 22], night: [[116, 106, 134], 22, 16], city: [[62, 60, 78], 16, 20], snow: [[178, 190, 208], 24, 12], jungle: [[142, 112, 78], 40, 26],
};
const slabs = (x, S, cols, w, h, gap, seed) => { const r = rng(seed); for (let j = 0; j < S / h; j++) for (let i = -1; i < S / w; i++) { const X = i * w + (j % 2) * w / 2, y = j * h; x.fillStyle = cols[r() * cols.length | 0]; x.globalAlpha = .3 + r() * .4; x.beginPath(); x.roundRect?.(X + gap, y + gap, w - gap * 2, h - gap * 2, 10); x.fill(); } x.globalAlpha = 1; };
const chevron = (x, X, y, w, h, t) => { x.beginPath(); x.moveTo(X - w, y + h); x.lineTo(X, y); x.lineTo(X + w, y + h); x.lineTo(X + w, y + h + t); x.lineTo(X, y + t); x.lineTo(X - w, y + h + t); x.closePath(); x.fill(); };
export const roadTex = (kind = 'day', lane = ['#fff6e2', '#ffd25e']) => tex(canvas(1024, 1024, (x, S) => {
  const [B, big, fine] = ROAD[kind], n = noise(256, 8, 4, 21), g = noise(256, 64, 2, 8), id = x.createImageData(S, S), r = rng(8), soft = kind === 'dusk' || kind === 'snow' || kind === 'jungle';
  for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) {
    const i = (Y >> 2) * 256 + (X >> 2), u = Math.abs(X / S - .5), rut = Math.exp(-(((u - .17) / .06) ** 2)) + Math.exp(-(((u - .33) / .05) ** 2)) * .6; let v = (n[i] - .5) * big * 1.6 + (g[i] - .5) * 18 + (r() - .5) * fine - rut * (soft ? 22 : 12);
    if (r() > .994) v += soft ? -26 : 34; const o = (Y * S + X) * 4, e = soft ? Math.max(0, u - .4) * 10 * (.5 + n[i]) : 0; // 흙길은 가장자리가 땅색으로 풀린다
    const E = kind === 'snow' ? [246, 250, 255] : kind === 'jungle' ? [96, 128, 62] : [226, 184, 124]; for (let c = 0; c < 3; c++) id.data[o + c] = (B[c] + v * (kind === 'snow' && c === 2 ? .6 : 1)) * (1 - Math.min(.85, e)) + E[c] * Math.min(.85, e); id.data[o + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  if (kind === 'night') slabs(x, S, ['#8d7fb8', '#6b6296', '#a493c9', '#5d5688'], 128, 64, 4, 3);
  if (kind === 'jungle') { slabs(x, S, ['#a89a78', '#8a8264', '#b9ab86', '#6f7d50'], 256, 128, 16, 5); }
  if (kind === 'dusk') { x.strokeStyle = '#a87a4a'; x.globalAlpha = .35; x.lineWidth = 5; for (let i = 0; i < 16; i++) { x.beginPath(); for (let X = 0; X <= S; X += 32) x.lineTo(X, i * 64 + 20 + Math.sin(X / S * 12.566 + i * 1.7) * 14); x.stroke(); } x.globalAlpha = 1; }
  if (kind === 'snow') { x.strokeStyle = '#e6f0ff'; x.globalAlpha = .22; x.lineWidth = 4; for (let X = 40; X < S; X += 22) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, S); x.stroke(); } x.globalAlpha = 1; }
  x.globalAlpha = soft ? .72 : .9; x.fillStyle = lane[0]; x.fillRect(30, 0, 18, S); x.fillRect(S - 48, 0, 18, S);
  // 차선 점선과 화살표가 촘촘히 지나가야 빠르게 느껴진다
  x.globalAlpha = soft ? .5 : .62; for (const X of [S * .35, S * .65]) for (let i = 0; i < 4; i++) x.fillRect(X - 6, i * 256 + 20, 12, 120);
  x.globalAlpha = soft ? .6 : .85; x.fillStyle = lane[1]; for (const y of [120, 632]) chevron(x, S / 2, y, 58, 130, 70);
  x.globalAlpha = 1; const [a, b, c] = B; for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${a},${b},${c},${r() * .1})`; const q = [38, S - 38, S / 2, S * .35, S * .65][i % 5], w = 2 + r() * 5; x.beginPath(); x.ellipse(q - (i % 5 === 2 ? 60 : 14) + r() * (i % 5 === 2 ? 120 : 28), r() * S, w, w * (1 + r() * 2), 0, 0, 7); x.fill(); } // 칠이 살짝 닳은 자국
}), { aniso: 16 });
// 밤 도시에서 스스로 빛나는 차선
export const roadGlow = lane => tex(canvas(256, 256, (x, S) => { x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = lane[0]; x.fillRect(7, 0, 5, S); x.fillRect(S - 12, 0, 5, S); x.globalAlpha = .5; for (const X of [S * .35, S * .65]) for (let i = 0; i < 4; i++) x.fillRect(X - 1.5, i * 64 + 5, 3, 30); x.globalAlpha = .8; x.fillStyle = lane[1]; for (const y of [30, 158]) chevron(x, S / 2, y, 14.5, 32, 17); }), { aniso: 16 });
// 세로 네온 간판
export const neonTex = (t, fg, bg = '#1a1430') => tex(canvas(128, 512, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 9; x.strokeRect(10, 10, W - 20, H - 20); const n = t.length, h = (H - 50) / n; x.fillStyle = '#fff'; x.shadowColor = fg; x.shadowBlur = 24; x.font = `${Math.min(84, h * .9)}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; [...t].forEach((c, i) => { x.fillText(c, W / 2, 25 + h * (i + .5)); x.fillText(c, W / 2, 25 + h * (i + .5)); }); }), { repeat: false });
export const knitTex = (a, b) => tex(canvas(256, 256, (x, S) => {
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    x.fillStyle = (j >> 2) % 2 ? a : b; x.fillRect(i * 16, j * 16, 16, 16); x.strokeStyle = 'rgba(40,10,40,.35)'; x.lineWidth = 2; x.fillStyle = 'rgba(255,255,255,.16)';
    for (const s of [-1, 1]) { x.save(); x.translate(i * 16 + 8 + s * 4, j * 16 + 8); x.rotate(s * -.5); x.beginPath(); x.ellipse(0, 0, 4.2, 9, 0, 0, 7); x.fill(); x.stroke(); x.restore(); }
  }
}));
export const leafTex = (hue, sat = 48, lit = 30) => tex(canvas(256, 256, (x, S) => {
  const r = rng(hue + 4); for (let i = 0; i < 120; i++) { // 둥글둥글한 잎
    const a = r() * 6.3, d = Math.sqrt(r()) * 100, l = 13 + r() * 8; x.save(); x.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d); x.rotate(a + (r() - .5) * 1.4);
    x.fillStyle = `hsl(${hue + (r() - .5) * 14} ${sat + r() * 8}% ${lit + 5 + i / 120 * 15 + r() * 4}%)`; x.beginPath(); x.moveTo(-l, 0); x.bezierCurveTo(-l * .5, -l * .82, l * .55, -l * .72, l, 0); x.bezierCurveTo(l * .55, l * .72, -l * .5, l * .82, -l, 0); x.fill(); x.restore();
  }
}), { repeat: false });
export const frondTex = () => tex(canvas(256, 128, (x, W, H) => {
  const r = rng(2); x.lineCap = 'round';
  for (let i = 0; i < 46; i++) for (const s of [-1, 1]) { const X = 6 + i * 5.2, l = 60 * Math.sin(Math.PI * Math.min(1, (i + 5) / 49)) ** .6; x.strokeStyle = `hsl(${92 + r() * 22} 48% ${27 + r() * 17}%)`; x.lineWidth = 5; x.beginPath(); x.moveTo(X, H / 2); x.quadraticCurveTo(X + 9, H / 2 + s * l * .6, X + 20, H / 2 + s * l); x.stroke(); }
  x.strokeStyle = '#a8b552'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W - 6, H / 2); x.stroke();
}), { repeat: false });
export const dotTex = () => tex(canvas(256, 128, (x) => { // 왼쪽 빛, 오른쪽 연기
  let g = x.createRadialGradient(64, 64, 0, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const r = rng(6); for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * 30, R = 15 + r() * 13, X = 192 + Math.cos(a) * d, Y = 64 + Math.sin(a) * d; g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); }
}), { repeat: false, srgb: false });
export const FONT = '"Furball Title", "Furball Text", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
export const signTex = (t, bg, fg, w = 512, h = 128) => tex(canvas(w, h, x => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = fg; x.font = `${h * .55}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h * .54, w - 60);
}), { repeat: false });
