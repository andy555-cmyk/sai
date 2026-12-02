// 오늘의 기운 — 사주 일진 보는 법 그대로: 오늘 날짜 위 글자(일진 천간)가 내 「나」 글자에게 어떤 사이인지(십신)
// + 오늘 날짜 아래 글자와 내 태어난 날 아래 글자가 합인지 충인지
import { dayIndex, STEM_HANJA, STEM_KO, BRANCH_HANJA, BRANCH_KO } from '../js/saju.js';

const el = (s) => Math.floor(s / 2);
// 십신: 내 글자 me, 오늘 글자 t
export function tenGod(me, t) {
  const a = el(me), b = el(t), same = me % 2 === t % 2;
  if (a === b) return same ? 'bi' : 'geop';
  if ((a + 1) % 5 === b) return same ? 'sik' : 'sang';
  if ((a + 2) % 5 === b) return same ? 'pjae' : 'jjae';
  if ((b + 2) % 5 === a) return same ? 'pgwan' : 'jgwan';
  return same ? 'pin' : 'jin';
}
// 오늘 좋은 기운: 오늘 사이를 풀어 주는 쪽(전통 처방을 쉬운 말로)
const helpEl = (me, g) => {
  const a = el(me);
  return { bi: (a + 1) % 5, geop: (a + 1) % 5, sik: (a + 4) % 5, sang: (a + 4) % 5, pjae: a, jjae: a, pgwan: (a + 4) % 5, jgwan: (a + 4) % 5, pin: (a + 2) % 5, jin: (a + 1) % 5 }[g];
};

