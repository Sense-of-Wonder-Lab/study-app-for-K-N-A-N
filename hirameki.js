'use strict';
/* ========== ひらめきラボ ==========
 * 「算数の考え方ドリル」の アプリ版。かみの ドリルと おなじ 段(だん)で すすむ。
 * 1もんの ながれ: ためす → メモする → ならべる → さを かく → よそう → たしかめる → しきを よむ
 * いまは 段2「マッチぼう」だけ。ほかの 段は じゅんびちゅう。
 * きろくは DB.hira[こどもid].match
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
// しかくを よこに n こ。ぼうの じゅんばん: ひだりの たて → (うえ・した・みぎ) × n
function stickList(n) {
  const s = [{ x1: 0, y1: 0, x2: 0, y2: 1, g: 0 }];
  for (let i = 0; i < n; i++) s.push({ x1: i, y1: 0, x2: i + 1, y2: 0, g: i }, { x1: i, y1: 1, x2: i + 1, y2: 1, g: i }, { x1: i + 1, y1: 1, x2: i + 1, y2: 0, g: i });
  return s;
}
const H_GCOL = ['#ff8a2e', '#3d8fe8', '#2fae63', '#9b6bf5'];
function matchSVG(n, o = {}) {
  const u = 60, pad = 14, big = n > 20, sw = big ? 16 : 7, gap = big ? 0 : 7;
  const W = n * u + pad * 2, Hh = u + pad * 2;
  const byG = {};
  stickList(n).forEach((s, idx) => {
    const x1 = pad + s.x1 * u, y1 = pad + s.y1 * u, x2 = pad + s.x2 * u, y2 = pad + s.y2 * u;
    const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
    const a = [x1 + dx * gap, y1 + dy * gap], b = [x2 - dx * gap, y2 - dy * gap];
    // いろわけの ときの グループ: さいしょの しかく(4ほん) = 0、そのあと 1こ ふえるごと = 1, 2, 3 …
    const grp = idx < 4 ? 0 : s.g;
    // o.color: true なら ぜんぶ、Set なら その グループだけ いろを つける
    const colored = o.color === true || (o.color instanceof Set && o.color.has(grp));
    const col = colored ? (grp === 0 ? H_GCOL[0] : H_GCOL[1 + (grp % 3)]) : '#d9a35b';
    const hl = o.hl !== undefined && o.hl === grp;
    (byG[grp] = byG[grp] || []).push(`<g class="st${o.hide ? '' : ' on'}" data-i="${idx}">
      <line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="${hl ? sw + 5 : sw}" stroke-linecap="round"/>
      ${big ? '' : `<circle cx="${b[0]}" cy="${b[1]}" r="6" fill="#e5483f"/>`}</g>`);
  });
  const body = Object.entries(byG).map(([g, h]) => o.tap
    ? `<g class="hgrp${o.hl == g ? ' hl' : ''}" data-g="${g}">${h.join('')}${stickList(n).map((s, i) => (i < 4 ? 0 : s.g) == g ? `<line x1="${pad + s.x1 * u}" y1="${pad + s.y1 * u}" x2="${pad + s.x2 * u}" y2="${pad + s.y2 * u}" stroke="transparent" stroke-width="34"/>` : '').join('')}</g>`
    : h.join('')).join('');
  return `<svg class="msvg${big ? ' big' : ''}" viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

/* ---------- あそびの じょうたい ---------- */
let H = null;
function hStart() {
  H = { phase: 'build', order: shuffle([1, 2, 3, 4]), notes: [], busy: false, token: (H ? H.token : 0) + 1,
        input: '', slot: null, diffOk: {}, miss: {}, preds: [], pi: 0, ri: 0, readMiss: 0, hint: false, msg: '', colored: new Set() };
  go('hira');
}
const TARGETS = [5, 10, 100];
function alive(t) { return H && H.token === t && screen === 'hira'; }

// しかくを n こ つくる(ぼうを 1ぽんずつ だす)。100こ みたいに おおいときは いっきに
async function hBuild(n, stageSel, countSel) {
  const t = H.token, st = $(stageSel), ct = $(countSel);
  st.innerHTML = matchSVG(n, { hide: true });
  const gs = st.querySelectorAll('.st'), total = gs.length;
  if (n > 20) {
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
    for (let i = 0; i < total; i++) {
      if (!alive(t)) return false;
      gs[i].classList.add('on'); ct.textContent = `マッチぼう ${i + 1} ほん`;
      sound.beep();
      await hWait(d);
    }
  }
  return alive(t);
}

