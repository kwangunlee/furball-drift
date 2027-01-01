import { World, chargeLevel } from './sim.js';
import { track, wrap, at, TRACKS } from './track.js';
import * as C from './career.js';
import { WEAR, SLOTS, COLORS, cleanLook, cleanName, lookKey, itemOf, rivalLook, NICE, PLAIN } from './wear.js';
import { CHARS, BASE } from './cast.js';
import { Tale } from './tale.js';
import { STAGES, COUNT, CHAPTERS, chapterAt } from './story.js';
import { View } from './view.js';
import * as A from './audio.js';
import * as Net from './net.js';

const $ = id => document.getElementById(id), body = document.body;
const store = { get: (k, d) => { try { return localStorage.getItem('furball-' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('furball-' + k, v); } catch {} } };
// 새로 지은 이름에는 화면 문구에 없는 글자가 많아서, 그때만 큰 글꼴을 더 불러온다
let more; const fontFor = names => names.some(n => n && !NICE.includes(n) && !CHARS.some(c => c.name === n)) ? more ||= import('../vendor/names.js').then(m => Promise.all(m.default.flatMap(([family, weights, data, range]) => { const b = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer; return weights.map(weight => new FontFace(family, b, { weight, unicodeRange: range }).load().then(f => document.fonts.add(f))); }))).catch(() => { more = null; }) : null;
// 간판과 번호판은 그림으로 굳기 때문에 글꼴이 준비된 다음에 만든다
await Promise.race([Promise.all(['400 40px "Furball Title"', '600 18px "Furball Text"', '800 18px "Furball Text"'].map(f => document.fonts.load(f, '털1'))).catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
const view = new View($('view'));
let me = CHARS[+store.get('char', 0)] ? +store.get('char', 0) : 0, level = [0, 1, 2].includes(+store.get('level', 1)) ? +store.get('level', 1) : 1;
let last = performance.now(), world, focus = 0, mode = 'demo', state = 'menu', paused = false;
let S = C.restore(store.get('save', '')); if (!C.charOpen(S, me)) me = 0; await Promise.race([fontFor([C.nameOf(S, me)]), new Promise(r => setTimeout(r, 3000))]); let pick = { n: Math.min(TRACKS.length - 1, Math.max(0, +store.get('track', 0) || 0)), m: store.get('mirror') === '1' }, aid = [0, 1, 2].includes(+store.get('help', 2)) ? +store.get('help', 2) : 2;
let race = { gp: false, level: 1 }, shop = 0, busy = false, gid = 0, settledPay = null;
const persist = () => store.set('save', JSON.stringify(S));
let room = null, guest = null, lobby = [], myId = 0, useCount = 0, sendT = 0, seen = null, resultsAt = 0;
const fmt = t => { const cs = Math.round(t * 100); return `${Math.floor(cs / 6000)}:${(cs % 6000 / 100).toFixed(2).padStart(5, '0')}`; };

// --- 아이템 그림 ---
const svg = s => `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`;
const COIN = svg('<circle cx="24" cy="24" r="20" fill="#ffc21f" stroke="#d9820b" stroke-width="4"/><g fill="#d9820b"><ellipse cx="24" cy="29" rx="8" ry="6"/><circle cx="14" cy="21" r="3"/><circle cx="20" cy="15" r="3"/><circle cx="28" cy="15" r="3"/><circle cx="34" cy="21" r="3"/></g>');
const CUP = c => svg(`<path d="M14 13L11 4l9 5h8l9-5-3 9v9a10 10 0 0 1-20 0z" fill="${c}"/><path d="M13 15H7c0 8 3 11 8 11M35 15h6c0 8-3 11-8 11" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M21 31h6v6h7v6H14v-6h7z" fill="${c}"/><circle cx="24" cy="20" r="4" fill="#3b234055"/>`), MEDAL = ['#8b6f8e', '#d98a4e', '#cfd6e2', '#ffc93c'];
const num = n => n.toLocaleString('ko-KR');
const ICON = {
  tuna: svg('<ellipse cx="24" cy="33" rx="18" ry="8" fill="#c23b52"/><path d="M6 21v12h36V21z" fill="#ef6a6f"/><ellipse cx="24" cy="21" rx="18" ry="8" fill="#fff4e0"/><path d="M13 21c5-6 13-5 17 0l5-3v6l-5-3c-4 5-12 6-17 0z" fill="#3c9fb0"/><circle cx="18" cy="20" r="1.4" fill="#fff"/>'),
  yarn: svg('<circle cx="23" cy="23" r="17" fill="#ef5d7f"/><path d="M8 17c10-4 21-2 30 6M7 26c9-5 20-4 28 4M14 9c9 3 17 12 18 28M23 6c8 5 14 13 16 22M35 36c4 5 8 3 9 0" fill="none" stroke="#ffd0db" stroke-width="2.6" stroke-linecap="round"/>'),
  soap: svg('<g fill="#9fe6f7" stroke="#3c9fb0" stroke-width="2"><circle cx="18" cy="28" r="13"/><circle cx="35" cy="18" r="8"/><circle cx="35" cy="35" r="6"/></g><path d="M11 25c1-4 3-6 6-7M31 16c1-2 2-2 3-3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  bell: svg('<path d="M12 9h24" stroke="#e5484d" stroke-width="7" stroke-linecap="round"/><circle cx="24" cy="27" r="15" fill="#ffc93c"/><path d="M9 26h30" stroke="#b97a12" stroke-width="3"/><circle cx="24" cy="32" r="3.5" fill="#6b4310"/><path d="M24 35v7" stroke="#6b4310" stroke-width="3"/><path d="M15 20c2-3 4-4 7-5" stroke="#fff4c4" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  cans: svg('<g stroke="#c23b52" stroke-width="1.6"><path d="M15 6h18v13H15z" fill="#ef6a6f"/><path d="M4 26h18v14H4zM26 26h18v14H26z" fill="#ef6a6f"/></g><g fill="#fff4e0" stroke="#c23b52" stroke-width="1.6"><ellipse cx="24" cy="7" rx="9" ry="4"/><ellipse cx="13" cy="26" rx="9" ry="4"/><ellipse cx="35" cy="26" rx="9" ry="4"/></g><g fill="#3c9fb0"><ellipse cx="24" cy="14.5" rx="4.5" ry="2"/><ellipse cx="13" cy="35" rx="4.5" ry="2"/><ellipse cx="35" cy="35" rx="4.5" ry="2"/></g>'),
  burr: svg('<path d="M24 4l3 6 6-4 0 7 7-1-3 6 7 2-5 5 5 5-7 2 2 7-7-1-1 7-6-4-1 6-6-5-6 4 0-7-7 0 3-6-6-3 5-5-4-6 7-1-2-7 7 2 1-7z" fill="#8fa03c"/><path d="M13 26c0-9 6-13 11-13s11 4 11 13-5 11-11 11-11-3-11-11z" fill="#8a4620"/><path d="M14 30c5 3 15 3 20 0-1 5-5 7-10 7s-9-2-10-7z" fill="#e2b98a"/><path d="M19 20c1-2 3-3 5-3" stroke="#e8b88a" stroke-width="2.6" fill="none" stroke-linecap="round"/>'),
  spring: svg('<path d="M12 41h24" stroke="#3b2340" stroke-width="6" stroke-linecap="round"/><path d="M14 36c8 3 20 0 20-4s-20-2-20-6 20-2 20-6-20-2-20-6 12-4 20-2" fill="none" stroke="#22a4ec" stroke-width="4.6" stroke-linecap="round"/><path d="M24 2l7 8H17z" fill="#ff7a1a"/>'),
  magnet: svg('<path d="M9 8h10v17a5 5 0 0 0 10 0V8h10v17a15 15 0 0 1-30 0z" fill="#e8354a"/><path d="M9 8h10v8H9zM29 8h10v8H29z" fill="#eef1f8"/><path d="M12 27c1 5 4 8 8 9" stroke="#ff9aa6" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M5 4l3 3M43 4l-3 3M24 3v6" stroke="#ffc21f" stroke-width="3" stroke-linecap="round"/>'),
  rod: svg('<path d="M6 43L33 7" stroke="#b9773f" stroke-width="5" stroke-linecap="round"/><path d="M33 7c9 2 9 10 6 17" fill="none" stroke="#3b2340" stroke-width="2"/><path d="M38 23c-7 3-10 10-7 17 6-3 9-9 7-17z" fill="#35c4d8"/><path d="M38 23c-2 8 0 14 6 18 3-7 0-14-6-18z" fill="#ff6f91"/><circle cx="38.5" cy="24" r="3.6" fill="#ffc93c"/>'),
  nap: svg('<path d="M12 38a9 9 0 0 1-1-18 12 12 0 0 1 22-3 10.5 10.5 0 0 1 3 21z" fill="#b9a6f5"/><path d="M12 38a9 9 0 0 1-6-14c2 8 14 10 34 10a10 10 0 0 1-5 4z" fill="#9a84e6"/><path d="M17 23h9l-9 9h9M32 6h8l-8 8h8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  paw: svg('<path d="M10 0h28v17H10z" fill="#f7a64a"/><path d="M10 4h9M29 4h9M10 11h7M31 11h7" stroke="#d97a24" stroke-width="3"/><path d="M5 28c0-9 8-14 19-14s19 5 19 14-7 14-19 14S5 37 5 28z" fill="#fff3e0"/><ellipse cx="24" cy="33" rx="9" ry="6" fill="#ff8fa8"/><g fill="#ff8fa8"><circle cx="11.5" cy="29" r="3.3"/><circle cx="18.5" cy="22.5" r="3.5"/><circle cx="29.5" cy="22.5" r="3.5"/><circle cx="36.5" cy="29" r="3.3"/></g>'),
  fluff: svg('<path d="M24 3l4 7 7-4 1 8 8 1-4 7 5 6-7 4 1 8-8-1-3 7-6-5-7 4-2-7-8-1 3-8-5-5 7-5-1-8 8 1z" fill="#a47bd6"/><circle cx="24" cy="24" r="11" fill="#d9c2f2"/><circle cx="20" cy="23" r="2" fill="#3b2340"/><circle cx="28" cy="23" r="2" fill="#3b2340"/><path d="M21 28c2 2 4 2 6 0" stroke="#3b2340" stroke-width="2" fill="none"/>'),
};
const ITEM_NAME = { tuna: '참치캔', cans: '참치캔 세 개', yarn: '털실공', soap: '비눗방울', burr: '밤송이', bell: '방울 방패', spring: '통통 스프링', magnet: '자석 목걸이', rod: '깃털 낚싯대', nap: '졸음 구름', paw: '고양이 왕발', fluff: '털폭풍' };
$('help-items').innerHTML = Object.entries({ tuna: '순간 가속', cans: '짧은 가속을 세 번', spring: '높이 뛰어 공격을 피하고 묘기까지', magnet: '멀리 있는 토큰을 끌어와요', bell: '공격을 한 번 막아요', yarn: '앞 카트를 쫓아가서 둘둘 감아요', soap: '뒤에 깔면 밟은 카트가 둥둥 떠요', burr: '밤송이 세 개를 뒤에 뿌려요', rod: '앞 카트에 걸고 당겨서 앞질러요', nap: '앞선 셋이 꾸벅꾸벅 느려져요', paw: '1위 머리 위로 쿵! 부스트나 점프로 피해요', fluff: '거대한 털공이 되어 튕겨 내요' }).map(([k, d]) => `<li>${ICON[k]}<span><b>${ITEM_NAME[k]}</b>${d}</span></li>`).join('');

// --- 메뉴 ---
const faces = new Map(), face = (i, look = PLAIN) => { const k = i + '|' + lookKey(look); if (!faces.has(k)) { if (faces.size > 90) for (const q of faces.keys()) if (!q.endsWith('|' + lookKey(PLAIN))) { faces.delete(q); break; } faces.set(k, view.portraits(i, 0, look)); } return faces.get(k); }; // 얼굴 사진은 처음 필요할 때, 또는 메뉴에서 쉬는 동안 하나씩 찍는다
const gridOf = [], mugOf = i => { const l = C.lookOf(S, i), k = lookKey(l), src = face(i, l); if (gridOf[i] !== k) { gridOf[i] = k; $('chars').children[i].firstElementChild.src = src; } return src; };
function warmFaces() { const i = CHARS.findIndex((_, i) => gridOf[i] !== lookKey(C.lookOf(S, i))); if (i < 0) return false; mugOf(i); return true; }
const mine = () => ({ char: me, kart: S.kart, look: C.lookOf(S, me), name: C.nameOf(S, me) }), label = k => k.name || CHARS[k.char].name; // 내 차림과 카트에 붙은 이름
$('chars').innerHTML = CHARS.map((c, i) => `<button type="button" id="char-${c.id}" data-i="${i}"><img alt=""><b></b></button>`).join('');
function paintWho() { [...$('chars').children].forEach((b, i) => { const c = CHARS[i], open = C.charOpen(S, i); b.setAttribute('aria-pressed', i === me); b.classList.toggle('lock', !open); b.lastChild.textContent = open ? c.kind : `이야기 ${c.from / 5}장`; b.setAttribute('aria-label', open ? `${c.name}, ${c.kind}` : `잠긴 친구, 이야기 ${c.from / 5}장을 끝내면 만나요`); }); const c = CHARS[me], n = C.nameOf(S, me); $('who-name').textContent = n; $('who-say').textContent = `“${c.say}”`; $('pick-open').innerHTML = `<img src="${mugOf(me)}" alt=""><span><b${n.length > 5 ? ' class="long"' : ''}>${n}</b><small>${c.kind}, ${C.KARTS[S.kart].name}</small></span>`; $('name-form').hidden = true; $('who-row').hidden = false; document.querySelectorAll('.mycar').forEach(e => { e.innerHTML = `<img src="${mugOf(me)}" alt=""><span>내 카트 <b>${C.KARTS[S.kart].name}</b></span><em>바꾸기</em>`; }); }
const SCREENS = ['home', 'tale', 'tale-end', 'cast', 'cups', 'quick', 'garage', 'dress', 'code', 'lobby', 'results', 'ceremony', 'help'];
function wallet() { document.querySelectorAll('.wallet').forEach(e => { e.innerHTML = COIN + `<b>${num(S.token)}</b>`; }); }
const AID = [['많이', '커브를 저절로 따라가요. 미는 쪽으로 바로 움직여요.'], ['조금', '방향은 내가 잡고, 커브에서 손을 보태 줘요.'], ['직접', '거의 스스로 운전해요. 커브에서 아주 조금만 거들어요.']];
function paintAid() { document.querySelectorAll('.aid').forEach(e => { e.innerHTML = `<b>조종 도우미</b><div class="row seg" role="group" aria-label="조종 도우미">${AID.map(([t], i) => `<button type="button" data-aid="${2 - i}" aria-pressed="${aid === 2 - i}">${t}</button>`).join('')}</div><small>${AID[2 - aid][1]}</small>`; }); }
function setAid(v) { aid = v; store.set('help', v); paintAid(); if (state === 'race' && world.karts[focus]?.ctrl === 'local') world.karts[focus].help = v; }
function paintMenu() {
  paintWho();
  document.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.level === level));
  $('mute').setAttribute('aria-pressed', A.isMuted()); $('mute').textContent = A.isMuted() ? '소리 켜기' : '소리 끄기';
  { const at = S.story.at, s = STAGES[Math.min(at, COUNT - 1)]; $('tale-open').innerHTML = `이야기<small>${at >= COUNT ? '끝까지 달렸어요. 남은 별을 모아 봐요' : `${s.ch + 1}장 ${CHAPTERS[s.ch].name} ${s.i + 1}화, ${s.name}`}</small>`; }
  $('gp').innerHTML = S.gp ? `그랑프리<small>${C.CUPS[S.gp.cup].name} 이어하기</small>` : '그랑프리<small>컵 모으기</small>';
  $('missions').innerHTML = S.missions.map(x => { const M = C.MISSIONS[x.m]; return `<li><span>${M.text}</span><em>${COIN}${M.pay}</em><i style="--p:${x.n / M.goal * 100}%"></i><small>${x.n} / ${M.goal}</small></li>`; }).join('');
  wallet();
}
const trackMap = n => { const p = TRACKS[n].pts.map(([x, , z]) => [50 - x * .27, 50 - z * .29]), L = p.length, q = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; return 'M' + q(p[L - 1], p[0]) + p.map((a, i) => `Q${a.map(v => v.toFixed(1))} ${q(a, p[(i + 1) % L])}`).join('') + 'z'; };
const trackSvg = (n, mirror) => `<svg viewBox="0 0 100 100" aria-hidden="true"${mirror ? ' style="scale:-1 1"' : ''}><path d="${trackMap(n)}" fill="none" stroke="#3b2340" stroke-width="11"/><path d="${trackMap(n)}" fill="none" stroke="#fff4e0" stroke-width="5.5"/></svg>`;
function paintTracks() { // 한 판 달리기와 대기실에서 같이 쓴다
  document.querySelectorAll('.tracks').forEach(box => { box.innerHTML = TRACKS.map((t, n) => { const b = S.best[`${n}-${+pick.m}`]; return `<button type="button" class="t-${t.theme}" data-n="${n}" aria-pressed="${n === pick.n}" ${guest ? 'disabled' : ''}>${trackSvg(n, pick.m)}<b>${t.name}</b><small>${b ? '최고 ' + fmt(b) : t.note}</small></button>`; }).join(''); });
  document.querySelectorAll('.mirror').forEach(b => { b.setAttribute('aria-pressed', pick.m); b.textContent = pick.m ? '거울 트랙 켜짐' : '거울 트랙 꺼짐'; b.disabled = !!guest; });
}
function paintCups() {
  $('cup-list').innerHTML = C.CUPS.map((c, i) => { const open = C.cupOpen(S, i), on = S.gp?.cup === i; return `<li><button type="button" id="cup-${c.id}" data-cup="${i}" ${open ? '' : 'disabled'}>${CUP(open ? MEDAL[S.cups[i]] : '#c9b7a4')}<span><b>${c.name}</b><small>${open ? c.note : `${C.CUPS[i - 1].name}에서 3위 안에 들면 열려요`}</small></span><span class="maps">${c.races.map(([n, r]) => trackSvg(n, r)).join('')}</span><em>${COIN}${num(c.prize[0])}</em>${on ? `<strong>${S.gp.race + 1}/${c.races.length} 경기 · ${S.gp.field.find(f => f.me).pts}점</strong>` : ''}</button></li>`; }).join('');
  $('cup-note').textContent = S.gp ? `${C.CUPS[S.gp.cup].name}이 진행 중이에요. 다른 컵을 고르면 처음부터 새로 시작해요.` : '순위 점수를 모아 가장 높은 친구가 우승해요.';
  wallet();
}
function show(id) { for (const p of SCREENS) $(p).hidden = p !== id; body.dataset.state = state; if (id) $(id).scrollTop = 0; view.aim = id === 'tale-end' ? .5 : null; }
const say = m => { $('toast').textContent = m; $('toast').hidden = !m; clearTimeout(say.t); if (m) say.t = setTimeout(() => { $('toast').hidden = true; }, 5000); };
function demo() {
  body.classList.remove('fast', 'rush'); resultsAt = 0; view.ceremony = null; tale.stop();
  state = 'menu'; mode = 'demo'; paused = false; A.startMusic('menu'); A.setEngine(false);
  world = new World({ roster: Array.from({ length: 8 }, (_, i) => i === 4 ? { ...mine(), ctrl: 'ai' } : { char: (Math.min(me, BASE - 1) + (i - 4) * 5 + BASE * 2) % BASE, kart: i % 6, ctrl: 'ai', look: rivalLook((me + i) % BASE, i) }), level: 1 }); world.t = 0; focus = 4; view.setWorld(world);
}
function home(msg) { leaveNet(); demo(); show('home'); paintMenu(); if (msg) say(msg); }
function leaveNet() { room?.close(); guest?.close(); room = guest = null; lobby = []; $('pause').hidden = true; }

// --- 레이스 시작 ---
// 빈자리를 AI로 채운다. 같이 할 때는 사람끼리 성능이 같아야 하므로 perf를 넣지 않는다
const aiPerf = kart => C.perf(C.fresh(), kart);
function fill(people, lv) {
  const used = new Set(people.map(p => p.char)), rest = C.openChars(S).filter(i => !used.has(i)).sort(() => Math.random() - .5);
  return [...people.map(p => ({ ...p, human: true })), ...rest.slice(0, 8 - people.length).map(char => { const kart = Math.floor(Math.random() * (lv * 2 + 2)); return { char, kart, perf: aiPerf(kart), look: rivalLook(char, Math.random() * 1e4 | 0) }; })];
}
const frames = n => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); });
const TIPS = ['불꽃이 분홍색이 될 때까지 드리프트하면 부스트가 가장 길어요.', '앞 카트 바로 뒤에 붙으면 바람을 타고 빨라져요.', '토큰을 줍고 드리프트하면 질주 게이지가 차요.', '점프대에서 드리프트를 누르면 묘기를 부려요.', '방울 방패는 1위일 때 아껴 두면 좋아요.', '출발 숫자 1에 맞춰 드리프트를 누르고 있으면 먼저 튀어나가요.', '커브에서 드리프트만 눌러도 길을 따라 미끄러져요.'], GIMMICK = { dusk: '바람이 부는 길에서는 저절로 빨라져요.', snow: '얼음길에서 드리프트하면 불꽃이 훨씬 빨리 커져요.', jungle: '빨간 버섯을 밟으면 아주 높이 날아요. 묘기를 부릴 기회예요!', city: '화살표 발판이 가장 많은 코스예요. 이어 밟아 보세요.' };
// 트랙이 바뀌면 새로 만드는 동안 안내를 보여준다
async function begin(roster, lv, { n = track.n, m = track.mirror, pace, gp = false, plan = null } = {}) {
  if (busy) return; busy = true; state = 'race'; A.unlock(); A.setEngine(false);
  if (n !== track.n || !!m !== track.mirror) {
    $('load-name').textContent = TRACKS[n].name + (m ? ' (거울)' : ''); $('load-map').innerHTML = trackSvg(n, m); $('load-tip').textContent = GIMMICK[TRACKS[n].theme] || TIPS[Math.random() * TIPS.length | 0]; $('load').hidden = false; A.stopMusic(); await frames(2);
    try { view.setTrack(n, m); } catch (e) { console.error(e); busy = false; $('load').hidden = true; return home('트랙을 만들지 못했어요. 다시 해 주세요.'); }
  }
  const f = fontFor(roster.map(r => r.name)); if (f) await Promise.race([f, new Promise(r => setTimeout(r, 2500))]);
  busy = false; if (state !== 'race') { $('load').hidden = true; if (state === 'menu') demo(); return; } // 만드는 사이에 연결이 끊긴 경우
  race = { gp, level: lv, plan }; tale.stop(); slowT = 0; world = new World({ roster: roster.map(r => ({ ...r, ctrl: r.human && r.id === myId ? 'local' : guest || r.human ? 'remote' : 'ai' })), auth: !guest, level: lv, pace, laps: plan?.laps, rule: plan?.rule }); const ready = plan?.st.boss ? 6.8 : 4; if (plan) world.t = -ready; // 맞대결은 소개할 틈을 더 준다
  focus = world.karts.findIndex(k => k.ctrl === 'local'); world.karts[focus].help = aid; if (guest) world.hold = true;
  if (room) { const w = world; w.hold = true; setTimeout(() => { w.hold = false; }, 12000); }
  const tags = {}; world.karts.forEach(k => { if (k.human && k.i !== focus || k.role === 'run' || (plan?.st.mode === 'duel' && k.i !== focus)) tags[k.i] = label(k); });
  drawMap(); view.setWorld(world, tags);
  if (plan?.first && !S.story.fails) { state = 'talk'; mode = 'talk'; show(null); $('pause').hidden = $('toast').hidden = true; A.startMusic('menu'); const said = tale.talk(plan.st.before); view.draw(world, focus, 0, mode); $('load').hidden = true; await said; if (state !== 'talk') return; state = 'race'; view.setWorld(world, tags); }
  view.ceremony = null; mode = 'race'; paused = false; useCount = 0; seen = null; effects.paw = null; resultsAt = 0; settledPay = null; count = 9; lastHud = {}; shownV = 0; input.drift = false; input.touch = 0; input.keys.clear(); $('feed').textContent = '';
  show(null); $('pause').hidden = true; $('toast').hidden = true; banner(plan ? plan.st.boss ? '' : plan.st.name : gp ? `${C.CUPS[S.gp.cup].name} ${S.gp.race + 1}/${C.CUPS[S.gp.cup].races.length}` : TRACKS[n].name, '', 2.6); if (plan) tale.start(plan, world, focus);
  A.startMusic(gp ? { cup: S.gp.cup, race: S.gp.race, track: n } : plan?.st.boss ? { cup: plan.st.ch % 3, race: 2, track: n } : { track: n }, ready);
  last = performance.now(); view.draw(world, focus, 0, mode); $('load').hidden = true;
  navigator.wakeLock?.request('screen').catch(() => {});
}
const solo = () => { myId = 0; begin(fill([{ id: 0, ...mine(), perf: C.perf(S) }], level), level, pick); };
function gpRace() {
  const g = S.gp, c = C.CUPS[g.cup], [n, m] = c.races[g.race]; myId = 0;
  begin(g.field.map(f => f.me ? { ...mine(), char: f.char, look: C.lookOf(S, f.char), name: C.nameOf(S, f.char), id: 0, human: true, perf: C.perf(S) } : { char: f.char, kart: f.kart, perf: aiPerf(f.kart), look: rivalLook(f.char, f.seed) }), c.level, { n, m, pace: c.pace, gp: true });
}
// --- 이야기 ---
let slowT = 0; const tale = new Tale({ $, view, COIN, num, get save() { return S; }, get me() { return me; }, face, mine, wallet, tally, rival: c => rivalLook(c, Math.random() * 1e4 | 0) });
function taleMap(i) { state = 'menu'; if (mode !== 'garage') { body.classList.remove('fast', 'rush'); A.setEngine(false); A.startMusic('menu'); } mode = 'garage'; view.ceremony = null; paused = false; tale.stop(); view.show = mine(); show('tale'); tale.open(i); $('tale-path').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
function taleGo(i) { myId = 0; const p = tale.plan(i); begin(p.roster, 1, { n: p.st.track[0], m: !!p.st.track[1], pace: p.st.pace, plan: p }); }
// 화가 끝나면: 처음 성공했을 때는 마무리 대화를 보고 결과로 간다
async function taleEnd() {
  const j = tale.judge, p = race.plan, k = world.karts[focus]; body.classList.remove('fast', 'rush'); A.setEngine(false); $('pause').hidden = true; resultsAt = 0;
  const pay = C.finishStage(S, p.i, { stars: j.stars, did: k.did, rank: k.rank }); persist();
  if (pay.first) { state = 'talk'; mode = 'talk'; show(null); A.startMusic('menu'); await tale.talk(p.st.after); if (state !== 'talk') return; view.tale.close(); }
  state = 'results'; mode = pay.ok ? 'garage' : 'end'; view.show = mine(); show('tale-end'); A.startMusic('menu'); if (pay.ok) A.sfx(pay.chapter ? 'cup' : 'end'); tale.result(pay); wallet(); if (pay.ok) { view.draw(world, focus, 0, mode); view.cheer(); }
}
// 지나간 이야기 다시 보기. 그 화의 길로 가서 앞뒤 대화만 이어 본다
async function taleAgain(i) {
  const p = tale.plan(i), [n, m] = p.st.track; if (busy) return; busy = true; $('load-name').textContent = p.st.name; $('load-map').innerHTML = trackSvg(n, m); $('load-tip').textContent = ''; $('load').hidden = false; await frames(2);
  view.setTrack(n, m); world = new World({ roster: [{ ...mine(), ctrl: 'ai' }], level: 1 }); focus = 0; drawMap(); view.setWorld(world); busy = false; state = 'talk'; mode = 'talk'; show(null); const said = tale.talk(p.st.before + '\n' + p.st.after); last = performance.now(); view.draw(world, focus, 0, mode); $('load').hidden = true; await said; if (state !== 'talk') return; view.tale.close(); taleMap(i);
}
function gpStart(i) { if (S.gp?.cup !== i) { if (!C.startCup(S, i, me)) return; persist(); } gpRace(); }
function hostStart() { const r = fill(lobby.map(({ id, char, kart, look, name }) => ({ id, char, kart, look, name })), level); gid++; room.links.forEach(l => { l.ready = false; l.used = 0; }); room.all({ a: 'start', r, level, n: pick.n, m: pick.m, g: gid }); begin(r, level, pick); }

// --- 캐릭터, 카트, 꾸미기 (한 묶음의 세 화면) ---
let pics = [], picsOf = '', from = 'home', slot = 'hat', trying = null; const thumbs = {};
const TABS = [['cast', '캐릭터'], ['garage', '카트'], ['dress', '꾸미기']];
document.querySelectorAll('.tabs').forEach(e => { const on = e.closest('main').id; e.innerHTML = TABS.map(([id, t]) => `<button type="button" data-tab="${id}" aria-pressed="${id === on}">${t}</button>`).join(''); });
function studio(id, kart = S.kart) {
  body.classList.remove('fast', 'rush'); { const on = SCREENS.find(p => !$(p).hidden); if (['home', 'quick', 'cups', 'tale'].includes(on)) from = on; if (on === 'tale-end') from = 'tale'; } tale.stop(); state = 'menu'; mode = 'garage'; view.ceremony = null; shop = kart; trying = null; view.show = { ...mine(), kart }; A.startMusic('menu'); A.setEngine(false);
  if (id === 'garage') { const k = me + '|' + lookKey(C.lookOf(S, me)); if (picsOf !== k) { pics = view.portraits(me, true, C.lookOf(S, me), C.nameOf(S, me)); picsOf = k; } } show(id); if (id === 'cast') { paintWho(); $('chars').children[me].scrollIntoView({ block: 'nearest' }); } if (id === 'garage') paintGarage(); if (id === 'dress') paintDress();
}
function leave() { const to = from; from = 'home'; if (to === 'quick') { demo(); show('quick'); paintWho(); paintTracks(); } else if (to === 'cups') { demo(); show('cups'); paintWho(); paintCups(); } else if (to === 'tale') taleMap(tale.i); else home(); }
const garage = () => studio('garage');
function paintDress() { // 누르면 바로 입어 보고, 아직 없는 것은 사는 버튼이 나온다
  wallet(); const look = C.lookOf(S, me), now = { ...look, ...(trying ? { [slot]: trying } : {}) }, own = id => C.hasWear(S, id), color = COLORS[slot], c = CHARS[me]; view.show = { ...mine(), look: now };
  $('slots').innerHTML = SLOTS.map(([id, t]) => `<button type="button" data-slot="${id}" aria-pressed="${id === slot}">${id === 'fur' && c.hair ? '옷 색' : t}</button>`).join('');
  $('wear').className = color ? 'colors' : '';
  $('wear').innerHTML = color ? color.map((q, i) => `<button type="button" data-v="${i}" aria-pressed="${now[slot] === i}" aria-label="${i ? '색 ' + i : '원래 색'}"><i style="--c:${q || (slot === 'paint' ? c.cart : c.hair ? c.dress : c.fur)}"></i>${i ? '' : '<small>원래 색</small>'}</button>`).join('')
    : [{ id: '', name: '없음' }, ...WEAR[slot]].map(w => `<button type="button" id="wear-${w.id || 'none'}" data-v="${w.id}" aria-pressed="${now[slot] === w.id}" class="${own(w.id) ? '' : 'lock'}">${w.id ? `<img alt="" ${thumbs[w.id] ? `src="${thumbs[w.id]}"` : ''}>` : '<i class="none"></i>'}<b>${w.name}</b><small>${look[slot] === w.id ? w.id ? '착용 중' : '' : own(w.id) ? w.id ? '보유' : '' : w.from ? `이야기 ${w.from}장` : COIN + num(w.price)}</small></button>`).join('');
  const w = trying && itemOf(trying), b = $('dress-ok'), left = w ? w.from ? 1 : w.price - S.token : 0; b.disabled = left > 0; b.innerHTML = !w ? '좋아!' : w.from ? `이야기 ${w.from}장 선물` : left > 0 ? `토큰 ${num(left)}개 더 필요해요` : `${COIN}${num(w.price)}에 사기`; $('dress-off').hidden = !w; $('dress-off').textContent = w?.from ? '그만 보기' : '안 살래요';
  view.aim = slot === 'paint' ? null : slot === 'back' && !['', 'bow', 'muffler', 'bellneck'].includes(now.back) ? 2.7 : .4;
}
function warmThumbs() { const w = WEAR[slot]?.find(w => !thumbs[w.id]); if (!w) return; thumbs[w.id] = view.thumb(slot, w.id); const i = $('wear-' + w.id)?.firstElementChild; if (i) i.src = thumbs[w.id]; }
function wear(v) { if (typeof v === 'string' && !C.hasWear(S, v)) { trying = v; A.sfx('tap'); return paintDress(); } trying = null; const same = v === C.lookOf(S, me)[slot]; C.putOn(S, me, slot, same && typeof v === 'string' ? '' : v); persist(); A.sfx(same ? 'tap' : 'wear'); if (!same) view.cheer(); paintDress(); }
async function rename(text) { C.rename(S, me, text); persist(); paintWho(); await Promise.race([fontFor([C.nameOf(S, me)]), new Promise(r => setTimeout(r, 2500))]); picsOf = ''; view.show = mine(); view.cheer(); A.sfx('wear'); }
function paintGarage() {
  const K = C.KARTS[shop], own = S.own.includes(shop), left = K.price - S.token; wallet(); view.show = { ...mine(), kart: shop };
  $('karts').innerHTML = C.KARTS.map((k, i) => `<button type="button" id="kart-${k.id}" data-k="${i}" aria-pressed="${i === shop}" class="${S.own.includes(i) ? '' : 'lock'}"><img src="${pics[i]}" alt=""><b>${k.name}</b><small>${i === S.kart ? '타는 중' : S.own.includes(i) ? '보유' : COIN + num(k.price)}</small></button>`).join('');
  $('kart-name').textContent = K.name; $('kart-note').textContent = K.note;
  $('stats').innerHTML = C.STATS.map(([key, name], j) => { const up = S.up[shop][j], c = C.cost(S, shop, j), full = up >= C.MAXUP; return `<li><b>${name}</b><i style="--a:${K.base[key] / 12 * 100}%;--b:${C.stat(S, shop, key) / 12 * 100}%"></i><button type="button" id="up-${key}" data-j="${j}" ${own && !full && S.token >= c ? '' : 'disabled'} aria-label="${name} 강화${full ? ' 끝' : `, 토큰 ${c}`}">${full ? '최대' : own ? COIN + c : '–'}</button></li>`; }).join('');
  const b = $('kart-go'); b.disabled = own ? shop === S.kart : left > 0; b.innerHTML = own ? shop === S.kart ? '타는 중이에요' : '이 카트 타기' : left > 0 ? `토큰 ${num(left)}개 더 필요해요` : `${COIN}${num(K.price)}에 사기`;
}

// --- 같이 하기 ---
const canNet = Net.supported();
function pushLobby() { room.all({ a: 'lobby', l: lobby, level, n: pick.n, m: pick.m }); paintLobby(); }
function paintLobby() {
  $('players').innerHTML = lobby.map(p => `<li><img src="${face(p.char, p.look)}" alt=""><b>${label(p)}</b><span>${p.id === myId ? '나' : p.id === 0 ? '방장' : '친구'}</span></li>`).join('');
  paintTracks(); $('lobby-start').hidden = !room; $('lobby-start').disabled = lobby.length < 2;
  $('lobby-note').textContent = !room ? '방장이 출발을 누르면 시작해요.' : lobby.length < 2 ? '다른 기기에서 "방 들어가기"를 누르고 이 숫자를 넣어 주세요.' : '빈자리는 AI 친구들이 채워요. 같이 할 때는 카트 성능이 모두 같아요.';
}
const okTrack = d => Number.isInteger(d.n) && !!TRACKS[d.n], okKart = k => C.KARTS[k] ? k : 0;
const tidy = p => ({ ...p, look: cleanLook(p.look), name: cleanName(p.name) }); // 다른 탭에서 온 이름과 차림은 확인하고 쓴다
const okChar = c => Number.isInteger(c) && !!CHARS[c];
function freeChar(c) { const used = lobby.map(p => p.char); return okChar(c) && !used.includes(c) ? c : CHARS.findIndex((_, i) => !used.includes(i)); }
function makeRoom() {
  if (!canNet) return say('이 미리보기에서는 같이 하기를 쓸 수 없어요. 웹 주소에 올린 게임에서 해 주세요.');
  state = 'lobby'; myId = 0; lobby = [{ id: 0, ...mine() }]; $('room-code').textContent = '····'; show('lobby'); let ids = 1;
  room = Net.host({
    ready: c => { $('room-code').textContent = c; }, fail: m => home(m), canJoin: () => state === 'lobby',
    join: l => { l.id = ids++; l.used = 0; },
    msg: (d, l) => {
      if (d.a === 'hi' && state === 'lobby' && !lobby.some(p => p.id === l.id)) { const char = freeChar(d.char); lobby.push(tidy({ id: l.id, char, kart: okKart(d.kart), look: d.look, name: d.name })); fontFor(lobby.map(p => p.name))?.then(paintLobby); l.send({ a: 'you', id: l.id }); A.sfx('pick'); pushLobby(); }
      if (d.a === 'm' && d.g === gid && world && !busy && state !== 'lobby') { // 지난 판에서 늦게 온 신호는 버린다
        l.ready = true; if (room.links.every(x => x.ready)) world.hold = false;
        const k = world.karts.find(k => k.id === l.id && k.human); if (!k || k.ctrl !== 'remote') return;
        world.setMotion(k, d.m); if (d.u > l.used) { l.used = d.u; world.use(k); }
      }
    },
    leave: l => {
      lobby = lobby.filter(p => p.id !== l.id);
      const k = state !== 'lobby' && world?.karts.find(k => k.id === l.id && k.human);
      if (k) { k.ctrl = 'ai'; k.human = false; k.wait = 1; }
      say(`${k ? label(k) : '친구'}, 연결이 끊겨서 AI가 대신 달려요.`); if (state === 'lobby') { say('친구가 나갔어요.'); pushLobby(); }
    },
  });
}
function joinRoom(code) {
  state = 'lobby'; $('join-go').disabled = true; $('join-go').textContent = '찾는 중…';
  const reset = () => { $('join-go').disabled = false; $('join-go').textContent = '들어가기'; };
  guest = Net.join(code, {
    open: () => { reset(); guest.send({ a: 'hi', ...mine() }); },
    fail: m => { reset(); const inCode = !$('code').hidden; home(m); if (inCode) show('code'); },
    msg: d => {
      if (d.a === 'you') myId = d.id;
      if (d.a === 'lobby' && Array.isArray(d.l) && okTrack(d)) { lobby = d.l.filter(p => okChar(p?.char)).map(tidy); fontFor(lobby.map(p => p.name)); pick = { n: d.n, m: !!d.m }; state = 'lobby'; if (mode !== 'demo') { demo(); state = 'lobby'; } $('room-code').textContent = code; show('lobby'); paintLobby(); }
      if (d.a === 'start' && okTrack(d) && Array.isArray(d.r) && d.r.every(k => okChar(k?.char))) { gid = d.g; begin(d.r.map(k => tidy({ id: k.id, char: k.char, human: !!k.human, kart: okKart(k.kart), look: k.look, name: k.name })), [0, 1, 2].includes(d.level) ? d.level : 1, d); }
      if (d.a === 's' && d.g === gid && !busy && world && !world.auth) world.applySnapshot(d.s);
    },
  });
}
function again() {
  if (guest) return;
  if (settledPay?.cup) return ceremony(settledPay.cup);
  if (race.gp && S.gp) return gpRace();
  if (room) { demo(); state = 'lobby'; show('lobby'); pushLobby(); } else solo();
}

// --- 조작 ---
const input = { keys: new Set(), touch: 0, drift: false };
const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], DRIFT = ['Space', 'ShiftLeft', 'ShiftRight'], USE = ['KeyX', 'Enter', 'KeyE', 'ArrowUp'], RUSH = ['KeyZ', 'KeyC', 'ArrowDown'];
const down = a => a.some(k => input.keys.has(k));
addEventListener('keydown', e => {
  if (state !== 'race' || e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape') return togglePause();
  if ([...LEFT, ...RIGHT, ...DRIFT, ...USE, ...RUSH].includes(e.code) && !paused) { e.preventDefault(); if (!e.repeat && USE.includes(e.code)) useItem(); if (!e.repeat && RUSH.includes(e.code)) useRush(); input.keys.add(e.code); }
});
addEventListener('keyup', e => input.keys.delete(e.code));
addEventListener('blur', () => { input.keys.clear(); input.drift = false; });
const pad = $('steer'), knob = $('knob'); let sid = null, sx = 0;
pad.addEventListener('pointerdown', e => {
  if (sid !== null) return;
  sid = e.pointerId; sx = e.clientX;
  try { pad.setPointerCapture(sid); } catch {}
  // Keep the indicator in the steering half even when the thumb starts on the bezel.
  knob.style.left = `clamp(calc(var(--l) + var(--rail) / 2), ${sx}px, calc(50vw - var(--rail) / 2))`;
  knob.style.top = `clamp(calc(var(--t) + 34px), ${e.clientY}px, calc(100% - var(--b) - 34px))`;
  knob.classList.add('on');
});
pad.addEventListener('pointermove', e => { if (e.pointerId !== sid) return; const d = e.clientX - sx, m = Math.max(58, Math.min(90, innerWidth * .07)); if (Math.abs(d) > m * 1.35) sx = e.clientX - Math.sign(d) * m * 1.35; // 손가락이 멀리 가도 되돌리면 바로 반응한다
  const u = Math.max(0, Math.min(1, (Math.abs(d) - 5) / (m - 5))); input.touch = Math.sign(d) * u ** 1.15; knob.firstElementChild.style.transform = `translateX(calc((var(--rail) - var(--handle)) * ${Math.sign(d) * u * .5}))`; }); // 조금 밀면 살짝, 많이 밀면 크게
const up = e => { if (e.pointerId !== sid) return; sid = null; input.touch = 0; knob.classList.remove('on'); knob.firstElementChild.style.transform = ''; };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) { pad.addEventListener(n, up); $('drift').addEventListener(n, () => { input.drift = false; $('drift').classList.remove('on'); }); }
$('drift').addEventListener('pointerdown', e => { input.drift = true; $('drift').classList.add('on'); try { $('drift').setPointerCapture(e.pointerId); } catch {} });
for (const id of ['steer', 'drift', 'item', 'rush']) $(id).addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // 아이폰에서 화면 끝을 밀어 뒤로 가거나 길게 눌러 돋보기가 뜨는 것을 막는다
for (const n of ['pointerup', 'touchend', 'keydown']) document.addEventListener(n, () => A.wake(), { passive: true }); // 전화나 화면 꺼짐으로 멈춘 소리는 다음에 손댈 때 다시 켠다
addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 50)); // 아이폰은 자판이 닫힌 뒤 화면이 밀려 있을 때가 있다
$('item').addEventListener('pointerdown', () => useItem()); $('rush').addEventListener('pointerdown', () => useRush());
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (state === 'race') e.preventDefault(); }, { passive: false });
function useItem() { const k = world.karts[focus]; if (state !== 'race' || !k.item || world.t < 0) return; if (guest) useCount++; else world.use(k); }
function useRush() { if (state !== 'race' || paused || !world.blast(world.karts[focus])) return; A.sfx('rush'); view.shake = .35; view.burst(world.karts[focus], ['#35b8ff', '#ff6fd8', '#ffffff'], 30); feed('전력 질주!', 'hot'); }
function readInput() {
  const steer = Math.max(-1, Math.min(1, input.touch + (down(RIGHT) ? 1 : 0) - (down(LEFT) ? 1 : 0))), drift = input.drift || down(DRIFT);
  return { steer, drift };
}
function togglePause() { if (state !== 'race') return; const o = $('pause').hidden; $('pause').hidden = !o; paused = o && !room && !guest; $('pause-note').textContent = room || guest ? '같이 하는 중이라 경기는 계속돼요.' : ''; A.setEngine(false); }

