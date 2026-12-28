// 출연진. 화면 코드에 의존하지 않아 node에서도 쓴다. 저장된 번호가 바뀌지 않게 새 친구는 뒤에만 붙인다.
export const CHARS = [
  { id: 'cat', name: '치즈', kind: '고양이', say: '햇볕 드는 자리는 다 내 거야', fur: '#f39a35', belly: '#fff0d2', dark: '#b9591a', cart: '#0f93a8', trim: '#ffe08a', ears: 'point', tail: 'long', eye: '#3f9e58' },
  { id: 'dog', name: '호떡', kind: '강아지', say: '같이 달리면 더 신나!', fur: '#c4824a', belly: '#fff0da', dark: '#6e4024', cart: '#e23a3f', trim: '#fff1dc', ears: 'flop', tail: 'curl', eye: '#6b3d1e' },
  { id: 'rabbit', name: '두부', kind: '토끼', say: '폭신폭신, 그래도 빨라', fur: '#f8f1ea', belly: '#ffffff', dark: '#f0a3b3', cart: '#f0629a', trim: '#ffffff', ears: 'long', tail: 'puff', eye: '#b0405e' },
  { id: 'squirrel', name: '밤톨', kind: '다람쥐', say: '도토리는 달리고 나서!', fur: '#9c4f27', belly: '#ffdcae', dark: '#532612', cart: '#6da52e', trim: '#ffd25e', ears: 'tuft', tail: 'big', eye: '#3b2416' },
  { id: 'bear', name: '단추', kind: '곰', say: '꿀단지 싣고 출발', fur: '#75492f', belly: '#dcb58c', dark: '#472b1d', cart: '#f7b916', trim: '#5b3320', ears: 'round', tail: 'puff', eye: '#3b2416' },
  { id: 'fox', name: '라떼', kind: '여우', say: '지름길은 내가 잘 알지', fur: '#e8602b', belly: '#fff5ea', dark: '#43241f', cart: '#5645c0', trim: '#ffb347', ears: 'point', tail: 'big', eye: '#c98a1c' },
  { id: 'panda', name: '만두', kind: '판다', say: '간식 먹고 한 판 더', fur: '#f7f3ee', belly: '#ffffff', dark: '#28252e', cart: '#1fa871', trim: '#f7f3ee', ears: 'round', tail: 'puff', patch: true, eye: '#4a2f20' },
  { id: 'sheep', name: '솜이', kind: '양', say: '구름처럼 둥실둥실', fur: '#fff8ec', belly: '#f0c8a4', dark: '#54423e', cart: '#2f7fe0', trim: '#fff1a8', ears: 'side', tail: 'puff', wool: true, eye: '#4a5fae' },
  { id: 'princess', name: '별님', kind: '공주', say: '성에만 있기엔 너무 심심해!', fur: '#8a4fd0', belly: '#ffd75e', dark: '#4b2350', cart: '#b57bf0', trim: '#ffe27a', ears: 'lock', tail: 'hair', eye: '#7a45c8', skin: '#ffdcc4', hair: '#5a2a5e', dress: '#c79bff', ink: '#8a4fd0' },
  { id: 'boy', name: '도담', kind: '남자아이', say: '내가 만든 카트야, 어때?', fur: '#2f6fe0', belly: '#fff3d8', dark: '#241d28', cart: '#ff7a1a', trim: '#1f3f8f', ears: 'nub', tail: 'none', eye: '#4a2c1a', skin: '#ffd0a6', hair: '#2c2230', dress: '#2f6fe0', ink: '#d9560a' },
  { id: 'girl', name: '보리', kind: '여자아이', say: '바람보다 내가 먼저!', fur: '#ffc42e', belly: '#ff6f61', dark: '#6b2413', cart: '#3fd0a4', trim: '#ff6f61', ears: 'pig', tail: 'none', eye: '#2f7d4f', skin: '#f2bd8f', hair: '#b4481c', dress: '#ffc42e', ink: '#15805f' },
  { id: 'otter', name: '퐁당', kind: '수달', say: '물웅덩이는 못 참지', fur: '#7d5333', belly: '#f0dcbc', dark: '#46291a', cart: '#38b4ee', trim: '#fff0c4', ears: 'small', tail: 'thick', eye: '#2b1a12', ink: '#1a75a8' },
  { id: 'frog', name: '폴짝', kind: '개구리', say: '점프라면 자신 있어', fur: '#5fc93c', belly: '#f2f9b4', dark: '#2f8a2c', cart: '#17694c', trim: '#ff9ec4', ears: 'none', tail: 'none', eye: '#e08a12', skin: '#5fc93c' },
  { id: 'penguin', name: '빙수', kind: '펭귄', say: '미끄러지는 게 제일 재밌어', fur: '#2a3a63', belly: '#ffffff', dark: '#ff9d2e', cart: '#d6efff', trim: '#ff8a3c', ears: 'none', tail: 'puff', eye: '#23406e', ink: '#2a3a63' },
  { id: 'dino', name: '자두', kind: '아기 공룡', say: '크앙! 무섭지?', fur: '#8d63e6', belly: '#ffe7ae', dark: '#ffb02e', cart: '#c3e02a', trim: '#7a3fd0', ears: 'fin', tail: 'thick', eye: '#d0452e', ink: '#6a35b8' },
  { id: 'unicorn', name: '젤리', kind: '유니콘', say: '무지개 끝까지 달리자', fur: '#fffafd', belly: '#ffd9ea', dark: '#ff8fc0', cart: '#ff9fcf', trim: '#7fe0ff', ears: 'pony', tail: 'big', eye: '#4f7fe0', ink: '#d63f86' },
  // from: 스토리를 이만큼 깨면 함께 달릴 수 있는 친구
  { id: 'raccoon', name: '땅콩', kind: '너구리', say: '훔친 거 아니라니까!', fur: '#9a8e90', belly: '#f6efe6', dark: '#352d3a', cart: '#d98a2b', trim: '#3a323e', ears: 'round', tail: 'big', rings: true, eye: '#7a4a1e', ink: '#9c5c12', from: 15 },
  { id: 'midnight', name: '그믐', kind: '밤고양이', say: '달이 없어도 이제 괜찮아', fur: '#34315c', belly: '#565185', dark: '#1a1932', cart: '#23213a', trim: '#ffd76a', ears: 'point', tail: 'long', eye: '#ffc62e', ink: '#4a4390', from: 30 },
];
export const BASE = CHARS.filter(c => !c.from).length; // 처음부터 고를 수 있는 친구의 수
