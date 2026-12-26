'use strict';
const APP_VERSION = '6.3.3';
const STORE_KEY = 'manabi_v2'; // 5.0.0: 着せ替え・出題構成の刷新に伴い新しい保存領域を使う

/* ========== テーマ(子どもごとの見た目) ========== */
const THEMES = {
  ohisama: { name: 'おひさま', bg: '#fff8ec', card: '#ffffff', ink: '#3b2f2a', sub: '#8a7a70', line: '#f0e2cf', accent: '#ff9f2e', accent2: '#4aa8ff' },
  sora:    { name: 'そら',     bg: '#eaf5ff', card: '#ffffff', ink: '#1d3557', sub: '#6b8199', line: '#cfe3f5', accent: '#2f8de4', accent2: '#ff8a3d' },
  sakura:  { name: 'さくら',   bg: '#fff0f5', card: '#ffffff', ink: '#4a2635', sub: '#9a7584', line: '#f6d6e2', accent: '#ff5d8f', accent2: '#9b7bff' },
  mori:    { name: 'もり',     bg: '#eef9ee', card: '#ffffff', ink: '#23402a', sub: '#6f8a74', line: '#cfe9cf', accent: '#2fae63', accent2: '#ff9f2e' },
  yume:    { name: 'ゆめ',     bg: '#f4effe', card: '#ffffff', ink: '#33265a', sub: '#7f74a3', line: '#e1d8f7', accent: '#8b63f5', accent2: '#ff6f91' },
  uchu:    { name: 'うちゅう', bg: '#1d2042', card: '#2c305f', ink: '#f4f1ff', sub: '#a9aed8', line: '#14173a', accent: '#ffc83d', accent2: '#5fd0ff' },
};
function applyTheme(p) {
  const t = THEMES[(p && p.theme) || 'ohisama'] || THEMES.ohisama;
  const r = document.documentElement.style;
  ['bg', 'card', 'ink', 'sub', 'line', 'accent', 'accent2'].forEach(k => r.setProperty('--' + k, t[k]));
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = t.bg;
}

/* ========== 保存データ ========== */
const AVATARS = ['🐱', '🐶', '🐰', '🐻', '🐼', '🦊', '🐸', '🐧'];
function defaultData() {
  return {
    pin: null,
    profiles: [],
    usage: {},   // { profileId: { date, sec, bonusSec } }
    records: {}, // { profileId: { levelId: { best, time } } }
    zukan: {},   // { profileId: { monsterId: { n, kira, first } } }
    closet: {},  // { profileId: { itemId: { n, kira, first } } }  きせかえ
    kparts: {}, kanji: {}, krec: {},  // かんじの パーツ・ずかん・きろく
    hira: {}, isle: {},  // ひらめきラボ・まなびじま
    outfit: {},  // { profileId: { hair, top, bottom, dress, shoes, acc, hand, bg } }
    ta: {},      // { profileId: { levelId: best } }
  };
}
let DB;
function load() {
  try { DB = JSON.parse(localStorage.getItem(STORE_KEY)) || defaultData(); }
  catch (e) { DB = defaultData(); }
  // 古いバージョンのデータに足りない項目を補う
  DB.zukan = DB.zukan || {}; DB.ta = DB.ta || {}; DB.closet = DB.closet || {}; DB.outfit = DB.outfit || {}; DB.kparts = DB.kparts || {}; DB.kanji = DB.kanji || {}; DB.krec = DB.krec || {}; DB.records = DB.records || {}; DB.usage = DB.usage || {}; DB.hira = DB.hira || {}; DB.isle = DB.isle || {};
  DB.profiles.forEach((p, i) => { if (!p.theme) p.theme = ['sora', 'sakura', 'mori', 'yume'][i % 4]; if (p.title === undefined) p.title = ''; if (!p.style) p.style = p.id === 'p2' ? 'dressup' : 'monster';
    if (!p.lv) p.lv = Math.min(6, Math.max(1, p.grade || 1));
    if (!p.klv) p.klv = p.lv;
    if (p.bday === undefined) p.bday = ''; });
}
// ブラウザと ホーム画面アプリなど、まどが 2つ あっても ふるい ほうが あたらしい きろくを うわがき しないように、
// ほぞんの たびに ばんごう(_rev)を ふやし、じぶんより あたらしい ばんごうが 保存されていたら うわがき せずに よみなおす
function save() {
  try {
    const cur = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (cur && (cur._rev || 0) > (DB._rev || 0)) { load(); return; }
    DB._rev = (DB._rev || 0) + 1;
    localStorage.setItem(STORE_KEY, JSON.stringify(DB));
  } catch (e) {}
}
function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function usageOf(pid) {
  const t = today();
  let u = DB.usage[pid];
  if (!u || u.date !== t) { u = DB.usage[pid] = { date: t, sec: 0, bonusSec: 0 }; }
  return u;
}
function limitSec(p) { return p.limitMin * 60 + usageOf(p.id).bonusSec; }
function remainSec(p) { return Math.max(0, limitSec(p) - usageOf(p.id).sec); }
function fmt(sec) {
  sec = Math.ceil(sec);
  const m = Math.floor(sec / 60), s = sec % 60;
  return m + 'ふん' + String(s).padStart(2, '0') + 'びょう';
}
function profile(id) { return DB.profiles.find(p => p.id === id); }
function zukanOf(pid) { return DB.zukan[pid] = DB.zukan[pid] || {}; }
function closetOf(pid) { return DB.closet[pid] = DB.closet[pid] || {}; }
function outfitOf(pid) { return DB.outfit[pid] = DB.outfit[pid] || {}; }
function isDress(pid) { const p = profile(pid || current); return !!p && p.style === 'dressup'; }
function hasKira(pid) { const c = closetOf(pid), o = outfitOf(pid); return Object.values(o).some(id => id && c[id] && c[id].kira); }

/* ========== 画面切り替え ========== */
let current = null;      // 今あそんでいる子の id
let screen = 'profiles';
const COUNTED = new Set(['home', 'calc-menu', 'pref-menu', 'calc-play', 'pref-play', 'result', 'zukan', 'closet', 'kanji', 'kplay', 'kobo', 'kzukan']);
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const PLAY_SCREENS = new Set(['calc-play', 'pref-play', 'kplay', 'kobo']);
let pendingReload = false;
function go(name) {
  if (pendingReload && !PLAY_SCREENS.has(name)) { location.reload(); return; }
  if (COUNTED.has(name) && current && remainSec(profile(current)) <= 0) name = 'timeup';
  screen = name;
  $('#zk-modal').classList.remove('on');
  $$('.screen').forEach(el => el.classList.toggle('on', el.id === 's-' + name));
  const r = RENDER[name]; if (r) r();
  updateTimeUI();
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) { sound.tap(); go(b.dataset.go); }
});

/* ========== 時間制限 ========== */
let lastTick = performance.now();
let warned = false;
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(2, (now - lastTick) / 1000); // 停止・スリープ中は数えない
  lastTick = now;
  if (document.visibilityState !== 'visible' || !current || !COUNTED.has(screen)) return;
  const p = profile(current);
  const u = usageOf(p.id);
  u.sec += dt;
  if (Math.floor(u.sec) % 5 === 0) save();
  const r = remainSec(p);
  if (r <= 60 && !warned && r > 0) { warned = true; flash('あと 1ぷん だよ'); }
  if (r <= 0) { save(); sound.end(); go('timeup'); return; }
  updateTimeUI();
}, 1000);
// かくれる ときは ほぞん、もどった ときは まず ほぞんされている さいしんの きろくを よみなおす
document.addEventListener('visibilitychange', () => { lastTick = performance.now(); if (document.visibilityState === 'visible') load(); else save(); });
window.addEventListener('pagehide', save);

function updateTimeUI() {
  if (!current) return;
  const p = profile(current); if (!p) return;
  const r = remainSec(p), lim = limitSec(p);
  const pct = lim ? Math.max(0, r / lim * 100) : 0;
  $$('.remain').forEach(el => el.textContent = fmt(r));
  $$('.meter i').forEach(el => {
    el.style.width = pct + '%';
    el.className = r <= 60 ? 'crit' : r <= 300 ? 'low' : '';
  });
}
let flashTimer;
function flash(msg) {
  const t = $('#update-toast');
  if (t.dataset.update) return;
  t.querySelector('span').textContent = msg;
  t.querySelector('button').style.display = 'none';
  t.classList.add('on');
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => t.classList.remove('on'), 3500);
}

/* ========== 効果音(ファイル不要・オフラインOK) ========== */
const sound = (() => {
  let ctx;
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type = 'sine', vol = 0.2, slide) {
    if (sound.muted()) return;
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + start);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + start + dur);
    g.gain.setValueAtTime(vol, c.currentTime + start);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
  }
  return {
    unlock: ac,
    muted: () => false, // しまの おとを けす(island.js で きめる)
    blip: f => tone(f, 0, 0.07, 'triangle', 0.12, f * 1.25),
    tap: () => tone(660, 0, 0.06, 'triangle', 0.08),
    ok: () => { tone(880, 0, 0.12, 'triangle'); tone(1320, 0.1, 0.2, 'triangle'); },
    hit: () => { tone(300, 0, 0.18, 'square', 0.12, 80); tone(1200, 0.02, 0.12, 'triangle', 0.15); },
    ng: () => { tone(220, 0, 0.25, 'square', 0.08); },
    roar: () => { tone(140, 0, 0.4, 'sawtooth', 0.1, 70); },
    down: () => { tone(800, 0, 0.6, 'triangle', 0.15, 100); },
    boom: () => { tone(160, 0, 0.35, 'square', 0.16, 40); tone(90, 0, 0.45, 'sawtooth', 0.12, 30); tone(1200, 0.04, 0.3, 'triangle', 0.08, 300); },
    fanfare: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle')),
    end: () => [784, 659, 523].forEach((f, i) => tone(f, i * 0.2, 0.35, 'sine')),
    beep: () => tone(1000, 0, 0.08, 'square', 0.06),
  };
})();
document.addEventListener('touchstart', () => sound.unlock(), { once: true, passive: true });
document.addEventListener('mousedown', () => sound.unlock(), { once: true });
// ダブルタップ拡大は CSS の touch-action:manipulation で止めている
// (以前の touchend での止め方は、すばやい連打の2回目を消してしまっていた)