/* ---------- がめん ---------- */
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
// メモ(やった じゅんばんの まま)
function notesHTML() {
  return `<div class="h-notes">${H.notes.map(x => `<div class="h-note">しかく <b>${x[0]}</b>こ → マッチぼう <b>${x[1]}</b>ほん</div>`).join('') || '<div class="h-note empty">まだ なにも ないよ</div>'}</div>`;
}
// ひょう(しかくの かず と ほんすう)。となりあう かずの あいだに 「さ」の らん
function tableHTML(cols, diffMode) {
  const cells = cols.map(c => `<td>${c[0]}</td>`).join('');
  const vals = cols.map(c => `<td>${c[1] === null ? '?' : c[1]}</td>`).join('');
  let diff = '';
  if (diffMode) {
    diff = '<tr class="h-diff"><th>ふえた</th>' + cols.map((c, i) => {
      if (i === 0) return '<td></td>';
      const key = i, ok = H.diffOk[key];
      return `<td><button class="h-slot${ok ? ' ok' : ''}${H.slot === key ? ' on' : ''}" data-s="${key}">${ok ? '＋' + ok : H.slot === key ? (H.input ? '＋' + H.input : '＋?') : '＋?'}</button></td>`;
    }).join('') + '</tr>';
  }
  return `<table class="h-table"><tr><th>しかく(こ)</th>${cells}</tr><tr><th>マッチぼう(ほん)</th>${vals}</tr>${diff}</table>`;
}
function hintHTML() {
  return `<div class="h-hint${H.hint ? ' on' : ''}">💡 ・なにと なにが かわってる?<br>💡 ・1つ ふやすと、なにが どれだけ かわった?</div>`;
}

