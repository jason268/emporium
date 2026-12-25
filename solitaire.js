// Solitaire on screen.
(function () {
  'use strict';
  const Kit = window.Kit, { $, stat, toast } = Kit, L = window.Klondike, { face, pip, label } = window.Faces;
  const STORE = 'emporium-solitaire-v1';
  const LIMITS = { undo: 30, hint: 10 }; // helps for every 10 deals

  const mode = () => ({ played: 0, won: 0, streak: 0, bestStreak: 0, bestTime: null, bestMoves: null, time: 0 });
  const saved = Kit.load(STORE) || {};
  const save = {
    salt: saved.salt || Kit.newSalt(), deals: saved.deals || 0, draw: saved.draw || 1,
    stats: saved.stats || { modes: { 1: mode(), 3: mode() } },
    helps: saved.helps || { block: 0, undo: 0, hint: 0 },
    game: saved.game || null
  };
  const persist = () => Kit.store(STORE, save);

  let picked = null, undoStack = [], finishing;
  undoStack = (save.game && save.game.undo) || [];

  // ---------- Limited helps ----------
  function used() {
    const block = Math.floor(Math.max(0, save.deals - 1) / 10);
    if (save.helps.block !== block) save.helps = { block, undo: 0, hint: 0 };
    return save.helps;
  }
  const left = kind => Math.max(0, LIMITS[kind] - used()[kind]);
  const refill = () => (used().block + 1) * 10 + 1;
  function spend(kind) {
    if (!left(kind)) { toast(`No ${kind}s left until deal ${refill()}`); return false; }
    used()[kind]++;
    return true;
  }

  // ---------- Game ----------
  const clock = s => { s = Math.floor(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function deal() {
    clearInterval(finishing);
    save.deals++;
    save.game = { board: L.newGame(save.draw, Kit.random), moves: 0, time: 0, done: false, undo: [] };
    undoStack = []; picked = null;
    persist(); render(true);
  }

  // Every change goes through here, so undo, stats and saving stay right.
  function change(action) {
    const g = save.game;
    if (!g.moves) { const m = save.stats.modes[g.board.draw]; m.played++; }
    undoStack.push(JSON.stringify(g.board));
    if (undoStack.length > 100) undoStack.shift();
    action(g.board);
    g.moves++; g.undo = undoStack.slice(-30);
    picked = null;
    if (L.won(g.board)) finish();
    persist(); render();
    if (!g.done && L.settled(g.board) && !finishing) autoFinish();
  }

  function autoFinish() {
    finishing = setInterval(() => {
      const step = !save.game.done && !Kit.isOpen() && L.autoStep(save.game.board);
      if (!step) { clearInterval(finishing); finishing = null; return; }
      change(b => L.move(b, step.from, step.to));
    }, 120);
  }

  function finish() {
    const g = save.game;
    if (g.done) return;
    g.done = true;
    const m = save.stats.modes[g.board.draw], secs = Math.round(g.time);
    m.won++; m.streak++; m.bestStreak = Math.max(m.bestStreak, m.streak); m.time += secs;
    if (m.bestTime === null || secs < m.bestTime) m.bestTime = secs;
    if (m.bestMoves === null || g.moves + 1 < m.bestMoves) m.bestMoves = g.moves + 1;
    setTimeout(() => {
      Kit.show(`<h2>You win!</h2><div class="grid">${stat(clock(secs), 'time')}${stat(g.moves, 'moves')}${stat(m.streak, 'win streak')}</div>
        <div class="actions"><button class="btn primary" data-do="deal">Deal again</button><button class="btn" data-do="stats">See all stats</button><a class="btn" href="index.html">Home</a></div>`, false);
      Kit.confetti();
    }, 300);
  }

  function give() { // a new deal; an unfinished game you moved in counts as a loss
    const g = save.game;
    if (g && !g.done && g.moves) save.stats.modes[g.board.draw].streak = 0;
    Kit.close(); deal();
  }

  // ---------- Taps ----------
  const same = (a, b) => a && b && a.z === b.z && a.i === b.i;

  function tap(spot) {
    const g = save.game;
    if (g.done || finishing) return;
    const b = g.board;
    if (spot.z === 'stock') {
      if (!b.stock.length && !b.waste.length) return;
      return change(L.draw);
    }
    // Second tap: put the picked cards here.
    if (picked && !same(picked, spot) && (spot.z === 'pile' || spot.z === 'found') && L.canPlace(b, L.cardsAt(b, picked), spot)) {
      const from = picked;
      return change(x => L.move(x, from, spot));
    }
    const movable = spot.z === 'waste' ? b.waste.length : spot.z === 'found' ? b.found[spot.i].length : spot.n !== undefined;
    if (!movable) { picked = null; return render(); }
    if (picked && same(picked, spot) && picked.n === spot.n) { picked = null; return render(); }
    const to = L.targets(b, spot);
    if (!to.length) { picked = null; render(); return toast('No place for that card yet'); }
    // Only one sensible place: go there. Otherwise let you choose.
    if (to[0].z === 'found' || to.length === 1) return change(x => L.move(x, spot, to[0]));
    picked = spot; render();
  }

  function undo() {
    const g = save.game;
    if (g.done || finishing || !undoStack.length || !spend('undo')) return;
    g.board = JSON.parse(undoStack.pop());
    g.undo = undoStack.slice(-30); g.moves++; picked = null;
    persist(); render();
  }
  function hint() {
    const g = save.game;
    if (g.done || finishing) return;
    if (!left('hint')) return spend('hint');
    const h = L.hint(g.board);
    if (!h) return toast('No moves left. Try a new deal');
    spend('hint'); persist(); render();
    const key = s => s.z === 'pile' ? (s.n !== undefined ? `pile-${s.i}-${s.n}` : `end-${s.i}`) : s.z + (s.i ?? '');
    const marks = h.draw ? ['stock'] : [key(h.from), key(h.to)];
    marks.forEach(k => $('felt').querySelector(`[data-key~="${k}"]`)?.classList.add('hint'));
    if (h.draw) toast('Turn over the next card');
  }

  // ---------- Drawing ----------
  function render(dealt) {
    const g = save.game, b = g.board, host = $('felt');
    $('sub').textContent = Kit.scene(save.salt, save.deals);
    $('count').textContent = g.moves;
    $('up').textContent = b.found.reduce((n, f) => n + f.length, 0);
    $('time').textContent = clock(g.time);
    const W = host.clientWidth, H = host.clientHeight, gap = 4;
    const cw = Math.min(56, (W - gap * 6) / 7), ch = cw * 1.4;
    const x0 = (W - cw * 7 - gap * 6) / 2, x = i => x0 + i * (cw + gap), top = ch + 12;
    host.style.setProperty('--cw', cw + 'px');
    host.textContent = '';
    function put(cls, left, topPx, html, spot, key, name) {
      const el = document.createElement('div');
      el.className = cls; el.style.left = left + 'px'; el.style.top = topPx + 'px';
      el.innerHTML = html;
      if (key) el.dataset.key = key;
      if (spot) {
        el.setAttribute('role', 'button'); el.setAttribute('aria-label', name);
        Kit.ticker(el);
        el.addEventListener('click', () => tap(spot));
      }
      host.appendChild(el);
      return el;
    }
    const chosen = spot => picked && same(picked, spot) && (spot.z !== 'pile' || spot.n >= picked.n) ? ' picked' : '';
    // Stock and waste on the left, the four home piles on the right.
    if (b.stock.length) put('card back', x(0), 0, '', { z: 'stock' }, 'stock', 'turn a card');
    else put('slot', x(0), 0, b.waste.length ? '↻' : '', { z: 'stock' }, 'stock', 'turn the pile over');
    const show = b.waste.slice(b.draw === 3 ? -3 : -1);
    if (!show.length) put('slot', x(1), 0, '', null);
    show.forEach((c, i) => {
      const last = i === show.length - 1;
      put('card' + (last ? chosen({ z: 'waste' }) : ''), x(1) + i * cw * .36, 0, face(c), last ? { z: 'waste' } : null, last ? 'waste' : '', label(c));
    });
    b.found.forEach((f, i) => {
      const c = f[f.length - 1], spot = { z: 'found', i };
      if (c) put('card' + chosen(spot), x(3 + i), 0, face(c), spot, 'found' + i, label(c));
      else put('slot', x(3 + i), 0, pip('SHCD'[i]), spot, 'found' + i, 'empty home pile');
    });
    const room = H - top - ch;
    b.piles.forEach((p, i) => {
      if (!p.up.length) return put('slot', x(i), top, 'K', { z: 'pile', i }, 'end-' + i, 'empty column');
      // Squeeze long columns so they stay on screen.
      const down = Math.min(cw * .2, 10), step = Math.min(cw * .52, (room - p.down.length * down) / Math.max(1, p.up.length - 1));
      let y = top;
      p.down.forEach(() => { put('card back', x(i), y, '', null); y += down; });
      p.up.forEach((c, n) => {
        const spot = { z: 'pile', i, n };
        put('card' + chosen(spot), x(i), y, face(c), spot, `pile-${i}-${n}` + (n === p.up.length - 1 ? ' end-' + i : ''), label(c));
        y += step;
      });
    });
    for (const kind in LIMITS) {
      const button = $(kind);
      let badge = button.querySelector('em');
      if (!badge) button.appendChild(badge = document.createElement('em'));
      badge.textContent = left(kind);
      button.classList.toggle('spent', !left(kind));
    }
    if (dealt && !Kit.still.matches) host.querySelectorAll('.card').forEach((el, i) => el.animate(
      [{ opacity: 0, transform: 'translateY(-70px) rotate(-10deg)' }, { opacity: 1, transform: 'none' }],
      { duration: 280, delay: i * 25, easing: 'cubic-bezier(.25,1.3,.5,1)', fill: 'backwards' }));
  }

  // ---------- Pop-ups ----------
  function statsScreen() {
    const rate = m => m.played ? Math.round(m.won / m.played * 100) + '%' : '-';
    Kit.show(`<h2>Solitaire stats</h2>${[1, 3].map(d => {
      const m = save.stats.modes[d];
      return `<h3>Draw ${d === 1 ? 'one' : 'three'}</h3><div class="grid">${stat(m.played, 'played')}${stat(m.won, 'won')}${stat(rate(m), 'win rate')}
        ${stat(m.streak, 'win streak')}${stat(m.bestStreak, 'best streak')}${stat(m.won ? clock(m.time / m.won) : '-', 'average win')}
        ${stat(m.bestTime === null ? '-' : clock(m.bestTime), 'best time')}${stat(m.bestMoves ?? '-', 'fewest moves')}</div>`;
    }).join('')}<p>Left until deal ${refill()}: ${left('undo')} undos, ${left('hint')} hints.</p>
    <div class="actions"><button class="btn primary" data-do="back">Back to the game</button></div>`, false);
  }
  function settingsScreen() {
    Kit.show(`<h2>Settings</h2><h3>Cards turned each time</h3><div class="seg">${[1, 3].map(d =>
      `<button class="btn${save.draw === d ? ' primary' : ''}" data-do="draw" data-arg="${d}">Draw ${d === 1 ? 'one' : 'three'}</button>`).join('')}</div>
      <h3>Rules</h3><p>Build the four home piles up from ace to king by suit. In the columns, stack downward in alternating colors; only a king fills an empty column. Tap a card to move it. Every 10 deals you get ${LIMITS.undo} undos and ${LIMITS.hint} hints. Not every deal can be won.</p>
      <div class="actions"><button class="btn primary" data-do="back">Back to the game</button><button class="btn" data-do="deal">New deal</button><a class="btn" href="index.html">Home</a></div>`, false);
  }
  Kit.onSheet({
    back() { Kit.close(); },
    deal: give,
    stats: statsScreen,
    draw(d) {
      save.draw = +d; persist();
      // A game not yet started switches straight away; otherwise it applies to the next deal.
      if (!save.game.moves) { save.game.board.draw = save.draw; persist(); }
      settingsScreen();
    }
  });

  document.querySelectorAll('nav button').forEach(b => {
    const wrap = document.createElement('span');
    wrap.className = 'wrap';
    b.replaceWith(wrap); wrap.appendChild(b); Kit.ticker(wrap);
    wrap.addEventListener('click', e => { if (e.target.classList.contains('ticker')) b.click(); });
  });
  $('undo').onclick = undo;
  $('hint').onclick = hint;
  $('settings').onclick = settingsScreen;
  $('menu').onclick = statsScreen;

  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), step = Math.min(1, (now - last) / 1000);
    last = now;
    const g = save.game;
    if (document.hidden || Kit.isOpen() || !g || g.done || !g.moves) return;
    g.time += step;
    $('time').textContent = clock(g.time);
  }, 250);
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) persist(); });
  window.addEventListener('pagehide', persist);

  if (!save.game || save.game.done) deal(); else render();
  new ResizeObserver(() => render()).observe($('felt'));
  Kit.offline();
})();
