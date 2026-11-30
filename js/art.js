// 기운패 카드와 방 병풍을 SVG 로 그린다. 글자는 넣지 않는다(화면은 HTML 글자를 얹고, 저장 그림은 캔버스로 쓴다)
import { CHAR_KEYS, ELS, SCENES } from './data.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const charSrc = (stem, small) => `img/c_${CHAR_KEYS[stem]}${small ? '_s' : ''}.webp`;

// 시드 고정 난수 — 같은 패는 늘 같은 그림
function rng(seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

let uid = 0;

// 카드 앞면 — viewBox 600×1000
// opts: {idx, counts, img(그림 주소, 저장용이면 data URI)}
export const CARD = { W: 600, H: 1000, win: { x: 84, y: 196, w: 432, h: 400 } };
// 캐릭터 자리(아래 가운데 맞춤)
export const CHAR_BOX = { x: 160, y: 290, w: 280, h: 280 };

export function cardSVG({ idx, counts, img }) {
  const id = 'k' + uid++;
  const stem = idx % 10, br = idx % 12;
  const sc = SCENES[br];
  const { x, y, w, h } = CARD.win;
  const r = rng(idx + 7);
  const parts = [];

  // 하늘·먼 산·해달·날리는 것·땅
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}s)"/>`);
  const ox = x + w * 0.74, oy = y + h * sc.orbY;
  if (sc.orb === 'moon') {
    parts.push(`<circle cx="${ox}" cy="${oy}" r="46" fill="#F6F0D8" opacity=".12"/><circle cx="${ox}" cy="${oy}" r="25" fill="#F3EDD3"/>`);
  } else {
    const col = sc.set ? '#F09A5B' : sc.pale ? '#F7DDB4' : sc.strong ? '#FFE38C' : '#FADB86';
    parts.push(`<circle cx="${ox}" cy="${oy}" r="54" fill="${col}" opacity=".22"/><circle cx="${ox}" cy="${oy}" r="29" fill="${col}"/>`);
  }
  const hy = y + h * 0.6;
  parts.push(`<path d="M${x} ${hy + 30} C${x + w * 0.18} ${hy - 26} ${x + w * 0.32} ${hy - 18} ${x + w * 0.46} ${hy + 6} S${x + w * 0.78} ${hy - 40} ${x + w} ${hy + 4} V${y + h} H${x} Z" fill="${sc.far}" opacity=".55"/>`);
  parts.push(`<path d="M${x} ${hy + 52} C${x + w * 0.24} ${hy + 18} ${x + w * 0.5} ${hy + 40} ${x + w * 0.66} ${hy + 28} S${x + w * 0.9} ${hy + 18} ${x + w} ${hy + 34} V${y + h} H${x} Z" fill="${sc.far}" opacity=".75"/>`);
  const gy = y + h * 0.8;
  parts.push(`<path d="M${x} ${gy} C${x + w * 0.3} ${gy - 16} ${x + w * 0.7} ${gy - 16} ${x + w} ${gy + 4} V${y + h} H${x} Z" fill="${sc.ground}"/>`);
  parts.push(`<ellipse cx="300" cy="${y + h * 0.58}" rx="170" ry="150" fill="url(#${id}h)"/>`);
  parts.push(`<ellipse cx="300" cy="${y + h - 34}" rx="120" ry="14" fill="#000" opacity=".12"/>`);
  if (img) parts.push(`<image href="${esc(img)}" x="${CHAR_BOX.x}" y="${CHAR_BOX.y}" width="${CHAR_BOX.w}" height="${CHAR_BOX.h}" preserveAspectRatio="xMidYMax meet"/>`);
  if (sc.fx) {
    const n = sc.fx === 'snow' ? 22 : 11;
    for (let i = 0; i < n; i++) {
      const px = x + 10 + r() * (w - 20), py = y + 10 + r() * (h * 0.78);
      if (sc.fx === 'snow') parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(2 + r() * 3).toFixed(1)}" fill="#fff" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`);
      else if (sc.fx === 'petal') parts.push(`<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="6" ry="3.4" fill="#F2B8C2" opacity=".9" transform="rotate(${(r() * 180) | 0} ${px.toFixed(1)} ${py.toFixed(1)})"/>`);
      else parts.push(`<path d="M${px.toFixed(1)} ${py.toFixed(1)}q6 -7 12 0q-6 7 -12 0z" fill="${r() > 0.5 ? '#C9662F' : '#D99A3A'}" opacity=".9" transform="rotate(${(r() * 180) | 0} ${px.toFixed(1)} ${py.toFixed(1)})"/>`);
    }
  }

  // 기운 구슬(마패의 말 그림처럼 개수만큼)
  const beads = beadList(counts);
  const bw = 54, bx0 = 300 - (beads.length * bw) / 2 + bw / 2;
  const beadSvg = beads.map((e, i) => {
    const cx = bx0 + i * bw, cy = 878;
    const el = ELS[e];
    return `<circle cx="${cx}" cy="${cy}" r="24" fill="${el.soft}" stroke="${el.color}" stroke-width="2"/>` +
      `<path d="${el.icon}" ${el.evenodd ? 'fill-rule="evenodd"' : ''} fill="${el.color}" transform="translate(${cx - 14} ${cy - 14}) scale(1.1667)"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1000" class="pae-svg" aria-hidden="true">
<defs>
<linearGradient id="${id}b" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#DDBB72"/><stop offset=".55" stop-color="#B78F45"/><stop offset="1" stop-color="#CDA75D"/></linearGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sc.sky[0]}"/><stop offset="1" stop-color="${sc.sky[1]}"/></linearGradient>
<radialGradient id="${id}h"><stop offset="0" stop-color="#FFF8E8" stop-opacity="${sc.orb === 'moon' ? '.5' : '.42'}"/><stop offset="1" stop-color="#FFF8E8" stop-opacity="0"/></radialGradient>
<clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/></clipPath>
</defs>
<path d="M294 100 L284 0 M306 100 L316 0" stroke="#A9382B" stroke-width="6" stroke-linecap="round"/>
<path d="M40 160 C40 92 160 48 300 48 C440 48 560 92 560 160 L560 948 Q560 976 532 976 L68 976 Q40 976 40 948 Z" fill="url(#${id}b)"/>
<path d="M58 168 C58 110 170 68 300 68 C430 68 542 110 542 168 L542 938 Q542 958 522 958 L78 958 Q58 958 58 938 Z" fill="#F6EFDE" stroke="#8C6A2F" stroke-width="2"/>
<circle cx="300" cy="104" r="19" fill="none" stroke="#8C6A2F" stroke-width="2"/><circle cx="300" cy="104" r="12" fill="#3E301B"/>
<rect x="446" y="122" width="66" height="66" rx="7" fill="#B3372B"/>
<g clip-path="url(#${id}c)">${parts.join('')}</g>
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="#8C6A2F" stroke-width="2"/>
<path d="M110 832 H490" stroke="#C9A866" stroke-width="2"/>
${beadSvg}
</svg>`;
}

// 카드 뒷면(놋쇠 패) — 공개 연출용
export function cardBackSVG() {
  const id = 'k' + uid++;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1000" class="pae-svg" aria-hidden="true">
<defs><linearGradient id="${id}b" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#E0BF77"/><stop offset=".55" stop-color="#B38A41"/><stop offset="1" stop-color="#D1AC62"/></linearGradient></defs>
<path d="M294 100 L284 0 M306 100 L316 0" stroke="#A9382B" stroke-width="6" stroke-linecap="round"/>
<path d="M40 160 C40 92 160 48 300 48 C440 48 560 92 560 160 L560 948 Q560 976 532 976 L68 976 Q40 976 40 948 Z" fill="url(#${id}b)"/>
<path d="M70 172 C70 118 178 82 300 82 C422 82 530 118 530 172 L530 930 Q530 946 514 946 L86 946 Q70 946 70 930 Z" fill="none" stroke="#7E5E27" stroke-width="3"/>
<path d="M88 182 C88 134 186 102 300 102 C414 102 512 134 512 182 L512 916 Q512 928 500 928 L100 928 Q88 928 88 916 Z" fill="none" stroke="#7E5E27" stroke-width="1.5" opacity=".7"/>
<circle cx="300" cy="104" r="19" fill="none" stroke="#7E5E27" stroke-width="2"/><circle cx="300" cy="104" r="12" fill="#3E301B"/>
${[0, 1, 2, 3, 4].map((e, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5, cx = 300 + Math.cos(a) * 150, cy = 560 + Math.sin(a) * 150;
  return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="34" fill="none" stroke="#7E5E27" stroke-width="2.5"/><path d="${ELS[e].icon}" ${ELS[e].evenodd ? 'fill-rule="evenodd"' : ''} fill="#7E5E27" transform="translate(${(cx - 18).toFixed(1)} ${(cy - 18).toFixed(1)}) scale(1.5)"/>`;
}).join('')}
<circle cx="300" cy="560" r="78" fill="none" stroke="#7E5E27" stroke-width="2"/>
</svg>`;
}

export function beadList(counts) {
  const out = [];
  counts.forEach((c, e) => { for (let k = 0; k < c; k++) out.push(e); });
  return out;
}

// ── 방 병풍 ─────────────────────────────────────────
// 기운이 가장 많은 쪽에 따라 하늘빛을 바꾼다
const BYEONG_SKY = [
  ['#24525B', '#9CC2A8'], // 목
  ['#283D70', '#E7AE7C'], // 화
  ['#3F4767', '#E1C88E'], // 토
  ['#33445E', '#CBD1D8'], // 금
  ['#132748', '#55749A'], // 수
];
export const PANEL = { W: 220, H: 340, PAD: 12 };

// slots = [{stem, me, empty}]  → 한 줄 병풍
export function byeongSVG(slots, domEl, imgOf) {
  const id = 'b' + uid++;
  const n = slots.length;
  const { W: PW, H: PH, PAD } = PANEL;
  const IW = n * PW, VW = IW + PAD * 2, VH = PH + PAD * 2;
  const sky = BYEONG_SKY[domEl == null ? 4 : domEl];
  const X = (t) => (PAD + t * IW).toFixed(1);
  const Y = (t) => (PAD + t * PH).toFixed(1);
  const p = [];
  p.push(`<rect x="${PAD}" y="${PAD}" width="${IW}" height="${PH}" fill="url(#${id}s)"/>`);
  // 해와 달
  const sr = Math.min(PH * 0.075, 26);
  p.push(`<circle cx="${X(n > 1 ? 0.16 : 0.24)}" cy="${Y(0.15)}" r="${sr}" fill="#C8392B"/>`);
  p.push(`<circle cx="${X(n > 1 ? 0.84 : 0.76)}" cy="${Y(0.15)}" r="${sr}" fill="#F4EFDF"/>`);
  // 다섯 봉우리
  const peaks = [0.1, 0.3, 0.5, 0.7, 0.9];
  const ph = [0.42, 0.34, 0.24, 0.34, 0.42];
  peaks.forEach((c, i) => {
    const half = Math.max(0.13, 0.5 / 5 + 0.04);
    const top = ph[i];
    p.push(`<path d="M${X(c - half)} ${Y(0.76)} Q${X(c - half * 0.35)} ${Y(top + 0.06)} ${X(c)} ${Y(top)} Q${X(c + half * 0.35)} ${Y(top + 0.06)} ${X(c + half)} ${Y(0.76)} Z" fill="${i % 2 ? '#2E6A57' : '#3A7B63'}" stroke="#6FA58A" stroke-width="2"/>`);
  });
  // 물가 땅
  p.push(`<path d="M${PAD} ${Y(0.7)} C${X(0.25)} ${Y(0.66)} ${X(0.75)} ${Y(0.74)} ${X(1)} ${Y(0.68)} V${Y(0.86)} H${PAD} Z" fill="#CDB37A"/>`);
  // 물결
  p.push(`<rect x="${PAD}" y="${Y(0.84)}" width="${IW}" height="${(PH * 0.16).toFixed(1)}" fill="#24426B"/>`);
  const waveW = 34;
  for (let row = 0; row < 3; row++) {
    const wy = PAD + PH * (0.865 + row * 0.045);
    let d = `M${PAD} ${wy.toFixed(1)}`;
    for (let wx = PAD + (row % 2) * (waveW / 2); wx < PAD + IW; wx += waveW) d += ` q${waveW / 2} -12 ${waveW} 0`;
    p.push(`<path d="${d}" fill="none" stroke="#E9EEF2" stroke-width="2.4" opacity="${0.85 - row * 0.2}"/>`);
  }
  // 양 끝 소나무
  [[0.035, 1], [0.965, -1]].forEach(([c, dir]) => {
    const tx = PAD + c * IW;
    p.push(`<path d="M${tx.toFixed(1)} ${Y(0.8)} C${(tx + dir * 8).toFixed(1)} ${Y(0.6)} ${(tx - dir * 6).toFixed(1)} ${Y(0.45)} ${(tx + dir * 4).toFixed(1)} ${Y(0.3)}" stroke="#6A4528" stroke-width="7" fill="none" stroke-linecap="round"/>`);
    [[0.32, 34], [0.45, 30], [0.58, 26]].forEach(([yy, rr]) => p.push(`<ellipse cx="${(tx + dir * 14).toFixed(1)}" cy="${Y(yy)}" rx="${rr}" ry="11" fill="#245A42"/>`));
  });
  // 폭마다 캐릭터·접힘 그늘·폭 경계
  slots.forEach((s, i) => {
    const x0 = PAD + i * PW;
    if (i % 2) p.push(`<rect x="${x0}" y="${PAD}" width="${PW}" height="${PH}" fill="url(#${id}f)"/>`);
    if (s.empty) {
      p.push(`<ellipse cx="${x0 + PW / 2}" cy="${Y(0.62)}" rx="48" ry="62" fill="#F6EFDE" opacity=".16" stroke="#F6EFDE" stroke-opacity=".55" stroke-width="2" stroke-dasharray="7 7"/>`);
    } else {
      p.push(`<ellipse cx="${x0 + PW / 2}" cy="${Y(0.79)}" rx="62" ry="9" fill="#000" opacity=".18"/>`);
      const im = imgOf && imgOf(s.stem);
      if (im) p.push(`<image href="${esc(im)}" x="${x0 + 14}" y="${Y(0.36)}" width="${PW - 28}" height="${(PH * 0.44).toFixed(1)}" preserveAspectRatio="xMidYMax meet"/>`);
    }
    if (i > 0) p.push(`<path d="M${x0} ${PAD} V${PAD + PH}" stroke="#C9A45C" stroke-width="3"/>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" class="byeong-svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
<defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".72" stop-color="${sky[1]}"/></linearGradient>
<linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".02"/></linearGradient>
</defs>
<rect x="1" y="1" width="${VW - 2}" height="${VH - 2}" rx="6" fill="#55361F"/>
${p.join('')}
</svg>`;
}

// 기운 아이콘 하나(문장 사이에 끼우는 작은 것)
export function elIcon(e, size = 20) {
  const el = ELS[e];
  return `<svg class="el-ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${el.icon}" ${el.evenodd ? 'fill-rule="evenodd"' : ''} fill="${el.color}"/></svg>`;
}