/* ========== ユーティリティ ========== */
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

/* ========== もんだい ========== */
// けいさんの もんだい(CALC_LEVELS)は levels.js
const PREF_LEVELS = [
  { id: 'q1', emoji: '🔤', name: 'よみかた', note: 'けんの なまえを よもう', minGrade: 1 },
  { id: 'q2', emoji: '🧭', name: 'どこの ちほう?', note: '8つの ちほう', minGrade: 1 },
  { id: 'q3', emoji: '🏯', name: '県庁所在地', note: 'けんちょう しょざいち', minGrade: 3 },
  { id: 'q4', emoji: '🔁', name: 'ぎゃくから', note: '県庁所在地 → 県', minGrade: 3 },
];
const ALL_LEVELS = [...CALC_LEVELS, ...PREF_LEVELS];
const SET_SIZE = 10;
const TA_SEC = 30;
// 30びょうに かえたので きろくは べつに とる(60びょうの きろくは のこしてある)
const TA_KEY = '_30';

/* ========== メニュー ========== */
let showAllCalc = false;
let calcMode = 'battle';
const RENDER = {};
/* ---------- ログイン(なまえ + たんじょうび 4けた) ---------- */
// なまえは 全角・半角や カタカナ・ひらがなの ちがいを きにしない
function normName(s) {
  return String(s || '').normalize('NFKC').trim().replace(/\s+/g, '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
}
function okBday(b) { if (!/^\d{4}$/.test(b)) return false; const m = +b.slice(0, 2), d = +b.slice(2); return m >= 1 && m <= 12 && d >= 1 && d <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
function findAccount(name, bday) { return DB.profiles.find(p => p.bday && p.bday === bday && normName(p.name) === normName(name)); }
function loginAs(p) {
  sound.tap();
  current = p.id; warned = remainSec(p) <= 60;
  try { localStorage.setItem(STORE_KEY + '_last', p.name); } catch (e) {}
  applyTheme(p);
  go(remainSec(p) <= 0 ? 'timeup' : 'home');
}
RENDER.profiles = () => {
  current = null;
  applyTheme(null);
  let last = ''; try { last = localStorage.getItem(STORE_KEY + '_last') || ''; } catch (e) {}
  if (!$('#lg-name').value) $('#lg-name').value = last;
  $('#lg-bday').value = '';
  $('#lg-msg').textContent = '';
  const nob = DB.profiles.filter(p => !p.bday);
  $('#lg-nobday').innerHTML = nob.length ? `⚙️ ほごしゃ せっていで「${nob.map(p => esc(p.name)).join('」「')}」の たんじょうびを とうろくしてね` : '';
  $('#lg-first').style.display = DB.profiles.length ? 'none' : '';
};
$('#lg-go').onclick = () => {
  const name = $('#lg-name').value, b = $('#lg-bday').value.normalize('NFKC');
  const p = findAccount(name, b);
  if (!p) { sound.ng(); replay($('#lg-box'), 'shake'); $('#lg-msg').textContent = 'なまえか たんじょうびが ちがうよ'; return; }
  loginAs(p);
};
$('#lg-bday').addEventListener('keydown', e => { if (e.key === 'Enter') $('#lg-go').click(); });

/* ---------- アカウント とうろく ---------- */
let regStyle = 'monster';
RENDER.register = () => {
  current = null; applyTheme(null);
  ['rg-name', 'rg-bday', 'rg-pin'].forEach(id => $('#' + id).value = '');
  $('#rg-pinrow').style.display = DB.pin ? '' : 'none';
  $('#rg-msg').textContent = '';
  regStyle = 'monster';
  $$('#rg-style button').forEach(b => b.classList.toggle('on', b.dataset.style === regStyle));
};
$$('#rg-style button').forEach(b => b.onclick = () => { sound.tap(); regStyle = b.dataset.style; $$('#rg-style button').forEach(x => x.classList.toggle('on', x === b)); });
$('#rg-go').onclick = () => {
  const name = $('#rg-name').value.normalize('NFKC').trim(), b = $('#rg-bday').value.normalize('NFKC');
  const msg = t => { sound.ng(); $('#rg-msg').textContent = t; };
  if (!name) return msg('なまえを いれてね');
  if (!okBday(b)) return msg('たんじょうびは 4けたで いれてね(5がつ3にち なら 0503)');
  // 新しい アカウントで じかんせいげんを のがれられないように、暗証番号が あれば たしかめる
  if (DB.pin && $('#rg-pin').value.normalize('NFKC') !== DB.pin) return msg('ほごしゃの あんしょうばんごうが ちがいます');
  if (DB.profiles.some(p => normName(p.name) === normName(name))) return msg('その なまえは もう つかわれているよ');
  const id = 'p' + Date.now().toString(36);
  const p = { id, name, bday: b, grade: 1, lv: 1, klv: 1, limitMin: 30, avatar: DB.profiles.length % AVATARS.length,
    theme: regStyle === 'dressup' ? 'sakura' : 'sora', title: '', style: regStyle };
  DB.profiles.push(p); save();
  loginAs(p);
};

RENDER.home = () => {
  const p = profile(current);
  applyTheme(p);
  $('#home-name').textContent = p.name;
  $('#home-title').textContent = p.title || 'まなびランド';
  const btn = $('#home-zk-btn'), chara = $('#home-chara');
  if (isDress()) {
    const n = Object.keys(closetOf(current)).length;
    btn.dataset.go = 'closet';
    btn.innerHTML = `<span class="emoji">👗</span>きせかえ ルーム<span class="note">${n} / ${DU_ITEMS.length} こ あつめた</span>`;
    chara.innerHTML = charSVG(outfitOf(current), { kira: hasKira(current) });
    chara.style.display = '';
  } else {
    const n = Object.keys(zukanOf(current)).length;
    btn.dataset.go = 'zukan';
    btn.innerHTML = `<span class="emoji">📖</span>キャラ ずかん<span class="note">${n} / ${allMonsterIds().length} たい あつめた</span>`;
    chara.style.display = 'none';
  }
  $$('#s-home .big .note')[0].textContent = isDress() ? 'もんだいを といて プレゼントを ゲット!' : 'かいじゅうと バトル!';
  // あそびかた(かいじゅう ⇔ きせかえ)を ボタン1つで きりかえる。あつめた ものは どちらも のこる
  $('#home-style-btn').innerHTML = isDress() ? '🦖 かいじゅう<small>に きりかえ</small>' : '👗 きせかえ<small>に きりかえ</small>';
};
$('#home-style-btn').onclick = () => {
  const p = profile(current); if (!p) return;
  sound.tap();
  p.style = p.style === 'dressup' ? 'monster' : 'dressup';
  if (p.theme === 'sakura' || p.theme === 'sora') p.theme = p.style === 'dressup' ? 'sakura' : 'sora';
  save(); RENDER.home();
  flash(p.style === 'dressup' ? 'きせかえ モードに したよ' : 'かいじゅう モードに したよ');
};
// メニュー・えらぶ画面に ならべる ごほうびの ちいさい 絵
function thumb(id, dress, got) {
  if (dress) { const it = duItem(id); return got[id] ? `<span class="mthumb">${itemSVG(it)}</span>` : '<span class="mthumb q">?</span>'; }
  const c = charInfo(id);
  if (!got[id]) return c.hero ? `<span class="mthumb sil">${c.svg()}</span>` : monsterSVG(MONSTERS.find(m => m.id === id), { silhouette: true });
  return c.hero ? `<span class="mthumb">${c.svg({ kira: got[id].kira })}</span>` : c.svg({ kira: got[id].kira });
}
function miniMonsters(levelId) {
  const rs = rewardSlots(profile(current).style, levelId);
  if (rs) {
    const dress = isDress(), got = dress ? closetOf(current) : zukanOf(current);
    return Object.values(rs).flat().map(id => thumb(id, dress, got)).join('');
  }
  if (isDress()) {
    const c = closetOf(current);
    return DU_ITEMS.filter(it => it.level === levelId).map(it => c[it.id] ? `<span class="mthumb">${itemSVG(it)}</span>` : '<span class="mthumb q">?</span>').join('');
  }
  const z = zukanOf(current);
  return MONSTERS.filter(m => m.level === levelId).map(m => monsterSVG(m, { silhouette: !z[m.id], kira: z[m.id] && z[m.id].kira })).join('');
}
function levelButton(l, onClick, extra) {
  const b = document.createElement('button');
  b.className = 'big';
  b.innerHTML = `<span class="emoji">${l.emoji}</span>${esc(l.name)}<span class="note">${esc(l.note)}${extra || ''}</span>`;
  b.onclick = () => { sound.tap(); onClick(); };
  return b;
}
RENDER['calc-menu'] = () => {
  const p = profile(current);
  const box = $('#calc-levels'); box.innerHTML = '';
  $('#calc-lvtabs').innerHTML = [1, 2, 3, 4, 5, 6].map(g => `<button data-g="${g}" class="${g === p.lv ? 'on' : ''}">レベル${g}</button>`).join('');
  $$('#calc-lvtabs button').forEach(b => b.onclick = () => { sound.tap(); p.lv = Number(b.dataset.g); save(); RENDER['calc-menu'](); });
  // ⭐あつめ ごほうび(かいじゅうモードのみ)
  const got = checkStarRewards();
  if (got.length) flash(`⭐あつめ ごほうび! ${got.map(id => charInfo(id).name).join('・')} が なかまに なった!`);
  const sb = $('#calc-stars');
  if (isDress()) sb.style.display = 'none';
  else {
    const st = totalStars(current), next = STAR_REWARDS.find(([need]) => st < need), z = zukanOf(current);
    sb.style.display = '';
    sb.innerHTML = `<span class="st-n">⭐ ${st}こ</span>` + STAR_REWARDS.map(([need, id]) => `<span class="st-r">${thumb(id, false, z)}<small>${need}</small></span>`).join('') +
      `<span class="st-msg">${next ? `つぎの ごほうびまで あと ${next[0] - st}こ` : 'ぜんぶ ゲット!'}</span>`;
  }
  const list = CALC_LEVELS.filter(l => l.grade === p.lv);
  if (!list.length) box.innerHTML = '<p class="sub" style="grid-column:1/-1;padding:30px 0">レベル' + p.lv + 'の もんだいは じゅんびちゅう だよ</p>';
  list.forEach(l => {
    const b = levelButton(l, () => openModes(l));
    b.insertAdjacentHTML('beforeend', `<span class="mini">${miniMonsters(l.id)}</span>`);
    box.appendChild(b);
  });
};
// あそびかたを えらぶ(ごほうびと 目標も みせる)
function recOf(levelId, key) { const r = DB.records[current] = DB.records[current] || {}; return r[levelId + '_' + key]; }
function tierLabel(md, t) { return md.kind === 'time' ? `${t}びょう いない` : `${t}もん いじょう`; }
function openModes(l) {
  const p = profile(current), dress = isDress(), got = dress ? closetOf(current) : zukanOf(current);
  const rs = rewardSlots(p.style, l.id);
  const rows = rewardModes(l.id).map(md => {
    const r = recOf(l.id, md.rec || md.key);
    const best = r ? (md.kind === 'time' ? `ベスト ${r.time}びょう` : `ベスト ${r.count}もん`) : 'まだ きろく なし';
    return `<button class="md-row" data-k="${md.key}"><span class="md-name">${md.icon} ${md.name}${md.n ? `<small>${md.n}もん</small>` : ''}</span>
      <span class="md-tiers">${md.tiers.map((t, i) => `<span class="md-t">${thumb(rs[md.key][i], dress, got)}<small>${tierLabel(md, t)}</small></span>`).join('')}</span>
      <span class="md-best">${best}</span></button>`;
  }).join('');
  $('#zk-box').innerHTML = `<h3>${l.emoji} ${esc(l.name)}</h3><p>あそびかたを えらんでね</p><div class="md-list">${rows}</div>
    <div class="btnrow" style="margin-top:10px"><button class="btn gray" id="zk-close">やめる</button></div>`;
  $('#zk-box').classList.add('wide');
  $('#zk-modal').classList.add('on');
  $('#zk-close').onclick = () => $('#zk-modal').classList.remove('on');
  $$('#zk-box .md-row').forEach(b => b.onclick = () => {
    const md = rewardModes(l.id).find(x => x.key === b.dataset.k);
    $('#zk-modal').classList.remove('on'); sound.tap();
    md.kind === 'count' ? startTA(l, md) : startCalc(l, md);
  });
}
RENDER['pref-menu'] = () => {
  const p = profile(current);
  const box = $('#pref-levels'); box.innerHTML = '';
  PREF_LEVELS.forEach(l => {
    const b = levelButton(l, () => startPref(l));
    b.insertAdjacentHTML('beforeend', `<span class="mini">${miniMonsters(l.id)}</span>`);
    box.appendChild(b);
  });
};

/* ========== バトル共通 ========== */
let game = null;
function stars(n) { return n >= SET_SIZE ? 3 : n >= SET_SIZE * 0.8 ? 2 : n >= SET_SIZE * 0.5 ? 1 : 0; }
function pickMonster(levelId) {
  const dress = isDress();
  const z = dress ? closetOf(current) : zukanOf(current);
  const pool = dress ? DU_ITEMS.filter(x => x.level === levelId) : MONSTERS.filter(m => m.level === levelId);
  const normals = pool.filter(m => !(m.boss || m.special)), boss = pool.find(m => m.boss || m.special);
  const notYet = normals.filter(m => !z[m.id]);
  if (notYet.length) return pick(notYet);          // まだ あっていない子から
  if (!z[boss.id]) return boss;                     // 3たい あつめたら ボス登場
  return pick(pool);                                // あとは キラキラねらい
}
function giftOf(it) { return giftSVG(it.special ? DU_COLORS.gold[1] : (DU_COLORS[it.color] || DU_HAIR[it.color] || DU_COLORS.pink)[1]); }
// 30びょう アタック: 1たいずつ でてくる。ぜんぶ たおしたら じこベストと いまの かずを ならべる
function renderTA() {
  const a = arena(), g = game, tiers = g.md.tiers, st = g.stage;
  const tline = `<div class="tline" id="ta-tl">⏱ のこり <b id="ta-t">${Math.ceil(g.left)}</b>びょう${st < tiers.length ? ` ・ <b id="ta-n">${g.count}</b>もん` : ''}</div>`;
  if (st >= tiers.length) {
    const over = g.count > g.prevBest;
    a.innerHTML = `<div class="mon-head"><span class="mon-name">🏆 ぜんぶ ${g.dress ? 'ゲット' : 'たおした'}!</span></div>
      <div class="mon ta-best"><div><b>${g.prevBest}</b><span>じこベスト</span></div><div class="now${over ? ' over' : ''}" id="ta-now"><b id="ta-n">${g.count}</b><span id="ta-nl">${over ? 'ベスト こうしん!' : 'いま'}</span></div></div>${tline}<div class="dmg" id="dmg"></div>`;
    return;
  }
  const id = rewardSlots(profile(current).style, g.level.id).ta[st];
  let head, body;
  if (g.dress) { head = `🎁 プレゼント ${st + 1}`; body = giftOf(duItem(id)); }
  else { const c = charInfo(id); head = (c.boss ? '<span class="boss">ボス</span>' : '') + esc(c.name); body = c.svg(); }
  a.innerHTML = `<div class="mon-head"><span class="mon-name">${head}</span><div class="hp${g.dress ? ' gift' : ''}"><i id="hp"></i></div><span class="hpnum" id="hpnum"></span></div>
    <div class="mon${g.dress ? ' gift' : ''} appear" id="mon">${body}</div>${tline}<div class="dmg" id="dmg"></div>`;
  updateTAHP();
  const m = $('#mon'); m.addEventListener('animationend', () => m.classList.remove('appear'), { once: true });
}
function updateTAHP() {
  const g = game, tiers = g.md.tiers, st = g.stage;
  if (st >= tiers.length || !$('#hp')) return;
  const from = st ? tiers[st - 1] : 0, N = tiers[st] - from, done = Math.min(N, g.count - from);
  if (g.dress) { $('#hp').style.width = (done / N * 100) + '%'; $('#hpnum').textContent = `♥ ${done}/${N}`; return; }
  $('#hp').style.width = ((N - done) / N * 100) + '%';
  $('#hpnum').textContent = `HP ${N - done}`;
}
// せいかいの たびに: いまの キャラを たおしたら つぎを よぶ
function taProgress() {
  const g = game, tiers = g.md.tiers;
  if (g.stage >= tiers.length) {
    const now = $('#ta-now'), over = g.count > g.prevBest;
    if (now) { now.classList.toggle('over', over); $('#ta-nl').textContent = over ? 'ベスト こうしん!' : 'いま'; }
    return;
  }
  updateTAHP();
  if (g.count < tiers[g.stage] || g.taBusy) return;
  g.taBusy = true;
  const mon = $('#mon');
  if (mon) { mon.classList.remove('hit', 'appear'); replay(mon, g.dress ? 'open' : 'down'); boom(mon, g.dress ? 'ゲット!' : 'やっつけた!'); }
  setTimeout(() => {
    if (game !== g || screen !== 'calc-play') return;
    g.stage++; g.taBusy = false;
    renderTA();
    taProgress(); // アニメの あいだに すすんだ ぶんも はんえい
  }, 1000);
}
// たおした しゅんかん: ひかって、ほしが とびちり、「やっつけた!」
function boom(target, text) {
  const a = arena(); if (!a || !target) return;
  const ar = a.getBoundingClientRect(), r = target.getBoundingClientRect();
  const b = document.createElement('div');
  b.className = 'boom';
  b.style.left = (r.left + r.width / 2 - ar.left) + 'px';
  b.style.top = (r.top + r.height / 2 - ar.top) + 'px';
  const em = game.dress ? ['✨', '💖', '🎀', '⭐'] : ['⭐', '💥', '✨', '⭐'];
  let h = '<i class="flash"></i><i class="ring"></i><i class="ring r2"></i>';
  for (let k = 0; k < 14; k++) h += `<span style="--a:${k * 360 / 14 + rnd(-10, 10)}deg;--d:${rnd(110, 190)}px;animation-delay:${rnd(0, 80)}ms">${em[k % em.length]}</span>`;
  b.innerHTML = h + `<b>${text}</b>`;
  a.appendChild(b);
  replay(a, 'quake');
  sound.boom();
  setTimeout(() => b.remove(), 1400);
}
function arena() { return $('#' + game.kind.replace('ta', 'calc') + '-arena'); }
function renderArena() {
  // もう一方の画面に のこった かいじゅうを けす(同じ id が ふたつ あると まちがった ほうが うごくため)
  $('#calc-arena').innerHTML = ''; $('#pref-arena').innerHTML = '';
  const a = arena();
  if (game.kind === 'ta') { renderTA(); return; }
  const m = game.mon;
  if (game.kind === 'calc') {
    // はじめは みんな いて、じかんが たつと 1たいずつ にげだす
    const cells = game.trio.map((c, k) => `<div class="mc${c.gone ? ' gone' : ''}" id="mc${k}">${game.dress ? giftOf(duItem(c.id)) : charInfo(c.id).svg()}<span class="mc-t" id="mct${k}">${c.gone ? 'にげた…' : c.t + 'びょう まで'}</span></div>`).join('');
    a.innerHTML = `<div class="mon-head"><span class="mon-name">${game.dress ? '🎁 ' : ''}のこり <b id="trio-n">${game.trio.filter(c => !c.gone).length}</b>${game.dress ? 'こ' : 'たい'}</span><div class="hp${game.dress ? ' gift' : ''}"><i id="hp"></i></div><span class="hpnum" id="hpnum"></span></div>
      <div class="mon trio${game.dress ? ' gift' : ''}" id="mon">${cells}</div><div class="tline">⏱ <b id="b-time">0.0</b>びょう</div><div class="dmg" id="dmg"></div>`;
    updateHP();
    return;
  }
  if (game.dress) {
    a.innerHTML = `<div class="mon-head"><span class="mon-name">${m.special ? '<span class="boss">とくべつ</span>' : ''}🎁 プレゼント</span><div class="hp gift"><i id="hp"></i></div><span class="hpnum" id="hpnum"></span></div>
      <div class="mon gift" id="mon">${giftSVG(m.special ? DU_COLORS.gold[1] : (DU_COLORS[m.color] || DU_HAIR[m.color] || DU_COLORS.pink)[1])}</div><div class="dmg" id="dmg"></div>`;
    updateHP();
    return;
  }
  a.innerHTML = `<div class="mon-head"><span class="mon-name">${m.boss ? '<span class="boss">ボス</span>' : ''}${esc(m.name)}</span><div class="hp"><i id="hp"></i></div><span class="hpnum" id="hpnum"></span></div>
    <div class="mon" id="mon">${monsterSVG(m)}</div><div class="dmg" id="dmg"></div>`;
  updateHP();
}
function updateHP() {
  if (game.kind === 'ta') { updateTAHP(); return; }
  const N = game.n || SET_SIZE, left = N - game.i;
  if (game.dress) { $('#hp').style.width = (game.i / N * 100) + '%'; $('#hpnum').textContent = `♥ ${game.i}/${N}`; return; }
  $('#hp').style.width = (left / N * 100) + '%';
  $('#hpnum').textContent = `HP ${left}`;
}
function popDmg(text, color) {
  const d = $('#dmg'); if (!d) return;
  d.textContent = text; d.style.color = color || '';
  replay(d, 'show');
}
function onCorrect() {
  game.combo = (game.combo || 0) + 1;
  sound.hit();
  const mon = $('#mon');
  if (game.kind === 'ta' && (game.stage >= game.md.tiers.length || game.taBusy || !mon)) { popDmg(game.combo >= 3 ? `${game.combo}れんぞく!` : '⭕', '#2fae63'); return; }
  replay(mon, 'hit');
  popDmg(game.combo >= 3 ? `${game.combo}れんぞく!` : game.dress ? pick(['キラッ!', 'すてき!', 'いいね!', 'かわいい!']) : pick(['ドカン!', 'バシッ!', 'ズバッ!', 'ポカッ!']), game.dress ? '#ff5d8f' : '');
}
function onWrong(wrapSel) {
  game.combo = 0;
  sound.ng();
  if (!game.dress && $('#mon') && (game.kind !== 'ta' || (game.stage < game.md.tiers.length && !game.taBusy))) { replay($('#mon'), 'attack'); setTimeout(sound.roar, 120); }
  replay($(wrapSel), 'shake');
}
function showFb(sel, ok) {
  const el = $(sel);
  el.textContent = ok ? '⭕' : '❌';
  replay(el, 'show');
}
document.querySelectorAll('.feedback,.dmg').forEach(el => el.addEventListener('animationend', () => el.classList.remove('show')));
document.addEventListener('animationend', e => { if (e.target.classList && e.target.classList.contains('dmg')) e.target.classList.remove('show'); });

// 最後の1問を正解したら、かいじゅうを たおして けっかへ
function defeat() {
  locked = true;
  updateHP();
  const g = game; // とちゅうで べつの バトルが はじまったら なにもしない
  const still = () => game === g && (screen === 'calc-play' || screen === 'pref-play');
  setTimeout(() => {
    if (!still()) return;
    $('#mon').classList.remove('hit');
    if (game.dress) { replay($('#mon'), 'open'); boom($('#mon'), 'ゲット!'); setTimeout(sound.fanfare, 250); }
    else { replay($('#mon'), 'down'); boom($('#mon'), 'やっつけた!'); setTimeout(sound.down, 250); }
    setTimeout(() => { if (still()) finish(); }, 1300);
  }, 350);
}
// 目標を クリアした だんかいの ごほうびを わたす
function giveRewards(ids, achieved, kira) {
  const dress = isDress(), got = dress ? closetOf(current) : zukanOf(current), fresh = [];
  achieved.forEach(i => {
    const id = ids[i], old = got[id];
    if (!old) fresh.push(id);
    got[id] = { n: (old ? old.n : 0) + 1, kira: !!(old && old.kira) || kira, first: old ? old.first : today() };
  });
  // きせかえ: この レベルの ごほうびを ぜんぶ もっていたら、あたらしい アイテム(ボーナス)を 1こ
  if (dress && achieved.length && !fresh.length && game && game.level) {
    const all = Object.values(rewardSlots('dressup', game.level.id) || {}).flat();
    const b = all.every(id => got[id]) ? nextBonusItem(got) : null;
    if (b) { got[b.id] = { n: 1, kira, first: today() }; fresh.push(b.id); }
  }
  save();
  return fresh;
}
function showRewardResult(ids, achieved, fresh, kira, missText) {
  const dress = isDress();
  const show = fresh.length ? fresh : achieved.length ? [ids[achieved[achieved.length - 1]]] : [];
  $('#r-wear').style.display = 'none';
  if (!show.length) {
    $('#r-mon').innerHTML = `<div class="r-parts">${dress ? '<span>🎁</span>' : `<span class="sil">${charInfo(ids[0]).svg()}</span>`}</div>`;
    $('#r-get').textContent = missText;
  } else if (dress) {
    const it = duItem(show[show.length - 1]);
    $('#r-mon').innerHTML = `<div class="r-pair">${show.map(id => `<div class="r-item">${itemSVG(duItem(id))}</div>`).join('')}${charSVG(wearPreview(outfitOf(current), it), { kira })}</div>`;
    $('#r-get').textContent = fresh.length ? `${fresh.map(id => duItem(id).name).join('・')} を ゲット!` : `${it.name} を また ゲット!`;
    const w = $('#r-wear'); w.style.display = ''; w.textContent = '👗 きてみる';
    w.onclick = () => { sound.tap(); wear(it); closetTab = it.cat; go('closet'); };
  } else {
    $('#r-mon').innerHTML = `<div class="r-parts">${show.map(id => `<span class="rc">${charInfo(id).svg({ kira })}</span>`).join('')}</div>`;
    $('#r-get').textContent = fresh.length ? `${fresh.map(id => charInfo(id).name).join('・')} が なかまに なった!` : `${charInfo(show[0]).name} を また やっつけた!`;
  }
  replay($('#r-mon'), 'appear');
  $('#r-badges').innerHTML = (fresh.length ? '<span class="badge">NEW!</span>' : '') + (kira && show.length ? '<span class="badge kira">✨ ノーミスで キラキラ!</span>' : '');
}
function finishCalc() {
  const md = game.md, n = game.results.filter(x => x).length, kira = n === game.n;
  const time = Math.round(game.elapsed * 10) / 10;
  const r = DB.records[current] = DB.records[current] || {}, key = game.level.id + '_' + md.key, prev = r[key];
  const isBest = !prev || time < prev.time;
  if (isBest) r[key] = { time, best: n };
  const ids = rewardSlots(profile(current).style, game.level.id)[md.key];
  const achieved = md.tiers.map((t, i) => time <= t ? i : -1).filter(i => i >= 0);
  const fresh = giveRewards(ids, achieved, kira);
  go('result');
  const nextI = md.tiers.findIndex(t => time > t);
  showRewardResult(ids, achieved, fresh, kira, `${md.tiers[0]}びょう いないで なかまに なるよ`);
  $('#r-stars').textContent = '⭐'.repeat(achieved.length) + '☆'.repeat(md.tiers.length - achieved.length);
  $('#r-score').textContent = `${time} びょう`;
  $('#r-detail').textContent = `${game.level.name}・${md.name}・1かいで せいかい ${n}/${game.n}` + (nextI >= 0 ? `・つぎは ${md.tiers[nextI]}びょう いない!` : '');
  $('#r-best').textContent = isBest && prev ? '🎉 じこベスト こうしん!' : prev ? `じこベスト ${prev.time}びょう` : '';
  starRewardBadge();
  sound.fanfare();
}
function finish() {
  if (game.kind === 'calc') { finishCalc(); return; }
  const n = game.results.filter(x => x).length;
  const time = Math.round((Date.now() - game.startAt) / 1000);
  const rec = DB.records[current] = DB.records[current] || {};
  const prev = rec[game.level.id];
  const isBest = !prev || n > prev.best || (n === prev.best && time < prev.time);
  if (isBest) rec[game.level.id] = { best: n, time };
  if (game.dress) { finishDress(n, time, isBest, prev); return; }
  $('#r-wear').style.display = 'none';
  // ずかんに とうろく
  const z = zukanOf(current), m = game.mon, kira = n === SET_SIZE;
  const old = z[m.id];
  const isNew = !old, newKira = kira && !(old && old.kira);
  z[m.id] = { n: (old ? old.n : 0) + 1, kira: !!(old && old.kira) || kira, first: old ? old.first : today() };
  save();
  go('result');
  $('#r-mon').innerHTML = monsterSVG(m, { kira: z[m.id].kira && kira });
  replay($('#r-mon'), 'appear');
  $('#r-get').textContent = isNew ? `${m.name} が なかまに なった!` : `${m.name} を やっつけた!`;
  $('#r-badges').innerHTML = (isNew ? '<span class="badge">NEW! ずかん とうろく</span>' : '') +
    (newKira ? '<span class="badge kira">✨ キラキラ ゲット!</span>' : kira ? '<span class="badge kira">✨ ノーミス!</span>' : '');
  $('#r-stars').textContent = '⭐'.repeat(stars(n)) + '☆'.repeat(3 - stars(n));
  $('#r-score').textContent = `1かいで せいかい ${n} / ${SET_SIZE}`;
  $('#r-detail').textContent = `${game.level.name}・${time} びょう` + (n < SET_SIZE ? '・ノーミスで キラキラに なるよ' : '');
  $('#r-best').textContent = isBest && prev ? '🎉 じこベスト こうしん!' : prev ? `じこベスト ${prev.best}もん・${prev.time}びょう` : '';
  sound.fanfare();
}
function finishDress(n, time, isBest, prev) {
  const c = closetOf(current), kira = n === SET_SIZE;
  let it = game.mon;
  // この レベルの アイテムを ぜんぶ もっていたら、あたらしい アイテム(ボーナス)を 1こ
  if (c[it.id] && DU_ITEMS.filter(x => x.level === game.level.id).every(x => c[x.id])) it = nextBonusItem(c) || it;
  const old = c[it.id];
  const isNew = !old, newKira = kira && !(old && old.kira);
  c[it.id] = { n: (old ? old.n : 0) + 1, kira: !!(old && old.kira) || kira, first: old ? old.first : today() };
  save();
  go('result');
  // あたらしい アイテムを きた すがたを みせる(まだ きがえては いない)
  $('#r-mon').innerHTML = `<div class="r-pair"><div class="r-item">${itemSVG(it)}</div>${charSVG(wearPreview(outfitOf(current), it), { kira: kira })}</div>`;
  replay($('#r-mon'), 'appear');
  $('#r-get').textContent = `${it.name} を ゲット!`;
  $('#r-badges').innerHTML = (isNew ? '<span class="badge">NEW!</span>' : '<span class="badge best">もう もってるよ</span>') +
    (newKira ? '<span class="badge kira">✨ キラキラ ゲット!</span>' : kira ? '<span class="badge kira">✨ ノーミス!</span>' : '');
  $('#r-stars').textContent = '⭐'.repeat(stars(n)) + '☆'.repeat(3 - stars(n));
  $('#r-score').textContent = `1かいで せいかい ${n} / ${SET_SIZE}`;
  $('#r-detail').textContent = `${game.level.name}・${time} びょう` + (n < SET_SIZE ? '・ノーミスで キラキラに なるよ' : '');
  $('#r-best').textContent = isBest && prev ? '🎉 じこベスト こうしん!' : prev ? `じこベスト ${prev.best}もん・${prev.time}びょう` : '';
  const w = $('#r-wear'); w.style.display = ''; w.textContent = '👗 きてみる';
  w.onclick = () => { sound.tap(); wear(it); closetTab = it.cat; go('closet'); };
}
$('#r-again').onclick = () => { sound.tap(); game.kind === 'kanji' ? startKanji(game.grade, game.mode) : game.kind === 'calc' ? startCalc(game.level, game.md) : game.kind === 'ta' ? startTA(game.level, game.md) : startPref(game.level); };
$('#r-menu').onclick = () => { sound.tap(); go(game.kind === 'kanji' ? 'kanji' : game.kind === 'pref' ? 'pref-menu' : 'calc-menu'); };
$('#calc-quit').onclick = () => { sound.tap(); go('calc-menu'); };
$('#pref-quit').onclick = () => { sound.tap(); go('pref-menu'); };

/* ========== けいさん プレイ(バトル と タイムアタック) ========== */
let slots = [], active = 0, locked = false;
function makeCalcItems(level, n) {
  const items = []; const seen = new Set();
  let guard = 0;
  while (items.length < n && guard++ < 500) {
    const it = normItem(level.gen());
    const key = it.p + it.q;
    if (seen.has(key) && guard < 400) continue;
    seen.add(key); items.push(it);
  }
  return items;
}
let btTimer = null;
function startCalc(level, md) {
  md = md || rewardModes(level.id)[0];
  const n = md.n || SET_SIZE;
  let items;
  if (md.order) items = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(b => normItem([`${level.kuku} × ${b}`, level.kuku * b]));
  else if (level.kuku) {  // 九九 ランダム: おなじ 問題が つづかないように
    items = []; let last = 0;
    while (items.length < n) { const b = rnd(1, 9); if (b === last) continue; last = b; items.push(normItem([`${level.kuku} × ${b}`, level.kuku * b])); }
  } else items = makeCalcItems(level, n);
  const dress = isDress(), got = dress ? closetOf(current) : zukanOf(current);
  const ids = rewardSlots(profile(current).style, level.id)[md.key];
  // ids[k] は md.tiers[k] びょう を すぎると にげる
  const trio = ids.map((id, k) => ({ id, t: md.tiers[k], gone: false }));
  game = { kind: 'calc', level, md, n, items, i: 0, results: [], startAt: Date.now(), elapsed: 0, combo: 0, trio, dress };
  $('#calc-title').textContent = `${level.name}・${md.name}`;
  go('calc-play');
  setupKeys(level);
  renderArena();
  showCalc();
  // タイム: ほかの アプリに いる あいだは とめる
  clearInterval(btTimer);
  let last = performance.now();
  const g0 = game;
  btTimer = setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000; last = now;
    if (game !== g0 || screen !== 'calc-play') { clearInterval(btTimer); return; }
    if (game.done || document.visibilityState !== 'visible') return;
    game.elapsed += Math.min(dt, 0.5);
    const t = $('#b-time'); if (t) t.textContent = game.elapsed.toFixed(1);
    checkFlee();
  }, 100);
}
// じかんぎれの キャラが にげる(けっかの はんていと おなじく 0.1びょう で まるめて くらべる)
function checkFlee() {
  const sec = Math.round(game.elapsed * 10) / 10;
  game.trio.forEach((c, k) => {
    const el = $('#mc' + k), lab = $('#mct' + k);
    if (c.gone || !el) return;
    if (sec > c.t) {
      c.gone = true;
      el.classList.remove('near'); el.classList.add('gone');
      lab.textContent = 'にげた…';
      $('#trio-n').textContent = game.trio.filter(x => !x.gone).length;
      sound.roar();
      popDmg(game.dress ? 'とんでった!' : 'にげた!', '#888');
      return;
    }
    const left = Math.ceil(c.t - sec);
    el.classList.toggle('near', left <= 5);
    lab.textContent = left <= 5 ? `あと ${left}びょう!` : `${c.t}びょう まで`;
  });
}
// 小数点ボタンは 小数の レベルだけ
function setupKeys(level) { $('#key-dot').style.visibility = level.dec ? 'visible' : 'hidden'; }
// しきの {0} {1} を こたえらんに して かく
function fillTemplate(q, vals, act) {
  return q.replace(/\{(\d)\}/g, (_, k) => {
    k = Number(k);
    if (act === undefined) return `<span class="slot done">${vals[k]}</span>`;
    return `<span class="slot${k === act ? ' on' : ''}">${vals[k] || ''}</span>`;
  });
}
function renderQ() {
  const it = game.items[game.i];
  $('#calc-q').innerHTML = fillTemplate(it.q, slots, active);
}
function showCalc() {
  $('#calc-fb').classList.remove('show');
  locked = false; game.miss = 0;
  if (game.kind === 'ta' && game.i >= game.items.length) game.items.push(...makeCalcItems(game.level, 20));
  const it = game.items[game.i];
  slots = it.a.map(() => ''); active = 0;
  $('#calc-p').innerHTML = it.p || '';
  $('#calc-p').style.display = it.p ? '' : 'none';
  $('#calc-img').innerHTML = it.img || '';
  $('#calc-img').style.display = it.img ? '' : 'none';
  // え や ぶんしょうが ある もんだいは かいじゅうを 小さくして ボタンが がめんに おさまるように
  $('#calc-wrap').classList.toggle('compact', !!it.img);
  $('#calc-wrap').classList.toggle('mid', !it.img && !!it.p);
  // ながい しきは もじを すこし 小さく
  const len = it.q.replace(/<[^>]+>/g, '').replace(/\{\d\}/g, '___').length;
  $('#calc-q').className = 'question' + (len > 16 ? ' small' : '') + (len > 24 ? ' tiny' : '');
  $('#calc-correct').innerHTML = '';
  renderQ();
}
(function buildKeypad() {
  const box = $('#keypad');
  // スマホの でんわと おなじ ならび(1が ひだりうえ)
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].forEach(k => {
    const b = document.createElement('button');
    if (k === 'del') { b.textContent = 'けす'; b.className = 'del'; }
    else if (k === '.') { b.textContent = '.'; b.id = 'key-dot'; b.className = 'dot'; }
    else b.textContent = k;
    // 指が ふれた しゅんかんに 反応(はなすのを またない)
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.classList.add('pressed');
      key(k);
    });
    const up = () => b.classList.remove('pressed');
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    box.appendChild(b);
  });
})();
function key(k) {
  if (screen !== 'calc-play' || locked) return;
  const want = game.items[game.i].a;
  if (k === 'del') {
    if (!slots[active] && active > 0) active--;
    slots[active] = slots[active].slice(0, -1);
    sound.tap(); renderQ(); return;
  }
  if (k === '.' && (!game.level.dec || slots[active].includes('.'))) return;
  if (slots[active].length >= 6) return;
  slots[active] = (slots[active] === '0' && k !== '.' ? '' : slots[active]) + k;
  sound.tap();
  // こたえと おなじ けたすう まで うったら つぎの らんへ、さいごの らんなら はんてい
  if (slots[active].length >= want[active].length) {
    if (active < want.length - 1) { active++; renderQ(); return; }
    renderQ(); answerCalc(); return;
  }
  renderQ();
}
document.addEventListener('keydown', e => {
  if (screen !== 'calc-play') return;
  if (/^[0-9.]$/.test(e.key)) key(e.key);
  else if (e.key === 'Backspace') key('del');
});
function answerCalc() {
  locked = true;
  const it = game.items[game.i];
  const ok = it.a.every((x, k) => slots[k] === x);
  showFb('#calc-fb', ok);
  if (ok) {
    // 1かいめで せいかい なら ⭕、まちがえてから せいかい は ❌ のまま
    if (game.results[game.i] === undefined) game.results[game.i] = true;
    onCorrect();
    game.i++;
    if (game.kind === 'ta') {
      game.count++; const tn = $('#ta-n'); if (tn) tn.textContent = game.count;
      taProgress();
      setTimeout(() => { if (screen === 'calc-play' && game.kind === 'ta' && game.left > 0) showCalc(); }, 120);
      return;
    }
    if (game.i >= game.n) { game.done = true; defeat(); return; }
    updateHP();
    setTimeout(() => { if (screen === 'calc-play') showCalc(); }, 220);
    return;
  }
  // まちがい: すすまない。けして やりなおし
  game.results[game.i] = false;
  game.miss = (game.miss || 0) + 1;
  onWrong('#calc-wrap');
  if (game.miss >= 3) $('#calc-correct').innerHTML = 'ヒント: ' + fillTemplate(it.q, it.a);
  setTimeout(() => {
    if (screen !== 'calc-play') return;
    slots = it.a.map(() => ''); active = 0; locked = false;
    renderQ();
  }, game.kind === 'ta' ? 200 : 300);
}

