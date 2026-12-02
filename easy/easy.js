// 쉬운 판: 생일 → 10가지 캐릭터 중 하나(사주의 「나」 글자) → 친구랑 몇 점
import { fromBirth, STEM_HANJA, STEM_KO, BRANCH_HANJA, iljuHanja } from '../js/saju.js';
import { fourPillars, BRANCH_EL } from '../js/pillars.js';
import { cardSVG } from '../js/art.js';
import { STEMS } from '../js/content.js';
import { CHAR_KEYS } from '../js/data.js';
import { todayFor, EL_WORD as ELW } from './today.js?v=12021556';

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = (s) => `../img/c_${CHAR_KEYS[s]}.webp`;
const imgS = (s) => `../img/c_${CHAR_KEYS[s]}_s.webp`;
const clean = (s) => String(s || '').replace(/[\u0000-\u001f<>"'`&]/g, '').trim().slice(0, 8);
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return (c < 0xac00 || c > 0xd7a3) ? b : (c - 0xac00) % 28 ? a : b; };

// 10가지 캐릭터 — 이름 하나 + 사람 별명 하나
const NICK = ['앞장서는 맏이', '어디서든 적응왕', '분위기 메이커', '다정한 챙김러', '듬직한 버팀목', '알뜰한 살림꾼', '직진 해결사', '섬세한 완벽러', '자유로운 탐험가', '조용한 공감러'];
const COLOR = ['#3F7A64', '#3F7A64', '#C2412F', '#C2412F', '#B8862B', '#B8862B', '#6F7880', '#6F7880', '#25406B', '#25406B'];
const SOFT = ['#E3EEE6', '#E3EEE6', '#F6E1DA', '#F6E1DA', '#F3E8CC', '#F3E8CC', '#E8EAEC', '#E8EAEC', '#DFE5EF', '#DFE5EF'];
const EL = ['나무', '불', '흙', '쇠', '물'];
const el = (s) => Math.floor(s / 2);
const typeName = (s) => STEMS[s].name;

// 두 캐릭터 사이 — 점수와 한 줄(누가 봐도 같은 결과)
function match(a, b) {
  const ea = el(a), eb = el(b);
  const A = typeName(a), B = typeName(b);
  if ((a + 5) % 10 === b) return { score: 95, name: '찰떡', line: `${A}${jo(A, '과', '와')} ${B}${jo(B, '은', '는')} 서로 끌어당기는 짝, 같이 있으면 새 기운이 생겨요` };
  if (ea === eb) return { score: a === b ? 80 : 82, name: '닮은꼴', line: `둘 다 ${EL[ea]} 기운, 말 안 해도 통하는데 고집도 닮았어요` };
  if ((ea + 1) % 5 === eb) return { score: 88, name: '내가 키워 주는 사이', line: `${EL[ea]}${jo(EL[ea], '이', '가')} ${EL[eb]}${jo(EL[eb], '을', '를')} 살리듯, ${A}${jo(A, '이', '가')} ${B}${jo(B, '을', '를')} 밀어 줘요` };
  if ((eb + 1) % 5 === ea) return { score: 88, name: '날 키워 주는 사이', line: `${EL[eb]}${jo(EL[eb], '이', '가')} ${EL[ea]}${jo(EL[ea], '을', '를')} 살리듯, ${B}${jo(B, '이', '가')} ${A}${jo(A, '을', '를')} 밀어 줘요` };
  if ((ea + 2) % 5 === eb) return { score: 72, name: '티격태격 크는 사이', line: `${A}${jo(A, '이', '가')} 자꾸 ${B}${jo(B, '을', '를')} 다듬으려 해요, 부딪히는 만큼 둘 다 단단해져요` };
  return { score: 72, name: '티격태격 크는 사이', line: `${B}${jo(B, '이', '가')} 자꾸 ${A}${jo(A, '을', '를')} 다듬으려 해요, 부딪히는 만큼 둘 다 단단해져요` };
}
// 1987·88년 서머타임: 시계가 한 시간 빨랐으니 실제 시각으로 되돌린다(기존 판과 같은 계산)
function summerTime(sd, t) {
  const R = { 1987: [510, 1011], 1988: [508, 1009] }[sd.y];
  if (!t || !R) return { s: sd, t };
  const k = sd.m * 100 + sd.d;
  const on = (k > R[0] || (k === R[0] && t.h >= 3)) && (k < R[1] || (k === R[1] && t.h < 2));
  if (!on) return { s: sd, t };
  const d = new Date(Date.UTC(sd.y, sd.m - 1, sd.d, t.h - 1, t.mi));
  return { s: { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }, t: { h: d.getUTCHours(), mi: d.getUTCMinutes() } };
}
const pae = (idx, counts, s) => `<figure class="pae" aria-label="${typeName(s)}형 기운패">${cardSVG({ idx, counts, img: img(s) })}
  <span class="pae-seal" aria-hidden="true"><i>${iljuHanja(idx)[0]}</i><i>${iljuHanja(idx)[1]}</i></span>
  <p class="pae-name"><small>${NICK[s]}</small>${typeName(s)}형</p>
  <p class="pae-cnt">${counts.map((c, e) => `${EL[e]} ${c}`).join(' · ')}</p></figure>`;
const bestOf = (s) => (s + 5) % 10;                       // 찰떡
const growOf = (s) => ((el(s) + 4) % 5) * 2 + (s % 2);      // 날 키워 주는
const rubOf = (s) => ((el(s) + 3) % 5) * 2 + (s % 2);       // 티격태격

function parse() {
  const h = location.hash.slice(1) || '/';
  const [path, qs] = h.split('?');
  return { path, q: new URLSearchParams(qs || '') };
}
const cOf = (v) => (/^\d{5}$/.test(v || '') ? v.split('').map(Number) : null);
function friendFrom(q) {
  const f = q.get('f');
  if (f === null || !/^\d$/.test(f)) return null;
  return { s: +f, n: clean(q.get('fn')) || '친구', c: cOf(q.get('fc')) };
}
// 둘 중 한쪽에 없는 기운을 다른 쪽이 2개 넘게 가졌으면 「채워 주는」 짝
function fillLine(a, ac, b, bc, an, bn) {
  if (!ac || !bc) return { add: 0, text: '' };
  const ab = ac.map((x, e) => (x === 0 && bc[e] >= 2 ? e : -1)).filter((e) => e >= 0);
  const ba = bc.map((x, e) => (x === 0 && ac[e] >= 2 ? e : -1)).filter((e) => e >= 0);
  const t = [];
  if (ab.length) t.push(`${an}에게 없는 ${ab.map((e) => EL[e]).join('·')} 기운을 ${bn}${jo(bn, '이', '가')} 채워 줘요`);
  if (ba.length) t.push(`${bn}에게 없는 ${ba.map((e) => EL[e]).join('·')} 기운을 ${an}${jo(an, '이', '가')} 채워 줘요`);
  return { add: Math.min(4, (ab.length + ba.length) * 2), text: t.join(', ') };
}
const face = (s, cls = '') => `<span class="face ${cls}" style="--c:${COLOR[s]};--s:${SOFT[s]}"><img src="${imgS(s)}" alt="" width="195" height="240"></span>`;

const saved = () => { try { const v = JSON.parse(localStorage.getItem('sai.easy')); return v && /^\d$/.test(String(v.s)) ? v : null; } catch (e) { return null; } };
function todayHTML(s, i) {
  const T = todayFor(s, i);
  const d = T.d, c = T.color, h = T.help;
  const stars = '★'.repeat(T.star) + '☆'.repeat(5 - T.star);
  return `<section class="today">
    <p class="t-date">${T.date.getMonth() + 1}월 ${T.date.getDate()}일, 오늘 내 패에 드는 기운</p>
    <h2>${esc(d.name)} <span class="t-star" aria-label="5점 중 ${T.star}점">${stars}</span></h2>
    <p class="t-line">${esc(d.line)}</p>
    <div class="lucky">
      <div class="lk"><span class="sw" style="background:${c.hex}"></span><p><small>오늘 좋은 색</small><b>${c.name}</b><span>${c.sub}</span></p></div>
      <div class="lk"><span class="lk-faces">${face(h * 2, 'xs')}${face(h * 2 + 1, 'xs')}</span><p><small>오늘 나랑 맞는 기운</small><b>${ELW[h]}</b><span>${typeName(h * 2)}·${typeName(h * 2 + 1)}형 친구</span></p></div>
    </div>
    <details class="t-more"><summary>오늘 더 보기</summary>
      ${T.extra ? `<p class="t-extra">${esc(T.extra)}</p>` : ''}
      <dl class="t-grid">
        <div><dt>일</dt><dd>${esc(d.work)}</dd></div>
        <div><dt>사람</dt><dd>${esc(d.people)}</dd></div>
        <div><dt>돈</dt><dd>${esc(d.money)}</dd></div>
        <div><dt>조심</dt><dd>${esc(d.care)}</dd></div>
      </dl>
      <ul class="lk-more"><li><small>숫자</small>${c.num}</li><li><small>방향</small>${c.dir}</li><li><small>챙기면 좋은 것</small>${c.thing}</li></ul>
      <p class="t-how">오늘 날짜를 사주 글자로 쓰면 ${T.ilju}, 위 글자가 나에게 ${d.ko}(${d.hanja})${jo(d.ko, '이라서', '라서')} 이렇게 봤어요, 내일은 또 바뀌어요</p>
    </details>
  </section>`;
}

function viewHome(q) {
  const fr = friendFrom(q);
  const sv = !fr && saved();
  const y0 = new Date().getFullYear();
  app.innerHTML = `
  ${sv ? `<a class="back" href="#/t/${sv.s}?${new URLSearchParams({ n: sv.n, i: sv.i, c: sv.c || '', k: sv.k ? 1 : '' })}">${face(sv.s, 'xs')}<span><b>${esc(sv.n === '나' ? '내' : sv.n + '님')} 기운패 다시 보기</b><small>${typeName(sv.s)}형 · 오늘의 기운은 날마다 바뀌어요</small></span></a>` : ''}
  ${fr ? `<section class="fr-banner">${face(fr.s, 'sm')}<p><b>${esc(fr.n)}</b>님 기운패는 <b>${typeName(fr.s)}형</b>이에요<br>내 생일을 넣으면 둘이 몇 점인지 나와요</p></section>` : ''}
  <section class="hero">
    <p class="kicker">생일만 넣으면 나오는</p>
    <h1>나를 닮은<br>사주 캐릭터 기운패</h1>
    <p class="hero-sub">캐릭터는 10가지, 친구랑 맞춰 보면 몇 점인지도 나와요</p>
    <ul class="ten">${STEMS.map((_, s) => `<li>${face(s, 'xs')}<span>${typeName(s)}</span></li>`).join('')}</ul>
  </section>
  <form class="form" novalidate>
    <label class="f"><span>이름이나 별명</span><input name="n" maxlength="8" placeholder="예) 수아" autocomplete="nickname"></label>
    <div class="f"><span>생일</span>
      <div class="ymd">
        <select name="y" aria-label="태어난 해"><option value="">년</option>${Array.from({ length: y0 - 1919 }, (_, i) => y0 - i).map((y) => `<option>${y}</option>`).join('')}</select>
        <select name="m" aria-label="태어난 달"><option value="">월</option>${Array.from({ length: 12 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select>
        <select name="d" aria-label="태어난 날"><option value="">일</option>${Array.from({ length: 31 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select>
      </div>
      <div class="seg"><label><input type="radio" name="cal" value="solar" checked><span>양력</span></label><label><input type="radio" name="cal" value="lunar"><span>음력</span></label></div>
      <label class="chk" hidden><input type="checkbox" name="leap"> 윤달이에요</label>
    </div>
    <div class="f"><span>태어난 시간 <em>골라도 되고 안 골라도 돼요</em></span>
      <div class="hm">
        <select name="h" aria-label="태어난 시"><option value="">모름</option>${Array.from({ length: 24 }, (_, i) => `<option value="${i}">${i < 12 ? '오전' : '오후'} ${i % 12 || 12}시</option>`).join('')}</select>
        <select name="mi" aria-label="태어난 분" hidden>${Array.from({ length: 12 }, (_, i) => `<option value="${i * 5}">${String(i * 5).padStart(2, '0')}분</option>`).join('')}</select>
      </div>
      <p class="hint">넣으면 사주 8글자를 다 봐서 더 정확해져요</p>
    </div>
    <p class="err" role="alert"></p>
    <button class="btn">${fr ? '내 기운패 받고 궁합 보기' : '내 기운패 받기'}</button>
  </form>`;
  const f = app.querySelector('form');
  f.cal.forEach((x) => x.addEventListener('change', () => { f.querySelector('.chk').hidden = f.cal.value !== 'lunar'; }));
  f.h.addEventListener('change', () => { f.mi.hidden = f.h.value === ''; });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const b = fromBirth({ y: +f.y.value, m: +f.m.value, d: +f.d.value, lunar: f.cal.value === 'lunar', leap: f.leap.checked });
    if (!b.ok) { f.querySelector('.err').textContent = b.err; return; }
    const known = f.h.value !== '';
    const fx = summerTime(b.solar, known ? { h: +f.h.value, mi: +f.mi.value } : null);
    const P = fourPillars(fx.s, fx.t, false);
    const n = clean(f.n.value) || '나';
    const c = P.counts.join('');
    const pp = [P.year, P.month, P.day, P.hour == null ? '' : P.hour].join('.');
    const p = new URLSearchParams({ n, i: P.day, c, k: known ? 1 : '', p: pp });
    if (fr) { p.set('f', fr.s); p.set('fn', fr.n); if (fr.c) p.set('fc', fr.c.join('')); }
    else { try { localStorage.setItem('sai.easy', JSON.stringify({ s: P.day % 10, i: P.day, n, c, k: known, p: pp })); } catch (er) {} }
    location.hash = `#/t/${P.day % 10}?${p}`;
  });
}

