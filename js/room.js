// 방 링크: 서버 없이 주소 안에 「별명 + 일주 번호 + 기운 개수」만 담는다. 생일은 담지 않는다
const MAX_MEMBERS = 12;
export const NICK_MAX = 8;
export const ROOM_NAME_MAX = 14;

const b64url = {
  enc(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  dec(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  },
};

export function newRoomId() {
  const a = new Uint8Array(5);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
}

export const cleanNick = (s) => String(s || '').replace(/[\u0000-\u001f<>"'`]/g, '').trim().slice(0, NICK_MAX);
export const cleanRoomName = (s) => String(s || '').replace(/[\u0000-\u001f<>"'`]/g, '').trim().slice(0, ROOM_NAME_MAX);

// room = {id, name, target(정한 인원), members:[{nick, idx, self:bool}]}
export function encodeRoom(room) {
  const p = {
    v: 1,
    i: room.id,
    n: room.name,
    t: room.target || 0,
    m: room.members.slice(0, MAX_MEMBERS).map((m) => [m.nick, m.idx, m.self ? 1 : 0, m.counts ? m.counts.join('') : '']),
  };
  return b64url.enc(JSON.stringify(p));
}

export function decodeRoom(code) {
  try {
    const p = JSON.parse(b64url.dec(code));
    if (!p || p.v !== 1 || !Array.isArray(p.m)) return null;
    const members = [];
    for (const row of p.m.slice(0, MAX_MEMBERS)) {
      const nick = cleanNick(row[0]);
      const idx = Number(row[1]);
      if (!nick || !Number.isInteger(idx) || idx < 0 || idx > 59) continue;
      const counts = /^[0-8]{5}$/.test(row[3] || '') ? row[3].split('').map(Number) : null;
      members.push({ nick, idx, self: row[2] === 1, counts });
    }
    return {
      id: /^[a-z0-9]{4,12}$/.test(p.i) ? p.i : newRoomId(),
      name: cleanRoomName(p.n) || '우리 방',
      target: Math.min(MAX_MEMBERS, Math.max(0, Number(p.t) || 0)),
      members,
    };
  } catch (e) {
    return null;
  }
}

// 같은 방을 여러 링크로 받았을 때 합친다 (별명이 같으면 본인 입력을 우선)
export function mergeMembers(a, b) {
  const out = a.map((m) => ({ ...m }));
  for (const m of b) {
    const k = out.findIndex((x) => x.nick === m.nick);
    if (k < 0) out.push({ ...m });
    else if (m.self && !out[k].self) out[k] = { ...m };
  }
  return out.slice(0, MAX_MEMBERS);
}

export function addMember(room, member) {
  const k = room.members.findIndex((x) => x.nick === member.nick);
  if (k >= 0) {
    if (member.self || !room.members[k].self) room.members[k] = member;
  } else if (room.members.length < MAX_MEMBERS) {
    room.members.push(member);
  } else {
    return false;
  }
  return true;
}

export const roomFull = (room) => room.members.length >= MAX_MEMBERS;
export { MAX_MEMBERS };

// 이 기기에 남기는 것: 내 별명·일주 번호, 들어가 본 방, 도감
const KEY = 'sai.v1';
export function loadStore() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { me: s.me || null, rooms: s.rooms || {}, dex: s.dex || {}, seen: s.seen || {} };
  } catch (e) {
    return { me: null, rooms: {}, dex: {}, seen: {} };
  }
}
export function saveStore(st) {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch (e) {}
}