/* ---------- 30びょう アタック ---------- */
let taTimer = null;
function startTA(level, md) {
  md = md || rewardModes(level.id).find(x => x.key === 'ta');
  const ta = DB.ta[current] || {};
  game = { kind: 'ta', level, md, items: makeCalcItems(level, 30), i: 0, results: [], startAt: Date.now(), combo: 0, count: 0, left: TA_SEC,
    stage: 0, prevBest: ta[level.id + TA_KEY] || 0, dress: isDress() };
  $('#calc-title').textContent = '⏱️ ' + level.name;
  go('calc-play');
  setupKeys(level);
  renderArena();
  showCalc();
  clearInterval(taTimer);
  let last = performance.now(), lastSec = TA_SEC;
  taTimer = setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000; last = now;
    if (screen !== 'calc-play' || game.kind !== 'ta') { clearInterval(taTimer); return; }
    if (document.visibilityState !== 'visible') return; // ほかの アプリに いる あいだは とまる
    game.left = Math.max(0, game.left - Math.min(dt, 0.5));
    const s = Math.ceil(game.left);
    const t = $('#ta-t'); if (t) { t.textContent = s; t.parentNode.classList.toggle('crit', s <= 10); }
    if (s !== lastSec && s <= 5 && s > 0) sound.beep();
    lastSec = s;
    if (game.left <= 0) { clearInterval(taTimer); finishTA(); }
  }, 100);
}
function finishTA() {
  locked = true;
  const n = game.count;
  const ta = DB.ta[current] = DB.ta[current] || {};
  const prev = ta[game.level.id + TA_KEY] || 0;
  const isBest = n > prev;
  if (isBest) ta[game.level.id + TA_KEY] = n;
  const r = DB.records[current] = DB.records[current] || {}, key = game.level.id + '_' + (game.md.rec || 'ta');
  if (!r[key] || n > r[key].count) r[key] = { count: n };
  const md = game.md, ids = rewardSlots(profile(current).style, game.level.id).ta;
  const achieved = md.tiers.map((t, i) => n >= t ? i : -1).filter(i => i >= 0);
  const fresh = giveRewards(ids, achieved, false);
  go('result');
  showRewardResult(ids, achieved, fresh, false, `${md.tiers[0]}もん とけたら なかまに なるよ`);
  if (isBest && n > 0) $('#r-badges').insertAdjacentHTML('beforeend', '<span class="badge best">🏆 ベスト きろく!</span>');
  starRewardBadge();
  const nextI = md.tiers.findIndex(t => n < t);
  $('#r-stars').textContent = '⭐'.repeat(achieved.length) + '☆'.repeat(md.tiers.length - achieved.length);
  $('#r-score').textContent = `${n} もん せいかい`;
  $('#r-detail').textContent = `${game.level.name}・${TA_SEC}びょう` + (nextI >= 0 ? `・つぎは ${md.tiers[nextI]}もん!` : '');
  $('#r-best').textContent = isBest && prev ? `まえの ベストは ${prev}もん` : prev ? `ベスト ${prev}もん` : '';
  sound.fanfare();
}

