'use strict';
/* ========== まなびじま ==========
 * じぶんで かおを つくった じゅうにんが すむ しま。
 * - なやみ: 1日 3けん・1けん 3もん。もんだいは いまの けいさん・かんじ・とどうふけんから、えらんでいる レベルで だす
 * - ごはん: いつもの もんだいを とくと 1つ もらえる。じゅうにんは 1日 1かい たべる
 * - なやみと ごはんが おわると じゅうにんは ねる(しまの 1日は そこで おしまい)
 * - やすんでも かなしまない・へらない・なやみは たまらない。しまの じかんも 1日の 上限に ふくむ
 * きろくは DB.isle[こどもid]。load() で DB が いれかわるので、まいかい isleOf() から とりなおす
 */
['isle', 'isle-home', 'isle-make', 'isle-play'].forEach(s => COUNTED.add(s));
['isle-make', 'isle-play'].forEach(s => PLAY_SCREENS.add(s));

const ISLE_WORRIES = 3, ISLE_QS = 3;           // 1日の なやみ・1けんの もんだい
const ISLE_START = 2, ISLE_STEP = 5, ISLE_MAX = 8; // さいしょの 人数・なやみ なんけんで 1人 ふえるか・さいだい

/* ---------- ごはん ---------- */
const ISLE_FOODS = [
  ['onigiri', '🍙', 'おにぎり', 'calc'], ['pan', '🍞', 'しょくパン', 'calc'], ['ramen', '🍜', 'ラーメン', 'calc'],
  ['pasta', '🍝', 'スパゲッティ', 'calc'], ['croissant', '🥐', 'クロワッサン', 'calc'], ['hotcake', '🥞', 'ホットケーキ', 'calc'],
  ['curry', '🍛', 'カレー', 'kanji'], ['nabe', '🍲', 'おなべ', 'kanji'], ['egg', '🍳', 'めだまやき', 'kanji'],
  ['ebi', '🍤', 'エビフライ', 'kanji'], ['gyoza', '🥟', 'ギョーザ', 'kanji'], ['burger', '🍔', 'ハンバーガー', 'kanji'],
  ['ringo', '🍎', 'あおもりの りんご', 'pref'], ['mikan', '🍊', 'えひめの みかん', 'pref'], ['ocha', '🍵', 'しずおかの おちゃ', 'pref'],
  ['kani', '🦀', 'ほっかいどうの カニ', 'pref'], ['budo', '🍇', 'やまなしの ぶどう', 'pref'], ['ichigo', '🍓', 'とちぎの いちご', 'pref'],
  ['donut', '🍩', 'ドーナツ', 'hira'], ['cookie', '🍪', 'クッキー', 'hira'], ['cake', '🍰', 'ケーキ', 'hira'],
  ['dango', '🍡', 'おだんご', 'hira'], ['soft', '🍦', 'ソフトクリーム', 'hira'], ['pudding', '🍮', 'プリン', 'hira'],
].map(([id, e, name, src]) => ({ id, e, name, src }));
const isleFood = id => ISLE_FOODS.find(f => f.id === id);

/* ---------- きろく ---------- */
function isleOf(pid) {
  const s = DB.isle[pid] = DB.isle[pid] || {};
  s.res = s.res || []; s.food = s.food || {}; s.solved = s.solved || 0;
  return s;
}
function isleOn(pid) { const p = profile(pid); return !!p && !p.isleOff; }
function isleSlots(s) { return Math.min(ISLE_MAX, ISLE_START + Math.floor(s.solved / ISLE_STEP)); }
function isleRes(id) { return isleOf(current).res.find(r => r.id === id); }
// きょうの なやみ。日が かわったら あたらしい 3けん(のこりは たまらない)
function isleDay(pid) {
  const s = isleOf(pid);
  if (!s.day || s.day.date !== today()) s.day = { date: today(), off: Math.floor(Math.random() * ISLE_MAX), w: [] };
  if (s.res.length && !s.day.w.length) {
    s.day.w = shuffle(['calc', 'kanji', 'pref']).slice(0, ISLE_WORRIES).map(k => ({ k, i: 0, done: false }));
    isleAssign(s);
  }
  return s.day;
}
// まだ はじめていない なやみを じゅうにんに わりふる(ひとりに かたよらないように)
function isleAssign(s) {
  s.day.w.forEach((w, j) => { if (!w.i && !w.done) w.r = s.res[(s.day.off + j) % s.res.length].id; });
}
const isleWorry = r => isleDay(current).w.findIndex(w => w.r === r.id && !w.done);
const isleFed = r => r.fed === today();
const isleAsleep = r => isleWorry(r) < 0 && isleFed(r);

