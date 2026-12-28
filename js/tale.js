// 스토리 화면: 지도, 대화, 달리는 중의 임무판, 결과. 규칙은 story.js와 judge.js에 있다.
import * as S from './story.js';
import { MODES, HOW, GOALS, Judge, lapsOf, ruleOf } from './judge.js';
import { CHARS } from './cast.js';
import { WEAR, PLAIN } from './wear.js';
import * as C from './career.js';
import * as A from './audio.js';
const svg = (s, c = '') => `<svg viewBox="0 0 48 48" aria-hidden="true"${c ? ` class="${c}"` : ''}>${s}</svg>`;
const STAR = on => svg(`<path d="M24 4l6 13 14 2-10 10 2.500 14L24 36.500 11.500 43 14 29 4 19l14-2z" fill="${on ? '#ffc21f' : '#0000'}" stroke="${on ? '#d9820b' : 'currentColor'}" stroke-width="3" stroke-linejoin="round"${on ? '' : ' opacity=".45"'}/>`, on ? 'on' : '');
const HEART = on => svg(`<path d="M24 42C10 32 5 25 5 17a10 10 0 0 1 19-4 10 10 0 0 1 19 4c0 8-5 15-19 25z" fill="${on ? '#ff5f7f' : '#0004'}" stroke="#fff6e8" stroke-width="3" stroke-linejoin="round"/>`);
const LOCK = svg('<path d="M15 22v-7a9 9 0 0 1 18 0v7" fill="none" stroke="currentColor" stroke-width="5"/><rect x="10" y="21" width="28" height="21" rx="6" fill="currentColor"/>');
const CHECK = svg('<path d="M9 25l10 11 20-24" fill="none" stroke="#2fae74" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'), CROSS = svg('<path d="M12 12l24 24M36 12L12 36" stroke="#d8405f" stroke-width="6" stroke-linecap="round"/>');
const SHARD = svg('<path d="M14 40A20 20 0 0 1 18 6" fill="none" stroke="#e0a21e" stroke-width="10" stroke-linecap="round"/><path d="M14 40A20 20 0 0 1 18 6" fill="none" stroke="#ffd95e" stroke-width="6" stroke-linecap="round"/><path d="M29 34a13 13 0 0 1 2-20" fill="none" stroke="#fff0a8" stroke-width="6" stroke-linecap="round"/><path d="M39 8l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#fff"/>'), CHEST = on => svg(`<path d="M7 20c0-8 5-11 17-11s17 3 17 11v19H7z" fill="${on ? '#e3b98a' : '#b56b32'}"/><path d="M7 21h34v5H7z" fill="${on ? '#c79a5e' : '#ffc93c'}"/><rect x="19" y="18" width="10" height="12" rx="3" fill="${on ? '#b88a52' : '#ffe27a'}"/>`);
const MODE = { race: '<path d="M10 6v37M10 8h28l-6 9 6 9H10" fill="#ff5f7f" stroke="#3b2340" stroke-width="4" stroke-linejoin="round"/>', duel: '<path d="M8 8l26 26M40 8L14 34M8 32l8 8M40 32l-8 8" stroke="#3b2340" stroke-width="6" stroke-linecap="round"/>', knock: '<path d="M24 5v24M14 20l10 11 10-11" fill="none" stroke="#e5486b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 42h32" stroke="#3b2340" stroke-width="6" stroke-linecap="round"/>', time: '<circle cx="24" cy="27" r="16" fill="#fff" stroke="#3b2340" stroke-width="5"/><path d="M24 17v11l7 4M19 5h10" stroke="#e5486b" stroke-width="5" fill="none" stroke-linecap="round"/>', chase: '<circle cx="24" cy="24" r="16" fill="#fff" stroke="#e5486b" stroke-width="5"/><circle cx="24" cy="24" r="5" fill="#e5486b"/><path d="M24 2v9M24 37v9M2 24h9M37 24h9" stroke="#3b2340" stroke-width="5" stroke-linecap="round"/>', flee: '<path d="M24 41C10 31 6 25 6 18a9 9 0 0 1 18-4 9 9 0 0 1 18 4c0 7-4 13-18 23z" fill="#ff5f7f" stroke="#3b2340" stroke-width="4"/>', coins: '<circle cx="24" cy="24" r="17" fill="#ffc21f" stroke="#d9820b" stroke-width="5"/><ellipse cx="24" cy="29" rx="7" ry="5" fill="#d9820b"/><circle cx="16" cy="21" r="3" fill="#d9820b"/><circle cx="24" cy="17" r="3" fill="#d9820b"/><circle cx="32" cy="21" r="3" fill="#d9820b"/>', show: '<path d="M24 4l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z" fill="#8f6be0" stroke="#3b2340" stroke-width="4" stroke-linejoin="round"/>' };
// 동굴 벽의 그림: 웃는 친구들과 등불, 그리고 맨 끝 언덕의 까만 점
const face = (x, y, c, e = '') => `<g stroke="#4a3550" stroke-width="2.500" stroke-linecap="round"><path d="${e === 'cat' ? `M${x - 15} ${y - 4}l2-18 10 8M${x + 15} ${y - 4}l-2-18-10 8` : e === 'long' ? `M${x - 9} ${y - 9}c-5-28 5-28 5-3M${x + 9} ${y - 9}c5-28-5-28-5-3` : `M${x - 17} ${y - 8}a6 6 0 1 1 9-8M${x + 17} ${y - 8}a6 6 0 1 0-9-8`}" fill="${c}"/><circle cx="${x}" cy="${y}" r="16" fill="${c}"/><path d="M${x - 6} ${y - 3}v2M${x + 6} ${y - 3}v2M${x - 7} ${y + 5}c4 5 10 5 14 0" fill="none"/></g>`;
const DRAWING = `<svg viewBox="0 0 400 230" role="img" aria-label="벽에 그린 축제 그림"><rect width="400" height="230" rx="14" fill="#f3e6cd"/><path d="M12 190c70-34 150-30 210-8 50 18 110-20 166-66v96a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z" fill="#9cc77a" stroke="#4a3550" stroke-width="3"/><path d="M20 40c90 40 170 36 250 4" fill="none" stroke="#4a3550" stroke-width="2.500"/>${[50, 105, 160, 215].map((x, i) => `<path d="M${x} ${[52, 65, 69, 62][i]}v9" stroke="#4a3550" stroke-width="2.500"/><ellipse cx="${x}" cy="${[72, 85, 89, 82][i]}" rx="11" ry="13" fill="${['#ff8a5c', '#ffd23e', '#ff9ebb', '#8fd0ff'][i]}" stroke="#4a3550" stroke-width="2.500"/>`).join('')}${face(62, 160, '#ffcf8f')}${face(110, 148, '#ffffff', 'long')}${face(160, 152, '#f7a64a', 'cat')}${face(210, 164, '#c7a6f0')}<path d="M130 112a14 14 0 0 1 28 0l4 9h-36z" fill="#ffc93c" stroke="#4a3550" stroke-width="2.500"/><circle cx="362" cy="124" r="8" fill="#241f3a"/><path d="M356 119l-1-8 6 4M368 119l1-8-6 4" fill="#241f3a"/></svg>`;
const EMOTE = { shock: '<path d="M24 6v22" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="40" r="4.500" fill="#fff"/>', happy: '<path d="M18 36V12l18-4v23" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><circle cx="13" cy="36" r="6" fill="#fff"/><circle cx="31" cy="31" r="6" fill="#fff"/>', sad: '<path d="M24 7c9 13 13 18 13 23a13 13 0 0 1-26 0c0-5 4-10 13-23z" fill="#fff"/>', angry: '<path d="M10 18c7 0 9-2 9-9M29 9c0 7 2 9 9 9M38 30c-7 0-9 2-9 9M19 39c0-7-2-9-9-9" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round"/>' };
const BABBLE = { otter: 520, panda: 330, bear: 235, sheep: 420, frog: 610, rabbit: 700, dog: 460, fox: 400, squirrel: 720, raccoon: 560, penguin: 640, princess: 580, girl: 600, dino: 270, midnight: 350, cat: 500, unicorn: 690, boy: 480 };