/* ========== とどうふけん プレイ ========== */
function prefLabel(pr, withYomi) { return withYomi ? `${pr[0]}<small>${pr[1]}</small>` : pr[0]; }
function startPref(level) {
  const p = profile(current);
  const yomi = true; // ふりがなは いつも つける
  let pool = shuffle(PREFS);
  if (level.id === 'q3' || level.id === 'q4') {
    // 県名と県庁所在地名がちがう県を多めに
    const diff = pool.filter(x => x[2].replace(/[市(].*$/, '') !== x[0].replace(/[都道府県]$/, ''));
    const same = pool.filter(x => !diff.includes(x));
    pool = shuffle(diff.slice(0, 7).concat(same.slice(0, 3)));
  }
  const items = pool.slice(0, SET_SIZE).map(pr => makePrefQ(level.id, pr, yomi));
  game = { kind: 'pref', level, items, i: 0, results: [], startAt: Date.now(), yomi, combo: 0, mon: pickMonster(level.id), dress: isDress() };
  $('#pref-title').textContent = level.name;
  go('pref-play');
  renderArena();
  showPref();
}
function makePrefQ(mode, pr, yomi) {
  const others = shuffle(PREFS.filter(x => x !== pr));
  if (mode === 'q1') {
    const opts = shuffle([pr, ...others.slice(0, 3)]);
    return { prompt: 'なんて よむ?', q: pr[0], opts: opts.map(o => o[1]), ans: pr[1] };
  }
  if (mode === 'q2') {
    return { prompt: 'どこの ちほう?', q: yomi ? `${pr[0]}<br><span style="font-size:.5em">${pr[1]}</span>` : pr[0], opts: REGIONS.slice(), ans: pr[4], eight: true };
  }
  if (mode === 'q3') {
    const opts = shuffle([pr, ...others.slice(0, 3)]);
    return { prompt: 'けんちょう しょざいち は?', q: yomi ? `${pr[0]}<br><span style="font-size:.5em">${pr[1]}</span>` : pr[0],
      opts: opts.map(o => yomi ? `${o[2]}<small>${o[3]}</small>` : o[2]), keys: opts.map(o => o[2]), ans: pr[2] };
  }
  // q4: 県庁所在地 → 県
  const opts = shuffle([pr, ...others.slice(0, 3)]);
  return { prompt: 'どの けんの 県庁所在地?', q: yomi ? `${pr[2]}<br><span style="font-size:.5em">${pr[3]}</span>` : pr[2],
    opts: opts.map(o => prefLabel(o, yomi)), keys: opts.map(o => o[0]), ans: pr[0] };
}
function showPref() {
  $('#pref-fb').classList.remove('show');
  locked = false;
  const it = game.items[game.i];
  $('#pref-prompt').textContent = it.prompt;
  $('#pref-q').innerHTML = it.q;
  const box = $('#pref-choices');
  box.className = 'choices' + (it.eight ? ' eight' : '');
  box.innerHTML = '';
  it.opts.forEach((o, k) => {
    const b = document.createElement('button');
    b.innerHTML = it.keys ? o : esc(o);
    b.dataset.key = it.keys ? it.keys[k] : o;
    b.onclick = () => answerPref(b);
    box.appendChild(b);
  });
}
function answerPref(btn) {
  if (locked || btn.disabled) return;
  const it = game.items[game.i];
  const ok = btn.dataset.key === it.ans;
  showFb('#pref-fb', ok);
  if (!ok) {
    // まちがい: その ボタンを つかえなくして もういちど えらぶ
    game.results[game.i] = false;
    btn.classList.add('wrong'); btn.disabled = true;
    onWrong('#pref-wrap');
    return;
  }
  locked = true;
  if (game.results[game.i] === undefined) game.results[game.i] = true;
  btn.classList.add('right');
  onCorrect();
  game.i++;
  if (game.i >= SET_SIZE) { defeat(); return; }
  updateHP();
  setTimeout(() => { if (screen === 'pref-play') showPref(); }, 700);
}

/* ========== ずかん ========== */
RENDER.zukan = () => {
  const z = zukanOf(current), all = allMonsterIds();
  const n = all.filter(id => z[id]).length, k = all.filter(id => z[id] && z[id].kira).length;
  $('#zk-count').textContent = `📖 ${n} / ${all.length} たい   ✨ キラキラ ${k} たい`;
  const box = $('#zk-list'); box.innerHTML = '';
  const groups = [[STAR_GROUP, STAR_REWARDS.map(x => x[1])]].concat(CALC_LEVELS.map(l => [l, Object.values(REWARD.monster[l.id] || {}).flat()]))
    .concat(PREF_LEVELS.map(l => [l, MONSTERS.filter(m => m.level === l.id).map(m => m.id)]));
  groups.forEach(([l, ids]) => {
    if (!ids.length) return;
    const g = document.createElement('div');
    g.className = 'zk-group';
    g.innerHTML = `<h3>${l.emoji} ${esc(l.name)}${l.star ? '(けいさんの ⭐を あつめると なかまに)' : PREF_LEVELS.includes(l) ? '(とどうふけん)' : `(レベル${l.grade})`}</h3><div class="zk-row"></div>`;
    const row = g.querySelector('.zk-row');
    ids.forEach(id => {
      const got = z[id], c = charInfo(id);
      const b = document.createElement('button');
      b.className = 'zk-cell' + (got ? '' : ' none');
      const pic = got ? c.svg({ kira: got.kira }) : c.hero ? `<span class="sil">${c.svg()}</span>` : monsterSVG(MONSTERS.find(m => m.id === id), { silhouette: true });
      b.innerHTML = pic + (got ? esc(c.name) : (c.boss ? '??? (ボス)' : '???')) + (got && got.kira ? '<span class="k">✨</span>' : '');
      b.onclick = () => { sound.tap(); if (got) openMon(id, l); else if (l.star) askGoLevel(null, pic, `けいさんの ⭐を ${STAR_REWARDS.find(x => x[1] === id)[0]}こ あつめると なかまに なるよ(いま ${totalStars(current)}こ)`, '▶ けいさんへ', '⭐あつめ ごほうび'); else askGoLevel(l, pic, c.boss ? 'ボスは この ゲームで でてくるよ' : 'この ゲームで なかまに なるよ'); };
      row.appendChild(b);
    });
    box.appendChild(g);
  });
};
// ずかん・きせかえの まだの ところを おしたら、その ゲームに いけるように
function goLevel(l) {
  const p = profile(current);
  if (PREF_LEVELS.includes(l)) { startPref(l); return; }
  if (l.grade && p.lv !== l.grade) { p.lv = l.grade; save(); }
  go('calc-menu');
  openModes(l);
}
function askGoLevel(l, pic, text, btnText, title) {
  $('#zk-box').classList.remove('wide');
  $('#zk-box').innerHTML = `<div class="ask-pic">${pic || ''}</div><h3>${l ? `${l.emoji} ${esc(l.name)}` : title || '🌟 ボーナス'}</h3><p>${text}</p>
    <div class="btnrow" style="margin-top:12px"><button class="btn gray" id="zk-close">とじる</button>${l || btnText ? `<button class="btn" id="zk-go">${btnText || '▶ あそびに いく'}</button>` : ''}</div>`;
  $('#zk-modal').classList.add('on');
  $('#zk-close').onclick = () => $('#zk-modal').classList.remove('on');
  const g = $('#zk-go');
  if (g) g.onclick = () => { sound.tap(); $('#zk-modal').classList.remove('on'); l ? goLevel(l) : go('calc-menu'); };
}
function openMon(id, lv) {
  const got = zukanOf(current)[id], c = charInfo(id);
  $('#zk-box').classList.remove('wide');
  $('#zk-box').innerHTML = `${c.svg({ kira: got.kira })}<h3>${c.boss ? '👑 ' : ''}${esc(c.name)}</h3>
    <p>${esc(lv.name)} で なかまに なる</p><p>ゲットした かず: ${got.n} かい</p>
    <p>${got.kira ? '✨ キラキラ ゲットずみ!' : 'ノーミスで ゲットすると キラキラに なるよ'}</p>
    <div class="btnrow" style="margin-top:12px"><button class="btn" id="zk-close">とじる</button></div>`;
  $('#zk-modal').classList.add('on');
  $('#zk-close').onclick = () => $('#zk-modal').classList.remove('on');
}
$('#zk-modal').onclick = e => { if (e.target.id === 'zk-modal') $('#zk-modal').classList.remove('on'); };

/* ========== きせかえ ルーム ========== */
let closetTab = 'hair';
// きる: ワンピースを きたら トップス・ボトムスは かくれる。アクセ・もちもの・はいけいは もう一度 おすと はずす
function wear(it) {
  const o = outfitOf(current);
  if (it.cat === 'dress') o.dress = o.dress === it.id ? null : it.id;
  else if (it.cat === 'top' || it.cat === 'bottom') { o[it.cat] = it.id; o.dress = null; }
  else if (['acc', 'hat', 'hand', 'pet', 'bg'].includes(it.cat)) o[it.cat] = o[it.cat] === it.id ? null : it.id;
  else o[it.cat] = it.id;
  save();
}
function wearPreview(o, it) {
  const p = Object.assign({}, o);
  if (it.cat === 'dress') p.dress = it.id;
  else if (it.cat === 'top' || it.cat === 'bottom') { p[it.cat] = it.id; p.dress = null; }
  else p[it.cat] = it.id;
  return p;
}
function isWorn(o, it) {
  const hidden = (it.cat === 'top' || it.cat === 'bottom') && !!o.dress; // ワンピースの したは みえない
  if (it.starter) return !o[it.cat] && !hidden;
  return o[it.cat] === it.id && !hidden;
}
RENDER.closet = () => {
  const c = closetOf(current), o = outfitOf(current);
  $('#cl-chara').innerHTML = charSVG(o, { kira: hasKira(current) });
  $('#cl-count').textContent = `👗 ${Object.keys(c).length} / ${DU_ITEMS.length} こ あつめた`;
  $('#cl-tabs').innerHTML = DU_CATS.map(t => `<button data-cat="${t.k}" class="${t.k === closetTab ? 'on' : ''}">${t.icon}<span>${t.name}</span></button>`).join('');
  $$('#cl-tabs button').forEach(b => b.onclick = () => { sound.tap(); closetTab = b.dataset.cat; RENDER.closet(); });
  const list = (DU_STARTER[closetTab] ? [DU_STARTER[closetTab]] : []).concat(DU_ITEMS.filter(x => x.cat === closetTab));
  const owned = list.filter(it => it.starter || c[it.id]), locked = list.filter(it => !it.starter && !c[it.id]);
  const box = $('#cl-items'); box.innerHTML = '';
  owned.forEach(it => {
    const b = document.createElement('button');
    b.className = 'cl-item' + (isWorn(o, it) ? ' worn' : '');
    b.innerHTML = `${itemSVG(it)}<span>${esc(it.name)}</span>${c[it.id] && c[it.id].kira ? '<i class="k">✨</i>' : ''}${isWorn(o, it) ? '<i class="w">きてる</i>' : ''}`;
    b.onclick = () => { sound.tap(); if (it.starter) { o[it.cat] = null; if (it.cat !== 'hair' && it.cat !== 'shoes') o.dress = null; save(); } else wear(it); RENDER.closet(); };
    box.appendChild(b);
  });
  locked.forEach(it => {
    const lv = ALL_LEVELS.find(l => l.id === it.level);
    const b = document.createElement('button');
    b.className = 'cl-item lock';
    b.onclick = () => {
      sound.tap();
      const q = '<div class="q" style="font-size:64px;font-weight:900;color:var(--sub)">?</div>';
      if (it.bonus) askGoLevel(null, q, 'ごほうびを ぜんぶ あつめた レベルで、もういちど 目標を クリアすると もらえるよ', '▶ けいさんに いく');
      else if (lv) askGoLevel(lv, q, it.special ? 'この ゲームの とくべつな ごほうびだよ' : 'この ゲームで もらえるよ');
    };
    b.innerHTML = `<div class="q">?</div><span>${it.bonus ? '🌟 ぜんぶ あつめた レベルで もういちど クリア' : lv ? lv.emoji + ' ' + esc(lv.name) : ''}${it.special ? '<br>(とくべつ)' : ''}</span>`;
    box.appendChild(b);
  });
};

/* ========== おしまい画面 ========== */
RENDER.timeup = () => {
  const p = current && profile(current);
  $('#tu-title').textContent = p ? `${p.name}、きょうは ここまで!` : 'きょうは ここまで!';
  current = null;
};

/* ========== 保護者: 暗証番号 ========== */
let pinBuf = '', pinMode = 'check', pinFirst = '';
function openPin() {
  pinBuf = ''; pinFirst = '';
  pinMode = DB.pin ? 'check' : 'set1';
  go('pin');
}
RENDER.pin = () => {
  current = null;
  $('#pin-title').textContent = pinMode === 'check' ? '保護者の暗証番号' : '暗証番号を決めてください';
  $('#pin-sub').textContent = pinMode === 'set2' ? 'もう一度入力してください' : '4けたの数字(子どもに見られないように)';
  $('#pin-dots').textContent = '●'.repeat(pinBuf.length) + '○'.repeat(4 - pinBuf.length);
};
(function buildPinpad() {
  const box = $('#pinpad');
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].forEach(k => {
    const b = document.createElement('button');
    b.textContent = k;
    if (!k) b.style.visibility = 'hidden';
    b.onclick = () => pinKey(k);
    box.appendChild(b);
  });
})();
function pinKey(k) {
  if (k === '⌫') pinBuf = pinBuf.slice(0, -1);
  else if (pinBuf.length < 4) pinBuf += k;
  RENDER.pin();
  if (pinBuf.length < 4) return;
  setTimeout(() => {
    if (pinMode === 'check') {
      if (pinBuf === DB.pin) { go('parent'); return; }
      $('#pin-sub').textContent = 'ちがいます';
    } else if (pinMode === 'set1') {
      pinFirst = pinBuf; pinMode = 'set2';
    } else {
      if (pinBuf === pinFirst) { DB.pin = pinBuf; save(); go('parent'); return; }
      pinMode = 'set1'; $('#pin-sub').textContent = '一致しませんでした。最初から入力してください';
    }
    pinBuf = '';
    $('#pin-dots').textContent = '○○○○';
    if (pinMode === 'set2') $('#pin-sub').textContent = 'もう一度入力してください';
    if (pinMode === 'set1' && !pinFirst) $('#pin-title').textContent = '暗証番号を決めてください';
  }, 150);
}
$('#open-parent').onclick = openPin;