/* ========== かお ========== */
const IS_SKIN = ['#ffe9dc', '#ffe3d1', '#f7cfae', '#e8b088', '#c08457', '#8d5a3a'];
const IS_HAIR = { crew: 'みじかい かみ', short: 'ショート', bob: 'ボブ', long: 'ロング', twin: 'ツインテール', pony: 'ポニーテール', bun: 'おだんご', wave: 'ふわふわ' };
const IS_HCOL = ['black', 'brown', 'blond', 'red', 'pinkh', 'violet', 'aqua', 'silver'];
const IS_CHIN = {
  maru: 'M90,112 A60,60 0 0 1 210,112 L210,124 A60,58 0 0 1 90,124 Z',
  tamago: 'M90,112 A60,60 0 0 1 210,112 Q212,150 184,172 Q150,196 116,172 Q88,150 90,112 Z',
  shikaku: 'M90,112 A60,60 0 0 1 210,112 L209,146 Q206,180 172,182 L128,182 Q94,180 91,146 Z',
  hoso: 'M90,112 A60,60 0 0 1 210,112 Q210,146 178,174 Q150,198 122,174 Q90,146 90,112 Z',
};
const IS_INK = '#4a3048';
// x = まんなか、y = たかさ、m = ひだりは -1・みぎは 1(そとがわの むき)
const IS_EYE = {
  maru: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="11" fill="${IS_INK}"/><circle cx="${x + 3}" cy="${y - 4}" r="3.4" fill="#fff"/>`,
  ten: (x, y) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${IS_INK}"/>`,
  niko: (x, y) => `<path d="M${x - 10},${y + 3} Q${x},${y - 10} ${x + 10},${y + 3}" fill="none" ${DL(4)}/>`,
  tare: (x, y, m) => `<ellipse cx="${x}" cy="${y + 1}" rx="7" ry="8" fill="${IS_INK}"/><circle cx="${x + 2}" cy="${y - 2}" r="2.4" fill="#fff"/><path d="M${x - 10 * m},${y - 10} Q${x},${y - 12} ${x + 11 * m},${y - 1}" fill="none" ${DL(3.5)}/>`,
  tsuri: (x, y, m) => `<ellipse cx="${x}" cy="${y + 1}" rx="7" ry="8" fill="${IS_INK}"/><circle cx="${x + 2}" cy="${y - 2}" r="2.4" fill="#fff"/><path d="M${x - 10 * m},${y - 3} Q${x},${y - 11} ${x + 12 * m},${y - 12}" fill="none" ${DL(3.5)}/>`,
  kira: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="12.5" fill="${IS_INK}"/><ellipse cx="${x}" cy="${y + 5}" rx="7" ry="6" fill="#5b8fd6"/><circle cx="${x + 3.5}" cy="${y - 5}" r="4" fill="#fff"/><circle cx="${x - 4}" cy="${y + 4}" r="2" fill="#fff"/>`,
  jito: (x, y) => `<path d="M${x - 10},${y - 3} L${x + 10},${y - 3} Q${x + 9},${y + 9} ${x},${y + 9} Q${x - 9},${y + 9} ${x - 10},${y - 3} Z" fill="#fff" ${DL(3)}/><circle cx="${x}" cy="${y + 2}" r="4.5" fill="${IS_INK}"/>`,
  matsuge: (x, y, m) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="11" fill="${IS_INK}"/><circle cx="${x + 3}" cy="${y - 4}" r="3.4" fill="#fff"/><path d="M${x + 6 * m},${y - 8} l${7 * m},-5 M${x + 8 * m},${y - 3} l${7 * m},-2" ${DL(3)}/>`,
  sleep: (x, y) => `<path d="M${x - 10},${y} Q${x},${y + 9} ${x + 10},${y}" fill="none" ${DL(4)}/>`, // ねている とき だけ
};
const IS_BROW = {
  hoso: (x, y) => `<path d="M${x - 9},${y} Q${x},${y - 5} ${x + 9},${y}" fill="none" ${DL(2.5)}/>`,
  futo: (x, y) => `<path d="M${x - 9},${y} Q${x},${y - 5} ${x + 9},${y}" fill="none" ${DL(6)}/>`,
  kiri: (x, y, m) => `<path d="M${x - 9 * m},${y + 2} L${x + 10 * m},${y - 5}" fill="none" ${DL(4.5)}/>`,
  komari: (x, y, m) => `<path d="M${x - 9 * m},${y - 5} L${x + 10 * m},${y + 2}" fill="none" ${DL(4)}/>`,
};
const IS_MOUTH = {
  niko: `<path d="M141,158 Q150,168 159,158" fill="none" ${DL(3)}/>`,
  open: `<path d="M138,156 L162,156 Q160,174 150,174 Q140,174 138,156 Z" fill="#e8636f" ${DL(2.5)}/>`,
  neko: `<path d="M138,157 Q144,166 150,158 Q156,166 162,157" fill="none" ${DL(3)}/>`,
  flat: `<path d="M142,162 L158,162" fill="none" ${DL(3)}/>`,
  chibi: `<ellipse cx="150" cy="162" rx="5" ry="6" fill="#e8636f" ${DL(2.5)}/>`,
  ha: `<path d="M136,156 Q150,160 164,156 Q162,171 150,171 Q138,171 136,156 Z" fill="#fff" ${DL(2.5)}/><path d="M138,163 Q150,167 162,163" fill="none" ${DL(1.5)}/>`,
};
const IS_NOSE = {
  none: '', chiisai: `<path d="M147,147 Q150,151 153,147" fill="none" ${DL(2.5)}/>`,
  marui: `<ellipse cx="150" cy="147" rx="6" ry="4.5" fill="#e88f7d" opacity=".75"/>`,
};
const IS_EXTRA = {
  none: () => '',
  hoppe: () => [112, 188].map(x => `<ellipse cx="${x}" cy="153" rx="9" ry="5.5" fill="#ff8fa3" opacity=".6"/>`).join(''),
  soba: () => [[116, 151], [123, 155], [111, 157], [184, 151], [177, 155], [189, 157]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#9c5a3c"/>`).join(''),
  megane: (d, y) => [150 - d, 150 + d].map(x => `<circle cx="${x}" cy="${y}" r="17" fill="#fff" fill-opacity=".2" stroke="#3a4a7a" stroke-width="3.5"/>`).join('') + `<path d="M${150 - d + 17},${y} L${150 + d - 17},${y}" stroke="#3a4a7a" stroke-width="3.5"/>`,
};
const IS_DX = [-3, 0, 5], IS_DY = [-2, 2, 7];

// しらない あたいが はいっていても こわれないように、かならず 表に ある ものを つかう
const isVal = (tbl, k) => Object.prototype.hasOwnProperty.call(tbl, k) ? tbl[k] : Object.values(tbl)[0];
// くちを ひらいた え(しゃべる ときに こうごに だす)。もとから ひらいている くちは、とじた えに する
const IS_FLAP = m => ['open', 'chibi', 'ha'].includes(m) ? IS_MOUTH.niko : `<ellipse cx="150" cy="162" rx="9" ry="8" fill="#e8636f" ${DL(2.5)}/>`;
function isleFace(f, asleep, live) {
  const d = 23 + (IS_DX[f.dx] || 0), y = 130 + (IS_DY[f.dy] === undefined ? 2 : IS_DY[f.dy]);
  const both = fn => fn(150 - d, y, -1) + fn(150 + d, y, 1);
  const brow = isVal(IS_BROW, f.brow);
  return `<path d="${isVal(IS_CHIN, f.chin)}" fill="${DU_SKIN}" ${DL()}/>` +
    [90, 210].map(x => `<ellipse cx="${x}" cy="128" rx="8" ry="11" fill="${DU_SKIN}" ${DL()}/>`).join('') +
    `<g class="is-eyes">${both(asleep ? IS_EYE.sleep : isVal(IS_EYE, f.eye))}</g>` + brow(150 - d, y - 18, -1) + brow(150 + d, y - 18, 1) +
    isVal(IS_NOSE, f.nose) + `<g class="is-mc">${isVal(IS_MOUTH, f.mouth)}</g>` + (live ? `<g class="is-mo">${IS_FLAP(f.mouth)}</g>` : '') + isVal(IS_EXTRA, f.extra)(d, y);
}
// みじかい かみ(きせかえの ごほうびには まぜない)
const _isBack0 = duHairBack, _isFront0 = duHairFront;
duHairBack = it => it.shape === 'crew' ? '' : _isBack0(it);
duHairFront = it => {
  if (it.shape !== 'crew') return _isFront0(it);
  const c = duCol(it), hi = shade(c, 0.35);
  return `<path d="M89,122 Q80,52 150,50 Q220,52 211,122 L203,120 Q204,102 194,92 Q172,98 150,90 Q128,98 106,92 Q96,102 97,120 Z" fill="${c}" ${DL()}/>` +
    `<path d="M112,70 Q130,60 150,60" fill="none" stroke="${hi}" stroke-width="5" stroke-linecap="round" opacity=".8"/>`;
};

const IS_VB = { icon: '78 44 144 144', face: '62 -6 176 206', full: '30 -10 240 425' };
function isleSVG(r, opt = {}) {
  const f = r.face, w = r.wear || {};
  const has = (cat, shape) => DU_ITEMS.some(x => x.cat === cat && x.shape === shape);
  const col = (tbl, k, dflt) => tbl[k] ? k : dflt;
  const o = Object.assign({}, w, {
    hair: { cat: 'hair', shape: IS_HAIR[f.hair] || has('hair', f.hair) ? f.hair : 'crew', color: col(DU_HAIR, f.hcol, 'brown') },
    top: w.top || { cat: 'top', shape: 'tee', color: col(DU_COLORS, r.tcol, 'lemon') },
    bottom: w.bottom || { cat: 'bottom', shape: ['pants', 'shorts', 'skirt'].includes(r.bot) ? r.bot : 'pants', color: col(DU_COLORS, r.bcol, 'navy') },
    shoes: w.shoes || { cat: 'shoes', shape: 'sneaker', color: 'white' },
  });
  return charSVG(o, { viewBox: IS_VB[opt.view || 'face'], face: isleFace(f, opt.asleep, opt.live), parts: opt.live, skin: IS_SKIN[f.skin] || IS_SKIN[1] });
}

// うごく じゅうにん。まばたきの タイミングは ひとりずつ ずらす
const isleHash = id => hashStr(String(id));
function isleLive(r, view, asleep) {
  return `<div class="live${asleep ? ' nap' : ''}" style="height:100%;--d:-${(isleHash(r.id) % 40) / 10}s">${isleSVG(r, { view, asleep, live: true })}</div>`;
}

/* ========== こえ ==========
 * きかいに はいっている 日本語の よみあげ(localService)だけを つかう。ネットの こえは なまえが そとに 出るので つかわない。
 * こえが ない・うごかない きかいでは「ぽぽぽ」と なる。どちらも ふきだしの 文字は かならず 出る
 */
const IS_PITCH = [['ひくい', 0.4], ['ふつう', 1.1], ['たかい', 1.6], ['すごく たかい', 2]];
const IS_RATE = [['ゆっくり', 0.8], ['ふつう', 1.15], ['はやい', 1.6]];
const IS_STYLE = ['ふつう', 'かくかく'];
const isleVoiceOf = r => ({ p: IS_PITCH[r.vp] ? r.vp : isleHash(r.id) % 4, r: IS_RATE[r.vr] ? r.vr : isleHash(r.id + 'r') % 3, s: IS_STYLE[r.vs] ? r.vs : 0 });
const isleMuted = () => { const p = current && profile(current); return !!(p && p.isleMute); };
sound.muted = () => screen.startsWith('isle') && isleMuted();
const isleTTS = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' ? speechSynthesis : null;
const isleJa = () => { try { return isleTTS && isleTTS.getVoices().find(v => /^ja/i.test(v.lang) && v.localService); } catch (e) { return null; } };
isleJa(); // こえの 一覧は あとから とどくので、さきに よんでおく
let isleNoVoice = false; // こえが でない きかいと わかったら、つぎからは すぐ「ぽぽぽ」
// かくかく: かなを 2音ずつ「、」で くぎって、ぼうよみに する。漢字と 数は 読みが かわるので きらない
function isleKaku(say) {
  const s = isleOf(current), names = [profile(current).name].concat(s.res.map(x => x.name));
  const one = '[ぁ-ゖァ-ヺ][ぁぃぅぇぉゃゅょゎァィゥェォャュョヮー]*', cut = new RegExp(`(?:${one}){1,2}[んっンッ]?|[0-9]+(?:\\.[0-9]+)?|[^ぁ-ゖァ-ヺ0-9]+`, 'g');
  return say.split(/(\d+\.\d+)|[\s\p{P}]+/u).filter(Boolean).map(w => {
    const wa = !names.includes(w) && (/[^は]は$/.test(w) || (w.endsWith('は') && names.includes(w.slice(0, -1)))); // 「きょうは」の「は」は「わ」と よむ
    return (wa ? w.slice(0, -1) + 'わ' : w).match(cut).join('、');
  }).join('、');
}
let ITalk = null; // いま しゃべっている { el, u, timers }
function isleHush() {
  const t = ITalk; if (!t) return;
  ITalk = null;
  t.timers.forEach(clearTimeout); t.el.classList.remove('talk', 'kaku');
  if (t.u) { try { isleTTS.cancel(); } catch (e) {} }
}
// el(.live)の くちを うごかしながら しゃべる。done は おわった とき
function isleTalk(el, r, text, done) {
  const wasVoice = !!(ITalk && ITalk.u);
  isleHush();
  if (!el) return;
  const say = text.replace(/[^\p{L}\p{N}\p{P}\sー]/gu, ''), chars = [...say].filter(c => /[\p{L}\p{N}]/u.test(c)).slice(0, 60);
  const t = ITalk = { el, u: null, timers: [] }, later = (f, ms) => t.timers.push(setTimeout(() => { if (ITalk === t) f(); }, ms));
  const end = () => { if (ITalk !== t) return; t.u = null; isleHush(); if (done) done(); };
  const v = isleVoiceOf(r), kaku = v.s === 1, step = (kaku ? 140 : 95) / IS_RATE[v.r][1];
  el.classList.toggle('kaku', kaku);
  const mouth = () => { el.classList.add('talk'); later(end, chars.length * step + 200); };
  const popo = () => { mouth(); chars.forEach((c, i) => { if (i % 2 === 0) later(() => sound.blip(190 * (1 + v.p) * (kaku ? 1.2 : 1 + (c.codePointAt(0) % 7) / 14)), i * step); }); };
  const voice = !isleNoVoice && isleJa();
  if (isleMuted()) mouth();
  else if (!voice) popo();
  else {
    const u = t.u = new SpeechSynthesisUtterance(kaku ? isleKaku(say) : say);
    u.voice = voice; u.lang = voice.lang; u.pitch = IS_PITCH[v.p][1]; u.rate = IS_RATE[v.r][1];
    let began = false;
    const giveUp = () => { if (ITalk !== t || !t.u) return; t.u = null; isleNoVoice = true; try { isleTTS.cancel(); } catch (e) {} popo(); };
    u.onstart = () => { if (ITalk !== t || !t.u) return; began = true; el.classList.add('talk'); };
    u.onend = () => { if (t.u) end(); };
    u.onerror = () => { if (began) end(); else giveUp(); };
    const speak = () => { try { isleTTS.resume(); isleTTS.speak(u); } catch (e) { giveUp(); } };
    if (wasVoice) later(speak, 80); else speak(); // けした すぐ あとは きこえない きかいが ある
    later(() => { if (!began) giveUp(); }, 2500);
    later(end, 4000 + u.text.length * 450);          // おわりの しらせが こない ときの ため
  }
}
// がめんが かわる・かくれる ときは すぐ だまる
const _isGo0 = go;
go = name => { isleHush(); isleWalkT++; _isGo0(name); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') isleHush(); });
const isleMuteBtn = () => `<button class="is-mute">${isleMuted() ? '🔇 おと なし' : '🔊 おと あり'}</button>`;
function isleBindMute(root) {
  $(root + ' .is-mute').onclick = e => {
    const p = profile(current); p.isleMute = !p.isleMute; save();
    isleHush(); sound.tap(); e.currentTarget.outerHTML = isleMuteBtn(); isleBindMute(root);
  };
}

/* ---------- セリフ ---------- */
// よういした 文に なまえや すきなものを 入れる(AIの 会話は つかわない)
function isleLine(r) {
  const s = isleOf(current), kid = profile(current).name, h = new Date().getHours(), other = pick(s.res.filter(x => x.id !== r.id).concat([null]));
  const found = (r.found || []).map(isleFood).filter(Boolean), L = [
    `${h < 5 || h >= 18 ? 'こんばんは' : h < 10 ? 'おはよう' : 'こんにちは'}、${kid}!`, `${kid}、きょうは なにを したの?`, `${r.name}だよ。よんだ?`,
    'るんるん、おさんぽ たのしいな', 'この しま、だいすき!', 'めが つかれたら、とおくを みると いいよ', 'へんな こえって いわれるけど、きに いってるんだ',
  ];
  if (other) L.push(`${other.name}と いっしょに あそびたいな`, `ねえねえ、${other.name}は どこかな?`);
  if (found.length) { const f = pick(found); L.push(`${f.name}、また たべたいな`, `ゆめの なかで ${f.name}を 100こ たべたよ`); }
  const toys = decoState(current).deco.map(p => decoOf(p.k)).filter(Boolean);
  if (toys.length) L.push(isleDecoLine(pick(toys)), `${pick(toys).name}の まわりで あそぼうよ`);
  if (isleWorry(r) >= 0) L.push(`あのね、${kid}に そうだんが あるんだ`, 'うーん、こまったなあ');
  else if (isleFed(r)) L.push('おなか いっぱい! しあわせ〜');
  else L.push('おなかが ぐうって なったよ');
  let t; do t = pick(L); while (t === isleLine.last); // おなじ セリフを つづけない
  return isleLine.last = t;
}

/* ---------- ひろばを あるく ---------- */
// ひろばの たかさの うち、うえの DECO_TOP % は そらがわ(せの たかい ものの ための よゆう)、のこりが おく 5ます
const DECO_TOP = 26;
let isleWalkT = 0; // かわったら まえの さんぽは おしまい
function islePark(list) {
  const T = ++isleWalkT, park = $('#isle-park'), chat = $('#isle-chat'); if (!park) return;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const toys = decoState(current).deco.filter(p => decoOf(p.k));
  let talkUntil = 0;
  const put = w => { w.b.style.setProperty('--x', w.x); w.b.style.setProperty('--y', w.y); w.b.style.zIndex = 15 + Math.round(w.y) * 10; };
  const ws = list.map((r, k) => {
    const b = park.querySelector(`[data-w="${r.id}"]`), w = { r, b, fl: b.querySelector('.fl'), x: (k + 0.5) / list.length, y: [4, 3, 4, 2][k % 4], t: 0 };
    put(w);
    b.onclick = () => {
      // いま いる ところで とまって、こっちを むいて しゃべる
      const pr = park.getBoundingClientRect(), br = b.getBoundingClientRect();
      w.x = Math.max(0, Math.min(1, (br.left - pr.left) / (pr.width - br.width)));
      w.y = Math.max(0, Math.min(DECO_H - 1, DECO_H - 1 - (pr.bottom - br.bottom) / (pr.height * (100 - DECO_TOP) / 100 / DECO_H)));
      clearTimeout(w.t); b.style.transitionDuration = '0s'; put(w); b.classList.remove('go'); w.fl.classList.remove('l');
      const text = isleLine(r); show(r, text, 6000);
      isleTalk(w.fl.firstElementChild, r, text);
      next(w, 5000);
    };
    return w;
  });
  const show = (r, text, ms) => {
    chat.textContent = `${r.name}「${text}」`; const id = talkUntil = Date.now() + ms;
    setTimeout(() => { if (T === isleWalkT && talkUntil === id) chat.textContent = ''; }, ms);
  };
  const next = (w, ms) => { w.t = setTimeout(() => step(w), ms); };
  const step = w => {
    if (T !== isleWalkT || screen !== 'isle') return;
    // ときどき かざりを 見に いく
    const toy = toys.length && Math.random() < 0.45 ? pick(toys) : null, d = toy && decoOf(toy.k);
    const to = toy ? Math.max(0, Math.min(1, (toy.x + (Math.random() < 0.5 ? 0 : d.w)) / DECO_W)) : Math.random();
    const y = toy ? toy.y : Math.max(1, Math.min(DECO_H - 1, Math.round(w.y) + rnd(-1, 1)));
    const ms = 900 + Math.hypot(to - w.x, (y - w.y) * 0.12) * 9000;
    w.fl.classList.toggle('l', to < w.x); w.b.classList.add('go');
    w.b.style.transitionDuration = ms + 'ms'; w.x = to; w.y = y; put(w);
    w.t = setTimeout(() => {
      if (T !== isleWalkT) return;
      w.b.classList.remove('go');
      // ときどき ひとりごと(文字だけ。こえは おした ときだけ)
      if (Date.now() > talkUntil && Math.random() < (toy ? 0.6 : 0.35)) show(w.r, toy ? isleDecoLine(d) : isleLine(w.r), 4500);
      next(w, 1500 + Math.random() * 3500);
    }, ms);
  };
  if (!still) ws.forEach(w => next(w, Math.random() * 1500));
}
const isleDecoLine = d => pick([`${d.name}だ! いいなあ`, `この ${d.name}、すてきだね`, `${d.name}の ところ、おきにいりなんだ`]);

/* ========== しま ========== */
let isleSel = null; // みている じゅうにんの id
const IS_ROOF = ['#ff8a7a', '#6fb7ff', '#ffc84d', '#b795f0', '#5fc99a', '#ff9fc6', '#f2a35e', '#7f8fd8'];
const isleHouse = (k, night) => `<svg viewBox="0 0 104 92"><rect x="16" y="36" width="72" height="54" rx="6" fill="${night ? '#cfc4a8' : '#fffaf0'}" ${DL(3)}/><path d="M6,42 L52,6 L98,42 Z" fill="${IS_ROOF[k % IS_ROOF.length]}" ${DL(3)}/></svg>`;
RENDER.isle = () => {
  const s = decoState(current), day = isleDay(current), slots = isleSlots(s);
  const done = day.w.filter(w => w.done).length, night = s.res.length > 0 && s.res.every(isleAsleep);
  const out = s.res.filter(r => !isleAsleep(r)); // おきている ひとは ひろばに いる
  const foods = Object.values(s.food).reduce((a, n) => a + n, 0);
  let plots = s.res.map((r, k) => {
    const sleep = isleAsleep(r), worry = isleWorry(r) >= 0;
    const mark = worry ? '<span class="bb call">💭</span>' : sleep ? '<span class="bb">💤</span>' : '<span class="bb">🍽️</span>';
    return `<button class="is-plot" data-r="${esc(r.id)}">${mark}<span class="hs">${isleHouse(k, night)}<span class="fc">${isleSVG(r, { view: 'icon', asleep: sleep })}</span></span><span class="nm">${esc(r.name)}</span></button>`;
  }).join('');
  if (s.res.length < slots) plots += `<button class="is-plot new" id="isle-new"><b>＋</b>じゅうにんを つくる</button>`;
  else if (slots < ISLE_MAX) plots += `<div class="is-plot lock">🔒 なやみを あと ${ISLE_STEP - s.solved % ISLE_STEP}けん とくと 1けん たつよ</div>`;
  const msg = !s.res.length ? 'しまに すむ ひとを つくろう! かおは じぶんで きめられるよ'
    : night ? '🌙 みんな ねたよ。きょうの しまは おしまい。また あした!'
    : done < day.w.length ? '💭 の いえを おすと、なやみを きけるよ'
    : foods ? 'なやみは ぜんぶ かいけつ! 🍽️ の いえに ごはんを あげよう'
    : 'なやみは ぜんぶ かいけつ! もんだいを とくと ごはんが もらえるよ';
  $('#isle-body').innerHTML = `<div class="is-info"><span>💭 きょうの なやみ ${done} / ${ISLE_WORRIES}</span><span>🍱 ごはん ${foods}こ</span>${isleMuteBtn()}<button id="isle-shop">🔨 しまづくりやさん ${IS_COIN} ${s.coin}</button></div>
    <p class="sub">${msg}</p><div class="is-sea${night ? ' night' : ''}"><div class="is-land">${s.res.length || s.deco.length ? `<div class="is-park${s.deco.length ? '' : ' low'}" id="isle-park"><div class="is-chat" id="isle-chat" style="z-index:95"></div>${decoHTML(s)}${
      out.map(r => `<button class="is-walk" data-w="${esc(r.id)}" aria-label="${esc(r.name)}"><div class="fl">${isleLive(r, 'full')}</div></button>`).join('')}</div>` : ''}${plots}</div></div>`;
  isleBindMute('#isle-body'); islePark(out);
  $$('#isle-body [data-r]').forEach(b => b.onclick = () => { sound.tap(); isleSel = b.dataset.r; isleSay = ''; go('isle-home'); });
  $('#isle-shop').onclick = () => { sound.tap(); isleBuild(); };
  const n = $('#isle-new'); if (n) n.onclick = () => { sound.tap(); isleMake(null); };
};

/* ---------- じゅうにんの いえ ---------- */
let isleSay = '', isleYum = ''; // つぎに いう こと・いま たべた もの
const ISLE_ASK = { calc: 'おかいものの けいさんを てつだって くれる?', kanji: 'てがみの かんじが よめないんだ。おしえて くれる?', pref: 'りょこうに いきたいな。とどうふけんを おしえて くれる?' };
RENDER['isle-home'] = () => {
  const s = isleOf(current), r = isleRes(isleSel);
  if (!r) { go('isle'); return; }
  const wi = isleWorry(r), fed = isleFed(r), sleep = isleAsleep(r), found = r.found || [], ate = r.ate || {};
  const own = ISLE_FOODS.filter(f => s.food[f.id] > 0);
  const say = isleSay || (sleep ? 'すう…すう…。また あした あそぼうね' : wi >= 0 ? ISLE_ASK[isleDay(current).w[wi].k] : 'おなかが すいたな。なにか たべたいな');
  isleSay = '';
  const yum = isleYum; isleYum = '';
  $('#isle-hname').textContent = r.name;
  $('#isle-hbody').innerHTML = `<button class="is-who" id="isle-who" aria-label="${esc(r.name)}に はなしかける">${isleLive(r, 'full', sleep)}${yum ? `<span class="is-yum">${yum}</span>` : ''}</button>
    <div class="is-say" id="isle-hsay">${esc(say)}</div>
    <div class="is-info"><span>💛 なかよし ${r.nk || 0}</span>${fed ? '<span>😋 おなか いっぱい</span>' : ''}${isleMuteBtn()}</div>
    ${wi >= 0 ? '<button class="btn main" id="isle-help">💭 なやみを たすける(3もん)</button>' : ''}
    ${fed ? '' : `<div class="is-box"><h3>🍱 ごはんを あげる(1日 1かい)</h3>${own.length ? `<div class="is-foods">${own.map(f =>
      `<button data-f="${f.id}"><i>${found.includes(f.id) ? '💛' : ate[f.id] ? '✓' : ''}</i><b>${f.e}</b>${f.name}<small>× ${s.food[f.id]}</small></button>`).join('')}</div>`
      : '<p class="sub">ごはんが ないよ。いつもの もんだいを とくと 1つ もらえるよ</p><button class="btn" data-go="home">もんだいを えらぶ</button>'}</div>`}
    <div class="is-box"><h3>💛 すきなもの ずかん ${found.length} / ${r.likes.length}</h3><div class="is-foods">${r.likes.map(id => {
      const f = found.includes(id) && isleFood(id); return `<div><b>${f ? f.e : '❔'}</b>${f ? f.name : 'まだ ひみつ'}</div>`; }).join('')}</div></div>
    <button class="btn wear" id="isle-wear">👗 ふくを きせる</button>
    <button class="btn gray" id="isle-edit">✏️ かおを なおす</button>`;
  const h = $('#isle-help'); if (h) h.onclick = () => { sound.tap(); h.disabled = true; islePlay(wi); };
  $('#isle-edit').onclick = () => { sound.tap(); isleMake(r.id); };
  $('#isle-wear').onclick = () => { sound.tap(); isleMake(r.id, 'fuku'); };
  isleBindMute('#isle-hbody');
  const live = $('#isle-who .live');
  if (yum) live.classList.add('joy');
  if (!sleep || yum) isleTalk(live, r, say); // ねている ときは しずかに
  $('#isle-who').onclick = () => {
    if (sleep) return;
    const t = isleLine(r); $('#isle-hsay').textContent = t; replay(live, 'joy'); isleTalk(live, r, t);
  };
  $$('#isle-hbody [data-f]').forEach(b => b.onclick = () => isleFeed(b.dataset.f));
};
function isleFeed(fid) {
  const s = isleOf(current), r = isleRes(isleSel), f = isleFood(fid);
  if (!r || isleFed(r) || !(s.food[fid] > 0)) return;
  if (--s.food[fid] <= 0) delete s.food[fid];
  r.fed = today(); (r.ate = r.ate || {})[fid] = 1;
  if (r.likes.includes(fid)) {
    const first = !(r.found = r.found || []).includes(fid);
    if (first) r.found.push(fid);
    isleSay = first ? `わあ! ${f.name}、だいすき! すきなもの ずかんに のったよ` : `${f.name}、やっぱり だいすき!`;
    sound.fanfare();
  } else { isleSay = `もぐもぐ… ${f.name}、おいしいね! ありがとう`; sound.ok(); }
  isleYum = f.e;
  save(); isleHush(); RENDER['isle-home'](); window.scrollTo(0, 0);
}
// すきな たべもの 3つ。けいさん・かんじ・とどうふけんから 1つずつ(いろいろな もんだいを とくと 見つかる)
const isleLikes = () => ['calc', 'kanji', 'pref'].map(src => pick(ISLE_FOODS.filter(f => f.src === src)).id);

/* ========== かおづくり ========== */
let isleTab = 'kao', isleCat = '';
const IS_TABS = [['kao', '🙂', 'かお'], ['kami', '💇', 'かみ'], ['me', '👀', 'め'], ['kuchi', '👄', 'くち'], ['kazari', '👓', 'かざり'], ['fuku', '👕', 'ふく'], ['koe', '🎤', 'こえ']];
const isleRandom = () => ({
  face: { chin: pick(Object.keys(IS_CHIN)), skin: rnd(0, 5), hair: pick(Object.keys(IS_HAIR)), hcol: pick(IS_HCOL), eye: pick(Object.keys(IS_EYE).filter(k => k !== 'sleep')),
    brow: pick(Object.keys(IS_BROW)), mouth: pick(Object.keys(IS_MOUTH)), nose: pick(Object.keys(IS_NOSE)), extra: pick(Object.keys(IS_EXTRA)), dx: rnd(0, 2), dy: rnd(0, 2) },
  tcol: pick(Object.keys(DU_COLORS)), bot: pick(['pants', 'shorts', 'skirt']), bcol: pick(Object.keys(DU_COLORS)), wear: {}, vp: rnd(0, 3), vr: rnd(0, 2), vs: 0,
});
// つくりかけは まいかい ほぞんする(じかんが きても きえない)
function isleMake(id, tab) {
  const s = isleOf(current), r = id && isleRes(id);
  if (!id && s.res.length >= isleSlots(s)) return;
  if (!s.draft || s.draft.id !== id) {
    s.draft = r ? { id, name: r.name, vp: isleVoiceOf(r).p, vr: isleVoiceOf(r).r, vs: isleVoiceOf(r).s, face: Object.assign({}, r.face), tcol: r.tcol, bot: r.bot, bcol: r.bcol, wear: Object.assign({}, r.wear) }
      : Object.assign({ id: null, name: '' }, isleRandom());
  }
  save(); isleTab = tab || 'kao'; isleCat = '';
  go('isle-make');
}
const isleDraft = () => isleOf(current).draft;
RENDER['isle-make'] = () => {
  const d = isleDraft(); if (!d) { go('isle'); return; }
  if ($('#isle-name').value !== d.name) $('#isle-name').value = d.name;
  isleDrawMake();
};
function isleDrawMake() {
  const d = isleDraft(), f = d.face, closet = closetOf(current);
  isleHush();
  $('#isle-pv').innerHTML = isleLive(d, isleTab === 'fuku' ? 'full' : 'face');
  $('#isle-tabs').innerHTML = IS_TABS.map(([k, e, n]) => `<button data-t="${k}" class="${k === isleTab ? 'on' : ''}">${e}<small>${n}</small></button>`).join('');
  $$('#isle-tabs button').forEach(b => b.onclick = () => { sound.tap(); isleTab = b.dataset.t; isleDrawMake(); });
  const box = $('#isle-opts'); box.innerHTML = '';
  const sec = (title, cls, opts) => { // opts: [なかみ, えらんでいるか, えらんだ とき, よみあげ, はいけい色]
    if (!opts.length) return;
    const el = document.createElement('div'); el.className = 'is-box';
    el.innerHTML = `<h3>${title}</h3><div class="is-opts ${cls}"></div>`;
    opts.forEach(([html, on, set, label, bg]) => {
      const b = document.createElement('button');
      b.innerHTML = html; if (on) b.className = 'on'; if (label) b.setAttribute('aria-label', label); if (bg) b.style.background = bg;
      b.onclick = () => { sound.tap(); set(isleDraft()); save(); isleDrawMake(); };
      el.lastElementChild.appendChild(b);
    });
    box.appendChild(el);
  };
  const faces = (title, key, keys, names) => sec(title, '', keys.map(k => [isleSVG(Object.assign({}, d, { face: Object.assign({}, f, { [key]: k }) })), f[key] === k, x => { x.face[key] = k; }, names && names[k]]));
  const cols = (title, keys, cur, hex, name, set) => sec(title, 'sw', keys.map(k => ['', cur === k, x => set(x, k), name(k), hex(k)]));
  const words = (title, key, names) => sec(title, 'tx', names.map((n, k) => [n, f[key] === k, x => { x.face[key] = k; }]));
  if (isleTab === 'kao') {
    faces('りんかく', 'chin', Object.keys(IS_CHIN));
    cols('はだの いろ', IS_SKIN.map((_, k) => k), f.skin, k => IS_SKIN[k], k => `はだの いろ ${k + 1}`, (x, k) => { x.face.skin = k; });
  } else if (isleTab === 'kami') {
    // きせかえで もらった とくべつな かみがたも つかえる
    const got = [...new Set(DU_ITEMS.filter(x => x.cat === 'hair' && closet[x.id] && !IS_HAIR[x.shape]).map(x => x.shape))];
    faces('かみがた', 'hair', Object.keys(IS_HAIR).concat(got), Object.assign({}, DU_SHAPES.hair, IS_HAIR));
    cols('かみの いろ', IS_HCOL, f.hcol, k => DU_HAIR[k][1], k => DU_HAIR[k][0], (x, k) => { x.face.hcol = k; });
  } else if (isleTab === 'me') {
    faces('め', 'eye', Object.keys(IS_EYE).filter(k => k !== 'sleep'));
    faces('まゆ', 'brow', Object.keys(IS_BROW));
    words('めの たかさ', 'dy', ['うえ', 'ふつう', 'した']);
    words('めの あいだ', 'dx', ['せまい', 'ふつう', 'ひろい']);
  } else if (isleTab === 'kuchi') {
    faces('くち', 'mouth', Object.keys(IS_MOUTH)); faces('はな', 'nose', Object.keys(IS_NOSE));
  } else if (isleTab === 'kazari') faces('かざり', 'extra', Object.keys(IS_EXTRA));
  else if (isleTab === 'koe') {
    const v = isleVoiceOf(d), test = () => { const x = isleDraft(); isleTalk($('#isle-pv .live'), x, `${x.name.trim() || 'まなびじま'}だよ。こんな こえで どうかな?`); };
    sec('こえの たかさ', 'tx', IS_PITCH.map(([n], k) => [n, v.p === k, x => { x.vp = k; }]));
    sec('はなす はやさ', 'tx', IS_RATE.map(([n], k) => [n, v.r === k, x => { x.vr = k; }]));
    sec('はなしかた', 'tx', IS_STYLE.map((n, k) => [n, v.s === k, x => { x.vs = k; }]));
    box.querySelectorAll('.is-opts button').forEach(b => b.addEventListener('click', test)); // えらんだら すぐ きける
    box.insertAdjacentHTML('beforeend', `<button class="btn" id="isle-try">🎤 きいてみる</button>${isleMuted() ? '<p class="sub">いまは 🔇 おと なし だよ。しまの がめんで かえられるよ</p>' : ''}`);
    $('#isle-try').onclick = test;
  }
  else {
    // きほんの ふくと、きせかえで あつめた ふく(ふくは へらない。なんにんに きせても よい)
    const w = d.wear, mine = cat => DU_ITEMS.filter(x => x.cat === cat && closet[x.id]);
    const cats = DU_CATS.filter(c => ['top', 'bottom', 'dress', 'shoes', 'acc', 'hat', 'hand'].includes(c.k) && mine(c.k).length);
    if (isleCat !== 'base' && !cats.some(c => c.k === isleCat)) isleCat = cats.length ? cats[0].k : 'base';
    const nav = document.createElement('div'); nav.className = 'is-cats';
    nav.innerHTML = cats.map(c => [c.k, `${c.icon} ${c.name} ${mine(c.k).length}`]).concat([['base', '🎨 きほんの ふく']])
      .map(([k, n]) => `<button data-c="${k}" class="${k === isleCat ? 'on' : ''}">${n}</button>`).join('');
    nav.querySelectorAll('button').forEach(b => b.onclick = () => { sound.tap(); isleCat = b.dataset.c; isleDrawMake(); });
    box.appendChild(nav);
    if (isleCat !== 'base') {
      const cat = isleCat, c = cats.find(x => x.k === cat);
      sec(`${c.icon} きせかえで あつめた ${c.name}`, '', mine(cat).map(it => [itemSVG(it), w[cat] === it.id, x => {
        if (x.wear[cat] === it.id) delete x.wear[cat]; // もういちど おすと ぬぐ
        else { x.wear[cat] = it.id; if (cat === 'dress') { delete x.wear.top; delete x.wear.bottom; } else if (cat === 'top' || cat === 'bottom') delete x.wear.dress; }
      }, it.name]));
      return;
    }
    const hex = k => DU_COLORS[k][1], nm = k => DU_COLORS[k][0], all = Object.keys(DU_COLORS);
    cols('Tシャツの いろ', all, w.top || w.dress ? '' : d.tcol, hex, nm, (x, k) => { x.tcol = k; delete x.wear.top; delete x.wear.dress; });
    sec('したに はく もの', 'tx', [['pants', 'ズボン'], ['shorts', 'みじかい ズボン'], ['skirt', 'スカート']].map(([k, n]) =>
      [n, !w.bottom && !w.dress && d.bot === k, x => { x.bot = k; delete x.wear.bottom; delete x.wear.dress; }]));
    cols('したの いろ', all, w.bottom || w.dress ? '' : d.bcol, hex, nm, (x, k) => { x.bcol = k; delete x.wear.bottom; delete x.wear.dress; });
    if (!cats.length) box.insertAdjacentHTML('beforeend', '<p class="sub">👗 きせかえモードで ふくを もらうと、ここで きせられるよ</p>');
  }
}
$('#isle-name').oninput = e => { const d = isleDraft(); if (d) { d.name = e.target.value; save(); } };
$('#isle-rnd').onclick = () => { sound.tap(); Object.assign(isleDraft(), isleRandom()); save(); isleDrawMake(); };
$('#isle-mback').onclick = () => { // なおす のは やめる。つくりかけの あたらしい ひとは のこす
  sound.tap(); const s = isleOf(current), id = s.draft && s.draft.id;
  if (id) { delete s.draft; save(); }
  go(id ? 'isle-home' : 'isle');
};
$('#isle-ok').onclick = () => {
  const s = isleOf(current), d = s.draft; if (!d) return;
  const name = $('#isle-name').value.normalize('NFKC').trim().slice(0, 10);
  if (!name) { sound.ng(); flash('なまえを いれてね'); $('#isle-name').scrollIntoView({ block: 'center' }); return; }
  const look = { name, face: d.face, tcol: d.tcol, bot: d.bot, bcol: d.bcol, wear: d.wear, vp: d.vp, vr: d.vr, vs: d.vs };
  let r = d.id && isleRes(d.id);
  if (r) { Object.assign(r, look); isleSay = 'どう? にあうかな?'; }
  else {
    if (s.res.length >= isleSlots(s)) { delete s.draft; save(); go('isle'); return; }
    r = Object.assign({ id: 'r' + Date.now().toString(36), nk: 0, likes: isleLikes(), found: [], ate: {} }, look);
    s.res.push(r); isleDay(current); isleAssign(s);
    isleSay = `はじめまして! ${name}だよ。よろしくね`;
  }
  delete s.draft; save(); sound.fanfare();
  isleSel = r.id; go('isle-home');
};

/* ========== なやみ(3もん) ========== */
let IP = null; // いま といている なやみ { date, wi, qs, slots, act, miss, lock }
function isleCalcQs(n) {
  // えらんでいる レベルに もんだいが すくない ときは 1つずつ したの レベルも まぜる
  let g = profile(current).lv, pool = CALC_LEVELS.filter(l => l.grade === g);
  while (pool.length < 3 && g > 1) { g--; pool = pool.concat(CALC_LEVELS.filter(l => l.grade === g)); }
  return Array.from({ length: n }, () => { const l = pick(pool); return { t: 'calc', it: normItem(l.gen()), dec: !!l.dec }; });
}
function islePrefQs(n) {
  const ids = profile(current).lv >= 3 ? ['q1', 'q2', 'q3', 'q4'] : ['q1', 'q2'];
  return shuffle(PREFS).slice(0, n).map(pr => ({ t: 'pref', it: makePrefQ(pick(ids), pr, true) }));
}
function isleKanjiQs(n) {
  const g = profile(current).klv || 1;
  return shuffle(kMixPool(g)).slice(0, n).map(q => ({ t: 'kanji', q: kFixRadQ(q, g) }));
}
function islePlay(wi) {
  const w = isleDay(current).w[wi]; if (!w || w.done) return;
  const pid = current, start = qs => { if (current !== pid || screen !== 'isle-home') return; IP = { date: today(), wi, qs, lock: false }; go('isle-play'); };
  const n = ISLE_QS - w.i;
  if (w.k === 'kanji') loadKanji(() => start(isleKanjiQs(n)));
  else start(w.k === 'calc' ? isleCalcQs(n) : islePrefQs(n));
}
const islePlayW = () => { const d = isleDay(current); return IP && d.date === IP.date ? d.w[IP.wi] : null; };
RENDER['isle-play'] = () => {
  const w = islePlayW(), r = w && isleRes(w.r);
  if (!r || w.done) { go('isle'); return; }
  const Q = IP.qs[0];
  IP.lock = false; IP.miss = 0;
  $('#isle-ptitle').textContent = `${r.name}の なやみ`;
  let head = '', body = '', opts = null;
  if (Q.t === 'calc') {
    IP.slots = Q.it.a.map(() => ''); IP.act = 0;
    const len = Q.it.q.replace(/<[^>]+>/g, '').replace(/\{\d\}/g, '___').length;
    body = `${Q.it.p ? `<div class="qp">${Q.it.p}</div>` : ''}${Q.it.img ? `<div class="is-img">${Q.it.img}</div>` : ''}<div class="question${len > 16 ? ' small' : ''}${len > 24 ? ' tiny' : ''}" id="is-q"></div><div class="correct-ans" id="is-hint"></div>`;
  } else if (Q.t === 'pref') {
    head = Q.it.prompt; body = `<div class="question small">${Q.it.q}</div>`;
    opts = { cls: Q.it.eight ? ' eight' : '', ans: Q.it.ans, list: Q.it.opts.map((o, k) => [Q.it.keys ? Q.it.keys[k] : o, Q.it.keys ? o : esc(o)]) };
  } else {
    const v = kanjiView(Q.q);
    head = v.prompt; body = v.body;
    opts = { cls: ' kchoices' + (v.big ? ' bigk' : ''), ans: Q.q.a, list: v.opts.map(o => [o, v.render(o)]) };
  }
  $('#isle-pbody').innerHTML = `<div class="is-talk"><div class="is-mini" id="is-mini">${isleLive(r, 'face')}</div><div class="is-say" id="is-say">${esc(w.i ? 'ありがとう! つぎは これ' : 'これなんだけど、わかる?')}</div></div>
    <div class="is-dots">${'💛'.repeat(w.i)}${'🤍'.repeat(ISLE_QS - w.i)}</div>
    <div class="playwrap" id="is-wrap"><div class="stage"><div class="qcard"><div class="qnum">${esc(head)}</div><div class="is-body">${body}</div><div class="feedback" id="is-fb"></div></div></div>
    <div class="${opts ? 'choices' + opts.cls : 'keypad'}" id="is-in"></div></div>`;
  isleTalk($('#is-mini .live'), r, $('#is-say').textContent);
  $('#is-fb').addEventListener('animationend', e => e.currentTarget.classList.remove('show'));
  const box = $('#is-in');
  if (opts) opts.list.forEach(([key, html]) => {
    const b = document.createElement('button'); b.innerHTML = html;
    b.onclick = () => {
      if (IP.lock || b.disabled) return;
      if (key === opts.ans) { b.classList.add('right'); isleRight(); } else { b.classList.add('wrong'); b.disabled = true; isleWrong(); }
    };
    box.appendChild(b);
  });
  else {
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].forEach(k => {
      const b = document.createElement('button');
      b.textContent = k === 'del' ? 'けす' : k; b.className = k === 'del' ? 'del' : k === '.' ? 'dot' : '';
      if (k === '.' && !Q.dec) b.style.visibility = 'hidden';
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('pressed'); isleKey(k); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => b.classList.remove('pressed')));
      b.addEventListener('click', e => { if (e.detail === 0) isleKey(k); }); // キーボードの Enter
      box.appendChild(b);
    });
    isleDrawQ();
  }
};
function isleDrawQ() { $('#is-q').innerHTML = fillTemplate(IP.qs[0].it.q, IP.slots, IP.act); }
function isleKey(k) {
  if (screen !== 'isle-play' || !IP || IP.lock || IP.qs[0].t !== 'calc') return;
  const Q = IP.qs[0], want = Q.it.a, sl = IP.slots;
  sound.tap();
  if (k === 'del') { if (!sl[IP.act] && IP.act > 0) IP.act--; sl[IP.act] = sl[IP.act].slice(0, -1); isleDrawQ(); return; }
  if (k === '.' && (!Q.dec || sl[IP.act].includes('.'))) return;
  if (sl[IP.act].length >= 6) return;
  sl[IP.act] = (sl[IP.act] === '0' && k !== '.' ? '' : sl[IP.act]) + k;
  // こたえと おなじ けたすうまで うったら つぎへ、さいごなら はんてい(けいさん と おなじ)
  if (sl[IP.act].length >= want[IP.act].length) {
    if (IP.act < want.length - 1) IP.act++;
    else { isleDrawQ(); if (want.every((x, i) => sl[i] === x)) isleRight(); else isleWrong(); return; }
  }
  isleDrawQ();
}
document.addEventListener('keydown', e => {
  if (screen !== 'isle-play') return;
  if (/^[0-9.]$/.test(e.key)) isleKey(e.key); else if (e.key === 'Backspace') isleKey('del');
});
function isleWrong() {
  const me = IP, Q = IP.qs[0];
  IP.miss++; sound.ng(); showFb('#is-fb', false); replay($('#is-wrap'), 'shake');
  $('#is-say').textContent = 'おしい! いっしょに かんがえよう';
  const r = isleRes((islePlayW() || {}).r); if (r) isleTalk($('#is-mini .live'), r, $('#is-say').textContent);
  if (Q.t !== 'calc') return;
  IP.lock = true;
  if (IP.miss >= 3) $('#is-hint').innerHTML = 'ヒント: ' + fillTemplate(Q.it.q, Q.it.a);
  setTimeout(() => { if (IP !== me || IP.qs[0] !== Q || screen !== 'isle-play') return; IP.slots = Q.it.a.map(() => ''); IP.act = 0; IP.lock = false; isleDrawQ(); }, 300);
}
function isleRight() {
  const me = IP, w = islePlayW(); if (!w) { go('isle'); return; }
  IP.lock = true; sound.ok(); showFb('#is-fb', true);
  w.i++;
  let end = w.i >= ISLE_QS;
  if (end) {
    const s = isleOf(current), r = isleRes(w.r), before = isleSlots(s);
    decoPay(current, PAY_WORRY); w.done = true; s.solved++; r.nk = (r.nk || 0) + 1; isleSel = r.id;
    isleSay = `ありがとう! とっても たすかったよ。おれいに しまコインを ${PAY_WORRY}まい あげるね` + (isleSlots(s) > before ? '。しまに あたらしい いえが たったよ!' : '');
  }
  save(); // 1もん ごとに ほぞん(とちゅうで じかんが きても のこる)
  setTimeout(() => {
    if (IP !== me || screen !== 'isle-play') return;
    if (end) { IP = null; sound.fanfare(); go('isle-home'); } else { IP.qs.shift(); RENDER['isle-play'](); }
  }, 700);
}

