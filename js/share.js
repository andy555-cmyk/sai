// 저장 그림 — 카드 스토리(1080×1920)와 방 병풍(1080×가변). 글자는 캔버스에 직접 쓴다
import { cardSVG, byeongSVG, CARD, CHAR_BOX, PANEL, charSrc } from './art.js';
import { ELS } from './data.js';
import { TITLES, GROUP } from './content.js';
import { EL_ORDER } from './rel.js';

const SITE = 'andy555-cmyk.github.io/sai';
const INK = '#2A241C', INK2 = '#4A4134', SUB = '#6B604F', RED = '#B3372B';
const SERIF = '"Gowun Batang", serif';
const SANS = 'Pretendard, "Pretendard Variable", -apple-system, "Apple SD Gothic Neo", sans-serif';

function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
const svgImg = (svg) => loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));

async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load(`700 60px ${SERIF}`, '가나다'), document.fonts.load(`400 40px ${SERIF}`, '가나다'),
      document.fonts.load(`600 30px ${SANS}`, '가나다'), document.fonts.load(`400 30px ${SANS}`, '가나다'),
    ]);
  } catch (e) {}
}

function fit(ctx, img, b) { // 아래 가운데 맞춤
  const s = Math.min(b.w / img.naturalWidth, b.h / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.drawImage(img, b.x + (b.w - w) / 2, b.y + b.h - h, w, h);
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wrap(ctx, text, maxW) {
  const words = String(text).split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  // 마지막 줄이 너무 짧으면 앞 줄에서 한 낱말 내린다
  if (lines.length > 1 && lines[lines.length - 1].length <= 3) {
    const prev = lines[lines.length - 2].split(' ');
    if (prev.length > 1) { lines[lines.length - 1] = prev.pop() + ' ' + lines[lines.length - 1]; lines[lines.length - 2] = prev.join(' '); }
  }
  return lines;
}
function text(ctx, t, x, y, font, color, align = 'center') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, x, y);
}
function paper(ctx, W, H) {
  ctx.fillStyle = '#F3ECDD'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.4, 50, W / 2, H * 0.4, H * 0.8);
  g.addColorStop(0, 'rgba(255,250,238,.9)'); g.addColorStop(1, 'rgba(255,250,238,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// 카드 한 장을 (x,y)에 s 배율로
async function drawCard(ctx, x, y, s, me, info) {
  ctx.drawImage(await svgImg(cardSVG({ idx: me.idx, counts: me.counts, img: null })), x, y, CARD.W * s, CARD.H * s);
  const ch = await loadImg(charSrc(me.idx % 10));
  const w = CARD.win;
  ctx.save(); rr(ctx, x + w.x * s, y + w.y * s, w.w * s, w.h * s, 14 * s); ctx.clip();
  fit(ctx, ch, { x: x + CHAR_BOX.x * s, y: y + CHAR_BOX.y * s, w: CHAR_BOX.w * s, h: CHAR_BOX.h * s });
  if (info.rare) {
    rr(ctx, x + 98 * s, y + 548 * s, 112 * s, 34 * s, 6 * s); ctx.fillStyle = RED; ctx.fill();
    text(ctx, '드문 패', x + 154 * s, y + 572 * s, `600 ${20 * s}px ${SANS}`, '#FFF6EA');
  }
  ctx.restore();
  const cx = x + 300 * s;
  text(ctx, `제${info.no}호`, x + 96 * s, y + 166 * s, `600 ${26 * s}px ${SANS}`, '#6A5530', 'left');
  text(ctx, info.hanja[0], x + 479 * s, y + 152 * s, `700 ${26 * s}px ${SERIF}`, '#FFF4E6');
  text(ctx, info.hanja[1], x + 479 * s, y + 180 * s, `700 ${26 * s}px ${SERIF}`, '#FFF4E6');
  text(ctx, `${info.season}의`, cx, y + 640 * s, `500 ${28 * s}px ${SANS}`, '#6A5A3E');
  text(ctx, info.name, cx, y + 704 * s, `700 ${62 * s}px ${SERIF}`, INK);
  ctx.font = `400 ${27 * s}px ${SANS}`;
  wrap(ctx, info.line, 410 * s).slice(0, 2).forEach((l, i) => text(ctx, l, cx, y + (762 + i * 38) * s, `400 ${27 * s}px ${SANS}`, INK2));
  if (me.counts) text(ctx, me.counts.map((c, e) => `${ELS[e].word} ${c}`).join('  ·  '), cx, y + 940 * s, `500 ${23 * s}px ${SANS}`, '#6A5A3E');
}

const toBlob = (cv) => new Promise((res) => cv.toBlob(res, 'image/png'));

export async function cardBlob(me, info) {
  await fontsReady();
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  paper(ctx, W, H);
  text(ctx, `${me.nick}의 기운패`, W / 2, 150, `600 40px ${SANS}`, SUB);
  text(ctx, info.title, W / 2, 238, `700 72px ${SERIF}`, INK);
  const s = 680 / CARD.W;
  await drawCard(ctx, (W - 680) / 2, 300, s, me, info);
  let y = 300 + CARD.H * s + 92;
  if (info.rare) { text(ctx, `드문 패  ${info.rare.label}, ${info.rare.per}`, W / 2, y, `600 34px ${SANS}`, RED); y += 70; }
  ctx.font = `400 40px ${SERIF}`;
  wrap(ctx, info.st.tagline, 860).forEach((l, i) => text(ctx, l, W / 2, y + i * 56, `400 40px ${SERIF}`, INK));
  text(ctx, '생일 넣고 내 패 받기', W / 2, H - 150, `600 36px ${SANS}`, INK2);
  text(ctx, SITE, W / 2, H - 96, `400 30px ${SANS}`, SUB);
  return toBlob(cv);
}

export async function roomBlob(room, { titles, dg, slots, mi }) {
  await fontsReady();
  const W = 1080, M = 40, IW = W - M * 2;
  const n = slots.length;
  const rows = Math.ceil(n / 4), per = Math.ceil(n / rows);
  const rowVW = per * PANEL.W + PANEL.PAD * 2, rowVH = PANEL.H + PANEL.PAD * 2;
  const s = IW / rowVW, rowH = rowVH * s;
  const ms = room.members;
  const listRows = ms.length >= 3 ? Math.ceil(ms.length / 2) : 0;
  const H = Math.max(1350, 300 + rows * (rowH + 24) + (listRows ? 90 + listRows * 64 : 0) + 330);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  paper(ctx, W, H);
  text(ctx, room.name, W / 2, 140, `700 66px ${SERIF}`, INK);
  text(ctx, `${ms.length}명이 모인 병풍`, W / 2, 205, `500 34px ${SANS}`, SUB);
  const dom = dg && dg.dominant ? EL_ORDER.indexOf(dg.dominant) : null;
  let y = 250;
  const chars = {};
  for (let r = 0; r < rows; r++) {
    const part = slots.slice(r * per, r * per + per);
    const vw = part.length * PANEL.W + PANEL.PAD * 2;
    const x0 = (W - vw * s) / 2;
    ctx.drawImage(await svgImg(byeongSVG(part, dom, null)), x0, y, vw * s, rowH);
    for (let k = 0; k < part.length; k++) {
      const sl = part[k];
      const px = x0 + (PANEL.PAD + k * PANEL.W) * s;
      const cxp = px + (PANEL.W / 2) * s;
      if (sl.empty) { text(ctx, '빈자리', cxp, y + (PANEL.PAD + PANEL.H * 0.94) * s, `500 30px ${SANS}`, 'rgba(246,239,222,.85)'); continue; }
      chars[sl.stem] = chars[sl.stem] || await loadImg(charSrc(sl.stem, true));
      fit(ctx, chars[sl.stem], { x: px + 14 * s, y: y + (PANEL.PAD + PANEL.H * 0.36) * s, w: (PANEL.W - 28) * s, h: PANEL.H * 0.44 * s });
      const m = ms[sl.i];
      const ny = y + (PANEL.PAD + PANEL.H * 0.94) * s;
      ctx.font = `700 34px ${SANS}`;
      const nw = ctx.measureText(m.nick).width;
      text(ctx, m.nick, cxp + (sl.me ? 10 : 0), ny, `700 34px ${SANS}`, '#FFF8EC');
      if (sl.me) { rr(ctx, cxp - nw / 2 - 14, ny - 22, 16, 16, 3); ctx.fillStyle = '#D6493B'; ctx.fill(); }
    }
    y += rowH + 24;
  }
  if (listRows) {
    y += 40;
    text(ctx, '이 방의 자리', W / 2, y, `700 40px ${SERIF}`, INK);
    y += 30;
    ms.forEach((m, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const cx = col ? W * 0.75 : W * 0.25;
      const yy = y + 50 + row * 64;
      text(ctx, `${m.nick}  ${TITLES[titles[i]].name}`, cx, yy, `500 34px ${SANS}`, INK2);
    });
    y += 50 + listRows * 64;
  }
  y += 50;
  const head = ms.length === 2 ? GROUP.duoTitle : dg.dominant ? GROUP.dominant[dg.dominant] : '고르게 섞인 방';
  text(ctx, head, W / 2, y, `700 44px ${SERIF}`, INK);
  if (dg.complete) text(ctx, '오행 완성', W / 2, y + 56, `700 32px ${SANS}`, RED);
  text(ctx, '귀인은 방에 들어온 사람에게만 보여요', W / 2, H - 140, `500 32px ${SANS}`, INK2);
  text(ctx, SITE, W / 2, H - 86, `400 30px ${SANS}`, SUB);
  return toBlob(cv);
}
