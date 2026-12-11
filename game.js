'use strict';
/* =========================================================
 *  먼작귀 RPG ~ 토벌 자격 시험 대작전 ~
 *  치이카와 · 하치와레 · 우사기와 함께 마을과 풀숲, 숲, 동굴을
 *  모험하며 노동 게시판의 의뢰를 해결하는 턴제 RPG
 * ========================================================= */

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mulberry(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/* 받침에 따라 조사 고르기: josa('치이카와','은는') → 치이카와는 */
function josa(w, pair) {
  const c = w.charCodeAt(w.length - 1);
  const has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
  return w + (has ? pair[0] : pair[1]);
}
function fmt(n) { return Math.floor(n).toLocaleString('ko-KR'); }

/* ---------- 그림 ---------- */
const INK = '#2b2522';
const IMG = {};
function loadImg(key, src) { const i = new Image(); i.src = src; IMG[key] = i; return i; }
['chiikawa', 'hachiware', 'usagi'].forEach(k => loadImg(k, `img/spr_${k}.png`));
['armor', 'armor2', 'kuri', 'rakko', 'shisa', 'momonga', 'furuhon', 'pajama', 'pochette'].forEach(k => loadImg(k, `img/npc_${k}.png`));

const SPEAKERS = {
  chiikawa: { name: '치이카와', img: 'img/chiikawa.png' },
  hachiware: { name: '하치와레', img: 'img/hachiware.png' },
  usagi: { name: '우사기', img: 'img/usagi.png' },
  armor: { name: '갑옷씨', img: 'img/npc_armor.png' },
  armor2: { name: '도구점 갑옷씨', img: 'img/npc_armor2.png' },
  kuri: { name: '쿠리만쥬', img: 'img/npc_kuri.png' },
  rakko: { name: '랏코', img: 'img/npc_rakko.png' },
  shisa: { name: '시사', img: 'img/npc_shisa.png' },
  momonga: { name: '모몽가', img: 'img/npc_momonga.png' },
  furuhon: { name: '후루혼야', img: 'img/npc_furuhon.png' },
  pajama: { name: '파자마 파티즈', img: 'img/npc_pajama.png' },
  pochette: { name: '포셰트 갑옷씨', img: 'img/npc_pochette.png' },
  master: { name: '라멘 가게 마스터' },
  sphinx_n: { name: '스핑크스', img: 'img/mon_sphinx.png' },
  n: { name: '' },
};

/* ---------- 데이터: 동료 ---------- */
const HERO = {
  chiikawa: {
    name: '치이카와', hp: 40, mp: 10, atk: 9, def: 4, spd: 6,
    g: { hp: 9, mp: 2, atk: 2.4, def: 1.5, spd: .8 },
    skills: [
      { id: 'thrust', name: '힘껏 찌르기', lv: 1, mp: 3, target: 'enemy', mult: 1.8, desc: '적 하나에게 1.8배 공격' },
      { id: 'teary', name: '울먹 각성', lv: 4, mp: 4, target: 'self', desc: '3턴 동안 공격력 1.6배 · 치명타율 대폭 업' },
      { id: 'tearstrike', name: '눈물의 일격', lv: 9, mp: 8, target: 'enemy', mult: 3.2, desc: '적 하나에게 3.2배 공격' },
    ],
    say: { atk: ['야ー!', '에잇!', '와!'], hurt: ['으…', '흐에…'] },
  },
  hachiware: {
    name: '하치와레', hp: 44, mp: 14, atk: 8, def: 5, spd: 7,
    g: { hp: 9, mp: 3, atk: 2.1, def: 1.6, spd: .9 },
    skills: [
      { id: 'nantoka', name: '어떻게든 될 거야!', lv: 1, mp: 4, target: 'party', desc: '모두의 HP를 30% 회복' },
      { id: 'song', name: '기타 응원송', lv: 5, mp: 6, target: 'party', desc: '3턴 동안 모두의 공격력 1.4배' },
      { id: 'punch', name: '냥냥 연속 펀치', lv: 8, mp: 6, target: 'random', hits: 3, word: '냥!', mult: .8, desc: '무작위 적에게 3번 공격' },
    ],
    say: { atk: ['에잇!', '받아라~!', '하앗!'], hurt: ['앗…!', '괜찮아…!'] },
  },
  usagi: {
    name: '우사기', hp: 52, mp: 10, atk: 12, def: 5, spd: 12,
    g: { hp: 10, mp: 2, atk: 3, def: 1.5, spd: 1.2 },
    skills: [
      { id: 'ura', name: '우라!', lv: 1, mp: 4, target: 'all', mult: 1.1, desc: '적 전체에게 1.1배 공격' },
      { id: 'yaha', name: '야하!!', lv: 1, mp: 7, target: 'enemy', mult: 2.6, desc: '적 하나에게 2.6배 공격' },
      { id: 'fururu', name: '후루루루루', lv: 12, mp: 9, target: 'all', mult: 1.8, desc: '적 전체에게 1.8배 공격' },
    ],
    say: { atk: ['우라!', '야하!', '이야아!'], hurt: ['하아?!', '프르르…'] },
  },
};
HERO.momonga = {
  name: '모몽가', hp: 38, mp: 16, atk: 10, def: 4, spd: 13,
  g: { hp: 8, mp: 3, atk: 2.5, def: 1.3, spd: 1.2 },
  skills: [
    { id: 'cute', name: '귀여운 척', lv: 1, mp: 4, target: 'debuff', desc: '3턴 동안 적 전체의 공격력 30% 감소' },
    { id: 'tantrum', name: '떼쓰기 펀치', lv: 1, mp: 5, target: 'enemy', mult: 2.2, desc: '적 하나에게 2.2배 공격' },
    { id: 'dive', name: '모몽가 다이브', lv: 10, mp: 8, target: 'all', mult: 1.5, desc: '적 전체에게 1.5배 공격' },
  ],
  say: { atk: ['에잇!', '흥!', '칭찬해!'], hurt: ['아야!', '흐앙…'] },
};
HERO.kuri = {
  name: '쿠리만쥬', hp: 60, mp: 12, atk: 11, def: 8, spd: 4,
  g: { hp: 12, mp: 2, atk: 2.6, def: 2, spd: .6 },
  skills: [
    { id: 'puha', name: '프하ー!', lv: 1, mp: 4, target: 'self', desc: '자신의 HP 40% 회복 · 3턴 동안 공격력 업' },
    { id: 'snack', name: '안주 나눠 주기', lv: 1, mp: 6, target: 'party', desc: '모두의 HP 20% · 기력 4 회복' },
    { id: 'chestnut', name: '밤송이 박치기', lv: 8, mp: 7, target: 'enemy', mult: 2.6, desc: '적 하나에게 2.6배 공격' },
  ],
  say: { atk: ['흐읍!', '어이쿠!', '받아라~'], hurt: ['끄응…', '아이고…'] },
};
HERO.shisa = {
  name: '시사', hp: 46, mp: 18, atk: 8, def: 6, spd: 9,
  g: { hp: 9, mp: 3.5, atk: 2, def: 1.7, spd: 1 },
  skills: [
    { id: 'delivery', name: '라멘 배달', lv: 1, mp: 5, target: 'heal', desc: '동료 한 명의 HP 60% 회복' },
    { id: 'cheer', name: '열심히 응원', lv: 1, mp: 6, target: 'party', desc: '3턴 동안 모두가 받는 피해 30% 감소' },
    { id: 'headbutt', name: '시사 박치기', lv: 7, mp: 6, target: 'enemy', mult: 2.2, desc: '적 하나에게 2.2배 공격' },
  ],
  say: { atk: ['에잇!', '힘내자!', '야앗!'], hurt: ['아얏!', '괜찮아요…!'] },
};
HERO.rakko = {
  name: '랏코', hp: 72, mp: 16, atk: 17, def: 9, spd: 15,
  g: { hp: 12, mp: 3, atk: 3.4, def: 2, spd: 1.3 },
  skills: [
    { id: 'oneshot', name: '일격 토벌', lv: 1, mp: 6, target: 'enemy', mult: 3, desc: '적 하나에게 3배 공격' },
    { id: 'slash', name: '연속 베기', lv: 1, mp: 8, target: 'random', hits: 4, mult: .9, desc: '무작위 적에게 4번 공격' },
    { id: 'spirit', name: '랭커의 기백', lv: 1, mp: 6, target: 'party', desc: '3턴 동안 모두의 공격력 1.4배' },
  ],
  say: { atk: ['핫!', '…', '흐읍.'], hurt: ['큭…', '아직이다.'] },
};
HERO.furuhon = {
  name: '후루혼야', hp: 44, mp: 22, atk: 9, def: 6, spd: 8,
  g: { hp: 9, mp: 4, atk: 2.2, def: 1.6, spd: 1 },
  skills: [
    { id: 'book', name: '두꺼운 책 던지기', lv: 1, mp: 5, target: 'enemy', mult: 2, desc: '적 하나에게 2배 공격' },
    { id: 'expose', name: '약점 조사', lv: 1, mp: 6, target: 'debuff', desc: '3턴 동안 적 전체가 받는 피해 30% 증가' },
    { id: 'read', name: '차분한 독서', lv: 1, mp: 4, target: 'party', desc: '모두의 기력 8 회복' },
  ],
  say: { atk: ['에잇…!', '실례합니다!', '흐읍!'], hurt: ['아앗…!', '책이…!'] },
};
HERO.pajama = {
  name: '파자마 파티즈', hp: 50, mp: 18, atk: 12, def: 5, spd: 12,
  g: { hp: 10, mp: 3, atk: 2.8, def: 1.4, spd: 1.1 },
  skills: [
    { id: 'uwawa', name: '우와와 합창', lv: 1, mp: 6, target: 'all', mult: 1.2, desc: '적 전체에게 1.2배 공격' },
    { id: 'dance', name: '파자마 댄스', lv: 1, mp: 7, target: 'party', desc: '3턴 동안 모두의 공격력 1.4배' },
    { id: 'four', name: '넷이서 와르르', lv: 1, mp: 8, target: 'random', hits: 4, mult: .8, word: '우와와!', desc: '무작위 적에게 4번 공격' },
  ],
  say: { atk: ['우와와!', '와ー!', '와와!'], hurt: ['우와…', '와앗!'] },
};
HERO.pochette = {
  name: '포셰트 갑옷씨', hp: 85, mp: 12, atk: 13, def: 14, spd: 5,
  g: { hp: 14, mp: 2, atk: 2.6, def: 2.6, spd: .6 },
  skills: [
    { id: 'taunt', name: '이쪽이에요!', lv: 1, mp: 3, target: 'self', desc: '3턴 동안 적의 공격을 자신에게 모은다' },
    { id: 'wall', name: '철벽 수비', lv: 1, mp: 5, target: 'party', desc: '3턴 동안 모두가 받는 피해 30% 감소' },
    { id: 'tackle', name: '갑옷 몸통박치기', lv: 1, mp: 5, target: 'enemy', mult: 2.4, desc: '적 하나에게 2.4배 공격' },
  ],
  say: { atk: ['에잇!', '실례!', '하압!'], hurt: ['끄떡없어요!', '윽…'] },
};
const AWAKEN_LV = 25;
[
  ['chiikawa', { id: 'sasumata', name: '사스마타 난무', mp: 12, target: 'random', hits: 5, mult: 1.1, word: '야ー!', desc: '무작위 적에게 5번 공격' }],
  ['hachiware', { id: 'encore', name: '모두 함께 노래해!', mp: 14, target: 'party', desc: '모두의 HP 50% 회복 · 3턴 동안 공격력 업' }],
  ['usagi', { id: 'urarara', name: '우라라라라!!', mp: 14, target: 'all', mult: 2.6, desc: '적 전체에게 2.6배 공격' }],
  ['momonga', { id: 'skydive', name: '초고속 다이브', mp: 12, target: 'enemy', mult: 4, desc: '적 하나에게 4배 공격' }],
  ['kuri', { id: 'kanpai', name: '다 같이 건배!', mp: 12, target: 'party', desc: '모두의 HP 35% · 기력 8 회복' }],
  ['shisa', { id: 'special', name: '특제 라멘 배달', mp: 16, target: 'party', desc: '쓰러진 동료를 모두 일으키고 모두의 HP 30% 회복' }],
  ['rakko', { id: 'rank1', name: '랭킹 1위의 일격', mp: 14, target: 'enemy', mult: 5, desc: '적 하나에게 5배 공격' }],
  ['furuhon', { id: 'forbidden', name: '금단의 책', mp: 14, target: 'all', mult: 1.8, desc: '적 전체에게 1.8배 공격 · 약점 노출' }],
  ['pajama', { id: 'encore2', name: '앙코르 공연', mp: 14, target: 'all', mult: 1.4, desc: '적 전체에게 1.4배 공격 · 모두의 공격력 업' }],
  ['pochette', { id: 'fortress', name: '난공불락', mp: 10, target: 'party', desc: '도발하고 3턴 동안 모두가 받는 피해 30% 감소' }],
].forEach(([id, sk]) => HERO[id].skills.push({ ...sk, lv: AWAKEN_LV, awaken: true }));
const HERO_IMG = { chiikawa: 'img/chiikawa.png', hachiware: 'img/hachiware.png', usagi: 'img/usagi.png', momonga: 'img/npc_momonga.png', kuri: 'img/npc_kuri.png', shisa: 'img/npc_shisa.png', rakko: 'img/npc_rakko.png', furuhon: 'img/npc_furuhon.png', pajama: 'img/npc_pajama.png', pochette: 'img/npc_pochette.png' };
const RECRUITS = ['usagi', 'momonga', 'kuri', 'shisa', 'rakko', 'furuhon', 'pajama', 'pochette'];
const PARTY_MAX = 4;
const expNext = lv => Math.round(10 * Math.pow(lv, 1.5));
const ACCS = {
  charm2: { name: '행운의 네잎 부적', icon: '🍀', desc: '경험치 +15%' },
  ribbon: { name: '분홍 리본', icon: '🎀', desc: 'HP +12%' },
  clover: { name: '반짝 클로버 핀', icon: '✨', desc: '치명타율 +12%' },
  bell: { name: '작은 방울', icon: '🔔', desc: '속도 +5' },
  scarf: { name: '따뜻한 목도리', icon: '🧣', desc: '방어 +10%' },
  shell: { name: '조개 목걸이', icon: '🐚', desc: '독·잠듦에 걸리지 않음' },
  badge: { name: '토벌 배지', icon: '🎖️', desc: '공격 +10%' },
  star: { name: '별 브로치', icon: '⭐', desc: '전투 시작 때 기력 +15' },
};
// 내 그림 스킨: 플레이어가 고른 그림 파일을 이 기기에만 저장해 동료 모습으로 사용
const SKIN_KEY = 'chiikawa-rpg-skins-v1';
let MYSKINS = {};
try { MYSKINS = JSON.parse(localStorage.getItem(SKIN_KEY) || '{}'); } catch (e) { MYSKINS = {}; }
const SKIN_IMG = {};
function skinImage(id) {
  if (!MYSKINS[id]) return null;
  if (!SKIN_IMG[id] || SKIN_IMG[id].src !== MYSKINS[id]) { SKIN_IMG[id] = new Image(); SKIN_IMG[id].src = MYSKINS[id]; }
  return SKIN_IMG[id];
}
const heroImg = id => MYSKINS[id] || HERO_IMG[id];
function saveSkins() {
  try { localStorage.setItem(SKIN_KEY, JSON.stringify(MYSKINS)); return true; } catch (e) { return false; }
}
// 흰 배경을 가장자리부터 지우고, 그림만 남게 잘라서 최대 256px로 줄인다
function prepareSkin(file, cutBg) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      const k = Math.min(1, 512 / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height), px = d.data, W = c.width, H = c.height;
      if (cutBg) {
        const bg = i => px[i + 3] > 0 && Math.min(px[i], px[i + 1], px[i + 2]) > 225 && Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]) < 30;
        const seen = new Uint8Array(W * H), q = [];
        for (let x = 0; x < W; x++) q.push(x, (H - 1) * W + x);
        for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
        while (q.length) {
          const p = q.pop();
          if (seen[p]) continue;
          seen[p] = 1;
          if (!bg(p * 4)) continue;
          px[p * 4 + 3] = 0;
          const x = p % W, y = (p - x) / W;
          if (x > 0) q.push(p - 1); if (x < W - 1) q.push(p + 1); if (y > 0) q.push(p - W); if (y < H - 1) q.push(p + W);
        }
        g.putImageData(d, 0, 0);
      }
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return rej(new Error('empty'));
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1, s2 = Math.min(1, 256 / Math.max(cw, ch));
      const o = document.createElement('canvas'); o.width = Math.round(cw * s2); o.height = Math.round(ch * s2);
      o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, o.width, o.height);
      res(o.toDataURL('image/png'));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('load')); };
    im.src = url;
  });
}
const skinInput = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
skinInput.style.display = 'none';
document.body.appendChild(skinInput);
let skinTarget = null;
skinInput.addEventListener('change', async () => {
  const f = skinInput.files[0];
  skinInput.value = '';
  if (!f || !skinTarget) return;
  try {
    const data = await prepareSkin(f, S.skinCutBg !== false);
    const prev = MYSKINS[skinTarget];
    MYSKINS[skinTarget] = data;
    if (!saveSkins()) { if (prev) MYSKINS[skinTarget] = prev; else delete MYSKINS[skinTarget]; toast('저장 공간이 부족해요. 다른 동료의 스킨을 되돌려 보세요'); return; }
    S.skinMade = (S.skinMade || 0) + 1;
    toast(`🖼️ ${HERO[skinTarget].name}의 모습을 바꿨어요!`);
    checkAch(); save();
    if (mode === 'panel') redrawPanel();
  } catch (e) { toast('그림을 읽지 못했어요. 다른 파일을 골라 주세요'); }
});
const THEMES = {
  base: { name: '크림 (기본)', bg: '#fff7ea', pink: '#f7b6c4', yellow: '#fff1b8', green: '#a6dc86', blue: '#9cc6e4', page: '#e9dfd2' },
  sakura: { name: '벚꽃', bg: '#fff0f4', pink: '#f6a4bd', yellow: '#ffe1ea', green: '#f7c2d2', blue: '#d7c4f2', page: '#f5d6df' },
  mint: { name: '민트', bg: '#effaf4', pink: '#b8e8d0', yellow: '#dcf5e6', green: '#9fdcbc', blue: '#a6d8e8', page: '#cfe9dc' },
  sky: { name: '하늘', bg: '#eef6ff', pink: '#c4dcf7', yellow: '#dceaff', green: '#a9d4f5', blue: '#9cc6e4', page: '#cfdff0' },
  lemon: { name: '레몬', bg: '#fffbe3', pink: '#ffe08a', yellow: '#fff3b0', green: '#d9e98a', blue: '#ffd27a', page: '#efe5b6' },
  night: { name: '밤하늘', bg: '#e9e6f7', pink: '#c7b8f0', yellow: '#dcd6f7', green: '#b4c7ef', blue: '#a9b8ee', page: '#4a4870' },
};
function applyTheme() {
  const t = THEMES[(S && S.theme) || 'base'] || THEMES.base, r = document.documentElement.style;
  r.setProperty('--bg', t.bg); r.setProperty('--pink', t.pink); r.setProperty('--yellow', t.yellow);
  r.setProperty('--green', t.green); r.setProperty('--blue', t.blue);
  document.body.style.background = t.page;
}
const accOf = m => (m && m.acc) || '';
const bondPts = id => (S && S.bond && S.bond[id]) || 0;
const bondLv = id => { const p = bondPts(id); return p >= 100 ? 3 : p >= 50 ? 2 : p >= 20 ? 1 : 0; };
const BOND_STEPS = [20, 50, 100];
function heroStats(m) {
  const h = HERO[m.id], L = m.lv - 1, b = 1 + .05 * bondLv(m.id), a = accOf(m);
  return {
    maxHp: Math.round((h.hp + h.g.hp * L) * b * (a === 'ribbon' ? 1.12 : 1)), maxMp: Math.round(h.mp + h.g.mp * L),
    atk: Math.round((h.atk + h.g.atk * L) * b * (a === 'badge' ? 1.1 : 1)) + m.wpn * 3,
    def: Math.round((h.def + h.g.def * L) * b * (a === 'scarf' ? 1.1 : 1)) + m.charm * 2,
    spd: Math.round(h.spd + h.g.spd * L) + (a === 'bell' ? 5 : 0),
  };
}
function newMember(id, lv = 1) {
  const m = { id, lv, exp: 0, wpn: 0, charm: 0, hp: 0, mp: 0 };
  const st = heroStats(m);
  m.hp = st.maxHp; m.mp = st.maxMp;
  return m;
}

