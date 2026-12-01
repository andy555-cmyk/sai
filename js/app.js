// 기운패 — 화면 전체. 서버 없이 주소(#)와 이 기기 저장소만 쓴다
import { fromBirth, iljuHanja, iljuKo, dayIndex, STEM_HANJA, BRANCH_HANJA, STEM_KO, BRANCH_KO } from './saju.js';
import { fourPillars, stemHap, branchHap, hapResult, SAMHAP, BRANCH_EL } from './pillars.js';
import { pairOf, PAIR_NAME, assignTitles, guiinFor, diagnose, EL_ORDER, bondOf, bondsOf } from './rel.js';
import { encodeRoom, decodeRoom, newRoomId, cleanNick, cleanRoomName, addMember, roomFull, loadStore, saveStore, NICK_MAX, ROOM_NAME_MAX, MAX_MEMBERS } from './room.js';
import { STEMS, BRANCHES, ILJU_LINES, ELEMENT_ROLE, PAIRS, TITLES, GROUP, COPY, TODAY, MONTH_SEASON, HOUR_RANGE } from './content.js';
import { ELS, SCENES, rarityOf, josa } from './data.js';
import { cardSVG, cardBackSVG, byeongSVG, charSrc, elIcon, PANEL } from './art.js';
import { cardBlob, roomBlob } from './share.js';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const motionOff = new URLSearchParams(location.search).has('motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
if (motionOff) document.documentElement.classList.add('still');

let store = loadStore();
const save = () => saveStore(store);
const elOfIdx = (idx) => Math.floor((idx % 10) / 2);

// ── 패 정보 ─────────────────────────────────────
export function paeInfo(idx, counts) {
  const st = STEMS[idx % 10], br = BRANCHES[idx % 12];
  return {
    idx, no: idx + 1, hanja: iljuHanja(idx), ko: iljuKo(idx),
    name: st.name, season: br.season, title: `${br.season}의 ${st.name}`,
    line: ILJU_LINES[iljuHanja(idx)], st, br, el: elOfIdx(idx),
    counts, rare: counts ? rarityOf(counts) : null,
  };
}

function countText(counts) {
  return counts.map((c, e) => `${ELS[e].word} ${c}`).join(' · ');
}

// 카드 한 장(HTML 글자 + SVG 그림)
function paeHTML(idx, counts, { mini = false, back = false, flip = false, cls = '' } = {}) {
  const p = paeInfo(idx, counts);
  const front = `<div class="pae-face pae-front">${cardSVG({ idx, counts: counts || [0, 0, 0, 0, 0], img: charSrc(idx % 10, mini) })}
    <span class="pae-no">No.${p.no}</span>
    <span class="pae-seal" aria-hidden="true"><i>${p.hanja[0]}</i><i>${p.hanja[1]}</i></span>
    ${p.rare && !mini ? `<span class="pae-rare">드문 패</span>` : ''}
    <p class="pae-name"><small>${esc(p.season)}의</small>${esc(p.name)}</p>
    ${mini ? '' : `<p class="pae-line">${esc(p.line)}</p>`}
    ${counts && !mini ? `<p class="pae-cnt">${countText(counts)}</p>` : ''}
  </div>`;
  if (!back && !flip) return `<figure class="pae ${mini ? 'pae--mini' : ''} ${cls}" aria-label="${esc(p.title)} 기운패">${front}</figure>`;
  return `<figure class="pae pae--flip ${flip ? '' : 'is-back'} ${cls}" aria-label="${esc(p.title)} 기운패">
    <div class="pae-turn">${front}<div class="pae-face pae-back">${cardBackSVG()}<span class="pae-backname">기운패</span></div></div></figure>`;
}

// 작은 칸(카드첩·목록)
function thumbHTML(idx, { locked = false } = {}) {
  const sc = SCENES[idx % 12];
  if (locked) return `<span class="thumb is-locked"><b>${idx + 1}</b></span>`;
  return `<span class="thumb" style="--s0:${sc.sky[0]};--s1:${sc.sky[1]};--g:${sc.ground}"><img src="${charSrc(idx % 10, true)}" alt="" loading="lazy" width="80" height="80"><b>${iljuHanja(idx)}</b></span>`;
}

// ── 길 찾기 ─────────────────────────────────────
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?');
  const parts = path.split('/');
  return { name: parts[0] || 'home', arg: parts.slice(1).join('/'), q: new URLSearchParams(q || '') };
}

function render() {
  closeSheet(true);
  const r = parseHash();
  const view = VIEWS[r.name] || VIEWS.home;
  document.body.dataset.view = r.name;
  view(r);
  updateNav();
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
addEventListener('hashchange', render);

function updateNav() {
  const n = Object.keys(store.dex).length;
  $('#dexN').textContent = n ? `${n}` : '';
  $('#navMe').hidden = !store.me;
}

// ── 홈 ─────────────────────────────────────────
// 예시 방: 불 기운이 센 다섯 명(칭호 넷이 다르게 나온다)
const DEMO_ROOM = [
  { nick: '하린', idx: 2 }, { nick: '민호', idx: 50 }, { nick: '서연', idx: 26 }, { nick: '도윤', idx: 9 }, { nick: '지우', idx: 43 },
];
// 카드 해부: 점 위치는 카드 폭·높이에 대한 비율
const ANAT = { idx: 2, counts: [2, 3, 1, 1, 1] };
const ANAT_NOTES = [
  { s: 'l', y: 0.15, x: 0.12, t: 'No.3', d: '60장 가운데 3번째 패' },
  { s: 'r', y: 0.155, x: 0.89, t: '도장', d: '생일의 한자 두 글자' },
  { s: 'r', y: 0.3, x: 0.8, t: '하늘빛', d: '태어난 날 글자가 뜻하는 계절과 때<br>12가지 중 하나' },
  { s: 'l', y: 0.47, x: 0.36, t: '기운 친구', d: '태어난 날이 정해 주는<br>10가지 친구 중 하나' },
  { s: 'l', y: 0.68, x: 0.31, t: '패 이름', d: '계절과 친구를 합친<br>60가지 이름' },
  { s: 'r', y: 0.878, x: 0.93, t: '구슬', d: '생일 글자 8개를 다섯 기운으로 센 수<br>시간을 모르면 6개' },
];

// 접혔다 펼쳐지는 병풍. 그림은 한 장을 폭마다 잘라 쓴다
// slots: { stem, nick, i, me } 또는 { empty: true }
function foldHTML(slots, dom, { interactive = false, label = '', nw = 0, joinCode = '' } = {}) {
  const n = slots.length;
  const bw = (n * PANEL.W + PANEL.PAD * 2) / PANEL.W;
  const vw = n * PANEL.W + PANEL.PAD * 2, vh = PANEL.H + PANEL.PAD * 2;
  const svg = byeongSVG(slots, dom, null).replace('<svg ', `<svg width="${vw}" height="${vh}" `);
  const art = `url(&quot;data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}&quot;)`;
  const panels = slots.map((s, k) => {
    const name = s.empty ? '빈자리' : `${s.me ? '<i class="me-dot" aria-hidden="true"></i>' : ''}${esc(s.nick)}`;
    const img = s.empty ? '' : `<img src="${charSrc(s.stem)}" alt="" width="521" height="640" decoding="async">`;
    const body = interactive && !s.empty
      ? `<button class="fold-hit" data-act="pair" data-i="${s.i}" aria-label="${esc(s.nick)}${s.me ? '(나)' : ''}, 나와 무슨 사이인지 보기"><span>${name}</span></button>`
      : interactive && joinCode
        ? `<button class="fold-hit fold-join" data-act="join" data-r="${esc(joinCode)}" aria-label="빈자리에 내 패 넣기"><em aria-hidden="true">+</em><span>빈자리</span></button>`
        : `<span>${name}</span>`;
    return `<div class="fold-p${s.empty ? ' is-empty' : ''}" style="--i:${k};--o:${k % 2};--s:${k % 2 ? -1 : 1};--bx:${-(k + PANEL.PAD / PANEL.W).toFixed(4)}">${img}${body}</div>`;
  }).join('');
  const role = interactive ? '' : ` role="img" aria-label="${esc(label)}"`;
  return `<div class="fold${interactive ? ' fold--room' : ''}" style="--n:${n};${nw ? `--nw:${nw};` : ''}--bw:${bw.toFixed(4)}"${role}><div class="fold-stage" style="--art:${art}">${panels}</div></div>`;
}
// 화면에 들어오면 펼친다(여러 줄이면 차례로)
function armFolds() {
  const fs = [...app.querySelectorAll('.fold')];
  if (!fs.length) return;
  if (motionOff) { fs.forEach((f) => f.classList.add('is-open')); return; }
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const k = fs.indexOf(e.target);
      setTimeout(() => e.target.classList.add('is-open'), 280 + Math.max(0, k) * 160);
    });
  }, { threshold: 0.3 });
  fs.forEach((f) => io.observe(f));
}
const domOf = (dg) => (dg && dg.dominant ? EL_ORDER.indexOf(dg.dominant) : null);

