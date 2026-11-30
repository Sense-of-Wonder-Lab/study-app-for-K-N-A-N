'use strict';
/* ========== ひらめきラボ ==========
 * 「算数の考え方ドリル」の アプリ版。かみの ドリルと おなじ 段(だん)で すすむ。
 * 1もんの ながれ: ためす → メモする → ならべる → さを かく → よそう → たしかめる → しきを よむ
 * いまは 段2「マッチぼう」だけ。ほかの 段は じゅんびちゅう。
 * きろくは DB.hira[こどもid].match
 *
 * つまずいた ときの きまり(6.6.1)
 * - こたえは すぐ みせない。1かいめに まちがえたら「ひょうを みて もういちど」
 * - 2かい まちがえたか「わからない」を おしたら、こたえ ではなく「しらべる どうぐ」を だす
 *   (しかくを 1こずつ ふやす・ふえた ぼうに いろを つける・しきを 1こうずつ つくって みせる)
 * - ⭐ は 1かいめで あたった ときだけ。もんだいの かずは まいかい かわる
 */
const HIRA_DAN = [
  [1, 'そろえて かく'], [2, 'さを みる', 'match'], [3, 'ペアで たす'], [4, 'わと さ'], [5, 'もれなく かぞえる'],
  [6, 'いくつぶん'], [7, 'くくる'], [8, '2つの かずを セットで'], [9, 'きじゅん ＋ へんか'], [10, 'さに ちゅうもく'],
  [11, 'かわらない もの'], [12, 'きそくせい'], [13, 'ひれい'], [14, 'やくすう・ばいすう'], [15, 'たんいあたり・へいきん'],
  [16, 'わりあい'], [17, 'ひ'], [18, 'はやさ'], [19, 'のうど'], [20, 'めんせきの くふう'],
  [21, 'そうじと めんせきひ'], [22, 'りったい・ばあいの かず'],
];
['hira-menu', 'hira'].forEach(s => COUNTED.add(s));
PLAY_SCREENS.add('hira');

function hiraOf(pid) { DB.hira = DB.hira || {}; return DB.hira[pid] = DB.hira[pid] || {}; }
const hWait = ms => new Promise(r => setTimeout(r, ms));
const sticks = n => 3 * n + 1;
const hPick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- メニュー(かいだん) ---------- */
RENDER['hira-menu'] = () => {
  const rec = hiraOf(current);
  $('#hira-steps').innerHTML = HIRA_DAN.map(([d, name, game]) => {
    const r = game && rec[game];
    const best = r ? '⭐'.repeat(r.best) + '☆'.repeat(4 - r.best) : '';
    return `<button class="h-step${game ? '' : ' locked'}" data-game="${game || ''}" style="margin-left:${Math.min(d - 1, 10) * 2}%">
      <b>${d}だん</b><span>${name}</span><small>${game ? (best || 'あそべるよ!') : 'じゅんびちゅう'}</small></button>`;
  }).join('');
  $$('#hira-steps .h-step').forEach(b => b.onclick = () => {
    if (!b.dataset.game) { sound.tap(); flash('まだ じゅんびちゅう だよ。かみの ドリルで やってみてね'); return; }
    sound.tap(); hStart();
  });
};

/* ---------- マッチぼうの え ---------- */
// しかくを よこに n こ。ぼうの ばんごう: 0 = いちばん ひだりの たて、しかく i の うえ = 3i+1、した = 3i+2、みぎ = 3i+3
// だから しかく i の 4ほんは {3i, 3i+1, 3i+2, 3i+3}
function stickList(n) {
  const s = [{ x1: 0, y1: 0, x2: 0, y2: 1, g: 0 }];
  for (let i = 0; i < n; i++) s.push({ x1: i, y1: 0, x2: i + 1, y2: 0, g: i }, { x1: i, y1: 1, x2: i + 1, y2: 1, g: i }, { x1: i + 1, y1: 1, x2: i + 1, y2: 0, g: i });
  return s;
}
const H_GCOL = ['#ff8a2e', '#3d8fe8', '#2fae63', '#9b6bf5'];
const grpOf = idx => idx < 4 ? 0 : Math.floor((idx - 1) / 3);   // さいしょの しかく = 0、そのあと ふえた ぶん = 1, 2, 3 …
const colOf = g => g === 0 ? H_GCOL[0] : H_GCOL[1 + (g % 3)];
/* o.hide: さいしょは かくす(アニメ よう)/o.color: true か Set(いろを つける グループ)
 * o.newFrom: この ばんごう から あとの ぼうに いろ(ふえた ぶん)/o.pick: 1ぽんずつ えらべる/o.sel: えらんだ ぼう */