/* ========== 保護者: 設定 ========== */
RENDER.parent = () => {
  current = null;
  applyTheme(null);
  const body = $('#parent-body');
  const limits = [5, 10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120];
  body.innerHTML = DB.profiles.map(p => {
    const u = usageOf(p.id);
    const zn = Object.keys(zukanOf(p.id)).length;
    return `<div class="panel" data-pid="${p.id}" style="border-top:8px solid ${(THEMES[p.theme] || THEMES.ohisama).accent}">
      <div class="row"><span style="font-size:36px">${AVATARS[p.avatar % AVATARS.length]}</span>
        <input type="text" class="f-name" value="${esc(p.name)}" maxlength="10">
        <button class="sbtn f-avatar">アイコン変更</button></div>
      <div class="row">たんじょうび(4けた)
        <input type="text" class="f-bday" inputmode="numeric" maxlength="4" value="${esc(p.bday || '')}" placeholder="0503" style="width:5em">
        ${p.bday ? '' : '<b style="color:#c03030">未登録(ログインできません)</b>'}</div>
      <div class="row">あそびかた
        <select class="f-style"><option value="monster" ${p.style !== 'dressup' ? 'selected' : ''}>かいじゅうバトル</option><option value="dressup" ${p.style === 'dressup' ? 'selected' : ''}>きせかえ</option></select></div>
      <div class="row">テーマ
        <select class="f-theme">${Object.entries(THEMES).map(([k, t]) => `<option value="${k}" ${k === p.theme ? 'selected' : ''}>${t.name}</option>`).join('')}</select>
        タイトル <input type="text" class="f-title" value="${esc(p.title || '')}" maxlength="14" placeholder="まなびランド" style="width:11em"></div>
      <div class="row">1日の上限
        <select class="f-limit">${limits.map(m => `<option value="${m}" ${m === p.limitMin ? 'selected' : ''}>${m}分</option>`).join('')}</select></div>
      <div class="row">今日の使用: <b>${Math.floor(u.sec / 60)}分${Math.floor(u.sec % 60)}秒</b> / 上限 ${Math.round(limitSec(p) / 60)}分${u.bonusSec ? `(延長 +${u.bonusSec / 60}分含む)` : ''}</div>
      <div class="row" style="color:var(--sub);font-size:16px">ずかん ${zn} / ${allMonsterIds().length} たい・きせかえ ${Object.keys(closetOf(p.id)).length} / ${DU_ITEMS.length} こ</div>
      <div class="row">
        <button class="sbtn primary f-ext">今日だけ +10分</button>
        <button class="sbtn f-reset">今日の使用時間を0に</button>
        <button class="sbtn danger f-del">この子を削除</button>
      </div>
    </div>`;
  }).join('') + `
    <div class="row"><button class="sbtn primary" id="f-add">+ 子どもを追加</button></div>
    <div class="panel"><h3>その他</h3>
      <div class="row"><button class="sbtn" id="f-pin">暗証番号を変更</button></div>
      <div class="row" style="color:var(--sub);font-size:15px">記録と設定はこの端末の中だけに保存されます。ブラウザのデータを消すとリセットされます。別の端末へ移すときやバックアップには、下の「引っ越し・バックアップ」を使ってください。<br>
      時間制限はアプリ内の仕組みなので、確実に止めたい場合は iPad のスクリーンタイム / Android のファミリーリンクも併用してください。</div>
    </div>
    <div class="panel"><h3>引っ越し・バックアップ</h3>
      <div class="row" style="color:var(--sub);font-size:15px">全員分の記録・ずかん・きせかえ・設定(暗証番号を含む)をまとめて書き出します。保存したファイルを移したい端末で「ファイルから読み込む」と、その端末の記録は<b>まるごと置き換わります</b>(足し合わせではありません)。</div>
      <div class="row"><button class="sbtn primary" id="f-exp-file">ファイルに保存</button></div>
      <div class="row"><button class="sbtn" id="f-imp-file">ファイルから読み込む</button><input type="file" id="f-imp-input" accept=".json,.txt,application/json,text/plain" style="display:none"></div>
    </div>
    <div class="panel">
      <div class="row" style="color:var(--sub);font-size:13px">かんじの 字形・部首・ことばは KanjiVG(© Ulrich Apel, CC BY-SA 3.0)と KANJIDIC2・JMdict(© EDRDG, CC BY-SA 4.0)を もとに 作っています。辞書によって 部首の 決め方が ちがう 字は、部首の 問題に 出していません。</div>
      <div class="row" style="color:var(--sub);font-size:14px">バージョン ${APP_VERSION}</div>
    </div>`;
  body.querySelectorAll('.panel[data-pid]').forEach(el => {
    const p = profile(el.dataset.pid);
    el.querySelector('.f-name').onchange = e => {
      const n = e.target.value.normalize('NFKC').trim();
      if (!n || DB.profiles.some(x => x !== p && normName(x.name) === normName(n))) { alert('名前が空か、ほかの人と同じです'); e.target.value = p.name; return; }
      p.name = n; save();
    };
    el.querySelector('.f-bday').onchange = e => {
      const b = e.target.value.normalize('NFKC');
      if (!okBday(b)) { alert('4けたの 月日で 入力してください(5月3日 → 0503)'); e.target.value = p.bday || ''; return; }
      if (DB.profiles.some(x => x !== p && x.bday === b && normName(x.name) === normName(p.name))) { alert('同じ名前・誕生日の人がいます'); return; }
      p.bday = b; save(); RENDER.parent();
    };
    el.querySelector('.f-style').onchange = e => { p.style = e.target.value; save(); RENDER.parent(); };
    el.querySelector('.f-theme').onchange = e => { p.theme = e.target.value; save(); RENDER.parent(); };
    el.querySelector('.f-title').onchange = e => { p.title = e.target.value.trim(); save(); };
    el.querySelector('.f-limit').onchange = e => { p.limitMin = Number(e.target.value); save(); RENDER.parent(); };
    el.querySelector('.f-avatar').onclick = () => { p.avatar = (p.avatar + 1) % AVATARS.length; save(); RENDER.parent(); };
    el.querySelector('.f-ext').onclick = () => { usageOf(p.id).bonusSec += 600; save(); RENDER.parent(); };
    el.querySelector('.f-reset').onclick = () => { if (confirm(`${p.name}の今日の使用時間を0に戻しますか?`)) { usageOf(p.id).sec = 0; save(); RENDER.parent(); } };
    const del = el.querySelector('.f-del');
    if (del) del.onclick = () => {
      if (!confirm(`${p.name}を削除しますか?記録とずかんも消えます。`)) return;
      DB.profiles = DB.profiles.filter(x => x !== p);
      ['usage', 'records', 'zukan', 'ta', 'closet', 'outfit', 'kparts', 'kanji', 'krec', 'hira', 'isle'].forEach(k => delete DB[k][p.id]);
      save(); RENDER.parent();
    };
  });
  $('#f-add').onclick = () => {
    const id = 'p' + Date.now().toString(36);
    let n = 'あたらしい子', k = 2;
    while (DB.profiles.some(x => normName(x.name) === normName(n))) n = 'あたらしい子' + k++;
    DB.profiles.push({ id, name: n, bday: '', grade: 1, lv: 1, klv: 1, limitMin: 30, avatar: DB.profiles.length % AVATARS.length, theme: 'mori', title: '', style: 'monster' });
    save(); RENDER.parent();
  };
  $('#f-pin').onclick = () => { pinBuf = ''; pinFirst = ''; pinMode = 'set1'; go('pin'); };
  $('#f-exp-file').onclick = async () => {
    try {
      const code = await makeMoveCode();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
      a.download = 'manabi-backup-' + today() + '.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { alert('書き出しに失敗しました'); }
  };
  $('#f-imp-file').onclick = () => $('#f-imp-input').click();
  $('#f-imp-input').onchange = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) importMoveCode(await f.text());
  };
};