function viewHome() {
  const narrow = document.documentElement.clientWidth < 520;
  const heroRoom = narrow ? DEMO_ROOM.slice(0, 3) : DEMO_ROOM;
  const titles = assignTitles(DEMO_ROOM);
  const sampleOwned = new Set([2, 50, 26, 9, 43, 13, 57, 30, 36]);
  app.innerHTML = `
  <section class="hero">
    <h1><span class="thin">불이 셋 물이 하나</span><br>내 사주는 어떤 패일까</h1>
    <p class="lead">생일을 넣으면 60장 중 내 패 한 장이 나와요<br>단톡방에 올리면 친구들 패가 모여 병풍이 펼쳐져요</p>
    <div class="cta">
      <a class="btn btn-main" href="${store.me ? '#/me' : '#/make'}">${store.me ? '내 기운패 보기' : '내 기운패 받기'}</a>
      <a class="btn btn-sub" href="${store.me ? '#/me?room=1' : '#/make?next=room'}">단톡방 패 모으기</a>
    </div>
    ${foldHTML(heroRoom.map((m, i) => ({ stem: m.idx % 10, nick: m.nick, i }) ).concat([{ empty: true }]), domOf(diagnose(heroRoom)), { label: `${heroRoom.map((m) => m.nick).join(', ')}의 패가 모인 병풍` })}
  </section>

  <section class="sec sec-dark anat">
    <div class="sec-in">
      <h2>패 한 장에 담긴 것</h2>
      <p class="sec-sub">생일 하나로 여섯 가지가 정해져요</p>
      <div class="anat-stage">
        ${paeHTML(ANAT.idx, ANAT.counts)}
        <ul class="anat-notes">
          ${ANAT_NOTES.map((a) => `<li class="${a.s}" style="--y:${a.y * 100}%;--x:${a.x}"><b>${a.t}</b><span>${a.d}</span></li>`).join('')}
        </ul>
      </div>
    </div>
  </section>

  <section class="sec sec-gray">
    <div class="sec-in seats">
      <div>
        <h2>셋만 모여도<br>방 안에 자리가 생겨요</h2>
        <p class="sec-sub">서로의 기운을 맞대 보고<br>누가 어떤 자리인지 정해 줘요</p>
        <p class="note">누가 누구의 귀인인지는 방에 들어온 사람에게만 보여요</p>
      </div>
      <ol class="seatlist">
        ${DEMO_ROOM.map((m, i) => `<li><img src="${charSrc(m.idx % 10, true)}" alt="" loading="lazy" width="195" height="240"><b>${esc(m.nick)}<em>${TITLES[titles[i]].name}</em></b><p>${esc(TITLES[titles[i]].desc)}</p></li>`).join('')}
      </ol>
    </div>
  </section>

  <section class="sec">
    <div class="sec-in center">
      <h2>열 가지 기운 친구</h2>
      <p class="sec-sub">태어난 날이 10가지 중 하나를 정해요</p>
      <ul class="lineup">
        ${STEMS.map((s, i) => `<li><img src="${charSrc(i, true)}" alt="" loading="lazy" width="195" height="240"><i></i><b>${s.name}</b><span>${ELS[Math.floor(i / 2)].word}</span></li>`).join('')}
      </ul>
    </div>
  </section>

  <section class="sec sec-gray">
    <div class="sec-in dexpromo">
      <div>
        <p class="bignum">60<small>칸</small></p>
        <h2>친구 패를 볼 때마다<br>카드첩이 한 칸씩</h2>
        <p class="sec-sub">같은 방 친구들 패가 그대로 모여요</p>
        <a class="btn btn-main" href="#/dex">내 카드첩 열기</a>
      </div>
      <div class="dexmini" aria-hidden="true">${Array.from({ length: 60 }, (_, i) => thumbHTML(i, { locked: !sampleOwned.has(i) })).join('')}</div>
    </div>
  </section>`;
  armFolds();
}

// ── 패 받기(입력) ───────────────────────────────
// 1987·88년 여름 서머타임: 시계가 한 시간 빨랐으니 실제 시각으로 되돌린다
function summerTime(s, t) {
  const R = { 1987: [510, 1011], 1988: [508, 1009] }[s.y];
  if (!t || !R) return { s, t };
  const k = s.m * 100 + s.d;
  const on = (k > R[0] || (k === R[0] && t.h >= 3)) && (k < R[1] || (k === R[1] && t.h < 2));
  if (!on) return { s, t };
  const d = new Date(Date.UTC(s.y, s.m - 1, s.d, t.h - 1, t.mi));
  return { s: { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }, t: { h: d.getUTCHours(), mi: d.getUTCMinutes() } };
}