/* ---------- 데이터: 아이템 · 적 ---------- */
const ITEMS = {
  herb: { name: '약초', icon: '🌿', desc: 'HP 40 회복', price: 12, hp: 40 },
  bigherb: { name: '큰 약초', icon: '🍀', desc: 'HP 150 회복', price: 45, hp: 150 },
  cure: { name: '만능약', icon: '💊', desc: '독과 잠듦을 낫게 한다 (전투 중)', price: 30, cure: true },
  tea: { name: '보리차', icon: '🍵', desc: '기력(MP) 15 회복', price: 25, mp: 15 },
  onigiri: { name: '주먹밥', icon: '🍙', desc: '쓰러진 동료를 HP 50%로 일으킨다', price: 80, revive: .5 },
  fish: { name: '구운 전갱이', icon: '🐟', desc: 'HP 80 회복 (낚시로 얻음)', hp: 80, shop: false },
  shrimp: { name: '새우튀김', icon: '🍤', desc: '기력 20 회복 (낚시로 얻음)', mp: 20, shop: false },
  tai: { name: '도미 구이', icon: '🐡', desc: 'HP 300 회복 (낚시로 얻음)', hp: 300, shop: false },
};
const RAMEN_PRICE = 20;
const DEX = [
  ['풀숲', ['kimera', 'bee', 'spiky']], ['깊은 숲', ['anoko', 'mush', 'shadow', 'boss1']],
  ['동굴', ['elephant', 'bat', 'rock', 'boss2']], ['바닷가', ['puffer', 'sunfish', 'mermaid', 'siren']],
  ['유적', ['snake', 'rabbit', 'crier', 'sphinx']],
  ['마녀의 숲', ['goblin', 'kendama', 'nightmask', 'witch', 'deka2']],
];
const wpnCost = lv => Math.round(40 * Math.pow(1.9, lv));
const charmCost = lv => Math.round(35 * Math.pow(1.9, lv));
const EQUIP_MAX = 12;
const DECOR = [
  { id: 'flower', name: '해바라기 화분', icon: '🌻', price: 150, x: 2, y: 5 },
  { id: 'plant', name: '관엽 식물', icon: '🪴', price: 300, x: 5, y: 5 },
  { id: 'post', name: '우체통', icon: '📮', price: 600, x: 6, y: 4 },
  { id: 'flag', name: '잉어 깃발', icon: '🎏', price: 1000, x: 1, y: 3 },
  { id: 'bench', name: '나무 벤치', icon: '🪑', price: 1800, x: 2, y: 6 },
  { id: 'lantern', name: '종이 등롱', icon: '🏮', price: 3000, x: 6, y: 2 },
  { id: 'tent', name: '캠핑 텐트', icon: '⛺', price: 5000, x: 6, y: 6 },
  { id: 'fountain', name: '작은 분수', icon: '⛲', price: 9000, x: 3, y: 7 },
];
const GIFT_PRICE = 100;
const GIFT_LINES = {
  chiikawa: ['…!! (반짝반짝)', '와…! 고마워…!', '(냠냠… 행복)'],
  hachiware: ['와~ 맛있겠다! 고마워!', '같이 먹자!', '역시 간식은 최고야~'],
  usagi: ['야하!', '우라!', '후루루루~'],
  momonga: ['흥, 이 정도로 넘어갈 줄 알고? …맛있다!', '더 줘!', '칭찬도 같이 해 줘!'],
  kuri: ['프하ー! 이거 안주로 딱이네!', '고맙다, 꼬마들!', '음~ 좋은 맛이야.'],
  shisa: ['우와, 감사합니다! 열심히 할게요!', '마스터한테 자랑해야지!', '맛있어요~!'],
  rakko: ['…고맙다.', '…나쁘지 않군.', '(조용히 먹는다)'],
  furuhon: ['아… 감사해요. 책 읽으면서 먹을게요.', '이건 귀한 간식이네요…!', '고마워요…!'],
  pajama: ['우와와ー!!', '와와와!', '우와와와~♪'],
  pochette: ['감사합니다! 포셰트에 넣어 둘게요!', '이렇게 귀여운 간식을…!', '든든하네요!'],
};
const RECIPES = [
  { id: 'omu', name: '오므라이스', icon: '🍳', need: { fish: 1 }, coin: 200, battles: 3, desc: '공격력 +20%' },
  { id: 'tendon', name: '텐동', icon: '🍚', need: { shrimp: 2 }, coin: 100, battles: 3, desc: '받는 피해 -15%' },
  { id: 'crepe', name: '크레이프', icon: '🥞', need: {}, coin: 500, battles: 3, desc: '전투 시작 때 기력 가득' },
  { id: 'tairamen', name: '도미 라멘', icon: '🍜', need: { tai: 1, fish: 1 }, coin: 0, battles: 5, desc: '경험치 ×1.5' },
  { id: 'pudding', name: '거대 푸딩', icon: '🍮', need: { fish: 1, shrimp: 1 }, coin: 1500, battles: 5, desc: '보수 ×1.5' },
];
const mealOn = id => S.meal && S.meal.id === id && S.meal.left > 0;
const cozyMult = () => 1 + .03 * DECOR.filter(d => S.decor[d.id]).length;
const TRAVEL = {
  town: ['마을', 12, 9], field: ['풀숲', 1, 10], forest: ['깊은 숲', 1, 12], cave: ['어두운 동굴', 1, 17],
  beach: ['바닷가', 12, 1], ruins: ['수수께끼의 유적', 1, 10], witch: ['마녀의 숲', 14, 1],
};
const dexCount = () => Object.keys(S.dex).filter(id => DEX.some(([, ids]) => ids.includes(id))).length;
const dexTotal = () => DEX.reduce((a, [, ids]) => a + ids.length, 0);
const killTotal = () => Object.values(S.dex).reduce((a, n) => a + n, 0);
const maxLv = () => Math.max(...S.party.map(m => m.lv));
const ACH = [
  { id: 'kill1', name: '첫 토벌', desc: '몬스터를 1마리 토벌', goal: 1, now: killTotal, coin: 50 },
  { id: 'kill100', name: '토벌 베테랑', desc: '몬스터를 100마리 토벌', goal: 100, now: killTotal, coin: 1000 },
  { id: 'kill500', name: '토벌의 달인', desc: '몬스터를 500마리 토벌', goal: 500, now: killTotal, coin: 5000 },
  { id: 'weed30', name: '풀뽑기 장인', desc: '풀을 30개 뽑기', goal: 30, now: () => S.weedTotal, coin: 300 },
  { id: 'fish10', name: '낚시 입문', desc: '낚시로 10번 낚기', goal: 10, now: () => S.fished, coin: 300 },
  { id: 'fish50', name: '바다의 친구', desc: '낚시로 50번 낚기', goal: 50, now: () => S.fished, coin: 1500, item: ['tai', 3] },
  { id: 'dexHalf', name: '도감 절반', desc: '도감의 절반을 채우기', goal: 12, now: dexCount, coin: 1000 },
  { id: 'dexAll', name: '도감 완성', desc: '도감을 모두 채우기', goal: 24, now: dexCount, coin: 8000, item: ['onigiri', 5] },
  { id: 'friends', name: '모두 친구', desc: '동료 10명을 모두 모으기', goal: 10, now: () => S.party.length, coin: 3000 },
  { id: 'lv20', name: '든든한 토벌자', desc: '동료 한 명이 Lv.20 달성', goal: 20, now: maxLv, coin: 1000 },
  { id: 'lv40', name: '전설의 토벌자', desc: '동료 한 명이 Lv.40 달성', goal: 40, now: maxLv, coin: 6000 },
  { id: 'wpn', name: '최강 무기', desc: '무기를 한 번 MAX까지 강화', goal: EQUIP_MAX, now: () => Math.max(...S.party.map(m => m.wpn)), coin: 3000 },
  { id: 'decor4', name: '아늑한 집', desc: '가구를 4개 들여놓기', goal: 4, now: () => Object.keys(S.decor).length, coin: 1000 },
  { id: 'decorAll', name: '꿈의 집', desc: '가구를 모두 들여놓기', goal: 8, now: () => Object.keys(S.decor).length, coin: 6000 },
  { id: 'cook5', name: '요리사 치이카와', desc: '요리를 5번 만들기', goal: 5, now: () => S.cooked, coin: 800 },
  { id: 'awaken', name: '각성', desc: '동료 한 명이 Lv.25가 되어 각성 스킬 배우기', goal: AWAKEN_LV, now: maxLv, coin: 2000 },
  { id: 'arena5', name: '재대결 챔피언', desc: '보스 재대결에서 5번 이기기', goal: 5, now: () => S.arenaWins, coin: 5000 },
  { id: 'bond3', name: '단짝 친구', desc: '동료 한 명과 친밀도 ♥3', goal: 3, now: () => Math.max(...S.party.map(m => bondLv(m.id))), coin: 3000 },
  { id: 'rq10', name: '성실한 일꾼', desc: '오늘의 의뢰를 10번 완료', goal: 10, now: () => S.rqDone || 0, coin: 4000 },
  { id: 'streak7', name: '꾸준함', desc: '7일 연속 출석', goal: 7, now: () => S.streak || 0, coin: 2000 },
  { id: 'chest', name: '보물 사냥꾼', desc: '보물상자를 모두 열기', goal: 14, now: () => Object.keys(S.chests).length, coin: 5000 },
  { id: 'wave10', name: '랭킹전 도전자', desc: '랭킹전 10웨이브 돌파', goal: 10, now: () => S.bestWave, coin: 3000 },
  { id: 'wave25', name: '랭킹전 챔피언', desc: '랭킹전 25웨이브 돌파', goal: 25, now: () => S.bestWave, coin: 10000 },
  { id: 'shiny1', name: '반짝반짝', desc: '반짝 몬스터를 처음 토벌', goal: 1, now: () => Object.values(S.shiny).reduce((a, n) => a + n, 0), coin: 1000 },
  { id: 'shiny10', name: '반짝 수집가', desc: '반짝 몬스터를 10마리 토벌', goal: 10, now: () => Object.values(S.shiny).reduce((a, n) => a + n, 0), coin: 6000 },
  { id: 'fashion', name: '나만의 모습', desc: '내 그림으로 스킨 만들기', goal: 1, now: () => S.skinMade || 0, coin: 1000 },
  { id: 'photo', name: '찰칵!', desc: '사진 찍기', goal: 1, now: () => S.photos || 0, coin: 300 },
  { id: 'rank1', name: '토벌 1급', desc: '토벌 1급 시험에 합격', goal: 1, now: () => S.quest >= 11 ? 1 : 0, coin: 10000 },
];
function checkAch() {
  const fresh = ACH.filter(a => !S.achSeen[a.id] && a.now() >= a.goal);
  fresh.forEach(a => S.achSeen[a.id] = true);
  if (fresh.length) setTimeout(() => toast(`🏆 업적 달성: ${fresh[0].name}${fresh.length > 1 ? ` 외 ${fresh.length - 1}개` : ''}<br><small>메뉴 → 업적에서 보상 받기</small>`), 300);
}

const EN = {
  kimera: { n: '작은 키메라', img: 'mon_pink', hp: 18, atk: 7, def: 2, spd: 5, exp: 6, coin: 5 },
  bee: { n: '수상한 벌', img: 'mon_bee', hp: 15, atk: 8, def: 2, spd: 10, exp: 7, coin: 6 , status: { kind: 'poison', p: .3 } },
  spiky: { n: '가면 키메라', img: 'mon_mask', hp: 16, atk: 9, def: 2, spd: 8, exp: 8, coin: 7 },
  mush: { n: '산할멈', img: 'mon_yamanba', hp: 45, atk: 13, def: 6, spd: 6, exp: 16, coin: 12 , status: { kind: 'sleep', p: .25 } },
  anoko: { n: '하얀 키메라', img: 'mon_anoko', hp: 55, atk: 15, def: 7, spd: 7, exp: 18, coin: 13 },
  shadow: { n: '큰 새', img: 'mon_bird', w: 1.5, hp: 40, atk: 17, def: 5, spd: 10, exp: 20, coin: 15 },
  bat: { n: '외눈 촉수', img: 'mon_eyebug', hp: 70, atk: 22, def: 8, spd: 14, exp: 30, coin: 22 , status: { kind: 'poison', p: .3 } },
  rock: { n: '검은 유성', img: 'mon_star', hp: 120, atk: 20, def: 16, spd: 4, exp: 34, coin: 25 },
  elephant: { n: '악몽 코끼리', img: 'mon_elephant', hp: 95, atk: 25, def: 10, spd: 9, exp: 36, coin: 28 },
  boss1: { n: '숲의 주인', img: 'mon_pond', hp: 380, atk: 24, def: 9, spd: 7, exp: 150, coin: 200, boss: true, aoe: '고구마 던지기' },
  boss2: { n: '크고 강한 녀석', img: 'mon_deka', hp: 1100, atk: 34, def: 14, spd: 9, exp: 500, coin: 600, boss: true, aoe: '땅 울리기', twice: true },
  puffer: { n: '부풀 복어', img: 'mon_puffer', hp: 160, atk: 40, def: 18, spd: 10, exp: 70, coin: 45 },
  sunfish: { n: '개복치', img: 'mon_sunfish', hp: 220, atk: 36, def: 22, spd: 6, exp: 80, coin: 50 },
  mermaid: { n: '꼬마 인어', img: 'mon_mermaid', hp: 130, atk: 44, def: 14, spd: 18, exp: 75, coin: 48 , status: { kind: 'sleep', p: .3 } },
  siren: { n: '세이렌', img: 'mon_siren', hp: 2600, atk: 46, def: 20, spd: 14, exp: 900, coin: 1200, boss: true, aoe: '세이렌의 노래', aoeStatus: { kind: 'sleep', p: .35 } },
  snake: { n: '뱀 석상', img: 'mon_snake', hp: 300, atk: 50, def: 30, spd: 8, exp: 120, coin: 70 , status: { kind: 'poison', p: .35 } },
  rabbit: { n: '의태 토끼', img: 'mon_rabbit', hp: 240, atk: 56, def: 20, spd: 20, exp: 130, coin: 75 },
  crier: { n: '울보 섬주민', img: 'mon_crier', hp: 280, atk: 52, def: 24, spd: 12, exp: 125, coin: 72 },
  sphinx: { n: '스핑크스', img: 'mon_sphinx', hp: 4500, atk: 58, def: 26, spd: 16, exp: 2000, coin: 2500, boss: true, aoe: '수수께끼 광선', twice: true },
  goblin: { n: '고블린 형제', img: 'mon_goblin', hp: 380, atk: 66, def: 30, spd: 14, exp: 180, coin: 95 },
  kendama: { n: '켄다마 유령', img: 'mon_kendama', hp: 320, atk: 72, def: 26, spd: 22, exp: 190, coin: 100 , status: { kind: 'sleep', p: .3 } },
  nightmask: { n: '밤의 가면 키메라', img: 'mon_mask', filter: 'hue-rotate(210deg) brightness(.85)', hp: 350, atk: 70, def: 28, spd: 18, exp: 185, coin: 98 },
  witch: { n: '숲의 마녀', img: 'mon_witch', filter: 'drop-shadow(0 0 2px #fff) drop-shadow(0 0 10px #c9a8ff)', hp: 7000, atk: 74, def: 32, spd: 18, exp: 4000, coin: 5000, boss: true, aoe: '저주의 주문', twice: true, aoeStatus: { kind: 'poison', p: .5 } },
  deka2: { n: '진짜 크고 강한 녀석', img: 'mon_deka2', hp: 12000, atk: 88, def: 38, spd: 20, exp: 8000, coin: 10000, boss: true, aoe: '대지 가르기', twice: true },
  rakko: { n: '랏코', img: 'npc_rakko', hp: 1400, atk: 36, def: 15, spd: 16, exp: 300, coin: 0, boss: true, aoe: '랭커의 일격' },
};
loadImg('boss1', 'img/mon_pond.png');
loadImg('boss2', 'img/mon_deka.png');
loadImg('siren', 'img/mon_siren.png');
loadImg('sphinx', 'img/mon_sphinx.png');
loadImg('witch', 'img/mon_witch.png');
loadImg('deka2', 'img/mon_deka2.png');
const DAY_LEN = 480;
const OUTDOOR = new Set(['town', 'field', 'forest', 'beach', 'ruins', 'witch']);
function dayPhase() {
  const t = ((S ? S.playTime : 0) % DAY_LEN) / DAY_LEN;
  return t < .45 ? 'day' : t < .55 ? 'dusk' : t < .95 ? 'night' : 'dawn';
}
const isNight = () => dayPhase() === 'night';
const PHASE_ICON = { day: '☀️', dusk: '🌇', night: '🌙', dawn: '🌅' };
const SHINY_FILTER = 'hue-rotate(150deg) saturate(1.6) brightness(1.08) drop-shadow(0 0 6px #ffe27a)';
const enemyArtOf = e => enemyArt(e.def, e.shiny);
const enemyArt = (d, shiny) => {
  const f = shiny ? SHINY_FILTER : d.filter;
  return `<img src="img/${d.img}.png" alt=""${f ? ` style="filter:${f}"` : ''}${shiny ? ' class="shiny"' : ''}>`;
};

/* ---------- 맵 ---------- */
const T = 40;
const THEME = {
  town: { grass: '#cdeeb0', dark: '#a9d68e', path: '#f2e4c0', crown: '#8fd07a', crown2: '#b9e6a6', bg: '#8fc27a', sky: ['#bfe6ff', '#eef9ff'], ground: '#a3d983' },
  field: { grass: '#c2e8a2', dark: '#9fd283', path: '#f0dfb4', crown: '#7cc46c', crown2: '#a7dc96', bg: '#7fb86c', sky: ['#bfe6ff', '#eef9ff'], ground: '#a3d983' },
  forest: { grass: '#a8d692', dark: '#86c070', path: '#e6d6a8', crown: '#5fae68', crown2: '#86c98a', bg: '#4f8a55', sky: ['#a9dcc2', '#e3f6ea'], ground: '#73ad63' },
  beach: { grass: '#f6e7bb', dark: '#dcc68c', path: '#fff4da', crown: '#7cc46c', crown2: '#a7dc96', bg: '#8fd3f0', sky: ['#9fd6f4', '#ecf9ff'], ground: '#f2dfa8' },
  night: { grass: '#5d7d6b', dark: '#466352', path: '#8f8aa8', crown: '#3d6a54', crown2: '#5f9073', bg: '#25303a', sky: ['#2e4069', '#51628f'], ground: '#3e5d4c' },
  ruins: { grass: '#ead5a6', dark: '#c9ad78', path: '#f7e8c8', crown: '#9cbf6a', crown2: '#c4dc96', bg: '#b8945e', sky: ['#f2d8a6', '#fff3dc'], ground: '#cfab70' },
  cave: { floor: '#aaa2b9', dark: '#958da6', wall: '#5f5872', wallTop: '#7d7592', bg: '#3d3849', sky: ['#5c5672', '#8e87a6'], ground: '#6e667b' },
};
const SOLID = new Set(['T', '~', '#', 'r', 'p']);

const grid = (w, h, ch) => Array.from({ length: h }, () => Array(w).fill(ch));
function rect(g, x, y, w, h, ch) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = ch; }
function border(g, ch) { const h = g.length, w = g[0].length; for (let i = 0; i < w; i++) { g[0][i] = ch; g[h - 1][i] = ch; } for (let j = 0; j < h; j++) { g[j][0] = ch; g[j][w - 1] = ch; } }
function hl(g, x1, x2, y, ch) { for (let i = Math.min(x1, x2); i <= Math.max(x1, x2); i++) g[y][i] = ch; }
function vl(g, x, y1, y2, ch) { for (let j = Math.min(y1, y2); j <= Math.max(y1, y2); j++) g[j][x] = ch; }
function nearPath(g, x, y) {
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (g[y + j] && g[y + j][x + i] === '=') return true;
  return false;
}
function blobs(g, r, ch, n, rad, on) {
  const h = g.length, w = g[0].length;
  for (let k = 0; k < n; k++) {
    const cx = 2 + r() * (w - 4), cy = 2 + r() * (h - 4), rr = rad * (0.7 + r() * 0.6);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      if (g[j][i] === on && ((i - cx) ** 2 + ((j - cy) * 1.3) ** 2) < rr * rr) g[j][i] = ch;
    }
  }
}
function scatter(g, r, ch, prob, cond) {
  for (let j = 1; j < g.length - 1; j++) for (let i = 1; i < g[0].length - 1; i++) if (cond(i, j) && r() < prob) g[j][i] = ch;
}

