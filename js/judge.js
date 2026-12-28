// 스토리 임무의 심판. 목표가 이루어졌는지, 시간이 다 됐는지 지켜보고 경기를 끝낸다. 화면 코드에 의존하지 않는다.
export const MODES = {
  race: { name: '순위전', main: s => s.need === 1 ? '1위로 들어오기' : `${s.need}위 안에 들어오기` },
  duel: { name: '맞대결', main: () => '상대보다 먼저 들어오기' },
  knock: { name: '탈락전', main: () => '마지막까지 남기' },
  time: { name: '시간 도전', main: () => '시간 안에 들어오기' },
  chase: { name: '추격전', main: s => `${s.need}번 맞혀서 멈추기` },
  flee: { name: '도망', main: s => `${s.need}번 맞기 전에 들어오기` },
  coins: { name: '토큰 모으기', main: s => `토큰 ${s.need}개 모으기` },
  show: { name: '묘기 대회', main: s => `멋짐 점수 ${s.need}점` },
};
// 어떻게 하는 임무인지 한 줄로
export const HOW = {
  race: '아이템과 드리프트로 앞서 나가요.', duel: '단둘이 달려요. 상대의 특기를 조심해요.', knock: '시간이 될 때마다 꼴찌가 한 명씩 빠져요.', time: '토큰을 주우면 시간이 늘어나요.',
  chase: '아이템으로 맞히거나, 부스트를 켠 채 들이받아요.', flee: '뒤에서 털실공이 날아와요. 피하고 막아요.', coins: '자석을 쓰면 한꺼번에 모을 수 있어요.', show: '드리프트 2점, 분홍 불꽃 5점, 묘기 4점, 질주 5점',
};
// 별을 더 주는 목표: [글, 지금 값]. max는 넘으면 안 되는 목표, end는 끝나 봐야 아는 목표
export const GOALS = {
  drift: { text: n => `드리프트 부스트 ${n}번`, now: j => j.k.did.drift }, pink: { text: n => `분홍 불꽃 부스트 ${n}번`, now: j => j.k.did.pink }, trick: { text: n => `점프 묘기 ${n}번`, now: j => j.k.did.trick },
  coins: { text: n => `토큰 ${n}개 줍기`, now: j => j.k.did.coins }, rush: { text: n => `전력 질주 ${n}번`, now: j => j.k.did.rush }, pass: { text: n => `${n}번 추월하기`, now: j => j.k.did.pass }, got: { text: n => `상대를 ${n}번 맞히기`, now: j => j.k.did.got },
  chain: { text: n => `연속 부스트 ×${n}`, now: j => j.k.did.chain }, score: { text: n => `멋짐 점수 ${n}점`, now: j => j.score },
  safe: { text: n => n ? `${n}번 넘게 맞지 않기` : '한 번도 맞지 않기', now: j => j.k.hits, max: true }, first: { text: () => '1위로 들어오기', now: j => +(j.k.rank === 1), end: true },
  left: { text: n => `${n}초 남기고 끝내기`, now: j => j.left, end: true }, fast: { text: n => `${n}초 안에 끝내기`, now: j => j.time, max: true },
};
const LONG = { knock: 1, chase: 1, coins: 1, show: 1 }; // 바퀴 수가 아니라 다른 것으로 끝나는 임무
export const lapsOf = s => LONG[s.mode] ? 99 : s.laps || 2;
export const ruleOf = s => ({ ram: s.mode === 'chase', items: s.items });

export class Judge {
  constructor(stage, world, me) { Object.assign(this, { s: stage, w: world, k: world.karts[me], left: stage.limit || 0, time: 0, done: false, ok: false, why: '', coins: 0, out: null }); if (stage.mode === 'knock') this.left = stage.gap + 5; }
  get foe() { return this.w.karts.find(k => k.role === 'run'); }
  get score() { const d = this.k.did; return d.drift * 2 + d.pink * 3 + d.trick * 4 + d.rush * 5; }
  get alive() { return this.w.karts.filter(k => !k.out).length; }
  // 으뜸 목표가 얼마나 됐는지 [지금, 목표]
  get main() {
    const s = this.s, k = this.k; return { race: () => [k.rank, s.need], duel: () => [k.rank, 1], knock: () => [this.alive, 1], time: () => [Math.min(k.prog, 1e9), 1], chase: () => [this.foe?.hits || 0, s.need], flee: () => [s.need - k.hits, s.need], coins: () => [k.did.coins, s.need], show: () => [this.score, s.need] }[s.mode]();
  }
  // 덤 목표: { text, now, need, state: 'ok' 이룸 · 'no' 놓침 · '' 아직 }
  extra(i) {
    if (this.list) return this.list[i];
    const [key, need] = this.s.goals[i], G = GOALS[key], now = G.now(this), good = G.max ? now <= need : now >= need;
    return { text: G.text(need), now: Math.floor(now), need, count: !G.max && !G.end && need > 1, state: G.max ? good ? this.done ? 'ok' : '' : 'no' : good && (!G.end || this.done) ? 'ok' : this.done ? 'no' : '' };
  }
  get stars() { return this.ok ? 1 | (this.extra(0).state === 'ok' ? 2 : 0) | (this.extra(1).state === 'ok' ? 4 : 0) : 0; }
  end(ok, why = '') { this.done = true; this.ok = ok; this.why = why; this.list = [this.extra(0), this.extra(1)]; // 끝난 순간의 기록을 남긴다
    if (!this.k.fin) this.k.fin = Math.max(.01, this.w.t); }
  step(dt) {
    const { s, w, k } = this; this.out = null; if (this.done || w.t <= 0) return; this.time = k.fin || w.t; const m = s.mode;
    if (m === 'race' || m === 'duel') { if (k.fin) this.end(k.rank <= (s.need || 1), 'rank'); else if (m === 'duel' && w.karts.some(o => o !== k && o.fin)) this.end(false, 'rank'); return; }
    if (m === 'time' && k.did.coins > this.coins) { this.left += (k.did.coins - this.coins) * (s.plus || .4); this.coins = k.did.coins; }
    if (m === 'flee') { if (k.hits >= s.need) return this.end(false, 'hits'); if (k.fin) this.end(true); return; }
    if (m === 'time' && k.fin) return this.end(true);
    if (m === 'chase' && this.foe.hits >= s.need || m === 'coins' && k.did.coins >= s.need || m === 'show' && this.score >= s.need) return this.end(true);
    this.left -= dt; if (this.left > 0) return;
    if (m !== 'knock') { this.left = 0; return this.end(false, 'time'); }
    const last = w.karts.filter(o => !o.out).sort((a, b) => a.prog - b.prog)[0]; this.left = s.gap; if (last === k) return this.end(false, 'out');
    w.knock(last); this.out = last; k.rank = Math.min(k.rank, this.alive); if (this.alive === 1) this.end(true);
  }
}
