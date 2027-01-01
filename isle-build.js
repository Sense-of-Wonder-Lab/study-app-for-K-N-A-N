'use strict';
/* ========== しまづくりやさん ==========
 * もんだいを とくと もらえる しまコインで かざりを かって、しまの ひろばに おく。
 * - ひろばは よこ 6ます × おく 5ます。かざりは 1ます か 2ます
 * - おく・うごかす・むきを かえる・しまうは なんどでも ただ。おみせに かえすと はらった コインが ぜんぶ もどる(まちがえても こまらない)
 * - くじや 日がわりの うりきれは ない。もっている ものは へらない
 * きろくは DB.isle[こどもid] の coin(まいすう)・box(しまってある かず)・deco(おいてある もの)
 */
COUNTED.add('isle-build');
const DECO_W = 6, DECO_H = 5;
const PAY_GAME = 2, PAY_WORRY = 3, PAY_START = 10; // いつもの もんだい 1かい・なやみ 1けん・さいしょに もらえる ぶん

/* ---------- え ---------- */
// 1ます = はば 100。したが てまえ。class="glow" は よるだけ ひかる
const DP = (d, f, w = 4) => `<path d="${d}" fill="${f}" ${DL(w)}/>`;
const DR = (x, y, w, h, r, f, s = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${DL(s)}/>`;
const DC = (x, y, r, f, s = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${DL(s)}/>`;
const DLN = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const DPOLE = (d, c, w) => DLN(d, DU_LINE, w + 6) + DLN(d, c, w); // ふちどりの ある ぼう
const DFL = (x, y, c, s = 9) => [0, 72, 144, 216, 288].map(a => `<circle cx="${x + s * Math.sin(a * Math.PI / 180)}" cy="${y - s * Math.cos(a * Math.PI / 180)}" r="${s * 0.75}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${s * 0.6}" fill="#ffd84d"/>`;
const DGLOW = (x, y, r) => `<circle class="glow" cx="${x}" cy="${y}" r="${r}" fill="#ffe680"/>`;

// id, なまえ, ねだん, はば(ます), えの たかさ, え, flat = じめんに ひらたい
const DECOS = [
  ['michi', 'いしの みち', 1, 1, 70, () => `<rect x="2" y="2" width="96" height="66" rx="14" fill="#e3d6bd"/>` + [[27, 22, 19, 13], [70, 20, 21, 12], [22, 50, 16, 11], [58, 48, 17, 12], [87, 48, 9, 9]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#c3b8a6" stroke="#a3967f" stroke-width="3"/>`).join(''), 1],
  ['hana', 'はなだん', 2, 1, 80, () => DP('M8,48 L92,48 L86,74 L14,74 Z', '#c98a5a') + DP('M10,48 Q14,28 32,34 Q50,20 68,34 Q88,28 90,48 Z', '#6cc070') + DFL(28, 34, '#ff7f9f') + DFL(52, 26, '#fff') + DFL(75, 35, '#b58bf0')],
  ['saku', 'きの さく', 2, 1, 80, () => DR(4, 38, 92, 11, 4, '#fff7e6', 3) + DR(4, 58, 92, 11, 4, '#fff7e6', 3) + [14, 42, 70].map(x => DP(`M${x},76 L${x},30 L${x + 8},20 L${x + 16},30 L${x + 16},76 Z`, '#ffffff', 3)).join('')],
  ['ki', 'まるい き', 3, 1, 150, () => DR(41, 92, 18, 52, 5, '#a9713f') + DC(50, 56, 44, '#6cc070') + `<path d="M24,50 Q30,30 48,26" fill="none" stroke="#a6e29a" stroke-width="7" stroke-linecap="round"/>` + [[34, 72], [68, 48], [62, 82]].map(([x, y]) => DC(x, y, 7, '#ff6b5e', 3)).join('')],
  ['kanban', 'かんばん', 3, 1, 100, () => DR(43, 50, 14, 46, 3, '#a9713f') + DP('M8,16 L76,16 L94,37 L76,58 L8,58 Z', '#e0a766') + DLN('M22,31 L64,31 M22,44 L54,44', '#8a5a34', 5)],
  ['yashi', 'ヤシの き', 4, 1, 160, () => DP('M44,154 Q50,100 42,54 L56,52 Q66,104 60,154 Z', '#c99058') + DLN('M48,132 L60,130 M50,108 L61,106 M48,84 L59,82', '#8f5f35', 4) + ['M50,50 Q22,20 4,54 Q26,44 50,56 Z', 'M50,50 Q80,20 96,54 Q74,44 50,56 Z', 'M50,50 Q30,2 8,20 Q34,22 48,54 Z', 'M50,50 Q70,2 92,20 Q66,22 52,54 Z'].map(d => DP(d, '#4fb56a')).join('') + DC(42, 60, 8, '#8f5f35', 3) + DC(58, 61, 8, '#8f5f35', 3)],
  ['bench', 'ベンチ', 4, 2, 90, () => DR(34, 56, 10, 30, 3, '#7c8aa5') + DR(156, 56, 10, 30, 3, '#7c8aa5') + DR(20, 16, 160, 13, 6, '#e0a766') + DR(20, 34, 160, 13, 6, '#e0a766') + DR(12, 53, 176, 15, 7, '#f0bd7f')],
  ['gaitou', 'がいとう', 5, 1, 160, () => DGLOW(50, 36, 48) + DPOLE('M50,150 L50,60', '#51608a', 7) + DR(32, 143, 36, 12, 5, '#51608a') + DP('M34,58 L28,26 L72,26 L66,58 Z', '#fff3b0') + DP('M22,27 Q50,-6 78,27 Z', '#51608a')],
  ['yuki', 'ゆきだるま', 5, 1, 130, () => DC(50, 92, 34, '#fff') + DC(50, 42, 26, '#fff') + DP('M28,24 L72,24 L68,20 L64,4 L36,4 L32,20 Z', '#5b6fb5') + `<circle cx="41" cy="40" r="4" fill="${DU_LINE}"/><circle cx="59" cy="40" r="4" fill="${DU_LINE}"/>` + DP('M50,46 L64,51 L50,53 Z', '#ff9f2e', 2.5) + DP('M26,60 Q50,74 74,60 L74,70 Q50,84 26,70 Z', '#ff6b5e', 3) + DC(50, 96, 4, '#5b6fb5', 2) + DC(50, 110, 4, '#5b6fb5', 2)],
  ['ike', 'いけ', 6, 2, 80, () => `<ellipse cx="100" cy="42" rx="96" ry="34" fill="#cbbf9f" stroke="#a3967f" stroke-width="4"/><ellipse cx="100" cy="42" rx="82" ry="26" fill="#74c8f0"/><path d="M48,36 Q62,28 78,36 M108,54 Q124,46 140,54" fill="none" stroke="#d8f3ff" stroke-width="5" stroke-linecap="round"/><ellipse cx="140" cy="34" rx="17" ry="8" fill="#5fb865"/>` + DFL(140, 29, '#ff9fc6', 7), 1],
  ['suna', 'すなば', 6, 2, 80, () => DP('M22,20 L178,20 L194,74 L6,74 Z', '#e0a766') + DP('M32,28 L168,28 L180,65 L20,65 Z', '#f7e3ae', 3) + DP('M58,56 Q82,14 106,56 Z', '#efd28c', 3) + DP('M126,34 L152,34 L147,58 L131,58 Z', '#ff6b5e', 3) + DLN('M127,34 Q139,18 151,34', DU_LINE, 3)],
  ['parasol', 'パラソル', 6, 2, 150, () => DPOLE('M100,140 L100,36', '#fff', 5) + DP('M20,58 Q30,6 100,6 Q170,6 180,58 Q160,48 140,58 Q120,48 100,58 Q80,48 60,58 Q40,48 20,58 Z', '#ff7f7f') + DP('M60,58 Q66,18 100,6 Q134,18 140,58 Q120,48 100,58 Q80,48 60,58 Z', '#fff', 3) + DP('M46,96 L154,96 L146,110 L54,110 Z', '#f0bd7f') + DR(66, 80, 14, 16, 3, '#ffd84d', 3) + DR(118, 80, 14, 16, 3, '#7fd0ff', 3)],
  ['seesaw', 'シーソー', 7, 2, 90, () => DP('M84,84 L100,46 L116,84 Z', '#4aa8ff') + DPOLE('M18,66 L182,30', '#ffcf4d', 9) + DPOLE('M38,60 L38,44', '#ff6b5e', 5) + DPOLE('M160,34 L160,18', '#ff6b5e', 5)],
  ['neko', 'ネコの ぞう', 8, 1, 130, () => DR(12, 100, 76, 24, 5, '#a9b3c6') + DP('M28,101 Q20,58 50,56 Q80,58 72,101 Z', '#d3dae6') + DP('M24,40 L22,8 L40,20 L60,20 L78,8 L76,40 Q74,66 50,66 Q26,66 24,40 Z', '#d3dae6') + `<circle cx="40" cy="40" r="4" fill="${DU_LINE}"/><circle cx="60" cy="40" r="4" fill="${DU_LINE}"/>` + DLN('M43,50 Q47,55 50,50 Q53,55 57,50', DU_LINE, 3) + DLN('M72,92 Q92,88 86,68', DU_LINE, 11) + DLN('M72,92 Q92,88 86,68', '#d3dae6', 5)],
  ['buranko', 'ブランコ', 8, 2, 140, () => DPOLE('M18,132 L42,14 L66,132', '#ff8a7a', 6) + DPOLE('M134,132 L158,14 L182,132', '#ff8a7a', 6) + DPOLE('M42,14 L158,14', '#ffcf4d', 7) + DLN('M74,18 L74,94 M94,18 L94,94 M108,18 L108,94 M128,18 L128,94', '#6c7690', 3.5) + DR(68, 92, 32, 9, 4, '#4aa8ff', 3) + DR(102, 92, 32, 9, 4, '#4aa8ff', 3)],
  ['tent', 'テント', 8, 2, 130, () => DGLOW(100, 90, 58) + DP('M100,10 L190,122 L10,122 Z', '#ffb64d') + DP('M100,10 L130,122 L70,122 Z', '#fff3d6', 3) + DP('M100,48 L116,122 L84,122 Z', '#7a5a48', 3) + DP('M100,12 L100,-2 L122,5 Z', '#ff6b5e', 2.5)],
  ['suberi', 'すべりだい', 10, 2, 140, () => DPOLE('M38,132 L38,42 M66,132 L66,42', '#4aa8ff', 6) + DLN('M38,64 L66,64 M38,84 L66,84 M38,104 L66,104', DU_LINE, 6) + DP('M62,42 Q84,42 104,76 Q130,116 188,118 L188,132 Q120,132 92,88 Q78,62 62,60 Z', '#ffcf4d') + DP('M26,42 L52,8 L78,42 Z', '#ff6b5e')],
  ['funsui', 'ふんすい', 15, 2, 150, () => DLN('M100,40 Q66,6 52,84 M100,40 Q134,6 148,84 M100,40 L100,18', '#9fdcf7', 9) + DP('M88,120 L92,48 L108,48 L112,120 Z', '#e3e8f1') + DP('M62,62 Q100,86 138,62 L132,50 L68,50 Z', '#e3e8f1') + `<ellipse cx="100" cy="106" rx="90" ry="20" fill="#74c8f0" ${DL(4)}/>` + DP('M10,106 Q14,146 100,146 Q186,146 190,106 Q170,126 100,126 Q30,126 10,106 Z', '#e3e8f1') + DLN('M58,104 Q70,98 82,104 M120,106 Q132,100 144,106', '#d8f3ff', 5)],
  ['toudai', 'とうだい', 25, 1, 230, () => DGLOW(50, 42, 50) + DP('M26,220 L34,66 L66,66 L74,220 Z', '#fff') + DP('M31,122 L69,122 L71,158 L29,158 Z', '#ff6b5e') + DP('M26,220 L28,190 L72,190 L74,220 Z', '#ff6b5e') + DR(26, 58, 48, 11, 4, '#5b6fb5') + DR(36, 28, 28, 30, 4, '#fff3b0') + DP('M28,29 L50,6 L72,29 Z', '#ff6b5e') + DR(43, 80, 14, 20, 7, '#74c8f0', 3)],
  ['kanran', 'かんらんしゃ', 30, 2, 230, () => DGLOW(100, 98, 98) + DPOLE('M100,98 L58,222 M100,98 L142,222', '#7c8aa5', 7) + `<g class="turn">` + `<circle cx="100" cy="98" r="72" fill="none" stroke="${DU_LINE}" stroke-width="12"/><circle cx="100" cy="98" r="72" fill="none" stroke="#fff" stroke-width="6"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * Math.PI / 4, x = 100 + 72 * Math.sin(a), y = 98 - 72 * Math.cos(a); return DLN(`M100,98 L${x.toFixed(1)},${y.toFixed(1)}`, '#b9c2d6', 3.5) + DC(x.toFixed(1), y.toFixed(1), 16, ['#ff7f7f', '#ffcf4d', '#6cc070', '#4aa8ff'][k % 4]); }).join('') + '</g>' + DC(100, 98, 10, '#ffcf4d')],
].map(([id, name, price, w, h, art, flat]) => ({ id, name, price, w, h, art, flat: !!flat }));
const decoOf = id => DECOS.find(d => d.id === id); // しらない id(あたらしい 版の もの)は なし。きろくは のこす
const decoSVG = (d, f) => `<svg viewBox="0 0 ${d.w * 100} ${d.h}"${f ? ' style="transform:scaleX(-1)"' : ''}>${d.art()}</svg>`;
const IS_COIN = '<span class="coin"></span>';

/* ---------- きろく ---------- */
function decoState(pid) {
  const s = isleOf(pid);
  if (typeof s.coin !== 'number') s.coin = PAY_START + s.solved * PAY_WORRY; // まえから あそんでいる 子は これまでの なやみの ぶんも
  s.box = s.box || {}; s.deco = s.deco || [];
  return s;
}
const decoPay = (pid, n) => { decoState(pid).coin += n; };
// (x,y) に w ますの ものを おけるか。skip = うごかしている もの じしん
const decoAt = (s, x, y, skip) => s.deco.findIndex((p, i) => i !== skip && decoOf(p.k) && p.y === y && x >= p.x && x < p.x + decoOf(p.k).w);
const decoFree = (s, d, x, y, skip) => x >= 0 && y >= 0 && x + d.w <= DECO_W && y < DECO_H && Array.from({ length: d.w }, (_, j) => decoAt(s, x + j, y, skip)).every(i => i < 0);

/* ---------- ひろばに ならべる ---------- */
const decoPos = p => `--gx:${p.x};--gy:${p.y};--gw:${decoOf(p.k).w};z-index:${decoOf(p.k).flat ? 1 : 10 + p.y * 10}`;
const decoHTML = s => s.deco.map((p, i) => decoOf(p.k) ? `<div class="is-deco d-${p.k}" data-i="${i}" style="${decoPos(p)}">${decoSVG(decoOf(p.k), p.f)}</div>` : '').join('');

/* ========== おみせの がめん ========== */
let BD = { tab: 'shop', sel: null, say: '' }; // sel: { k } = はこから だす もの、{ i } = おいてある もの
const BD_OWNER = { id: 'tenshu', name: 'てんしゅ', vp: 0, vr: 1, vs: 0, tcol: 'orange', wear: { hat: { cat: 'hat', shape: 'cap', color: 'red' } },
  face: { chin: 'shikaku', skin: 2, hair: 'crew', hcol: 'brown', eye: 'niko', brow: 'futo', mouth: 'niko', nose: 'marui', extra: 'hoppe', dx: 1, dy: 1 } };
const bdSelKind = s => !BD.sel ? null : BD.sel.k || (s.deco[BD.sel.i] || {}).k || null;
function isleBuild() { BD = { tab: Object.values(decoState(current).box).some(n => n > 0) ? 'box' : 'shop', sel: null, say: '' }; go('isle-build'); }

RENDER['isle-build'] = () => {
  const first = !BD.say;
  if (first) BD.say = 'いらっしゃい! すきな かざりで、しまを にぎやかに しよう';
  $('#isle-bbody').innerHTML = `<div class="is-talk"><div class="is-mini" id="bd-owner">${isleLive(BD_OWNER, 'face')}</div><div class="is-say" id="bd-say" aria-live="polite"></div></div>
    <div class="is-sea"><div class="is-land one"><div class="is-park edit" id="bd-map"></div></div></div>
    <div class="bd-act" id="bd-act"></div>
    <div class="is-cats" id="bd-tabs"></div><div class="is-foods bd-list" id="bd-list"></div>`;
  bdBindMap(); bdDraw();
  if (first) isleTalk($('#bd-owner .live'), BD_OWNER, BD.say);
};
function bdSay(t) { BD.say = t; $('#bd-say').textContent = t; }
function bdDraw() {
  const s = decoState(current), kind = bdSelKind(s), d = kind && decoOf(kind);
  if (!d) BD.sel = null;
  $('#bd-say').textContent = BD.say;
  // ます。えらんでいる ときは、おける ところが ひかる
  let cells = '';
  for (let y = 0; y < DECO_H; y++) for (let x = 0; x < DECO_W; x++) {
    const i = decoAt(s, x, y), me = BD.sel && BD.sel.i !== undefined && i === BD.sel.i, ok = d && bdFit(s, d, x, y, BD.sel.i) >= 0;
    cells += `<button class="bd-cell${i >= 0 ? ' has' : ''}${me ? ' me' : ok ? ' ok' : ''}" data-x="${x}" data-y="${y}" style="--gx:${x};--gy:${y}" aria-label="よこ ${x + 1}、おく ${y + 1}${i >= 0 ? '、' + decoOf(s.deco[i].k).name : ''}"></button>`;
  }
  $('#bd-map').innerHTML = decoHTML(s) + cells;
  if (BD.sel && BD.sel.i !== undefined) $(`#bd-map [data-i="${BD.sel.i}"]`).classList.add('sel');
  // えらんでいる もの
  const act = $('#bd-act'), placed = BD.sel && BD.sel.i !== undefined;
  act.innerHTML = d ? `<b>${d.name}</b>${placed ? '<button data-a="flip">↔️ むき</button><button data-a="box">🎒 しまう</button>' : ''}<button data-a="back">おみせに かえす ${IS_COIN}+${d.price}</button><button data-a="off">✕ やめる</button>`
    : `<span>${s.deco.length ? 'かざりを おすと、うごかしたり しまったり できるよ' : 'したから かざりを えらんでね'}</span>`;
  act.querySelectorAll('button').forEach(b => b.onclick = () => bdAct(b.dataset.a));
  // もっている・おみせ
  const own = DECOS.filter(x => s.box[x.id] > 0), n = own.reduce((a, x) => a + s.box[x.id], 0);
  $('#bd-tabs').innerHTML = `<button data-t="shop" class="${BD.tab === 'shop' ? 'on' : ''}">🛒 おみせ</button><button data-t="box" class="${BD.tab === 'box' ? 'on' : ''}">🎒 もっている ${n}</button><span class="bd-coin">${IS_COIN} <b>${s.coin}</b></span>`;
  $$('#bd-tabs button').forEach(b => b.onclick = () => { sound.tap(); BD.tab = b.dataset.t; bdDraw(); });
  const shop = BD.tab === 'shop';
  $('#bd-list').innerHTML = (shop ? DECOS : own).map(x => `<button data-k="${x.id}" class="${!shop && BD.sel && BD.sel.k === x.id ? 'on' : ''}${shop && s.coin < x.price ? ' far' : ''}">
      <span class="pic">${decoSVG(x)}</span>${x.name}<small>${shop ? `${IS_COIN} ${x.price}` : `× ${s.box[x.id]}`}</small></button>`).join('')
    || '<p class="sub">しまってある かざりは ないよ。おみせで えらぼう</p>';
  $$('#bd-list button').forEach(b => b.onclick = () => shop ? bdBuy(b.dataset.k) : bdPick(b.dataset.k));
}
const bdUp = () => { const t = $('#bd-map').getBoundingClientRect().top; if (t < 0) window.scrollBy(0, t - 90); };
function bdBuy(k) {
  const s = decoState(current), d = decoOf(k);
  if (s.coin < d.price) { sound.ng(); bdSay(`${d.name}は コインが あと ${d.price - s.coin}まい たりないな。もんだいを とくと もらえるよ`); isleTalk($('#bd-owner .live'), BD_OWNER, BD.say); return; }
  s.coin -= d.price; s.box[k] = (s.box[k] || 0) + 1; save();
  sound.ok(); BD.sel = { k }; BD.say = `まいど! ${d.name}だよ。ひかっている ところを おすと おけるよ`;
  bdDraw(); bdUp(); isleTalk($('#bd-owner .live'), BD_OWNER, BD.say);
}
function bdPick(k) {
  sound.tap(); BD.sel = BD.sel && BD.sel.k === k ? null : { k };
  BD.say = BD.sel ? 'ひかっている ところを おすと おけるよ' : 'また いつでも どうぞ';
  bdDraw(); if (BD.sel) bdUp();
}
function bdUnbox(s, k) { if (--s.box[k] <= 0) delete s.box[k]; }
function bdAct(a) {
  const s = decoState(current), k = bdSelKind(s), i = BD.sel && BD.sel.i; if (!k) return;
  const d = decoOf(k); sound.tap();
  if (a === 'flip') { s.deco[i].f = s.deco[i].f ? 0 : 1; BD.say = 'むきを かえたよ'; }
  else if (a === 'box') { s.deco.splice(i, 1); s.box[k] = (s.box[k] || 0) + 1; BD.sel = null; BD.say = `${d.name}を しまったよ`; }
  else if (a === 'back') { if (i !== undefined) s.deco.splice(i, 1); else bdUnbox(s, k); s.coin += d.price; BD.sel = null; BD.say = `${d.name}を かえして、コインが ${d.price}まい もどったよ`; }
  else { BD.sel = null; BD.say = 'また いつでも どうぞ'; }
  save(); bdDraw();
}
// おした ますに おく ときの ひだりはし。2ますの ものは、おした ますが みぎがわに なっても よい。おけなければ -1
function bdFit(s, d, x, y, skip) { for (let j = 0; j < d.w; j++) if (decoFree(s, d, x - j, y, skip)) return x - j; return -1; }
function bdPlace(x, y) {
  const s = decoState(current), sel = BD.sel, k = bdSelKind(s), d = decoOf(k), gx = bdFit(s, d, x, y, sel.i);
  if (gx < 0) return false;
  if (sel.i !== undefined) { Object.assign(s.deco[sel.i], { x: gx, y }); BD.sel = null; BD.say = `${d.name}を うごかしたよ`; }
  else {
    s.deco.push({ k, x: gx, y, f: 0 }); bdUnbox(s, k);
    if (!s.box[k]) BD.sel = null; // おなじ ものが まだ あれば つづけて おける
    BD.say = pick(['いいね! すてきな しまに なってきた', 'うん、そこが ぴったりだ', 'じゅうにんも よろこぶよ']);
  }
  save(); sound.ok(); bdDraw(); return true;
}
/* ひろばの タッチ: おして えらぶ → おして おく。おいてある ものは ゆびで ひっぱっても うごく */
function bdBindMap() {
  const map = $('#bd-map'); let drag = null, moved = false;
  const cellAt = e => {
    const r = map.getBoundingClientRect(), top = r.height * DECO_TOP / 100;
    return { x: Math.floor((e.clientX - r.left) / r.width * DECO_W), y: Math.floor((e.clientY - r.top - top) / (r.height - top) * DECO_H) };
  };
  map.onclick = e => {
    if (moved) { moved = false; return; }
    const c = e.target.closest('.bd-cell'), s = decoState(current);
    let x = -1, y = -1, i = -1;
    if (c) { x = +c.dataset.x; y = +c.dataset.y; i = decoAt(s, x, y); }
    if (BD.sel && i === BD.sel.i && i >= 0) { sound.tap(); BD.sel = null; bdDraw(); return; }
    if (BD.sel && c && bdPlace(x, y)) return;
    // きの うえの ほうなど、えの ところを おしても えらべる
    if (i < 0 && !BD.sel && e.detail) {
      const hit = [...map.querySelectorAll('.is-deco')].filter(el => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      if (hit.length) i = +hit.sort((a, b) => b.style.zIndex - a.style.zIndex)[0].dataset.i;
    }
    if (i >= 0 && !(BD.sel && BD.sel.k)) { sound.tap(); BD.sel = { i }; BD.say = `${decoOf(s.deco[i].k).name}だね。おきたい ところを おすと うごくよ`; bdDraw(); }
    else if (BD.sel) { sound.ng(); bdSay('そこには おけないよ。ひかっている ところを おしてね'); }
  };
  map.onpointerdown = e => {
    moved = false; drag = null;
    const c = e.target.closest('.bd-cell.has'); if (!c || !e.isPrimary) return;
    const s = decoState(current), i = decoAt(s, +c.dataset.x, +c.dataset.y);
    drag = { id: e.pointerId, i, sx: e.clientX, sy: e.clientY, off: +c.dataset.x - s.deco[i].x, to: null };
  };
  map.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!moved) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 10) return;
      moved = true; isleHush(); BD.sel = { i: drag.i }; bdDraw();
      try { map.setPointerCapture(drag.id); } catch (_) {}
    }
    const s = decoState(current), p = s.deco[drag.i], d = decoOf(p.k), c = cellAt(e);
    const x = Math.max(0, Math.min(DECO_W - d.w, c.x - drag.off)), y = Math.max(0, Math.min(DECO_H - 1, c.y));
    drag.to = decoFree(s, d, x, y, drag.i) ? { x, y } : null;
    const el = map.querySelector(`[data-i="${drag.i}"]`);
    el.style.setProperty('--gx', x); el.style.setProperty('--gy', y); el.style.zIndex = 90; el.classList.toggle('no', !drag.to);
  };
  const drop = ok => {
    if (!drag) return;
    const g = drag; drag = null; if (!moved) return;
    const s = decoState(current); BD.sel = null;
    if (ok && g.to) { Object.assign(s.deco[g.i], g.to); BD.say = `${decoOf(s.deco[g.i].k).name}を うごかしたよ`; save(); sound.ok(); }
    else BD.say = 'そこには おけないから、もとの ところに もどしたよ';
    bdDraw(); setTimeout(() => { moved = false; }, 60); // はなした ときの click は むしする
  };
  map.onpointerup = () => drop(true); map.onpointercancel = () => drop(false);
}
