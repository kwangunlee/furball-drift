// 악보와 편곡. 전부 이 게임용으로 새로 쓴 곡. 소리는 내지 않으므로 node에서 시험할 수 있다.
// 가락은 모두 다장조로 적고(한 마디 = 8칸 또는 16칸, '-' 이어짐, '.' 쉼) 악단이 조를 옮겨 연주한다.
const T = (chords, mel) => ({ chords: chords.split(' '), mel: mel.split('|').map(b => b.trim().split(/\s+/)) });
// 그랑프리 주제: a는 후렴, b는 사이 가락
export const THEMES = {
  fluff: { // 소풍 가는 길
    a: T('C Am F G C Am F,G C', 'g5 - e5 g5 - a5 g5 - | e5 - c5 e5 - - . g5 | a5 - f5 a5 - c6 a5 - | g5 - - - . g5 a5 b5 | c6 - g5 e5 - g5 c6 - | a5 - e5 c5 - e5 a5 - | f5 a5 c6 a5 g5 b5 d6 b5 | c6 - . g5 c6 - . .'),
    b: T('F G Em Am F G C G', 'a5 a5 . f5 a5 - c6 - | b5 b5 . g5 b5 - d6 - | g5 g5 . e5 g5 - b5 - | a5 - e5 - c5 - . . | f5 g5 a5 c6 - a5 f5 - | g5 a5 b5 d6 - b5 g5 - | e6 - d6 - c6 - g5 - | g5 . g5 . g5 a5 b5 .') },
  jingle: { // 방울 울리는 잔칫날
    a: T('C F,G C G,C Am Dm C,G C', '. g5 . g5 e5 g5 - c6 | - a5 - f5 g5 - - . | . g5 . g5 e5 g5 - c6 | - d6 - b5 c6 - - . | e6 - d6 c6 - a5 - c6 | d6 - c6 a5 - f5 - a5 | g5 - e5 g5 a5 b5 c6 d6 | e6 . e6 . g5 - . .'),
    b: T('F C F C Dm Em F G', 'c6 - a5 - f5 - a5 c6 | - g5 - e5 - - . . | c6 - a5 - f5 - a5 c6 | - e6 - c6 - - . . | f5 f5 a5 . d6 - a5 . | g5 g5 b5 . e6 - b5 . | a5 a5 c6 . f6 - c6 . | g5 - b5 - d6 - g6 -') },
  crown: { // 왕관을 향해
    a: T('C G Am F C G F,G C', 'c5 . c5 c5 g5 - - - . . e5 g5 c6 - - - | b5 - g5 - d5 - g5 - | c6 . c6 c6 e6 - - - . . d6 c6 b5 - a5 - | a5 - f5 a5 c6 - - . | e6 - d6 c6 - g5 c6 e6 | d6 - c6 b5 - g5 b5 d6 | c6 a5 f5 a5 d6 b5 g5 b5 | c6 - c6 . c6 - . .'),
    b: T('Am F C G Am F Dm G', 'a5 - - c6 b5 - a5 - | f5 - - a5 c6 - - . | g5 - - c6 e6 - d6 c6 | b5 - - d6 g5 - - . | a5 - c6 - e6 - c6 a5 | f6 - e6 - c6 - a5 - | d6 - f6 - a5 - d6 - | g5 a5 b5 c6 d6 - b5 -') },
};
// 코스마다 다른 가락. 순서는 트랙 번호와 같다
export const TUNES = [
  { // 햇살 섬
    a: T('C F G C C F G C', 'e5 g5 - g5 a5 g5 - e5 | f5 a5 - a5 c6 a5 - f5 | g5 b5 - b5 d6 b5 - g5 | e5 - g5 - c6 - . . | e6 - - c6 g5 - e5 g5 | a5 - - f5 a5 - c6 - | b5 g5 - d5 g5 - b5 d6 | c6 - c6 - . . . .'),
    b: T('Am Em F C Dm G C,Am F,G', 'a5 - e5 a5 - c6 b5 a5 | g5 - e5 - b5 - - . | a5 - f5 a5 - c6 d6 c6 | g5 - e5 - c5 - . . | d5 f5 a5 d6 - c6 a5 - | b5 - g5 - d5 - g5 - | e5 g5 c6 - e6 - c6 a5 | a5 - c6 - b5 - d6 -') },
  { // 노을 사막
    a: T('C Db C C C Db C C', 'c5 - e5 f5 g5 - f5 e5 | f5 - ab5 - f5 - db5 - | e5 - g5 ab5 g5 f5 e5 - | c5 - c5 . e5 - . . | g5 - ab5 g5 - f5 e5 - | f5 - ab5 f5 - e5 db5 - | e5 f5 e5 db5 c5 - e5 - | c5 - c6 . c6 - . .'),
    b: T('Fm C Fm C Db Ab Db G', 'ab5 - ab5 g5 f5 - ab5 - | g5 - e5 - c5 - . . | c6 - c6 bb5 ab5 - c6 - | g5 - - - . . . . | f5 ab5 db6 - c6 bb5 ab5 - | c6 - ab5 - eb5 - ab5 - | db6 - c6 - ab5 - f5 - | g5 . g5 . g5 - b5 -') },
  { // 달빛 축제
    a: T('C Am F G C Am F,G C', 'g5 a5 - g5 e5 - d5 e5 | a5 - g5 a5 - e5 - . | c5 d5 - e5 g5 - a5 - | g5 - d5 - g5 - . . | c6 - a5 g5 - e5 g5 a5 | c6 - d6 c6 - a5 e5 - | a5 - c6 a5 g5 - d5 g5 | c6 - g5 - c6 - . .'),
    b: T('F C F C Am Em F G', 'a5 c6 - a5 c6 - d6 - | e6 - d6 c6 - g5 - . | a5 c6 - a5 c6 - d6 - | g5 - e5 - c5 - . . | e5 a5 - c6 a5 - e5 - | g5 - e5 g5 - e5 d5 - | a5 - c6 - d6 - c6 a5 | g5 - a5 - d6 - - .') },
  { // 도심 질주
    a: T('Am F C G Am F C G', 'e5 . e5 g5 . a5 . g5 a5 - c6 - a5 - . . | c6 - a5 f5 a5 c6 a5 . | g5 . g5 a5 . c6 . a5 g5 - e5 - g5 - . . | b5 - a5 g5 - d5 g5 - | e5 . e5 g5 . a5 . c6 e6 - d6 - c6 - a5 - | c6 - d6 c6 - a5 f5 - | e5 - g5 c6 - g5 e6 - | d6 - b5 - g5 - - .'),
    b: T('F G Em Am F G C G', 'c6 - - a5 - - c6 - | d6 - - b5 - - d6 - | e6 - d6 b5 - g5 b5 - | c6 - - - a5 - . . | a5 c6 f6 - e6 d6 c6 - | b5 d6 g6 - f6 e6 d6 - | e6 - c6 - g5 - c6 - | b5 - c6 - d6 - - .') },
  { // 눈꽃 고개
    a: T('C G Am Em F C Dm G', 'e5 - g5 - c6 - g5 - | d5 - g5 - b5 - g5 - | c6 - e6 - a5 - c6 - | b5 - g5 - e5 - - . | a5 b5 c6 a5 f5 - a5 - | g5 a5 g5 e5 c5 - e5 - | f5 - a5 - d6 - c6 - | b5 - d6 - g5 - . .'),
    b: T('Am F C G F G C,Am Dm,G', 'c6 . c6 b5 a5 - e5 - | a5 . a5 g5 f5 - c5 - | g5 . g5 a5 g5 - e5 - | d5 - g5 - b5 - d6 - | c6 - a5 c6 f6 - c6 - | d6 - b5 d6 g6 - d6 - | e6 - g5 - c6 - a5 - | f5 a5 d6 - b5 g5 - .') },
  { // 수정 동굴 정글
    a: T('C C7 F C C C G C', 'c5 e5 g5 . a5 . g5 . | c5 e5 g5 . bb5 . a5 . | f5 a5 c6 . d6 . c6 . | g5 . e5 . c5 - . . | e5 g5 c6 . d6 . c6 . | g5 . eb5 e5 - c5 - . | g5 . b5 . d6 b5 g5 . | c6 . c6 . c6 - . .'),
    b: T('F C F C Ab Bb C G', 'a5 - a5 f5 - a5 c6 - | g5 - g5 e5 - g5 c6 - | a5 - a5 f5 - a5 c6 - | e6 - c6 - g5 - . . | c6 - ab5 c6 - eb6 c6 - | d6 - bb5 d6 - f6 d6 - | e6 - c6 - g5 - e5 - | d5 g5 b5 d6 g6 - . .') },
];
const MENU = {
  a: T('F G Em Am Dm G C C', 'a5 - c6 - a5 g5 f5 - | g5 - b5 - g5 - d5 - | g5 - b5 - g5 f5 e5 - | a5 - - - e5 - . . | f5 - a5 - d6 - a5 - | b5 - g5 - d5 - g5 - | e5 g5 c6 - g5 - e5 - | c5 - - - . . g5 .'),
  b: T('C F C G C F G C', 'e5 . g5 . c6 . g5 . | f5 . a5 . c6 . a5 . | e5 - g5 e5 c5 - e5 - | d5 - g5 - b5 - - . | e6 - c6 - g5 - c6 - | a5 - c6 a5 f5 - a5 - | b5 a5 g5 - d6 - b5 - | c6 - - - . . . .') };