/* ========== いつもの もんだいから ごはん ========== */
function isleGive(pid, src) {
  if (!isleOn(pid)) return null;
  const food = isleOf(pid).food, all = ISLE_FOODS.filter(f => f.src === src), none = all.filter(f => !food[f.id]);
  const f = pick(none.length ? none : all);
  food[f.id] = Math.min(99, (food[f.id] || 0) + 1);
  decoPay(pid, PAY_GAME);
  return f;
}
function isleBadge(sel, where, f) {
  const el = f && $(sel);
  if (el) el.insertAdjacentHTML(where, `<span class="badge best">🏝️ ${f.e} ${f.name}と ${IS_COIN}${PAY_GAME}を もらったよ!</span>`);
}
// かくゲームの おわりに 1つ。5もん いじょう 1かいで せいかい(30びょう アタックは 1つめの 目標)が じょうけん。
// ごはんは もとの おわりの しょりより 先に きろくする(もとの しょりが ほぞん する。じかんぎれで current が きえても よい)
const _isFinish0 = finish, _isTA0 = finishTA, _isKanji0 = finishKanji, _isHira0 = hDone;
const isFirst5 = () => game.results.filter(x => x).length >= 5;
finish = () => { const f = isFirst5() ? isleGive(current, game.kind === 'pref' ? 'pref' : 'calc') : null; _isFinish0(); isleBadge('#r-badges', 'beforeend', f); };
finishTA = () => { const f = game.count >= game.md.tiers[0] ? isleGive(current, 'calc') : null; _isTA0(); isleBadge('#r-badges', 'beforeend', f); };
finishKanji = () => { const f = isFirst5() ? isleGive(current, 'kanji') : null; _isKanji0(); isleBadge('#r-badges', 'beforeend', f); };
hDone = b => { const f = H.saved ? null : isleGive(current, 'hira'); _isHira0(b); isleBadge('#hira-body .result', 'beforeend', f); };