// --- 달리는 중 표시 ---
const ROLL = Object.keys(ICON); let count = 9, lastHud = {}, bannerT = 0;
const set = (id, v) => { if (lastHud[id] !== v) { lastHud[id] = v; $(id).innerHTML = v; return true; } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pop = id => !reduced.matches && $(id).animate?.([{ scale: 1.12 }, { scale: .97 }, { scale: 1 }], { duration: 220, easing: 'ease-out' });
let shownV = 0;
function banner(t, cls = '', d = 1.2) {
  const el = $('banner');
  el.textContent = t; el.className = cls;
  el.style.setProperty('--letters', Math.max(1, String(t).length));
  void el.offsetWidth; el.classList.add('pop'); bannerT = d;
}
// Bake the route once at uniform scale, leaving room for karts on the shoulders.
const map = $('map'), mx = map.getContext('2d'), route = document.createElement('canvas');
map.width = map.height = route.width = route.height = 320;
let mapX, mapZ, mapScale;
const mapPos = (x, z) => [160 - (x - mapX) * mapScale, 160 - (z - mapZ) * mapScale];
function drawMap() {
  const xs = track.pts.map(p => p.x), zs = track.pts.map(p => p.z);
  const l = Math.min(...xs), r = Math.max(...xs), a = Math.min(...zs), b = Math.max(...zs);
  mapX = (l + r) / 2; mapZ = (a + b) / 2; mapScale = 236 / Math.max(r - l, b - a);
  const ctx = route.getContext('2d'), path = new Path2D();
  track.pts.forEach((p, i) => path[i ? 'lineTo' : 'moveTo'](...mapPos(p.x, p.z))); path.closePath();
  ctx.clearRect(0, 0, 320, 320); ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3b2340'; ctx.lineWidth = 23; ctx.stroke(path);
  ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 14; ctx.stroke(path);
  const p = track.pts[0];
  ctx.save(); ctx.translate(...mapPos(p.x, p.z)); ctx.rotate(-p.h);
  for (let i = 0; i < 8; ++i) {
    ctx.fillStyle = (i + (i >> 2)) % 2 ? '#fff' : '#3b2340';
    ctx.fillRect(i % 4 * 7 - 14, (i >> 2) * 7 - 7, 7, 7);
  }
  ctx.restore();
}
function drawPositions(k) {
  mx.clearRect(0, 0, 320, 320); mx.drawImage(route, 0, 0);
  for (const o of world.karts) {
    if (o.out || o === k) continue;
    mx.beginPath(); mx.arc(...mapPos(o.x, o.z), o.human || o.role === 'run' ? 12 : 9, 0, 2 * Math.PI);
    mx.fillStyle = COLORS.paint[o.look?.paint] || CHARS[o.char].cart; mx.fill();
    mx.lineWidth = 3; mx.strokeStyle = '#fff'; mx.stroke();
  }
  if (k.out) return;
  mx.save(); mx.translate(...mapPos(k.x, k.z)); mx.rotate(-k.h); mx.lineJoin = 'round';
  mx.beginPath(); mx.moveTo(0, -21); mx.lineTo(16, 15); mx.lineTo(0, 9); mx.lineTo(-16, 15); mx.closePath();
  mx.strokeStyle = '#3b2340'; mx.lineWidth = 11; mx.stroke();
  mx.fillStyle = '#ffd166'; mx.fill(); mx.strokeStyle = '#fff'; mx.lineWidth = 4; mx.stroke();
  mx.restore();
}
function feed(t, cls = '') { const p = document.createElement('p'); p.textContent = t; p.className = cls; $('feed').prepend(p); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => p.remove(), 1500); }
function hud(dt) {
  const k = world.karts[focus], t = world.t;
  if (set('rank', `${k.rank}<small>위</small>`) && t > 0) pop('rank');
  shownV += (k.v - shownV) * Math.min(1, dt * 8); $('hud').style.setProperty('--v', Math.min(1, shownV / 56).toFixed(3)); set('speed', `${Math.round(shownV * 4)}<small>km/h</small>`); { const L = Math.max(1, Math.floor(k.prog / track.len) + 1); set('lap', world.laps > 9 ? `${L}<small>바퀴째</small>` : `${Math.min(world.laps, L)}<small>/${world.laps} 바퀴</small>`); } set('time', fmt(Math.max(0, k.fin || t)));
  if (set('purse', COIN + k.did.coins) && k.did.coins) pop('purse');
  const g = Math.floor(k.rush); if (lastHud.g !== g) { $('rush').style.setProperty('--g', g / 100); $('rush').classList.toggle('ready', g >= 100); if (g >= 100 && !k.fin) { A.sfx('full'); pop('rush'); } lastHud.g = g; }
  const shown = k.roll > 0 ? ROLL[Math.floor(performance.now() / 80) % ROLL.length] : k.item;
  set('item', shown ? ICON[shown] + `<span>${k.roll > 0 ? '두근두근' : ITEM_NAME[shown]}</span>${k.left > 1 && !k.roll ? `<em>${k.left}</em>` : ''}` : '<span>아이템</span>'); $('item').classList.toggle('ready', !!k.item);
  const c = t < -3 ? 9 : t < 0 ? Math.ceil(-t) : 0;
  if (c !== count) { if (c > 0 && c < 4) { banner(c, 'big'); A.sfx('count'); } if (c === 0 && count < 9) { banner('출발!', 'big'); A.sfx('go'); } count = c; }
  if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').textContent = '';
  if (tale.judge) tale.hud(world);
  const off = Math.abs(wrap(k.h - at(k.s).h)); $('wrong').hidden = !(off > 2.1 && t > 1 && k.spin <= 0 && !k.fin);
  const w = danger(k); if (set('warn', w ? ICON[w[0]] + `<span>${w[1]}</span>` : '')) { $('warn').hidden = !w; if (w) A.sfx('warn'); }
  const l = chargeLevel(k.charge); if (lastHud.l !== l) { $('drift').dataset.l = l; lastHud.l = l; }
  drawPositions(k);
}
// 곧 맞을 것 같으면 미리 알려 준다
function danger(k) {
  if (k.fin || k.spin > 0 || world.t < 0) return null; const s = Math.sin(k.h), c = Math.cos(k.h);
  if (world.shots.some(p => p.type === 'paw' && p.to === k.i)) return ['paw', '왕발이 와요! 부스트로 피해요'];
  if (k.nap > k.woke) return ['nap', '졸려요… 드리프트를 톡톡 눌러요'];
  if (world.karts.some(o => o.pull > 0 && o.hook === k.i)) return ['rod', '누가 뒤에서 당겨요!'];
  if (world.shots.some(p => { const x = p.x - k.x, z = p.z - k.z, d = x * s + z * c; return p.type === 'yarn' && p.own !== k.i && d < 2 && d > -48 && Math.abs(x * c - z * s) < 16; })) return ['yarn', '뒤에서 털실공이 와요!'];
  return null;
}
const HURT = { yarn: ['털실공에 둘둘 감겼어요', ['#ff7a98', '#e8385e', '#ffd0db']], soap: ['비눗방울에 갇혔어요', ['#d8f8ff', '#ffffff', '#9fe6f7']], burr: ['밤송이를 밟았어요', ['#96a742', '#8a4620', '#ccd672']], fluff: ['털폭풍에 튕겨 나갔어요', ['#ffd166', '#ffffff', '#ff8fb2']], paw: ['왕발에 납작해졌어요', ['#ffd166', '#ff8fa8', '#fff3e0']], ram: ['들이받혔어요', ['#ffd166', '#ffffff', '#ff7a1a']] };
const USED = { tuna: 'boost', cans: 'boost', bell: 'bell', spring: 'spring', magnet: 'magnet', rod: 'rod', nap: 'nap', paw: 'fall', fluff: 'fluff' };
function effects() { // 지난 화면과 달라진 것으로 소리와 효과를 만든다
  const now = world.karts.map(k => ({ hits: k.hits, left: k.left, nap: k.nap, woke: k.nap > 0 && k.woke >= k.nap, boost: k.boost, item: k.item, roll: k.roll, shield: k.shield, big: k.big, alt: k.alt, trick: k.trick, l: chargeLevel(k.charge), lap: Math.floor(k.prog / track.len), fin: k.fin, rank: k.rank, did: { ...k.did } }));
  if (seen) now.forEach((n, i) => {
    const o = seen[i], k = world.karts[i], mine = i === focus;
    if (n.hits > o.hits) {
      const [text, colors] = HURT[k.ow] || HURT.yarn, by = world.karts[k.by]; view.burst(k, colors, k.ow === 'soap' ? 34 : 26);
      if (mine) { A.sfx('hit_' + k.ow); view.shake = k.ow === 'soap' ? .15 : k.ow === 'burr' ? .3 : .55; feed(by && by !== k ? `${label(by)}의 ${text}` : text, 'bad'); }
      else if (k.by === focus) { feed(`${label(k)} 명중!`, 'good'); A.sfx('got'); if (k.role === 'run') { slowT = .45; view.shake = .4; view.burst(k, ['#ffd23e', '#ffffff', '#ff5f7f'], 34); A.sfx('hit_' + k.ow); } if (guest) world.gain(world.karts[focus], 8); }
    }
    if (o.shield > .2 && !n.shield) { view.burst(k, ['#ffe89a', '#ffc93c']); if (mine && !o.fin) { A.sfx('block'); feed('방패로 막았어요', 'good'); } }
    if (n.big > o.big + 1) view.burst(k, [CHARS[k.char].fur, '#fff'], 30);
    if (!mine || o.fin) return; // 도착한 뒤에는 AI가 몰기 때문에 소리를 내지 않는다
    if (n.did.coins > o.did.coins) A.sfx('coin', n.did.coins % 5); if (n.did.trick > o.did.trick) feed('묘기 성공 +3'); if (n.did.draft > o.did.draft) feed('바람 타기!');
    if (n.rank < o.rank && world.t > 3 && !n.fin && !(k.passT > world.t)) { k.passT = world.t + 2.5; k.did.pass++; world.gain(k, 8); feed('추월 +2'); A.sfx('pass'); }
    if (n.boost > o.boost + .2 && !k.turbo && !n.shield) A.sfx('boost'); if (n.nap > o.nap + 1) A.sfx('nap'); if (n.woke && !o.woke) { A.sfx('ready'); feed('번쩍! 잠이 깼어요', 'good'); } if (n.l > o.l) A.sfx('spark', n.l);
    if (n.alt && !o.alt) A.sfx('jump'); if (n.trick && !o.trick) { A.sfx('trick'); banner('묘기!', '', .7); }
    if (k.chain > 1 && n.boost > o.boost + .2) banner(`연속 부스트 ×${k.chain}`, '', .8);
    if (n.roll > o.roll) A.sfx('pick'); if (n.item && !o.item) { A.sfx('ready'); pop('item'); }
    if (o.item && (!n.item || n.left < o.left)) A.sfx(USED[o.item] || 'throw');
    if (n.lap > o.lap && n.lap > 0 && n.lap < world.laps && !n.fin) { const end = n.lap === world.laps - 1; if (world.laps < 9) banner(end ? '마지막 바퀴!' : `${n.lap + 1}바퀴째`); A.sfx('lap'); if (end) A.hurry(); }
  });
  const paws = world.shots.filter(p => p.type === 'paw'), me_ = world.karts[focus]; if (effects.paw && paws.length < effects.paw.length) { const p = effects.paw[0], d = Math.hypot(p.x - me_.x, p.z - me_.z); if (d < 110) A.sfx('stomp', 1 - d / 130); } if (paws.some(p => p.to === focus) && !effects.paw?.some(p => p.to === focus)) A.sfx('fall'); effects.paw = paws;
  const k = world.karts[focus]; if (k.fin && !resultsAt) { const j = tale.judge; mode = 'end'; banner(j ? j.ok ? '성공!' : '아쉬워요…' : `${k.rank}위로 도착!`, 'big', 3); A.sfx(j && !j.ok ? 'nap' : 'end'); A.setEngine(false); if (!j || j.ok) view.burst(k, ['#ffd166', '#ef6a6f', '#5cc0c7', '#fff'], 60); resultsAt = performance.now() + (j ? 2600 : 3200); }
  seen = now;
}
function results() {
  const k = world.karts[focus]; if (!room && !guest) world.settle(); // 남은 순위를 확정한다
  const order = [...world.karts].sort((a, b) => a.rank - b.rank).map(o => o.char), gp = race.gp && !!S.gp, field = gp ? S.gp.field : null;
  settledPay = C.finish(S, { rank: k.rank, time: k.fin, did: k.did, level: race.level, track: track.n, mirror: track.mirror, gp, order }); settledPay.field = field; persist();
  body.classList.remove('fast', 'rush'); state = 'results'; mode = 'podium'; show('results'); $('pause').hidden = true; A.startMusic('menu'); A.setEngine(false); lastHud.res = ''; paintResults();
  $('pay').innerHTML = settledPay.rows.map(([t, n], i) => `<li style="--i:${i}">${t}<b>+${n}</b></li>`).join(''); tally($('pay-sum'), settledPay.total); wallet();
  $('record').hidden = !settledPay.record; if (settledPay.record) $('record').textContent = `${TRACKS[track.n].name} ${settledPay.record.old ? '신기록' : '첫 기록'} ${fmt(settledPay.record.now)}`;
  $('again').hidden = !!guest; $('again').textContent = settledPay.cup ? '시상식 보기' : gp ? `다음 경기 (${S.gp.race + 1}/${C.CUPS[S.gp.cup].races.length})` : room ? '대기실로' : '한 판 더'; $('results-note').textContent = guest ? '방장이 다음 판을 준비하면 자동으로 넘어가요.' : settledPay.done.length ? '미션을 끝냈어요! 새 미션이 처음 화면에 있어요.' : '';
}
// 토큰이 차르륵 올라가는 숫자
function tally(el, to) { const t0 = performance.now(), dur = Math.min(1400, 500 + to * 3); let tick = 0; const f = now => { const u = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - (1 - u) ** 3)); el.innerHTML = COIN + `+${num(v)}`; if (now > tick && u < 1) { tick = now + 85; A.sfx('coin', 2); } if (u < 1 && !el.closest('main').hidden) requestAnimationFrame(f); else el.innerHTML = COIN + `+${num(to)}`; }; requestAnimationFrame(f); }
function paintResults() {
  const list = [...world.karts].sort((a, b) => a.rank - b.rank), k = world.karts[focus], F = settledPay?.field, html = list.map(o => `<li class="${o.i === focus ? 'me' : ''}"><i>${o.rank}</i><img src="${face(o.char, o.look)}" alt=""><b>${label(o)}${o.i === focus ? ' (나)' : o.human ? ' (친구)' : ''}</b><span>${o.fin ? fmt(o.fin) : '달리는 중'}</span>${F ? `<em>+${C.POINTS[o.rank - 1]}</em>` : ''}</li>`).join('');
  $('results-title').textContent = k.rank === 1 ? '우승이에요!' : `${k.rank}위로 들어왔어요`;
  if (lastHud.res !== html) { lastHud.res = html; $('standings').innerHTML = html; }
}
function ceremony(cup) {
  const c = C.CUPS[cup.cup], place = ['우승', '준우승', '3위']; view.ceremony = world.karts.map(k => cup.list.findIndex(f => f.char === k.char) + 1); state = 'results'; mode = 'podium'; settledPay = null; show('ceremony'); A.startMusic({ cup: cup.cup, race: 0, track: track.n }, 2.4); A.sfx('cup');
  $('cer-cup').innerHTML = CUP(cup.medal ? MEDAL[cup.medal] : '#c9b7a4'); $('cer-title').textContent = place[cup.rank - 1] ? `${c.name} ${place[cup.rank - 1]}!` : `${c.name} ${cup.rank}위`;
  $('cer-list').innerHTML = cup.list.slice(0, Math.max(5, cup.rank)).map((f, i) => `<li class="${f.me ? 'me' : ''}"><i>${i + 1}</i><img src="${f.me ? face(f.char, C.lookOf(S, f.char)) : face(f.char, rivalLook(f.char, f.seed))}" alt=""><b>${f.me ? C.nameOf(S, f.char) : CHARS[f.char].name}${f.me ? ' (나)' : ''}</b><span>${f.pts}점</span></li>`).join('');
  tally($('cer-pay'), cup.prize); wallet(); $('cer-note').textContent = cup.opened ? `${C.CUPS[cup.opened].name}이 열렸어요!` : cup.medal ? '' : '3위 안에 들면 컵을 받아요. 차고에서 카트를 강화하고 다시 도전해 봐요.';
}