export const GOD = {
  bi: { hanja: '比肩', ko: '비견', name: '내 편이 많은 날', star: 4,
    line: '나랑 결이 같은 기운이 들어와서 마음이 든든해요, 혼자보다 같이 할 때 일이 빨리 풀려요',
    work: '같이 하자고 먼저 말 꺼내면 판이 커져요', people: '오래된 친구한테 연락하기 좋은 날', money: '나눠 내는 쪽이 오히려 남는 날', care: '고집 둘이 부딪히면 둘 다 안 물러서요, 한 번은 양보' },
  geop: { hanja: '劫財', ko: '겁재', name: '승부욕 올라오는 날', star: 3,
    line: '비슷한 사람끼리 앞서려는 기운이에요, 의욕은 넘치는데 말이 세게 나가기 쉬워요',
    work: '경쟁이 붙은 일은 오늘 밀어붙여도 좋아요', people: '농담이 비교로 들리지 않게 한 번 걸러 말하기', money: '충동 구매, 내기, 빌려주는 돈은 오늘은 쉬기', care: '이기려다 사람을 잃지 않기' },
  sik: { hanja: '食神', ko: '식신', name: '먹고 노는 복 있는 날', star: 5,
    line: '내 안의 재주가 술술 흘러나오는 날이에요, 맛있는 거 먹고 하고 싶던 걸 하면 운이 같이 따라와요',
    work: '만들고 쓰고 꾸미는 일이 손에 착 붙어요', people: '같이 밥 먹자는 말에 좋은 일이 붙어 와요', money: '나를 위한 작은 지출은 아깝지 않은 날', care: '늘어지기 쉬우니 마감 하나만 챙기기' },
  sang: { hanja: '傷官', ko: '상관', name: '말발 서는 날', star: 3,
    line: '생각이 번뜩이고 말이 잘 나오는 날이에요, 아이디어는 최고인데 날이 서기도 쉬워요',
    work: '발표, 제안, 기획처럼 머리 쓰는 일에 강해요', people: '윗사람한테 바른말은 내일로 미루기', money: '내 실력으로 버는 일에 기회가 보여요', care: '맞는 말도 부드럽게, 단톡방은 한 번 읽고 보내기' },
  pjae: { hanja: '偏財', ko: '편재', name: '뜻밖의 기회 오는 날', star: 4,
    line: '바깥에서 일과 사람이 들어오는 날이에요, 생각지 못한 제안이나 연락이 기회가 돼요',
    work: '새 거래, 새 사람, 새 장소에 운이 있어요', people: '오랜만에 연락 온 사람 반갑게 받기', money: '들어오는 돈 운은 좋고 크게 거는 건 금물', care: '벌여 놓은 일이 많아지니 다 잡으려 하지 않기' },
  jjae: { hanja: '正財', ko: '정재', name: '알뜰하게 챙기는 날', star: 4,
    line: '꼼꼼하게 하나씩 쌓이는 날이에요, 한 만큼 정확히 돌아와요',
    work: '정리, 정산, 마무리처럼 끝맺는 일에 좋아요', people: '약속 시간 지키는 게 오늘 최고의 매너', money: '가계부, 적금, 미룬 결제 정리하기 좋은 날', care: '너무 아끼다 사람 사이가 빡빡해지지 않게' },
  pgwan: { hanja: '偏官', ko: '편관', name: '버티면 이기는 날', star: 3,
    line: '밖에서 누르는 힘이 들어오는 날이에요, 부담은 있지만 버틴 만큼 실력이 늘어요',
    work: '어려운 일 하나를 정면으로 끝내기 좋아요', people: '센 사람 만나면 맞서기보다 짧게 정리하기', money: '갑자기 나갈 돈이 생길 수 있으니 여유 두기', care: '몸이 먼저 지쳐요, 일찍 자기' },
  jgwan: { hanja: '正官', ko: '정관', name: '인정받는 날', star: 4,
    line: '질서와 신뢰의 기운이 들어오는 날이에요, 원칙대로 하면 칭찬이 따라와요',
    work: '보고, 서류, 시험처럼 정해진 길이 있는 일에 좋아요', people: '격식 있는 자리, 어른과의 약속에 좋은 날', money: '계약은 꼼꼼히 읽으면 오히려 이득', care: '틀에 너무 갇히면 답답해져요, 저녁엔 풀어 주기' },
  pin: { hanja: '偏印', ko: '편인', name: '촉이 좋은 날', star: 3,
    line: '눈치와 직감이 날카로워지는 날이에요, 남들이 못 보는 게 보이는데 생각이 많아지기도 해요',
    work: '조사, 공부, 기획처럼 혼자 파고드는 일에 좋아요', people: '오늘은 여럿보다 한두 사람이 편해요', money: '새로 배우는 데 쓰는 돈은 남는 장사', care: '걱정이 꼬리를 물면 산책 한 바퀴' },
  jin: { hanja: '正印', ko: '정인', name: '도움 받는 날', star: 5,
    line: '나를 살려 주는 기운이 들어오는 날이에요, 막힌 건 물어보면 생각보다 쉽게 풀려요',
    work: '배우기, 자격증, 서류 준비에 운이 있어요', people: '부모님, 선배, 선생님께 연락하면 좋은 말 들어요', money: '큰돈보다 받는 운, 선물이나 도움이 들어와요', care: '받기만 하면 게을러져요, 오늘 하나는 끝내기' },
};
export const COLOR = [
  { name: '초록', sub: '연두·카키', hex: '#3F8A5C', num: '3, 8', dir: '동쪽', thing: '화분, 나무 소품, 초록 음료' },
  { name: '빨강', sub: '분홍·주황', hex: '#D2492F', num: '2, 7', dir: '남쪽', thing: '빨간 립, 따뜻한 차, 햇볕 쬐기' },
  { name: '노랑', sub: '베이지·갈색', hex: '#D9A520', num: '5, 10', dir: '가운데(집 근처)', thing: '도자기 컵, 고구마·빵 같은 구수한 간식' },
  { name: '흰색', sub: '은색·회색', hex: '#9AA3AB', num: '4, 9', dir: '서쪽', thing: '은 액세서리, 흰 셔츠, 금속 소품' },
  { name: '남색', sub: '검정·하늘색', hex: '#25406B', num: '1, 6', dir: '북쪽', thing: '물 한 잔 더, 검정 소품, 수영·샤워' },
];
export const EL_WORD = ['나무', '불', '흙', '쇠', '물'];

const chung = (a, b) => Math.abs((a % 12) - (b % 12)) === 6;
const yukhap = (a, b) => ((a % 12) + (b % 12)) % 12 === 1;

export function todayFor(meStem, meIdx, date = new Date()) {
  const t = dayIndex(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const ts = t % 10;
  const g = tenGod(meStem, ts);
  const d = GOD[g];
  let star = d.star, extra = '';
  if (meIdx != null) {
    if (yukhap(meIdx, t)) { star = Math.min(5, star + 1); extra = '오늘 날짜 아래 글자가 내 생일과 합이라 일이 맞물려 들어와요'; }
    else if (chung(meIdx, t)) { star = Math.max(2, star - 1); extra = '오늘 날짜 아래 글자가 내 생일과 부딪히는 날이라 이동·약속 변경이 잦을 수 있어요, 여유 있게 움직이기'; }
  }
  const h = helpEl(meStem, g);
  return { date, t, ts, g, d, star, extra, help: h, color: COLOR[h], ilju: `${STEM_KO[ts]}${BRANCH_KO[t % 12]}(${STEM_HANJA[ts]}${BRANCH_HANJA[t % 12]})` };
}