// 악단. 북 악보는 16칸, x 세게 o 여리게. bass는 R 뿌리음 3 5 8 화음음 a 다음 화음으로 가는 음
// lead/double/harm: [악기, 크기, 옥타브]. comp: [악기, 악보, 크기, 가장 낮은 음]. arp: [악기, 화음음 순서, 크기, 낮은 음]
const BAND = {
  fluff: { bpm: 152, swing: .07, key: 0, lead: ['whistle', .50, 12], double: ['marimba', .36, 0], harm: ['reed', .21, 0], comp: ['uke', 'D...D.U...U.D.U.', .2, 60], arp: ['glock', '0...2...1...2...', .16, 84], bass: ['tuba', 'R.....5.R...5.a.', .56],
    drums: { k: 'x.......x.x.....', c: '....x.......x...', t: 'x.o.x.o.x.o.x.o.', w: '..x...x..x....x.', z: 'ooxoooxoooxoooxo' } },
  jingle: { bpm: 160, swing: 0, key: -2, lead: ['trumpet', .46, 0], double: ['steel', .30, 12], harm: ['trumpet', .21, 0], comp: ['organ', '..x...x...x...x.', .14, 58], arp: ['piano', '0..2..1.3..2..1.', .2, 65], bass: ['bass', 'R...3...5...8.a.', .56],
    drums: { k: 'x...x...x...x...', s: '....x.......x...', j: 'x.o.x.o.x.o.x.ox', h: '..x...x...x...x.', l: 'x.....x...x.....', m: '...x....x..x.xx.' } },
  crown: { bpm: 168, swing: 0, key: 2, lead: ['saw', .44, 0], double: ['trumpet', .28, 0], harm: ['trumpet', .21, 0], comp: ['piano', 'x..x..x.x..x..x.', .17, 57], arp: ['pulse', '0123210301232103', .1, 72], bass: ['synbass', 'R.8.R.8.R.8.5.a.', .56],
    drums: { k: 'x...x...x...x...', s: '....x..o.o..x...', c: '....x.......x...', o: '..x...x...x...x.', h: 'xoxoxoxoxoxoxoxo' } },
};
const SOLO = [
  { bpm: 146, swing: .03, key: 0, lead: ['steel', .50, 0], double: ['whistle', .30, 12], harm: ['steel', .23, 0], comp: ['uke', 'D..U..D...U.D.U.', .2, 60], arp: ['marimba', '0..1..2...1.2.1.', .22, 67], bass: ['bass', 'R.....5.R..5..a.', .56], drums: { k: 'x.....x.x.....x.', w: '...x..x....x..x.', z: 'xoxoxoxoxoxoxoxo', c: '....x.......x...', l: '..x.....x.x.....', m: '......xx......x.' } },
  { bpm: 150, vol: .9, swing: 0, key: 2, lead: ['oud', .56, 0], double: ['reed', .28, 0], harm: ['oud', .25, 0], comp: ['uke', 'D.UD..D.D.UD..U.', .2, 59], arp: ['pulse', '0.1.2.1.0.1.2.1.', .1, 74], bass: ['bass', 'R..R..5.R..R..a.', .56], drums: { k: 'x.....x.x.......', c: '....x..x....x.x.', t: 'x.xox.xox.xox.xo', l: 'x..x....x.......', m: '......x.....x.xx' } },
  { bpm: 142, swing: .09, key: 2, lead: ['flute', .50, 0], double: ['oud', .34, 0], harm: ['flute', .23, 0], comp: ['uke', '..D...D.U.D...D.', .2, 62], arp: ['glock', '0.....2.....1...', .16, 84], bass: ['tuba', 'R...5...R...5.a.', .56], drums: { f: 'x..x..x.x..x....', k: 'x.......x.......', j: 'x...o...x...o.o.', c: '....x.......x..x', w: 'x.xx.xx.x.xx.x..' } },
  { bpm: 134, swing: 0, key: 0, lead: ['saw', .44, 0], double: ['pulse', .24, 0], harm: ['saw', .20, 0], comp: ['piano', 'x..x..x...x..x..', .17, 60], arp: ['pulse', '0213021302130213', .1, 76], bass: ['slap', 'R..R..8.R.R..85a', .56], drums: { k: 'x...x...x...x..o', s: '....x.......x...', c: '....x.......x...', o: '..x...x...x...x.', h: 'xoxxxoxxxoxxxoxx' } },
  { bpm: 162, swing: .04, key: 3, lead: ['box', .56, 0], double: ['flute', .30, 0], harm: ['box', .25, 0], comp: ['reed', '....x.......x...', .12, 62], arp: ['glock', '0.1.2.1.0.1.2.1.', .16, 84], bass: ['tuba', 'R.......5.....a.', .56], drums: { k: 'x.......x.......', s: '....o.......o...', j: 'x.x.x.x.x.x.x.x.', w: '......x.......x.', z: '....x.......x...' } },
  { bpm: 154, vol: .74, swing: 0, key: -2, lead: ['marimba', .60, 0], double: ['flute', .30, 0], harm: ['marimba', .27, 0], comp: ['uke', '..D..U..D..U..D.', .2, 58], arp: ['marimba', '0..2..1..2..1.2.', .22, 60], bass: ['bass', 'R..R....5..R..a.', .56], drums: { k: 'x..x....x..x....', f: '......x.x.....xx', l: 'x.xx.x.xx.xx.x.x', m: '..x..x....x..xx.', z: 'xoxoxoxoxoxoxoxo', c: '....x.......x...' } },
];
const REST = { bpm: 122, vol: 1.2, swing: .13, key: 0, lead: ['whistle', .32, 12], double: ['uke', .30, 0], harm: ['reed', .21, 0], comp: ['uke', 'D...D.U...U.D...', .2, 60], arp: ['glock', '0.....2...1.....', .16, 84], bass: ['tuba', 'R.......5.......', .44], drums: { k: 'x.......o.......', z: 'o.x.o.x.o.x.o.x.', w: '....x.......x...' } };
export const LEADS = { fluff: [null, ['reed', .46, 0], ['steel', .50, 0]], jingle: [null, ['whistle', .50, 12], ['saw', .44, 0]], crown: [null, ['pulse', .40, 0], ['steel', .50, 0], ['whistle', .50, 12]] };