function viewMake(r) {
  const proxy = r.q.get('mode') === 'proxy';
  const roomCode = r.q.get('r') || '';
  const fromRoom = !proxy && roomCode ? decodeRoom(roomCode) : null;
  const next = r.q.get('next') || '';
  const yearNow = new Date().getFullYear();
  const days = '<option value="">일</option>' + Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}일</option>`).join('');
  const months = '<option value="">월</option>' + Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}월</option>`).join('');
  const hours = Array.from({ length: 24 }, (_, i) => `<option value="${i}">${i}시</option>`).join('');
  const mins = Array.from({ length: 12 }, (_, i) => `<option value="${i * 5}">${String(i * 5).padStart(2, '0')}분</option>`).join('');
  app.innerHTML = `
  <section class="make">
    ${fromRoom ? `<p class="eyebrow">${esc(fromRoom.name)} 병풍에 들어갈 패</p>` : ''}
    <h1>${proxy ? '친구 패 대신 넣기' : '내 기운패 받기'}</h1>
    <p class="lead">${proxy ? '친구에게 먼저 물어보고 넣어 주세요<br>생일은 이 기기에서 계산만 하고 남기지 않아요' : '생일만 있으면 돼요<br>태어난 시간은 몰라도 괜찮아요'}</p>
    <form id="makeForm" class="form" novalidate>
      <label class="field"><span>별명</span>
        <input name="nick" maxlength="${NICK_MAX}" autocomplete="nickname" placeholder="단톡방에서 불리는 이름" value="${proxy ? '' : esc(store.me?.nick || '')}" required></label>
      <fieldset class="field"><legend>생일</legend>
        <div class="seg" role="radiogroup">
          <label><input type="radio" name="cal" value="solar" checked><span>양력</span></label>
          <label><input type="radio" name="cal" value="lunar"><span>음력</span></label>
        </div>
        <div class="ymd">
          <input name="y" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="예) 1998" aria-label="태어난 해" required>
          <select name="m" aria-label="태어난 달" required>${months}</select>
          <select name="d" aria-label="태어난 날" required>${days}</select>
        </div>
        <label class="check leap" hidden><input type="checkbox" name="leap"><span>윤달이에요</span></label>
      </fieldset>
      <fieldset class="field"><legend>태어난 시간 <small>모르면 그대로 두세요</small></legend>
        <div class="hm">
          <select name="h" aria-label="몇 시"><option value="">모름</option>${hours}</select>
          <select name="mi" aria-label="몇 분" hidden>${mins}</select>
        </div>
        <details class="late"><summary>자정 가까이 태어났나요</summary><p class="late-note">사주에서는 밤 11시 반부터 다음 날로 쳐요</p><label class="check"><input type="checkbox" name="late"><span>시간은 모르지만 밤 11시 반은 넘었어요</span></label></details>
      </fieldset>
      <p class="err" id="makeErr" role="alert"></p>
      <button class="btn btn-main btn-wide" type="submit">${proxy ? '친구 패 넣기' : '패 받기'}</button>
      <p class="fine">${esc(COPY.privacyLine)}</p>
    </form>
  </section>`;
  const f = $('#makeForm');
  f.cal.forEach((x) => x.addEventListener('change', () => { $('.leap', f).hidden = f.cal.value !== 'lunar'; }));
  f.h.addEventListener('change', () => {
    const known = f.h.value !== '';
    f.mi.hidden = !known;
    $('.late', f).hidden = known;
  });
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const nick = cleanNick(f.nick.value);
    const err = $('#makeErr');
    if (!nick) { err.textContent = '별명을 넣어 주세요'; f.nick.focus(); return; }
    const y = +f.y.value;
    if (!y || y < 1920 || y > Math.min(2030, yearNow)) { err.textContent = `태어난 해를 1920부터 ${Math.min(2030, yearNow)} 사이 숫자로 넣어 주세요`; f.y.focus(); return; }
    if (!f.m.value || !f.d.value) { err.textContent = '태어난 달과 날을 골라 주세요'; (f.m.value ? f.d : f.m).focus(); return; }
    const known = f.h.value !== '';
    const late = !known && f.late.checked;
    const b = fromBirth({ y, m: +f.m.value, d: +f.d.value, lunar: f.cal.value === 'lunar', leap: f.leap.checked, late: false });
    if (!b.ok) { err.textContent = b.err; return; }
    const fx = summerTime(b.solar, known ? { h: +f.h.value, mi: +f.mi.value } : null);
    const p = fourPillars(fx.s, fx.t, late);
    const card = { nick, idx: p.day, counts: p.counts, pillars: [p.year, p.month, p.day, p.hour], known, at: Date.now() };
    if (proxy) {
      const room = loadRoomByCode(roomCode);
      if (!room) { location.hash = '#/'; return; }
      const ex = room.members.find((m) => m.nick === nick);
      if (ex && ex.self) { err.textContent = '그 별명은 이미 본인이 넣었어요, 다른 별명으로 넣어 주세요'; return; }
      if (!ex && roomFull(room)) { err.textContent = `한 방에는 ${MAX_MEMBERS}명까지예요`; return; }
      addMember(room, { nick, idx: p.day, self: false, counts: p.counts });
      putRoom(room);
      toast(`${nick} 패를 넣었어요`);
      location.hash = '#/r/' + encodeRoom(room) + '?joined=1';
      return;
    }
    store.me = card;
    store.dex[p.day] = store.dex[p.day] || Date.now();
    store.fresh = true;
    save();
    const q = roomCode ? `?r=${roomCode}` : next ? `?next=${next}` : '';
    location.hash = '#/reveal' + q;
  });
}

// ── 공개 연출: 짐작 → 뒤집기 ─────────────────────
function viewReveal(r) {
  if (!store.me) { location.hash = '#/make'; return; }
  const me = store.me;
  app.innerHTML = `
  <section class="reveal">
    <p class="eyebrow">${esc(me.nick)}의 기운패</p>
    <h1 class="reveal-q">뒤집기 전에 찍어 봐요<br>내 패에 가장 많은 기운은</h1>
    <p class="reveal-hint">생일을 한자 ${me.known ? 8 : 6}글자로 적어 나무·불·흙·쇠·물로 나눠 세요</p>
    <div class="guess" role="group" aria-label="가장 많을 것 같은 기운">
      ${ELS.map((e, i) => `<button class="guess-b" data-g="${i}" style="--c:${e.color};--s:${e.soft}">${elIcon(i, 26)}<span>${e.word}</span></button>`).join('')}
    </div>
    <button class="linkbtn" data-g="-1">그냥 뒤집기</button>
    <div class="reveal-stage">${paeHTML(me.idx, me.counts, { back: true, cls: 'big' })}</div>
    <p class="reveal-res" aria-live="polite"></p>
  </section>`;
  app.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => flip(+b.dataset.g, r)));
}

function flip(g, r) {
  const me = store.me;
  const pae = $('.reveal .pae');
  $('.guess').classList.add('is-done');
  $('.linkbtn[data-g]').hidden = true;
  $('.reveal-q').textContent = '태어난 날의 기운이 고른 패';
  $('.reveal-hint').hidden = true;
  pae.classList.remove('is-back');
  const mx = Math.max(...me.counts);
  const tops = me.counts.map((c, e) => (c === mx ? e : -1)).filter((e) => e >= 0);
  const topWords = tops.length > 1 ? josa(ELS[tops[0]].word, '과', '와') + ' ' + tops.slice(1).map((e) => ELS[e].word).join('·') : ELS[tops[0]].word;
  let msg = '';
  if (g >= 0) {
    const gw = ELS[g].word;
    msg = tops.includes(g)
      ? `맞혔어요, ${josa(gw, '이', '가')} ${mx}개로 가장 많아요`
      : `아쉬워요, ${josa(topWords, '이', '가')} ${mx}개로 가장 많았어요 (${josa(gw, '은', '는')} ${me.counts[g]}개)`;
  }
  setTimeout(() => {
    $('.reveal-res').textContent = msg;
    store.fresh = false;
    save();
    const q = r.q.get('r') ? `?r=${r.q.get('r')}` : r.q.get('next') ? `?next=${r.q.get('next')}` : '';
    setTimeout(() => { location.hash = '#/me' + (q ? q + '&from=reveal' : '?from=reveal'); }, motionOff ? 600 : 2200);
  }, motionOff ? 0 : 900);
}