const CHEST_LOOT = {
  town: [{ acc: 'charm2' }],
  field: [{ acc: 'ribbon' }, { coin: 150, item: ['herb', 3] }],
  forest: [{ acc: 'clover' }, { coin: 400, item: ['tea', 3] }],
  cave: [{ acc: 'bell' }, { acc: 'scarf' }, { coin: 800, item: ['onigiri', 2] }],
  beach: [{ acc: 'shell' }, { coin: 1500, item: ['cure', 3] }],
  ruins: [{ acc: 'badge' }, { coin: 2500, item: ['bigherb', 4] }],
  witch: [{ acc: 'star' }, { coin: 4000, item: ['onigiri', 4] }],
};
function placeChests(M) {
  const fixed = { cave: [[5, 5], [17, 15], [24, 10]], town: [[1, 12]] };
  for (const m of Object.values(M)) {
    const n = (CHEST_LOOT[m.id] || []).length;
    if (!n) { m.chests = []; continue; }
    if (fixed[m.id]) { m.chests = fixed[m.id].map(([x, y], i) => ({ x, y, key: `${m.id}:${i}` })); continue; }
    const r = mulberry(m.w * 7 + m.h * 13), cand = [];
    const busy = (x, y) => m.exits.some(e => Math.abs(e.x - x) + Math.abs(e.y - y) < 4) || m.npcs.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < 2) ||
      m.bosses.some(b => Math.abs(b.x - x) + Math.abs(b.y - y) < 3) || (m.weeds || []).some(w => w.x === x && w.y === y);
    for (let y = 2; y < m.h - 2; y++) for (let x = 2; x < m.w - 2; x++) {
      if (!['.', ',', 'f'].includes(m.g[y][x]) || busy(x, y)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => m.g[y + b][x + a] === '=')) cand.push([x, y]);
    }
    m.chests = [];
    while (m.chests.length < n && cand.length) {
      const [x, y] = cand.splice(Math.floor(r() * cand.length), 1)[0];
      if (m.chests.some(c => Math.abs(c.x - x) + Math.abs(c.y - y) < 8)) continue;
      m.g[y][x] = '.';
      m.chests.push({ x, y, key: `${m.id}:${m.chests.length}` });
    }
  }
}
function buildMaps() {
  const M = {};
  { // 마을
    const w = 24, h = 17, g = grid(w, h, '.'), r = mulberry(11);
    border(g, 'T');
    hl(g, 1, 23, 9, '=');
    vl(g, 4, 5, 8, '='); vl(g, 8, 5, 8, '='); vl(g, 13, 5, 8, '='); vl(g, 19, 5, 8, '=');
    rect(g, 4, 12, 5, 3, '~');
    [[11, 12], [13, 14], [20, 14], [21, 11], [2, 14], [14, 15], [1, 11], [22, 15]].forEach(([x, y]) => g[y][x] = 'T');
    vl(g, 12, 10, 16, '=');
    scatter(g, r, 'f', .07, (x, y) => g[y][x] === '.' && !nearPath(g, x, y) && y > 4);
    M.town = {
      id: 'town', name: '마을', theme: 'town', w, h, g,
      buildings: [
        { x: 2, y: 2, w: 4, h: 3, kind: 'home', label: '치이카와네 집', roof: '#f4a6b8' },
        { x: 7, y: 3, w: 3, h: 2, kind: 'board', label: '노동 게시판' },
        { x: 11, y: 2, w: 5, h: 3, kind: 'shop', label: '도구점', roof: '#8fc1e3' },
        { x: 17, y: 2, w: 5, h: 3, kind: 'ramen', label: '라멘', roof: '#f2b45a' },
      ],
      npcs: [
        { id: 'armor', x: 10, y: 5, img: 'armor' },
        { id: 'kuri', x: 21, y: 6, img: 'kuri' },
        { id: 'shisa', x: 18, y: 5, img: 'shisa' },
        { id: 'armor2', x: 14, y: 5, img: 'armor2' },
        { id: 'rakko', x: 16, y: 12, img: 'rakko' },
        { id: 'momonga', x: 10, y: 13, img: 'momonga' },
        { id: 'furuhon', x: 2, y: 10, img: 'furuhon' },
      ],
      exits: [
        { x: 23, y: 9, to: 'field', tx: 1, ty: 10, label: '풀숲 ▶' },
        { x: 12, y: 16, to: 'beach', tx: 12, ty: 1, label: '▼ 바닷가', need: 6, gate: '바닷가는 토벌 5급 이상만 갈 수 있대. 노동 게시판의 특별 의뢰를 기다려 보자.' },
      ],
    };
  }
  { // 풀숲
    const w = 32, h = 20, g = grid(w, h, '.'), r = mulberry(22);
    border(g, 'T');
    hl(g, 0, 12, 10, '='); vl(g, 12, 6, 10, '='); hl(g, 12, 22, 6, '='); vl(g, 22, 6, 12, '='); hl(g, 22, 31, 12, '=');
    rect(g, 3, 3, 5, 3, '~');
    blobs(g, r, ',', 16, 2.6, '.');
    scatter(g, r, 'T', .07, (x, y) => (g[y][x] === '.' || g[y][x] === ',') && !nearPath(g, x, y));
    scatter(g, r, 'f', .05, (x, y) => g[y][x] === '.');
    g[4][17] = '.'; g[5][17] = '.';
    const cand = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if ((g[y][x] === '.' || g[y][x] === ',' || g[y][x] === 'f') && !(x === 17 && y < 6) &&
        [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b][x + a] === '=')) cand.push([x, y]);
    }
    const weeds = [];
    while (weeds.length < 10 && cand.length) {
      const [x, y] = cand.splice(Math.floor(r() * cand.length), 1)[0];
      if (x < 3) continue;
      g[y][x] = '.';
      weeds.push({ x, y });
    }
    M.field = {
      id: 'field', name: '풀숲', theme: 'field', w, h, g, weeds,
      enc: { rate: .1, on: ',', list: ['kimera', 'bee', 'spiky'], max: 2 },
      npcs: [{ id: 'usagi', x: 17, y: 4, img: 'usagi' }],
      exits: [
        { x: 0, y: 10, to: 'town', tx: 22, ty: 9, label: '◀ 마을' },
        { x: 31, y: 12, to: 'forest', tx: 1, ty: 12, label: '숲 ▶', need: 3, gate: '숲은 위험하대… 노동 게시판에서 토벌 의뢰를 받고 나서 가자!' },
      ],
    };
  }
  { // 깊은 숲
    const w = 32, h = 24, g = grid(w, h, '.'), r = mulberry(33);
    border(g, 'T');
    hl(g, 0, 8, 12, '='); vl(g, 8, 4, 19, '='); hl(g, 8, 26, 4, '='); hl(g, 8, 31, 19, '=');
    blobs(g, r, ',', 22, 2.8, '.');
    scatter(g, r, 'T', .2, (x, y) => (g[y][x] === '.' || g[y][x] === ',') && !nearPath(g, x, y));
    rect(g, 25, 2, 5, 5, '.');
    scatter(g, r, 'f', .04, (x, y) => g[y][x] === '.');
    M.forest = {
      id: 'forest', name: '깊은 숲', theme: 'forest', w, h, g,
      enc: { rate: .12, on: ',', list: ['mush', 'anoko', 'shadow'], max: 3 },
      npcs: [],
      boss: { id: 'boss1', x: 27, y: 4, flag: 'boss1', need: 3, img: 'boss1' },
      exits: [
        { x: 0, y: 12, to: 'field', tx: 30, ty: 12, label: '◀ 풀숲' },
        { x: 31, y: 19, to: 'cave', tx: 1, ty: 17, label: '동굴 ▶', need: 4, gate: '동굴은 토벌 자격 시험 때 가는 곳이래. 지금은 돌아가자.' },
      ],
    };
  }
  { // 동굴
    const w = 28, h = 22, g = grid(w, h, '#');
    rect(g, 0, 17, 11, 2, '_'); rect(g, 9, 9, 2, 10, '_'); rect(g, 9, 9, 12, 2, '_');
    rect(g, 19, 3, 2, 8, '_'); rect(g, 12, 1, 9, 4, '_');
    rect(g, 3, 3, 5, 5, '_'); rect(g, 5, 8, 2, 9, '_');
    rect(g, 14, 13, 8, 5, '_'); rect(g, 11, 15, 3, 2, '_');
    rect(g, 22, 6, 4, 8, '_'); rect(g, 21, 7, 1, 2, '_');
    [[4, 4], [7, 6], [15, 14], [20, 16], [24, 7], [23, 12], [13, 1]].forEach(([x, y]) => g[y][x] = 'r');
    M.cave = {
      id: 'cave', name: '어두운 동굴', theme: 'cave', w, h, g,
      enc: { rate: .085, on: '_', list: ['bat', 'rock', 'elephant'], max: 3 },
      npcs: [],
      boss: { id: 'boss2', x: 16, y: 2, flag: 'boss2', need: 4, img: 'boss2' },
      exits: [
        { x: 0, y: 17, to: 'forest', tx: 30, ty: 19, label: '◀ 숲' },
        { x: 0, y: 18, to: 'forest', tx: 30, ty: 19 },
      ],
    };
  }
  { // 바닷가
    const w = 30, h = 20, g = grid(w, h, '.'), r = mulberry(44);
    border(g, 'T');
    rect(g, 1, 14, w - 2, 5, '~'); hl(g, 0, w - 1, 19, '~');
    vl(g, 12, 0, 8, '='); hl(g, 12, 25, 8, '='); vl(g, 22, 4, 8, '='); hl(g, 22, 29, 4, '=');
    blobs(g, r, ',', 14, 2.4, '.');
    scatter(g, r, 'r', .04, (x, y) => (g[y][x] === '.' || g[y][x] === ',') && !nearPath(g, x, y) && y < 13);
    scatter(g, r, 'T', .03, (x, y) => g[y][x] === '.' && !nearPath(g, x, y) && y < 12);
    rect(g, 25, 6, 4, 5, '.'); g[6][16] = '.'; g[7][16] = '.';
    M.beach = {
      id: 'beach', name: '바닷가', theme: 'beach', w, h, g,
      enc: { rate: .11, on: ',', list: ['puffer', 'sunfish', 'mermaid'], max: 3 },
      npcs: [{ id: 'pajama', x: 16, y: 6, img: 'pajama' }],
      boss: { id: 'siren', x: 26, y: 8, flag: 'siren', need: 6, img: 'siren' },
      exits: [
        { x: 12, y: 0, to: 'town', tx: 12, ty: 15, label: '▲ 마을' },
        { x: 29, y: 4, to: 'ruins', tx: 1, ty: 10, label: '유적 ▶', need: 7, gate: '저 너머는 수수께끼의 유적… 세이렌을 토벌하고 게시판에 보고한 뒤에 가자.' },
      ],
    };
  }
  { // 수수께끼의 유적
    const w = 30, h = 22, g = grid(w, h, '.'), r = mulberry(55);
    border(g, 'p');
    hl(g, 0, 14, 10, '='); vl(g, 14, 3, 17, '='); hl(g, 14, 24, 3, '='); hl(g, 5, 25, 17, '='); vl(g, 5, 10, 21, '=');
    blobs(g, r, ',', 18, 2.6, '.');
    scatter(g, r, 'p', .08, (x, y) => (g[y][x] === '.' || g[y][x] === ',') && !nearPath(g, x, y));
    scatter(g, r, 'r', .03, (x, y) => g[y][x] === '.' && !nearPath(g, x, y));
    rect(g, 23, 1, 6, 5, '.'); g[11][15] = '.'; g[11][13] = '.'; g[12][13] = '.';
    M.ruins = {
      id: 'ruins', name: '수수께끼의 유적', theme: 'ruins', w, h, g,
      enc: { rate: .12, on: ',', list: ['snake', 'rabbit', 'crier'], max: 3 },
      npcs: [{ id: 'pochette', x: 15, y: 11, img: 'pochette' }],
      boss: { id: 'sphinx', x: 26, y: 3, flag: 'sphinx', need: 7, img: 'sphinx' },
      exits: [
        { x: 0, y: 10, to: 'beach', tx: 28, ty: 4, label: '◀ 바닷가' },
        { x: 5, y: 21, to: 'witch', tx: 14, ty: 1, label: '▼ 마녀의 숲', need: 9, gate: '이 아래는 어두운 「마녀의 숲」… 게시판의 특별 의뢰를 받고 나서 가자.' },
      ],
    };
  }
  { // 마녀의 숲
    const w = 30, h = 24, g = grid(w, h, '.'), r = mulberry(66);
    border(g, 'T');
    vl(g, 14, 0, 13, '='); hl(g, 4, 24, 8, '='); vl(g, 4, 8, 20, '='); vl(g, 24, 8, 20, '='); hl(g, 4, 26, 20, '=');
    blobs(g, r, ',', 22, 2.8, '.');
    scatter(g, r, 'T', .2, (x, y) => (g[y][x] === '.' || g[y][x] === ',') && !nearPath(g, x, y));
    rect(g, 11, 12, 7, 5, '.'); rect(g, 25, 18, 4, 5, '.');
    scatter(g, r, 'f', .03, (x, y) => g[y][x] === '.');
    M.witch = {
      id: 'witch', name: '마녀의 숲', theme: 'night', w, h, g,
      enc: { rate: .12, on: ',', list: ['goblin', 'kendama', 'nightmask'], max: 3 },
      npcs: [],
      bosses: [
        { id: 'witch', x: 14, y: 14, flag: 'witch', need: 9, img: 'witch' },
        { id: 'deka2', x: 27, y: 20, flag: 'deka2', need: 10, img: 'deka2' },
      ],
      exits: [{ x: 14, y: 0, to: 'ruins', tx: 5, ty: 20, label: '▲ 유적' }],
    };
  }
  for (const m of Object.values(M)) m.bosses = m.bosses || (m.boss ? [m.boss] : []);
  placeChests(M);
  return M;
}
const MAPS = buildMaps();

/* ---------- 상태 ---------- */
const SAVE_KEY = 'chiikawa-rpg-save-v1';
function freshState() {
  return {
    map: 'town', x: 4, y: 5, dir: 'down',
    coins: 30,
    party: [newMember('chiikawa'), newMember('hachiware')],
    active: ['chiikawa', 'hachiware'],
    items: { herb: 3, bigherb: 0, tea: 1, onigiri: 0, cure: 2, fish: 0, shrimp: 0, tai: 0 },
    fished: 0, fishTip: false,
    quest: 0, weeds: 0, kills: 0, repeat: false,
    flags: { usagi: false, boss1: false, boss2: false, momonga: false, kuri: false, shisa: false, rakko: false, siren: false, sphinx: false, witch: false, deka2: false, furuhon: false, pajama: false, pochette: false },
    dex: {}, autoBattle: false, speed: 1, sound: true,
    visited: { town: true }, decor: {}, ach: {}, achSeen: {}, weedTotal: 0, meal: null, cooked: 0, arenaWins: 0,
    bond: {}, chests: {}, accs: {}, shiny: {}, minimap: true, bgm: true, skinCutBg: true, skinMade: 0, theme: 'base', photos: 0, bestWave: 0, challRuns: 0, rq: null, rqDone: 0, lastLogin: '', streak: 0, gifts: 0,
    steps: 0, playTime: 0,
  };
}
let S = null;
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw), f = freshState();
    if (d.visited) d.visited = Object.assign({ town: true }, d.visited, { [d.map]: true });
    if (!d.active) d.active = d.party.slice(0, PARTY_MAX).map(m => m.id);
    return Object.assign(f, d, { flags: Object.assign(f.flags, d.flags), items: Object.assign(f.items, d.items) });
  } catch (e) { return null; }
}

/* ---------- 런타임 ---------- */
const cv = $('#map'), ctx = cv.getContext('2d');
const appEl = $('#app');
let VW = 0, VH = 0, DPR = 1;
let mode = 'title';
const held = [];
const rt = { moving: false, t: 0, chain: [], prev: [], pulled: new Set(), encSafe: 4, time: 0 };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const MOVE_TIME = 0.16;
let map = null;

function resize() {
  const r = appEl.getBoundingClientRect();
  DPR = window.devicePixelRatio || 1;
  VW = r.width; VH = r.height;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
}
window.addEventListener('resize', resize);

/* ---------- 맵 그리기 ---------- */
function drawTile(g, ch, x, y, th, r) {
  const X = x * T, Y = y * T;
  if (ch === '#') {
    g.fillStyle = th.wall; g.fillRect(X, Y, T, T);
    g.fillStyle = th.wallTop; g.fillRect(X, Y, T, T * .72);
    g.fillStyle = 'rgba(255,255,255,.08)';
    g.beginPath(); g.arc(X + T * r(), Y + T * .35 * r() + 4, 4 + r() * 4, 0, 7); g.fill();
    return;
  }
  g.fillStyle = th.floor || th.grass; g.fillRect(X, Y, T, T);
  if (r() < .35) {
    g.strokeStyle = th.dark; g.lineWidth = 2; g.lineCap = 'round';
    const tx = X + 6 + r() * (T - 12), ty = Y + 8 + r() * (T - 14);
    g.beginPath(); g.moveTo(tx - 3, ty - 4); g.lineTo(tx, ty); g.lineTo(tx + 3, ty - 4); g.stroke();
  }
  g.lineWidth = 2.5; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round';
  switch (ch) {
    case '=':
      g.fillStyle = th.path; g.beginPath(); g.roundRect(X - 1, Y - 1, T + 2, T + 2, 6); g.fill();
      g.fillStyle = 'rgba(160,130,90,.25)';
      for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(X + r() * T, Y + r() * T, 1.6, 0, 7); g.fill(); }
      break;
    case ',':
      for (let k = 0; k < 3; k++) {
        const bx = X + 8 + k * 11 + r() * 3, by = Y + T - 6 - (k % 2) * 12;
        g.fillStyle = th.dark;
        g.beginPath(); g.moveTo(bx - 7, by); g.lineTo(bx - 4, by - 14); g.lineTo(bx - 1, by - 5); g.lineTo(bx + 2, by - 16); g.lineTo(bx + 4, by - 5); g.lineTo(bx + 7, by - 12); g.lineTo(bx + 8, by); g.closePath();
        g.fill(); g.lineWidth = 1.6; g.stroke();
      }
      break;
    case '~':
      g.fillStyle = '#9fd6f4'; g.fillRect(X, Y, T, T);
      g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(X + 6, Y + 14); g.quadraticCurveTo(X + 12, Y + 10, X + 18, Y + 14); g.stroke();
      g.beginPath(); g.moveTo(X + 20, Y + 28); g.quadraticCurveTo(X + 26, Y + 24, X + 32, Y + 28); g.stroke();
      break;
    case 'f':
      for (let k = 0; k < 2; k++) {
        const fx = X + 8 + r() * (T - 16), fy = Y + 8 + r() * (T - 16);
        g.fillStyle = pick(['#ffb3c6', '#fff3a0', '#ffffff', '#c9b6ff']);
        for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(fx + Math.cos(p * 1.256) * 3.5, fy + Math.sin(p * 1.256) * 3.5, 2.8, 0, 7); g.fill(); }
        g.fillStyle = '#f2b33d'; g.beginPath(); g.arc(fx, fy, 2, 0, 7); g.fill();
      }
      break;
    case 'p':
      g.fillStyle = '#e3d3ad';
      g.beginPath(); g.roundRect(X + T * .24, Y + T * .18, T * .52, T * .74, 3); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(X + T * .14, Y + T * .06, T * .72, T * .16, 3); g.fill(); g.stroke();
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(90,70,40,.45)';
      g.beginPath(); g.moveTo(X + T * .4, Y + T * .26); g.lineTo(X + T * .4, Y + T * .86); g.moveTo(X + T * .6, Y + T * .26); g.lineTo(X + T * .6, Y + T * .86); g.stroke();
      break;
    case 'r':
      g.fillStyle = '#b9b3c4'; g.beginPath(); g.ellipse(X + T / 2, Y + T * .6, T * .4, T * .32, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(X + T * .4, Y + T * .48, 5, 3, -.4, 0, 7); g.fill();
      break;
    case 'T':
      g.fillStyle = '#a8794f'; g.beginPath(); g.roundRect(X + T * .42, Y + T * .5, T * .16, T * .42, 3); g.fill(); g.lineWidth = 2; g.stroke();
      g.fillStyle = th.crown; g.beginPath(); g.arc(X + T / 2, Y + T * .38, T * .4, 0, 7); g.fill(); g.lineWidth = 2.5; g.stroke();
      g.fillStyle = th.crown2; g.beginPath(); g.arc(X + T * .38, Y + T * .27, T * .12, 0, 7); g.fill();
      break;
  }
}
function drawBuilding(g, b) {
  const X = b.x * T, Y = b.y * T, W = b.w * T, H = b.h * T;
  g.lineWidth = 3; g.strokeStyle = INK; g.lineJoin = 'round';
  if (b.kind === 'board') {
    g.fillStyle = '#a8794f';
    g.fillRect(X + 12, Y + H * .45, 7, H * .55); g.strokeRect(X + 12, Y + H * .45, 7, H * .55);
    g.fillRect(X + W - 19, Y + H * .45, 7, H * .55); g.strokeRect(X + W - 19, Y + H * .45, 7, H * .55);
    g.fillStyle = '#d9a86c'; g.beginPath(); g.roundRect(X + 4, Y + 4, W - 8, H * .62, 6); g.fill(); g.stroke();
    const papers = ['#fff', '#fff6c8', '#ffe1e8', '#e2f1ff'];
    for (let i = 0; i < 4; i++) {
      g.fillStyle = papers[i];
      g.save(); g.translate(X + 18 + i * 22, Y + 24); g.rotate((i % 2 ? 1 : -1) * .08);
      g.fillRect(-8, -9, 16, 20); g.lineWidth = 1.5; g.strokeRect(-8, -9, 16, 20); g.restore();
    }
    label(g, b.label, X + W / 2, Y - 2);
    return;
  }
  const roofH = H * .45;
  g.fillStyle = '#fff8ec';
  g.beginPath(); g.roundRect(X + 6, Y + roofH - 6, W - 12, H - roofH + 2, 6); g.fill(); g.stroke();
  g.fillStyle = b.roof;
  g.beginPath(); g.moveTo(X, Y + roofH); g.lineTo(X + 14, Y + 6); g.lineTo(X + W - 14, Y + 6); g.lineTo(X + W, Y + roofH); g.closePath(); g.fill(); g.stroke();
  const dw = T * .7, dx = X + Math.floor(b.w / 2) * T + (T - dw) / 2;
  g.fillStyle = '#b5845a'; g.beginPath(); g.roundRect(dx, Y + H - T * .85, dw, T * .85, [10, 10, 0, 0]); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(dx + dw - 7, Y + H - T * .42, 2, 0, 7); g.fill();
  g.fillStyle = '#bfe3ff';
  const wy = Y + roofH + 8;
  [X + 16, X + W - 40].forEach(wx => { if (Math.abs(wx + 12 - (dx + dw / 2)) > 30) { g.beginPath(); g.roundRect(wx, wy, 24, 20, 5); g.fill(); g.lineWidth = 2.5; g.stroke(); } });
  if (b.kind === 'ramen') {
    g.fillStyle = '#e8495f';
    g.beginPath(); g.roundRect(X + 10, Y + roofH - 4, W - 20, 12, 4); g.fill(); g.lineWidth = 2; g.stroke();
  }
  label(g, b.label, X + W / 2, Y + roofH * .62);
}
function label(g, text, x, y) {
  g.font = '15px Jua, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + 14;
  g.fillStyle = '#fff'; g.lineWidth = 2; g.strokeStyle = INK;
  g.beginPath(); g.roundRect(x - w / 2, y - 11, w, 22, 11); g.fill(); g.stroke();
  g.fillStyle = INK; g.fillText(text, x, y + 1);
}

function prerender(m) {
  const SC = 2, c = document.createElement('canvas');
  c.width = m.w * T * SC; c.height = m.h * T * SC;
  const g = c.getContext('2d'); g.scale(SC, SC);
  const th = THEME[m.theme], r = mulberry(m.w * 131 + m.h);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) drawTile(g, m.g[y][x], x, y, th, r);
  (m.buildings || []).forEach(b => drawBuilding(g, b));
  m.exits.forEach(e => {
    if (!e.label) return;
    const dx = e.x === 0 ? 26 : e.x === m.w - 1 ? -26 : 0;
    const y = e.y === 0 ? T + 14 : e.y === m.h - 1 ? e.y * T - 14 : e.y * T - 6;
    label(g, e.label, e.x * T + T / 2 + dx, y);
  });
  m.canvas = c;
}

/* ---------- 맵 로직 ---------- */
function npcVisible(n) { return !(RECRUITS.includes(n.id) && S.flags[n.id]); }
const activeParty = () => S.active.map(id => S.party.find(m => m.id === id)).filter(Boolean);
function resetChain() {
  rt.chain = activeParty().map(() => ({ x: S.x, y: S.y }));
  rt.prev = rt.chain.map(p => ({ ...p }));
}
const bossAt = (x, y) => map.bosses.find(b => !S.flags[b.flag] && b.x === x && b.y === y);
function buildingAt(x, y) { return (map.buildings || []).find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }
function npcAt(x, y) { return map.npcs.find(n => n.x === x && n.y === y && npcVisible(n)); }
function weedAt(x, y) { return (map.weeds || []).find(w => w.x === x && w.y === y && !rt.pulled.has(x + ',' + y)); }
function exitAt(x, y) { return map.exits.find(e => e.x === x && e.y === y); }
const chestAt = (x, y) => (map.chests || []).find(c => c.x === x && c.y === y);
function walkable(x, y) {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
  if (SOLID.has(map.g[y][x])) return false;
  if (buildingAt(x, y) || npcAt(x, y) || weedAt(x, y) || chestAt(x, y)) return false;
  if (bossAt(x, y)) return false;
  return true;
}

function enterMap(id, x, y, dir) {
  map = MAPS[id];
  if (!map.canvas) prerender(map);
  S.map = id; S.x = x; S.y = y; if (dir) S.dir = dir;
  S.visited[id] = true;
  rt.pulled = new Set();
  rt.moving = false;
  resetChain();
  rt.encSafe = 5;
  rt.phase = null;
  updateAreaLabel();
  if (id === 'beach' && !S.fishTip) { S.fishTip = true; setTimeout(() => toast('🎣 바다 앞에서 「조사」하면 낚시를 할 수 있어요'), 400); }
  updateHud();
}

async function changeMap(e) {
  mode = 'trans';
  $('#fade').classList.add('on');
  await sleep(260);
  enterMap(e.to, e.tx, e.ty);
  save();
  $('#fade').classList.remove('on');
  await sleep(150);
  mode = 'map';
}

function tryMove(dir) {
  S.dir = dir;
  const [dx, dy] = DIRS[dir], nx = S.x + dx, ny = S.y + dy;
  const ex = exitAt(nx, ny);
  if (ex && ex.need && S.quest < ex.need) {
    talk([['hachiware', ex.gate]]);
    return;
  }
  if (!walkable(nx, ny)) return;
  rt.prev = rt.chain.map(p => ({ ...p }));
  for (let i = rt.chain.length - 1; i > 0; i--) rt.chain[i] = { ...rt.chain[i - 1] };
  rt.chain[0] = { x: nx, y: ny };
  S.x = nx; S.y = ny;
  rt.moving = true; rt.t = 0;
}

function onStep() {
  S.steps++;
  const ex = exitAt(S.x, S.y);
  if (ex) { changeMap(ex); return; }
  const enc = map.enc;
  if (!enc) return;
  rt.encSafe--;
  if (map.g[S.y][S.x] === enc.on && rt.encSafe <= 0 && Math.random() < enc.rate) {
    rt.encSafe = 4;
    const n = randi(1, enc.max);
    const ids = Array.from({ length: n }, () => pick(enc.list));
    startBattle(ids);
  }
}

function interact() {
  const [dx, dy] = DIRS[S.dir], fx = S.x + dx, fy = S.y + dy;
  const n = npcAt(fx, fy);
  if (n) return EVENTS.npc[n.id]();
  const bs = bossAt(fx, fy);
  if (bs) return EVENTS.boss[bs.id]();
  const w = weedAt(fx, fy);
  if (w) return pullWeed(w);
  const c = chestAt(fx, fy);
  if (c) return openChest(c);
  const b = buildingAt(fx, fy);
  if (b) return EVENTS.building[b.kind]();
  if (map.g[fy] && map.g[fy][fx] === '~') return map.id === 'beach' ? openFishing() : talk([['chiikawa', '…(물이 반짝반짝)']]);
}

async function openChest(c) {
  if (S.chests[c.key]) return talk([['n', '빈 상자다. 이미 열어 봤다.']]);
  const i = +c.key.split(':')[1], loot = CHEST_LOOT[map.id][i];
  S.chests[c.key] = true;
  sfx('level');
  let msg = '';
  if (loot.acc) { S.accs[loot.acc] = (S.accs[loot.acc] || 0) + 1; msg = `${ACCS[loot.acc].icon} 장신구 「${ACCS[loot.acc].name}」을(를) 얻었다!\n(${ACCS[loot.acc].desc} · 메뉴 → 동료에서 장착)`; }
  else { S.coins += loot.coin; S.items[loot.item[0]] += loot.item[1]; msg = `💰${fmt(loot.coin)}과 ${ITEMS[loot.item[0]].icon} ${ITEMS[loot.item[0]].name} ×${loot.item[1]}을(를) 얻었다!`; }
  updateHud(); save();
  await talk([['n', '🎁 보물상자를 열었다!\n' + msg]]);
  checkAch();
}
function pullWeed(w) {
  rt.pulled.add(w.x + ',' + w.y);
  const coin = 3;
  S.coins += coin;
  if (S.quest === 1) S.weeds++;
  S.weedTotal++;
  if (map.id === 'field') rqProgress('weed', 1);
  sfx('coin');
  toast(`🌿 풀을 뽑았다! +${coin}💰` + (S.quest === 1 ? `<br><small>(${Math.min(S.weeds, 5)}/5)</small>` : ''));
  updateHud();
}

