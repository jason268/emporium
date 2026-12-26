// Box of Rocks: five true-or-false questions a day, and a bet on how sure you are.
(function () {
  'use strict';
  const Kit = window.Kit, $ = Kit.$, DATA = window.ROCKS;
  const KEY = 'emporium-rocks-v1';
  const save = Kit.load(KEY) || { seen: false, days: {} };
  const keep = () => Kit.store(KEY, save);
  // One-time replay of 2026-12-25, asked for by the owner. It does nothing after that day.
  if (save.replayed !== '2026-12-25' && new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()) === '2026-12-25') {
    delete save.days['2026-12-25']; save.replayed = '2026-12-25'; keep();
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Scoring, exactly as the original game ----------
  const points = (sure, right) => Math.round(20 * (right ? 1 - (1 - sure / 100) ** 2 : 1 - (sure / 100) ** 2));

  // ---------- Days (the day changes at midnight Eastern time) ----------
  const eastern = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const number = day => Math.round((Date.parse(day) - Date.parse(DATA.start)) / 86400000);
  const before = (day, n) => new Date(Date.parse(day) - n * 86400000).toISOString().slice(0, 10);
  function questions(day) {
    const packed = DATA.days[number(day)];
    return packed ? JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(packed), c => c.charCodeAt(0)))) : null;
  }

  // ---------- Stats ----------
  const finished = () => Object.keys(save.days).filter(d => save.days[d].done).sort();
  function streak(day) {
    let n = 0, at = save.days[day] && save.days[day].done ? 0 : 1;
    while (save.days[before(day, at)] && save.days[before(day, at)].done) { n++; at++; }
    return n;
  }
  function longest() {
    let best = 0, run = 0, last = '';
    for (const d of finished()) { run = last === before(d, 1) ? run + 1 : 1; last = d; best = Math.max(best, run); }
    return best;
  }

  // ---------- State ----------
  let day, set, round, sure = 70, showing = 0, asked = 0;
  const wrong = () => toast('New questions are on the way');
  const toast = m => Kit.toast(m);

  function load() {
    day = eastern(); set = questions(day);
    round = save.days[day] || { answers: [], done: false, score: 0 };
    // If the day's questions were replaced, the old answers no longer belong to them.
    if (set && round.answers.some((a, i) => !set[i] || a.id !== set[i].id)) round = { answers: [], done: false, score: 0 };
  }
  // Each question has its own picture about its subject; anything without one gets an ordinary place.
  function scene(i) {
    const n = Math.max(0, number(day)) * 5 + i;
    const theme = Kit.scene('rocks', n + 1);
    const view = set && window.RockScenes.draw(n, window.Engine.rng('rocks' + n));
    if (!view) return theme;
    $('scene').innerHTML = view.svg;
    document.documentElement.style.setProperty('--hue', view.hue);
    return view.name;
  }
  function header() {
    $('score').textContent = round.answers.reduce((n, a) => n + a.points, 0);
    $('streak').textContent = streak(day);
  }
  function view(html, place) {
    $('stage').innerHTML = html; $('stage').scrollTop = 0;
    $('sub').textContent = place;
    header();
    // While a question is up, the card sits high so the picture under it can be seen.
    $('stage').classList.toggle('asking', !!$('q'));
    $('stage').querySelectorAll('button').forEach(Kit.ticker);
  }
  const dots = now => `<div class="dots">${[0, 1, 2, 3, 4].map(i => {
    const a = round.answers[i];
    return `<i class="${a ? (a.correct ? 'yes' : 'no') : i === now ? 'now' : ''}"></i>`;
  }).join('')}</div>`;
  const niceDay = () => new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });

  function home() {
    load();
    const place = scene(0);
    if (!set) return view(`<div class="card center"><p class="kicker">${niceDay()}</p><p class="statement">The rocks are resting.</p><p>There are no questions for today yet. The next batch is being written.</p></div>`, place);
    const all = finished(), avg = all.length ? Math.round(all.reduce((n, d) => n + save.days[d].score, 0) / all.length) : '-';
    const label = round.done ? 'REVIEW' : round.answers.length ? 'RESUME' : 'START';
    view(`<div class="card center"><p class="kicker">${niceDay()}</p><p class="statement">Are you smarter than a box of rocks?</p>
      <button class="go start" data-act="start">${label}</button>
      <div class="stats">${Kit.stat(streak(day), 'streak')}${Kit.stat(avg, 'average')}${Kit.stat(all.length, 'played')}</div></div>`, place);
  }

  function ask(i) {
    showing = i; asked = Date.now(); sure = 70;
    const place = scene(i), q = set[i];
    view(`${dots(i)}<div class="card center swipe" id="q"><p class="kicker">${esc(q.category)} · ${i + 1} of 5</p><p class="statement">${esc(q.statement)}</p>
      <div class="sure"><div class="pct"><span id="pct">70%</span><small>HOW SURE</small></div>
        <div id="track" role="slider" tabindex="0" aria-label="How sure are you" aria-valuemin="50" aria-valuemax="99"><i></i></div>
        <div class="steps"><button data-act="up" aria-label="More sure">+</button><button data-act="down" aria-label="Less sure">&minus;</button></div></div>
      <div class="answer"><button class="f" data-act="false">FALSE</button><button class="t" data-act="true">TRUE</button></div>
      <p class="kicker" style="margin-top:10px;opacity:.7">Swipe right for true, left for false</p></div>`, place);
    setSure(70); drag(); swipe();
  }
  function setSure(v) {
    sure = Math.min(99, Math.max(50, Math.round(v)));
    $('pct').textContent = sure + '%';
    const t = $('track'); t.setAttribute('aria-valuenow', sure);
    t.firstChild.style.height = (6 + (sure - 50) / 49 * 94) + '%';
  }
  function drag() {
    const t = $('track');
    const to = e => { const b = t.getBoundingClientRect(); setSure(50 + (b.bottom - e.clientY) / b.height * 49); };
    t.addEventListener('pointerdown', e => { t.setPointerCapture(e.pointerId); to(e); });
    t.addEventListener('pointermove', e => { if (t.hasPointerCapture(e.pointerId)) to(e); });
  }
  function swipe() {
    const card = $('q');
    let from = null;
    card.addEventListener('pointerdown', e => { from = e.target.closest('#track, button') ? null : [e.clientX, e.clientY]; });
    card.addEventListener('pointerup', e => {
      if (!from) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null;
      if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.5) answer(dx > 0);
    });
  }

  function answer(guess) {
    if (round.answers[showing]) return;
    const q = set[showing], right = guess === q.answer;
    round.answers[showing] = { id: q.id, sure, guess, correct: right, points: points(sure, right), ms: Date.now() - asked };
    if (round.answers.length === 5) { round.done = true; round.score = round.answers.reduce((n, a) => n + a.points, 0); }
    save.days[day] = round; keep();
    reveal(showing);
  }

  function verdict(a) {
    if (a.sure >= 85) return a.correct ? 'Bold, and right.' : 'Loud and wrong.';
    if (a.sure >= 65) return a.correct ? 'Nicely judged.' : 'A fair lean that missed.';
    return a.correct ? 'Right, but you hedged.' : 'Good thing you hedged.';
  }
  const details = q => `<h3>The facts</h3><p>${esc(q.facts)}</p><h3>Source</h3><p><a href="${esc(q.source)}" target="_blank" rel="noopener">${esc(decodeURIComponent(q.source.replace(/^https:\/\//, '')).replace(/_/g, ' '))}</a></p>`;

  function reveal(i) {
    showing = i;
    const q = set[i], a = round.answers[i], place = scene(i);
    view(`${dots(i)}<div class="card"><p class="kicker">${esc(q.category)}</p><p class="statement">${esc(q.statement)}</p>
      <p>You said <b>${a.guess ? 'TRUE' : 'FALSE'}</b> at ${a.sure}%</p>
      <div class="result"><b class="${a.correct ? 'yes' : 'no'}">${a.correct ? 'Correct' : 'Wrong'}</b><strong>${a.points} / 20</strong></div><p>${verdict(a)}</p>
      <details><summary>The math</summary><p>A ${a.sure}% bet is worth ${points(a.sure, true)} if right and ${points(a.sure, false)} if wrong. A 50% bet always scores 15.</p></details>
      ${details(q)}
      <button class="small" data-act="report">Something wrong with this question?</button>
      <button class="go" data-act="next">${i < 4 ? 'Next question' : 'See your score'}</button></div>`, place);
  }

  function summary() {
    const place = scene(4), right = round.answers.filter(a => a.correct).length, gap = round.score - 75;
    view(`<div class="card center"><p class="kicker">${niceDay()}</p><p class="total">${round.score}</p><p>out of 100 · ${right} of 5 correct</p>
      <p style="margin-top:8px">${gap > 0 ? gap + ' more than' : gap < 0 ? -gap + ' less than' : 'The same as'} betting 50% on everything (75)</p></div>
      <div class="card">${round.answers.map((a, i) => `<details><summary class="row"><b class="${a.correct ? 'yes' : 'no'}">${a.correct ? '✓' : '✗'}</b><span>${esc(set[i].statement)}</span><b>${a.points}</b></summary>
        <p>You said ${a.guess ? 'TRUE' : 'FALSE'} at ${a.sure}%. The answer is ${set[i].answer ? 'TRUE' : 'FALSE'}.</p>${details(set[i])}</details>`).join('')}
      <button class="go" data-act="home">Done</button></div>`, place);
  }

  function start() {
    if (!set) return wrong();
    if (eastern() !== day) return home();
    if (round.done) return summary();
    ask(round.answers.length);
  }

  // ---------- Pop-up sheets ----------
  function help() {
    Kit.show(`<h2>How to play</h2>
      <h3>Bet how sure you are</h3><p>Five true-or-false questions a day. You don't just answer, you bet how sure you are, from 50% (a coin flip) to 99%.</p>
      <h3>Answer</h3><p>Set how sure you are, then tap TRUE or FALSE, or swipe the card right for true and left for false. Once you answer, it's locked.</p>
      <h3>Scoring</h3><p>Each question is worth up to 20 points. 50% always earns 15. Sure and right earns more; sure and wrong earns less.</p>
      <div class="stats">${[50, 70, 90, 99].map(p => Kit.stat(`${points(p, true)} / ${points(p, false)}`, p + '% right / wrong')).join('')}</div>
      <h3>One round a day</h3><p>Everyone gets the same five questions. New ones arrive at midnight Eastern time.</p>
      <button class="go" data-do="close">Got it</button>`, true);
  }
  function stats() {
    const days = finished(), all = days.flatMap(d => save.days[d].answers), total = days.reduce((n, d) => n + save.days[d].score, 0);
    const right = all.filter(a => a.correct).length;
    const bars = [50, 60, 70, 80, 90].map(lo => {
      const hit = all.filter(a => a.sure >= lo && a.sure < lo + 10), got = hit.filter(a => a.correct).length;
      const said = hit.length ? Math.round(hit.reduce((n, a) => n + a.sure, 0) / hit.length) : 0, was = hit.length ? Math.round(got / hit.length * 100) : 0;
      return `<div class="bar"><span>${lo}s</span><div><i style="width:${was}%"></i>${hit.length ? `<u style="left:${said}%"></u>` : ''}</div><span>${hit.length ? `${was}% right of ${hit.length}` : 'none yet'}</span></div>`;
    }).join('');
    Kit.show(`<h2>Your stats</h2><div class="stats">
      ${Kit.stat(streak(eastern()), 'streak')}${Kit.stat(longest(), 'best streak')}${Kit.stat(days.length, 'days played')}
      ${Kit.stat(all.length ? Math.round(right / all.length * 100) + '%' : '-', 'accuracy')}${Kit.stat(all.length ? Math.round(all.reduce((n, a) => n + a.ms, 0) / all.length / 1000) + 's' : '-', 'per question')}${Kit.stat(total, 'total points')}
      ${Kit.stat(days.length ? Math.round(total / days.length) : '-', 'average score')}${Kit.stat(days.length ? Math.max(...days.map(d => save.days[d].score)) : '-', 'best day')}</div>
      <h3>Calibration</h3>${all.length < 40 ? `<p>Unlocks after 40 answers. You have ${all.length}.</p>` : `<p>Bar: how often you were right. White line: how sure you said you were.</p>${bars}`}
      <button class="go" data-do="close">Close</button>`, true);
  }
  function report() {
    const q = set[showing], text = `Box of Rocks problem, ${day}, ${q.id}: "${q.statement}"`;
    Kit.show(`<h2>Report a question</h2><p>Copy this and send it to Claude with what looks wrong.</p><p style="margin:10px 0;user-select:text;-webkit-user-select:text">${esc(text)}</p>
      <button class="go" data-do="copy" data-arg="${esc(text)}">Copy</button>`, true);
  }
  Kit.onSheet({ close: Kit.close, copy: text => navigator.clipboard.writeText(text).then(() => { Kit.close(); toast('Copied'); }, () => toast('Press and hold the text to copy it')) });

  // ---------- Input ----------
  const ACTS = {
    start, home, report,
    up: () => setSure(sure + 5), down: () => setSure(sure - 5),
    true: () => answer(true), false: () => answer(false),
    next: () => showing < 4 ? ask(showing + 1) : summary()
  };
  $('stage').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    // The invisible iPhone tick switch sends its own click; act on it once.
    if (b) ACTS[b.dataset.act]();
  });
  $('help').onclick = help;
  $('menu').onclick = stats;
  document.addEventListener('keydown', e => {
    if (!$('track') || Kit.isOpen()) return;
    if (e.key === 'ArrowUp') { setSure(sure + 1); e.preventDefault(); }
    if (e.key === 'ArrowDown') { setSure(sure - 1); e.preventDefault(); }
  });
  // Coming back after midnight shows the new day.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && eastern() !== day) home(); });

  home();
  if (!save.seen) { help(); save.seen = true; keep(); }
  Kit.offline();
})();