// ── 내 패 ───────────────────────────────────────
// 한자 한 글자 칩: 글자, 읽기, 기운
function glyph(ch, ko, el, cls = '') {
  return `<span class="gl ${cls}" style="--c:${ELS[el].color};--s:${ELS[el].soft}"><b>${ch}</b><small>${ko} · ${ELS[el].word}</small></span>`;
}
// 왜 나는 이 패일까: 생일 → 글자 8개 → 다섯 기운 → 태어난 날이 나
function whyHTML(me, p, tops, mx, missing) {
  const pil = me.pillars || [];
  const n = me.known ? 8 : 6;
  const heads = ['해', '달', '날', '시간'];
  const cols = pil.length ? [0, 1, 2, 3].map((i) => {
    const x = pil[i];
    if (x == null) return `<div class="col is-none"><span class="col-h">${heads[i]}</span><span class="gl is-q"><b>?</b><small>모름</small></span><span class="gl is-q"><b>?</b><small>모름</small></span><span class="col-f">몰라서<br>빼고 셌어요</span></div>`;
    const st = x % 10, b = x % 12;
    const foot = i === 0 ? `${BRANCHES[b].animal}띠` : i === 1 ? MONTH_SEASON[b].replace(' · ', '<br>') : i === 2 ? '<b>이게 나</b>' : HOUR_RANGE[b].replace(' ', '<br>');
    return `<div class="col${i === 2 ? ' is-me' : ''}"><span class="col-h">${heads[i]}</span>${glyph(STEM_HANJA[st], STEM_KO[st], Math.floor(st / 2))}${glyph(BRANCH_HANJA[b], BRANCH_KO[b], BRANCH_EL[b])}<span class="col-f">${foot}</span></div>`;
  }).join('') : '';
  const ds = me.idx % 10, db = me.idx % 12;
  return `<section class="block why">
    <h2>왜 나는 이 패일까</h2>
    <ol class="steps">
      <li>
        <p class="step-h"><em>1</em>생일을 한자 ${n}글자로 적어요</p>
        <p class="step-d">태어난 해·달·날·시간을 옛 달력으로 적으면 두 글자씩 나와요${me.known ? '' : ', 시간을 모르면 6글자'}</p>
        ${cols ? `<div class="eight">${cols}</div>
        <p class="aside">띠는 태어난 해의 아래 글자예요, 사주의 새해는 입춘(2월 4일쯤)부터라 1월생은 띠가 한 해 앞일 수 있어요</p>` : ''}
      </li>
      <li>
        <p class="step-h"><em>2</em>글자마다 다섯 기운 중 하나예요</p>
        <p class="step-d">나무·불·흙·쇠·물로 나눠 세면 카드 아래 구슬 ${n}개가 돼요</p>
        <ul class="elcount">${me.counts.map((c, e) => `<li class="${c ? '' : 'is-zero'}">${elIcon(e, 22)}<span>${ELS[e].word}</span><b>${c}</b></li>`).join('')}</ul>
        <ul class="beadread">
          ${tops.map((e) => `<li>${elIcon(e, 22)}<p><b>${ELS[e].word} ${mx}개로 가장 많아요, ${ELEMENT_ROLE[EL_ORDER[e]].role}</b>${esc(ELEMENT_ROLE[EL_ORDER[e]].line)}</p></li>`).join('')}
          ${missing.length ? `<li>${missing.map((e) => elIcon(e, 22)).join('')}<p><b>${missing.map((e) => ELS[e].word).join('·')} 0개, 친구에게 빌려요</b>${missing.map((e) => ELEMENT_ROLE[EL_ORDER[e]].role).join(', ')} 몫은 이 기운이 많은 단톡방 친구가 채워 줘요</p></li>` : ''}
        </ul>
      </li>
      <li>
        <p class="step-h"><em>3</em>태어난 날 두 글자가 바로 나예요</p>
        <p class="step-d">사주에서는 태어난 날을 나 자신으로 봐요, 흔히 말하는 띠는 태어난 해 글자예요</p>
        <ul class="me2">
          <li>${glyph(STEM_HANJA[ds], STEM_KO[ds], Math.floor(ds / 2))}<p><b>기운 친구 ${esc(p.name)}</b>위 글자는 10가지, 어떤 친구인지 정해요</p></li>
          <li>${glyph(BRANCH_HANJA[db], BRANCH_KO[db], BRANCH_EL[db])}<p><b>${esc(p.br.season)}의 풍경</b>아래 글자는 12가지, 계절과 때를 정해요</p></li>
        </ul>
        <p class="step-d">두 글자가 차례로 짝을 지으면 모두 60가지, 내 패는 <b>60장 중 ${p.no}번</b>이에요</p>
        <p class="aside">60살을 환갑이라 부르는 것도 이 60가지가 한 바퀴 돌아 태어난 해 글자로 돌아와서예요</p>
      </li>
    </ol>
    <details class="real">
      <summary><b>진짜일까</b>글자 계산은 진짜, 풀이는 놀이예요</summary>
      <ul>
        <li>글자는 옛 달력(만세력)과 같은 방식으로 셌어요, 다른 만세력 앱에 같은 생일을 넣으면 같은 글자가 나와요</li>
        <li>해는 입춘에서, 달은 절기에서 바뀌어요, 그 순간을 태양 위치로 분 단위까지 계산했어요</li>
        <li>한국 시간 30분 보정과 1987·88년 서머타임도 맞췄어요, 시간 글자는 앱마다 보정이 달라 가끔 다를 수 있어요</li>
        <li>성격 풀이는 글자의 옛 뜻을 요즘 말로 옮긴 놀이예요, 맞으면 신기하고 아니면 웃어 넘기기</li>
      </ul>
    </details>
  </section>`;
}
// 오늘의 기운: 오늘 날짜 위 글자와 내 태어난 날 위 글자를 맞대 본다
function todayHTML(me) {
  const now = new Date();
  const t = dayIndex(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const te = elOfIdx(t), mine = elOfIdx(me.idx);
  const k = te === mine ? 'same' : (te + 1) % 5 === mine ? 'in' : (mine + 1) % 5 === te ? 'out' : (mine + 2) % 5 === te ? 'hold' : 'shape';
  const d = TODAY[k];
  return `<div class="block today">
    <h2>오늘의 기운</h2>
    <div class="today-card"><img src="${charSrc(t % 10, true)}" alt="" width="195" height="240" loading="lazy">
      <p><small>${now.getMonth() + 1}월 ${now.getDate()}일 · ${iljuKo(t)}(${iljuHanja(t)})일</small><b>오늘의 기운 친구는 ${STEMS[t % 10].name}</b></p></div>
    <p class="today-type"><b>나에게는 ${esc(d.name)}</b>${esc(d.line)}</p>
    <p class="note">오늘 날짜 위 글자와 내 태어난 날 위 글자를 맞대 봤어요, 내일은 또 바뀌어요</p>
  </div>`;
}

function viewMe(r) {
  if (!store.me) { location.hash = '#/make'; return; }
  const me = store.me;
  const p = paeInfo(me.idx, me.counts);
  const mx = Math.max(...me.counts);
  const tops = me.counts.map((c, e) => (c === mx ? e : -1)).filter((e) => e >= 0);
  const missing = me.counts.map((c, e) => (c === 0 ? e : -1)).filter((e) => e >= 0);
  const roomCode = r.q.get('r');
  const rooms = Object.values(store.rooms).filter((x) => x && x.members && x.members.length).sort((x, y) => (y.at || 0) - (x.at || 0)).slice(0, 6);
  app.innerHTML = `
  <section class="me">
    <div class="me-card">${paeHTML(me.idx, me.counts, { cls: 'big' + (r.q.get('from') === 'reveal' ? ' land' : '') })}
      <div class="me-act">
        ${roomCode ? `<button class="btn btn-main btn-wide" data-act="join" data-r="${esc(roomCode)}">이 패로 방에 들어가기</button>` : `<button class="btn btn-main btn-wide" data-act="newroom">단톡방에 링크 올리기</button>`}
        <button class="btn btn-sub btn-wide" data-act="savecard">카드 이미지 저장</button>
      </div>
    </div>
    <div class="me-text">
      <p class="eyebrow">No.${p.no} · ${p.ko}(${p.hanja}) · ${esc(me.nick)}</p>
      <h1>${esc(p.season)}의 ${esc(p.name)}</h1>
      <p class="me-tag">${esc(p.st.tagline)}</p>
      ${p.rare ? `<p class="me-rare"><b>드문 패</b>${esc(p.rare.label)}, ${p.rare.per}</p>` : ''}

      ${whyHTML(me, p, tops, mx, missing)}

      <div class="block">
        <h2>기운 친구 ${esc(p.name)}</h2>
        <ul class="traits">${p.st.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <h3 class="sub-h">이런 순간에 티 나요</h3>
        <dl class="kv moments">${p.st.moments.map((m) => `<div><dt>${esc(m.at)}</dt><dd>${esc(m.t)}</dd></div>`).join('')}</dl>
        <h3 class="sub-h">알아 두면 좋은 것</h3>
        <dl class="kv">
          <div><dt>가끔은 이래요</dt><dd>${esc(p.st.soft)}</dd></div>
          <div><dt>이렇게 대해 주면</dt><dd>${esc(p.st.likes)}</dd></div>
          <div><dt>왜 ${esc(p.name)} 그림일까</dt><dd>${STEM_KO[me.idx % 10]}(${STEM_HANJA[me.idx % 10]})${josa(STEM_KO[me.idx % 10], '은', '는').slice(1)} ${esc(josa(p.st.why, '을', '를'))} 뜻하는 글자예요<small>그래서 그림 속에선 ${esc(p.st.quirk)}</small></dd></div>
        </dl>
      </div>

      <div class="block">
        <h2>태어난 날의 풍경</h2>
        <p class="scape"><b>${esc(p.br.season)}</b>${esc(p.br.mood)} 때</p>
        <p class="scape-t">${esc(p.br.trait)}</p>
        <p class="note">태어난 날 아래 글자 ${BRANCH_KO[me.idx % 12]}(${BRANCH_HANJA[me.idx % 12]}·${esc(p.br.animal)})${josa(BRANCH_KO[me.idx % 12], '이', '가').slice(1)} 뜻하는 때예요, 실제로 태어난 계절은 위 표의 ‘달’ 칸에 있어요</p>
      </div>

      ${todayHTML(me)}

      ${rooms.length ? `<div class="block myrooms">
        <h2>내가 모은 방</h2>
        <ul class="roomlist">${rooms.map((x) => `<li><a href="#/r/${encodeRoom(x)}"><b>${esc(x.name)}</b><span>${x.members.length}명</span></a></li>`).join('')}</ul>
      </div>` : ''}

      ${roomCode ? '' : `<div class="me-next">
        <h2>${rooms.length ? '다른 단톡방에도 올려 볼까요' : '친구들 패도 궁금하다면'}</h2>
        <p>링크를 단톡방에 올리면 친구들 패가 모여<br>누가 누구의 귀인인지 보여요</p>
        <button class="btn btn-main" data-act="newroom">단톡방에 링크 올리기</button>
      </div>`}

      <p class="me-links"><a href="#/make">다른 생일로 다시 받기</a><a href="#/dex">카드첩</a></p>
    </div>
  </section>`;
  if (r.q.get('room')) openNewRoom();
  if (r.q.get('next') === 'room' && r.q.get('from') === 'reveal') setTimeout(openNewRoom, 500);
}

// ── 방 ─────────────────────────────────────────
function putRoom(room) {
  store.rooms[room.id] = { ...room, at: Date.now() };
  room.members.forEach((m) => { store.dex[m.idx] = store.dex[m.idx] || Date.now(); });
  save();
}
function loadRoomByCode(code) {
  const r = decodeRoom(code);
  if (!r) return null;
  const local = store.rooms[r.id];
  if (local) {
    // 이 기기에 있던 사람도 합친다(링크가 서로 달라도 잃지 않게)
    for (const m of local.members) addMember(r, { ...m });
    if (!r.target && local.target) r.target = local.target;
  }
  return r;
}
function meIn(room) {
  if (!store.me) return -1;
  return room.members.findIndex((m) => m.nick === store.me.nick && m.idx === store.me.idx);
}
const roomURL = (room) => `${location.origin}${location.pathname}#/r/${encodeRoom(room)}`;

function slotsOf(room, mi) {
  const n = room.members.length;
  const total = Math.max(n, Math.min(MAX_MEMBERS, room.target || 0));
  return Array.from({ length: total }, (_, i) => (i < n ? { stem: room.members[i].idx % 10, me: i === mi, i } : { empty: true }));
}

// 병풍을 화면 폭에 맞게 여러 줄로 나눈다
function roomFolds(slots, dg, names, joinCode = '') {
  const w = Math.min(document.documentElement.clientWidth, 1240);
  const maxPer = w < 520 ? (slots.length > 6 ? 4 : 3) : w < 820 ? 4 : 6;
  const rows = Math.ceil(slots.length / maxPer);
  const per = Math.ceil(slots.length / rows);
  const dom = domOf(dg);
  let html = '';
  for (let r = 0; r < rows; r++) {
    const part = slots.slice(r * per, r * per + per).map((s) => (s.empty ? s : { ...s, nick: names[s.i] || '' }));
    if (part.length) html += foldHTML(part, dom, { interactive: true, nw: per, joinCode });
  }
  return `<div class="folds">${html}</div>`;
}

let curRoom = null;
// 방에 아직 안 들어온 사람에게 보이는 한 줄
function hookLine(ms) {
  const nm = (m) => `${esc(m.nick)}`;
  if (ms.length === 1) return `들어가면 ${nm(ms[0])}${josaWa(ms[0].nick)} 무슨 사이인지 바로 보여요`;
  const who = ms.length <= 3 ? ms.map(nm).join('·') : `${ms.slice(0, 2).map(nm).join('·')} 등 ${ms.length}명`;
  return `들어가면 ${who} 중 누가 내 귀인인지 보여요`;
}

function viewRoom(r) {
  const room = loadRoomByCode(r.arg);
  if (!room) {
    app.innerHTML = `<section class="sec empty"><h1>방 링크가 깨졌어요</h1><p class="lead">단톡방에 올라온 링크를 처음부터 끝까지 다시 눌러 주세요</p><a class="btn btn-main" href="#/">처음으로</a></section>`;
    return;
  }
  putRoom(room);
  curRoom = room;
  // 합친 결과로 주소를 맞춰 둔다(주소창을 복사해도 다 들어가게)
  const code = encodeRoom(room);
  if (code !== r.arg) history.replaceState(null, '', `#/r/${code}${r.q.toString() ? '?' + r.q.toString() : ''}`);

  const ms = room.members;
  const n = ms.length;
  const mi = meIn(room);
  const titles = assignTitles(ms);
  const dg = diagnose(ms);
  const slots = slotsOf(room, mi);
  const target = room.target || 0;
  const gi = mi >= 0 ? guiinFor(ms, mi) : null;
  const haps = hapPairs(ms);
  const sam = samhapOf(ms);

  app.innerHTML = `
  <section class="room">
    <div class="room-head">
      <p class="eyebrow">${mi < 0 && n ? `${esc(ms[0].nick)}님이 펼친 단톡방 병풍` : '단톡방 병풍'}</p>
      <h1>${esc(room.name)}</h1>
      <p class="room-count">${target > n ? `${target}명 중 <b>${n}명</b> 모였어요` : `<b>${n}명</b> 모였어요`}${n < 2 ? '<br>친구 패가 들어오면 관계가 보여요' : n === 2 ? '<br>한 명만 더 오면 각자 자리가 생겨요' : ''}</p>
    </div>
    ${mi < 0 ? `<div class="room-cta">
      ${n ? `<p class="room-hook">${hookLine(ms)}</p>` : ''}
      <button class="btn btn-main" data-act="join" data-r="${encodeRoom(room)}">내 패 넣고 자리 받기</button>
      <p class="fine">생일만 있으면 돼요, 생일은 이 기기 밖으로 나가지 않아요</p>
    </div>` : ''}
    ${roomFolds(slots, dg, ms.map((m) => m.nick), mi < 0 ? encodeRoom(room) : '')}
    <p class="tapnote">${mi < 0 ? (n ? '친구 폭을 누르면 그 친구 패가 보여요' : '') : n >= 2 ? '병풍의 한 폭을 누르면 나와 무슨 사이인지 보여요' : ''}</p>

    <div class="room-act">
      ${mi >= 0
        ? `<button class="btn btn-main" data-act="shareroom">${r.q.get('joined') ? '내 패가 들어간 새 링크 올리기' : '단톡방에 링크 올리기'}</button>
           <a class="btn btn-sub" href="#/make?mode=proxy&r=${encodeRoom(room)}">친구 패 대신 넣기</a>`
        : `<button class="btn btn-main" data-act="join" data-r="${encodeRoom(room)}">내 패 넣기</button>
           <button class="btn btn-sub" data-act="shareroom">링크만 다시 보내기</button>`}
      <button class="linkbtn" data-act="saveroom">병풍 그림 저장</button>
    </div>
    ${r.q.get('joined') ? `<p class="joined">새 링크를 단톡방에 올려야 다른 사람 화면에도 이 패가 보여요</p>` : r.q.get('s') ? `<p class="joined">친구가 패를 넣으면 새 링크가 단톡방에 다시 올라와요</p>` : ''}

    ${gi ? `<section class="block guiin">
      <h2>나의 귀인</h2>
      ${guiinHTML(ms, mi, gi)}
    </section>` : mi < 0 && n >= 2 ? `<section class="block guiin is-locked"><h2>나의 귀인</h2><p>내 패를 넣으면 이 방에서 누가 내 귀인인지 보여요</p></section>` : ''}

    ${n >= 2 ? mapHTML(ms, mi) : ''}

    ${n >= 3 ? `<section class="block">
      <h2>이 방의 자리</h2>
      <ul class="titles">${ms.map((m, i) => {
        const t = TITLES[titles[i]];
        return `<li class="${i === mi ? 'is-me' : ''}"><span class="t-name">${esc(m.nick)}${i === mi ? '<i class="me-dot" aria-hidden="true"></i>' : ''}</span><b class="t-title">${t.name}</b><p>${esc(t.desc)}${i === mi ? `<small>${esc(t.how)}, ${esc(t.soothe)}</small>` : ''}</p></li>`;
      }).join('')}</ul>
    </section>` : ''}

    ${n >= 2 ? `<section class="block diag">
      <h2>${n === 2 ? esc(GROUP.duoTitle) : dg.dominant ? esc(GROUP.dominant[dg.dominant]) : '고르게 섞인 방'}</h2>
      <p class="diag-line">${n === 2 ? pairLine(ms[0], ms[1]) : dg.dominant ? esc(GROUP.dominantLine[dg.dominant]) : esc(GROUP.balanced)}</p>
      <ul class="elcount">${dg.counts.map((c, e) => `<li class="${c ? '' : 'is-zero'}">${elIcon(e, 22)}<span>${ELS[e].word}</span><b>${c}</b></li>`).join('')}</ul>
      ${dg.complete ? `<p class="badge"><b>${esc(GROUP.complete.title)}</b>${esc(GROUP.complete.line)}</p>` : ''}
      ${sam.map((s) => `<p class="badge"><b>한 팀</b><span>${s.text}</span></p>`).join('')}
      ${haps.length ? `<p class="badge"><b>찰떡</b>${haps.map((h) => `${esc(ms[h.a].nick)}${josaWa(ms[h.a].nick)} ${esc(ms[h.b].nick)}`).join(', ')} 사이엔 태어난 날 글자끼리 끌어당기는 힘이 있어요</p>` : ''}
      ${dg.missing.length ? `<ul class="missing">${dg.missing.map((e) => `<li>${elIcon(EL_ORDER.indexOf(e), 20)}${esc(GROUP.missing[e])}</li>`).join('')}</ul>` : ''}
      <p class="note">방의 기운은 각자의 기운 친구로 셌어요</p>
    </section>` : ''}

  </section>`;
  armFolds();
  if (r.q.get('new') && !r.q.get('s')) setTimeout(() => openSheet(`<h2>병풍을 펼쳤어요</h2>
    <p class="pair-sub">링크를 단톡방에 올리면 친구들이 한 폭씩 채워요<br>친구가 패를 넣으면 새 링크가 다시 올라와요</p>
    <button class="btn btn-main btn-wide" data-act="shareroom">단톡방에 링크 올리기</button>`), motionOff ? 0 : 1500);
}

// ── 기운 지도 ───────────────────────────────────
const shortNick = (s) => (s.length > 5 ? s.slice(0, 4) + '…' : s);
function bondWhy(b, me, other) {
  const w = (e) => ELS[e].word;
  const out = [];
  for (const x of b.parts) {
    if (x.k === 'stemhap') out.push('태어난 날 위 글자끼리 손잡음');
    else if (x.k === 'branchhap') out.push('태어난 날 동물끼리 끌어당김');
    else if (x.k === 'samhap') out.push('동물 셋 한 팀 가운데 둘');
    else if (x.k === 'gen') out.push(b.pair.dir === 'in' ? `${w(elOfIdx(other.idx))} 기운이 나를 키움` : `내 ${w(elOfIdx(me.idx))} 기운이 키워 줌`);
    else if (x.k === 'same') out.push('같은 기운 친구');
    else if (x.k === 'ctl') out.push('부딪히며 단단해짐');
  }
  b.inF.forEach((f) => out.unshift(`내게 없는 ${w(f.e)} ${f.n}개`));
  b.outF.forEach((f) => out.push(`${josa(w(f.e), '을', '를')} 내가 채워 줌`));
  return out.slice(0, 2).map((t) => `<span class="nw">${esc(t)}</span>`).join(' · ');
}
function mapSVG(ms, mi, bonds) {
  const n = ms.length, W = 360, H = n === 2 ? 170 : 340, cx = 180, cy = n === 2 ? 70 : 170;
  const centered = mi >= 0 && n >= 3;
  const ring = centered ? ms.map((_, i) => i).filter((i) => i !== mi) : ms.map((_, i) => i);
  const R = n === 2 ? 0 : n > 8 ? 112 : 108;
  const pos = [];
  if (n === 2) { pos[0] = [90, cy]; pos[1] = [270, cy]; }
  else {
    if (centered) pos[mi] = [cx, cy];
    const t0 = -Math.PI / 2 + (centered ? Math.PI / ring.length : 0); // 내가 가운데면 바로 위를 비워 내 이름을 둔다
    ring.forEach((i, k) => { const t = t0 + (2 * Math.PI * k) / ring.length; pos[i] = [cx + R * Math.cos(t), cy + R * Math.sin(t)]; });
  }
  const mine = mi >= 0 ? bonds.filter((b) => b.a === mi || b.b === mi) : bonds;
  const best = mine.length ? Math.max(...mine.map((b) => b.score)) : 0;
  const rankMine = [...mine].sort((x, y) => y.score - x.score);
  const top3 = mi < 0 ? [...bonds].sort((x, y) => y.score - x.score).slice(0, 3) : [];
  const lines = [], tags = [];
  bonds.forEach((b) => {
    const [x1, y1] = pos[b.a], [x2, y2] = pos[b.b];
    const isMine = mi >= 0 && (b.a === mi || b.b === mi);
    const hot = (mi >= 0 ? isMine : true) && b.score === best;
    const sw = mi >= 0 ? (isMine ? 1.5 + (b.score - 60) / 7 : 1) : 1 + (b.score - 60) / 9;
    const col = hot ? '#C2412F' : mi >= 0 ? (isMine ? '#191919' : '#D6D6D2') : '#191919';
    const op = mi >= 0 ? 1 : 0.22 + ((b.score - 60) / 40) * 0.6;
    lines.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${sw.toFixed(1)}" stroke-opacity="${op.toFixed(2)}" stroke-linecap="round"/>`);
    if ((isMine && (n <= 7 || b.score === best || rankMine.indexOf(b) < 3)) || top3.includes(b)) {
      const from = isMine && b.b === mi ? 1 : 0;
      const [fx, fy] = from ? pos[b.b] : pos[b.a], [tx, ty] = from ? pos[b.a] : pos[b.b];
      const k = isMine ? (n > 7 ? 0.7 : 0.6) : 0.5;
      const lx = fx + (tx - fx) * k, ly = fy + (ty - fy) * k;
      const other = isMine ? (b.a === mi ? b.b : b.a) : b.a;
      tags.push(`<g class="mtag${hot ? ' is-hot' : ''}" data-act="pair" data-i="${other}"><rect x="${(lx - 17).toFixed(1)}" y="${(ly - 11).toFixed(1)}" width="34" height="22" rx="11"/><text x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}">${b.score}</text></g>`);
    }
  });
  const nodes = ms.map((m, i) => {
    const [x, y] = pos[i], el = elOfIdx(m.idx), r = i === mi && n >= 3 ? 30 : n > 8 ? 20 : 24, id = `mc${i}`;
    // 이름표: 가운데 나는 위, 둘레 사람은 바깥쪽
    let tx = x, ty = y + r + 16, anc = 'middle';
    if (i === mi && n >= 3) ty = y - r - 9;
    else if (n >= 3) {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      tx = x + ux * (r + 6); ty = y + uy * (r + 10) + 4.5;
      if (Math.abs(ux) > 0.35) anc = ux > 0 ? 'start' : 'end'; else ty = uy > 0 ? y + r + 15 : y - r - 7;
    }
    return `<g class="mnode${i === mi ? ' is-me' : ''}" data-act="pair" data-i="${i}" role="button" tabindex="0" aria-label="${esc(m.nick)}${i === mi ? '(나)' : ''} 보기">
      <clipPath id="${id}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r - 2}"/></clipPath>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${ELS[el].soft}" stroke="${ELS[el].color}" stroke-width="${i === mi ? 3 : 2}"/>
      <image href="${charSrc(m.idx % 10, true)}" x="${(x - r * 0.85).toFixed(1)}" y="${(y - r * 0.8).toFixed(1)}" width="${(r * 1.7).toFixed(1)}" height="${(r * 1.7).toFixed(1)}" clip-path="url(#${id})" preserveAspectRatio="xMidYMax meet"/>
      <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anc}">${esc(shortNick(m.nick))}${i === mi ? ' (나)' : ''}</text></g>`;
  });
  return `<svg class="kmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="이 방 사람들 사이를 선으로 이은 기운 지도">${lines.join('')}${tags.join('')}${nodes.join('')}</svg>`;
}
function fillHTML(ms, mi) {
  const me = ms[mi];
  if (!me.counts) return '';
  const zeros = me.counts.map((c, e) => (c === 0 ? e : -1)).filter((e) => e >= 0);
  if (!zeros.length) return `<p class="fillnote">내 구슬엔 다섯 기운이 다 있어요, 빈칸이 없는 패예요</p>`;
  return `<ul class="fills">${zeros.map((e) => {
    let j = -1, best = 0;
    ms.forEach((m, k) => { if (k !== mi && m.counts && m.counts[e] > best) { best = m.counts[e]; j = k; } });
    const word = ELS[e].word;
    return j >= 0
      ? `<li><button data-act="pair" data-i="${j}">${elIcon(e, 22)}<span>내 구슬에 <b>${word} 0개</b>, <b>${esc(ms[j].nick)}</b>${josa(ms[j].nick, '이', '가').slice(ms[j].nick.length)} ${word} ${best}개로 채워 줘요</span></button></li>`
      : `<li class="is-empty">${elIcon(e, 22)}<span>내 구슬에 <b>${word} 0개</b>, 이 방엔 ${josa(word, '이', '가')} 있는 친구가 아직 없어요<small>${word} 많은 친구를 불러 보세요</small></span></li>`;
  }).join('')}</ul>`;
}
function mapHTML(ms, mi) {
  const bonds = bondsOf(ms);
  let list = '';
  if (mi >= 0) {
    const me = ms[mi];
    const rows = ms.map((m, j) => (j === mi ? null : { j, b: bondOf(me, m) })).filter(Boolean).sort((x, y) => y.b.score - x.b.score || x.j - y.j);
    list = `<h3 class="sub-h">나와의 점수</h3><ol class="bonds">${rows.map(({ j, b }, k) => `<li><button data-act="pair" data-i="${j}"><b class="bs${k === 0 ? ' is-hot' : ''}">${b.score}</b><span class="bn"><strong>${esc(ms[j].nick)}</strong><em>${b.label}</em></span><small>${bondWhy(b, me, ms[j])}</small></button></li>`).join('')}</ol>
      <h3 class="sub-h">내 빈칸 채우미</h3>${fillHTML(ms, mi)}`;
  }
  return `<section class="block kmap-wrap">
    <h2>기운 지도</h2>
    <p class="sec-note">${mi >= 0 ? '선이 굵을수록 기운이 잘 맞는 사이, 빨간 선이 나와 가장 잘 맞는 친구예요' : '선이 굵을수록 기운이 잘 맞는 사이예요, 내 패를 넣으면 나와 각자의 점수가 보여요'}</p>
    ${mapSVG(ms, mi, bonds)}
    ${list}
    <p class="note">점수는 태어난 날 글자끼리 손잡는지, 서로 키워 주는 기운인지, 내게 없는 기운을 채워 주는지로 매겨요, 누구든 60점 밑으로는 안 내려가요</p>
  </section>`;
}

function pairLine(a, b) {
  const p = pairOf(a, b);
  if (p.kind === 'same') return esc(PAIRS.same[p.key].scene);
  return esc(PAIRS[p.kind][p.key].scene);
}

const GUIIN_HEAD = { grow: '나를 키워 주는 귀인', lean: '기대기 편한 귀인', firm: '나를 단단하게 하는 귀인', shine: '같이 빛나는 귀인', stage: '같이 크는 귀인' };
function guiinHTML(ms, mi, gi) {
  const other = ms[gi.j];
  const p = gi.pair;
  let line = '';
  if (p.kind === 'same') line = PAIRS.same[p.key].scene;
  else if (p.kind === 'gen') line = p.dir === 'in' ? PAIRS.gen[p.key].taker : PAIRS.gen[p.key].giver;
  else line = PAIRS.ctl[p.key].scene;
  return `<button class="guiin-card" data-act="pair" data-i="${gi.j}">
    ${thumbHTML(other.idx)}
    <span class="g-text"><small>${GUIIN_HEAD[gi.type]}</small><b>${esc(other.nick)}</b><span>${esc(line)}</span></span></button>`;
}

function hapPairs(ms) {
  const out = [];
  for (let a = 0; a < ms.length; a++) for (let b = a + 1; b < ms.length; b++) {
    if (stemHap(ms[a].idx, ms[b].idx) || branchHap(ms[a].idx, ms[b].idx)) out.push({ a, b });
  }
  return out.slice(0, 4);
}
const EL_WORD = ELS.map((e) => e.word);
function samhapOf(ms) {
  const out = [];
  for (const t of SAMHAP) {
    const who = t.set.map((b) => ms.find((m) => m.idx % 12 === b));
    if (!who.every(Boolean)) continue;
    out.push({ text: `<span class="nw">${who.map((m) => esc(m.nick)).join('·')}</span> 셋은 태어난 날 동물이 <span class="nw">${t.set.map((b) => BRANCHES[b].animal).join('·')}</span>, 모이면 ${EL_WORD[t.el]} 기운 한 팀이에요` });
  }
  return out;
}

// 짝 보기(병풍 한 폭을 눌렀을 때)
function openPair(i) {
  const room = curRoom;
  const ms = room.members;
  const m = ms[i];
  const mi = meIn(room);
  const titles = assignTitles(ms);
  let body = '';
  if (mi < 0 || mi === i) {
    const t = titles[i] ? TITLES[titles[i]] : null;
    body = `<div class="pair-one">${paeHTML(m.idx, m.counts, { cls: 'sheetcard' })}</div>
      <h2>${esc(m.nick)}${mi === i ? ' (나)' : ''}</h2>
      <p class="pair-sub">${esc(paeInfo(m.idx).title)}${t ? ` · 이 방의 ${t.name}` : ''}</p>
      ${mi < 0 ? `<p class="note">내 패를 넣으면 ${esc(m.nick)}${josaWa(m.nick)} 무슨 사이인지 보여요</p>
        <button class="btn btn-main btn-wide sheet-cta" data-act="join" data-r="${encodeRoom(room)}">내 패 넣기</button>` : ''}`;
  } else {
    const me = ms[mi];
    const p = pairOf(me, m);
    let scene, mine = '', tip, common = '';
    if (p.kind === 'same') { scene = PAIRS.same[p.key].scene; tip = PAIRS.same[p.key].tip; }
    else if (p.kind === 'gen') { const g = PAIRS.gen[p.key]; scene = g.scene; mine = p.dir === 'in' ? g.taker : g.giver; tip = g.tip; }
    else { const c = PAIRS.ctl[p.key]; scene = c.scene; tip = c.tip; common = c.common; }
    const sh = stemHap(me.idx, m.idx), bh = branchHap(me.idx, m.idx);
    const aS = STEM_KO[me.idx % 10], bS = STEM_KO[m.idx % 10];
    const aA = BRANCHES[me.idx % 12].animal, bA = BRANCHES[m.idx % 12].animal;
    const hapLine = sh ? `태어난 날 위 글자 ${aS}(${STEM_HANJA[me.idx % 10]})${josaWa(aS)} ${bS}(${STEM_HANJA[m.idx % 10]})${josa(bS, '이', '가').slice(1)} 손을 잡으면 ${EL_WORD[hapResult(me.idx, m.idx)]} 기운이 새로 생겨요`
      : bh ? `태어난 날 동물 ${aA}${josaWa(aA)} ${josa(bA, '이', '가')} 서로 끌어당기는 짝이에요` : '';
    body = `<div class="pair-two">${paeHTML(me.idx, me.counts, { mini: true, cls: 'sheetcard pae--bare' })}${sh || bh ? '<span class="hap-seal" aria-hidden="true">合</span>' : '<span class="pair-x" aria-hidden="true"></span>'}${paeHTML(m.idx, m.counts, { mini: true, cls: 'sheetcard pae--bare' })}</div>
      <p class="pair-kind">${PAIR_NAME[p.kind]}</p>
      <h2>나와 ${esc(m.nick)}</h2>
      ${hapLine ? `<p class="hapline"><b>찰떡</b>${hapLine}</p>` : ''}
      <p class="pair-scene">${esc(scene)}</p>
      ${mine ? `<p class="pair-mine">${esc(mine)}</p>` : ''}
      ${common ? `<p class="pair-common"><b>둘의 같은 점</b>${esc(common)}</p>` : ''}
      <p class="pair-tip"><b>둘에게 한마디</b>${esc(tip)}</p>`;
  }
  openSheet(body);
}
function josaWa(w) { return josa(w, '과', '와').slice(w.length); }

// 새 방 만들기
function openNewRoom() {
  if (!store.me) { location.hash = '#/make?next=room'; return; }
  openSheet(`<h2>단톡방에 링크 올리기</h2>
    <p class="pair-sub">방 이름만 정하면 바로 링크를 올릴 수 있어요<br>친구들이 들어와 패를 넣으면 한 폭씩 채워져요</p>
    <form id="roomForm" class="form">
      <label class="field"><span>방 이름</span><input name="name" maxlength="${ROOM_NAME_MAX}" placeholder="우리 방" autocomplete="off"></label>
      <label class="field"><span>단톡방 인원 <small>병풍 빈자리 수를 정해요</small></span>
        <select name="t"><option value="0">안 정하기</option>${Array.from({ length: MAX_MEMBERS - 1 }, (_, i) => `<option value="${i + 2}">${i + 2}명</option>`).join('')}</select></label>
      <button class="btn btn-main btn-wide" type="submit">방 만들고 링크 올리기</button>
    </form>`);
  $('#roomForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const room = { id: newRoomId(), name: cleanRoomName(f.name.value) || '우리 방', target: +f.t.value || 0, members: [] };
    addMember(room, { nick: store.me.nick, idx: store.me.idx, self: true, counts: store.me.counts });
    putRoom(room);
    // 방 화면을 바로 그리고, 누른 그 순간 안에서 공유 창을 띄운다(브라우저가 사용자 동작 안에서만 허락)
    history.pushState(null, '', '#/r/' + encodeRoom(room) + '?new=1&s=1');
    render();
    shareRoom();
  });
}