const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function pitch(s) { const m = /^([a-g])([sb]?)(\d)$/.exec(s); if (!m) throw new Error('음 이름이 이상해요: ' + s); return NOTE[m[1]] + (m[2] === 's' ? 1 : m[2] ? -1 : 0) + (+m[3] + 1) * 12; }
export function chord(s) { const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(s); if (!m) throw new Error('화음 이름이 이상해요: ' + s); const r = (NOTE[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] ? 11 : 0)) % 12; return [r, r + (m[3] ? 3 : 4), r + 7, ...(m[4] ? [r + 10] : [])]; }
const near = (pcs, lo) => pcs.map(p => lo + ((p - lo) % 12 + 12) % 12).sort((a, b) => a - b);
const SING = 1.65; // 가락은 반주보다 앞에
const FILLS = [{ s: '........x.x.xxxx' }, { f: '........x..x..x.', s: '..............xx' }, { s: '............x.x.', c: '........x.x.xxxx' }];

// 어떤 곡을 틀지: 'menu' | { track } | { cup, race, track }
export function arrange(what) {
  const gp = what.cup !== undefined, cupId = gp && ['fluff', 'jingle', 'crown'][what.cup], band = what === 'menu' ? REST : gp ? BAND[cupId] : SOLO[what.track] || SOLO[0], own = what === 'menu' ? MENU : TUNES[what.track] || TUNES[0], hook = gp ? THEMES[cupId] : own;
  const race = what.race || 0, up = gp ? [0, 2, -1, 3][race % 4] : 0, swap = gp && LEADS[cupId][race % LEADS[cupId].length], bpm = band.bpm + (gp ? race * 2 : 0);
  // [가락, 두 번째 악기, 화성, 조 올림, 잔잔함]
  const form = what === 'menu' ? [[own.a, 0, 0, 0], [own.b, 1, 0, 0], [own.a, 1, 1, 0], [own.b, 0, 1, 0]]
    : gp ? [[hook.a, 1, 0, 0], [own.a, 0, 0, 0], [hook.a, 1, 1, 0], [hook.b, 0, 1, 0], [own.b, 1, 0, 0], [hook.a, 1, 1, 2]]
      : [[own.a, 0, 0, 0], [own.a, 1, 1, 0], [own.b, 0, 1, 0], [own.a, 1, 1, 2]];
  const steps = [], put = (i, inst, m, d, v, o = 0) => { (steps[i] ||= []).push([inst, m, d, v, o]); };
  const drum = (at, id, pat, k = 1, from = 0, to = 16) => { for (let i = from; i < to; i++) if (pat[i] !== '.') put(at + i, id, 0, 1, (pat[i] === 'x' ? 1 : .5) * k); };
  const intro = what === 'menu' ? 0 : 2; let bar = 0;
  const backing = (ch, next, base, sec, first, tail, light) => { // 한 마디 반주
    const at = bar * 16, two = ch.split(',').map(chord), nx = chord(next.split(',')[0]), key = band.key + up + base, of = i => two[two.length > 1 && i >= 8 ? 1 : 0].map(p => p + key);
    for (let i = 0; i < 16; i++) {
      const c = band.comp[1][i], pcs = of(i), a = band.arp[1][i], b = band.bass[1][i];
      if (c !== '.') { const v = near(pcs.slice(0, 4), band.comp[3]); (c === 'U' ? v.reverse() : v).forEach((m, j) => put(at + i, band.comp[0], m, band.comp[0] === 'reed' || band.comp[0] === 'organ' ? 1.6 : 4, band.comp[2] * (c === 'U' ? .7 : 1), c === 'D' || c === 'U' ? j * .011 : 0)); }
      if (a !== '.' && !light) { const v = near(pcs.slice(0, 3), band.arp[3]); v.push(v[0] + 12); put(at + i, band.arp[0], v[+a], 2, band.arp[2]); }
      if (b !== '.') { const r = 34 + ((pcs[0] - 34) % 12 + 12) % 12, m = b === 'R' ? r : b === '8' ? r + 12 : b === '5' ? r + 7 : b === '3' ? r + pcs[1] - pcs[0] : 33 + ((nx[0] + key - 34) % 12 + 12) % 12; let L = 1; while (i + L < 16 && band.bass[1][i + L] === '.') L++; put(at + i, band.bass[0], m, Math.min(L, 6) * .85, band.bass[2] * (i % 8 ? .85 : 1)); }
    }
    const fill = tail && FILLS[sec % FILLS.length]; for (const [id, pat] of Object.entries(band.drums)) drum(at, id, pat, light && id !== 'z' && id !== 'j' ? .75 : 1, 0, fill && id !== 'k' && id !== 'j' ? 8 : 16);
    if (fill && what !== 'menu') for (const [id, pat] of Object.entries(fill)) drum(at, id, pat, .8); if (first && what !== 'menu') put(at, 'crash', 0, 1, .7);
    bar++;
  };
  for (let i = 0; i < intro; i++) backing(hook.a.chords[i ? 7 : 0], hook.a.chords[0], 0, 0, !i, i === intro - 1, true);
  form.forEach(([t, dbl, harm, lift], sec) => t.chords.forEach((ch, b) => {
    const at = bar * 16, grid = t.mel[b], w = 16 / grid.length, key = band.key + up + lift, two = ch.split(',').map(chord), lead = (sec % 2 === 0 && swap) || band.lead;
    backing(ch, t.chords[(b + 1) % 8], lift, sec, b === 0, b === 7, false);
    grid.forEach((s, i) => {
      if (s === '.' || s === '-') return; let L = 1; while (i + L < grid.length && grid[i + L] === '-') L++; let more = 0; if (i + L === grid.length && t.mel[b + 1]?.[0] === '-') { const g = t.mel[b + 1]; while (g[more] === '-') more++; more *= 16 / g.length; }
      const p = pitch(s), m = p + key, d = (L * w + more) * .92, v = i * w % 4 === 0 ? 1 : .86, pcs = two[two.length > 1 && i * w >= 8 ? 1 : 0].map(q => q % 12);
      put(at + i * w, lead[0], m + lead[2], d, lead[1] * v * SING); if (dbl && band.double) put(at + i * w, band.double[0], m + band.double[2], d, band.double[1] * v * SING);
      if (harm) { let q = p - 3; while (!pcs.includes(q % 12)) q--; put(at + i * w, band.harm[0], q + key + band.harm[2], d, band.harm[1] * v * SING); }
    });
  }));
  return { bpm, vol: band.vol || 1, swing: band.swing, steps: Array.from({ length: bar * 16 }, (_, i) => steps[i] || []), loop: intro * 16, form: form.length, lead: (swap || band.lead)[0] };
}
