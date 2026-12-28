// 스토리 「사라진 황금 방울」. 6장 30화의 임무와 대사, 진행 상황. 화면 코드에 의존하지 않는다.
import { CHARS } from './cast.js';
export const TITLE = '사라진 황금 방울';
// 배역: [원래 배우, 내가 그 캐릭터를 골랐을 때 대신 나오는 배우]
const ROLE = { navi: ['otter', 'panda'], chief: ['bear', 'sheep'], frog: ['frog', 'rabbit'], dog: ['dog', 'rabbit'], trader: ['sheep', 'bear'], fox: ['fox', 'squirrel'], peanut: ['raccoon', 'squirrel'], ice: ['penguin', 'sheep'], star: ['princess', 'girl'], dino: ['dino', 'frog'], moon: ['midnight', 'cat'] };
const LOOK = { peanut: { back: 'sack' }, star: { face: 'mask' }, fox: { face: 'goggles' }, ice: { back: 'muffler' }, chief: { hat: 'straw' }, navi: { back: 'pack' } }; // 배우의 차림
const no = id => CHARS.findIndex(c => c.id === id);
export const actor = (role, me) => role === 'me' ? me : no(ROLE[role][+(CHARS[me].id === ROLE[role][0])]);
export const outfit = role => ({ hat: '', face: '', back: '', fur: 0, paint: 0, ...LOOK[role] });
// 이름 뒤의 조사는 받침에 맞춘다: {me|이가/가}
const LAST = { 0: 1, 1: 1, 3: 1, 6: 1, 7: 1, 8: 1, L: 1, M: 1, N: 1, R: 1 };
export function josa(name, pair) { const [a, b] = pair.split('/'), ch = name.at(-1) || '', n = ch.charCodeAt(0) - 0xac00, f = n >= 0 && n < 11172 ? n % 28 : LAST[ch.toUpperCase()] ? 1 : 0; return f && !(f === 8 && a === '으로') ? a : b; }
export const fill = (text, name) => text.replace(/\{(\w+)(?:\|([^}]+))?\}/g, (_, r, j) => name(r) + (j ? josa(name(r), j) : ''));
// 대사 한 줄: '배역:표정 글'. _는 이야기꾼
export const lines = text => text.trim().split('\n').map(l => { const m = l.trim().match(/^(\w+)(?::([\w+]+))?\s+(.+)$/); return { who: m[1], mood: m[2] || '', text: m[3] }; });

