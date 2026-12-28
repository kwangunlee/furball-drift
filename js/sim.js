// 레이스 규칙. DOM/three 없이 돌아가므로 node에서도 시험할 수 있다.
// ctrl: 'local' 이 기기가 조종 · 'ai' 이 기기가 계산 · 'remote' 다른 기기가 계산해서 보내줌
import { track, at, project, ds, wrap, HALF, LIMIT, PADS, BOXES, RAMPS, COINS, ICE, GUST, within } from './track.js';
export const LAPS = 3;
// 순위에 따라 나오는 정도: [1위, 2~4위, 5위부터]
export const ITEM = {
  tuna: [1, 3, 3], cans: [0, 1, 3], yarn: [0, 4, 3], soap: [4, 2, 0], burr: [3, 2, 1], bell: [4, 2, 1],
  fluff: [0, 0, 3], spring: [2, 2, 2], magnet: [3, 2, 1], rod: [0, 2, 3], nap: [0, 1, 2], paw: [0, 0, 2],
};
export const ITEMS = Object.keys(ITEM);
// 맞은 종류마다 [못 움직이는 시간, 느려지는 정도]
export const OUCH = { yarn: [1.35, 2.6], soap: [1.25, 1.2], burr: [.75, 1.5], fluff: [1.2, 2.2], paw: [1.4, 2], ram: [1.15, 1.7] }; // ram: 추격전에서 부스트로 들이받힘
const KIND = Object.keys(OUCH), TIMERS = ['shield', 'big', 'mag', 'nap', 'pull', 'drag']; // TIMERS: 방장이 재는 시간들
export const PAW = 1.7; // 왕발이 떨어지기까지
export const LEVELS = [.4, 1, 1.9]; // 드리프트 단계별 필요 시간(초)
const BOOST = [0, .7, 1.25, 2];
const MAX = 36, SIDE = 15; // 기본 최고 속도, 핸들을 끝까지 꺾었을 때 옆으로 가는 속도(초속 m)
// 조종 도우미: 0 직접 · 1 조금 · 2 많이. 도우미가 커브를 따라 돌아주면 사람은 좌우 위치만 고르면 된다
export const HELP = [.3, .65, 1];
export const STOCK = { top: 1, acc: 1, turn: 1, drift: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const AI_SPEED = [.8, .885, .925];
export const chargeLevel = c => LEVELS.filter(l => c >= l).length;

export class World {
  // pace: AI 속도 배율(대회에서 난이도보다 우선)
  // laps: 바퀴 수 · rule: 스토리 임무의 규칙 { ram, items }
  constructor({ roster, auth = true, level = 1, pace = AI_SPEED[level], rnd = Math.random, laps = LAPS, rule = null }) {
    Object.assign(this, { auth, level, pace, rnd, laps, rule, t: -6.5, shots: [], nextId: 1 });
    this.boxes = BOXES.map(() => 0); this.last = { nap: -99, paw: -99 }; this.coins = COINS.map(() => 0);
    // 사람은 뒤쪽에서 출발한다
    const person = i => roster[i].role === 'hunt' ? 2 : +(roster[i].ctrl === 'local' || !!roster[i].human); // 추격자는 사람보다도 뒤
    const order = roster.map((r, i) => i).sort((a, b) => person(a) - person(b) || a - b);
    this.karts = roster.map((r, i) => {
      const slot = order.indexOf(i), s = -7 - slot * 4.5 + (r.role === 'run' ? 26 : 0) - (r.role === 'hunt' ? 8 : 0), p = at(s, slot % 2 ? 3.6 : -3.6);
      return {
        i, kart: 0, perf: STOCK, help: 2, ...r, x: p.x, z: p.z, h: p.h, y: p.y, v: 0, steer: 0, drift: 0, charge: 0, hop: 0, alt: 0, vy: 0, trick: 0, held: false, holdT: 0, draft: 0, chain: 0, rush: 0, turbo: 0, boost: 0,
        did: { trick: 0, drift: 0, chain: 0, rush: 0, coins: 0, draft: 0, pass: 0, got: 0, pink: 0 }, out: 0, tw: 5, spin: 0, // did: 이번 판 기록
        inv: 0, item: null, left: 0, roll: 0, shield: 0, big: 0, mag: 0, nap: 0, woke: 0, pull: 0, drag: 0, hook: -1, hits: 0, ow: 'yarn', by: -1, gifts: 0, gift: 'tuna', prog: s, fin: 0,
        rank: slot + 1, ...project(p.x, p.z), skill: .97 + ((i * 7) % 8) * .008, lane: ((i * 5) % 7 - 3) * 1.3, wait: 0, lean: 0,
      };
    });
  }
  aiInput(k) {
    if (k.role === 'run') k.lane = Math.sin(k.prog * .021) * 5.5; // 도망자는 좌우로 피한다
    const curv = at(k.s + 6 + k.v * .3).curv, steer = clamp((clamp(k.lane, -6, 6) - k.lat) * .16, -1, 1); // 늘 도우미 2로 달리므로 차선만 고른다
    const drift = Math.abs(curv) > (k.drift ? .009 : .021) && this.level > 0;
    if (k.alt > 0) return { steer, drift: k.vy < 4 && (k.i + Math.floor(k.prog / 50)) % 3 > 0 }; // 가끔 묘기를 부린다
    return { steer, drift };
  }
  topSpeed(k) {
    let m = MAX * k.perf.top; const role = k.role && this.karts.find(o => o.human);
    if (role) m = MAX * this.pace * this.leash(k, role);
    else if (k.ctrl === 'ai' && !k.human) {
      m *= this.pace * k.skill;
      const people = this.karts.filter(o => o.human && !o.fin);
      if (people.length) { // 너무 벌어지지 않게 살짝 맞춰준다
        const gap = k.prog - Math.max(...people.map(o => o.prog));
        m *= gap > 0 ? 1 - Math.min(.09, gap * .0022) : 1 + Math.min(.05, -gap * .0006);
      }
    }
    if (within(GUST, k.s)) m *= 1.1; // 등을 미는 바람
    if (k.nap > k.woke && !k.big) m *= .74; if (k.drag > 0) m *= .84;
    if (k.big > 0) return m * 1.32;
    if (k.turbo > 0) return m * 1.52;
    if (k.boost > 0 || k.pull > 0) return m * 1.38;
    return Math.abs(k.lat) > HALF + .6 ? m * .86 : m; // 풀밭은 조금만 느리다
  }
  // 추격전의 도망자(run)와 도망칠 때의 추격자(hunt)는 거리를 보며 빠르기를 바꾼다
  leash(k, p) {
    const d = k.prog - p.prog; if (k.role === 'run') return d < 0 ? 1.3 : d < 7 ? 1.08 : d < 14 ? 1 : d < 28 ? .93 : d < 55 ? .84 : .68;
    return d > 0 ? .74 : d > -7 ? .92 : d > -16 ? 1 : d > -45 ? 1.07 : 1.3;
  }
  drive(k, inp, dt) {
    if (this.t < 0) {
      k.v = 0; k.steer += (inp.steer - k.steer) * Math.min(1, dt * 11); k.holdT = inp.drift ? k.holdT + dt : 0; k.held = inp.drift; return;
    }
    if (k.holdT) { if (k.holdT < 1.05) k.boost = 1.3; k.holdT = 0; } // '1'에 맞춰 누르면 출발 부스트
    const press = inp.drift && !k.held; k.held = inp.drift;
    if (!k.nap) k.woke = 0; else if (press) k.woke += .7; // 졸릴 때 드리프트를 톡톡 누르면 빨리 깬다
    let { steer, drift } = inp;
    if (k.spin > 0) { k.spin -= dt; k.v *= Math.exp(-OUCH[k.ow][1] * dt); steer = 0; drift = false; k.drift = 0; k.charge = 0; }
    k.steer += (steer - k.steer) * Math.min(1, dt * 16);
    k.hop = Math.max(0, k.hop - dt);
    if (k.alt > 0 || k.vy > 0) { // 공중
      k.vy -= 23 * dt; k.alt += k.vy * dt;
      if (press && !k.trick && k.spin <= 0) k.trick = 1;
      if (k.alt <= 0) { if (k.trick && k.spin <= 0) { k.boost = Math.max(k.boost, 1); k.did.trick++; this.gain(k, 14); } k.alt = k.vy = k.trick = 0; }
      drift = false; steer *= .45;
    }
    const road = at(k.s), off = wrap(k.h - road.h), w = k.ctrl === 'ai' || k.fin ? 1 : HELP[k.help] ?? 1, bend = -Math.sign(road.curv), tight = Math.abs(road.curv); // bend: 길이 굽는 쪽 (+오른쪽)
    if (drift && !k.drift && k.v > 13) { // 커브에서는 핸들을 꺾지 않아도 길이 굽는 쪽으로 미끄러진다
      const d = Math.abs(steer) > .35 ? Math.sign(steer) : tight > .012 ? bend : Math.abs(steer) > .15 ? Math.sign(steer) : 0; // 꺾은 쪽이 먼저
      if (d) { k.drift = d; k.charge = 0; k.hop = .28; }
    }
    if (w === 1 && k.drift && tight > .012 && bend !== k.drift && steer * k.drift < .3) drift = false; // 반대 커브가 나오면 알아서 끝내고 방향을 바꾼다
    let turn = k.steer * 1.35 * k.perf.turn * Math.min(1, k.v / 10), push = tight * k.v * k.v * .042 / k.perf.turn; // 빠를수록 커브 바깥으로 밀린다
    if (k.drift) {
      if (!drift || k.v < 10) {
        const l = chargeLevel(k.charge);
        if ((!drift || k.alt > 0) && l) { // 부스트가 끝나기 전에 또 터뜨리면 점점 길어진다
          k.chain = k.boost > 0 ? k.chain + 1 : 1; k.boost = Math.max(k.boost, BOOST[l] + Math.min(3, k.chain - 1) * .25);
          k.did.drift++; if (l === 3) k.did.pink++; k.did.chain = Math.max(k.did.chain, k.chain); this.gain(k, l * 9);
        }
        k.drift = 0; k.charge = 0;
      } else {
        turn = k.drift * (.8 + .6 * k.steer * k.drift) * k.perf.turn; push *= .1;
        k.charge += dt * (within(ICE, k.s) ? 1.7 : tight > .01 ? 1 : .65) * (1 + .2 * k.steer * k.drift) * k.perf.drift;
      }
    }
    let rate = -turn;
    if (w && !(k.spin > 0)) { // 길 방향을 따라가면서, 핸들은 길에서 벗어나는 각도로 쓴다
      let aim = -(k.steer * (k.drift ? .8 : 1) + k.drift * .12) * Math.min(.6, SIDE / Math.max(8, k.v)) * k.perf.turn;
      const out = -Math.sign(aim) * k.lat; // 길 가장자리로 얼마나 가고 있나 (+바깥쪽)
      k.lean = out > HALF - 2 && Math.abs(k.steer) > .6 ? k.lean + dt : 0;
      if (w === 1) { if (out > 0 && k.lean < .35) aim *= clamp((HALF + 1.2 - out) / 2.6, 0, 1); if (Math.abs(k.lat) > HALF - .5) { push *= .2; if (k.lean < .35) aim += Math.sign(k.lat) * .1; } } // 가장자리에서 잡아주되, 계속 밀면 가고 싶은 대로 보내준다
      if (out < -HALF) aim *= 1.35; // 풀밭에서 길로 돌아올 때는 더 잘 꺾인다
      const ride = road.curv * k.v * Math.cos(off) / Math.max(.5, 1 + k.lat * road.curv) + clamp((aim - off) * 8, -2.8, 2.8) * Math.min(1, k.v / 6);
      rate += (ride - rate) * w;
    }
    k.h = wrap(k.h + rate * dt);
    const top = this.topSpeed(k);
    if (!(k.spin > 0)) k.v += (top - k.v) * Math.min(1, dt * (k.v > top ? 1.5 : k.boost > 0 || k.big > 0 || k.pull > 0 ? 5 : 1.25 * k.perf.acc));
    k.boost = Math.max(0, k.boost - dt); if (!k.boost) k.chain = 0;
    k.turbo = Math.max(0, Math.min(k.boost, k.turbo - dt));
    const slip = k.drift * k.v * .05 * (1 - w) - (k.alt > 0 ? 0 : bend * push * w); // 바깥으로 살짝 미끄러진다 (+오른쪽)
    k.x += (Math.sin(k.h) * k.v - Math.cos(road.h) * slip) * dt;
    k.z += (Math.cos(k.h) * k.v + Math.sin(road.h) * slip) * dt;
    this.locate(k);
    if (k.alt <= 0 && k.v > 14) for (const r of RAMPS) if (Math.abs(ds(k.s, r.s)) < 1.4 && Math.abs(k.lat - r.lat) < r.w) { k.vy = (6.5 + k.v * .114) * (track.def.jump || 1); k.alt = .01; k.hop = 0; }
    // 앞 카트 뒤에 붙으면 바람을 덜 받는다
    const tow = k.v > 22 && this.karts.some(o => { const d = ds(o.s, k.s); return o !== k && !o.out && d > 3 && d < 13 && Math.abs(o.lat - k.lat) < 1.7; });
    k.draft = Math.max(0, k.draft + (tow ? dt : -dt * 2)); if (k.draft > 1.3) { k.draft = 0; k.boost = Math.max(k.boost, .9); k.did.draft++; this.gain(k, 12); }
    if (k.ctrl === 'local' && !k.fin) this.collect(k);
    if (k.ctrl === 'ai' && !k.fin && !k.human) { this.gain(k, dt * 2.5); if (k.rush >= 100 && Math.abs(at(k.s + 25).curv) < .012 && !k.alt) this.blast(k); }
    if (Math.abs(k.lat) > LIMIT) {
      const side = Math.sign(k.lat), p = at(k.s, side * LIMIT), off = wrap(k.h - p.h);
      k.x = p.x; k.z = p.z; k.lat = side * LIMIT;
      if (Math.sin(off) * side < 0) { // 울타리 쪽을 보고 있으면 조금 느려지면서 미끄러지듯 방향이 펴진다
        k.v *= 1 - Math.min(.9, Math.abs(Math.sin(off)) * 1.8 * dt);
        k.h = wrap(k.h - Math.sin(off) * Math.min(1, 9 * dt) + (Math.cos(off) < 0 ? side * dt * 2 : 0));
        if (k.drift === side) { k.drift = 0; k.charge = 0; }
      }
    }
    for (const p of PADS) if (k.alt < .5 && Math.abs(ds(k.s, p.s)) < 3.5 && Math.abs(k.lat - p.lat) < 2.6) k.boost = Math.max(k.boost, .95);
  }
  gain(k, n) { k.rush = Math.min(100, k.rush + n); }
  // 토큰은 각자 자기 기기에서 줍는다. 남이 먼저 가져가지 않는다
  collect(k) {
    const g = k.mag > 0, L = g ? 9 : 2.6, W = g ? 20 : 2.1, H = g ? 9 : 1.9; // 자석이 있으면 멀리서도 붙는다
    COINS.forEach((c, i) => { if (!this.coins[i] && Math.abs(ds(c.s, k.s)) < L && Math.abs(c.lat - k.lat) < W && Math.abs(c.up - k.alt) < H) { this.coins[i] = 12; k.did.coins++; this.gain(k, 3); } });
  }
  // 게이지가 가득 차면 쓰는 전력 질주
  blast(k) {
    if (k.rush < 100 || k.spin > 0 || k.fin || this.t < 0) return false;
    k.rush = 0; k.turbo = 2.6; k.boost = Math.max(k.boost, 2.6); k.did.rush++; return true;
  }
  locate(k) {
    const p = project(k.x, k.z, k.idx);
    k.prog += ds(p.s, k.s);
    Object.assign(k, p);
    k.y = at(k.s).y;
  }
  bump(dt) {
    for (const a of this.karts) for (const b of this.karts) {
      if (a.i >= b.i || a.out || b.out) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, r = 2.3 + (a.big > 0) + (b.big > 0);
      if (d >= r || Math.abs(a.alt - b.alt) > 1.3) continue;
      const push = (r - d) * Math.min(1, dt * 14) / 2, nx = dx / d, nz = dz / d;
      if (a.ctrl !== 'remote') { a.x -= nx * push; a.z -= nz * push; }
      if (b.ctrl !== 'remote') { b.x += nx * push; b.z += nz * push; }
      if (this.auth && (a.big > 0) !== (b.big > 0)) a.big > 0 ? this.hit(b, 'fluff', a.i) : this.hit(a, 'fluff', b.i);
      if (this.auth && this.rule?.ram) { const [h, f] = a.human ? [a, b] : [b, a]; if (h.human && h.boost > 0 && f.role === 'run') this.hit(f, 'ram', h.i); }
    }
  }
  hit(k, kind, by = -1) {
    if (k.inv > 0 || k.big > 0 || k.out) return;
    k.inv = 2.6;
    if (k.shield > 0) { k.shield = 0; this.give(k, 'bell'); return; } // 방패는 막으면서 살짝 밀어준다
    k.hits++; k.ow = kind; k.by = by; k.nap = k.pull = 0; const o = this.karts[by]; if (o && o !== k) { this.gain(o, 8); o.did.got++; }
    if (k.ctrl !== 'remote') this.applyHit(k);
  }
  applyHit(k) { k.spin = OUCH[k.ow][0]; k.boost = k.turbo = 0; k.drift = 0; k.charge = 0; }
  // 조종하는 기기에서 바로 느껴야 하는 효과는 give로 건넨다
  give(k, kind) { k.gifts++; k.gift = kind; if (k.ctrl !== 'remote') this.applyGift(k); }
  applyGift(k) {
    if (k.gift === 'spring') { k.vy = 12.5; k.alt = Math.max(k.alt, .01); k.trick = 0; k.hop = 0; k.drift = 0; k.charge = 0; k.boost = Math.max(k.boost, 1.3); }
    else k.boost = Math.max(k.boost, { tuna: 1.7, cans: 1, sling: .9, bell: .5 }[k.gift] || 0);
  }
  ahead(k) { let best = null, gap = 120; for (const o of this.karts) { const d = o.prog - k.prog; if (o !== k && !o.fin && !o.out && d > 5 && d < gap) { gap = d; best = o; } } return best; }
  behind(k, r) { return this.karts.some(o => o !== k && !o.out && o.prog < k.prog && k.prog - o.prog < r); }
  use(k) {
    if (!k.item || k.spin > 0 || k.fin || this.t < 0) return false;
    const it = k.item, lay = (type, back, lat, life) => { const s = k.s - back, l = clamp(lat, -HALF, HALF), q = at(s, l); this.shots.push({ id: this.nextId++, type, own: k.i, life, safe: life - 1, s, lat: l, x: q.x, z: q.z }); };
    if (--k.left <= 0) { k.item = null; k.left = 0; } else k.wait = .8 + this.rnd() * 1.5;
    if (it === 'tuna' || it === 'cans' || it === 'spring') this.give(k, it);
    if (it === 'bell') k.shield = 9;
    if (it === 'fluff') k.big = 5.5;
    if (it === 'magnet') k.mag = 8;
    if (it === 'yarn') this.shots.push({ id: this.nextId++, type: 'yarn', own: k.i, hunt: k.role === 'hunt', s: k.s + 3, lat: k.lat, life: 6, x: k.x, z: k.z });
    if (it === 'soap') lay('soap', 4, k.lat, 40);
    if (it === 'burr') for (const d of [-3.2, 0, 3.2]) lay('burr', 4 + Math.abs(d) * .5, k.lat + d, 32);
    if (it === 'rod') { const o = this.ahead(k); if (o) { k.pull = 2.6; k.hook = o.i; o.drag = 1.3; } else this.give(k, 'sling'); }
    if (it === 'nap') { this.last.nap = this.t; this.karts.filter(o => o.prog > k.prog && !o.fin && !o.out && !(o.inv > 0) && !o.big).sort((a, b) => a.prog - b.prog).slice(0, 3).forEach(o => { if (o.shield > 0) o.shield = 0; else { o.nap = 3.2; o.woke = 0; o.by = k.i; } }); }
    if (it === 'paw') { const o = this.karts.filter(o => o !== k && !o.fin && !o.out).sort((a, b) => b.prog - a.prog)[0]; if (o) { this.last.paw = this.t; this.shots.push({ id: this.nextId++, type: 'paw', own: k.i, to: o.i, life: PAW, x: o.x, z: o.z }); } }
    return true;
  }
  pick(k) {
    const col = k.rank === 1 ? 0 : k.rank <= 4 ? 1 : 2, bot = k.ctrl === 'ai' && !k.human;
    const only = k.human && this.rule?.items; if (only) return only[Math.floor(this.rnd() * only.length)];
    const w = ITEMS.map(id => id === 'paw' && (this.t - this.last.paw < 24 || (bot && this.level === 0)) || id === 'nap' && (this.t - this.last.nap < 14 || (bot && this.level === 0)) ? 0 : ITEM[id][col]);
    let r = this.rnd() * w.reduce((a, b) => a + b);
    return ITEMS[w.findIndex(v => (r -= v) < 0)] || 'tuna';
  }
  // 스토리 상대의 특기: 정해진 아이템을 자주 꺼내 쓴다. { items, every }
  habit(k, dt) {
    if ((k.tw -= dt) > 0 || k.item || k.roll || k.spin > 0) return; const { items, every } = k.trait, it = items[Math.floor(this.rnd() * items.length)]; k.tw = every * (.8 + this.rnd() * .4);
    if (it === 'rush') { k.rush = 100; this.blast(k); } else { k.item = it; k.left = it === 'cans' ? 3 : 1; k.wait = .3; }
  }
  // 탈락전에서 빠지는 카트
  knock(k) { k.out = Math.max(.01, this.t); k.v = 0; k.item = null; k.left = k.roll = 0; }
  // AI는 쓸모 있을 때 쓴다. 오래 들고 있으면 그냥 쓴다
  handy(k) {
    if (k.wait < -7) return true; const c = Math.abs(at(k.s + 22).curv);
    if (k.item === 'soap' || k.item === 'burr') return this.behind(k, 26); if (k.item === 'rod' || k.item === 'yarn') return !!this.ahead(k);
    if (k.item === 'tuna' || k.item === 'cans' || k.item === 'spring') return c < .02 && !k.boost; return true;
  }
  rules(dt) {
    BOXES.forEach((b, i) => {
      this.boxes[i] = Math.max(0, this.boxes[i] - dt);
      if (this.boxes[i]) return;
      const k = this.karts.find(k => !k.out && Math.hypot(k.x - b.x, k.z - b.z) < 2.3);
      if (k) { this.boxes[i] = 4; if (!k.item && !k.roll && !k.fin) k.roll = 1.1; }
    });
    for (const k of this.karts) {
      if (k.out) continue;
      for (const f of ['inv', ...TIMERS]) k[f] = Math.max(0, k[f] - dt);
      if (k.pull > 0) { const o = this.karts[k.hook]; if (!o || o.fin || k.fin) k.pull = 0; else if (o.prog - k.prog < 5) { k.pull = 0; this.give(k, 'sling'); } } // 따라잡으면 튕겨 나가며 앞지른다
      if (k.roll > 0 && (k.roll -= dt) <= 0) { k.roll = 0; k.item = this.pick(k); k.left = k.item === 'cans' ? 3 : 1; k.wait = 1 + this.rnd() * 4; }
      if (k.ctrl === 'ai' && k.item && (k.wait -= dt) < 0 && this.handy(k)) this.use(k);
      if (k.trait && !k.fin && this.t > 3) this.habit(k, dt);
      if (k.role === 'run' && k.inv > 0 && k.inv < 1.3 && k.spin <= 0 && !k.boost) k.boost = 1.2; // 맞고 나면 다시 달아난다
      if (!k.fin && k.prog >= this.laps * track.len) k.fin = Math.max(.01, this.t);
    }
    for (const p of this.shots) {
      p.life -= dt;
      if (p.type === 'paw') { // 그림자가 1위를 따라다니다가 마지막 순간에 멈추고 쿵
        const o = this.karts[p.to]; if (p.life > .3 && !o.fin) { const lead = o.v * .3; p.x = o.x + Math.sin(o.h) * lead; p.z = o.z + Math.cos(o.h) * lead; }
        if (p.life <= 0) for (const k of this.karts) if (k.i !== p.own && !k.out && k.alt < 1.4 && Math.hypot(k.x - p.x, k.z - p.z) < 4) this.hit(k, 'paw', p.own);
        continue;
      }
      if (p.type === 'yarn') {
        p.s += 56 * dt;
        let near = null, gap = 45;
        for (const k of this.karts) { const d = ds(k.s, p.s); if (k.i !== p.own && !k.out && (!p.hunt || k.human) && d > -2 && d < gap) { gap = d; near = k; } }
        const turn = (p.hunt ? 5 : 11) * dt; p.lat += clamp((near ? near.lat : 0) - p.lat, -turn, turn); // 추격자의 털실공은 옆으로 비키면 피할 수 있다
        const q = at(p.s, p.lat); p.x = q.x; p.z = q.z;
      }
      for (const k of this.karts) {
        if (k.out || (p.hunt && !k.human) || (k.i === p.own && (p.type === 'yarn' || p.life > p.safe))) continue;
        if (p.life > 0 && k.alt < 1.1 && Math.hypot(k.x - p.x, k.z - p.z) < 2.2) { p.life = 0; this.hit(k, p.type, p.own); }
      }
    }
    this.shots = this.shots.filter(p => p.life > 0);
    [...this.karts].sort((a, b) => (b.out || 1e9) - (a.out || 1e9) || (a.fin || 1e9) - (b.fin || 1e9) || b.prog - a.prog).forEach((k, i) => { k.rank = i + 1; });
  }
  step(dt, input = { steer: 0, drift: false }) {
    this.t += dt; if (this.hold) this.t = Math.min(this.t, -4); // 다른 탭이 준비될 때까지 출발을 미룬다
    this.coins.forEach((c, i) => { if (c) this.coins[i] = Math.max(0, c - dt); });
    for (const k of this.karts) {
      if (k.out) continue;
      if (k.ctrl === 'remote') this.glide(k, dt);
      else this.drive(k, k.ctrl === 'ai' || k.fin ? this.aiInput(k) : input, dt);
    }
    if (this.t < 0) return;
    this.bump(dt);
    if (this.auth) this.rules(dt);
  }
  // 내가 도착한 뒤 남은 카트를 빠르게 끝까지 달리게 해서 순위를 확정한다
  settle() { for (let i = 0; i < 9000 && this.karts.some(k => !k.fin && !k.out); i++) this.step(1 / 40); return this.karts.every(k => k.fin || k.out); }
  // 받은 위치를 속도만큼 앞으로 보내면서 부드럽게 따라간다
  glide(k, dt) {
    const g = k.net;
    if (g && this.t > 0) {
      const v = g.v * dt; g.x += Math.sin(g.h) * v; g.z += Math.cos(g.h) * v;
      const far = Math.hypot(g.x - k.x, g.z - k.z) > 12, a = far ? 1 : Math.min(1, dt * 12);
      k.x += (g.x - k.x) * a; k.z += (g.z - k.z) * a; k.h = wrap(k.h + wrap(g.h - k.h) * a);
      if (far) k.idx = -1;
      this.locate(k);
    }
    for (const f of ['hop', 'boost', 'spin']) k[f] = Math.max(0, k[f] - dt);
  }
  // --- 네트워크용 ---
  static motion(k) { return [k.x, k.z, k.h, k.v, k.steer, k.drift, k.charge, k.boost, Math.max(0, k.spin), k.alt, k.trick, KIND.indexOf(k.ow)].map(v => +v.toFixed(3)); }
  setMotion(k, m) {
    if (!Array.isArray(m) || m.length < 12 || !m.every(Number.isFinite)) return;
    if (m[5] && !k.drift) k.hop = .28;
    k.net = { x: m[0], z: m[1], h: m[2], v: m[3] };
    [k.v, k.steer, k.drift, k.charge, k.boost, k.spin, k.alt, k.trick] = m.slice(3, 11); k.ow = KIND[m[11]] || 'yarn';
  }
  snapshot() {
    return {
      t: +this.t.toFixed(3), b: this.boxes.map(b => +(b > 0)).join(''),
      p: this.shots.map(p => [p.id, p.type, +p.x.toFixed(2), +p.z.toFixed(2), +p.life.toFixed(2), p.own, p.to ?? -1]),
      k: this.karts.map(k => [World.motion(k), k.item, k.left, +k.roll.toFixed(2), TIMERS.map(f => +k[f].toFixed(2)), k.hook, k.hits, k.ow, k.by, k.gifts, k.gift, +k.prog.toFixed(1), k.fin, k.rank]),
    };
  }
  applySnapshot(n) {
    this.hold = false;
    if (Math.abs(n.t - this.t) > .25) this.t = n.t; else this.t += (n.t - this.t) * .1;
    this.boxes = [...n.b].map(Number);
    this.shots = n.p.map(([id, type, x, z, life, own, to]) => ({ id, type, x, z, life, own, to }));
    n.k.forEach((a, i) => {
      const k = this.karts[i], [m, item, left, roll, times, hook, hits, ow, by, gifts, gift, prog, fin, rank] = a;
      if (k.ctrl === 'remote') { this.setMotion(k, m); k.prog = prog; }
      else { if (hits > k.hits) { k.ow = OUCH[ow] ? ow : 'yarn'; this.applyHit(k); } if (gifts > k.gifts) { k.gift = gift; this.applyGift(k); } }
      TIMERS.forEach((f, j) => { k[f] = times[j]; }); Object.assign(k, { item, left, roll, hook, hits, by, gifts, gift, fin, rank });
    });
  }
}