function joinRoom(code) {
  if (!store.me) { location.hash = `#/make?r=${code}`; return; }
  const room = loadRoomByCode(code);
  if (!room) return;
  const ex = room.members.find((m) => m.nick === store.me.nick);
  if (ex && ex.self && ex.idx !== store.me.idx) {
    openSheet(`<h2>같은 별명이 이미 있어요</h2><p class="pair-sub">${esc(store.me.nick)}라는 별명으로 다른 패가 들어가 있어요, 별명을 바꿔서 다시 받아 주세요</p><a class="btn btn-main btn-wide" href="#/make?r=${code}">별명 바꾸기</a>`);
    return;
  }
  if (!ex && roomFull(room)) { toast(`한 방에는 ${MAX_MEMBERS}명까지예요`); return; }
  addMember(room, { nick: store.me.nick, idx: store.me.idx, self: true, counts: store.me.counts });
  putRoom(room);
  location.hash = '#/r/' + encodeRoom(room) + '?joined=1';
}

// ── 카드첩 ─────────────────────────────────────
function viewDex() {
  const got = store.dex;
  const n = Object.keys(got).length;
  app.innerHTML = `
  <section class="dex">
    <p class="eyebrow">카드첩</p>
    <h1>60칸 중 <b>${n}</b>칸</h1>
    <p class="lead">${n ? '단톡방에서 친구 패를 볼 때마다 한 칸씩 채워져요' : '내 패를 받고 단톡방에 링크를 올리면 칸이 채워져요'}</p>
    <ol class="dexgrid">${Array.from({ length: 60 }, (_, i) => got[i]
      ? `<li><button data-act="dexcard" data-i="${i}" aria-label="No.${i + 1} ${esc(paeInfo(i).title)}">${thumbHTML(i)}<span>${esc(STEMS[i % 10].name)}</span></button></li>`
      : `<li>${thumbHTML(i, { locked: true })}<span class="sr">No.${i + 1} 빈칸</span></li>`).join('')}</ol>
    ${store.me ? '' : '<a class="btn btn-main" href="#/make">내 기운패 받기</a>'}
  </section>`;
}