// --- 버튼 ---
const click = (id, f) => $(id).addEventListener('click', () => { A.unlock(); A.sfx('tap'); f(); });
$('chars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; A.unlock(); if (!C.charOpen(S, +b.dataset.i)) { A.sfx('no'); return say(`이야기 ${CHARS[+b.dataset.i].from / 5}장을 끝내면 함께 달릴 수 있어요.`); } A.sfx('tap'); me = +b.dataset.i; store.set('char', me); view.show = mine(); paintWho(); });
for (const box of document.querySelectorAll('.tracks')) box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || guest) return; A.sfx('tap'); pick.n = +b.dataset.n; store.set('track', pick.n); room ? pushLobby() : paintTracks(); });
for (const b of document.querySelectorAll('.mirror')) b.addEventListener('click', () => { if (guest) return; A.sfx('tap'); pick.m = !pick.m; store.set('mirror', pick.m ? 1 : 0); room ? pushLobby() : paintTracks(); });
$('cup-list').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { A.unlock(); A.sfx('tap'); gpStart(+b.dataset.cup); } });
$('karts').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { A.sfx('tap'); shop = +b.dataset.k; paintGarage(); $('kart-' + C.KARTS[shop].id).focus({ preventScroll: true }); } });
$('stats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const j = +b.dataset.j; if (C.upgrade(S, shop, j)) { persist(); A.sfx('up'); view.cheer(); paintGarage(); $('up-' + C.STATS[j][0]).focus({ preventScroll: true }); } });
document.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => { A.unlock(); A.sfx('tap'); level = +b.dataset.level; store.set('level', level); paintMenu(); }));
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { A.unlock(); A.sfx('tap'); const t = b.dataset.tab; studio(t); document.querySelector(`#${t} [data-tab=${t}]`).focus({ preventScroll: true }); }));
click('pick-open', () => studio('cast')); click('cast-ok', leave); for (const e of document.querySelectorAll('.mycar')) e.addEventListener('click', () => { A.unlock(); A.sfx('tap'); garage(); });
$('slots').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; A.sfx('tap'); slot = b.dataset.slot; trying = null; paintDress(); $('wear').scrollTop = 0; $('slots').querySelector(`[data-slot=${slot}]`).focus({ preventScroll: true }); });
$('wear').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; A.unlock(); const v = COLORS[slot] ? +b.dataset.v : b.dataset.v; wear(v); $('wear').querySelector(`[data-v="${v}"]`).focus({ preventScroll: true }); });
click('dress-ok', () => { if (!trying) return leave(); if (!C.buyWear(S, trying)) return A.sfx('no'); C.putOn(S, me, slot, trying); trying = null; persist(); A.sfx('buy'); view.cheer(); paintDress(); }); click('dress-off', () => { trying = null; paintDress(); });
click('rename', () => { $('who-row').hidden = true; $('name-form').hidden = false; const i = $('name-input'); i.value = C.nameOf(S, me); i.focus(); i.select(); fontFor(['?']); });
click('name-dice', () => { let n; do n = NICE[Math.random() * NICE.length | 0]; while (n === $('name-input').value); $('name-input').value = n; });
$('name-form').addEventListener('submit', e => { e.preventDefault(); A.unlock(); const t = $('name-input').value; if (t.trim() && !cleanName(t)) return say('한글, 영어, 숫자로 지어 주세요.'); $('name-input').blur(); rename(t); });
click('tale-open', () => taleMap()); click('tale-back', () => home()); click('tale-go', () => taleGo(tale.i)); click('tale-again', () => taleAgain(tale.i)); click('talk-skip', () => tale.skip()); click('te-map', () => taleMap(race.plan.i)); click('te-garage', () => garage());
click('te-next', () => { const i = race.plan.i; if (!(S.story.stars[i] & 1) || i === COUNT - 1 || !tale.judge?.ok) taleGo(i); else taleMap(i + 1); });
$('tale-ch').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; A.sfx('tap'); const c = +b.dataset.ch; tale.open(Math.min(S.story.at, c * 5 + (chapterAt(S.story.at) === c ? S.story.at % 5 : 0))); $('tale-ch').children[c].focus({ preventScroll: true }); });
$('tale-path').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; A.sfx('tap'); tale.open(+b.dataset.i); $('tale-path').children[tale.i % 5].firstElementChild.focus({ preventScroll: true }); });
click('gp', () => { paintCups(); paintWho(); show('cups'); }); click('cups-back', () => home());
for (const e of document.querySelectorAll('.aid')) e.addEventListener('click', ev => { const b = ev.target.closest('[data-aid]'); if (!b) return; A.unlock(); A.sfx('tap'); setAid(+b.dataset.aid); e.querySelector(`[data-aid="${aid}"]`).focus({ preventScroll: true }); });
click('quick-open', () => { paintTracks(); paintWho(); show('quick'); }); click('quick-back', () => home()); click('garage-back', leave);
click('kart-go', () => { if (S.own.includes(shop)) S.kart = shop; else if (!C.buy(S, shop)) return A.sfx('no'); persist(); A.sfx('buy'); view.cheer(); paintGarage(); });
click('cer-garage', () => garage()); click('cer-home', () => home());
click('solo', solo); click('make', makeRoom); click('help-open', () => show('help')); click('help-close', () => show('home'));
click('enter', () => { if (!canNet) return say('이 미리보기에서는 같이 하기를 쓸 수 없어요. 웹 주소에 올린 게임에서 해 주세요.'); show('code'); $('code-input').value = ''; $('code-input').focus(); });
click('code-back', () => home()); click('lobby-back', () => home()); click('lobby-start', hostStart);
click('again', again); click('results-home', () => home()); click('pause-open', togglePause); click('resume', togglePause); click('quit', () => home());
click('mute', () => { A.setMuted(!A.isMuted()); paintMenu(); });
$('code-form').addEventListener('submit', e => { e.preventDefault(); const c = $('code-input').value.replace(/\D/g, ''); if (c.length !== 4) return say('숫자 4자리를 넣어 주세요.'); A.unlock(); joinRoom(c); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.suspend(); if (state === 'race' && !room && !guest && $('pause').hidden) togglePause(); } else A.unlock(); });

