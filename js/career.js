// 대회, 토큰, 차고, 미션. 화면 코드에 의존하지 않아 node에서 시험할 수 있다.
// 토큰은 달려서만 얻는다. 돈으로 사거나 뽑기로 얻는 길은 없다.
import { CHARS } from './cast.js';
import { STAGES, CHAPTERS, COUNT, STAR, CHESTS, newStory, cleanStory, chapterStars, count } from './story.js';
import { cleanLook, cleanName, itemOf, PLAIN, lookKey } from './wear.js';
export const STATS = [['top', '최고 속도'], ['acc', '가속'], ['turn', '핸들링'], ['drift', '드리프트']];
export const KARTS = [
  { id: 'mitt', name: '솜방망이', note: '무난하고 다루기 쉬워요', price: 0, base: { top: 5, acc: 5, turn: 5, drift: 5 } },
  { id: 'box', name: '골판지 상자', note: '가벼워서 금방 빨라져요', price: 0, base: { top: 4, acc: 8, turn: 5, drift: 4 } },
  { id: 'slipper', name: '털슬리퍼', note: '모퉁이를 착 붙어 돌아요', price: 0, base: { top: 4, acc: 5, turn: 8, drift: 5 } },
  { id: 'can', name: '통조림 로켓', note: '직선에서는 최고', price: 1800, base: { top: 9, acc: 5, turn: 5, drift: 5 } },
  { id: 'basket', name: '뜨개 바구니', note: '드리프트 불꽃이 빨리 차요', price: 2600, base: { top: 6, acc: 6, turn: 6, drift: 9 } },
  { id: 'bell', name: '황금 방울', note: '모든 면에서 뛰어난 꿈의 카트', price: 4500, base: { top: 9, acc: 8, turn: 7, drift: 8 } },
];
export const FREE = KARTS.map((k, i) => i).filter(i => !KARTS[i].price); // 처음부터 고를 수 있는 카트
export const MAXUP = 5, UPCOST = [60, 120, 200, 300, 450];
// race: [트랙 번호, 거울]
export const CUPS = [
  { id: 'fluff', name: '솜털컵', note: '섬, 눈길, 도심', level: 1, pace: .885, prize: [400, 250, 150], races: [[0, 0], [4, 0], [3, 0]], ai: [0, 0, 1] },
  { id: 'jingle', name: '방울컵', note: '사막, 정글, 밤 축제', level: 1, pace: .9, prize: [700, 450, 250], races: [[1, 0], [5, 0], [2, 0]], ai: [0, 1, 2, 3] },
  { id: 'crown', name: '왕관컵', note: '네 경기, 가장 빠른 상대', level: 2, pace: .9, prize: [1200, 750, 400], races: [[3, 1], [1, 1], [4, 1], [5, 1]], ai: [2, 3, 4, 5] },
];
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1], PAY = [90, 70, 55, 45, 35, 30, 25, 20];
export const MISSIONS = [
  { id: 'coin40', text: '토큰 40개 줍기', key: 'coins', goal: 40, pay: 80 },
  { id: 'trick5', text: '점프 묘기 5번 부리기', key: 'trick', goal: 5, pay: 80 },
  { id: 'drift15', text: '드리프트 부스트 15번', key: 'drift', goal: 15, pay: 100 },
  { id: 'rush4', text: '전력 질주 4번 쓰기', key: 'rush', goal: 4, pay: 100 },
  { id: 'podium2', text: '3위 안에 2번 들기', key: 'podium', goal: 2, pay: 120 },
  { id: 'draft4', text: '앞 카트 바람 4번 타기', key: 'draft', goal: 4, pay: 100 },
  { id: 'chain3', text: '한 판에서 연속 부스트 ×3', key: 'chain', goal: 3, pay: 150, best: true },
  { id: 'race5', text: '다섯 판 완주하기', key: 'race', goal: 5, pay: 120 },
  { id: 'pass20', text: '20번 추월하기', key: 'pass', goal: 20, pay: 120 },
  { id: 'coin150', text: '토큰 150개 줍기', key: 'coins', goal: 150, pay: 200 },
  { id: 'win2', text: '2번 우승하기', key: 'win', goal: 2, pay: 200 },
  { id: 'trick15', text: '점프 묘기 15번 부리기', key: 'trick', goal: 15, pay: 180 },
];
const int = (v, a, b, d = a) => Number.isFinite(+v) && v !== null && v !== '' ? Math.max(a, Math.min(b, Math.floor(+v))) : d;
export const fresh = () => ({ v: 1, token: 0, kart: 0, own: [...FREE], up: KARTS.map(() => [0, 0, 0, 0]), cups: CUPS.map(() => 0), best: {}, missions: [0, 1, 2].map(m => ({ m, n: 0 })), nextM: 3, races: 0, gp: null, wear: [], looks: {}, names: {}, story: newStory() }); // wear: 산 꾸미기, looks와 names: 캐릭터 id마다
// 저장이 깨졌거나 예전 형식이어도 쓸 수 있는 부분은 살린다
export function restore(text) {
  const s = fresh(); let o; try { o = JSON.parse(text); } catch {} if (!o || typeof o !== 'object') return s;
  s.story = cleanStory(o.story); s.token = int(o.token, 0, 9999999); s.races = int(o.races, 0, 1e9);
  if (!o.looks && Array.isArray(o.own)) s.token += (o.own.includes(1) ? 500 : 0) + (o.own.includes(2) ? 1100 : 0); // 예전에 토큰을 주고 산 카트가 무료가 되어 돌려준다
  if (Array.isArray(o.own)) s.own = [...new Set([...FREE, ...o.own.filter(i => Number.isInteger(i) && KARTS[i])])];
  s.kart = s.own.includes(o.kart) ? o.kart : 0;
  s.up = s.up.map((u, i) => u.map((_, j) => int(o.up?.[i]?.[j], 0, MAXUP)));
  s.cups = s.cups.map((_, i) => int(o.cups?.[i], 0, 3));
  for (const [k, t] of Object.entries(o.best && typeof o.best === 'object' ? o.best : {})) if (/^\d-[01]$/.test(k) && t > 5 && t < 3600) s.best[k] = +t;
  if (Array.isArray(o.missions) && o.missions.length === 3 && o.missions.every(x => MISSIONS[x?.m]) && new Set(o.missions.map(x => x.m)).size === 3) s.missions = o.missions.map(x => ({ m: x.m, n: int(x.n, 0, 1e6) }));
  s.nextM = int(o.nextM, 0, 1e9, 3);
  if (Array.isArray(o.wear)) s.wear = [...new Set(o.wear)].filter(id => itemOf(id)?.price > 0);
  for (const c of CHARS) { const l = o.looks?.[c.id], n = cleanName(o.names?.[c.id]); if (l) { const k = cleanLook(l); for (const f of ['hat', 'face', 'back']) if (!hasWear(s, k[f])) k[f] = ''; if (lookKey(k) !== lookKey(PLAIN)) s.looks[c.id] = k; } if (n && n !== c.name) s.names[c.id] = n; }
  const g = o.gp; if (g && CUPS[g.cup] && int(g.race, 0, 99) < CUPS[g.cup].races.length && Array.isArray(g.field) && g.field.length === 8 && g.field.every(f => Number.isInteger(f.char) && CHARS[f.char] && KARTS[f.kart]) && new Set(g.field.map(f => f.char)).size === 8 && g.field.filter(f => f.me).length === 1) s.gp = { cup: g.cup, race: int(g.race, 0, 9), field: g.field.map(f => ({ char: f.char, kart: f.kart, me: !!f.me, seed: int(f.seed, 0, 1e6), pts: int(f.pts, 0, 999), last: int(f.last, 0, 99) })) };
  return s;
}
// 막대에 보이는 값(0~12)과 실제 배율
export const stat = (s, k, key) => KARTS[k].base[key] + (s.up[k]?.[STATS.findIndex(x => x[0] === key)] || 0) * .6;
const RATE = { top: .011, acc: .06, turn: .018, drift: .05 };
export const perf = (s, k = s.kart) => Object.fromEntries(STATS.map(([key]) => [key, +(1 + (stat(s, k, key) - 4) * RATE[key]).toFixed(4)]));
export const cost = (s, k, j) => UPCOST[s.up[k][j]] ?? 0;
export function buy(s, k) { const K = KARTS[k]; if (!K || s.own.includes(k) || s.token < K.price) return false; s.token -= K.price; s.own.push(k); s.kart = k; return true; }
export function upgrade(s, k, j) { const c = cost(s, k, j); if (!s.own.includes(k) || !c || s.token < c) return false; s.token -= c; s.up[k][j]++; return true; }
// 꾸미기: 무료이거나 산 것만 입는다
export const hasWear = (s, id) => { const w = id && itemOf(id); return !id || w?.price === 0 || (w?.from ? s.story.at >= w.from * 5 : s.wear.includes(id)); };
export const charOpen = (s, i) => !!CHARS[i] && s.story.at >= (CHARS[i].from || 0);
export const openChars = s => CHARS.map((_, i) => i).filter(i => charOpen(s, i));
export function buyWear(s, id) { const w = itemOf(id); if (!w || w.from || hasWear(s, id) || s.token < w.price) return false; s.token -= w.price; s.wear.push(id); return true; }
export const lookOf = (s, char) => s.looks[CHARS[char].id] || PLAIN;
export const nameOf = (s, char) => s.names[CHARS[char].id] || CHARS[char].name;
export function putOn(s, char, slot, v) { const l = cleanLook({ ...lookOf(s, char), [slot]: v }); if (typeof v === 'string' && !hasWear(s, v)) return false; s.looks[CHARS[char].id] = l; if (lookKey(l) === lookKey(PLAIN)) delete s.looks[CHARS[char].id]; return true; }
export function rename(s, char, text) { const n = cleanName(text), c = CHARS[char]; if (n && n !== c.name) s.names[c.id] = n; else delete s.names[c.id]; return nameOf(s, char); }
export const cupOpen = (s, c) => c === 0 || s.cups[c - 1] > 0;
export function startCup(s, c, char, rnd = Math.random) {
  if (!cupOpen(s, c)) return false; const ai = CUPS[c].ai, rest = openChars(s).map(i => [rnd(), i]).filter(([, i]) => i !== char).sort((a, b) => a[0] - b[0]).slice(0, 7);
  s.gp = { cup: c, race: 0, field: [{ char, kart: s.kart, me: true, seed: 0, pts: 0, last: 0 }, ...rest.map(([, i], n) => ({ char: i, kart: ai[n % ai.length], me: false, seed: Math.floor(rnd() * 1e6), pts: 0, last: 0 }))] }; return true;
}
// 이번 판에서 한 일을 미션에 더한다
function chores(s, d, rows, done) {
  s.missions = s.missions.map(x => {
    const M = MISSIONS[x.m], n = Math.min(M.goal, M.best ? Math.max(x.n, d[M.key] || 0) : x.n + (d[M.key] || 0)); if (n < M.goal) return { m: x.m, n };
    done.push(M); rows.push([M.text, M.pay]); let m; do m = s.nextM++ % MISSIONS.length; while (s.missions.some(o => o.m === m)); return { m, n: 0 };
  });
}
// 스토리 한 화가 끝났을 때. stars는 이번에 얻은 별(1 으뜸 목표, 2와 4 덤 목표)
export function finishStage(s, i, { stars, did, rank = 8 }) {
  const S = s.story, st = STAGES[i], ok = !!(stars & 1), first = ok && i === S.at, rows = [], done = [], got = { stars, fresh: 0, first, ok, chest: 0, gift: '', friend: -1, kart: -1, chapter: false };
  if (ok) { if (first) { S.at++; rows.push([`${i % 5 + 1}화 성공`, st.pay]); } else rows.push(['다시 성공', 40]); got.fresh = stars & ~S.stars[i]; S.stars[i] |= stars; if (got.fresh) rows.push([`새로 모은 별 ${count(got.fresh)}개`, count(got.fresh) * STAR]); if (first || i === S.at) S.fails = 0; } else if (i === S.at) S.fails++;
  if (did.coins) rows.push(['주운 토큰', did.coins]); const flair = did.trick * 3 + did.rush * 5 + did.pass * 2; if (flair) rows.push(['멋진 주행', flair]);
  const n = chapterStars(S, st.ch); while (S.chest[st.ch] < 3 && n >= CHESTS[S.chest[st.ch]][0]) { const [need, pay] = CHESTS[S.chest[st.ch]++]; rows.push([`별 ${need}개 상자`, pay]); got.chest++; }
  if (first && i % 5 === 4) { got.chapter = true; got.gift = CHAPTERS[st.ch].gift; got.friend = CHARS.findIndex(c => c.from === S.at); }
  if (first && S.at === COUNT) { if (s.own.includes(5)) rows.push(['끝까지 달린 상', 1500]); else { s.own.push(5); got.kart = 5; } }
  chores(s, { ...did, race: 1, podium: +(ok && rank <= 3), win: +(ok && rank === 1) }, rows, done); s.races++; const total = rows.reduce((a, r) => a + r[1], 0); s.token += total; return { ...got, rows, total, done };
}
// 한 판이 끝났을 때. did는 sim의 이번 판 기록, order는 순위대로 늘어놓은 캐릭터 번호
export function finish(s, { rank, time, did, level = 1, track = 0, mirror = false, gp = false, order = [] }) {
  const mul = gp ? 1 + s.gp.cup * .35 : [.7, 1, 1.3][level], rows = [[`${rank}위 상금`, Math.round(PAY[rank - 1] * mul)], ['주운 토큰', did.coins]], done = [], key = `${track}-${+mirror}`;
  const flair = did.trick * 3 + did.rush * 5 + did.pass * 2; if (flair) rows.push(['멋진 주행', flair]);
  const record = time > 5 && (!s.best[key] || time < s.best[key]) ? { old: s.best[key] || 0, now: time } : null; if (record) { s.best[key] = +time.toFixed(2); if (record.old) rows.push(['신기록', 50]); }
  chores(s, { ...did, race: 1, podium: +(rank <= 3), win: +(rank === 1) }, rows, done);
  s.races++; let cup = null;
  if (gp) {
    order.forEach((c, i) => { const f = s.gp.field.find(f => f.char === c); f.last = POINTS[i]; f.pts += POINTS[i]; });
    s.gp.race++; if (s.gp.race >= CUPS[s.gp.cup].races.length) cup = closeCup(s);
  }
  const total = rows.reduce((a, r) => a + r[1], 0); s.token += total; return { rows, total, done, record, cup };
}
export const table = g => [...g.field].sort((a, b) => b.pts - a.pts || b.last - a.last || b.me - a.me);
function closeCup(s) {
  const g = s.gp, list = table(g), rank = list.findIndex(f => f.me) + 1, prize = CUPS[g.cup].prize[rank - 1] || 60, medal = Math.max(0, 4 - rank), was = s.cups[g.cup];
  const opened = medal && !was && CUPS[g.cup + 1] ? g.cup + 1 : 0; s.cups[g.cup] = Math.max(was, medal); s.token += prize; s.gp = null;
  return { cup: g.cup, list, rank, prize, medal, opened };
}
