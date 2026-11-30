// 사주 계산: 생일 → 일주(60갑자 번호). 생일은 이 기기 안에서만 쓰고 어디에도 보내지 않는다
import KoreanLunarCalendar from './klc.mjs';

export const STEM_HANJA = '甲乙丙丁戊己庚辛壬癸';
export const STEM_KO = '갑을병정무기경신임계';
export const BRANCH_HANJA = '子丑寅卯辰巳午未申酉戌亥';
export const BRANCH_KO = '자축인묘진사오미신유술해';
export const EL_NAMES = ['목', '화', '토', '금', '수'];
export const EL_WORD = ['나무', '불', '흙', '쇠', '물'];

// 율리우스 적일 — 날짜를 이어진 날 수로 바꾼다
export function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const y2 = y + 4800 - a;
  const m2 = m + 12 * a - 3;
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}

// 일진 번호 0=甲子 … 59=癸亥 (2000-01-01 = 戊午 = 54 로 검산)
export function dayIndex(y, m, d) {
  return (((jdn(y, m, d) + 49) % 60) + 60) % 60;
}

export const stemOf = (idx) => idx % 10;
export const branchOf = (idx) => idx % 12;
export const elOf = (stem) => Math.floor(stem / 2); // 0목 1화 2토 3금 4수
export const iljuHanja = (idx) => STEM_HANJA[idx % 10] + BRANCH_HANJA[idx % 12];
export const iljuKo = (idx) => STEM_KO[idx % 10] + BRANCH_KO[idx % 12];

function addDays(y, m, d, n) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function validSolar(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

// birth = {y,m,d, lunar:bool, leap:bool, late:bool(밤 11시 넘어 태어남)}
// 돌려줌 {ok, idx, solar:{y,m,d}, err}
export function fromBirth(birth) {
  let { y, m, d } = birth;
  y = +y; m = +m; d = +d;
  if (!y || !m || !d) return { ok: false, err: '생년월일을 다 넣어 주세요' };
  if (y < 1920 || y > 2030) return { ok: false, err: '1920년부터 2030년 사이로 넣어 주세요' };
  let solar = { y, m, d };
  if (birth.lunar) {
    const cal = new KoreanLunarCalendar();
    if (!cal.setLunarDate(y, m, d, !!birth.leap)) {
      return { ok: false, err: birth.leap ? '그해 그달에는 윤달이 없어요' : '음력에 없는 날짜예요' };
    }
    const sc = cal.getSolarCalendar();
    solar = { y: sc.year, m: sc.month, d: sc.day };
  } else if (!validSolar(y, m, d)) {
    return { ok: false, err: '달력에 없는 날짜예요' };
  }
  // 명리에서는 밤 11시(자시)부터 다음 날로 본다
  const base = birth.late ? addDays(solar.y, solar.m, solar.d, 1) : solar;
  return { ok: true, idx: dayIndex(base.y, base.m, base.d), solar };
}