// --- 매 화면 ---
let idle = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.25, (now - last) / 1000)); last = now; view.fit(); if (busy) return;
  if (paused) { if (view.dirty) { view.dirty = false; view.draw(world, focus, 0, mode); } return; } // 멈춘 채 화면을 돌려도 비지 않게
  view.dirty = false;
  const k = world.karts[focus];
  // 느린 화면에서도 경기 속도는 같게, 한 번에 1/40초 넘게 계산하지 않는다
  if (mode === 'talk') tale.type(dt); const run = mode !== 'garage' && mode !== 'talk' && (state !== 'results' || room || guest);
  const slow = slowT > 0 ? .3 : 1; slowT = Math.max(0, slowT - dt); // 도망자를 맞힌 순간은 천천히 보여준다
  for (let left = run ? dt * slow : 0; left > 1e-4;) { const d = Math.min(left, 1 / 40); left -= d; world.step(d, state === 'race' && k.ctrl === 'local' ? readInput() : undefined); if (tale.judge && state === 'race') { tale.judge.step(d); const o = tale.judge.out; if (o) { view.burst(o, [CHARS[o.char].fur, '#cfc6d8', '#fff'], 40); feed(`${label(o)} 탈락!`, 'good'); A.sfx('out'); } } }
  if (state === 'race' || state === 'results') {
    if ((sendT += dt) > .033) { sendT = 0; if (room) room.all({ a: 's', g: gid, s: world.snapshot() }, true); if (guest) guest.send({ a: 'm', g: gid, m: World.motion(k), u: useCount }, true); }
    if (state === 'race') { effects(); body.classList.toggle('fast', k.boost > 0); body.classList.toggle('rush', k.turbo > 0); hud(dt); if (!k.fin) A.setEngine(world.t > -3 && $('pause').hidden, world.t < 0 ? (k.held ? 26 : 7 + 5 * Math.max(0, Math.sin(world.t * 7))) : k.v, !!k.drift); if (resultsAt && now > resultsAt) tale.judge ? taleEnd() : results(); }
    else if (room || guest) paintResults();
  }
  if (state === 'menu' && (++idle % 3 === 0 || !$('cast').hidden)) warmFaces(); if (!$('dress').hidden) warmThumbs();
  view.draw(world, focus, Math.min(dt, .05) * (run ? slow : 1), mode);
}
drawMap(); demo(); show('home'); paintMenu(); paintAid(); $('loading').remove();
if (/^(localhost|127\.)/.test(location.hostname)) window.__game = { get world() { return world; }, get focus() { return focus; }, get state() { return state; }, get save() { return S; }, tale, get len() { return track.len; }, view, input };
requestAnimationFrame(frame);