// ── 아래에서 올라오는 판 ─────────────────────────
const sheet = $('#sheet');
function openSheet(html) {
  sheet.innerHTML = `<div class="sheet-back" data-act="close"></div><div class="sheet-body" role="dialog" aria-modal="true"><button class="sheet-x" data-act="close" aria-label="닫기"></button>${html}</div>`;
  sheet.hidden = false;
  requestAnimationFrame(() => sheet.classList.add('is-open'));
  document.body.classList.add('noscroll');
  const f = sheet.querySelector('input,select,button:not(.sheet-x)');
  (f || sheet.querySelector('.sheet-x')).focus({ preventScroll: true });
}
function closeSheet(now) {
  if (sheet.hidden) return;
  sheet.classList.remove('is-open');
  document.body.classList.remove('noscroll');
  if (now) { sheet.hidden = true; sheet.innerHTML = ''; return; }
  setTimeout(() => { sheet.hidden = true; sheet.innerHTML = ''; }, 260);
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

let toastT;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('is-on'), 2600);
}

// ── 링크 보내기 ─────────────────────────────────
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  return ok;
}
async function shareRoom() {
  const room = curRoom;
  const url = roomURL(room);
  const mine = meIn(room) >= 0 && store.me ? paeInfo(store.me.idx).title : '';
  const text = mine ? `나는 ${josa(mine, '이래', '래')}\n${room.name} 병풍에 너도 패 넣어 봐, 누가 누구 귀인인지 나와` : `${room.name} 병풍에 패 넣어 봐\n누가 누구 귀인인지 나와`;
  if (navigator.share) {
    try { await navigator.share({ title: `${room.name} 병풍`, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  if (await copyText(`${text}\n${url}`)) { toast('링크를 복사했어요, 단톡방에 붙여 넣어 주세요'); return; }
  openSheet(`<h2>링크를 길게 눌러 복사해 주세요</h2><textarea class="copybox" readonly>${esc(text + '\n' + url)}</textarea>`);
}

// ── 누름 처리 ───────────────────────────────────
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'close') return closeSheet();
  if (act === 'pair') return openPair(+b.dataset.i);
  if (act === 'newroom') return openNewRoom();
  if (act === 'join') return joinRoom(b.dataset.r);
  if (act === 'shareroom') return shareRoom();
  if (act === 'dexcard') {
    const i = +b.dataset.i;
    return openSheet(`<div class="pair-one">${paeHTML(i, null, { cls: 'sheetcard' })}</div><h2>${esc(paeInfo(i).title)}</h2><p class="pair-sub">No.${i + 1} · ${iljuKo(i)}(${iljuHanja(i)})</p>`);
  }
  if (act === 'savecard') {
    b.disabled = true;
    try { await deliverImage(await cardBlob(store.me, paeInfo(store.me.idx, store.me.counts)), `기운패_${iljuKo(store.me.idx)}.png`, '내 기운패'); }
    catch (err) { toast('그림을 만들지 못했어요, 다시 눌러 주세요'); }
    finally { b.disabled = false; }
    return;
  }
  if (act === 'saveroom') {
    b.disabled = true;
    try {
      const ms = curRoom.members, mi = meIn(curRoom);
      const blob = await roomBlob(curRoom, { titles: assignTitles(ms), dg: diagnose(ms), slots: slotsOf(curRoom, mi), mi });
      await deliverImage(blob, `${curRoom.name}_병풍.png`, `${curRoom.name} 병풍`);
    } catch (err) { toast('그림을 만들지 못했어요, 다시 눌러 주세요'); }
    finally { b.disabled = false; }
  }
});

// 그림 넘기기: 휴대폰은 공유 창, 안 되면 길게 눌러 저장
async function deliverImage(blob, filename, title) {
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  openSheet(`<h2>그림을 길게 눌러 저장해 주세요</h2><img class="saved" src="${url}" alt="${esc(title)}"><a class="btn btn-sub btn-wide" href="${url}" download="${esc(filename)}">파일로 내려받기</a>`);
}

const VIEWS = { home: viewHome, make: viewMake, reveal: viewReveal, me: viewMe, r: viewRoom, dex: viewDex };

// 화면 폭이 크게 바뀌면 병풍 줄 수를 다시 나눈다
let lastW = document.documentElement.clientWidth;
addEventListener('resize', () => {
  const w = document.documentElement.clientWidth;
  const band = (x) => (x < 520 ? 0 : x < 820 ? 1 : 2);
  if (band(w) !== band(lastW) && /^(home|r)$/.test(parseHash().name)) { lastW = w; const y = scrollY; render(); scrollTo(0, y); }
  lastW = w;
});

render();
if (store.me) store.dex[store.me.idx] = store.dex[store.me.idx] || Date.now();