/* ========== 引っ越し・バックアップ(ファイル) ==========
   ファイルの中身は テキスト1行(下の形式)
   形式: "MANABI1:" + base64(gzip(JSON))。gzip が使えないブラウザでは "MANABI0:" + base64(JSON) */
const MOVE_PREFIX_GZ = 'MANABI1:', MOVE_PREFIX_RAW = 'MANABI0:';
function bytesToB64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function b64ToBytes(b) { const s = atob(b); const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; }
async function pipeBytes(u8, stream) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }
async function makeMoveCode() {
  const raw = localStorage.getItem(STORE_KEY) || JSON.stringify(DB);
  const u8 = new TextEncoder().encode(raw);
  if (typeof CompressionStream === 'function') return MOVE_PREFIX_GZ + bytesToB64(await pipeBytes(u8, new CompressionStream('gzip')));
  return MOVE_PREFIX_RAW + bytesToB64(u8);
}
async function parseMoveCode(text) {
  const t = String(text || '').replace(/\s+/g, '');
  let u8;
  if (t.startsWith(MOVE_PREFIX_GZ)) {
    if (typeof DecompressionStream !== 'function') throw new Error('このブラウザでは読み込めません(ブラウザを最新にしてください)');
    u8 = await pipeBytes(b64ToBytes(t.slice(MOVE_PREFIX_GZ.length)), new DecompressionStream('gzip'));
  } else if (t.startsWith(MOVE_PREFIX_RAW)) u8 = b64ToBytes(t.slice(MOVE_PREFIX_RAW.length));
  else throw new Error('まなびランドのバックアップファイルではないようです');
  const d = JSON.parse(new TextDecoder().decode(u8));
  if (!d || !Array.isArray(d.profiles)) throw new Error('データの形がちがいます');
  return d;
}
async function importMoveCode(text) {
  let d;
  try { d = await parseMoveCode(text); }
  catch (e) { alert('読み込めませんでした: ' + (e && e.message && /[ぁ-ん]/.test(e.message) ? e.message : 'ファイルが壊れていないか確認してください')); return; }
  const names = d.profiles.map(p => p.name).join('・') || '(なし)';
  if (!confirm(`読み込むデータ: ${names}\n\nこの端末の記録はすべて置き換わります。よろしいですか?`)) return;
  let curRev = 0; try { curRev = (JSON.parse(localStorage.getItem(STORE_KEY) || 'null') || {})._rev || 0; } catch (e) {}
  d._rev = Math.max(curRev, DB._rev || 0, d._rev || 0) + 1;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); }
  catch (e) { alert('保存できませんでした(端末の空き容量を確認してください)'); return; }
  load();
  alert('読み込みました');
  go('profiles');
}