function matchSVG(n, o = {}) {
  const u = 60, pad = 14, big = n > 20, sw = big ? 16 : 7, gap = big ? 0 : 7;
  const W = n * u + pad * 2, Hh = u + pad * 2;
  const html = stickList(n).map((s, idx) => {
    const x1 = pad + s.x1 * u, y1 = pad + s.y1 * u, x2 = pad + s.x2 * u, y2 = pad + s.y2 * u;
    const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
    const a = [x1 + dx * gap, y1 + dy * gap], b = [x2 - dx * gap, y2 - dy * gap];
    const g = grpOf(idx);
    let col = '#d9a35b';
    if (o.color === true || (o.color instanceof Set && o.color.has(g))) col = colOf(g);
    if (o.newFrom !== undefined && idx >= o.newFrom) col = H_GCOL[2];
    const sel = o.sel && o.sel.has(idx);
    return `<g class="st${o.hide ? '' : ' on'}${sel ? ' sel' : ''}" data-i="${idx}">
      ${o.pick ? `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="40"/>` : ''}
      <line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${sel ? '#e53935' : col}" stroke-width="${sel ? sw + 4 : sw}" stroke-linecap="round"/>
      ${big ? '' : `<circle cx="${b[0]}" cy="${b[1]}" r="6" fill="#e5483f"/>`}</g>`;
  }).join('');
  return `<svg class="msvg${big ? ' big' : ''}${o.pick ? ' pick' : ''}" viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg">${html}</svg>`;
}

/* ---------- あそびの じょうたい ---------- */
let H = null;
function hStart() {
  H = { phase: 'build', order: shuffle([1, 2, 3, 4]), notes: [], busy: false, token: (H ? H.token : 0) + 1,
        input: '', slot: null, diffOk: {}, miss: {}, dhelp: {}, msg: '', hint: false,
        targets: [hPick([5, 6]), hPick([8, 10, 12]), hPick([30, 50, 100])], extra: 0, pi: 0, t: { tries: 0, help: false, adds: 0 }, preds: [],
        ri: 0, rq: null, rFirst: [], sel: new Set(), m: hPick([6, 7, 8, 9]) };
  go('hira');
}
function alive(t) { return H && H.token === t && screen === 'hira'; }
function addNote(n) { if (!H.notes.some(c => c[0] === n)) { H.notes.push([n, sticks(n)]); H.notes.sort((a, c) => a[0] - c[0]); } }