/* ---------- 맵 렌더 ---------- */
function drawSprite(img, x, y, h, flip, bob) {
  if (!img || !img.complete || !img.naturalWidth) return;
  const w = h * img.naturalWidth / img.naturalHeight;
  ctx.fillStyle = 'rgba(0,0,0,.14)';
  ctx.beginPath(); ctx.ellipse(x, y - 2, w * .36, 5, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.translate(x, y - (bob || 0));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
}

const NPC_H = { usagi: T * 1.15, armor: T * 1.45, armor2: T * 1.45, pochette: T * 1.45, pajama: T * .95 };
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const th = THEME[map.theme];
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, VW, VH);
  const k = rt.moving ? rt.t : 1;
  const lerp = i => ({ x: rt.prev[i].x + (rt.chain[i].x - rt.prev[i].x) * k, y: rt.prev[i].y + (rt.chain[i].y - rt.prev[i].y) * k });
  const p0 = lerp(0);
  const mw = map.w * T, mh = map.h * T;
  const camX = mw < VW ? (mw - VW) / 2 : clamp(p0.x * T + T / 2 - VW / 2, 0, mw - VW);
  const camY = mh < VH ? (mh - VH) / 2 : clamp(p0.y * T + T / 2 - VH / 2, 0, mh - VH);
  ctx.drawImage(map.canvas, Math.round(-camX), Math.round(-camY), mw, mh);
  ctx.translate(Math.round(-camX), Math.round(-camY));

  for (const w of map.weeds || []) {
    if (rt.pulled.has(w.x + ',' + w.y)) continue;
    const X = w.x * T + T / 2, Y = w.y * T + T - 6, sway = Math.sin(rt.time * 3 + w.x) * 2;
    ctx.fillStyle = '#5cb84a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(X - 12, Y); ctx.lineTo(X - 8 + sway, Y - 20); ctx.lineTo(X - 3, Y - 8); ctx.lineTo(X + sway, Y - 26);
    ctx.lineTo(X + 3, Y - 8); ctx.lineTo(X + 9 + sway, Y - 18); ctx.lineTo(X + 12, Y); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(X + sway, Y - 27, 3, 0, 7); ctx.fill(); ctx.stroke();
  }

  if (map.id === 'town') {
    ctx.font = `${Math.round(T * .72)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const d of DECOR) if (S.decor[d.id]) ctx.fillText(d.icon, d.x * T + T / 2, d.y * T + T - 6);
  }
  for (const c of map.chests || []) {
    const X = c.x * T, Y = c.y * T, open = S.chests[c.key];
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    ctx.fillStyle = '#c98b4e'; ctx.beginPath(); ctx.roundRect(X + 7, Y + 17, T - 14, T - 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = open ? '#8a5a30' : '#d99a5a';
    ctx.beginPath(); ctx.roundRect(X + 6, open ? Y + 6 : Y + 11, T - 12, open ? 8 : 10, [6, 6, 2, 2]); ctx.fill(); ctx.stroke();
    if (!open) {
      ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.roundRect(X + T / 2 - 4, Y + 17, 8, 9, 2); ctx.fill(); ctx.stroke();
      const tw = Math.abs(Math.sin(rt.time * 3 + c.x));
      ctx.fillStyle = `rgba(255,240,150,${tw})`; ctx.beginPath(); ctx.arc(X + T - 8, Y + 8, 3, 0, 7); ctx.fill();
    }
  }
  const sprites = [];
  for (const n of map.npcs) {
    if (!npcVisible(n)) continue;
    sprites.push({ y: n.y, draw: () => drawSprite(IMG[n.img], n.x * T + T / 2, n.y * T + T - 2, NPC_H[n.img] || T * 1.05, false, Math.abs(Math.sin(rt.time * 2 + n.x)) * 2) });
  }
  for (const b of map.bosses) {
    if (S.flags[b.flag]) continue;
    sprites.push({ y: b.y, draw: () => drawSprite(IMG[b.img], b.x * T + T / 2, b.y * T + T, T * 2, false, Math.abs(Math.sin(rt.time * 1.5)) * 3) });
  }
  activeParty().forEach((m, i) => {
    if (i >= rt.chain.length) return;
    const p = lerp(i);
    const dir = i === 0 ? S.dir : (rt.chain[i - 1].x < rt.chain[i].x ? 'left' : rt.chain[i - 1].x > rt.chain[i].x ? 'right' : S.dir);
    const bob = rt.moving ? Math.abs(Math.sin(k * Math.PI)) * 5 : Math.abs(Math.sin(rt.time * 2.4 + i)) * 1.5;
    const h = m.id === 'chiikawa' ? T * 1.05 : T * 1.12;
    sprites.push({ y: p.y + (i ? -0.01 * i : 0.02), draw: () => drawSprite(skinImage(m.id) || IMG[m.id], p.x * T + T / 2, p.y * T + T - 2, h, dir === 'left', bob) });
  });
  sprites.sort((a, b) => a.y - b.y).forEach(s => s.draw());

  if (mode === 'map' && !rt.moving) {
    const [dx, dy] = DIRS[S.dir], fx = S.x + dx, fy = S.y + dy;
    const can = npcAt(fx, fy) || weedAt(fx, fy) || (chestAt(fx, fy) && !S.chests[chestAt(fx, fy).key]) || buildingAt(fx, fy) || bossAt(fx, fy);
    if (can) {
      const bx = S.x * T + T / 2, by = S.y * T - 22 - Math.abs(Math.sin(rt.time * 4)) * 4;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(bx - 11, by - 11, 22, 20, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8495f'; ctx.font = '15px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', bx, by);
    }
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (OUTDOOR.has(map.id)) {
    const ph = dayPhase(), a = { day: 0, dusk: .16, night: .34, dawn: .12 }[ph];
    if (a) { ctx.fillStyle = ph === 'night' ? `rgba(25,30,80,${a})` : `rgba(255,120,60,${a})`; ctx.fillRect(0, 0, VW, VH); }
  }
  if (S.minimap) drawMinimap();
}

function takePhoto() {
  const mm = S.minimap; S.minimap = false;
  render();
  const shot = document.createElement('canvas'); shot.width = cv.width; shot.height = cv.height + Math.round(36 * DPR);
  const g = shot.getContext('2d');
  g.drawImage(cv, 0, 0);
  g.fillStyle = '#fff'; g.fillRect(0, cv.height, shot.width, shot.height - cv.height);
  g.fillStyle = INK; g.font = `${Math.round(16 * DPR)}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`먼작귀 RPG · ${map.name} · ${activeParty().map(m => HERO[m.id].name).join(' · ')}`, shot.width / 2, cv.height + 18 * DPR);
  S.minimap = mm;
  let url;
  try { url = shot.toDataURL('image/png'); } catch (e) { toast('이 환경에서는 사진을 저장할 수 없어요'); return; }
  S.photos = (S.photos || 0) + 1;
  const a = document.createElement('a');
  a.download = `chiikawa-rpg-${Date.now()}.png`;
  a.href = url;
  a.click();
  sfx('coin');
  toast('📸 찰칵! 사진을 저장했어요');
  checkAch();
}
function minimapBase(m) {
  if (m.mini) return m.mini;
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const g = c.getContext('2d'), th = THEME[m.theme];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const ch = m.g[y][x];
    g.fillStyle = ch === '=' ? '#f6e7c1' : ch === '~' ? '#7cc4ee' : ch === 'T' ? '#3f7a45' : ch === '#' ? '#3d3849' : ch === 'p' || ch === 'r' ? '#8c7d66' : (th.floor || th.grass);
    g.fillRect(x, y, 1, 1);
  }
  for (const b of m.buildings || []) { g.fillStyle = '#e98aa0'; g.fillRect(b.x, b.y, b.w, b.h); }
  return (m.mini = c);
}
function drawMinimap() {
  const sc = Math.max(2, Math.min(4, Math.floor(110 / Math.max(map.w, map.h))));
  const w = map.w * sc, h = map.h * sc, x0 = VW - w - 10, y0 = 46;
  ctx.globalAlpha = .9;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x0 - 4, y0 - 4, w + 8, h + 8, 8); ctx.fill(); ctx.stroke();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(minimapBase(map), x0, y0, w, h);
  ctx.imageSmoothingEnabled = true;
  const dot = (tx, ty, col, r) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0 + (tx + .5) * sc, y0 + (ty + .5) * sc, r, 0, 7); ctx.fill(); };
  for (const e of map.exits) dot(e.x, e.y, '#ffffff', sc * .7);
  for (const c of map.chests || []) if (!S.chests[c.key]) dot(c.x, c.y, '#ffd34d', sc * .8);
  for (const n of map.npcs) if (npcVisible(n)) dot(n.x, n.y, '#4f8db8', sc * .7);
  for (const b of map.bosses) if (!S.flags[b.flag]) dot(b.x, b.y, '#b02a2a', sc);
  const blink = .6 + .4 * Math.abs(Math.sin(rt.time * 4));
  ctx.globalAlpha = blink; dot(S.x, S.y, '#e8495f', sc * 1.1);
  ctx.globalAlpha = 1;
}

/* ---------- 메인 루프 ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  rt.time += dt;
  if (S) S.playTime += dt;
  if (mode === 'map') {
    if (rt.moving) {
      rt.t += dt / MOVE_TIME;
      if (rt.t >= 1) { rt.t = 1; rt.moving = false; onStep(); }
    }
    if (!rt.moving && mode === 'map' && held.length) tryMove(held[held.length - 1]);
  }
  if (map && mode !== 'title' && mode !== 'battle') render();
  if (map && S && mode !== 'title') updateAreaLabel();
  bgmTick();
  requestAnimationFrame(frame);
}

function updateAreaLabel() {
  if (!map || !S) return;
  const ph = OUTDOOR.has(map.id) ? dayPhase() : null;
  if (ph === rt.phase && rt.areaName === map.name) return;
  if (rt.phase && ph === 'night' && rt.phase !== 'night') toast('🌙 밤이 되었다…<br><small>몬스터가 주는 보상이 늘고, 반짝 몬스터가 잘 나타난다</small>');
  rt.phase = ph; rt.areaName = map.name;
  $('#hud-area').textContent = (ph ? PHASE_ICON[ph] + ' ' : '') + map.name;
}

/* ---------- HUD · 토스트 ---------- */
function updateHud() {
  if (!S) return;
  $('#hud-coins b').textContent = fmt(S.coins);
  $('#objective').textContent = objective();
}
let toastTimer = 0;
function toast(html) {
  const t = $('#toast');
  t.innerHTML = html;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1500);
}
function objective() {
  switch (S.quest) {
    case 0: return '📌 노동 게시판에 가 보자';
    case 1: return S.weeds >= 5 ? '📌 노동 게시판에 보고하자' : `📌 풀숲에서 풀 뽑기 (${S.weeds}/5)`;
    case 2: return S.kills >= 5 ? '📌 노동 게시판에 보고하자' : `📌 풀숲의 키메라 토벌 (${S.kills}/5)`;
    case 3: return S.flags.boss1 ? '📌 노동 게시판에 보고하자' : '📌 깊은 숲의 「숲의 주인」 토벌';
    case 4: return S.flags.boss2 ? '📌 노동 게시판에 보고하자' : '📌 자격 시험: 동굴의 「크고 강한 녀석」 토벌';
    case 5: return '📌 노동 게시판에서 특별 의뢰를 받자';
    case 6: return S.flags.siren ? '📌 노동 게시판에 보고하자' : '📌 특별 의뢰: 바닷가의 「세이렌」 토벌';
    case 7: return S.flags.sphinx ? '📌 노동 게시판에 보고하자' : '📌 특별 의뢰: 유적의 「스핑크스」 토벌';
    case 8: return '📌 노동 게시판에서 새 특별 의뢰를 받자';
    case 9: return S.flags.witch ? '📌 노동 게시판에 보고하자' : '📌 특별 의뢰: 「마녀의 숲」의 마녀 토벌';
    case 10: return S.flags.deka2 ? '📌 노동 게시판에 보고하자' : '📌 토벌 1급 시험: 「진짜 크고 강한 녀석」 토벌';
    default:
      fixRq();
      return S.repeat ? (S.rq.got >= S.rq.need ? '📌 노동 게시판에 보고하자' : `📌 오늘의 의뢰: ${rqText(S.rq).replace(' 주세요.', '')} (${S.rq.got}/${S.rq.need})`) : '⭐ 토벌 1급! 노동 게시판에서 오늘의 의뢰를 받자';
  }
}

/* ---------- 대화 ---------- */
let dlgState = null;
function talk(lines) {
  return new Promise(res => {
    const prevMode = mode === 'dialog' ? 'map' : mode;
    mode = 'dialog';
    held.length = 0;
    dlgState = { lines, i: -1, res, prevMode, typing: false, timer: 0 };
    $('#dialog').hidden = false;
    nextLine();
  });
}
function nextLine() {
  const d = dlgState;
  if (d.typing) {
    clearInterval(d.timer); d.typing = false;
    $('#dlg-text').textContent = d.full;
    return;
  }
  d.i++;
  if (d.i >= d.lines.length) {
    $('#dialog').hidden = true;
    dlgState = null;
    mode = d.prevMode === 'trans' ? 'map' : d.prevMode;
    d.res();
    return;
  }
  const [who, text] = d.lines[d.i], sp = SPEAKERS[who] || SPEAKERS.n;
  $('#dlg-name').textContent = sp.name;
  const face = HERO_IMG[who] ? heroImg(who) : sp.img;
  $('#dlg-face').innerHTML = face ? `<img src="${face}" alt="">` : '';
  d.full = text;
  let n = 0;
  d.typing = true;
  const el = $('#dlg-text');
  el.textContent = '';
  d.timer = setInterval(() => {
    n++;
    el.textContent = text.slice(0, n);
    if (n >= text.length) { clearInterval(d.timer); d.typing = false; }
  }, 26);
}

/* ---------- 이벤트 ---------- */
function healAll() {
  for (const m of S.party) { const st = heroStats(m); m.hp = st.maxHp; m.mp = st.maxMp; }
}
function addMember(id) {
  const avg = Math.round(S.party.reduce((a, m) => a + m.lv, 0) / S.party.length);
  S.party.push(newMember(id, Math.max(3, avg)));
  S.flags[id] = true;
  if (S.active.length < PARTY_MAX) S.active.push(id);
  resetChain();
}
async function joinMsg(id) {
  const n = HERO[id].name;
  await talk([['n', S.active.includes(id) ? `${josa(n, '이가')} 동료가 되었다!` : `${josa(n, '이가')} 동료가 되었다!\n(파티가 가득 찼다. 메뉴 → 동료에서 함께 갈 멤버를 고를 수 있다)`]]);
}

const EVENTS = {
  npc: {
    async armor() { await boardMenu(); },
    async kuri() {
      if (S.quest >= 4) {
        await talk([['kuri', '프하ー! 자격 시험이라고? 그 동굴은 만만치 않지.'], ['kuri', '좋아, 아저씨도 거들어 주지. 토벌 끝나면 다 같이 한잔… 아니, 라멘이다!'], ['hachiware', '쿠리만쥬 씨가 와 주면 든든해요!']]);
        addMember('kuri'); await joinMsg('kuri'); save(); return;
      }
      await talk([['kuri', pick(['프하ー! 일 끝나고 먹는 라멘은 최고지.', '토벌 후엔 뜨끈한 라멘을 먹어 둬. 기력이 쫙 돌아온다고.', '오늘도 수고했어. 맛있는 거 먹고 푹 자는 게 제일이야.'])]]);
    },
    async shisa() {
      if (S.flags.boss1 || S.quest >= 4) {
        await talk([['shisa', '숲의 주인을 토벌했다고요?! 대단해요!'], ['shisa', '저도… 저도 같이 가고 싶어요! 라멘 배달로 단련한 다리가 있어요!'], ['chiikawa', '…!! (끄덕끄덕)']]);
        addMember('shisa'); await joinMsg('shisa'); save(); return;
      }
      await talk([['shisa', pick(['라멘 가게에서 아르바이트 중이에요! 열심히 할게요!', '라멘 먹으면 HP도 기력도 전부 회복돼요~!', '마스터의 라멘은 세계 제일이에요!'])]]);
    },
    async furuhon() {
      if (S.quest >= 4) {
        await talk([['furuhon', '아, 어서 오세요… 고서점 「후루혼야」예요.'], ['furuhon', '토벌 자격 시험이요? 그렇다면 이 책이 도움이 될 거예요. 「키메라의 약점 대백과」…'], ['furuhon', '…아니, 차라리 제가 직접 같이 가서 알려 드릴게요!'], ['hachiware', '책방 주인이 같이 와 주다니 든든하다!']]);
        addMember('furuhon'); await joinMsg('furuhon'); save(); return;
      }
      await talk([['furuhon', pick(['오래된 책이 잔뜩 있어요. 천천히 구경하세요…', '자격 시험 교재도 있답니다. 아직 이르려나…?'])]]);
    },
    async pajama() {
      await talk([['pajama', '우와와ー!! 우와와와ー!!'], ['chiikawa', '…!?'], ['hachiware', '파자마 파티즈다! 바닷가 공연 중인가 봐!'], ['pajama', '우와와! (같이 가고 싶대!)']]);
      addMember('pajama'); await joinMsg('pajama'); save();
    },
    async pochette() {
      await talk([['pochette', '앗, 사람이다…! 유적을 조사하다가 길을 잃었어요.'], ['pochette', '이 포셰트, 귀엽죠? 손수 만들었답니다.'], ['pochette', '구해 주신 보답으로 앞으로는 제가 방패가 되어 드릴게요!'], ['usagi', '야하!']]);
      addMember('pochette'); await joinMsg('pochette'); save();
    },
    async armor2() { await talk([['armor2', '도구점은 바로 뒤예요. 무기랑 부적도 손봐 드려요~']]); openShop(); },
    async momonga() {
      if (S.quest >= 2) {
        await talk([['momonga', '너희 토벌하러 다닌다며? 나도 데려가!'], ['momonga', '대신… 이기면 칭찬해 줘야 해! 엄청 많이!'], ['usagi', '하아?'], ['hachiware', '하하… 잘 부탁해, 모몽가!']]);
        addMember('momonga'); await joinMsg('momonga'); save(); return;
      }
      await talk([['momonga', pick(['나 귀엽지? 칭찬해 줘!', '흥! 나도 토벌 정도는 할 수 있다고!', '그 라멘, 나한테도 한 입 줘!'])], ['chiikawa', '…(꾸벅)']]);
    },
    async rakko() {
      if (S.quest >= 5) {
        await talk([['rakko', '토벌 5급이 됐다고 들었다.'], ['rakko', '…실력을 보여 봐라. 나를 이기면 함께 사냥에 가 주지.']]);
        const won = await startBattle(['rakko'], { boss: true, spar: true });
        if (won) {
          await talk([['rakko', '…훌륭하다. 약속대로 함께 가지.'], ['chiikawa', '…!! (반짝반짝)']]);
          addMember('rakko'); await joinMsg('rakko'); save();
        }
        return;
      }
      const tips = [
        '토벌의 기본은… 잘 먹고, 잘 쉬는 것이다.',
        '숲의 주인은 Lv.7, 동굴의 녀석은 Lv.12 정도면 상대할 수 있을 거다.',
        '도구점에서 무기와 부적을 강화해 둬라. 차이가 크다.',
        '위험하면 무리하지 말고 마을로 돌아와 쉬어라.',
      ];
      await talk([['rakko', pick(tips)]]);
    },
    async usagi() {
      if (S.quest < 2) {
        await talk([['usagi', '…하아?'], ['usagi', '후루루루루…'], ['hachiware', '어디론가 뛰어가 버릴 것 같은 토끼다…']]);
        return;
      }
      await talk([
        ['usagi', '야하!'],
        ['hachiware', '앗, 혹시 엄청 강하다는 소문의 그 토끼…?'],
        ['chiikawa', '…!!'],
        ['usagi', '우라! 우라라!'],
        ['hachiware', '같이 토벌하러 가 준대! 와~ 든든하다!'],
        ['n', S.active.length < PARTY_MAX ? '우사기가 동료가 되었다!' : '우사기가 동료가 되었다! (메뉴 → 동료에서 함께 갈 멤버를 고를 수 있다)'],
      ]);
      addMember('usagi');
      save();
    },
  },
  boss: {
    async boss1() {
      if (S.quest < 3) { await talk([['n', '커다란 버섯이 쿨쿨 자고 있다…'], ['chiikawa', '(살금살금…)']]); return; }
      await talk([['n', '커다란 버섯이 눈을 번쩍 떴다!'], ['chiikawa', '으…!'], ['hachiware', '이게 숲의 주인…! 다 같이 힘내자!']]);
      const won = await startBattle(['boss1', 'mush'], { boss: true });
      if (won) {
        S.flags.boss1 = true;
        await talk([['hachiware', '해냈다~! 숲의 주인을 토벌했어!'], ['chiikawa', '…해냈다!'], ['hachiware', '노동 게시판에 보고하러 가자!']]);
        updateHud(); save();
      }
    },
    async siren() {
      if (S.quest < 6) { await talk([['n', '바위 위에서 누군가 노래를 흥얼거리고 있다…']]); return; }
      await talk([['n', '아름다운… 아니, 묘하게 귀에 맴도는 노랫소리가 들린다!'], ['hachiware', '이 노래를 계속 들으면 위험하대!'], ['usagi', '우라!!']]);
      const won = await startBattle(['siren', 'mermaid', 'mermaid'], { boss: true });
      if (won) {
        S.flags.siren = true;
        await talk([['chiikawa', '…해냈다!'], ['hachiware', '노랫소리가 멈췄어! 게시판에 보고하러 가자!']]);
        updateHud(); save();
      }
    },
    async sphinx() {
      if (S.quest < 7) { await talk([['n', '거대한 석상이 이쪽을 지그시 보고 있다…']]); return; }
      await talk([['sphinx_n', '…아침에는 네 발, 낮에는 두 발, 밤에는…'], ['chiikawa', '…?!'], ['usagi', '하아?'], ['hachiware', '수수께끼 따위 몰라도 돼! 다 같이 덤비자!']]);
      const won = await startBattle(['sphinx'], { boss: true });
      if (won) {
        S.flags.sphinx = true;
        await talk([['n', '스핑크스는 만족스러운 듯 고개를 끄덕이고 잠잠해졌다.'], ['hachiware', '우리가 해냈어…! 이건 대단한 보고가 되겠다!']]);
        updateHud(); save();
      }
    },
    async witch() {
      if (S.quest < 9) { await talk([['n', '검은 망토를 쓴 누군가가 냄비를 휘젓고 있다…']]); return; }
      await talk([['n', '「히히히… 보수를 두고 가거라…!」'], ['chiikawa', '…!! 시, 싫어…!'], ['hachiware', '우리 보수는 우리가 지킨다!'], ['usagi', '우라!!']]);
      const won = await startBattle(['witch', 'kendama'], { boss: true });
      if (won) {
        S.flags.witch = true;
        await talk([['n', '마녀는 「흥, 기억해 두마!」 하고 연기처럼 사라졌다.'], ['hachiware', '이겼다! 게시판에 보고하자!']]);
        updateHud(); save();
      }
    },
    async deka2() {
      if (S.quest < 10) { await talk([['n', '거대한 노란 털뭉치가 쿨쿨 자고 있다… 지금은 깨우지 말자.']]); return; }
      await talk([['n', '땅이 울린다… 노란 털뭉치가 천천히 눈을 떴다.'], ['chiikawa', '흐, 흐에…'], ['rakko', '…온다.'], ['hachiware', '토벌 1급 시험…! 모두 힘을 모으자!']]);
      const won = await startBattle(['deka2'], { boss: true });
      if (won) {
        S.flags.deka2 = true;
        await talk([['chiikawa', '…해냈다…! 해냈어…!!'], ['usagi', '야하ー!!'], ['hachiware', '빨리 게시판으로 가자!']]);
        updateHud(); save();
      }
    },
    async boss2() {
      await talk([['n', '동굴 깊은 곳에서 거대한 그림자가 일어섰다…'], ['chiikawa', '으… 크, 크다…'], ['usagi', '우라!!'], ['hachiware', '이게 자격 시험…! 어떻게든 될 거야!']]);
      const won = await startBattle(['boss2'], { boss: true });
      if (won) {
        S.flags.boss2 = true;
        await talk([['usagi', '야하ー!!'], ['chiikawa', '해냈다…! 해냈어…!'], ['hachiware', '빨리 게시판에 가서 결과를 듣자!']]);
        updateHud(); save();
      }
    },
  },
  building: {
    async home() { openHome(); },
    async board() { await boardMenu(); },
    async shop() { await talk([['armor2', '어서 오세요~ 도구점이에요. 천천히 보세요.']]); openShop(); },
    async ramen() { await talk([S.flags.shisa ? ['master', '어서 오시게. 시사는 요즘 토벌 수행 중이라네.'] : ['shisa', '어서 오세요! 따끈한 라멘 있어요~!']]); openRamen(); },
  },
};