/* ========== オフライン(Service Worker)と更新通知 ========== */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      const offer = w => {
        const t = $('#update-toast');
        t.dataset.update = '1';
        t.querySelector('span').textContent = '新しいバージョンがあります';
        const b = t.querySelector('button');
        b.style.display = '';
        b.onclick = () => { if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING'); setTimeout(() => location.reload(), 800); };
        t.classList.add('on');
      };
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      // 開くたび・画面に戻るたびに更新を確認(オフライン時は失敗するだけ)
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // ここで save() すると、べつの まど(ブラウザと アプリ など)の ふるい データで うわがきして しまうので しない
      if (reloaded) return; reloaded = true;
      // ゲームの とちゅうなら、メニューに もどった ときに よみなおす
      if (PLAY_SCREENS.has(screen)) pendingReload = true; else location.reload();
    });
  });
}

/* ========== べつの まどで データが かわったら よみなおす ==========
   ブラウザと ホーム画面アプリを りょうほう ひらいていると、ふるい ほうが あたらしい きろくを
   うわがき してしまう ことが あるので、ほかの まどの 保存を うけとったら DB を よみなおす */
window.addEventListener('storage', e => { if (e.key === STORE_KEY && e.newValue) load(); });

/* ========== 起動 ========== */
load();
// iOS: ホーム画面アプリとして使うとデータが消されにくくなるよう永続化を要求
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
go('profiles');