export const CHAPTERS = [
  { name: '햇살 섬', title: '사라진 방울', theme: 'day', track: 0, note: '까만 털 한 뭉치만 남기고 황금 방울이 사라졌어요.', gift: 'detective', stages: [
    { name: '첫 출발', mode: 'race', track: [0, 0], laps: 2, foes: 4, pace: .8, need: 3, goals: [['drift', 3], ['first', 1]], pay: 120, before: `
      _:ring 털뭉치 마을에는 커다란 황금 방울이 있어요. 해마다 그 방울이 울리면 축제가 시작돼요.
      _:gone 그런데 축제를 이레 앞둔 아침, 방울이 감쪽같이 사라졌어요.
      chief:sad 큰일이네! 방울이 울리지 않으면 축제를 열 수가 없어.
      navi 시계탑 밑에 까만 털 한 뭉치랑 바퀴 자국이 있었어. 범인은 카트를 타고 달아났어!
      me 제가 쫓아가 볼게요!
      navi:happy 네가 {me|이구나/구나}! 난 카트를 고치는 {navi|이야/야}. 얼마나 잘 달리는지 보여 줄래?`, after: `
      navi:happy 우아, 제법인데? 너라면 따라잡을 수 있겠어.
      navi 그런데 이상해. 길에 금빛 부스러기가 떨어져 있어.` },
    { name: '반짝이는 부스러기', mode: 'coins', track: [0, 0], limit: 60, need: 55, items: ['magnet', 'tuna', 'spring'], goals: [['left', 12], ['trick', 2]], pay: 130, before: `
      navi 이건 방울에서 떨어진 금가루야. 달아나다가 어딘가에 부딪혔나 봐.
      navi 바람에 날아가기 전에 모으자! 금가루를 따라가면 어디로 갔는지 알 수 있을 거야.`, after: `
      navi:shock 가루가 바닷가 쪽으로 이어져 있어!
      me 바퀴 자국도 같은 쪽이야.` },
    { name: '밀물이 오기 전에', mode: 'time', track: [0, 0], laps: 2, limit: 36, plus: 0.3, items: ['tuna', 'cans', 'magnet', 'spring'], goals: [['drift', 6], ['left', 8]], pay: 140, before: `
      navi 모래밭에 바퀴 자국이 찍혀 있어. 그런데 곧 밀물이 들어와!
      navi 물에 지워지기 전에 따라가야 해. 토큰을 주우면 시간이 조금 늘어나.`, after: `
      me 자국이 여기서 끊겼어.
      navi 저기 바위 위에 {frog|이가/가} 앉아 있네. 뭔가 봤을지도 몰라!` },
    { name: '목격자의 부탁', mode: 'show', track: [0, 1], limit: 60, need: 30, items: ['tuna', 'cans', 'spring'], goals: [['trick', 3], ['left', 10]], pay: 150, before: `
      frog 어젯밤에 본 거? 봤지, 봤어! 그런데 그냥은 말 못 해 줘.
      frog:happy 신나는 묘기를 보여 주면 알려 줄게. 드리프트랑 점프, 멋지게 부탁해!`, after: `
      frog:happy 최고야! 눈앞에서 보니까 심장이 콩닥콩닥하네.
      frog 새까만 카트가 사막 쪽으로 쌩 지나갔어. 달도 없는 밤이라 얼굴은 못 봤어.
      frog 참, {dog|이가/가} 그 카트가 떨어뜨린 걸 주웠다던데?` },
    { name: '섬에서 제일 빠른 친구', mode: 'duel', track: [0, 0], laps: 3, pace: .83, boss: { role: 'dog', kart: 1, items: ['tuna', 'cans'], every: 15, say: '참치캔을 아주 좋아해요' }, goals: [['drift', 10], ['safe', 1]], pay: 300, before: `
      dog:happy 이거 말이야? 흔들면 작게 딸랑거려! 내 보물이야.
      navi:shock 그건 방울의 울림 조각이야! 방울이 깨지면서 소리가 흩어졌나 봐.
      dog 그럼 이렇게 하자. 나랑 달려서 이기면 줄게. 나, 섬에서 제일 빠르거든!`, after: `
      dog:happy+shard 헥헥… 너 진짜 빠르다! 약속대로 이 조각은 네 거야.
      navi 여섯 조각이 모두 모이면 방울이 다시 울릴 거야. 남은 건 다섯 개!
      me 까만 카트가 간 곳은 사막이랬지. 가자!` },
  ] },
  { name: '노을 사막', title: '수상한 자루', theme: 'dusk', track: 1, note: '눈가가 까만 누군가가 커다란 자루를 메고 달아나요.', gift: 'goggles', stages: [
    { name: '모래 위의 바퀴 자국', mode: 'race', track: [1, 0], laps: 2, foes: 5, pace: .84, need: 3, goals: [['coins', 25], ['first', 1]], pay: 180, before: `
      _ 해가 지는 사막. 모래 위에 바퀴 자국이 길게 이어져 있어요.
      navi 장사꾼들이 달리기 시합을 하고 있네. 같이 달리면서 물어보자.`, after: `
      trader 까만 카트? 글쎄, 난 눈가가 까만 녀석을 봤어. 커다란 자루를 메고 있던데?
      navi:shock 자루라고? 방울이 들어갈 만큼 커다란 자루?` },
    { name: '모래폭풍보다 빠르게', mode: 'time', track: [1, 0], laps: 2, limit: 42, plus: 0.3, items: ['tuna', 'cans', 'magnet', 'spring'], goals: [['trick', 3], ['left', 8]], pay: 190, before: `
      navi:shock 뒤에서 모래폭풍이 몰려와! 휩쓸리면 사흘은 못 나와.
      navi 바람이 등을 밀어 주는 길에서는 더 빨라져. 서두르자!`, after: `
      me:happy 휴, 살았다.
      navi 저 앞에 누가 있어. 자루를 멘 카트야!` },
    { name: '자루를 멘 카트', mode: 'chase', track: [1, 0], limit: 80, need: 3, pace: 0.95, items: ['yarn', 'yarn', 'tuna', 'rod', 'yarn'], boss: { role: 'peanut', kart: 4, items: ['soap'], every: 11, say: '비눗방울을 뒤에 흘려요' }, goals: [['left', 20], ['rush', 1]], pay: 200, before: `
      navi 눈가가 까맣고, 자루를 멨고, 도망친다! 딱 봐도 도둑이야!
      peanut:shock 으악, 왜 쫓아오는 거야?
      navi 아이템으로 맞히거나, 부스트를 켜고 들이받으면 멈출 거야!`, after: `
      peanut:sad 아야야… 이거나 받아라, 비눗방울!
      _ 뿌연 비눗방울이 터지고, 자루를 멘 카트는 사라졌어요.
      navi 놓쳤다! 시장 친구들이라면 저 녀석을 알 거야.` },
    { name: '사막의 규칙', mode: 'knock', track: [1, 1], foes: 5, gap: 10, pace: .86, goals: [['drift', 5], ['pass', 6]], pay: 210, before: `
      trader 궁금한 게 있으면 시합에서 이겨. 그게 사막의 규칙이야.
      trader 때가 되면 꼴찌가 한 명씩 빠지는 탈락전이야. 마지막까지 남으면 이기는 거지!`, after: `
      trader:happy 대단한걸. 그 녀석은 {fox|이한테/한테} 길을 물었다고 하더라.
      navi {fox|이라면/라면} 사막에서 모르는 길이 없는 길잡이지.` },
    { name: '사막의 길잡이', mode: 'duel', track: [1, 0], laps: 3, pace: .92, boss: { role: 'fox', kart: 2, items: ['burr'], every: 10, say: '밤송이를 뒤에 뿌려요' }, goals: [['trick', 5], ['safe', 2]], pay: 380, before: `
      fox 자루 멘 애? 알지. 하지만 길잡이는 공짜로 말하지 않아.
      fox:happy 내 뒤꽁무니만 보다가 끝날걸? 밤송이 조심하고.`, after: `
      fox:sad+shard 졌다, 졌어. 울림 조각도 가져가. 모래밭에서 주웠어.
      fox 그 애는 눈꽃 고개로 갔어. 그런데 말이야… 달아나는 게 아니라 뭔가를 쫓는 것 같던데?
      me:shock 쫓는다고?` },
  ] },
  { name: '눈꽃 고개', title: '도둑은 누구?', theme: 'snow', track: 4, note: '눈 덮인 산에서 뜻밖의 오해가 벌어져요.', gift: 'muffler', stages: [
    { name: '얼음 위의 춤', mode: 'show', track: [4, 0], limit: 58, need: 40, items: ['tuna', 'cans', 'spring'], goals: [['pink', 3], ['left', 10]], pay: 220, before: `
      _ 하얀 눈꽃 고개. 길이 온통 반짝이는 얼음이에요.
      ice:happy 얼음길에서는 드리프트 불꽃이 훨씬 빨리 커져! 나처럼 해 봐.
      ice 멋지게 미끄러지면 산길을 알려 줄게.`, after: `
      ice:happy 합격! 너도 이제 얼음 친구야.
      ice 자루 멘 카트는 산꼭대기로 갔어. 그런데 마을에다 이상한 말을 하고 다니던데…` },
    { name: '억울한 추격', mode: 'flee', track: [4, 0], laps: 2, need: 3, pace: 1, hunters: 3, every: 20, items: ['bell', 'spring', 'soap', 'burr', 'tuna'], goals: [['safe', 1], ['drift', 7]], pay: 230, before: `
      ice:shock 앗, 마을 친구들이 몰려와! 네가 방울 도둑이라고 들었대!
      me:shock 내가? 아니야!
      navi 지금은 말이 안 통해. 털실공에 세 번 맞으면 잡히니까, 일단 달려!`, after: `
      me:sad 헉헉… 아니라는데 아무도 안 들어 줘.
      navi 도둑으로 몰리면 이런 기분이구나.` },
    { name: '눈 속의 반짝임', mode: 'coins', track: [4, 1], limit: 60, need: 75, items: ['magnet', 'tuna', 'spring', 'magnet'], goals: [['left', 12], ['drift', 5]], pay: 240, before: `
      navi 눈보라가 치기 전에 금가루를 찾아보자. 까만 카트가 지나간 길을 알 수 있을 거야.`, after: `
      navi:shock 어라? 금가루 옆에 바퀴 자국이 두 줄이야.
      me 까만 카트가 앞서가고, 자루 멘 카트가 그 뒤를 쫓아갔어!` },
    { name: '산꼭대기로', mode: 'race', track: [4, 0], laps: 2, foes: 7, pace: .87, need: 3, goals: [['got', 2], ['first', 1]], pay: 250, before: `
      ice 산꼭대기로 가는 대회가 열려! 3위 안에 들면 꼭대기 문을 열어 준대.
      navi {peanut|이도/도} 저 위에 있을 거야. 이번에는 제대로 물어보자.`, after: `
      peanut:shock 또 너야? 방울 도둑이 여기까지 쫓아오다니!
      me:shock 응? 도둑은 너잖아!` },
    { name: '누가 도둑이야?', mode: 'duel', track: [4, 0], laps: 3, pace: 0.905, boss: { role: 'peanut', kart: 4, items: ['soap', 'yarn'], every: 9, say: '비눗방울과 털실공을 번갈아 써요' }, goals: [['pink', 3], ['safe', 2]], pay: 460, before: `
      peanut:sad 내가 도둑이라고? 난 땅콩 장수야! 너야말로 까만 카트랑 한패지?
      navi 서로 도둑이라고 하네… 이럴 때는 달려서 정하자!
      peanut 좋아. 지는 쪽이 먼저 사과하기다!`, after: `
      peanut:sad 졌으니까 먼저 말할게. 미안해. 자루에는 진짜 땅콩뿐이야.
      me 나도 미안. 눈가가 까맣다고 도둑인 줄 알았어.
      peanut:shard 까만 카트가 내 등불을 들고 갔어. 그래서 쫓고 있었지. 이 조각도 걔가 흘린 거야.
      navi:happy 그럼 이제 한 팀이네! 까만 카트는 도심으로 갔어.
      peanut:happy 나도 끼워 줘! 땅콩은 넉넉해.` },
  ] },
  { name: '도심 질주', title: '밤에만 달리는 카트', theme: 'city', track: 3, note: '밤마다 열리는 비밀 경기에 까만 카트가 나타난대요.', gift: 'mask', stages: [
    { name: '네온 불빛 속으로', mode: 'race', track: [3, 0], laps: 2, foes: 7, pace: .885, need: 3, goals: [['chain', 2], ['first', 1]], pay: 270, before: `
      _ 밤에도 환한 도시. 발판이 번쩍이고 음악이 쿵쿵 울려요.
      peanut 여기서는 밤마다 비밀 경기가 열린대. 까만 카트도 가끔 나타난다더라.
      navi 부스트 발판을 이어 밟으면 정말 빨라. 우리 이름부터 알려 보자!`, after: `
      peanut:happy 벌써 전광판에 네 이름이 떴어!
      me 그런데 까만 카트는 안 보이네.` },
    { name: '전광판의 주인공', mode: 'show', track: [3, 1], limit: 60, need: 48, items: ['tuna', 'cans', 'spring'], goals: [['rush', 2], ['left', 8]], pay: 280, before: `
      star 그 정도로는 비밀 경기에 못 들어와.
      star 전광판 점수를 가득 채워 봐. 그럼 문을 열어 줄게.
      navi 저 목소리, 어디서 들어 본 것 같은데…`, after: `
      star:happy 제법이네. 자정에 다시 와.` },
    { name: '자정의 탈락전', mode: 'knock', track: [3, 0], foes: 7, gap: 9, pace: .9, goals: [['got', 3], ['safe', 2]], pay: 290, before: `
      star 규칙은 하나. 마지막까지 남는 카트가 이긴다.
      peanut:shock 다들 엄청 빨라 보여… 꼴찌만 안 하면 돼!`, after: `
      peanut:shock 저기! 출발선 뒤에, 까만 카트야!` },
    { name: '까만 그림자', mode: 'chase', track: [3, 0], limit: 80, need: 4, pace: 0.985, items: ['yarn', 'yarn', 'tuna', 'rod', 'yarn'], boss: { role: 'moon', kart: 3, items: ['spring', 'burr'], every: 15, say: '스프링으로 뛰어넘고 밤송이를 뿌려요' }, goals: [['left', 20], ['rush', 2]], pay: 300, before: `
      moon …따라오지 마.
      me 잠깐만! 방울을 돌려줘!
      peanut 내 등불도!`, after: `
      moon:sad 미안… 미안해!
      _ 까만 카트는 스프링을 밟고 지붕 너머로 사라졌어요.
      me 방금, 미안하다고 했지?
      peanut 응. 나도 들었어.` },
    { name: '비밀 경기의 여왕', mode: 'duel', track: [3, 0], laps: 3, pace: 0.873, boss: { role: 'star', kart: 3, items: ['rush'], every: 12, say: '전력 질주를 자주 써요' }, goals: [['chain', 3], ['rush', 2]], pay: 540, before: `
      star 그 아이를 쫓는 거야? 그럼 나부터 이겨 봐.
      navi:shock 잠깐, 너 {star|이잖아/잖아}! 밤마다 여기 있었던 거야?
      star:happy 쉿! 밤에만 몰래 달리는 거야. 봐주지 않을 테니까 힘껏 달려!`, after: `
      star:shard 졌네. 자, 울림 조각. 그 아이가 출발선에 두고 갔어.
      star 그 아이는 밤마다 혼자 달렸어. 같이 달리자고 해도 늘 맨 끝에서, 늘 혼자서.
      me 왜 혼자였을까?
      star 정글 쪽으로 갔어. 만나면 물어봐 줘.` },
  ] },
  { name: '수정 동굴 정글', title: '잠드는 숲', theme: 'jungle', track: 5, note: '방울 소리가 사라지자 숲이 꾸벅꾸벅 졸기 시작해요.', gift: 'dinohood', stages: [
    { name: '졸음 구름', mode: 'race', track: [5, 0], laps: 2, foes: 7, pace: .895, need: 3, sleepy: true, goals: [['trick', 3], ['first', 1]], pay: 320, before: `
      _ 방울이 울리지 않은 지 닷새째. 정글 친구들이 꾸벅꾸벅 졸고 있어요.
      navi 아침을 알리는 방울이 없으니 다들 깨어나질 못하나 봐. 하아암…
      peanut:shock 너까지 자면 어떡해! {me|아/야}, 졸리면 드리프트를 톡톡 눌러서 깨!`, after: `
      peanut 후, 졸음 구름을 빠져나왔어.
      navi 앗, 미안. 깜빡 졸았네. 저기 봐, 동굴이 반짝여!` },
    { name: '버섯 위의 금가루', mode: 'coins', track: [5, 0], limit: 60, need: 85, items: ['magnet', 'tuna', 'spring', 'magnet'], goals: [['trick', 3], ['left', 10]], pay: 330, before: `
      navi 버섯을 밟으면 높이 튀어 올라. 공중에 떠 있는 금가루까지 모으자!`, after: `
      me 금가루가 동굴 안으로 이어져 있어.
      navi:shock 그런데 뒤에서 쿵쿵 소리가…` },
    { name: '잠을 깨워서 미안해', mode: 'flee', track: [5, 0], laps: 2, need: 3, pace: 1.02, hunters: 3, every: 18, lead: 'dino', items: ['bell', 'spring', 'soap', 'burr', 'tuna'], goals: [['safe', 1], ['trick', 4]], pay: 340, before: `
      dino:angry 크아앙! 누가 내 낮잠을 깨웠어!
      me:shock 미안, 그러려던 게 아니야!
      navi 말은 나중에! 하트 세 개를 지키면서 달려!`, after: `
      dino 헥헥… 너 왜 이렇게 빨라?
      me 정말 미안해. 까만 카트를 찾고 있었어.
      dino 까만 카트? 아, 밤마다 동굴에서 우는 애 말이구나.` },
    { name: '돌문이 닫히기 전에', mode: 'time', track: [5, 1], laps: 2, limit: 33, plus: 0.3, items: ['tuna', 'cans', 'magnet', 'spring'], goals: [['pink', 2], ['left', 8]], pay: 350, before: `
      dino 우는 소리는 동굴 깊은 데서 나. 그런데 해가 지면 돌문이 닫혀.
      navi 해가 지기 전에 다녀오자. 토큰이 시간을 벌어 줄 거야!`, after: `
      _:draw 동굴 안쪽에는 작은 등불 하나와, 벽에 그린 그림이 있었어요.
      me:draw 축제 그림이야. 다들 웃고 있는데… 맨 끝 언덕에 까만 점이 하나 있어.
      peanut 저 등불, 내 거야. 이 그림을 그리려고 빌려 갔구나.` },
    { name: '정글의 대장', mode: 'duel', track: [5, 0], laps: 3, pace: 0.92, boss: { role: 'dino', kart: 4, items: ['fluff'], every: 13, say: '거대한 털폭풍이 되어 달려들어요' }, goals: [['trick', 6], ['safe', 2]], pay: 620, before: `
      dino:angry 너희, 걔를 혼내 주러 가는 거지? 그러면 못 보내 줘!
      me 혼내려는 게 아니야. 얘기를 들어 주려고.
      dino 흥, 진짜인지는 달려 보면 알아. 나는 엄청 커진다고!`, after: `
      dino:happy 알았어, 믿을게. 나쁜 마음이면 그렇게 못 달리지.
      dino:shard 이 조각을 가져가. 걔는 축제가 열리는 달빛 언덕으로 갔어.
      navi 조각이 다섯 개. 이제 하나 남았어!` },
  ] },
  { name: '달빛 축제', title: '그믐밤의 부탁', theme: 'night', track: 2, note: '달이 없는 밤, 언덕 끝에서 누군가 기다려요.', gift: 'bellneck', stages: [
    { name: '꺼져 가는 등불', mode: 'time', track: [2, 0], laps: 2, limit: 32, plus: 0.3, items: ['tuna', 'cans', 'magnet', 'spring'], goals: [['drift', 9], ['left', 8]], pay: 380, before: `
      _ 축제 전날 밤. 달은 보이지 않고, 언덕의 등불이 하나둘 꺼지고 있어요.
      chief:sad 방울 소리가 없으니 등불도 힘을 잃는구먼.
      navi 다 꺼지기 전에 언덕을 돌며 불을 살리자!`, after: `
      chief:happy 오오, 길이 다시 환해졌어!
      me 저기 언덕 끝에 누가 있어.` },
    { name: '이번에는 끝까지', mode: 'chase', track: [2, 0], limit: 80, need: 4, pace: 1, items: ['yarn', 'yarn', 'tuna', 'rod', 'yarn'], boss: { role: 'moon', kart: 5, items: ['spring', 'soap', 'burr'], every: 13, say: '무엇이든 써서 달아나요' }, goals: [['left', 20], ['drift', 9]], pay: 390, before: `
      moon:shock 또 왔어… 왜 자꾸 쫓아오는 거야?
      me 이번에는 화나서 쫓는 게 아니야! 잠깐만 멈춰 줘!
      moon:sad 거짓말. 다들 그렇게 무서운 얼굴로 쫓아왔잖아.`, after: `
      moon:sad …왜 나를 안 잡아?
      me 잡으러 온 게 아니라니까. 축제에 같이 가자고 말하러 왔어.
      moon:shock 같이?` },
    { name: '친구들의 응원', mode: 'race', track: [2, 1], laps: 3, foes: 7, pace: .905, need: 3, friends: ['dog', 'fox', 'peanut', 'star', 'dino', 'ice', 'trader'], goals: [['pink', 3], ['first', 1]], pay: 400, before: `
      star:happy 우리도 왔어! 그 아이가 달리기로 답하겠대.
      dog:happy 마지막 경기 전에 몸부터 풀자! 봐주기 없기다!`, after: `
      fox 이 정도면 걱정 없겠네.
      dino:happy 이겨라! 아니, 둘 다 힘내라!` },
    { name: '언덕 위의 탈락전', mode: 'knock', track: [2, 0], foes: 7, gap: 9, pace: 0.88, goals: [['chain', 3], ['safe', 1]], pay: 410, before: `
      chief 축제 전날 밤에 언덕에서 탈락전을 하는 건 오랜 전통이지.
      peanut 마지막까지 남으면 그 애랑 달릴 수 있대!`, after: `
      moon 정말 여기까지 왔네.
      moon 나랑 달려 줘. 네가 이기면 전부 말할게.` },
    { name: '그믐밤의 마지막 경기', mode: 'duel', track: [2, 0], laps: 3, pace: 0.888, boss: { role: 'moon', kart: 5, items: ['nap', 'spring', 'yarn'], every: 9, say: '졸음 구름을 부르고 높이 뛰어요' }, goals: [['pink', 3], ['safe', 2]], pay: 800, final: true, before: `
      moon 달이 없는 밤에는 아무도 나를 못 봐. 그래서 이런 밤에는 내가 제일 빨라.
      me 난 보이는데? 지금도 잘 보여.
      moon:shock …!
      moon 그럼, 끝까지 따라와 봐!`, after: `
      moon:happy 졌다… 이렇게 신나게 달린 건 처음이야.
      moon:sad 나는 까매서, 밤이 되면 아무도 나를 못 봐. 축제날에도 언덕 끝에서 구경만 했어.
      moon 방울을 딱 한 번 울려 보면 누가 나를 봐 줄 것 같았어. 그런데 떨어뜨려서 소리가 깨져 버렸어.
      moon:sad 돌려주고 싶었는데, 다들 화난 얼굴로 쫓아와서 멈출 수가 없었어. 미안해.
      peanut 나도 도둑으로 몰려 봐서 알아. 그거 진짜 무섭지.
      chief 허허, 축제에는 초대장이 필요 없단다. 그냥 오면 되는 것을.
      me 마지막 조각은 어디 있어?
      moon:shard 여기. 잃어버릴까 봐 계속 안고 있었어.
      _:bell 여섯 조각이 모이자, 황금 방울이 다시 빛나기 시작했어요.
      chief:happy 자, 올해 방울은 {moon|이가/가} 울려 주겠나?
      moon:shock 내가… 울려도 돼?
      me:happy 그럼! 다 같이 듣고 있을게.
      _:ring 딸랑! 맑은 소리가 섬과 사막과 눈꽃 고개까지 울려 퍼졌어요.
      navi:happy 축제 시작이다!
      moon:happy 다들… 나를 보고 있어.
      _:ring 그날 밤, 가장 깜깜하던 언덕이 마을에서 가장 환한 곳이 되었어요.
      _:ring 「사라진 황금 방울」 끝. 함께 달려 줘서 고마워요, {me}!` },
  ] },
];
export const STAGES = CHAPTERS.flatMap((c, ch) => c.stages.map((s, i) => ({ ...s, ch, i })));
export const COUNT = STAGES.length, STAR = 40, CHESTS = [[5, 100], [10, 200], [15, 400]];
export const chapterAt = i => Math.floor(i / 5);
export const count = mask => (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1);
// 진행 상황: at은 지금까지 깬 화의 수(= 다음에 달릴 화), stars는 화마다 모은 별, chest는 장마다 받은 상자, fails는 이번 화에서 이어서 진 횟수
export const newStory = () => ({ at: 0, stars: Array(COUNT).fill(0), chest: CHAPTERS.map(() => 0), fails: 0 });
export function cleanStory(o) {
  const s = newStory(); if (!o || typeof o !== 'object') return s; const n = (v, m) => Number.isInteger(v) && v > 0 ? Math.min(v, m) : 0;
  s.at = n(o.at, COUNT); s.stars = s.stars.map((_, i) => i < s.at ? n(o.stars?.[i], 7) | 1 : 0); s.chest = s.chest.map((_, i) => n(o.chest?.[i], 3)); s.fails = n(o.fails, 99); return s;
}
export const chapterStars = (s, ch) => s.stars.slice(ch * 5, ch * 5 + 5).reduce((a, m) => a + count(m), 0);
// 여러 번 지면 상대가 조금씩 봐준다
export const ease = s => Math.min(3, Math.max(0, s.fails - 1));
export const soften = (st, e) => e ? { ...st, ...(st.pace && st.mode !== 'chase' ? { pace: st.pace - .018 * e } : {}), ...(st.limit ? { limit: st.limit + 5 * e } : {}), ...(st.every ? { every: st.every + 5 * e } : {}), ...(st.boss ? { boss: { ...st.boss, every: st.boss.every + 3 * e } } : {}) } : st;
// 출전 명단. perf(카트)는 상대 카트의 성능, look은 상대의 차림
export function rosterOf(stage, me, { perf, look, open, rnd = Math.random }) {
  const used = new Set([me.char]), out = [me], add = (char, kart, more = {}) => { used.add(char); out.push({ char, kart, perf: perf(kart), look: look(char), ...more }); };
  const b = stage.boss; if (b) add(actor(b.role, me.char), b.kart, { ...(stage.mode === 'chase' ? { role: 'run' } : {}), trait: { items: b.items, every: b.every }, look: outfit(b.role) });
  const hunt = { role: 'hunt', trait: { items: ['yarn', 'yarn', 'tuna'], every: stage.every } }; if (stage.lead) add(actor(stage.lead, me.char), 4, { ...hunt, look: outfit(stage.lead) });
  for (const r of stage.friends || []) { const c = actor(r, me.char); if (!used.has(c)) add(c, 1 + out.length % 5, { look: outfit(r) }); }
  const kin = ['navi', 'chief'].map(r => actor(r, me.char)), rest = open.filter(c => !used.has(c) && !kin.includes(c)).sort(() => rnd() - .5), want = (stage.hunters || stage.foes || 0) + 1, top = Math.min(5, 1 + stage.ch); // 나를 돕는 두 친구는 상대로 나오지 않는다
  while (out.length < want && (stage.foes || stage.hunters)) add(rest.pop(), Math.floor(rnd() * (top + 1)), stage.hunters ? hunt : stage.sleepy && out.length % 2 ? { trait: { items: ['nap'], every: 16 } } : {});
  return out;
}