// しかくを n こ つくる(ぼうを 1ぽんずつ だす)。from を わたすと そこから あとだけ アニメ。おおいときは いっきに
async function hBuild(n, stageSel, countSel, from = 0, o = {}) {
  const t = H.token, st = $(stageSel), ct = $(countSel);
  st.innerHTML = matchSVG(n, Object.assign({ hide: true }, o));
  const gs = st.querySelectorAll('.st'), total = gs.length;
  for (let i = 0; i < Math.min(from, total); i++) gs[i].classList.add('on');
  if (n > 20 && total - from > 20) {
    const svg = st.querySelector('svg'); svg.style.clipPath = 'inset(0 100% 0 0)';
    gs.forEach(g => g.classList.add('on'));
    const T = 2600, t0 = performance.now();
    await new Promise(res => {
      const step = now => {
        if (!alive(t)) return res();
        const k = Math.min(1, (now - t0) / T);
        svg.style.clipPath = `inset(0 ${100 - k * 100}% 0 0)`;
        ct.textContent = `マッチぼう ${Math.round(total * k)} ほん`;
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  } else {
    const d = n <= 5 ? 190 : 120;
    if (from) ct.textContent = `マッチぼう ${from} ほん`;
    for (let i = from; i < total; i++) {
      if (!alive(t)) return false;
      gs[i].classList.add('on'); ct.textContent = `マッチぼう ${i + 1} ほん`;
      sound.beep();
      await hWait(d);
    }
  }
  return alive(t);
}

/* ---------- がめんの ぶひん ---------- */
function hKeypad() {
  return `<div class="h-in"><span>${H.input || '&nbsp;'}</span></div>
    <div class="keypad h-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-k="${k}">${k}</button>`).join('')}
    <button data-k="del" class="del">けす</button><button data-k="0">0</button><button data-k="ok" class="h-ok">OK</button></div>`;
}
function hBindKeys(onOk) {
  $$('#hira-body .h-keys button').forEach(b => b.onclick = () => {
    if (H.busy) return;
    const k = b.dataset.k; sound.tap();
    if (k === 'del') H.input = H.input.slice(0, -1);
    else if (k === 'ok') { if (H.input !== '') onOk(Number(H.input)); return; }
    else if (H.input.length < 4) H.input = (H.input === '0' ? '' : H.input) + k;
    $('#hira-body .h-in span').innerHTML = H.input || '&nbsp;';
  });
}
function notesHTML() {
  return `<div class="h-notes">${H.notes.map(x => `<div class="h-note">しかく <b>${x[0]}</b>こ → マッチぼう <b>${x[1]}</b>ほん</div>`).join('') || '<div class="h-note empty">まだ なにも ないよ</div>'}</div>`;
}
// ひょう(しかくの かず と ほんすう)。diffMode: となりあう かずの あいだに 「さ」の らん
function tableHTML(cols, diffMode) {
  const cells = cols.map(c => `<td>${c[0]}</td>`).join('');
  const vals = cols.map(c => `<td>${c[1] === null ? '?' : c[1]}</td>`).join('');
  let diff = '';
  if (diffMode) {
    diff = '<tr class="h-diff"><th>ふえた</th>' + cols.map((c, i) => {
      if (i === 0) return '<td></td>';
      const ok = H.diffOk[i];
      return `<td><button class="h-slot${ok ? ' ok' : ''}${H.slot === i ? ' on' : ''}" data-s="${i}">${ok ? '＋' + ok : H.slot === i ? (H.input ? '＋' + H.input : '＋?') : '＋?'}</button></td>`;
    }).join('') + '</tr>';
  }
  return `<div class="h-tablewrap"><table class="h-table"><tr><th>しかく(こ)</th>${cells}</tr><tr><th>マッチぼう(ほん)</th>${vals}</tr>${diff}</table></div>`;
}
function helpBtns(hint) {
  return `<div class="btnrow">${hint ? '<button class="btn gray" id="h-hintbtn">💡 ヒント</button>' : ''}<button class="btn gray" id="h-help">🤔 わからない</button></div>
    ${hint ? `<div class="h-hint${H.hint ? ' on' : ''}">💡 ・なにと なにが かわってる?<br>💡 ・1つ ふやすと、なにが どれだけ かわった?</div>` : ''}`;
}
function bindHint() {
  const b = $('#h-hintbtn'); if (b) b.onclick = () => { sound.tap(); H.hint = !H.hint; $('#hira-body .h-hint').classList.toggle('on', H.hint); };
}
// しばらく なにも しなかったら「わからない」を ゆらして しらせる
let hIdle = null;
function armIdle() {
  clearTimeout(hIdle);
  hIdle = setTimeout(() => { const b = $('#h-help'); if (b && screen === 'hira') b.classList.add('pulse'); }, 30000);
}
document.addEventListener('pointerdown', () => { if (screen === 'hira') armIdle(); });

/* ---------- がめん ---------- */
RENDER.hira = () => {
  if (!H) { go('hira-menu'); return; }
  const b = $('#hira-body');
  ({ build: hBuildPhase, sort: hSort, diff: hDiff, pred: hPred, read: hRead, done: hDone })[H.phase](b);
  armIdle();
};

// 1) つくって メモする
function hBuildPhase(b) {
  b.innerHTML = `<h2>しかくを マッチぼうで ならべよう</h2>
    <p class="sub">しかく 1こ・2こ・3こ・4こ。それぞれ マッチぼうは なんぼん? つくって しらべよう</p>
    <div class="h-stage"><div id="h-pic" class="h-pic"><span class="sub">したの ボタンを おしてね</span></div><div id="h-count" class="h-count"></div></div>
    <div class="btnrow">${H.order.map(n => `<button class="btn h-make${H.notes.some(x => x[0] === n) ? ' done' : ''}" data-n="${n}">しかく ${n}こ</button>`).join('')}</div>
    <p class="sub">📝 メモ(つくった じゅんばん)</p>${notesHTML()}
    <div class="btnrow"><button class="btn main" id="h-next" ${H.notes.length < 4 ? 'disabled' : ''}>つぎへ</button></div>`;
  $$('#hira-body .h-make').forEach(btn => btn.onclick = async () => {
    if (H.busy) return; sound.tap();
    const n = Number(btn.dataset.n); H.busy = true;
    $$('#hira-body .h-make').forEach(x => x.disabled = true);
    const ok = await hBuild(n, '#h-pic', '#h-count');
    H.busy = false; if (!ok) return;
    if (!H.notes.some(x => x[0] === n)) H.notes.push([n, sticks(n)]);   // メモは つくった じゅんばんの まま
    const pic = $('#h-pic').innerHTML, cnt = $('#h-count').textContent;
    RENDER.hira(); $('#h-pic').innerHTML = pic; $('#h-count').textContent = cnt;
  });
  $('#h-next').onclick = () => {
    sound.tap();
    const sorted = H.notes.every((x, i) => i === 0 || H.notes[i - 1][0] < x[0]);
    H.wasUnsorted = !sorted; H.phase = sorted ? 'diff' : 'sort';
    RENDER.hira();
  };
}

// 2) ならべかえる
function hSort(b) {
  b.innerHTML = `<h2>メモを みてみよう</h2>${notesHTML()}
    <p class="sub" style="font-size:22px">この メモ、ふえかたを くらべやすい?</p>
    <div class="btnrow"><button class="btn" data-a="1">くらべやすい</button><button class="btn" data-a="0">くらべにくい</button></div>`;
  $$('#hira-body [data-a]').forEach(btn => btn.onclick = () => {
    sound.tap();
    b.innerHTML = `<h2>ちいさい じゅんに ならべて みよう</h2>${notesHTML()}
      <div class="btnrow"><button class="btn main" id="h-sort">ならべかえる</button></div>`;
    $('#h-sort').onclick = () => { sound.ok(); H.notes.sort((a, c) => a[0] - c[0]); H.phase = 'diff'; RENDER.hira(); flash('ならべると くらべやすいね'); };
  });
}

// 3) さを かきこむ。2かい まちがえたら、ふえた ぼうに いろを つけた えを みせる(かずは いわない)
function hDiff(b) {
  if (H.slot === null) H.slot = [1, 2, 3].find(k => !H.diffOk[k]);
  const k = H.slot, help = H.dhelp[k];
  b.innerHTML = `<h2>となりどうし、なんぼん ふえた?</h2>
    <p class="sub">「＋?」を タップして、ふえた かずを いれよう</p>
    ${tableHTML(H.notes, true)}
    ${help ? `<div class="h-stage h-two"><div><div class="h-pic">${matchSVG(H.notes[k - 1][0])}</div><p class="sub">しかく ${H.notes[k - 1][0]}こ</p></div>
      <div><div class="h-pic">${matchSVG(H.notes[k][0], { newFrom: sticks(H.notes[k - 1][0]) })}</div><p class="sub">しかく ${H.notes[k][0]}こ(ふえた ぼうは みどり)</p></div></div>` : ''}
    <p class="sub h-msg">${H.msg}</p>
    ${help ? '' : helpBtns(false)}${hKeypad()}`;
  $$('#hira-body .h-slot').forEach(s => s.onclick = () => { if (H.diffOk[s.dataset.s]) return; sound.tap(); H.slot = Number(s.dataset.s); H.input = ''; H.msg = ''; RENDER.hira(); });
  const hb = $('#h-help'); if (hb) hb.onclick = () => { sound.tap(); H.dhelp[k] = true; H.msg = 'みどりの ぼうを かぞえて みよう'; RENDER.hira(); };
  hBindKeys(v => {
    const ans = H.notes[k][1] - H.notes[k - 1][1];
    if (v === ans) {
      sound.ok(); H.diffOk[k] = v; H.input = ''; H.msg = '';
      H.slot = [1, 2, 3].find(x => !H.diffOk[x]) || null;
      if (H.slot === null) { H.phase = 'pred'; flash('ふえかたが わかったね'); }
    } else {
      sound.ng(); H.miss[k] = (H.miss[k] || 0) + 1; H.input = '';
      if (H.miss[k] >= 2 && !help) { H.dhelp[k] = true; H.msg = 'みどりの ぼうを かぞえて みよう'; }
      else H.msg = help ? 'みどりの ぼうを 1ぽんずつ ゆびで さして かぞえよう' : 'もういちど かぞえて みよう';
    }
    RENDER.hira();
  });
}

// 4) よそう → たしかめる
//   1かいめ まちがい: こたえは みせず「ひょうを みて もういちど」
//   2かいめ まちがい か「わからない」: しかくを 1こずつ ふやして しらべられる(力技に もどる)
function hPred(b) {
  const n = H.targets[H.pi], T = H.t;
  const cols = H.notes.slice(); if (!cols.some(c => c[0] === n)) cols.push([n, null]);
  const m = Math.max(...H.notes.map(c => c[0]).filter(x => x <= n));   // いま わかっている いちばん おおきい しかく
  b.innerHTML = `<h2>${n >= 20 ? `しかく ${n}こ!` : `しかく ${n}こ だと?`}</h2>
    <p class="sub">${T.help ? `しかくを 1こずつ ふやして しらべても いいよ` : n >= 20 ? 'つくるのは たいへん… でも よそう できるかな?' : 'まだ つくらないで、さきに よそう しよう'}</p>
    ${tableHTML(cols, false)}
    <div class="h-stage" id="h-stage" style="${T.help ? '' : 'display:none'}"><div id="h-pic" class="h-pic">${T.help ? matchSVG(m) : ''}</div><div id="h-count" class="h-count">${T.help ? `しかく ${m}こ・マッチぼう ${sticks(m)} ほん` : ''}</div>
      ${T.help ? `<div class="btnrow"><button class="btn" id="h-add" ${m >= n ? 'disabled' : ''}>しかくを 1こ ふやす</button></div>` : ''}</div>
    <p class="sub h-msg">${H.msg}</p>
    ${helpBtns(true)}
    <p class="sub" id="h-ptext">よそう: しかく ${n}こ の マッチぼうは なんぼん?</p>${hKeypad()}`;
  bindHint();
  if (T.help) $('#h-help').style.display = 'none';
  else $('#h-help').onclick = () => { sound.tap(); T.help = true; H.msg = ''; RENDER.hira(); };
  const add = $('#h-add');
  if (add) add.onclick = async () => {
    if (H.busy) return; sound.tap(); H.busy = true; add.disabled = true;
    const ok = await hBuild(m + 1, '#h-pic', '#h-count', sticks(m), { newFrom: sticks(m) });
    H.busy = false; if (!ok) return;
    addNote(m + 1); T.adds++;
    H.msg = n >= 20 && T.adds >= 3 ? `${n}こ まで ふやすのは たいへん… ひょうの ふえかたで かんがえて みよう` : '';
    RENDER.hira();
  };
  hBindKeys(async guess => {
    T.tries++;
    const ans = sticks(n);
    if (guess !== ans) {
      sound.ng(); H.input = '';
      if (T.tries === 1 && !T.help) H.msg = 'ほんとうに? ひょうの ふえかたを みて、もういちど かんがえよう';
      else if (!T.help) { T.help = true; H.msg = 'つくって しらべて みよう'; }
      else H.msg = 'ちがうみたい。ふやして しらべて みよう';
      RENDER.hira(); replay($('#hira-body .h-in'), 'shake'); return;
    }
    // あたり → つくって たしかめる
    const first = T.tries === 1 && !T.help;
    H.busy = true; H.msg = '';
    $('#hira-body .h-keys').style.visibility = 'hidden';
    $('#h-ptext').textContent = `よそう: ${guess}ほん。たしかめよう!`;
    $('#h-stage').style.display = '';
    const ok = await hBuild(n, '#h-pic', '#h-count');
    H.busy = false; if (!ok) return;
    H.preds.push({ n, guess, ans, hit: first });
    addNote(n);
    // さいごの もんだいを ヒントつきで といたら、もう1もん(ヒントなしで できるか)。2かいまで
    const last = H.pi === H.targets.length - 1;
    if (!first && last && H.extra < 2) { H.extra++; H.targets.push(hPick([30, 40, 50, 60, 100].filter(x => !H.targets.includes(x)))); }
    first ? sound.fanfare() : sound.ok();
    $('#hira-body .h-keys').outerHTML = `<div class="h-judge ${first ? 'hit' : 'ok'}">${first ? '⭐ あたり!' : '○ あたり!'}
      ${first ? '' : `<small>${H.targets.length - 1 > H.pi ? 'つぎは ヒントなしで できるかな?' : 'ふえかたを つかうと、つくらなくても わかるよ'}</small>`}</div>
      <div class="btnrow"><button class="btn main" id="h-go">つぎへ</button></div>`;
    $('#hira-body .h-in').remove();
    $('#h-help').parentElement.remove();
    $('#h-go').onclick = () => { sound.tap(); H.input = ''; H.hint = false; H.msg = ''; H.t = { tries: 0, help: false, adds: 0 }; H.pi++; if (H.pi >= H.targets.length) H.phase = 'read'; RENDER.hira(); };
  });
}

/* ---------- 5) しきを よむ ----------
 * えらぶ もんだいは マッチぼうを 1ぽんずつ えらぶ(あてずっぽうで あたらない)
 * まちがい 2かい か「わからない」→ しきを 1こうずつ つくりながら ぼうを だして みせる → もういちど */
const sqOf = i => [3 * i, 3 * i + 1, 3 * i + 2, 3 * i + 3];
const sameSet = (a, b) => a.size === b.length && b.every(x => a.has(x));
function isSquare(sel) { return [0, 1, 2, 3].some(i => sameSet(sel, sqOf(i))); }
// ＋3: どれかの しかくの 4ほんの うち、となりと きょうゆう している 1ぽん いがいの 3ぼん
function isPlus3(sel) {
  return [0, 1, 2, 3].some(i => {
    const s = sqOf(i);
    return (i >= 1 && sameSet(sel, s.filter(x => x !== 3 * i))) || (i <= 2 && sameSet(sel, s.filter(x => x !== 3 * i + 3)));
  });
}
function readQs() {
  const m = H.m;
  return [
    { q: 'しきの 「4」に あたる ぼうを ぜんぶ えらんで「OK」', pick: isSquare, ok: 'しかく 1こ ぶんの 4ほん だね', miss: 'ちがうみたい。「4」は なにの 4ほん かな?' },
    { q: 'しきの 「＋3」の 3ぼんに あたる ぼうを えらんで「OK」', pick: isPlus3, ok: 'しかくを 1こ ふやすと ふえる 3ぼん だね', miss: 'ちがうみたい。しかくを 1こ ふやすとき、ふえる ぼうは どれ?' },
    { q: `しかく ${m}こ なら、しきは 4 ＋ 3 × □。□ は いくつ?`, key: m - 1, ok: `さいしょの 1こ いがいの ${m - 1}こ だね`, miss: `しかく ${m}こ のうち、「＋3」に なるのは なんこ?`, pic: m },
    { q: `しかく ${m}こ の マッチぼうは なんぼん? しきで けいさん しよう`, key: sticks(m), ok: `4 ＋ 3 × ${m - 1} ＝ ${sticks(m)} だね`, miss: `4 ＋ 3 × ${m - 1} を けいさん しよう`, pic: m },
  ];
}
function hRead(b) {
  const r = readQs()[H.ri];
  if (!H.rq || H.rq.i !== H.ri) H.rq = { i: H.ri, miss: 0, help: false };
  const R = H.rq;
  const n = r.pic && R.help ? r.pic : 4;
  b.innerHTML = `<h2>しきを よもう</h2>
    <div class="h-stage"><div class="h-pic" id="h-rpic">${matchSVG(n, { pick: !!r.pick, sel: H.sel, color: R.help && r.pic ? true : undefined })}</div>
      ${R.help && r.pic ? `<p class="sub">しかく ${n}こ。オレンジが さいしょの しかく、ほかの いろが ふえた ぶん</p>` : ''}</div>
    <div class="h-shiki" id="h-shiki">4 ＋ 3 ＋ 3 ＋ 3 ＝ 13<br>＝ 4 ＋ 3 × 3</div>
    <p class="sub h-q"><b>${r.q}</b></p>
    <p class="sub h-msg">${H.msg}</p>
    ${r.pick ? '<div class="btnrow"><button class="btn gray" id="h-clear">えらびなおす</button><button class="btn main" id="h-pok">OK</button></div>' : ''}
    ${R.help && !r.pick ? '' : helpBtns(false)}
    ${r.key !== undefined ? hKeypad() : ''}`;
  const right = () => {
    sound.ok(); H.msg = ''; flash(r.ok);
    H.rFirst[H.ri] = R.miss === 0 && !R.help;
    H.busy = true;
    setTimeout(() => { H.busy = false; if (!H || H.phase !== 'read') return; H.sel = new Set(); H.input = ''; H.ri++; if (H.ri >= 4) H.phase = 'done'; RENDER.hira(); }, 1300);
  };
  const wrong = () => {
    sound.ng(); R.miss++; H.input = ''; H.sel = new Set();
    if (R.miss >= 2 && !R.help) { hExplain(r); return; }
    H.msg = r.miss; RENDER.hira();
  };
  if (r.pick) {
    $$('#h-rpic .st').forEach(g => g.onclick = () => {
      if (H.busy) return; sound.tap();
      const i = Number(g.dataset.i); H.sel.has(i) ? H.sel.delete(i) : H.sel.add(i);
      g.classList.toggle('sel', H.sel.has(i));
      const ln = g.querySelectorAll('line'); ln[ln.length - 1].setAttribute('stroke', H.sel.has(i) ? '#e53935' : '#d9a35b');
    });
    $('#h-clear').onclick = () => { sound.tap(); H.sel = new Set(); RENDER.hira(); };
    $('#h-pok').onclick = () => { if (H.busy || !H.sel.size) return; r.pick(H.sel) ? right() : wrong(); };
  }
  const hb = $('#h-help'); if (hb) hb.onclick = () => { sound.tap(); hExplain(r); };
  if (r.key !== undefined) hBindKeys(v => v === r.key ? right() : wrong());
}
// しきを 1こうずつ つくりながら、その ぶんの ぼうを だす
async function hExplain(r) {
  const R = H.rq; R.help = true; H.msg = ''; H.sel = new Set();
  if (r.pic) { RENDER.hira(); return; }   // かずの もんだいは いろわけした え を だすだけ
  const t = H.token; H.busy = true;
  const b = $('#hira-body');
  b.innerHTML = `<h2>しきを つくりながら みてみよう</h2>
    <div class="h-stage"><div class="h-pic" id="h-epic"></div><div class="h-count" id="h-ecount"></div></div>
    <div class="h-shiki" id="h-eshiki">&nbsp;</div>
    <div class="btnrow"><button class="btn main" id="h-retry" style="visibility:hidden">もういちど やってみる</button></div>`;
  $('#h-epic').innerHTML = matchSVG(4, { hide: true, color: true });
  const gs = $$('#h-epic .st'), terms = [];
  for (let g = 0; g < 4; g++) {
    const idx = g === 0 ? [0, 1, 2, 3] : [3 * g + 1, 3 * g + 2, 3 * g + 3];
    terms.push(g === 0 ? `<span style="color:${colOf(0)}">4</span>` : `<span style="color:${colOf(g)}">3</span>`);
    for (const i of idx) { if (!alive(t)) return; gs[i].classList.add('on'); sound.beep(); await hWait(220); }
    $('#h-eshiki').innerHTML = terms.join(' ＋ ');
    $('#h-ecount').textContent = g === 0 ? 'さいしょの しかく 4ほん' : `しかくを 1こ ふやすと ＋3`;
    await hWait(700);
  }
  if (!alive(t)) return;
  $('#h-eshiki').innerHTML = terms.join(' ＋ ') + ' ＝ 13<br>＝ 4 ＋ 3 × 3';
  $('#h-ecount').textContent = '＋3 が 3かい だから × 3';
  H.busy = false;
  const btn = $('#h-retry'); btn.style.visibility = 'visible';
  btn.onclick = () => { sound.tap(); RENDER.hira(); };
}

/* ---------- おわり ---------- */
function hDone(b) {
  const hits = Math.min(3, H.preds.filter(p => p.hit).length), readStar = H.rFirst.filter(x => x).length === 4 ? 1 : 0, st = hits + readStar;
  if (!H.saved) {
    H.saved = true;
    const rec = hiraOf(current), old = rec.match || { n: 0, best: 0 };
    rec.match = { n: old.n + 1, best: Math.max(old.best, st), last: { date: today(), preds: H.preds.map(p => [p.n, p.guess, p.ans, p.hit ? 1 : 0]), read: H.rFirst.map(x => x ? 1 : 0), unsorted: !!H.wasUnsorted } };
    save(); sound.fanfare();
  }
  b.innerHTML = `<div class="result"><div class="stars">${'⭐'.repeat(st)}${'☆'.repeat(4 - st)}</div>
    <p class="score">1かいめで あたり ${H.preds.filter(p => p.hit).length} / ${H.preds.length}</p>
    <table class="h-table"><tr><th>しかく</th><th>ほんとう</th><th></th></tr>
    ${H.preds.map(p => `<tr><td>${p.n}こ</td><td>${p.ans}ほん</td><td>${p.hit ? '⭐' : '○ ヒントつき'}</td></tr>`).join('')}</table>
    <p class="sub" style="font-size:20px">しきを よむ: ${H.rFirst.filter(x => x).length} / 4 もん 1かいめで せいかい</p>
    <p class="sub" style="font-size:22px">${st === 4 ? 'ぜんぶ じぶんで わかったね!' : 'もういちど やると、もんだいの かずが かわるよ'}</p></div>
    <div class="btnrow"><button class="btn main" id="h-again">もういちど</button><button class="btn" id="h-menu">ラボに もどる</button></div>`;
  $('#h-again').onclick = () => { sound.tap(); hStart(); };
  $('#h-menu').onclick = () => { sound.tap(); go('hira-menu'); };
}
$('#hira-quit').onclick = () => { sound.tap(); if (H) { H.token++; H.busy = false; } go('hira-menu'); };

/* ---------- 保護者画面: ひらめきラボの きろく ---------- */
(function () {
  const orig = RENDER.parent;
  RENDER.parent = () => {
    orig();
    document.querySelectorAll('#parent-body .panel[data-pid]').forEach(el => {
      const m = ((DB.hira || {})[el.dataset.pid] || {}).match;
      const row = document.createElement('div');
      row.className = 'row';
      row.style.cssText = 'color:var(--sub);font-size:16px;display:block';
      row.textContent = m
        ? `ひらめきラボ 2だん(マッチぼう): ${m.n}かい・さいこう ⭐${m.best}・さいご ${m.last.date} よそう ` +
          m.last.preds.map(p => `${p[0]}こ${p[3] ? '○' : '△(ヒント)'}`).join(' ') +
          (m.last.read ? `・しきを よむ 1かいめ せいかい ${m.last.read.filter(x => x).length}/4` : '')
        : 'ひらめきラボ: まだ あそんでいません';
      el.appendChild(row);
    });
  };
})();