const ARENA = [['boss1', '깊은 숲'], ['boss2', '어두운 동굴'], ['siren', '바닷가'], ['sphinx', '수수께끼의 유적'], ['witch', '마녀의 숲'], ['deka2', '마녀의 숲 깊은 곳']];
async function boardMenu() {
  if (S.quest < 5) return boardEvent();
  sfx('menu');
  openPanel('노동 게시판', [['quest', '📜 의뢰'], ['arena', '⚔️ 보스 재대결'], ['chall', '🏟️ 랭킹전']], tab => {
    if (tab === 'quest') return `<div class="box"><h3>지금 할 일</h3>${objective()}</div>
      <div class="row"><button class="btn" data-a="talk">갑옷씨에게 의뢰 확인하기</button></div>`;
    if (tab === 'chall') return `<div class="box"><h3>🏟️ 연속 토벌 랭킹전</h3>
      <p>웨이브가 끝없이 이어지고, 갈수록 강한 몬스터가 나와요. 웨이브 사이에 HP·기력이 20%씩 회복돼요.</p>
      <p class="muted">져도 보수를 잃지 않아요. 「도망」을 누르면 거기서 끝내고 보상을 받아요.<br>보상: 버틴 웨이브만큼 보수 · 5웨이브마다 장신구 상자 (최대 1개)</p>
      <p>🏆 최고 기록: <b>${S.bestWave}</b> 웨이브 · 도전 ${S.challRuns}회</p>
      <div class="row"><button class="btn pink" data-a="chall">도전하기!</button></div></div>`;
    return `<div class="box">쓰러뜨린 보스와 <b>1.3배 강해진 상태</b>로 다시 싸울 수 있어요.<br><span class="muted">경험치는 그대로, 보수는 60%. 져도 보수를 잃지 않아요. (재대결 승리 ${S.arenaWins}회)</span></div>` +
      ARENA.map(([id, where]) => {
        const e = EN[id], ok = S.flags[id];
        return `<div class="card"><div class="ico"><img src="img/${e.img}.png" alt="" style="${ok ? (e.filter ? 'filter:' + e.filter : '') : 'filter:brightness(0);opacity:.25'}"></div>
          <div class="main"><b>${ok ? e.n : '???'}</b><div class="muted">${where}${ok ? ` · HP ${fmt(Math.round(e.hp * 1.3))}` : ' · 아직 토벌하지 않았어요'}</div></div>
          ${ok ? `<button class="btn pink" data-a="arena" data-id="${id}">도전</button>` : ''}</div>`;
      }).join('');
  }, async d => {
    if (d.a === 'talk') { closePanel(); await boardEvent(); }
    else if (d.a === 'chall') { closePanel(); await runChallenge(); }
    else if (d.a === 'arena') {
      closePanel();
      await talk([['armor', `「${EN[d.id].n}」 재대결이에요. 힘내세요!`]]);
      await startBattle([d.id], { boss: true, arena: true, scale: 1.3 });
    }
  });
}

const CHALL_POOL = [['field', ['kimera', 'bee', 'spiky']], ['forest', ['anoko', 'mush', 'shadow']], ['cave', ['elephant', 'bat', 'rock']],
  ['beach', ['puffer', 'sunfish', 'mermaid']], ['ruins', ['snake', 'rabbit', 'crier']], ['witch', ['goblin', 'kendama', 'nightmask']]];
async function runChallenge() {
  S.challRuns++;
  healAll();
  await talk([['armor', '연속 토벌 랭킹전, 시작합니다! 갈 수 있는 데까지 가 보세요!']]);
  let wave = 0, earned = 0;
  while (true) {
    wave++;
    const pool = CHALL_POOL.slice(0, Math.max(1, CHALL_POOL.filter(([a]) => S.visited[a]).length));
    const tier = Math.min(pool.length - 1, Math.floor((wave - 1) / 3));
    const list = pool[tier][1];
    const scale = 1 + .1 * Math.max(0, wave - 1 - tier * 3) + (wave > pool.length * 3 ? .2 * (wave - pool.length * 3) : 0);
    const ids = Array.from({ length: Math.min(3, 1 + Math.floor(wave / 4)) }, () => pick(list));
    toast(`🏟️ 웨이브 ${wave}`);
    const won = await startBattle(ids, { chall: true, scale: Math.round(scale * 100) / 100 });
    if (!won) break;
    earned += 60 * wave * (tier + 1);
    for (const m of activeParty()) {
      const st = heroStats(m);
      if (m.hp <= 0) m.hp = 1;
      m.hp = Math.min(st.maxHp, m.hp + Math.round(st.maxHp * .2));
      m.mp = Math.min(st.maxMp, m.mp + Math.round(st.maxMp * .2));
    }
  }
  const cleared = wave - 1;
  const best = cleared > S.bestWave;
  if (best) S.bestWave = cleared;
  let bonus = '';
  if (cleared >= 5) {
    const id = pick(Object.keys(ACCS));
    S.accs[id] = (S.accs[id] || 0) + 1;
    bonus = `\n🎁 장신구 상자: ${ACCS[id].icon} ${ACCS[id].name}!`;
  }
  S.coins += earned;
  healAll();
  updateHud(); save();
  await talk([['armor', `랭킹전 결과: ${cleared}웨이브 돌파!${best ? ' 🎉 최고 기록 갱신!' : ''}`], ['n', `보수 💰${fmt(earned)}을(를) 받았다!${bonus}\n(모두 회복했다)`]]);
  checkAch();
}

const RQ_AREAS = { field: '풀숲', forest: '깊은 숲', cave: '어두운 동굴', beach: '바닷가', ruins: '수수께끼의 유적', witch: '마녀의 숲' };
function newRq() {
  const types = ['kill'];
  const areas = Object.keys(RQ_AREAS).filter(a => S.visited[a]);
  if (areas.length) types.push('area', 'area');
  if (S.visited.beach) types.push('fish');
  types.push('weed');
  const type = pick(types);
  const item = pick(['bigherb', 'tea', 'onigiri', 'cure']);
  if (type === 'area') return { type, area: pick(areas), need: 6, got: 0, item };
  if (type === 'fish') return { type, need: 5, got: 0, item };
  if (type === 'weed') return { type, need: 8, got: 0, item };
  return { type: 'kill', need: 10, got: 0, item };
}
function fixRq() {
  if (S.repeat && !S.rq) S.rq = { type: 'kill', need: 10, got: S.kills || 0, item: 'bigherb' };
}
function rqText(q) {
  return { kill: '어디서든 몬스터를 10마리 토벌해 주세요.', area: `「${RQ_AREAS[q.area]}」에서 몬스터를 6마리 토벌해 주세요.`,
    fish: '바닷가에서 물고기를 5번 낚아 주세요.', weed: '풀숲에서 풀을 8개 뽑아 주세요.' }[q.type];
}
function rqReward(q) {
  const lv = Math.max(...activeParty().map(m => m.lv));
  return Math.round((150 + lv * 25) * ({ kill: 1, area: 1.2, fish: .9, weed: .7 }[q.type]));
}
function rqProgress(type, n, area) {
  if (!S.repeat || !S.rq || S.rq.type !== type || (area && S.rq.area !== area)) return;
  const before = S.rq.got;
  S.rq.got = Math.min(S.rq.need, S.rq.got + n);
  if (before < S.rq.need && S.rq.got >= S.rq.need) setTimeout(() => toast('📌 오늘의 의뢰 완료!<br><small>노동 게시판에 보고하자</small>'), 400);
  updateHud();
}

async function boardEvent() {
  const q = S.quest;
  if (q === 0) {
    await talk([
      ['armor', '어서 오세요. 오늘의 일은 「풀뽑기」예요.'],
      ['armor', '마을 오른쪽 출구로 나가면 풀숲이 있어요. 거기서 풀을 5개 뽑아 와 주세요.'],
      ['hachiware', '좋아, 해 보자! 치이카와!'],
      ['chiikawa', '와…!'],
      ['n', '풀 앞에서 「조사」를 누르면 뽑을 수 있다.'],
    ]);
    S.quest = 1; S.weeds = 0;
  } else if (q === 1) {
    if (S.weeds < 5) { await talk([['armor', `풀숲에서 풀을 5개 뽑아 와 주세요. (${S.weeds}/5)`]]); return; }
    S.coins += 50;
    await talk([
      ['armor', '수고하셨어요! 보수 50💰예요.'],
      ['chiikawa', '…!! (반짝반짝)'],
      ['armor', '그런데… 혹시 토벌 일도 해 보시겠어요? 풀숲에 키메라가 늘어나서 다들 곤란하대요.'],
      ['chiikawa', '토, 토벌…!'],
      ['hachiware', '괜찮아! 둘이면 어떻게든 될 거야!'],
      ['armor', '풀숲의 키메라를 5마리 토벌해 주세요. 키 큰 풀숲을 걸으면 나타날 거예요.'],
    ]);
    S.quest = 2; S.kills = 0;
  } else if (q === 2) {
    if (S.kills < 5) {
      await talk([['armor', `풀숲의 키메라를 토벌해 주세요. (${S.kills}/5)`], ['armor', '참, 풀숲에 엄청 강한 토끼가 있다는 소문이 있어요.']]);
      return;
    }
    S.coins += 120;
    await talk([
      ['armor', '대단해요! 보수 120💰예요.'],
      ['armor', '실은… 깊은 숲의 「숲의 주인」이 날뛰고 있어서 큰일이에요. 토벌해 주실 수 있을까요?'],
      ['hachiware', '숲의 주인…! 준비 단단히 하고 가자!'],
      ['n', '풀숲 오른쪽 끝에서 깊은 숲으로 갈 수 있게 되었다.'],
    ]);
    S.quest = 3;
  } else if (q === 3) {
    if (!S.flags.boss1) { await talk([['armor', '숲의 주인은 깊은 숲 오른쪽 위에 있대요. 조심하세요!']]); return; }
    S.coins += 300;
    await talk([
      ['armor', '숲의 주인을 토벌하다니…! 보수 300💰예요.'],
      ['armor', '이 정도 실력이면… 「토벌 자격 시험」을 봐도 되겠어요!'],
      ['chiikawa', '자격… 시험…!'],
      ['armor', '시험 과제는 동굴 깊은 곳의 「크고 강한 녀석」 토벌이에요. 깊은 숲 오른쪽 아래에 동굴 입구가 있어요.'],
      ['usagi', '우라!'],
      ['hachiware', '합격하면 진짜 토벌자다! 해 보자!'],
    ]);
    S.quest = 4;
  } else if (q === 4) {
    if (!S.flags.boss2) { await talk([['armor', '자격 시험, 응원할게요! 동굴 속은 어두우니 약초를 꼭 챙기세요.']]); return; }
    S.coins += 1000;
    await talk([
      ['armor', '…시험 결과를 발표하겠습니다.'],
      ['chiikawa', '(두근두근…)'],
      ['armor', '합격이에요! 오늘부터 여러분은 「토벌 5급」이에요! 축하해요!'],
      ['chiikawa', '…!! 와아…!'],
      ['hachiware', '해냈다ー!! 우리 진짜 토벌자야!'],
      ['usagi', '야하ー!! 우라라라ー!!'],
      ['armor', '기념 보수 1000💰예요. 오늘은 맛있는 걸 잔뜩 드세요.'],
      ['hachiware', '라멘 먹으러 가자~!'],
      ['n', '~ 축하합니다! 이야기 클리어! ~\n앞으로도 자유롭게 토벌을 즐길 수 있어요.'],
    ]);
    S.quest = 5; S.repeat = false;
  } else if (q === 5) {
    await talk([
      ['armor', '토벌 5급인 여러분께 특별 의뢰가 들어왔어요.'],
      ['armor', '마을 남쪽 바닷가에서 이상한 노랫소리가 들린대요. 노래를 듣고 돌아온 사람들이 며칠이나 흥얼거림을 멈추지 못한다고…'],
      ['hachiware', '그거 혹시… 세이렌?!'],
      ['armor', '네. 바닷가의 「세이렌」을 토벌해 주세요. 마을 아래쪽 길로 갈 수 있어요.'],
    ]);
    S.quest = 6; S.repeat = false;
  } else if (q === 6) {
    if (!S.flags.siren) { await talk([['armor', '세이렌은 바닷가 오른쪽 바위 근처에 있대요. 꼬마 인어들도 조심하세요!']]); return; }
    S.coins += 1500;
    await talk([
      ['armor', '세이렌 토벌 성공! 보수 1500💰, 그리고 오늘부터 「토벌 4급」이에요!'],
      ['chiikawa', '…!! 4급…!'],
      ['armor', '그런데 세이렌이 말하길, 바닷가 너머 「수수께끼의 유적」에 스핑크스가 깨어났대요.'],
      ['usagi', '야하!'],
      ['armor', '마지막 특별 의뢰예요. 유적의 「스핑크스」를 토벌해 주세요. 정말 강하니까 단단히 준비하세요!'],
    ]);
    S.quest = 7;
  } else if (q === 7) {
    if (!S.flags.sphinx) { await talk([['armor', '스핑크스는 유적 오른쪽 위에 있대요. 한 번에 두 번씩 움직인다니 회복을 잊지 마세요!']]); return; }
    S.coins += 3000;
    await talk([
      ['armor', '스, 스핑크스까지…! 보수 3000💰! 그리고 「토벌 3급」 승급이에요!'],
      ['hachiware', '토벌 3급이래, 치이카와!'],
      ['chiikawa', '와아…!! (울먹)'],
      ['rakko', '…제법이군.'],
      ['n', '~ 특별 의뢰 클리어! ~\n오늘의 토벌 의뢰는 계속 받을 수 있어요.'],
    ]);
    S.quest = 8; S.repeat = false;
  } else if (q === 8) {
    await talk([
      ['armor', '토벌 3급 여러분, 큰일이에요…!'],
      ['armor', '유적 아래 어두운 숲에 「마녀」가 나타나서, 숲에 들어간 사람들의 보수를 몽땅 가져간대요!'],
      ['chiikawa', '보, 보수를…!!'],
      ['usagi', '하아?!'],
      ['armor', '유적 왼쪽 아래 길로 「마녀의 숲」에 갈 수 있어요. 마녀를 토벌해 주세요!'],
    ]);
    S.quest = 9; S.repeat = false;
  } else if (q === 9) {
    if (!S.flags.witch) { await talk([['armor', '마녀는 숲 한가운데 공터에 있대요. 한 번에 두 번씩 주문을 외운다니 조심하세요!']]); return; }
    S.coins += 5000;
    await talk([
      ['armor', '마녀를 토벌하다니! 보수 5000💰, 그리고 「토벌 2급」이에요!'],
      ['hachiware', '2급이야, 2급!'],
      ['armor', '…사실 마지막 시험이 하나 남아 있어요. 「토벌 1급」 시험이요.'],
      ['armor', '마녀의 숲 오른쪽 아래 깊은 곳에, 동굴의 녀석보다 훨씬 강한 「진짜 크고 강한 녀석」이 있대요.'],
      ['rakko', '…그 녀석은 나도 고전했다. 준비를 단단히 해라.'],
      ['chiikawa', '…!! (꿀꺽)'],
    ]);
    S.quest = 10;
  } else if (q === 10) {
    if (!S.flags.deka2) { await talk([['armor', '「진짜 크고 강한 녀석」은 마녀의 숲 오른쪽 아래에 있어요. 장비 강화와 회복 아이템을 꼭 챙기세요!']]); return; }
    S.coins += 10000;
    await talk([
      ['armor', '…믿을 수가 없어요. 오늘부터 여러분은 「토벌 1급」이에요!!'],
      ['chiikawa', '…!!! 와아아…!!'],
      ['hachiware', '우리가 1급이라니… 꿈 아니지?'],
      ['usagi', '우라라라라ー!! 야하ー!!'],
      ['rakko', '훌륭하다. 이제 나와 같은 1급이군.'],
      ['armor', '기념 보수 10000💰! 오늘은 다 같이 라멘 파티예요!'],
      ['n', '~ 축하합니다! 토벌 1급 달성! ~\n앞으로도 오늘의 토벌 의뢰와 업적을 즐겨 주세요.'],
    ]);
    S.quest = 11; S.repeat = false;
  } else {
    fixRq();
    if (!S.repeat) {
      S.rq = newRq();
      S.repeat = true;
      await talk([['armor', `오늘의 의뢰예요. ${rqText(S.rq)}`], ['armor', `보수는 💰${fmt(rqReward(S.rq))}, 그리고 덤으로 ${ITEMS[S.rq.item].icon} ${ITEMS[S.rq.item].name}이에요.`]]);
    } else if (S.rq.got < S.rq.need) {
      await talk([['armor', `의뢰 진행 중이에요. ${rqText(S.rq)} (${S.rq.got}/${S.rq.need})`], ['armor', '다른 의뢰로 바꾸고 싶으면 다시 말을 걸기 전에 메뉴 → 의뢰에서 포기할 수 있어요.']]);
    } else {
      const reward = rqReward(S.rq);
      S.coins += reward; S.items[S.rq.item]++;
      S.rqDone = (S.rqDone || 0) + 1;
      S.repeat = false; S.rq = null;
      await talk([['armor', `수고하셨어요! 보수 ${fmt(reward)}💰예요.`], ['chiikawa', '…헤헤.']]);
    }
  }
  updateHud();
  save();
}

/* ---------- 전투 ---------- */
const B = { units: [], enemies: [], heroes: [], pick: null, cur: null, over: false };
const bEl = {
  root: $('#battle'), field: $('#b-field'), enemies: $('#b-enemies'), msg: $('#b-msg'),
  party: $('#b-party'), cmd: $('#b-cmd'), floats: $('#b-floats'),
};
const alive = arr => arr.filter(u => u.hp > 0);

function makeHeroUnit(m) {
  return {
    side: 'hero', m, id: m.id, name: HERO[m.id].name, buffs: {}, guard: false,
    get hp() { return m.hp; }, set hp(v) { m.hp = v; },
    get mp() { return m.mp; }, set mp(v) { m.mp = v; },
    get st() { return heroStats(m); },
  };
}
function makeEnemyUnit(id, i, letter) {
  const d = EN[id];
  return { side: 'enemy', key: i, id, def: d, name: d.n + letter, hp: d.hp, buffs: {}, acts: 0, st: { maxHp: d.hp, atk: d.atk, def: d.def, spd: d.spd } };
}
const atkOf = u => u.st.atk * (u.side === 'hero' && mealOn('omu') ? 1.2 : 1) * (u.buffs.teary > 0 ? 1.6 : 1) * (u.buffs.song > 0 ? 1.4 : 1) * (u.buffs.weak > 0 ? .7 : 1);
const critOf = u => u.side === 'hero' ? .08 + (u.buffs.teary > 0 ? .4 : 0) + (accOf(u.m) === 'clover' ? .12 : 0) : .04;

function startBattle(ids, opts = {}) {
  return new Promise(async res => {
    mode = 'battle';
    held.length = 0;
    B.boss = !!opts.boss;
    B.over = false;
    const counts = {};
    ids.forEach(id => counts[id] = (counts[id] || 0) + 1);
    const seen = {};
    B.enemies = ids.map((id, i) => {
      seen[id] = (seen[id] || 0) + 1;
      return makeEnemyUnit(id, i, counts[id] > 1 ? ' ' + 'ABC'[seen[id] - 1] : '');
    });
    if (!opts.boss && !opts.spar) {
      const chance = isNight() && OUTDOOR.has(map.id) ? .08 : .04;
      for (const e of B.enemies) if (!e.def.boss && Math.random() < chance) {
        e.shiny = true; e.hp = Math.round(e.hp * 1.5); e.st = { ...e.st, maxHp: e.hp }; e.name = '✨반짝 ' + e.name;
      }
    }
    B.spar = !!opts.spar;
    B.arena = !!opts.arena;
    B.chall = !!opts.chall;
    if (opts.scale) for (const e of B.enemies) {
      e.hp = Math.round(e.hp * opts.scale);
      e.st = { maxHp: e.hp, atk: Math.round(e.st.atk * opts.scale), def: Math.round(e.st.def * opts.scale), spd: e.st.spd };
      e.name = '★' + e.name;
    }
    B.heroes = activeParty().map(makeHeroUnit);
    if (mealOn('crepe')) for (const h of B.heroes) if (h.hp > 0) h.mp = h.st.maxMp;
    for (const h of B.heroes) if (h.hp > 0 && accOf(h.m) === 'star') h.mp = Math.min(h.st.maxMp, h.mp + 15);
    const th = THEME[map.theme];
    bEl.field.style.background = `linear-gradient(${th.sky[0]}, ${th.sky[1]} 60%, ${th.ground} 60%, ${th.ground})`;
    bEl.enemies.innerHTML = B.enemies.map(e => `
      <div class="en ${e.def.boss ? 'boss' : ''}" data-k="${e.key}"${e.def.w ? ` style="width:${30 * e.def.w}%;max-width:${140 * e.def.w}px"` : ''}>
        <div class="en-name">${e.name}</div>
        <div class="bar"><i></i></div>
        <div class="en-img">${enemyArtOf(e)}</div>
      </div>`).join('');
    bEl.party.innerHTML = B.heroes.map((h, i) => `
      <div class="pc" data-i="${i}">
        <div class="pc-img"><img src="${heroImg(h.id)}" alt=""></div>
        <div class="pc-name">${h.name} <small>Lv.${h.m.lv}</small></div>
        <div class="bar"><i></i></div>
        <div class="bar mp"><i></i></div>
        <div class="pc-num"><span class="hpn"></span><span class="mpn"></span></div>
        <div class="buffs"></div>
      </div>`).join('');
    bEl.cmd.innerHTML = '';
    refreshAutoBtn();
    bEl.root.hidden = false;
    bEl.root.classList.remove('enter'); void bEl.root.offsetWidth; bEl.root.classList.add('enter');
    refreshBattle();
    const names = [...new Set(B.enemies.map(e => (e.shiny ? '✨반짝 ' : '') + e.def.n))].join(', ');
    await say(B.boss ? `${josa(names, '이가')} 앞을 가로막았다!` : `${josa(names, '이가')} 나타났다!`, 900);
    if (S.meal && S.meal.left > 0) { const r = RECIPES.find(x => x.id === S.meal.id); await say(`${r.icon} ${r.name} 효과! ${r.desc} (남은 전투 ${S.meal.left}회)`, 800); }
    const result = await battleLoop();
    await endBattle(result);
    res(result === 'win');
  });
}