RENDER.hira = () => {
  if (!H) { go('hira-menu'); return; }
  const b = $('#hira-body');
  const P = H.phase;
  if (P === 'build') {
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
      if (!H.notes.some(x => x[0] === n)) H.notes.push([n, sticks(n)]);
      const pic = $('#h-pic').innerHTML, cnt = $('#h-count').textContent;
      RENDER.hira(); $('#h-pic').innerHTML = pic; $('#h-count').textContent = cnt;
    });
    $('#h-next').onclick = () => {
      sound.tap();
      const sorted = H.notes.every((x, i) => i === 0 || H.notes[i - 1][0] < x[0]);
      H.wasUnsorted = !sorted; H.phase = sorted ? 'diff' : 'sort'; if (sorted) H.notes.sort((a, c) => a[0] - c[0]);
      RENDER.hira();
    };
  } else if (P === 'sort') {
    b.innerHTML = `<h2>メモを みてみよう</h2>${notesHTML()}
      <p class="sub" style="font-size:22px">この メモ、ふえかたを くらべやすい?</p>
      <div class="btnrow"><button class="btn" data-a="1">くらべやすい</button><button class="btn" data-a="0">くらべにくい</button></div>`;
    $$('#hira-body [data-a]').forEach(btn => btn.onclick = () => {
      sound.tap();
      b.innerHTML = `<h2>ちいさい じゅんに ならべて みよう</h2>${notesHTML()}
        <div class="btnrow"><button class="btn main" id="h-sort">ならべかえる</button></div>`;
      $('#h-sort').onclick = () => { sound.ok(); H.notes.sort((a, c) => a[0] - c[0]); H.phase = 'diff'; RENDER.hira(); flash('ならべると くらべやすいね'); };
    });
  } else if (P === 'diff') {
    if (H.slot === null) H.slot = [1, 2, 3].find(k => !H.diffOk[k]);
    b.innerHTML = `<h2>となりどうし、なんぼん ふえた?</h2>
      <p class="sub">「＋?」を タップして、ふえた かずを いれよう</p>
      ${tableHTML(H.notes, true)}
      <p class="sub h-msg">${H.msg}</p>${hKeypad()}`;
    $$('#hira-body .h-slot').forEach(s => s.onclick = () => { if (H.diffOk[s.dataset.s]) return; sound.tap(); H.slot = Number(s.dataset.s); H.input = ''; H.msg = ''; RENDER.hira(); });
    hBindKeys(v => {
      const k = H.slot, ans = H.notes[k][1] - H.notes[k - 1][1];
      if (v === ans) {
        sound.ok(); H.diffOk[k] = v; H.input = ''; H.msg = '';
        H.slot = [1, 2, 3].find(x => !H.diffOk[x]) || null;
        if (H.slot === null) { H.phase = 'pred'; H.slot = -1; flash('ずっと ＋3 だね!'); }
      } else {
        sound.ng(); H.miss[k] = (H.miss[k] || 0) + 1; H.input = '';
        H.msg = H.miss[k] >= 2 ? `${H.notes[k - 1][1]}ほん から ${H.notes[k][1]}ほん。いくつ ふえた?` : 'もういちど かぞえて みよう';
      }
      RENDER.hira();
    });
  } else if (P === 'pred') {
    const n = TARGETS[H.pi];
    const cols = H.notes.slice(); if (!cols.some(c => c[0] === n)) cols.push([n, null]);
    b.innerHTML = `<h2>${n === 100 ? 'しかく 100こ!' : `しかく ${n}こ だと?`}</h2>
      <p class="sub">${n === 100 ? 'つくるのは たいへん… でも よそう できるかな?' : 'まだ つくらないで、さきに よそう しよう'}</p>
      ${tableHTML(cols, false)}
      <div class="h-stage"><div id="h-pic" class="h-pic"></div><div id="h-count" class="h-count"></div></div>
      <div class="btnrow"><button class="btn gray" id="h-hintbtn">💡 ヒント</button></div>${hintHTML()}
      <p class="sub" id="h-ptext">よそう: マッチぼう なんぼん?</p>${hKeypad()}`;
    $('#h-hintbtn').onclick = () => { sound.tap(); H.hint = !H.hint; $('#hira-body .h-hint').classList.toggle('on', H.hint); };
    hBindKeys(async guess => {
      H.busy = true;
      $('#hira-body .h-keys').style.visibility = 'hidden';
      $('#h-ptext').textContent = `よそう: ${guess}ほん。たしかめよう!`;
      const ok = await hBuild(n, '#h-pic', '#h-count');
      H.busy = false; if (!ok) return;
      const ans = sticks(n), hit = guess === ans;
      H.preds.push({ n, guess, ans, hit });
      if (!H.notes.some(c => c[0] === n)) H.notes.push([n, ans]);
      hit ? sound.fanfare() : sound.ng();
      $('#hira-body .h-keys').outerHTML = `<div class="h-judge ${hit ? 'hit' : 'miss'}">${hit ? '⭐ あたり!' : `ほんとうは ${ans}ほん。よそうは ${guess}ほん だったね`}
        ${hit ? '' : '<small>どうして ずれたかな? ひょうを みて みよう</small>'}</div>
        <div class="btnrow"><button class="btn main" id="h-go">つぎへ</button></div>`;
      $('#hira-body .h-in').remove();
      $('#h-go').onclick = () => { sound.tap(); H.input = ''; H.hint = false; H.pi++; if (H.pi >= TARGETS.length) H.phase = 'read'; RENDER.hira(); };
    });
  } else if (P === 'read') {
    hRead(b);
  } else if (P === 'done') {
    hDone(b);
  }
};

