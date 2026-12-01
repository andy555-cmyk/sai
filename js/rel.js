// 관계 계산: 오행 상생·상극으로 짝 이름, 모임 칭호, 나의 귀인, 모임 진단을 정한다
// 같은 방이면 누가 보든 같은 결과가 나오도록 무작위 없이 순서로만 정한다
import { stemOf, branchOf, elOf } from './saju.js';

export const genTo = (a, b) => (a + 1) % 5 === b; // a가 b를 살림(상생)
export const ctlTo = (a, b) => (a + 2) % 5 === b; // a가 b를 다듬음(상극)

const EL_ORDER = ['목', '화', '토', '금', '수'];

// 두 사람 사이 관계 — from 기준
// kind: same | gen | ctl ,  dir: out(내가 줌·다듬음) | in(받음·다듬어짐)
export function pairOf(a, b) {
  const ea = elOf(stemOf(a.idx)), eb = elOf(stemOf(b.idx));
  if (ea === eb) return { kind: 'same', el: EL_ORDER[ea], key: EL_ORDER[ea] };
  if (genTo(ea, eb)) return { kind: 'gen', dir: 'out', key: `${EL_ORDER[ea]}>${EL_ORDER[eb]}` };
  if (genTo(eb, ea)) return { kind: 'gen', dir: 'in', key: `${EL_ORDER[eb]}>${EL_ORDER[ea]}` };
  if (ctlTo(ea, eb)) return { kind: 'ctl', dir: 'out', key: `${EL_ORDER[ea]}>${EL_ORDER[eb]}` };
  return { kind: 'ctl', dir: 'in', key: `${EL_ORDER[eb]}>${EL_ORDER[ea]}` };
}

export const PAIR_NAME = { same: '닮은꼴', gen: '귀인 사이', ctl: '티격태격 단짝' };

// 모임 안 자리 점수
function roleScores(members, i) {
  const me = elOf(stemOf(members[i].idx));
  const s = { vitamin: 0, bokdeong: 0, bridge: 0, solver: 0, pillar: 0, rest: 0 };
  const els = members.map((m) => elOf(stemOf(m.idx)));
  els.forEach((e, j) => {
    if (j === i) return;
    if (e === me) s.rest++;
    else if (genTo(me, e)) s.vitamin++;
    else if (genTo(e, me)) s.bokdeong++;
    else if (ctlTo(me, e)) s.solver++;
    else s.pillar++;
  });
  // 징검다리: 부딪히는 두 사람(x가 y를 다듬음) 사이에서 x→나→y 로 기운을 잇는 자리
  const prev = (me + 4) % 5, next = (me + 1) % 5;
  const nPrev = els.filter((e, j) => j !== i && e === prev).length;
  const nNext = els.filter((e, j) => j !== i && e === next).length;
  s.bridge = Math.min(nPrev, nNext) * 1.6;
  return s;
}

// 칭호 배정: 점수 높은 자리부터, 같은 칭호가 몰리지 않게
export function assignTitles(members) {
  const n = members.length;
  if (n < 3) return members.map(() => null);
  const cap = Math.max(1, Math.ceil(n / 6));
  const cand = [];
  members.forEach((_, i) => {
    const s = roleScores(members, i);
    Object.entries(s).forEach(([role, v]) => cand.push({ i, role, v }));
  });
  cand.sort((a, b) => b.v - a.v || a.i - b.i);
  const out = members.map(() => null);
  const used = {};
  for (const c of cand) {
    if (out[c.i] || c.v <= 0) continue;
    if ((used[c.role] || 0) >= cap) continue;
    out[c.i] = c.role;
    used[c.role] = (used[c.role] || 0) + 1;
  }
  // 남은 사람은 덜 쓰인 자리 가운데 점수가 높은 쪽(같은 칭호가 겹치지 않게)
  out.forEach((r, i) => {
    if (r) return;
    const s = roleScores(members, i);
    const pick = Object.entries(s).sort((a, b) => (a[1] > 0 ? 0 : 1) - (b[1] > 0 ? 0 : 1) || (used[a[0]] || 0) - (used[b[0]] || 0) || b[1] - a[1])[0][0];
    out[i] = pick;
    used[pick] = (used[pick] || 0) + 1;
  });
  return out;
}

// 나의 귀인 — 모두에게 반드시 한 명. 순서: 살려 주는 사람 > 같은 기운 > 다듬어 주는 사람 > 내가 살리는 사람 > 내가 다듬는 사람
const GUIIN_ORDER = [
  { kind: 'gen', dir: 'in', type: 'grow' },
  { kind: 'same', type: 'lean' },
  { kind: 'ctl', dir: 'in', type: 'firm' },
  { kind: 'gen', dir: 'out', type: 'shine' },
  { kind: 'ctl', dir: 'out', type: 'stage' },
];