function refreshBattle() {
  for (const e of B.enemies) {
    const el = enemyEl(e);
    el.querySelector('.bar i').style.width = Math.max(0, e.hp / e.st.maxHp * 100) + '%';
    el.classList.toggle('dead', e.hp <= 0);
  }
  B.heroes.forEach((h, i) => {
    const el = bEl.party.children[i], st = h.st;
    el.querySelector('.bar i').style.width = Math.max(0, h.hp / st.maxHp * 100) + '%';
    el.querySelector('.bar.mp i').style.width = Math.max(0, h.mp / st.maxMp * 100) + '%';
    el.querySelector('.hpn').textContent = `HP ${Math.max(0, h.hp)}/${st.maxHp}`;
    el.querySelector('.mpn').textContent = `기력 ${h.mp}`;
    el.classList.toggle('ko', h.hp <= 0);
    el.classList.toggle('active', B.cur === h);
    el.querySelector('.buffs').textContent = (h.buffs.teary > 0 ? '💧각성 ' : '') + (h.buffs.song > 0 ? '🎸업 ' : '') + (h.buffs.shell > 0 ? '🛡️보호 ' : '') + (h.buffs.taunt > 0 ? '📢도발 ' : '') + (h.buffs.poison > 0 ? '☠️독 ' : '') + (h.buffs.sleep > 0 ? '💤잠 ' : '') + (h.guard ? '방어' : '');
  });
}
const enemyEl = e => bEl.enemies.querySelector(`.en[data-k="${e.key}"]`);
const heroEl = h => bEl.party.children[B.heroes.indexOf(h)];
const unitEl = u => u.side === 'hero' ? heroEl(u) : enemyEl(u);

async function say(text, ms = 650) {
  bEl.msg.textContent = text;
  await sleep(ms / (S.speed || 1));
}
function floatAt(u, text, cls) {
  if (cls === 'heal') sfx('heal');
  const el = unitEl(u), r = el.getBoundingClientRect(), base = bEl.root.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'float ' + (cls || '');
  d.textContent = text;
  d.style.left = (r.left - base.left + r.width / 2 + rand(-12, 12)) + 'px';
  d.style.top = (r.top - base.top + (u.side === 'hero' ? 10 : r.height * .35)) + 'px';
  d.addEventListener('animationend', () => d.remove());
  bEl.floats.appendChild(d);
}
function anim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

var AC = null;
// [음높이(MIDI, 0=쉼표), 길이(박)] 목록. 모두 이 게임용으로 새로 만든 멜로디
const BGM = {
  field: { bpm: 112, wave: 'triangle', vol: .035, bass: [48, 55, 53, 55],
    mel: [[72, 1], [76, 1], [79, 2], [77, 1], [76, 1], [74, 2], [72, 1], [74, 1], [76, 1], [72, 1], [69, 2], [0, 2],
      [71, 1], [74, 1], [77, 2], [76, 1], [74, 1], [72, 2], [74, 1], [76, 1], [74, 1], [71, 1], [72, 2], [0, 2]] },
  night: { bpm: 84, wave: 'sine', vol: .04, bass: [45, 52, 50, 52],
    mel: [[69, 2], [72, 1], [76, 1], [74, 2], [72, 2], [71, 1], [72, 1], [74, 2], [69, 2], [0, 2],
      [67, 2], [71, 1], [74, 1], [72, 2], [71, 2], [69, 4], [0, 2]] },
  battle: { bpm: 150, wave: 'square', vol: .022, bass: [45, 45, 48, 50],
    mel: [[69, .5], [72, .5], [76, .5], [72, .5], [74, .5], [77, .5], [81, 1], [79, .5], [77, .5], [76, .5], [74, .5], [72, 1], [0, 1],
      [69, .5], [72, .5], [76, .5], [79, .5], [77, .5], [76, .5], [74, 1], [72, .5], [74, .5], [71, .5], [68, .5], [69, 2]] },
  boss: { bpm: 132, wave: 'sawtooth', vol: .016, bass: [40, 40, 43, 41],
    mel: [[64, .5], [64, .5], [67, .5], [64, .5], [70, 1], [69, 1], [64, .5], [64, .5], [67, .5], [69, .5], [71, 2],
      [72, .5], [71, .5], [69, .5], [67, .5], [69, 1], [64, 1], [62, .5], [64, .5], [67, .5], [62, .5], [64, 2]] },
};
const bgm = { track: null, next: 0, i: 0, bar: 0, nodes: [] };
const midiHz = n => 440 * Math.pow(2, (n - 69) / 12);
function bgmStop() { bgm.track = null; }
function bgmWant() {
  if (!S || !S.bgm || mode === 'title') return null;
  if (mode === 'battle') return B.boss ? 'boss' : 'battle';
  return (map && (!OUTDOOR.has(map.id) || isNight() || map.id === 'witch')) ? 'night' : 'field';
}
function bgmNote(f, t, d, wave, vol) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = wave; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + d * .95);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
}
function bgmTick() {
  const want = bgmWant();
  if (!want) { bgm.track = null; return; }
  if (!AC || AC.state !== 'running') return;
  if (want !== bgm.track) { bgm.track = want; bgm.i = 0; bgm.bar = 0; bgm.next = AC.currentTime + .1; }
  const tr = BGM[want], beat = 60 / tr.bpm;
  while (bgm.next < AC.currentTime + .25) {
    const [n, len] = tr.mel[bgm.i], d = len * beat;
    if (n) bgmNote(midiHz(n), bgm.next, d, tr.wave, tr.vol);
    const beatPos = Math.round(bgm.bar / beat * 2) / 2;
    if (Number.isInteger(beatPos) && beatPos % 2 === 0) bgmNote(midiHz(tr.bass[(beatPos / 2) % tr.bass.length]), bgm.next, beat * 1.9, 'triangle', tr.vol * 1.2);
    bgm.bar += d;
    bgm.next += d;
    bgm.i = (bgm.i + 1) % tr.mel.length;
    if (bgm.i === 0) bgm.bar = 0;
  }
}
function audioUnlock() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { }
}
window.addEventListener('pointerdown', audioUnlock);
window.addEventListener('keydown', audioUnlock);
function sfx(kind) {
  if (!S || !S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const notes = {
      hit: [[220, .05, 'square', .06]], crit: [[330, .05, 'square', .08], [523, .08, 'square', .07]],
      hurt: [[150, .08, 'sawtooth', .05]], heal: [[523, .07, 'sine', .1], [784, .1, 'sine', .1]],
      coin: [[988, .05, 'square', .05], [1319, .08, 'square', .05]],
      win: [[523, .1, 'triangle', .12], [659, .1, 'triangle', .12], [784, .1, 'triangle', .12], [1047, .25, 'triangle', .12]],
      level: [[659, .08, 'square', .06], [784, .08, 'square', .06], [988, .08, 'square', .06], [1319, .2, 'square', .06]],
      lose: [[392, .2, 'triangle', .1], [330, .2, 'triangle', .1], [262, .35, 'triangle', .1]],
      menu: [[660, .04, 'sine', .06]],
    }[kind] || [];
    let t = AC.currentTime;
    for (const [f, d, type, v] of notes) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
      t += d * .9;
    }
  } catch (e) { /* 소리를 못 내는 환경 */ }
}

function damage(att, tgt, mult) {
  let dmg = Math.max(1, atkOf(att) * mult - tgt.st.def * .5) * rand(.9, 1.1);
  const crit = Math.random() < critOf(att);
  if (crit) dmg *= 1.6;
  if (tgt.guard) dmg *= .5;
  if (tgt.buffs.shell > 0) dmg *= .7;
  if (tgt.buffs.expose > 0) dmg *= 1.3;
  if (tgt.side === 'hero' && mealOn('tendon')) dmg *= .85;
  if (tgt.buffs.sleep > 0 && Math.random() < .4) tgt.buffs.sleep = 0;
  dmg = Math.max(1, Math.round(dmg));
  tgt.hp = Math.max(0, tgt.hp - dmg);
  floatAt(tgt, (crit ? '치명타! ' : '') + dmg, crit ? 'crit' : '');
  sfx(tgt.side === 'hero' ? 'hurt' : crit ? 'crit' : 'hit');
  anim(unitEl(tgt), tgt.side === 'hero' ? 'hurt' : 'hit');
  refreshBattle();
  return { dmg, crit };
}

async function battleLoop() {
  while (true) {
    const order = [...B.heroes, ...B.enemies, ...B.enemies.filter(e => e.def.twice)]
      .filter(u => u.hp > 0)
      .map(u => ({ u, s: u.st.spd * rand(.85, 1.15) }))
      .sort((a, b) => b.s - a.s).map(o => o.u);
    for (const u of order) {
      if (u.hp <= 0) continue;
      if (u.side === 'hero' && u.buffs.sleep > 0) {
        u.guard = false;
        refreshBattle();
        await say(`${josa(u.name, '은는')} 쿨쿨 잠들어 있다… 💤`, 600);
      } else if (u.side === 'hero') {
        u.guard = false;
        const act = await chooseAction(u);
        if (act.type === 'flee') {
          await say('도망치려고 했다…', 500);
          if (Math.random() < .7) { await say('무사히 도망쳤다!', 700); return 'flee'; }
          await say('하지만 도망칠 수 없었다!', 700);
        } else await heroAct(u, act);
      } else await enemyAct(u);
      if (u.side === 'hero' && u.buffs.poison > 0 && u.hp > 1) {
        const v = Math.min(u.hp - 1, Math.max(1, Math.round(u.st.maxHp * .08)));
        u.hp -= v; floatAt(u, '☠️' + v, ''); refreshBattle();
        await say(`${josa(u.name, '은는')} 독 때문에 ${v}의 피해를 입었다!`, 500);
      }
      for (const k in u.buffs) if (u.buffs[k] > 0) u.buffs[k]--;
      refreshBattle();
      if (!alive(B.enemies).length) return 'win';
      if (!alive(B.heroes).length) return 'lose';
    }
  }
}

function chooseAction(u) {
  return new Promise(res => {
    B.cur = u;
    B.resolve = act => { clearTimeout(B.autoTimer); B.cur = null; B.pick = null; bEl.cmd.innerHTML = ''; clearTargets(); refreshBattle(); res(act); };
    refreshBattle();
    if (S.autoBattle) queueAuto(u);
    else showMainCmd(u);
  });
}
function queueAuto(u) {
  clearTargets();
  bEl.msg.textContent = `${u.name}의 차례 (자동 전투 중)`;
  bEl.cmd.innerHTML = '<div class="hint">🤖 자동 전투 중… 오른쪽 위 버튼으로 끌 수 있어요</div>';
  B.autoTimer = setTimeout(() => { if (B.cur === u) B.resolve(autoAction(u)); }, 300 / (S.speed || 1));
}
function autoAction(u) {
  const skills = HERO[u.id].skills.filter(s => u.m.lv >= s.lv && u.mp >= s.mp);
  const heroes = alive(B.heroes), foes = alive(B.enemies);
  const ratio = h => h.hp / h.st.maxHp;
  const low = heroes.filter(h => ratio(h) < .4).sort((a, b) => ratio(a) - ratio(b));
  const ko = B.heroes.find(h => h.hp <= 0);
  const revive = skills.find(s => s.id === 'special');
  if (ko && revive) return { type: 'skill', s: revive };
  const heal = skills.find(s => ['encore', 'kanpai', 'nantoka', 'snack', 'delivery'].includes(s.id));
  if (low.length && heal) return { type: 'skill', s: heal, target: low[0] };
  if (ko && S.items.onigiri > 0 && u.hp > 0) return { type: 'item', key: 'onigiri', target: ko };
  const sick = heroes.find(h => h.buffs.sleep > 0 || (h.buffs.poison > 0 && ratio(h) < .6));
  if (sick && S.items.cure > 0) return { type: 'item', key: 'cure', target: sick };
  const target = foes.slice().sort((a, b) => a.hp - b.hp)[0];
  const rich = u.mp >= u.st.maxMp * .4 || B.boss;
  const allS = skills.filter(s => s.target === 'all').sort((a, b) => b.mult - a.mult)[0];
  if (allS && foes.length >= 2 && rich) return { type: 'skill', s: allS };
  const one = skills.filter(s => s.target === 'enemy' || s.target === 'random').sort((a, b) => (b.mult * (b.hits || 1)) - (a.mult * (a.hits || 1)))[0];
  if (one && rich && target.hp > atkOf(u) * 1.2) return { type: 'skill', s: one, target };
  return { type: 'attack', target };
}
function refreshAutoBtn() {
  const b = $('#b-auto');
  b.textContent = S.autoBattle ? '🤖 자동 ON' : '🤖 자동 OFF';
  b.classList.toggle('on', S.autoBattle);
  $('#b-speed').textContent = `⏩ ${S.speed}×`;
  $('#b-speed').classList.toggle('on', S.speed > 1);
}
$('#b-speed').addEventListener('click', e => {
  e.stopPropagation();
  S.speed = S.speed >= 3 ? 1 : S.speed + 1;
  refreshAutoBtn();
});
$('#b-auto').addEventListener('click', e => {
  e.stopPropagation();
  S.autoBattle = !S.autoBattle;
  refreshAutoBtn();
  if (!B.cur) return;
  if (S.autoBattle) { B.pick = null; queueAuto(B.cur); }
  else { clearTimeout(B.autoTimer); showMainCmd(B.cur); }
});
function showMainCmd(u) {
  clearTargets();
  bEl.msg.textContent = `${josa(u.name, '은는')} 무엇을 할까?`;
  bEl.cmd.innerHTML = `
    <button class="btn" data-c="attack">⚔️ 공격</button>
    <button class="btn pink" data-c="skills">✨ 스킬</button>
    <button class="btn yellow" data-c="items">🎒 아이템</button>
    <button class="btn blue" data-c="guard">🛡️ 방어</button>
    <button class="btn white" data-c="flee" ${B.boss ? 'disabled' : ''}>💨 도망</button>`;
}
function showSkills(u) {
  const list = HERO[u.id].skills.filter(s => u.m.lv >= s.lv);
  bEl.cmd.innerHTML = list.map(s =>
    `<button class="btn pink" data-c="skill" data-s="${s.id}" ${u.mp < s.mp ? 'disabled' : ''}>${s.name}<small>기력 ${s.mp} · ${s.desc}</small></button>`).join('') +
    `<button class="btn white" data-c="back">← 뒤로</button>`;
}
function showItems() {
  const own = Object.keys(ITEMS).filter(k => S.items[k] > 0);
  bEl.cmd.innerHTML = (own.length ? own.map(k =>
    `<button class="btn yellow" data-c="item" data-it="${k}">${ITEMS[k].icon} ${ITEMS[k].name} ×${S.items[k]}<small>${ITEMS[k].desc}</small></button>`).join('')
    : '<div class="hint">가진 아이템이 없다…</div>') + `<button class="btn white" data-c="back">← 뒤로</button>`;
}
function clearTargets() {
  bEl.root.querySelectorAll('.targetable').forEach(e => e.classList.remove('targetable'));
}
function askTarget(kind, act) {
  const list = kind === 'enemy' ? alive(B.enemies) : kind === 'ko' ? B.heroes.filter(h => h.hp <= 0) : alive(B.heroes);
  if (!list.length) { bEl.msg.textContent = '대상이 없다!'; return; }
  if (kind === 'enemy' && list.length === 1) { B.resolve({ ...act, target: list[0] }); return; }
  B.pick = { kind, act };
  list.forEach(u => unitEl(u).classList.add('targetable'));
  bEl.msg.textContent = kind === 'enemy' ? '누구를 공격할까?' : '누구에게 쓸까?';
  bEl.cmd.innerHTML = `<div class="hint">대상을 눌러 주세요</div><button class="btn white wide" data-c="back">← 뒤로</button>`;
}

bEl.cmd.addEventListener('click', e => {
  const b = e.target.closest('[data-c]');
  if (!b || b.disabled || !B.cur) return;
  const u = B.cur, c = b.dataset.c;
  if (c === 'attack') askTarget('enemy', { type: 'attack' });
  else if (c === 'skills') showSkills(u);
  else if (c === 'items') showItems();
  else if (c === 'guard') B.resolve({ type: 'guard' });
  else if (c === 'flee') B.resolve({ type: 'flee' });
  else if (c === 'back') { B.pick = null; showMainCmd(u); }
  else if (c === 'skill') {
    const s = HERO[u.id].skills.find(x => x.id === b.dataset.s);
    if (s.target === 'enemy') askTarget('enemy', { type: 'skill', s });
    else if (s.target === 'heal') askTarget('ally', { type: 'skill', s });
    else B.resolve({ type: 'skill', s });
  } else if (c === 'item') {
    const it = ITEMS[b.dataset.it];
    askTarget(it.revive ? 'ko' : 'ally', { type: 'item', key: b.dataset.it });
  }
});
bEl.root.addEventListener('click', e => {
  if (!B.pick) return;
  const en = e.target.closest('.en.targetable'), pc = e.target.closest('.pc.targetable');
  if (en) B.resolve({ ...B.pick.act, target: B.enemies[+en.dataset.k] });
  else if (pc) B.resolve({ ...B.pick.act, target: B.heroes[+pc.dataset.i] });
});

function retarget(t) { return t && t.hp > 0 ? t : pick(alive(B.enemies)); }

async function heroAct(u, act) {
  const el = heroEl(u);
  anim(el, 'hop');
  const lines = HERO[u.id].say.atk;
  if (act.type === 'attack') {
    const t = retarget(act.target);
    const r = damage(u, t, 1);
    await say(`${u.name}: "${pick(lines)}" ${t.name}에게 ${r.dmg}의 피해!`);
    await checkDead(t);
  } else if (act.type === 'guard') {
    u.guard = true;
    refreshBattle();
    await say(`${josa(u.name, '은는')} 몸을 웅크리고 방어하고 있다!`);
  } else if (act.type === 'item') {
    const it = ITEMS[act.key], t = act.target;
    S.items[act.key]--;
    const st = t.st;
    if (it.cure) {
      const had = t.buffs.poison > 0 || t.buffs.sleep > 0;
      cureStatus(t); refreshBattle();
      if (had) floatAt(t, '회복!', 'heal');
      await say(had ? `${josa(it.name, '을를')} 먹고 ${t.name}의 상태가 깨끗이 나았다!` : '효과가 없었다…');
    } else if (it.revive) {
      if (t.hp > 0) { await say('효과가 없었다…'); return; }
      t.hp = Math.round(st.maxHp * it.revive);
      floatAt(t, '부활!', 'heal');
      refreshBattle();
      await say(`${josa(it.name, '을를')} 먹고 ${josa(t.name, '이가')} 일어났다!`);
    } else {
      if (it.hp) { const v = Math.min(it.hp, st.maxHp - t.hp); t.hp += v; floatAt(t, '+' + v, 'heal'); await say(`${josa(it.name, '을를')} 사용했다! ${t.name}의 HP가 ${v} 회복!`); }
      if (it.mp) { const v = Math.min(it.mp, st.maxMp - t.mp); t.mp += v; floatAt(t, '+' + v, 'heal'); await say(`${josa(it.name, '을를')} 마셨다! ${t.name}의 기력이 ${v} 회복!`); }
      refreshBattle();
    }
  } else if (act.type === 'skill') {
    const s = act.s;
    u.mp -= s.mp;
    refreshBattle();
    await say(`${u.name}의 「${s.name}」!`, 550);
    if (s.id === 'teary') {
      u.buffs.teary = 4;
      refreshBattle();
      await say(`${u.name}: "야ー!! 야ー!!" 눈물을 꾹 참고 각성했다!`);
    } else if (s.id === 'nantoka') {
      for (const h of alive(B.heroes)) {
        cureStatus(h);
        const st = h.st, v = Math.min(st.maxHp - h.hp, Math.max(15, Math.round(st.maxHp * .3)));
        h.hp += v; floatAt(h, '+' + v, 'heal');
      }
      refreshBattle();
      await say('하치와레: "어떻게든 될 거야!" 모두의 HP가 회복되었다!');
    } else if (s.id === 'encore') {
      for (const h of alive(B.heroes)) {
        cureStatus(h);
        const v = Math.min(h.st.maxHp - h.hp, Math.round(h.st.maxHp * .5));
        h.hp += v; h.buffs.song = h === u ? 4 : 3; floatAt(h, '+' + v, 'heal');
      }
      refreshBattle();
      await say('♪ 하치와레의 노래에 모두가 따라 불렀다! HP 회복 · 공격력 업!');
    } else if (s.id === 'kanpai') {
      for (const h of alive(B.heroes)) {
        cureStatus(h);
        const v = Math.min(h.st.maxHp - h.hp, Math.round(h.st.maxHp * .35));
        h.hp += v; h.mp = Math.min(h.st.maxMp, h.mp + 8); floatAt(h, '+' + v, 'heal');
      }
      refreshBattle();
      await say('쿠리만쥬: "건배ー! 프하ー!" 모두의 HP와 기력이 회복되었다!');
    } else if (s.id === 'special') {
      let rev = 0;
      for (const h of B.heroes) {
        if (h.hp <= 0) { h.hp = 1; rev++; }
        const v = Math.min(h.st.maxHp - h.hp, Math.round(h.st.maxHp * .3));
        h.hp += v; floatAt(h, '+' + v, 'heal');
      }
      refreshBattle();
      await say(`시사의 특제 라멘이 도착했다!${rev ? ` 쓰러진 동료 ${rev}명이 일어났다!` : ''} 모두 회복!`);
    } else if (s.id === 'fortress') {
      u.buffs.taunt = 4;
      for (const h of alive(B.heroes)) h.buffs.shell = h === u ? 4 : 3;
      refreshBattle();
      await say('포셰트 갑옷씨: "아무도 못 지나가요!" 적의 시선을 모으고 모두를 지킨다!');
    } else if (s.id === 'forbidden' || s.id === 'encore2') {
      const tg = alive(B.enemies);
      let total = 0;
      for (const t of tg) total += damage(u, t, s.mult).dmg;
      if (s.id === 'forbidden') for (const t of tg) t.buffs.expose = 3;
      else for (const h of alive(B.heroes)) h.buffs.song = h === u ? 4 : 3;
      refreshBattle();
      await say(s.id === 'forbidden' ? `금단의 책이 펼쳐졌다! 적 전체에게 총 ${total}의 피해 · 약점 노출!` : `♪ 앙코르! 적 전체에게 총 ${total}의 피해 · 모두 공격력 업!`);
      for (const t of tg) await checkDead(t);
    } else if (s.id === 'expose') {
      for (const e of alive(B.enemies)) e.buffs.expose = 3;
      await say('후루혼야: "약점은… 여기예요!" 적 전체가 받는 피해가 늘어났다!');
    } else if (s.id === 'read') {
      for (const h of alive(B.heroes)) { const v = Math.min(h.st.maxMp - h.mp, 8); h.mp += v; floatAt(h, '+' + v, 'heal'); }
      refreshBattle();
      await say('조용히 책장을 넘기자 모두 마음이 차분해졌다. 기력 회복!');
    } else if (s.id === 'taunt') {
      u.buffs.taunt = 4;
      refreshBattle();
      await say('포셰트 갑옷씨: "이쪽이에요!" 적의 시선이 모였다!');
    } else if (s.id === 'wall') {
      for (const h of alive(B.heroes)) h.buffs.shell = h === u ? 4 : 3;
      refreshBattle();
      await say('갑옷씨가 앞을 막아섰다! 모두 피해를 덜 받게 되었다!');
    } else if (s.id === 'song' || s.id === 'spirit' || s.id === 'dance') {
      for (const h of alive(B.heroes)) h.buffs.song = h === u ? 4 : 3;
      refreshBattle();
      await say({ song: '♪ 기타 소리에 모두 힘이 솟는다! 공격력 업!', spirit: '랏코의 기백에 모두 힘이 솟는다! 공격력 업!', dance: '♪ 우와와~ 파자마 댄스에 모두 신이 났다! 공격력 업!' }[s.id]);
    } else if (s.id === 'cute') {
      for (const e of alive(B.enemies)) e.buffs.weak = 3;
      await say('모몽가: "나 귀엽지~?" 적들이 힘이 빠졌다! (공격력 다운)');
    } else if (s.id === 'puha') {
      const v = Math.min(u.st.maxHp - u.hp, Math.round(u.st.maxHp * .4));
      u.hp += v; u.buffs.song = 4; floatAt(u, '+' + v, 'heal');
      refreshBattle();
      await say(`쿠리만쥬: "프하ー!" HP가 ${v} 회복되고 힘이 솟았다!`);
    } else if (s.id === 'snack') {
      for (const h of alive(B.heroes)) {
        const st = h.st, v = Math.min(st.maxHp - h.hp, Math.round(st.maxHp * .2));
        h.hp += v; h.mp = Math.min(st.maxMp, h.mp + 4); floatAt(h, '+' + v, 'heal');
      }
      refreshBattle();
      await say('맛있는 안주를 나눠 먹었다! 모두의 HP와 기력이 회복되었다!');
    } else if (s.id === 'cheer') {
      for (const h of alive(B.heroes)) h.buffs.shell = h === u ? 4 : 3;
      refreshBattle();
      await say('시사: "다들 힘내요ー!" 모두 피해를 덜 받게 되었다!');
    } else if (s.id === 'delivery') {
      const t = act.target && act.target.hp > 0 ? act.target : u;
      cureStatus(t);
      const v = Math.min(t.st.maxHp - t.hp, Math.round(t.st.maxHp * .6));
      t.hp += v; floatAt(t, '+' + v, 'heal');
      refreshBattle();
      await say(`따끈한 라멘 배달! ${t.name}의 HP가 ${v} 회복되었다!`);
    } else if (s.target === 'all') {
      const tg = alive(B.enemies);
      let total = 0;
      for (const t of tg) total += damage(u, t, s.mult).dmg;
      await say(`${u.name}: "${s.name}" 적 전체에게 총 ${total}의 피해!`);
      for (const t of tg) await checkDead(t);
    } else if (s.target === 'random') {
      for (let i = 0; i < s.hits; i++) {
        const t = pick(alive(B.enemies));
        if (!t) break;
        const r = damage(u, t, s.mult);
        await say(`${s.word || '핫!'} ${t.name}에게 ${r.dmg}의 피해!`, 380);
        await checkDead(t);
      }
    } else {
      const t = retarget(act.target);
      const r = damage(u, t, s.mult);
      await say(`${t.name}에게 ${r.dmg}의 큰 피해!`);
      await checkDead(t);
    }
  }
}
async function checkDead(t) {
  if (t.hp > 0 || t._dead) return;
  t._dead = true;
  refreshBattle();
  await say(`${josa(t.name, '을를')} 토벌했다!`, 500);
}

