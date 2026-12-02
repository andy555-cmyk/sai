// 쉬운 판: 생일 → 10가지 캐릭터 중 하나(사주의 「나」 글자) → 친구랑 몇 점
import { fromBirth, STEM_HANJA, STEM_KO } from '../js/saju.js';
import { STEMS } from '../js/content.js';
import { CHAR_KEYS } from '../js/data.js';
import { todayFor, EL_WORD as ELW } from './today.js';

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
const bestOf = (s) => (s + 5) % 10;                       // 찰떡
const growOf = (s) => ((el(s) + 4) % 5) * 2 + (s % 2);      // 날 키워 주는
const rubOf = (s) => ((el(s) + 3) % 5) * 2 + (s % 2);       // 티격태격

function parse() {
  const h = location.hash.slice(1) || '/';
  const [path, qs] = h.split('?');
  return { path, q: new URLSearchParams(qs || '') };
}
function friendFrom(q) {
  const f = q.get('f');
  if (f === null || !/^\d$/.test(f)) return null;
  return { s: +f, n: clean(q.get('fn')) || '친구' };
}
const face = (s, cls = '') => `<span class="face ${cls}" style="--c:${COLOR[s]};--s:${SOFT[s]}"><img src="${imgS(s)}" alt="" width="195" height="240"></span>`;

const saved = () => { try { const v = JSON.parse(localStorage.getItem('sai.easy')); return v && /^\d$/.test(String(v.s)) ? v : null; } catch (e) { return null; } };
function todayHTML(s, i) {
  const T = todayFor(s, i);
  const d = T.d, c = T.color, h = T.help;
  const mo = T.date.getMonth() + 1, da = T.date.getDate();
  const stars = '★'.repeat(T.star) + '☆'.repeat(5 - T.star);
  return `<section class="today">
    <p class="t-date">${mo}월 ${da}일 오늘의 기운</p>
    <h2>${esc(d.name)}</h2>
    <p class="t-star" aria-label="5점 중 ${T.star}점">${stars}</p>
    <p class="t-line">${esc(d.line)}</p>
    ${T.extra ? `<p class="t-extra">${esc(T.extra)}</p>` : ''}
    <dl class="t-grid">
      <div><dt>일</dt><dd>${esc(d.work)}</dd></div>
      <div><dt>사람</dt><dd>${esc(d.people)}</dd></div>
      <div><dt>돈</dt><dd>${esc(d.money)}</dd></div>
      <div><dt>조심</dt><dd>${esc(d.care)}</dd></div>
    </dl>
    <div class="lucky">
      <div class="lk"><span class="sw" style="background:${c.hex}"></span><p><small>오늘 좋은 색</small><b>${c.name}</b><span>${c.sub}</span></p></div>
      <div class="lk"><span class="lk-faces">${face(h * 2, 'xs')}${face(h * 2 + 1, 'xs')}</span><p><small>오늘 나랑 맞는 기운</small><b>${ELW[h]}</b><span>${typeName(h * 2)}·${typeName(h * 2 + 1)}형 친구</span></p></div>
    </div>
    <ul class="lk-more"><li><small>숫자</small>${c.num}</li><li><small>방향</small>${c.dir}</li><li><small>챙기면 좋은 것</small>${c.thing}</li></ul>
    <p class="t-how">오늘 날짜를 사주 글자로 쓰면 ${T.ilju}, 위 글자가 나에게 ${d.ko}(${d.hanja})${jo(d.ko, "이라서", "라서")} 이렇게 봤어요, 내일은 또 바뀌어요</p>
  </section>`;
}
function viewHome(q) {
  const fr = friendFrom(q);
  const y0 = new Date().getFullYear();
  app.innerHTML = `
  ${fr ? `<section class="fr-banner">${face(fr.s, 'sm')}<p><b>${esc(fr.n)}</b>님은 <b>${typeName(fr.s)}형</b>이에요<br>내 생일을 넣으면 둘이 몇 점인지 나와요</p></section>` : ''}
  ${!fr && saved() ? `<a class="back" href="#/t/${saved().s}?n=${encodeURIComponent(saved().n)}&i=${saved().i}">${face(saved().s, 'xs')}<span><b>${esc(saved().n === '나' ? '내' : saved().n + '님')} 오늘의 기운 보기</b><small>${typeName(saved().s)}형 · 날마다 바뀌어요</small></span></a>` : ''}
  <section class="hero">
    <p class="kicker">생일만 넣으면</p>
    <h1>나는 10가지 사주 캐릭터 중<br>누구일까</h1>
    <ul class="ten">${STEMS.map((_, s) => `<li>${face(s, 'xs')}<span>${typeName(s)}</span></li>`).join('')}</ul>
  </section>
  <form class="form" novalidate>
    <label class="f"><span>이름이나 별명</span><input name="n" maxlength="8" placeholder="예) 수아" autocomplete="nickname"></label>
    <div class="f"><span>생일</span>
      <div class="ymd">
        <select name="y" aria-label="태어난 해"><option value="">년</option>${Array.from({ length: y0 - 1929 }, (_, i) => y0 - i).map((y) => `<option${y === 1995 ? '' : ''}>${y}</option>`).join('')}</select>
        <select name="m" aria-label="태어난 달"><option value="">월</option>${Array.from({ length: 12 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select>
        <select name="d" aria-label="태어난 날"><option value="">일</option>${Array.from({ length: 31 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select>
      </div>
      <div class="seg"><label><input type="radio" name="cal" value="solar" checked><span>양력</span></label><label><input type="radio" name="cal" value="lunar"><span>음력</span></label></div>
      <label class="chk" hidden><input type="checkbox" name="leap"> 윤달이에요</label>
    </div>
    <p class="err" role="alert"></p>
    <button class="btn">${fr ? '내 캐릭터랑 궁합 보기' : '내 캐릭터 보기'}</button>
  </form>`;
  const f = app.querySelector('form');
  f.cal.forEach((x) => x.addEventListener('change', () => { f.querySelector('.chk').hidden = f.cal.value !== 'lunar'; }));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = fromBirth({ y: +f.y.value, m: +f.m.value, d: +f.d.value, lunar: f.cal.value === 'lunar', leap: f.leap.checked });
    if (!r.ok) { f.querySelector('.err').textContent = r.err; return; }
    const p = new URLSearchParams({ n: clean(f.n.value) || '나', i: r.idx });
    if (!fr) { try { localStorage.setItem('sai.easy', JSON.stringify({ s: r.idx % 10, i: r.idx, n: clean(f.n.value) || '나' })); } catch (e) {} }
    if (fr) { p.set('f', fr.s); p.set('fn', fr.n); }
    location.hash = `#/t/${r.idx % 10}?${p}`;
  });
}