export function guiinFor(members, i) {
  if (members.length < 2) return null;
  // 이미 다른 사람의 귀인으로 많이 뽑힌 사람은 뒤로 (한 사람에게 몰리지 않게)
  const load = members.map(() => 0);
  for (let k = 0; k < i; k++) {
    const g = pickGuiin(members, k, load);
    if (g) load[g.j]++;
  }
  return pickGuiin(members, i, load);
}

function pickGuiin(members, i, load) {
  for (const rule of GUIIN_ORDER) {
    const hits = [];
    members.forEach((m, j) => {
      if (j === i) return;
      const p = pairOf(members[i], m);
      if (p.kind === rule.kind && (!rule.dir || p.dir === rule.dir)) hits.push(j);
    });
    if (hits.length) {
      hits.sort((a, b) => load[a] - load[b] || a - b);
      return { j: hits[0], type: rule.type, pair: pairOf(members[i], members[hits[0]]) };
    }
  }
  return null;
}

// 모임 진단
export function diagnose(members) {
  const cnt = [0, 0, 0, 0, 0];
  members.forEach((m) => cnt[elOf(stemOf(m.idx))]++);
  const n = members.length;
  const max = Math.max(...cnt);
  const tops = cnt.map((c, e) => (c === max ? e : -1)).filter((e) => e >= 0);
  const missing = cnt.map((c, e) => (c === 0 ? e : -1)).filter((e) => e >= 0);
  return {
    counts: cnt,
    dominant: max >= 2 && tops.length === 1 ? EL_ORDER[tops[0]] : null,
    complete: missing.length === 0,
    missing: n >= 3 ? missing.map((e) => EL_ORDER[e]) : [],
    season: seasonOf(cnt, tops),
  };
}

// 풍경 계절: 가장 많은 기운의 계절, 비기면 앞선 기운
function seasonOf(cnt, tops) {
  const e = tops.length ? tops[0] : 0;
  return ['spring', 'summer', 'lateSummer', 'autumn', 'winter'][e];
}

export const elIndex = (name) => EL_ORDER.indexOf(name);
export { EL_ORDER, stemOf, branchOf };

// ── 기운 지도: 두 사람 사이 점수(60~99) ──────────────────
// 누가 보든 같은 점수(대칭). 60 밑으로는 내려가지 않는다(놀림·상처 방지)
// 근거는 화면에 그대로 보여 줄 수 있는 것만 더한다
import { stemHap, branchHap, SAMHAP } from './pillars.js';
const samhapPair = (a, b) => a % 12 !== b % 12 && SAMHAP.some((t) => t.set.includes(a % 12) && t.set.includes(b % 12));
// 내 구슬에 0개인 기운을 상대가 2개 이상 가진 것
export function fillsFor(me, other) {
  if (!me.counts || !other.counts) return [];
  return me.counts.map((c, e) => (c === 0 && other.counts[e] >= 2 ? { e, n: other.counts[e] } : null)).filter(Boolean);
}
export function bondOf(a, b) {
  const p = pairOf(a, b);
  const parts = [];
  if (stemHap(a.idx, b.idx)) parts.push({ k: 'stemhap', v: 12 });
  if (branchHap(a.idx, b.idx)) parts.push({ k: 'branchhap', v: 10 });
  if (samhapPair(a.idx, b.idx)) parts.push({ k: 'samhap', v: 6 });
  parts.push({ k: p.kind, v: p.kind === 'gen' ? 13 : p.kind === 'same' ? 10 : 4 });
  const inF = fillsFor(a, b), outF = fillsFor(b, a);
  const fv = Math.min(10, (inF.length + outF.length) * 5);
  if (fv) parts.push({ k: 'fill', v: fv });
  const score = Math.min(99, 60 + parts.reduce((s, x) => s + x.v, 0));
  // a 입장에서 붙이는 이름
  let label;
  if (parts.some((x) => x.k === 'stemhap' || x.k === 'branchhap')) label = '찰떡';
  else if (inF.length) label = '채워 주는 사이';
  else if (p.kind === 'gen') label = p.dir === 'in' ? '키워 주는 사이' : '내가 키우는 사이';
  else if (outF.length) label = '내가 채워 주는 사이';
  else if (samhapPair(a.idx, b.idx)) label = '한 팀 후보';
  else if (p.kind === 'same') label = '닮은꼴';
  else label = '티격태격 크는 사이';
  return { score, label, parts, pair: p, inF, outF };
}
// 방 안 모든 짝 점수
export function bondsOf(members) {
  const out = [];
  for (let a = 0; a < members.length; a++) for (let b = a + 1; b < members.length; b++) out.push({ a, b, ...bondOf(members[a], members[b]) });
  return out;
}