/* ---------- しきを よむ ---------- */
const READ_Q = [
  { q: 'しきの 「4」は、えの どこ? タップしてね', tap: g => g === 0, ok: 'さいしょの しかくの 4ほん だね' },
  { q: '「＋3」の 3 は、えの どこ? タップしてね', tap: g => g > 0, ok: 'しかくを 1こ ふやすと 3ぼん ふえるね' },
  { q: '「× 3」の 3 は なに?', choices: ['ふえた しかくの かず', 'マッチぼうの かず', 'さいしょの しかく'], ans: 0, ok: '3かい ふえたから × 3 だね' },
  { q: 'しかく 10こ なら、4 ＋ 3 × □。□ は いくつ?', key: 9, ok: 'さいしょの 1こ いがいの 9こ だね' },
];
function hRead(b) {
  const r = READ_Q[H.ri];
  b.innerHTML = `<h2>しきを よもう</h2>
    <div class="h-stage"><div class="h-pic">${matchSVG(4, { color: H.colored, tap: !!r.tap, hl: H.rhl })}</div></div>
    <div class="h-shiki">4 ＋ 3 ＋ 3 ＋ 3 ＝ 13<br>＝ 4 ＋ 3 × 3</div>
    <p class="sub" style="font-size:22px;color:var(--ink)"><b>${r.q}</b></p>
    <p class="sub h-msg">${H.msg}</p>
    ${r.choices ? `<div class="choices h-ch">${r.choices.map((c, i) => `<button data-c="${i}">${c}</button>`).join('')}</div>` : ''}
    ${r.key !== undefined ? hKeypad() : ''}`;
  const right = () => {
    sound.ok(); H.msg = ''; flash(r.ok);
    if (H.ri === 0) H.colored.add(0);
    if (H.ri === 1) [1, 2, 3].forEach(g => H.colored.add(g));
    setTimeout(() => { if (!H || H.phase !== 'read') return; H.rhl = undefined; H.input = ''; H.ri++; if (H.ri >= READ_Q.length) H.phase = 'done'; RENDER.hira(); }, 1300);
  };
  const wrong = msg => { sound.ng(); H.readMiss++; H.msg = msg; H.input = ''; RENDER.hira(); };
  if (r.tap) $$('#hira-body .hgrp').forEach(g => g.onclick = () => {
    const gi = Number(g.dataset.g); H.rhl = gi;
    if (r.tap(gi)) { right(); RENDER.hira(); } else wrong('ちがうみたい。いろを よく みてね');
  });
  if (r.choices) $$('#hira-body .h-ch button').forEach(c => c.onclick = () => {
    if (Number(c.dataset.c) === r.ans) { c.classList.add('right'); right(); } else { c.classList.add('wrong'); sound.ng(); H.readMiss++; }
  });
  if (r.key !== undefined) hBindKeys(v => v === r.key ? right() : wrong('しかく 10こ のうち、さいしょの 1こ いがいは なんこ?'));
}

/* ---------- おわり ---------- */
function hDone(b) {
  const hits = H.preds.filter(p => p.hit).length, st = hits + 1;
  if (!H.saved) {
    H.saved = true;
    const rec = hiraOf(current), old = rec.match || { n: 0, best: 0 };
    rec.match = { n: old.n + 1, best: Math.max(old.best, st), last: { date: today(), preds: H.preds.map(p => [p.n, p.guess, p.ans]), readMiss: H.readMiss, unsorted: !!H.wasUnsorted } };
    save(); sound.fanfare();
  }
  const big = H.preds.find(p => p.n === 100);
  b.innerHTML = `<div class="result"><div class="stars">${'⭐'.repeat(st)}${'☆'.repeat(4 - st)}</div>
    <p class="score">よそう あたり ${hits} / ${H.preds.length}</p>
    <table class="h-table"><tr><th>しかく</th><th>よそう</th><th>ほんとう</th></tr>
    ${H.preds.map(p => `<tr><td>${p.n}こ</td><td>${p.guess}</td><td>${p.ans} ${p.hit ? '⭐' : ''}</td></tr>`).join('')}</table>
    <p class="sub" style="font-size:22px">${big && big.hit ? '100こ も、つくらずに わかったね!' : 'ふえかたが わかると、つくらなくても わかるよ'}</p></div>
    <div class="btnrow"><button class="btn main" id="h-again">もういちど</button><button class="btn" id="h-menu">ラボに もどる</button></div>`;
  $('#h-again').onclick = () => { sound.tap(); hStart(); };
  $('#h-menu').onclick = () => { sound.tap(); go('hira-menu'); };
}
$('#hira-quit').onclick = () => { sound.tap(); if (H) H.token++; go('hira-menu'); };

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
        ? `ひらめきラボ 2だん(マッチぼう): ${m.n}かい・さいこう ⭐${m.best}・さいご ${m.last.date} よそう ` + m.last.preds.map(p => `${p[0]}こ→${p[1]}${p[1] === p[2] ? '○' : '×(' + p[2] + ')'}`).join(' ') + `・しきを よむ まちがい ${m.last.readMiss}かい`
        : 'ひらめきラボ: まだ あそんでいません';
      el.appendChild(row);
    });
  };
})();