function viewType(s, q) {
  const st = STEMS[s];
  const n = clean(q.get('n')) || '나';
  const fr = friendFrom(q);
  const mine = n === '나' ? '나는' : `${esc(n)}님은`;
  const pair = (t, label) => { const m = match(s, t); return `<li>${face(t, 'sm')}<div><small>${label}</small><b>${typeName(t)}형</b><span>${m.score}점 · ${NICK[t]}</span></div></li>`; };
  const fm = fr ? match(s, fr.s) : null;
  app.innerHTML = `
  ${fr ? `<section class="vs">
    <div class="vs-faces">${face(s)}<b class="vs-x">×</b>${face(fr.s)}</div>
    <p class="vs-names">${esc(n)} <small>${typeName(s)}형</small> × ${esc(fr.n)} <small>${typeName(fr.s)}형</small></p>
    <p class="vs-score">${fm.score}<small>점</small></p>
    <p class="vs-name">${fm.name}</p>
    <p class="vs-line">${esc(fm.line)}</p>
  </section>` : ''}
  <section class="result">
    ${fr ? '' : face(s, 'big')}
    <p class="r-who">${mine}</p>
    <h1>${typeName(s)}형</h1>
    <p class="r-nick" style="--c:${COLOR[s]}">${NICK[s]}</p>
    <p class="r-tag">${esc(st.tagline)}</p>
  </section>
  ${todayHTML(s, /^\d+$/.test(q.get('i') || '') ? +q.get('i') : null)}
  <section class="card">
    <h2>이런 사람이에요</h2>
    <ul class="dots">${st.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  </section>
  <section class="card">
    <h2>이럴 때 티 나요</h2>
    <dl class="moments">${st.moments.map((m) => `<div><dt>${esc(m.at)}</dt><dd>${esc(m.t)}</dd></div>`).join('')}</dl>
  </section>
  <section class="card">
    <h2>나랑 맞는 캐릭터</h2>
    <ul class="pairs">${pair(bestOf(s), '찰떡')}${pair(growOf(s), '날 키워 줌')}${pair(rubOf(s), '티격태격')}</ul>
  </section>
  <div class="share">
    <button class="btn" data-act="share">친구한테 보내고 궁합 보기</button>
    <a class="btn btn-sub" href="#/">${fr ? '다른 생일로 다시 하기' : '다른 생일 넣어 보기'}</a>
  </div>
  <details class="how">
    <summary>이건 어떻게 정해지나요</summary>
    <p>사주에서는 태어난 날을 한자 두 글자로 적고, 그중 <b>위 글자 하나를 「나」</b>로 봐요. 이 글자가 10가지라서 캐릭터도 10가지예요</p>
    <p>${mine} <b>${STEM_KO[s]}(${STEM_HANJA[s]})</b>, ${esc(st.why)}${jo(st.why, '을', '를')} 뜻하는 글자라서 ${typeName(s)}형이에요</p>
    <p class="fine">달력 계산은 만세력과 같고, 성격 풀이는 재미로 보는 놀이예요. 밤 11시 반 넘어 태어났다면 다음 날로 넣어 주세요</p>
  </details>`;
  window.scrollTo(0, 0);
  app.querySelector('[data-act="share"]').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#/?f=${s}&fn=${encodeURIComponent(n === '나' ? '친구' : n)}`;
    const text = `나는 ${typeName(s)}형(${NICK[s]})이래\n너는 뭐야? 생일 넣으면 우리 궁합 점수 나와`;
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('링크를 복사했어요, 단톡방에 붙여 넣어 주세요'); } catch (e) { prompt('이 링크를 복사해 보내 주세요', url); }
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
