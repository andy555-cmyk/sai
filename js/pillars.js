// 사주 네 기둥(년·월·일·시)과 기운 개수. 절기는 태양 황경으로 직접 계산한다(Meeus 저정밀식, 오차 수 분)
import { dayIndex, jdn } from './saju.js';

const D2R = Math.PI / 180;
const norm = (x) => ((x % 360) + 360) % 360;

// 율리우스일(소수) → 태양 시황경(도)
export function sunLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * D2R;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
    + 0.000289 * Math.sin(3 * M);
  const om = (125.04 - 1934.136 * T) * D2R;
  return norm(L0 + C - 0.00569 - 0.00478 * Math.sin(om));
}

// 한국 표준시 y-m-d h:mi → 율리우스일(세계시 기준, ΔT 무시)
export function jdKst(y, m, d, h = 12, mi = 0) {
  return jdn(y, m, d) - 0.5 + (h - 9 + mi / 60) / 24;
}

// 황경이 target 이 되는 순간(율리우스일) — 근처 추정값에서 뉴턴 반복
export function solarTermJd(target, jdGuess) {
  let jd = jdGuess;
  for (let i = 0; i < 30; i++) {
    let diff = norm(target - sunLongitude(jd));
    if (diff > 180) diff -= 360;
    jd += diff / 0.98564736;
    if (Math.abs(diff) < 1e-7) break;
  }
  return jd;
}

// 율리우스일 → 한국 표준시 {y,m,d,h,mi}
export function kstFromJd(jd) {
  const ms = (jd - 2440587.5) * 86400000 + 9 * 3600000;
  const t = new Date(Math.round(ms / 60000) * 60000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() };
}

export const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4]; // 子丑寅卯辰巳午未申酉戌亥
export const stemEl = (s) => Math.floor(s / 2);

function addDays(y, m, d, n) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

// solar = 양력 {y,m,d}, time = {h, mi} 또는 null(모름), late = 밤 11시 넘어 태어남(시간 모를 때)
// 돌려줌: {year, month, day, hour(null 가능)} 각 0~59 갑자 번호, counts[5], glyphs(6 또는 8)
export function fourPillars(solar, time, late) {
  const { y, m, d } = solar;
  const h = time ? time.h : 12;
  const mi = time ? time.mi : 0;
  const lon = sunLongitude(jdKst(y, m, d, h, mi));

  // 년: 입춘(황경 315°) 전이면 앞 해
  let sy = y;
  if (m <= 2 && lon > 200 && lon < 315) sy -= 1;
  const yearIdx = (((sy - 4) % 60) + 60) % 60;

  // 월: 입춘부터 30°마다 한 달, 0=寅월
  const order = Math.floor(norm(lon - 315) / 30);
  const monthBranch = (2 + order) % 12;
  const firstStem = ((yearIdx % 10) % 5) * 2 + 2;
  const monthStem = (firstStem + order) % 10;
  const monthIdx = sexagenary(monthStem, monthBranch);

  // 일: 밤 11시 30분(한국 경도 보정 자시) 넘으면 다음 날
  const nextDay = time ? h * 60 + mi >= 23 * 60 + 30 : !!late;
  const dd = nextDay ? addDays(y, m, d, 1) : { y, m, d };
  const dayIdx = dayIndex(dd.y, dd.m, dd.d);

  // 시: 23:30~01:29 = 子
  let hourIdx = null;
  if (time) {
    const t = h * 60 + mi;
    const hb = Math.floor(((t + 30) % 1440) / 120);
    const hs = (((dayIdx % 10) % 5) * 2 + hb) % 10;
    hourIdx = sexagenary(hs, hb);
  }

  const pillars = [yearIdx, monthIdx, dayIdx].concat(hourIdx == null ? [] : [hourIdx]);
  const counts = [0, 0, 0, 0, 0];
  pillars.forEach((p) => {
    counts[stemEl(p % 10)]++;
    counts[BRANCH_EL[p % 12]]++;
  });
  return { year: yearIdx, month: monthIdx, day: dayIdx, hour: hourIdx, counts, glyphs: pillars.length * 2, lon };
}

// 천간 번호와 지지 번호 → 60갑자 번호
export function sexagenary(stem, branch) {
  for (let k = 0; k < 6; k++) {
    const idx = stem + 10 * k;
    if (idx % 12 === branch) return idx;
  }
  return -1;
}

// 카드 맞대기 조합
export const stemHap = (a, b) => (a % 10 + 5) % 10 === b % 10; // 천간합 甲己 乙庚 丙辛 丁壬 戊癸
export const HAP_EL = [2, 3, 4, 0, 1]; // 합해서 생기는 기운: 甲己→토 乙庚→금 丙辛→수 丁壬→목 戊癸→화
export const hapResult = (a, b) => HAP_EL[Math.min(a % 10, b % 10) % 5];
export const branchHap = (a, b) => ((a % 12) + (b % 12)) % 12 === 1; // 육합 子丑 寅亥 卯戌 辰酉 巳申 午未
// 삼합: 같은 무리에 지지 셋 申子辰(수) 亥卯未(목) 寅午戌(화) 巳酉丑(금)
export const SAMHAP = [
  { set: [8, 0, 4], el: 4 },
  { set: [11, 3, 7], el: 0 },
  { set: [2, 6, 10], el: 1 },
  { set: [5, 9, 1], el: 3 },
];