const STATUS_NAME = { poison: '독', sleep: '잠듦' };
function inflict(h, st) {
  if (!st || h.hp <= 0 || Math.random() >= st.p) return '';
  if (accOf(h.m) === 'shell') return ` (${h.name}의 조개 목걸이가 반짝! 상태이상을 막았다)`;
  if (st.kind === 'poison') { if (h.buffs.poison > 0) return ''; h.buffs.poison = 4; return ` ${josa(h.name, '은는')} 독에 걸렸다!`; }
  if (st.kind === 'sleep') { if (h.buffs.sleep > 0) return ''; h.buffs.sleep = randi(2, 3); return ` ${josa(h.name, '은는')} 잠들어 버렸다!`; }
  return '';
}
function cureStatus(h) { h.buffs.poison = 0; h.buffs.sleep = 0; }

async function enemyAct(e) {
  const targets = alive(B.heroes);
  if (!targets.length) return;
  e.acts++;
  anim(enemyEl(e), 'act');
  if (e.def.aoe && e.acts % 3 === 0) {
    await say(`${e.name}의 「${e.def.aoe}」!`, 600);
    let extra = '';
    for (const h of targets) { damage(e, h, .8); extra += inflict(h, e.def.aoeStatus); }
    await say('모두에게 큰 피해!' + extra);
  } else {
    const taunt = targets.filter(h => h.buffs.taunt > 0);
    const t = pick(taunt.length ? taunt : targets);
    const r = damage(e, t, 1);
    const extra = inflict(t, e.def.status);
    await say(`${e.name}의 공격! ${josa(t.name, '은는')} ${r.dmg}의 피해를 입었다!${extra || (Math.random() < .5 ? ' "' + pick(HERO[t.id].say.hurt) + '"' : '')}`);
  }
  for (const h of targets) {
    if (h.hp <= 0) await say(`${josa(h.name, '은는')} 쓰러지고 말았다…`, 600);
  }
}

async function endBattle(result) {
  if (result === 'win') {
    const night = isNight() && OUTDOOR.has(map.id) ? 1.2 : 1;
    const exp = Math.round(B.enemies.reduce((a, e) => a + e.def.exp * (e.shiny ? 3 : 1), 0) * cozyMult() * night * (mealOn('tairamen') ? 1.5 : 1));
    const coin = Math.round(B.enemies.reduce((a, e) => a + e.def.coin * (e.shiny ? 3 : 1), 0) * cozyMult() * night * (mealOn('pudding') ? 1.5 : 1) * (B.arena ? .6 : 1));
    if (B.arena) S.arenaWins++;
    sfx('win');
    S.coins += coin;
    for (const e of B.enemies) S.dex[e.id] = (S.dex[e.id] || 0) + 1;
    const drops = [];
    for (const e of B.enemies) if (e.shiny) {
      S.shiny[e.id] = (S.shiny[e.id] || 0) + 1;
      const it = pick(['bigherb', 'onigiri', 'cure', 'tea']); S.items[it]++; drops.push(ITEMS[it].icon + ' ' + ITEMS[it].name);
    }
    if ((S.quest === 2 && map.id === 'field') || false) S.kills += B.enemies.length;
    if (!B.arena && !B.spar) { rqProgress('kill', B.enemies.length); rqProgress('area', B.enemies.length, map.id); }
    for (const h of B.heroes) S.bond[h.id] = Math.min(100, bondPts(h.id) + (B.boss ? 3 : 1));
    await say(`승리! 경험치 ${exp}, 보수 ${coin}💰를 얻었다!${night > 1 ? ' (🌙 밤 보너스)' : ''}`, 1000);
    if (drops.length) await say(`✨ 반짝 몬스터가 ${drops.join(', ')}을(를) 떨어뜨렸다!`, 1000);
    for (const m of S.party) {
      if (B.heroes.some(h => h.m === m)) continue;
      m.exp += Math.floor(exp / 2);
      while (m.exp >= expNext(m.lv)) {
        m.exp -= expNext(m.lv);
        const before = heroStats(m); m.lv++; const after = heroStats(m);
        m.hp += after.maxHp - before.maxHp; m.mp += after.maxMp - before.maxMp;
      }
    }
    for (const h of B.heroes) {
      if (h.hp <= 0) { h.hp = 1; continue; }
      const m = h.m;
      m.exp += Math.round(exp * (accOf(m) === 'charm2' ? 1.15 : 1));
      while (m.exp >= expNext(m.lv)) {
        m.exp -= expNext(m.lv);
        const before = heroStats(m);
        m.lv++;
        const after = heroStats(m);
        m.hp += after.maxHp - before.maxHp;
        m.mp += after.maxMp - before.maxMp;
        refreshBattle();
        heroEl(h).querySelector('.pc-name small').textContent = 'Lv.' + m.lv;
        anim(heroEl(h), 'hop');
        sfx('level');
        await say(`🎉 ${h.name}의 레벨이 ${m.lv}(으)로 올랐다!`, 900);
        for (const s of HERO[m.id].skills) if (s.lv === m.lv) await say(`${s.awaken ? '🌟 각성! ' : '✨ '}${josa(h.name, '은는')} 「${s.name}」을(를) 배웠다!`, 1000);
      }
    }
  } else if (result === 'lose') {
    sfx('lose');
    await say('눈앞이 캄캄해졌다…', 1200);
  }
  if (S.meal && S.meal.left > 0) S.meal.left--;
  bEl.root.hidden = true;
  if (B.chall && result !== 'win') {
    mode = 'map';
  } else if (result === 'lose' && B.arena) {
    healAll();
    mode = 'map';
    await talk([['armor', '재대결은 아쉽게 졌지만 괜찮아요! 연습이니까요.'], ['n', '모두 회복했다. (재대결이라 보수는 잃지 않았다)']]);
  } else if (result === 'lose' && B.spar) {
    healAll();
    mode = 'map';
    await talk([['rakko', '…아직 멀었다. 더 강해져서 다시 와라.'], ['n', '모두 회복했다. (대련이라 보수는 잃지 않았다)']]);
  } else if (result === 'lose') {
    S.coins = Math.floor(S.coins / 2);
    healAll();
    enterMap('town', 4, 5, 'down');
    mode = 'map';
    await talk([['hachiware', '치이카와, 괜찮아…? 집까지 겨우 돌아왔어.'], ['chiikawa', '흐에…'], ['n', '보수의 절반을 잃어버렸다… 푹 쉬고 다시 도전하자.']]);
  } else {
    mode = 'map';
  }
  updateHud();
  checkAch();
  save();
}

/* ---------- 패널: 메뉴 · 상점 ---------- */
const panel = { el: $('#panel'), title: $('#panel-title'), tabs: $('#panel-tabs'), body: $('#panel-body'), render: null, tab: null, onClick: null };
function openPanel(title, tabs, render, onClick) {
  mode = 'panel';
  held.length = 0;
  panel.title.textContent = title;
  panel.tab = tabs ? tabs[0][0] : null;
  panel.tabs.innerHTML = tabs ? tabs.map(([k, l]) => `<button data-tab="${k}">${l}</button>`).join('') : '';
  panel.render = render; panel.onClick = onClick;
  panel.el.hidden = false;
  redrawPanel();
}
function redrawPanel() {
  panel.tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === panel.tab));
  panel.body.innerHTML = panel.render(panel.tab);
  updateHud();
}
function closePanel() { stopFishing(); panel.el.hidden = true; mode = 'map'; }
$('#panel-close').addEventListener('click', closePanel);
panel.tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { panel.tab = b.dataset.tab; redrawPanel(); } });
panel.body.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) panel.onClick(b.dataset, b); });

function memberCard(m) {
  const st = heroStats(m), h = HERO[m.id];
  return `<div class="card">
    <div class="ico wear"><img src="${heroImg(m.id)}" alt=""></div>
    <div class="main">
      <b>${h.name}</b> <span class="muted">Lv.${m.lv}</span>
      <div class="muted">HP ${m.hp}/${st.maxHp} · 기력 ${m.mp}/${st.maxMp}</div>
      <div class="bar exp"><i style="width:${m.exp / expNext(m.lv) * 100}%"></i></div>
      <div class="stats"><span>공격 ${st.atk}</span><span>방어 ${st.def}</span><span>속도 ${st.spd}</span></div>
      <div class="muted">무기 +${m.wpn} · 부적 +${m.charm} · 다음 레벨까지 ${expNext(m.lv) - m.exp}</div>
      <div class="muted">🖼️ 스킨: ${MYSKINS[m.id] ? '내 그림' : '기본'}
        <button class="btn white mini" data-a="skin" data-id="${m.id}">그림 고르기</button>
        ${MYSKINS[m.id] ? `<button class="btn white mini" data-a="skinreset" data-id="${m.id}">되돌리기</button>` : ''}</div>
      <div class="muted">장신구: ${accOf(m) ? `${ACCS[m.acc].icon} ${ACCS[m.acc].name} (${ACCS[m.acc].desc})` : '없음'}
        ${Object.keys(S.accs || {}).length ? `<button class="btn white mini" data-a="acc" data-id="${m.id}">바꾸기</button>` : ''}</div>
      <div class="skills-list">${h.skills.map(s => `<span class="${m.lv >= s.lv ? 'on' : ''}">${m.lv >= s.lv ? '✨' : '🔒'}${s.name}${m.lv >= s.lv ? '' : ' (Lv.' + s.lv + ')'}</span>`).join('')}</div>
    </div>
  </div>`;
}
function autoHeal() {
  let used = 0;
  const HEALS = ['herb', 'fish', 'bigherb', 'tai'].map(k => [k, ITEMS[k].hp]);
  const MPS = ['tea', 'shrimp'].map(k => [k, ITEMS[k].mp]);
  for (const m of activeParty()) {
    const st = heroStats(m);
    if (m.hp <= 0 && S.items.onigiri > 0) { S.items.onigiri--; m.hp = Math.round(st.maxHp * .5); used++; }
    if (m.hp <= 0) continue;
    const fill = (cur, max, list) => {
      while (cur < max) {
        const miss = max - cur, own = list.filter(([k]) => S.items[k] > 0);
        if (!own.length) break;
        const fit = own.filter(([, v]) => v <= miss).sort((a, b) => b[1] - a[1])[0] || own.sort((a, b) => a[1] - b[1])[0];
        if (!fit || (fit[1] > miss && miss < fit[1] * .5)) break;
        S.items[fit[0]]--; cur = Math.min(max, cur + fit[1]); used++;
      }
      return cur;
    };
    m.hp = fill(m.hp, st.maxHp, HEALS);
    m.mp = fill(m.mp, st.maxMp, MPS);
  }
  return used;
}
function useItemField(key, i) {
  const it = ITEMS[key], m = S.party[i], st = heroStats(m);
  if (!S.items[key]) return;
  if (it.cure) return toast('독과 잠듦은 전투 중에만 걸려요. 전투에서 써 주세요');
  if (it.revive) { if (m.hp > 0) return toast('쓰러진 동료에게만 쓸 수 있어요'); m.hp = Math.round(st.maxHp * it.revive); }
  else {
    if (m.hp <= 0) return toast('쓰러진 동료는 주먹밥으로 일으켜야 해요');
    if (it.hp) { if (m.hp >= st.maxHp) return toast('HP가 가득해요'); m.hp = Math.min(st.maxHp, m.hp + it.hp); }
    if (it.mp) { if (m.mp >= st.maxMp) return toast('기력이 가득해요'); m.mp = Math.min(st.maxMp, m.mp + it.mp); }
  }
  S.items[key]--;
  toast(`${it.icon} ${HERO[m.id].name}에게 ${josa(it.name, '을를')} 사용했다!`);
}

function openMenu() {
  openPanel('메뉴', [['party', '🐹 동료'], ['items', '🎒 아이템'], ['dex', '📖 도감'], ['ach', '🏆 업적'], ['map', '🗺️ 지도'], ['quest', '📜 의뢰'], ['sys', '⚙️ 설정']], tab => {
    if (tab === 'ach') {
      const done = ACH.filter(a => S.ach[a.id]).length;
      return `<div class="box">받은 업적 보상 <b>${done}</b> / ${ACH.length}</div>` + ACH.map(a => {
        const v = Math.min(a.now(), a.goal), ok = v >= a.goal, got = S.ach[a.id];
        const reward = `💰${fmt(a.coin)}${a.item ? ` · ${ITEMS[a.item[0]].icon}×${a.item[1]}` : ''}`;
        return `<div class="card ${got ? 'got' : ''}"><div class="ico">${got ? '🏆' : ok ? '🎁' : '🔒'}</div>
          <div class="main"><b>${a.name}</b> <span class="muted">${a.desc}</span>
            <div class="bar exp"><i style="width:${v / a.goal * 100}%"></i></div><div class="muted">${v} / ${a.goal} · 보상 ${reward}</div></div>
          ${got ? '' : `<button class="btn yellow" data-a="ach" data-id="${a.id}" ${ok ? '' : 'disabled'}>받기</button>`}</div>`;
      }).join('');
    }
    if (tab === 'map') {
      return `<div class="box">한 번 가 본 곳으로 바로 이동할 수 있어요.</div>` + Object.entries(TRAVEL).map(([id, [name]]) =>
        `<div class="card"><div class="ico">${S.visited[id] ? '📍' : '❔'}</div><div class="main"><b>${S.visited[id] ? name : '???'}</b>${S.map === id ? ' <span class="muted">(지금 여기)</span>' : ''}</div>
        ${S.visited[id] && S.map !== id ? `<button class="btn blue" data-a="travel" data-id="${id}">이동</button>` : ''}</div>`).join('');
    }
    if (tab === 'dex') {
      const list = DEX.flatMap(([area, ids]) => ids.map(id => [area, id]));
      const found = list.filter(([, id]) => S.dex[id]).length;
      return `<div class="box">토벌한 몬스터 <b>${found}</b> / ${list.length}${found === list.length ? ' · 🏆 도감 완성!' : ''}</div><div class="dex">${list.map(([area, id]) => {
        const e = EN[id], n = S.dex[id];
        const sh = S.shiny[id] || 0;
        return `<div class="dex-c ${n ? '' : 'unknown'} ${e.boss ? 'boss' : ''} ${sh ? 'has-shiny' : ''}">${n ? enemyArt(e, sh > 0) : `<img src="img/${e.img}.png" alt="">`}<b>${n ? e.n : '???'}</b><small>${area}${n ? ` · ${n}회` : ''}${sh ? ` · ✨${sh}` : ''}</small>${n ? `<small>HP ${e.hp} · 공격 ${e.atk}</small>` : ''}</div>`;
      }).join('')}</div>`;
    }
    if (tab === 'party') {
      return `<div class="box muted">함께 다닐 동료는 최대 ${PARTY_MAX}명이에요. 쉬는 동료도 경험치를 절반 받아요.</div>` +
        S.party.map(m => memberCard(m).replace('</div>\n  </div>', `<div class="use-row"><button class="btn ${S.active.includes(m.id) ? 'pink' : 'white'}" data-a="toggle" data-id="${m.id}">${S.active.includes(m.id) ? '✅ 함께 가는 중' : '💤 쉬는 중 (눌러서 함께 가기)'}</button></div></div>\n  </div>`)).join('');
    }
    if (tab === 'items') {
      const own = Object.keys(ITEMS).filter(k => S.items[k] > 0);
      if (!own.length) return '<div class="box">가진 아이템이 없어요. 도구점에서 살 수 있어요.</div>';
      return `<div class="box"><div class="row"><button class="btn blue" data-a="autoheal">🩹 한 번에 회복</button></div>
        <p class="muted">함께 가는 동료를 가진 아이템으로 알맞게 회복해요. 쓰러진 동료는 주먹밥으로 일으켜요.</p></div>` + own.map(k => `<div class="card"><div class="ico">${ITEMS[k].icon}</div><div class="main">
        <b>${ITEMS[k].name}</b> <span class="muted">×${S.items[k]}</span><div class="muted">${ITEMS[k].desc}</div>
        <div class="use-row">${S.party.map((m, i) => `<button class="btn" data-a="use" data-k="${k}" data-i="${i}">${HERO[m.id].name}</button>`).join('')}</div>
      </div></div>`).join('');
    }
    if (tab === 'quest') {
      const qs = [[1, '풀뽑기 의뢰'], [2, '풀숲의 키메라 토벌'], [3, '숲의 주인 토벌'], [4, '토벌 자격 시험'], [6, '특별 의뢰: 바닷가의 세이렌'], [7, '특별 의뢰: 유적의 스핑크스'], [9, '특별 의뢰: 마녀의 숲의 마녀'], [10, '토벌 1급 시험: 진짜 크고 강한 녀석']];
      return `<div class="box"><h3>지금 할 일</h3>${objective()}${S.repeat && S.rq ? `<div class="row" style="margin-top:6px"><button class="btn white" data-a="rqdrop">오늘의 의뢰 포기하기</button></div>` : ''}</div>
        <div class="box muted">📅 연속 출석 ${S.streak || 0}일 · 오늘의 의뢰 완료 ${S.rqDone || 0}회</div>
        <div class="box"><h3>이야기 진행</h3><ul class="quest-list">${qs.map(([n, q]) =>
          `<li class="${S.quest > n ? 'done' : S.quest === n ? 'now' : ''}">${S.quest > n ? '✅' : S.quest === n ? '▶' : '·'} ${q}</li>`).join('')}</ul></div>
        <div class="box"><h3>동료 (${S.party.length}/${Object.keys(HERO).length})</h3><ul class="quest-list">${[
          ['usagi', '풀숲의 수상한 토끼 (풀숲 토벌 의뢰 중)'], ['momonga', '마을 연못가의 모몽가 (풀숲 토벌 의뢰 이후)'],
          ['shisa', '라멘 가게의 시사 (숲의 주인 토벌 이후)'], ['kuri', '라멘 가게 앞 쿠리만쥬 (자격 시험 중)'], ['rakko', '마을의 랏코 (토벌 5급 합격 이후)'],
          ['furuhon', '마을 서쪽의 고서점 주인 (자격 시험 중)'], ['pajama', '바닷가에서 공연 중인 무리'], ['pochette', '유적에서 길을 잃은 누군가']]
          .map(([id, hint]) => `<li>${S.flags[id] ? '✅ ' + HERO[id].name : '❔ ' + hint}</li>`).join('')}</ul></div>
        <div class="box muted">보수 ${fmt(S.coins)}💰 · 걸음 수 ${fmt(S.steps)} · 플레이 ${Math.floor(S.playTime / 60)}분</div>`;
    }
    return `<div class="box"><h3>저장</h3><p class="muted">맵을 옮기거나 전투가 끝나면 자동 저장돼요. 치이카와네 집에서 쉬어도 저장돼요.</p>
      <div class="row"><button class="btn blue" data-a="save">지금 저장</button><button class="btn white" data-a="title">타이틀로</button></div></div>
      <div class="box"><h3>💾 저장 코드</h3><p class="muted">다른 기기나 브라우저로 옮길 때 써요. 코드를 복사해 두었다가 그곳에서 붙여 넣고 「불러오기」를 누르세요.</p>
        <textarea id="save-code" rows="3" placeholder="여기에 저장 코드를 붙여 넣으세요"></textarea>
        <div class="row"><button class="btn yellow" data-a="export">코드 만들기·복사</button><button class="btn white" data-a="import">불러오기</button></div></div>
      <div class="box"><h3>게임 설정</h3>
        <div class="row"><button class="btn ${S.bgm ? 'pink' : 'white'}" data-a="bgm">🎵 배경음악 ${S.bgm ? 'ON' : 'OFF'}</button>
        <button class="btn ${S.minimap ? 'pink' : 'white'}" data-a="minimap">🗺️ 미니맵 ${S.minimap ? 'ON' : 'OFF'}</button></div>
        <h3 style="margin-top:10px">🖼️ 내 그림 스킨</h3>
        <p class="muted">메뉴 → 동료의 「그림 고르기」로 내가 그린 그림이나 가진 그림을 동료 모습으로 쓸 수 있어요. 그림은 이 기기에만 저장되고 저장 코드에는 들어가지 않아요.</p>
        <div class="row"><button class="btn ${S.skinCutBg !== false ? 'pink' : 'white'}" data-a="cutbg">흰 배경 자동으로 지우기 ${S.skinCutBg !== false ? 'ON' : 'OFF'}</button></div>
        <h3 style="margin-top:10px">🎨 화면 스킨</h3>
        <div class="row theme-row">${Object.entries(THEMES).map(([k, t]) => `<button class="btn ${S.theme === k ? 'on' : 'white'}" data-a="theme" data-k="${k}" style="background:${t.bg};${S.theme === k ? 'outline:3px solid var(--ink);' : ''}"><span class="swatch" style="background:${t.pink}"></span>${t.name}</button>`).join('')}</div>
        <div class="row" style="margin-top:8px"><button class="btn blue" data-a="photo">📸 사진 찍기</button></div>
        <div class="row" style="margin-top:6px"><button class="btn ${S.sound ? 'pink' : 'white'}" data-a="sound">🔊 효과음 ${S.sound ? 'ON' : 'OFF'}</button>
        <button class="btn ${S.speed > 1 ? 'yellow' : 'white'}" data-a="speed">⏩ 전투 속도 ${S.speed}×</button></div>
        <p class="muted">전투 속도와 자동 전투는 전투 화면 위쪽 버튼으로도 바꿀 수 있어요.</p></div>
      <div class="box"><h3>조작법</h3><p class="muted">이동: 방향키·WASD 또는 화면 왼쪽 아래 버튼<br>조사·대화: Space·Enter 또는 「조사」 버튼<br>메뉴: Esc</p></div>
      <div class="box"><p class="muted">비영리 팬메이드 게임 · 원작: 나가노 「먼가 작고 귀여운 녀석」</p></div>`;
  }, d => {
    if (d.a === 'use') { useItemField(d.k, +d.i); redrawPanel(); }
    else if (d.a === 'autoheal') { const n = autoHeal(); toast(n ? `🩹 아이템 ${n}개로 모두 회복했어요` : '회복할 동료가 없거나 아이템이 부족해요'); save(); redrawPanel(); }
    else if (d.a === 'toggle') {
      const i = S.active.indexOf(d.id);
      if (i >= 0) { if (S.active.length <= 1) return toast('한 명은 함께 가야 해요'); S.active.splice(i, 1); }
      else { if (S.active.length >= PARTY_MAX) return toast(`최대 ${PARTY_MAX}명까지 함께 갈 수 있어요`); S.active.push(d.id); }
      resetChain(); save(); redrawPanel();
    }
    else if (d.a === 'skin') { skinTarget = d.id; skinInput.click(); }
    else if (d.a === 'skinreset') { delete MYSKINS[d.id]; saveSkins(); toast(`${HERO[d.id].name}의 모습을 기본으로 되돌렸어요`); redrawPanel(); }
    else if (d.a === 'acc') {
      const m = S.party.find(x => x.id === d.id);
      const free = id => (S.accs[id] || 0) - S.party.filter(x => x !== m && x.acc === id).length;
      const list = ['', ...Object.keys(ACCS).filter(id => free(id) > 0)];
      m.acc = list[(list.indexOf(accOf(m)) + 1) % list.length];
      const st = heroStats(m); m.hp = Math.min(m.hp, st.maxHp);
      toast(m.acc ? `${ACCS[m.acc].icon} ${HERO[m.id].name}: ${ACCS[m.acc].name} 장착` : `${HERO[m.id].name}: 장신구 해제`);
      save(); redrawPanel();
    }
    else if (d.a === 'save') { save(); toast('저장했어요!'); }
    else if (d.a === 'rqdrop') { S.repeat = false; S.rq = null; toast('의뢰를 포기했어요. 게시판에서 새 의뢰를 받을 수 있어요'); save(); redrawPanel(); updateHud(); }
    else if (d.a === 'sound') { S.sound = !S.sound; sfx('menu'); redrawPanel(); }
    else if (d.a === 'bgm') { S.bgm = !S.bgm; if (!S.bgm) bgmStop(); redrawPanel(); }
    else if (d.a === 'minimap') { S.minimap = !S.minimap; redrawPanel(); }
    else if (d.a === 'cutbg') { S.skinCutBg = S.skinCutBg === false; save(); redrawPanel(); }
    else if (d.a === 'theme') { S.theme = d.k; applyTheme(); save(); redrawPanel(); }
    else if (d.a === 'photo') { closePanel(); takePhoto(); }
    else if (d.a === 'speed') { S.speed = S.speed >= 3 ? 1 : S.speed + 1; redrawPanel(); }
    else if (d.a === 'ach') {
      const a = ACH.find(x => x.id === d.id);
      if (a && !S.ach[a.id] && a.now() >= a.goal) {
        S.ach[a.id] = true; S.coins += a.coin;
        if (a.item) S.items[a.item[0]] += a.item[1];
        sfx('level'); toast(`🏆 「${a.name}」 보상을 받았다!`); save(); redrawPanel();
      }
    }
    else if (d.a === 'travel') {
      const [, x, y] = TRAVEL[d.id];
      closePanel();
      changeMap({ to: d.id, tx: x, ty: y });
    }
    else if (d.a === 'title') { save(); location.reload(); }
    else if (d.a === 'export') {
      save();
      const code = 'CKW1' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
      const ta = $('#save-code'); ta.value = code; ta.select();
      (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => toast('저장 코드를 복사했어요!'), () => toast('코드를 길게 눌러 직접 복사해 주세요'));
    }
    else if (d.a === 'import') {
      const raw = $('#save-code').value.trim();
      try {
        if (!raw.startsWith('CKW1')) throw 0;
        const data = JSON.parse(decodeURIComponent(escape(atob(raw.slice(4)))));
        if (!Array.isArray(data.party) || !data.party.length) throw 0;
        if (!confirm('지금 진행 상황을 이 저장 코드로 바꿀까요?')) return;
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        location.reload();
      } catch (e) { toast('저장 코드가 올바르지 않아요'); }
    }
  });
}