/* ========== ホーム・ほごしゃ せってい ========== */
(function () {
  const home0 = RENDER.home, parent0 = RENDER.parent;
  RENDER.home = () => {
    home0();
    const b = $('#home-isle-btn');
    b.style.display = isleOn(current) ? '' : 'none';
    if (!isleOn(current)) return;
    const s = isleOf(current), left = isleDay(current).w.filter(w => !w.done).length;
    b.innerHTML = `<span class="emoji">🏝️</span>まなびじま<span class="note">${!s.res.length ? 'かおを つくって しまに すもう' : left ? `なやみが ${left}けん あるよ` : s.res.every(isleAsleep) ? '🌙 みんな ねているよ' : 'ごはんを あげよう'}</span>`;
  };
  RENDER.parent = () => {
    parent0();
    $$('#parent-body .panel[data-pid]').forEach(el => {
      const pid = el.dataset.pid, s = isleOf(pid), done = s.day && s.day.date === today() ? s.day.w.filter(w => w.done).length : 0;
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `まなびじま <select class="f-isle"><option value="1">使う</option><option value="0">使わない</option></select>
        <span style="color:var(--sub);font-size:16px">住人 ${s.res.length}人・今日の悩み ${done} / ${ISLE_WORRIES}・これまでに ${s.solved}件</span>`;
      const sel = row.querySelector('select');
      sel.value = isleOn(pid) ? '1' : '0';
      sel.onchange = () => { profile(pid).isleOff = sel.value === '0'; save(); };
      el.appendChild(row);
    });
  };
})();
