// 꾸미기 목록과 이름 규칙. 화면 코드에 의존하지 않아 node에서도 쓴다. id는 저장되므로 바꾸지 않는다.
export const SLOTS = [['hat', '모자'], ['face', '얼굴'], ['back', '목과 등'], ['fur', '몸 색'], ['paint', '카트 색']];
// from: 그 장의 스토리를 끝내면 받는 것. 토큰으로는 살 수 없다
export const WEAR = {
  hat: [
    { id: 'cap', name: '야구 모자', price: 0 }, { id: 'ribbon', name: '큰 리본', price: 0 }, { id: 'sprout', name: '새싹', price: 80 }, { id: 'party', name: '고깔 모자', price: 120 },
    { id: 'flower', name: '꽃 화관', price: 150 }, { id: 'straw', name: '밀짚모자', price: 180 }, { id: 'phones', name: '헤드폰', price: 250 }, { id: 'chef', name: '요리사 모자', price: 280 },
    { id: 'fish', name: '물고기 모자', price: 350 }, { id: 'pirate', name: '해적 모자', price: 400 }, { id: 'wizard', name: '마법사 모자', price: 450 }, { id: 'crown', name: '별 왕관', price: 600 }, { id: 'detective', name: '탐정 모자', from: 1 }, { id: 'dinohood', name: '공룡 모자', from: 5 },
  ],
  face: [
    { id: 'round', name: '동그란 안경', price: 0 }, { id: 'nose', name: '빨간 코', price: 60 }, { id: 'stars', name: '별 스티커', price: 80 }, { id: 'stache', name: '콧수염', price: 120 },
    { id: 'shades', name: '선글라스', price: 160 }, { id: 'patch', name: '안대', price: 180 }, { id: 'heart', name: '하트 안경', price: 240 }, { id: 'goggles', name: '모래 고글', from: 2 }, { id: 'mask', name: '반짝 가면', from: 4 },
  ],
  back: [
    { id: 'bow', name: '나비넥타이', price: 0 }, { id: 'pack', name: '책가방', price: 150 }, { id: 'balloon', name: '고양이 풍선', price: 200 }, { id: 'cape', name: '망토', price: 280 },
    { id: 'key', name: '태엽', price: 320 }, { id: 'fairy', name: '나비 날개', price: 420 }, { id: 'wings', name: '천사 날개', price: 500 }, { id: 'muffler', name: '눈꽃 목도리', from: 3 }, { id: 'sack', name: '땅콩 자루', from: 3 }, { id: 'bellneck', name: '방울 목걸이', from: 6 },
  ],
};
// 색은 모두 공짜. 0번은 원래 색
export const COLORS = {
  fur: ['', '#f8efe2', '#f2a544', '#ff9dbd', '#e65a4e', '#8b5a3a', '#ffd95c', '#8fdc6a', '#74d6c4', '#7fbdf5', '#ae90ee', '#4a4658'],
  paint: ['', '#e23a3f', '#ff7a1a', '#ffc21a', '#6bbf2e', '#12a08a', '#22a4ec', '#3558d8', '#8a55e0', '#f0629a', '#fff3e0', '#34303f'],
};
const find = (slot, id) => WEAR[slot].find(w => w.id === id);
const idx = (v, list) => Number.isInteger(v) && v > 0 && v < list.length ? v : 0;
// 저장이나 다른 탭에서 온 값은 믿지 않고 아는 것만 남긴다
export const cleanLook = o => { const l = o && typeof o === 'object' ? o : {}; return { hat: find('hat', l.hat) ? l.hat : '', face: find('face', l.face) ? l.face : '', back: find('back', l.back) ? l.back : '', fur: idx(l.fur, COLORS.fur), paint: idx(l.paint, COLORS.paint) }; };
export const lookKey = l => l ? [l.hat, l.face, l.back, l.fur || 0, l.paint || 0].join('.') : '...0.0';
export const PLAIN = cleanLook();
export const itemOf = id => { for (const s of Object.keys(WEAR)) { const w = find(s, id); if (w) return { ...w, slot: s }; } return null; };
export const NAME_MAX = 7;
export const cleanName = s => typeof s === 'string' ? s.normalize('NFC').replace(/[^0-9A-Za-z가-힣 ]/g, '').replace(/ +/g, ' ').trim().slice(0, NAME_MAX).trim() : '';
export const NICE = ['호두', '콩떡', '모찌', '초코', '버터', '쿠키', '감자', '루루', '토리', '구름', '보들', '꼬물이', '복숭아', '밤비', '라면', '번개', '젤리곰', '도넛'];
// AI 친구들도 가끔 꾸미고 나온다. 같은 대회에서는 늘 같은 차림
export function rivalLook(char, seed) { const r = n => { const x = Math.sin(char * 127.1 + seed * 311.7 + n * 74.7) * 43758.5453; return x - Math.floor(x); }, any = (s, p, n) => { const shop = WEAR[s].filter(w => !w.from); return r(n) < p ? shop[Math.floor(r(n + 1) * shop.length)].id : ''; }; return cleanLook({ hat: any('hat', .3, 1), face: any('face', .22, 3), back: any('back', .22, 5) }); }