async function restAtHome() {
  closePanel();
  healAll();
  save();
  $('#fade').classList.add('on'); await sleep(500); $('#fade').classList.remove('on');
  await talk([['chiikawa', '쿨… 쿨…'], ['n', '푹 쉬었다! HP와 기력이 모두 회복되었다.\n(진행 상황을 저장했다)']]);
}
function openHome() {
  sfx('menu');
  openPanel('치이카와네 집', [['rest', '🛏️ 쉬기'], ['cook', '🍳 요리'], ['friend', '💕 친구'], ['decor', '🪴 꾸미기']], tab => {
    if (tab === 'friend') {
      return `<div class="box">간식을 주거나 함께 싸우면 친밀도가 올라요. 하트 하나마다 <b>HP·공격·방어 +5%</b> (최대 ♥3).
        <p class="muted">간식 한 번에 💰${GIFT_PRICE} · 친밀도 +5 · 보유 💰${fmt(S.coins)}</p></div>` +
        S.party.map(m => {
          const p = bondPts(m.id), lv = bondLv(m.id), next = BOND_STEPS[lv];
          return `<div class="card"><div class="ico"><img src="${HERO_IMG[m.id]}" alt=""></div>
            <div class="main"><b>${HERO[m.id].name}</b> <span class="hearts">${'♥'.repeat(lv)}${'♡'.repeat(3 - lv)}</span>
              <div class="bar heart"><i style="width:${next ? (p / next * 100) : 100}%"></i></div>
              <div class="muted">친밀도 ${p}${next ? ` / 다음 하트까지 ${next - p}` : ' · 최고!'}</div></div>
            <button class="btn pink" data-a="gift" data-id="${m.id}" ${p >= 100 || S.coins < GIFT_PRICE ? 'disabled' : ''}>🍡 간식</button></div>`;
        }).join('');
    }
    const n = Object.keys(S.decor).length;
    if (tab === 'cook') {
      const cur = S.meal && S.meal.left > 0 ? RECIPES.find(x => x.id === S.meal.id) : null;
      return `<div class="box">${cur ? `지금 먹은 요리: ${cur.icon} <b>${cur.name}</b> (${cur.desc}, 남은 전투 ${S.meal.left}회)` : '아직 먹은 요리가 없어요.'}
        <p class="muted">요리는 한 번에 하나만 효과가 있어요. 새로 먹으면 바뀌어요. 재료는 바닷가 낚시로 얻어요.</p>
        <p class="muted">가방: 🐟 구운 전갱이 ${S.items.fish} · 🍤 새우튀김 ${S.items.shrimp} · 🐡 도미 구이 ${S.items.tai} · 💰 ${fmt(S.coins)}</p></div>` +
        RECIPES.map(r => {
          const ok = S.coins >= r.coin && Object.entries(r.need).every(([k, v]) => S.items[k] >= v);
          const need = [...Object.entries(r.need).map(([k, v]) => `${ITEMS[k].icon}×${v}`), r.coin ? `💰${fmt(r.coin)}` : ''].filter(Boolean).join(' ');
          return `<div class="card"><div class="ico">${r.icon}</div><div class="main"><b>${r.name}</b>
            <div class="muted">${r.desc} · 다음 전투 ${r.battles}회</div><div class="muted">재료: ${need}</div></div>
            <button class="btn yellow" data-a="cook" data-id="${r.id}" ${ok ? '' : 'disabled'}>만들어 먹기</button></div>`;
        }).join('');
    }
    if (tab === 'rest') return `<div class="box" style="text-align:center">
      <div style="font-size:50px">🛏️</div><p>폭신한 이불에서 푹 자면<br><b>모두의 HP와 기력이 회복</b>되고 저장돼요.</p>
      <div class="row"><button class="btn blue" data-a="rest">푹 쉬기</button></div></div>
      <div class="box">🏡 아늑함 Lv.${n} · 경험치·보수 <b>+${Math.round((cozyMult() - 1) * 100)}%</b><p class="muted">「꾸미기」에서 가구를 사면 집 앞마당에 놓이고 아늑함이 올라가요.</p></div>`;
    return `<div class="box">보유 보수 <b>${fmt(S.coins)}💰</b> · 가구 하나당 경험치·보수 +3%</div>` + DECOR.map(d => `<div class="card">
      <div class="ico">${d.icon}</div>
      <div class="main"><b>${d.name}</b><div class="muted">${S.decor[d.id] ? '✅ 앞마당에 놓았어요' : '집 앞마당에 놓을 수 있어요'}</div></div>
      ${S.decor[d.id] ? '' : `<button class="btn yellow" data-a="decor" data-id="${d.id}" ${S.coins < d.price ? 'disabled' : ''}>사기<small>💰 ${fmt(d.price)}</small></button>`}
    </div>`).join('');
  }, d => {
    if (d.a === 'rest') restAtHome();
    else if (d.a === 'gift') {
      if (S.coins < GIFT_PRICE || bondPts(d.id) >= 100) return;
      const before = bondLv(d.id);
      S.coins -= GIFT_PRICE; S.gifts++;
      S.bond[d.id] = Math.min(100, bondPts(d.id) + 5);
      const up = bondLv(d.id) > before;
      sfx(up ? 'level' : 'heal');
      toast(`🍡 ${HERO[d.id].name}: "${pick(GIFT_LINES[d.id])}"${up ? `<br><small>💕 친밀도 ♥${bondLv(d.id)} 달성! 능력치 업</small>` : ''}`);
      checkAch(); save(); redrawPanel();
    }
    else if (d.a === 'cook') {
      const r = RECIPES.find(x => x.id === d.id);
      if (!r || S.coins < r.coin || !Object.entries(r.need).every(([k, v]) => S.items[k] >= v)) return;
      S.coins -= r.coin;
      for (const [k, v] of Object.entries(r.need)) S.items[k] -= v;
      S.meal = { id: r.id, left: r.battles };
      S.cooked++;
      sfx('heal');
      toast(`${r.icon} ${r.name} 완성! 냠냠…<br><small>${r.desc} (전투 ${r.battles}회)</small>`);
      checkAch(); save(); redrawPanel();
    }
    else if (d.a === 'decor') {
      const it = DECOR.find(x => x.id === d.id);
      if (S.coins >= it.price && !S.decor[it.id]) { S.coins -= it.price; S.decor[it.id] = true; sfx('coin'); toast(`${it.icon} ${josa(it.name, '을를')} 들여놓았다!`); checkAch(); save(); redrawPanel(); }
    }
  });
}

function openShop() {
  openPanel('도구점', [['items', '🎒 도구'], ['equip', '🗡️ 장비 강화']], tab => {
    let h = `<div class="box">보유 보수: <b>${fmt(S.coins)}💰</b></div>`;
    if (tab === 'items') {
      h += Object.entries(ITEMS).filter(([, it]) => it.shop !== false).map(([k, it]) => `<div class="card"><div class="ico">${it.icon}</div>
        <div class="main"><b>${it.name}</b> <span class="muted">보유 ${S.items[k]}</span><div class="muted">${it.desc}</div></div>
        <button class="btn yellow" data-a="buy" data-k="${k}" ${S.coins < it.price ? 'disabled' : ''}>사기<small>💰 ${it.price}</small></button></div>`).join('');
    } else {
      h += S.party.map((m, i) => {
        const wc = wpnCost(m.wpn), cc = charmCost(m.charm);
        return `<div class="card"><div class="ico"><img src="${HERO_IMG[m.id]}" alt=""></div>
          <div class="main"><b>${HERO[m.id].name}</b>
            <div class="muted">무기 +${m.wpn} (공격 +${m.wpn * 3}) · 부적 +${m.charm} (방어 +${m.charm * 2})</div>
            <div class="use-row">
              <button class="btn pink" data-a="wpn" data-i="${i}" ${m.wpn >= EQUIP_MAX || S.coins < wc ? 'disabled' : ''}>무기 강화 ${m.wpn >= EQUIP_MAX ? 'MAX' : wc + '💰'}</button>
              <button class="btn blue" data-a="charm" data-i="${i}" ${m.charm >= EQUIP_MAX || S.coins < cc ? 'disabled' : ''}>부적 강화 ${m.charm >= EQUIP_MAX ? 'MAX' : cc + '💰'}</button>
            </div></div></div>`;
      }).join('');
      h += '<p class="muted" style="text-align:center">갑옷씨가 하나하나 정성껏 손봐 준대요</p>';
    }
    return h;
  }, d => {
    if (d.a === 'buy') { const it = ITEMS[d.k]; if (S.coins >= it.price) { S.coins -= it.price; S.items[d.k]++; toast(`${it.icon} ${josa(it.name, '을를')} 샀다!`); } }
    else if (d.a === 'wpn') { const m = S.party[+d.i], c = wpnCost(m.wpn); if (S.coins >= c && m.wpn < EQUIP_MAX) { S.coins -= c; m.wpn++; toast('🗡️ 무기가 튼튼해졌다!'); } }
    else if (d.a === 'charm') { const m = S.party[+d.i], c = charmCost(m.charm); if (S.coins >= c && m.charm < EQUIP_MAX) { S.coins -= c; m.charm++; toast('🧿 부적이 반짝인다!'); } }
    redrawPanel();
  });
}

function openRamen() {
  openPanel('라멘 가게', null, () => `
    <div class="box" style="text-align:center">
      <div style="font-size:54px">🍜</div>
      <p>김이 모락모락 나는 라멘. 다 먹으면 모두의<br><b>HP와 기력이 완전히 회복</b>돼요.</p>
      <p class="muted">보유 보수: ${fmt(S.coins)}💰</p>
      <div class="row"><button class="btn yellow" data-a="eat" ${S.coins < RAMEN_PRICE ? 'disabled' : ''}>라멘 먹기 (💰 ${RAMEN_PRICE})</button></div>
    </div>
    <div class="card"><div class="ico"><img src="img/npc_kuri.png" alt=""></div><div class="main"><b>쿠리만쥬</b><div class="muted">"여기 라멘은 국물이 진짜라고. 프하ー!"</div></div></div>`,
  d => {
    if (d.a === 'eat' && S.coins >= RAMEN_PRICE) {
      S.coins -= RAMEN_PRICE;
      healAll();
      for (const m of S.party) if (m.hp <= 0) m.hp = heroStats(m).maxHp;
      toast('🍜 후루룩… 맛있다~! 모두 회복했다!');
      redrawPanel();
    }
  });
}

/* ---------- 낚시 ---------- */
const CATCHES = [
  { p: .45, name: '전갱이', icon: '🐟', item: 'fish' },
  { p: .25, name: '새우', icon: '🦐', item: 'shrimp' },
  { p: .05, name: '커다란 도미', icon: '🐡', item: 'tai' },
  { p: .15, name: '반짝 조개', icon: '🐚', coin: true },
  { p: .10, name: '낡은 장화', icon: '👢' },
];
const F = { phase: 'idle', pos: 0, dir: 1, zone: 40, raf: 0, timer: 0, last: 0, msg: '', ico: '🎣' };
function stopFishing() {
  cancelAnimationFrame(F.raf); clearTimeout(F.timer);
  F.phase = 'idle';
}
function fishSet(msg, ico) {
  F.msg = msg; if (ico) F.ico = ico;
  const m = $('#fish-msg'), i = $('#fish-ico'), b = $('#fish-btn');
  if (m) m.textContent = msg;
  if (i) i.textContent = F.ico;
  if (b) b.textContent = F.phase === 'idle' ? '🎣 던지기' : '❗ 낚아채기!';
}
function fishTick(now) {
  const dt = Math.min(.05, (now - F.last) / 1000); F.last = now;
  F.pos += F.dir * 140 * dt;
  if (F.pos > 100) { F.pos = 100; F.dir = -1; } else if (F.pos < 0) { F.pos = 0; F.dir = 1; }
  const n = $('#fish-needle'); if (n) n.style.left = F.pos + '%';
  F.raf = requestAnimationFrame(fishTick);
}
function fishAction() {
  if (F.phase === 'idle') {
    F.phase = 'wait';
    fishSet('찌를 던졌다… 입질을 기다리는 중', '🎣');
    F.timer = setTimeout(() => {
      F.phase = 'bite';
      F.zone = rand(8, 74); F.pos = rand(0, 100);
      const z = $('#fish-zone'); if (z) z.style.left = F.zone + '%';
      fishSet('입질이 왔다! 초록 칸에서 낚아채!', '❗');
      F.last = performance.now(); F.raf = requestAnimationFrame(fishTick);
      F.timer = setTimeout(() => { stopFishing(); fishSet('놓쳤다… 물고기가 도망갔다', '💨'); }, 2600);
    }, rand(800, 2200));
  } else if (F.phase === 'wait') {
    stopFishing();
    fishSet('너무 서둘렀다! 물고기가 놀라서 도망갔다', '💦');
  } else if (F.phase === 'bite') {
    const hitZone = F.pos >= F.zone && F.pos <= F.zone + 18;
    stopFishing();
    if (!hitZone) { fishSet('아깝다! 타이밍이 어긋났다', '💦'); return; }
    let r = Math.random(), c = CATCHES[0];
    for (const x of CATCHES) { if ((r -= x.p) <= 0) { c = x; break; } }
    S.fished++;
    rqProgress('fish', 1);
    if (c.item) S.items[c.item]++;
    let extra = '';
    if (c.coin) { const v = 80 + activeParty()[0].lv * 5; S.coins += v; extra = ` (+${v}💰)`; }
    fishSet(`${c.icon} ${josa(c.name, '을를')} 낚았다!${extra}${c.item ? ' → ' + ITEMS[c.item].name : ''}`, c.icon);
    redrawPanel();
  }
}
function openFishing() {
  stopFishing();
  F.msg = '바다에 찌를 던져 보자!'; F.ico = '🎣';
  openPanel('바닷가 낚시', null, () => `
    <div class="box" style="text-align:center">
      <div class="fish-ico" id="fish-ico">${F.ico}</div>
      <p id="fish-msg">${F.msg}</p>
      <div class="fish-bar"><div class="fish-zone" id="fish-zone" style="left:${F.zone}%"></div><div class="fish-needle" id="fish-needle" style="left:${F.pos}%"></div></div>
      <div class="row"><button class="btn blue" id="fish-btn" data-a="fish">${F.phase === 'idle' ? '🎣 던지기' : '❗ 낚아채기!'}</button></div>
      <p class="muted">입질이 오면 바늘이 초록 칸에 있을 때 낚아채세요.</p>
    </div>
    <div class="box"><h3>가방 속 해산물</h3>
      <p>🐟 구운 전갱이 ×${S.items.fish} · 🍤 새우튀김 ×${S.items.shrimp} · 🐡 도미 구이 ×${S.items.tai}</p>
      <p class="muted">지금까지 ${S.fished}번 낚았어요. 해산물은 아이템으로 쓸 수 있어요.</p>
    </div>`, d => { if (d.a === 'fish') fishAction(); });
}

/* ---------- 입력 ---------- */
const KEYDIR = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
function press(dir) { if (!held.includes(dir)) held.push(dir); }
function release(dir) { const i = held.indexOf(dir); if (i >= 0) held.splice(i, 1); }
function actionKey() {
  if (mode === 'dialog') nextLine();
  else if (mode === 'map' && !rt.moving) interact();
}
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (KEYDIR[e.key]) { if (mode === 'map') press(KEYDIR[e.key]); e.preventDefault(); return; }
  if (e.repeat) return;
  if (mode === 'panel' && $('#fish-btn') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); fishAction(); return; }
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'z' || e.key === 'Z') { e.preventDefault(); actionKey(); }
  else if (e.key === 'Escape' || e.key === 'x' || e.key === 'X' || e.key === 'm' || e.key === 'M') {
    if (mode === 'panel') closePanel();
    else if (mode === 'map') openMenu();
  }
});
window.addEventListener('keyup', e => { if (KEYDIR[e.key]) release(KEYDIR[e.key]); });
window.addEventListener('blur', () => { held.length = 0; });

document.querySelectorAll('#pad button').forEach(b => {
  const d = b.dataset.d;
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); if (mode === 'map') press(d); });
  const up = () => { b.classList.remove('on'); release(d); };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
});
const btnA = $('#btn-a');
btnA.addEventListener('pointerdown', e => { e.preventDefault(); btnA.classList.add('on'); actionKey(); });
btnA.addEventListener('pointerup', () => btnA.classList.remove('on'));
btnA.addEventListener('pointercancel', () => btnA.classList.remove('on'));
$('#dialog').addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'dialog') nextLine(); });
$('#hud-menu').addEventListener('click', () => { if (mode === 'map') openMenu(); });

document.addEventListener('visibilitychange', () => { if (document.hidden && S && mode !== 'title') save(); });

/* ---------- 시작 ---------- */
const dayStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
async function dailyLogin() {
  const now = new Date(), today = dayStr(now);
  if (S.lastLogin === today) return;
  const y = new Date(now); y.setDate(y.getDate() - 1);
  S.streak = S.lastLogin === dayStr(y) ? (S.streak || 0) + 1 : 1;
  S.lastLogin = today;
  const day = (S.streak - 1) % 7 + 1;
  const coin = 100 * day + 50 * Math.max(0, S.quest - 1);
  const item = day === 7 ? ['onigiri', 3] : day % 2 ? ['herb', 3] : ['cure', 2];
  S.coins += coin; S.items[item[0]] += item[1];
  save(); updateHud(); sfx('coin');
  await talk([['n', `📅 출석 보상! (연속 ${S.streak}일째)\n💰${fmt(coin)} 과 ${ITEMS[item[0]].icon} ${ITEMS[item[0]].name} ×${item[1]}을 받았다!${day === 7 ? '\n🎉 7일째 특별 보상!' : ''}`]]);
  checkAch();
}
async function startGame(fresh) {
  S = fresh ? freshState() : (load() || freshState());
  $('#title').hidden = true;
  applyTheme();
  enterMap(S.map, S.x, S.y, S.dir);
  mode = 'map';
  if (fresh) {
    save();
    await talk([
      ['n', '여기는 먼가 작고 귀여운 녀석들이 사는 세계.'],
      ['n', '모두 노동 게시판에서 일을 받고, 보수로 맛있는 걸 사 먹으며 살아간다.'],
      ['hachiware', '치이카와~! 좋은 아침!'],
      ['chiikawa', '…!! (꾸벅)'],
      ['hachiware', '노동 게시판에 새 일이 올라왔대! 같이 보러 가자!'],
      ['chiikawa', '와…!'],
      ['n', '노동 게시판은 집 오른쪽에 있다. 앞에 서서 「조사」를 눌러 보자.'],
    ]);
  }
  await dailyLogin();
}
$('#t-new').addEventListener('click', () => {
  if (hasSave() && !confirm('저장된 데이터가 있어요. 처음부터 시작할까요?')) return;
  startGame(true);
});
$('#t-cont').addEventListener('click', () => startGame(false));
$('#t-cont').hidden = !hasSave();

resize();
document.fonts && document.fonts.ready.then(() => { for (const k in MAPS) MAPS[k].canvas = null; if (map) prerender(map); });
requestAnimationFrame(frame);