export class Tale {
  constructor(g) {
    this.g = g; this.ch = 0; this.i = 0; const { $ } = g;
    $('talk').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; A.unlock(); this.next(); });
    addEventListener('keydown', e => { if (!this.play_ || e.target.tagName === 'BUTTON' && e.code !== 'Escape') return; if (['Space', 'Enter', 'ArrowRight', 'KeyX'].includes(e.code)) { e.preventDefault(); if (!e.repeat) this.next(); } if (e.code === 'Escape') this.skip(); });
  }
  get story() { return this.g.save.story; }
  name(role) { const { save, me } = this.g, c = S.actor(role, me); return role === 'me' ? C.nameOf(save, me) : CHARS[c].name; }
  // --- 지도 ---
  open(i = Math.min(this.story.at, S.COUNT - 1)) { this.i = Math.min(i, this.story.at, S.COUNT - 1); this.ch = S.chapterAt(this.i); this.paint(); }
  paint() {
    const { $, COIN, num } = this.g, st = this.story, ch = S.CHAPTERS[this.ch], total = st.stars.reduce((a, m) => a + S.count(m), 0), got = S.chapterStars(st, this.ch), seen = st.at >= this.ch * 5;
    $('tale-sum').innerHTML = `${STAR(true)}<b>${total}</b><small>/ ${S.COUNT * 3}</small>`; $('tale-shards').innerHTML = S.CHAPTERS.map((_, i) => `<i class="${st.at >= i * 5 + 5 ? 'on' : ''}">${SHARD}</i>`).join('');
    $('tale-ch').innerHTML = S.CHAPTERS.map((c, i) => { const open = st.at >= i * 5; return `<button type="button" class="t-${c.theme}" data-ch="${i}" aria-pressed="${i === this.ch}" ${open ? '' : 'disabled'} aria-label="${i + 1}장 ${c.name}${open ? '' : ', 아직 잠겨 있어요'}"><small>${i + 1}장</small>${open ? `<b>${c.name}</b>` : LOCK}</button>`; }).join('');
    $('tale-head').innerHTML = `<h3>${ch.title}</h3><p>${ch.note}</p><div class="chests" style="--p:${got / 15 * 100}%"><i></i>${S.CHESTS.map(([n, pay], i) => `<span style="left:${n / 15 * 100}%" class="${st.chest[this.ch] > i ? 'on' : ''}">${CHEST(st.chest[this.ch] > i)}<small>${n}</small></span>`).join('')}</div>`;
    $('tale-path').innerHTML = ch.stages.map((s, i) => { const n = this.ch * 5 + i, open = seen && n <= st.at, boss = s.boss && CHARS[S.actor(s.boss.role, this.g.me)], m = st.stars[n]; return `<li><button type="button" data-i="${n}" class="${n === st.at ? 'now' : ''} ${i === 4 ? 'boss' : ''}" aria-pressed="${n === this.i}" ${open ? '' : 'disabled'} aria-label="${i + 1}화 ${s.name}"><i>${!open ? LOCK : boss ? `<img src="${this.g.face(CHARS.indexOf(boss), S.outfit(s.boss.role))}" alt="">` : svg(MODE[s.mode])}</i><span>${[1, 2, 4].map(b => STAR(m & b)).join('')}</span></button></li>`; }).join('');
    const s = S.STAGES[this.i], m = st.stars[this.i], b = s.boss, boss = b && S.actor(b.role, this.g.me), first = !m, e = this.i === st.at ? S.ease(st) : 0;
    $('tale-stage').innerHTML = `<div class="hd"><em>${svg(MODE[s.mode])}${MODES[s.mode].name}</em><h3>${s.i + 1}화. ${s.name}</h3></div><p>${HOW[s.mode]}</p>${b ? `<p class="foe"><img src="${this.g.face(boss, S.outfit(b.role))}" alt=""><span><b>${CHARS[boss].name}</b>${b.say}</span></p>` : ''}
      <ul>${[MODES[s.mode].main(s), ...s.goals.map(([k, n]) => GOALS[k].text(n))].map((t, i) => `<li>${STAR(m & 1 << i)}${t}</li>`).join('')}</ul><p class="pay">${first ? `<span>처음 깨면 ${COIN}<b>${num(s.pay)}</b></span>` : ''}<span>별 하나에 ${COIN}<b>${S.STAR}</b></span></p>${e ? '<p class="tip">상대가 조금 살살 달려 줄 거예요. 차고에서 카트를 강화하면 더 쉬워져요.</p>' : ''}`;
    $('tale-again').hidden = !m; $('tale-go').textContent = m ? '다시 달리기' : '출발!'; this.g.wallet();
    this.g.view.show = b ? { char: boss, kart: b.kart, look: S.outfit(b.role), name: CHARS[boss].name } : this.g.mine();
  }
  // --- 출전 ---
  plan(i) { const { save, me } = this.g, st = S.soften(S.STAGES[i], i === this.story.at ? S.ease(this.story) : 0); return { i, st, laps: lapsOf(st), rule: ruleOf(st), first: !this.story.stars[i], roster: S.rosterOf(st, { ...this.g.mine(), id: 0, human: true, perf: C.perf(save) }, { perf: k => C.perf(C.fresh(), k), look: c => this.g.rival(c), open: C.openChars(save) }) }; }
  // --- 대화 --- 다 읽거나 건너뛰면 끝나는 약속을 돌려준다
  talk(text) {
    const { $, view, me } = this.g, list = S.lines(text), roles = [...new Set(['me', ...list.map(l => l.who).filter(w => w !== '_')])];
    view.tale.open(roles.map((r, i) => ({ key: r, ...(r === 'me' ? this.g.mine() : { char: S.actor(r, me), kart: S.STAGES.find(s => s.boss?.role === r)?.boss.kart ?? i % 3, look: S.outfit(r), name: this.name(r) }) }))); view.tale.party = /_:ring/.test(text) && list.length > 9;
    return new Promise(done => { this.play_ = { list, n: -1, done, shown: 0, text: '' }; $('talk').hidden = false; this.step(); });
  }
  step() {
    const p = this.play_, { $, me } = this.g; if (++p.n >= p.list.length) return this.finish(); const l = p.list[p.n], c = l.who === '_' ? null : S.actor(l.who, me);
    p.text = S.fill(l.text, r => this.name(r)); p.shown = 0; p.pitch = c === null ? 0 : BABBLE[CHARS[c].id] || 480; this.g.view.tale.line(l);
    $('talk').className = l.who === '_' ? 'tell' : l.who === 'me' ? 'mine' : ''; const e = Object.keys(EMOTE).find(k => l.mood.includes(k)); $('talk-who').innerHTML = c === null ? '' : `<img src="${this.g.face(c, l.who === 'me' ? C.lookOf(this.g.save, me) : S.outfit(l.who))}" alt=""><b>${this.name(l.who)}</b>${e ? `<i class="${e}">${svg(EMOTE[e])}</i>` : ''}`; $('talk-art').hidden = !l.mood.includes('draw'); if (l.mood.includes('draw')) $('talk-art').innerHTML = DRAWING;
    $('talk-text').innerHTML = `<span></span><span class="rest"></span>`; if (l.mood.includes('ring')) A.sfx('ring'); if (l.mood.includes('shard')) A.sfx('ready'); if (l.mood.includes('gone')) A.sfx('fall'); this.type(0);
  }
  type(dt) {
    const p = this.play_; if (!p) return; const box = this.g.$('talk-text'), was = Math.floor(p.shown); p.shown = Math.min(p.text.length, p.shown + dt * 30); const n = Math.floor(p.shown);
    if (n !== was || !dt) { box.firstChild.textContent = p.text.slice(0, n); box.lastChild.textContent = p.text.slice(n); if (p.pitch && n > was && n % 2 && /[가-힣A-Za-z0-9]/.test(p.text[n - 1])) A.sfx('talk', p.pitch * (.92 + (p.text.charCodeAt(n - 1) % 9) * .022)); }
    const end = n >= p.text.length; this.g.view.tale.say = !end; this.g.$('talk').classList.toggle('done', end);
  }
  next() { const p = this.play_; if (!p) return; if (p.shown < p.text.length) { p.shown = p.text.length - 1e-6; this.type(1); } else { A.sfx('tap'); this.step(); } }
  skip() { if (this.play_) { A.sfx('tap'); this.finish(); } }
  finish() { const p = this.play_; this.play_ = null; this.g.$('talk').hidden = true; this.g.$('talk-art').hidden = true; p.done(); }
  // --- 달리는 중 ---
  start(plan, world, focus) { this.plan_ = plan; this.judge = new Judge(plan.st, world, focus); this.last = {}; this.tock = 99; const { $ } = this.g; $('goals').innerHTML = `<p class="main"></p><p></p><p></p>`; $('goals').hidden = false; $('clock').hidden = true; this.low = false; $('place').classList.toggle('solo', world.karts.length < 2 || ['chase', 'flee'].includes(plan.st.mode)); this.versus(plan); }
  versus({ st }) { const { $, me, save } = this.g, b = st.boss; $('versus').hidden = !b; if (!b) return; const c = S.actor(b.role, me); $('versus').innerHTML = `<div><img src="${this.g.face(me, C.lookOf(save, me))}" alt=""><b>${C.nameOf(save, me)}</b></div><i>VS</i><div><img src="${this.g.face(c, S.outfit(b.role))}" alt=""><b>${CHARS[c].name}</b></div><p>${b.say}</p>`; }
  stop() { this.judge = null; const { $ } = this.g; $('goals').hidden = $('clock').hidden = $('versus').hidden = true; $('place').classList.remove('solo'); }
  set(k, v, f) { if (this.last[k] !== v) { const was = this.last[k]; this.last[k] = v; f(v, was); } }
  hud(w) {
    const j = this.judge, { $ } = this.g, s = j.s, rows = $('goals').children, [now, need] = j.main; if (w.t > -3.2 && !$('versus').hidden) $('versus').hidden = true;
    const count = { chase: `${now}/${need}`, coins: `${now}/${need}`, show: `${now}/${need}` }[s.mode] || '';
    this.set('m', count + j.ok, () => { rows[0].innerHTML = `${j.ok ? CHECK : svg(MODE[s.mode])}<span>${MODES[s.mode].main(s)}</span>${count ? `<em>${count}</em>` : ''}`; });
    [0, 1].forEach(i => { const e = j.extra(i); this.set('e' + i, e.state + e.now, (v, was) => { rows[i + 1].className = e.state; rows[i + 1].innerHTML = `${e.state === 'no' ? CROSS : STAR(e.state === 'ok')}<span>${e.text}</span>${e.count && !e.state ? `<em>${e.now}/${e.need}</em>` : ''}`; if (was !== undefined && e.state === 'ok' && !j.done) { A.sfx('star', i); rows[i + 1].classList.add('won'); } }); });
    if (j.done) return; const m = s.mode, clock = ['time', 'coins', 'show', 'chase', 'knock'].includes(m), sec = Math.ceil(j.left), foe = w.karts.find(k => k.role === 'run') || (m === 'duel' && w.karts[1]);
    if (clock && w.t > 0 && sec <= 5 && sec < this.tock && sec > 0) A.sfx('tick'); this.tock = sec;
    const html = (clock ? `<strong>${sec}</strong>` : '') + (m === 'knock' ? `<span>남은 카트 <b>${j.alive}</b></span>` : m === 'flee' ? `<span>${Array.from({ length: s.need }, (_, i) => HEART(i < now)).join('')}</span>` : m === 'chase' ? `<b>${foe.prog > j.k.prog ? '앞' : '뒤'} ${Math.round(Math.abs(foe.prog - j.k.prog) / 2) * 2}m</b><span class="hp"><img src="${this.g.face(foe.char, foe.look)}" alt="">${Array.from({ length: need }, (_, i) => `<i class="${i < need - now ? 'on' : ''}"></i>`).join('')}</span>` : m === 'duel' ? `<span class="hp"><img src="${this.g.face(foe.char, foe.look)}" alt=""><b>${foe.prog > j.k.prog ? '앞' : '뒤'} ${Math.round(Math.abs(foe.prog - j.k.prog))}m</b></span>` : '');
    this.set('c', html, () => { $('clock').hidden = !html; $('clock').innerHTML = html; }); const low = clock && w.t > 0 && sec <= (m === 'knock' ? 3 : 10); if (low !== this.low) { this.low = low; $('clock').classList.toggle('low', low); }
  }
  // --- 결과 ---
  result(pay) {
    const { $, view } = this.g, { i, st } = this.plan_, j = this.judge, ok = pay.ok, last = i === S.COUNT - 1, n = S.count(pay.stars);
    const WHY = { time: '시간이 다 됐어요.', rank: st.mode === 'duel' ? '상대가 먼저 들어왔어요.' : `${j.k.rank}위로 들어왔어요.`, hits: '세 번 맞아서 잡히고 말았어요.', out: '꼴찌가 되어서 탈락했어요.' }, f = this.story.fails;
    $('te-title').textContent = ok ? pay.chapter ? `${S.chapterAt(i) + 1}장을 끝냈어요!` : n === 3 ? '완벽해요!' : '성공이에요!' : '아쉬워요'; $('te-sub').textContent = ok ? `${st.i + 1}화. ${st.name}` : (WHY[j.why] || '') + (f >= 2 ? ' 상대가 조금 살살 달려 줄 거예요.' : f === 1 ? ' 한 번 더 해 볼까요?' : '');
    $('te-stars').innerHTML = [1, 2, 4].map((b, q) => `<li class="${pay.stars & b ? 'on' : ''}" style="--i:${q}">${STAR(pay.stars & b)}<span>${q ? j.extra(q - 1).text : MODES[st.mode].main(st)}</span></li>`).join(''); [1, 2, 4].forEach((b, q) => { if (pay.stars & b) setTimeout(() => A.sfx('star', q), 350 + q * 260); });
    const G = []; if (pay.chapter) G.push([SHARD, '울림 조각', `${S.chapterAt(i) + 1}개째 모았어요`]); if (pay.gift) for (const [slot, list] of Object.entries(WEAR)) for (const w of list) if (w.from === S.chapterAt(i) + 1) G.push([`<img src="${view.thumb(slot, w.id)}" alt="">`, w.name, '꾸미기에서 입어 봐요']); if (pay.friend >= 0) G.push([`<img src="${this.g.face(pay.friend, PLAIN)}" alt="">`, CHARS[pay.friend].name, '이제 함께 달릴 수 있어요']); if (pay.kart >= 0) G.push([svg('<circle cx="24" cy="26" r="17" fill="#ffc93c" stroke="#d9820b" stroke-width="4"/><path d="M8 25h32" stroke="#d9820b" stroke-width="4"/><circle cx="24" cy="33" r="4" fill="#5b3310"/><circle cx="24" cy="6" r="4" fill="none" stroke="#d9820b" stroke-width="3"/>'), C.KARTS[pay.kart].name, '새 카트를 받았어요']);
    $('te-gifts').innerHTML = G.map(([p, t, d], q) => `<li style="--i:${q + 3}">${p}<span><b>${t}</b>${d}</span></li>`).join(''); $('te-gifts').hidden = !G.length;
    $('te-pay').innerHTML = pay.rows.map(([t, v], q) => `<li style="--i:${q}">${t}<b>+${v}</b></li>`).join(''); this.g.tally($('te-sum'), pay.total); $('te-earn').hidden = !pay.rows.length;
    $('te-next').textContent = !ok ? '다시 도전' : last ? '한 번 더 달리기' : S.chapterAt(i + 1) !== S.chapterAt(i) && pay.chapter ? `${S.chapterAt(i) + 2}장으로` : '다음 이야기'; $('te-garage').hidden = ok || f < 2;
  }
}