const ELC = ['#3F8A5C', '#D2492F', '#C99A1E', '#8E98A1', '#25406B'];
const ELS = ['#E3F0E7', '#FBE4DE', '#F7EDD2', '#ECEEF0', '#DFE6F2'];
// 사주 8글자 표: 시·일·월·년, 위 글자(천간)·아래 글자(지지), 「나」 칸만 굵게
function eightHTML(s, idx, pq) {
  const pp = (pq || '').split('.').map((x) => (x === '' ? null : +x));
  const P = pp.length === 4 ? pp : [null, null, idx, null];
  const cols = [['시', P[3]], ['날', P[2]], ['달', P[1]], ['해', P[0]]];
  const cell = (ch, e, me) => `<span class="g${me ? ' is-me' : ''}" style="--c:${ELC[e]};--s:${ELS[e]}"><b>${ch}</b><small>${EL[e]}</small>${me ? '<em>이게 나</em>' : ''}</span>`;
  const none = '<span class="g is-none"><b>?</b><small>모름</small></span>';
  return `<div class="eight" role="img" aria-label="사주 8글자, 태어난 날 위 글자가 나">
    ${cols.map(([lab, v], k) => `<div class="col"><i>${lab}</i>${v == null ? none + none : cell(STEM_HANJA[v % 10], Math.floor((v % 10) / 2), k === 1) + cell(BRANCH_HANJA[v % 12], BRANCH_EL[v % 12], false)}</div>`).join('')}
  </div>`;
}
// 많은 기운이 「나」에게 어떤 사이인지로 풀이 — 캐릭터는 나, 둘레 글자는 나를 둘러싼 환경
const REL = {
  same: (m, me) => `둘레에도 나와 같은 ${m} 기운이 많아요, 내 편이 든든하고 내 고집도 센 ${me}예요`,
  out: (m, me, my) => `${my}${jo(my, '이', '가')} ${m}${jo(m, '을', '를')} 키우듯, 내 힘이 밖으로 잘 흘러나가요, 재주와 말이 잘 나오는 ${me}예요`,
  ctl: (m, me, my) => `${my}${jo(my, '이', '가')} ${m}${jo(m, '을', '를')} 다루는 사이라, 챙기고 벌일 일이 많아요, 손이 바쁜 ${me}예요`,
  hit: (m, me, my) => `${m}${jo(m, '은', '는')} ${my}${jo(my, '을', '를')} 다듬는 기운이에요, 깎이고 다듬어지며 단단해지는 ${me}예요, 책임감도 강해요`,
  feed: (m, me, my) => `${m}${jo(m, '은', '는')} ${my}${jo(my, '을', '를')} 키워 주는 기운이에요, 둘레의 도움을 많이 받고 배우는 힘이 큰 ${me}예요`,
};
function whyLine(s, cnt, mine, known) {
  const a = el(s);
  const around = cnt.map((x, e) => (e === a ? x - 1 : x));     // 「나」 한 글자는 빼고 센 둘레
  const mx = Math.max(...around);
  const m = around.indexOf(mx);
  const k = m === a ? 'same' : (a + 1) % 5 === m ? 'out' : (a + 2) % 5 === m ? 'ctl' : (m + 2) % 5 === a ? 'hit' : 'feed';
  const me = typeName(s), my = EL[a];
  const none = cnt.map((x, e) => (x === 0 ? EL[e] : '')).filter(Boolean);
  return `<p class="why-1"><b>캐릭터는 「나」 한 글자로 정해져요</b><br>${mine} 태어난 날 위 글자가 ${STEM_HANJA[s]}(${my})라서 ${me}형이에요<br>나머지 ${known ? '일곱' : '다섯'} 글자는 나를 둘러싼 환경이에요</p>
    <p class="why-2"><b>${EL[m]} ${mx}개가 가장 많아요</b> → ${REL[k](EL[m], me, my)}${none.length ? `<br>${none.join('·')} 기운은 없어요, ${none[0]} 많은 친구가 채워 줘요` : ''}</p>`;
}
function viewType(s, q) {
  const st = STEMS[s];
  const n = clean(q.get('n')) || '나';
  const me = n === '나' ? '나' : n;
  const idx = /^\d+$/.test(q.get('i') || '') && +q.get('i') < 60 && +q.get('i') % 10 === s ? +q.get('i') : s;
  const c = cOf(q.get('c'));
  const known = q.get('k') === '1';
  const fr = friendFrom(q);
  const mine = n === '나' ? '내' : `${esc(n)}님`;
  const pair = (t, label) => { const m = match(s, t); return `<li>${face(t, 'sm')}<div><small>${label}</small><b>${typeName(t)}형</b><span>${m.score}점 · ${NICK[t]}</span></div></li>`; };
  let vs = '';
  if (fr) {
    const m = match(s, fr.s);
    const fl = fillLine(s, c, fr.s, fr.c, me, fr.n);
    vs = `<section class="vs">
      <div class="vs-faces">${face(s)}<b class="vs-x">×</b>${face(fr.s)}</div>
      <p class="vs-names">${esc(me)} <small>${typeName(s)}형</small> × ${esc(fr.n)} <small>${typeName(fr.s)}형</small></p>
      <p class="vs-score">${Math.min(99, m.score + fl.add)}<small>점</small></p>
      <p class="vs-name">${fl.add && m.score < 90 ? '채워 주는 사이' : m.name}</p>
      <p class="vs-line">${esc(m.line)}</p>
      ${fl.text ? `<p class="vs-line">${esc(fl.text)}</p>` : ''}
    </section>`;
  }
  const cnt = c || [0, 0, 0, 0, 0];
  const mx = Math.max(...cnt), most = cnt.map((x, e) => (x === mx ? EL[e] : '')).filter(Boolean), none = cnt.map((x, e) => (x === 0 ? EL[e] : '')).filter(Boolean);
  app.innerHTML = `
  ${vs}
  <section class="result">
    <p class="r-who">${mine} 기운패</p>
    ${pae(idx, cnt, s)}
    <p class="r-tag">${esc(st.tagline)}</p>
  </section>
  ${c ? `<section class="card">
    <h2>왜 ${typeName(s)}형일까</h2>
    ${eightHTML(s, idx, q.get('p'))}
    ${whyLine(s, cnt, mine, known)}
    ${known ? '' : `<p class="hint">태어난 시간을 넣으면 8글자로 더 정확해져요 · <a href="#/">시간 넣고 다시 받기</a></p>`}
  </section>` : ''}
  <section class="card">
    <h2>이런 사람이에요</h2>
    <ul class="dots">${st.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  </section>
  <section class="card">
    <h2>이럴 때 티 나요</h2>
    <dl class="moments">${st.moments.map((m) => `<div><dt>${esc(m.at)}</dt><dd>${esc(m.t)}</dd></div>`).join('')}</dl>
  </section>
  <section class="card">
    <h2>친구랑 맞춰 보기</h2>
    <ul class="pairs">${pair(bestOf(s), '찰떡')}${pair(growOf(s), '날 키워 줌')}${pair(rubOf(s), '티격태격')}</ul>
    <div class="share">
      <button class="btn" data-act="share">친구한테 보내고 궁합 보기</button>
      <button class="btn btn-sub" data-act="room">단톡방 친구들 패 한데 모으기</button>
    </div>
  </section>
  ${todayHTML(s, idx)}
  <a class="btn btn-sub again" href="#/">${fr ? '다른 생일로 다시 하기' : '다른 생일 넣어 보기'}</a>
  <details class="how">
    <summary>이 패는 어떻게 정해지나요</summary>
    <p>사주는 태어난 해·달·날·시를 한자 두 글자씩, 모두 8글자로 적어요. 그중 <b>태어난 날 위 글자 하나가 「나」</b>예요. 이 글자가 10가지라서 캐릭터도 10가지예요</p>
    <p>${mine} 날 글자는 <b>${STEM_KO[s]}(${STEM_HANJA[s]})</b>, ${esc(st.why)}${jo(st.why, '을', '를')} 뜻해서 ${typeName(s)}형이에요. 패 아래 구슬은 8글자에 든 나무·불·흙·쇠·물 기운의 개수예요</p>
    <p class="fine">달력 계산은 만세력과 같아요. 같은 생일이면 패는 늘 같고, 오늘의 기운만 날마다 바뀌어요. 성격 풀이는 서로 알아 가는 놀이로 봐 주세요</p>
  </details>`;
  window.scrollTo(0, 0);
  app.querySelector('[data-act="share"]').addEventListener('click', async () => {
    const sp = new URLSearchParams({ f: s, fn: n === '나' ? '친구' : n });
    if (c) sp.set('fc', c.join(''));
    const url = `${location.origin}${location.pathname}#/?${sp}`;
    const text = `내 기운패는 ${typeName(s)}형(${NICK[s]})이래\n너는 뭐 나와? 생일 넣으면 우리 궁합 점수 나와`;
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('링크를 복사했어요, 단톡방에 붙여 넣어 주세요'); } catch (e) { prompt('이 링크를 복사해 보내 주세요', url); }
  });
  // 여럿이 모으는 방은 기존 판의 방 기능을 그대로 쓴다: 내 패를 넘겨주고 방 만들기 창을 연다
  app.querySelector('[data-act="room"]').addEventListener('click', () => {
    try {
      const st0 = JSON.parse(localStorage.getItem('sai.v1') || '{}');
      const pp = (q.get('p') || '').split('.').map((x) => (x === '' ? null : +x));
      st0.me = { nick: n === '나' ? '나' : n, idx, counts: cnt, pillars: pp.length === 4 ? pp : [null, null, idx, null], known, at: Date.now() };
      st0.dex = st0.dex || {}; st0.dex[idx] = st0.dex[idx] || Date.now();
      localStorage.setItem('sai.v1', JSON.stringify(st0));
    } catch (e) {}
    location.href = '../#/me?room=1';
  });
}

function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2400); }

function render() {
  const { path, q } = parse();
  const m = path.match(/^\/t\/(\d)$/);
  if (m) viewType(+m[1], q); else viewHome(q);
}
addEventListener('hashchange', render);
render();
