// 그림·색·드묾 표 — 화면과 저장 그림이 같이 쓴다
export const CHAR_KEYS = ['gap', 'eul', 'byeong', 'jeong', 'mu', 'gi', 'gyeong', 'sin', 'im', 'gye'];

// 기운(오행) 0목 1화 2토 3금 4수 — 색은 캐릭터 그림에서 뽑았다
export const ELS = [
  { ko: '목', word: '나무', color: '#3F7A64', soft: '#DCE8DF', icon: 'M12 1.8c4.4 3.4 6.6 7.3 6.6 10.6a6.3 6.3 0 0 1-5.5 6.2V22h-2.2v-3.4a6.3 6.3 0 0 1-5.5-6.2c0-3.3 2.2-7.2 6.6-10.6z' },
  { ko: '화', word: '불', color: '#C2412F', soft: '#F4DAD2', icon: 'M12.4 1.6c.9 4 6.4 6.3 6.4 12.3a6.8 6.8 0 0 1-13.6 0c0-3.3 1.9-5.6 3.4-6.9-.1 2.2.9 3.6 2.2 3.9-.4-3.9.6-7 1.6-9.3z' },
  { ko: '토', word: '흙', color: '#B8862B', soft: '#F1E3C2', icon: 'M1.6 20.4 8.7 7.6l4.1 6.3 2.4-3.6 7.2 10.1z' },
  { ko: '금', word: '쇠', color: '#6F7880', soft: '#E4E6E8', icon: 'M12 2.6a9.4 9.4 0 1 0 0 18.8 9.4 9.4 0 0 0 0-18.8zM9.1 9.1h5.8v5.8H9.1z', evenodd: true },
  { ko: '수', word: '물', color: '#25406B', soft: '#D9E1EE', icon: 'M12 1.6c3.3 5 7.4 8.7 7.4 13a7.4 7.4 0 0 1-14.8 0c0-4.3 4.1-8 7.4-13z' },
];

// 태어난 날 지지(子~亥) → 패 그림의 하늘·땅
export const SCENES = [
  { sky: ['#1B2742', '#3E5075'], ground: '#DDE3EA', far: '#5B6A88', orb: 'moon', orbY: 0.22, fx: 'snow' }, // 子 한겨울 밤
  { sky: ['#37415F', '#BBA6B4'], ground: '#E4E1E3', far: '#7D7891', orb: 'moon', orbY: 0.5, fx: 'snow' }, // 丑 늦겨울 새벽
  { sky: ['#66789E', '#F0C7A4'], ground: '#9FB08C', far: '#8C8FA6', orb: 'sun', orbY: 0.72, fx: null, pale: true }, // 寅 이른 봄 새벽
  { sky: ['#9AC4DE', '#F6E6C6'], ground: '#A6C27D', far: '#9DB7AE', orb: 'sun', orbY: 0.36, fx: 'petal' }, // 卯 봄 아침
  { sky: ['#8CBEDB', '#EDF1D7'], ground: '#8DB36A', far: '#93B39F', orb: 'sun', orbY: 0.24, fx: 'petal' }, // 辰 늦봄 오전
  { sky: ['#6AAED9', '#E3F0F1'], ground: '#7CA95D', far: '#86A9A6', orb: 'sun', orbY: 0.16, fx: null }, // 巳 초여름 한낮 전
  { sky: ['#4A9BD3', '#D6ECF4'], ground: '#6A9C4C', far: '#7EA2A8', orb: 'sun', orbY: 0.1, fx: null, strong: true }, // 午 한여름 정오
  { sky: ['#7BB1D2', '#F3E1B2'], ground: '#8CA352', far: '#A3AE8E', orb: 'sun', orbY: 0.3, fx: null }, // 未 늦여름 오후
  { sky: ['#8AAFC9', '#F1DBAD'], ground: '#B7A059', far: '#A8A58C', orb: 'sun', orbY: 0.42, fx: 'leaf' }, // 申 초가을 오후
  { sky: ['#D98764', '#F5D59F'], ground: '#A47548', far: '#B5806A', orb: 'sun', orbY: 0.66, fx: 'leaf', set: true }, // 酉 가을 저녁
  { sky: ['#29283F', '#6A4E5C'], ground: '#6E5847', far: '#5B4A57', orb: 'moon', orbY: 0.26, fx: 'leaf' }, // 戌 늦가을 밤
  { sky: ['#1F2D47', '#4A5A77'], ground: '#9A9CA2', far: '#59657D', orb: 'moon', orbY: 0.3, fx: 'snow', light: true }, // 亥 초겨울 밤
];

// 기운 개수 꼴이 드문지 — tools/rarity.mjs 로 1965~2010년생 날짜를 전부 세서 얻은 비율(%)
// 시간 모름 = 6글자(16,801일), 시간 앎 = 8글자(201,612가지)
const RARE = {
  6: { all5: 10.5, max4: 9.8, max5: 1.1, max6: 0.06, miss3: 4.7 },
  8: { max5: 6.4, max6: 0.9, max7: 0.08, miss3: 0.9 },
};

export function rarityOf(counts) {
  const glyphs = counts.reduce((a, b) => a + b, 0);
  const t = RARE[glyphs];
  if (!t) return null;
  const mx = Math.max(...counts);
  const top = counts.indexOf(mx);
  const miss = counts.filter((c) => c === 0).length;
  const cands = [];
  if (t['max' + Math.min(mx, glyphs === 6 ? 6 : 7)] && mx >= (glyphs === 6 ? 4 : 5)) {
    const key = 'max' + Math.min(mx, glyphs === 6 ? 6 : 7);
    cands.push({ pct: t[key], label: `${ELS[top].word}이 ${KNUM[mx]}인 패` });
  }
  if (t.miss3 && miss >= 3) cands.push({ pct: t.miss3, label: '두 기운에 몰린 패' });
  if (t.all5 && miss === 0) cands.push({ pct: t.all5, label: '다섯 기운이 다 있는 패' });
  if (!cands.length) return null;
  cands.sort((a, b) => a.pct - b.pct);
  const c = cands[0];
  return { ...c, label: fixJosa(c.label), per: perText(c.pct) };
}

const KNUM = ['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟'];
export { KNUM };

// 「나무이」 → 「나무가」 처럼 받침에 따라 조사를 고친다
export function josa(word, withBatchim, without) {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return word + without;
  return word + ((c - 0xac00) % 28 ? withBatchim : without);
}
function fixJosa(label) {
  return label.replace(/(나무|불|흙|쇠|물)이 /, (m, w) => josa(w, '이', '가') + ' ');
}

function perText(pct) {
  if (pct >= 1) return `백 명 중 ${Math.max(1, Math.round(pct))}명 꼴`;
  const n = Math.max(1, Math.round(pct * 10));
  return `천 명 중 ${n}명 꼴`;
}
