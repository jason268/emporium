// The card table on screen, for Spades, Euchre and Hearts. The page says which with <body data-game>.
(function () {
  'use strict';
  const Kit = window.Kit, { $, stat, toast } = Kit, K = window.Cards;
  const game = document.body.dataset.game;
  const spades = game === 'spades', euchre = game === 'euchre', hearts = game === 'hearts';
  const TITLE = spades ? 'Spades' : euchre ? 'Euchre' : 'Hearts';
  const G = window[TITLE];
  const STORE = 'emporium-' + document.body.dataset.game + '-v1';
  const NAMES = ['You', 'Madame Zuzu', 'Professor Pickles', 'Lucky Lulu']; // left, top, right
  const LEVELS = ['', 'Easy', 'Medium', 'Hard'];
  const PACE = { slow: 1000, normal: 650, fast: 320 };

  const { face, pip, label, SUIT_NAME } = window.Faces;

  // ---------- Saved data, separate for each game ----------
  const freshStats = () => ({ started: 0, byLevel: [1, 2, 3].map(() => ({ won: 0, lost: 0 })), streak: 0, bestStreak: 0, hands: 0, tricks: 0,
    bidsMade: 0, bidsSet: 0, nilMade: 0, nilFailed: 0, blindMade: 0, blindFailed: 0, bags: 0, bagPenalties: 0,
    moons: 0, moonsAgainst: 0, queens: 0, points: 0, clean: 0,
    calls: 0, callsMade: 0, aloneCalls: 0, aloneSweeps: 0, sweeps: 0, euchred: 0, euchres: 0, history: [] });
  const saved = Kit.load(STORE) || {};
  const save = {
    salt: saved.salt || Kit.newSalt(),
    scenes: saved.scenes || 0, // hands ever dealt, so no place comes round again
    settings: Object.assign({ level: 2, speed: 'normal', stick: true, joker: false }, saved.settings),
    stats: Object.assign(freshStats(), saved.stats),
    game: saved.game || null
  };
  const persist = () => Kit.store(STORE, save);

  let timer, busy = false, placeName = '';

  function newGame() {
    const o = save.settings;
    save.game = G.newGame({ level: o.level, stick: o.stick, joker: o.joker }, Kit.random);
    save.stats.started++;
    newHand();
  }
  function newHand() { save.scenes++; persist(); render(true); run(); }

  // ---------- Turns ----------
  const humanTurn = g => ['bid', 'blind', 'order', 'call', 'discard', 'pass', 'play'].includes(g.phase) && g.turn === 0 && !(euchre && g.phase === 'play' && G.sitting(g, 0));

  function run() {
    clearTimeout(timer);
    const g = save.game;
    if (!g || Kit.isOpen() || document.hidden) return;
    const wait = PACE[save.settings.speed];
    if (g.phase === 'trickdone') timer = setTimeout(collect, wait * 1.700);
    else if (g.phase === 'handdone' || g.phase === 'over') summary();
    else if (!humanTurn(g)) timer = setTimeout(() => act(G.choose(g, g.opts.level, Kit.random)), wait);
  }

  function act(action) {
    const g = save.game, p = g.turn, before = g.phase;
    G.apply(g, action, Kit.random);
    // Say what just happened, so no call slips past unnoticed.
    if (euchre && (action.type === 'order' || action.type === 'call')) {
      toast(`${NAMES[p]} ${p === 0 ? 'call' : 'calls'} ${SUIT_NAME[g.trump]}${action.alone ? ' and ' + (p === 0 ? 'go' : 'goes') + ' alone' : ''}`);
      if (p === 0) { save.stats.calls++; if (action.alone) save.stats.aloneCalls++; }
    }
    if (action.blind) toast(`${NAMES[p]} bids blind nil`);
    if (before === 'order' && g.phase === 'call') toast('Turned down');
    if (g.phase === 'handdone' || g.phase === 'over') record(g);
    persist(); render(); run();
  }

  // Sweeps the four cards to whoever won them.
  function collect() {
    const g = save.game, winner = g.turn;
    if (hearts ? winner === 0 : winner % 2 === 0) save.stats.tricks++;
    const to = [['0', '110%'], ['-160%', '0'], ['0', '-110%'], ['160%', '0']][winner];
    const move = () => { busy = false; act({ type: 'collect' }); };
    if (Kit.still.matches) return move();
    busy = true;
    document.querySelectorAll('#trick .card').forEach(c => c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${to[0]}, ${to[1]}) scale(.5)`, opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }));
    setTimeout(move, 270);
  }

  // Adds a finished hand (and game) to the stats, once.
  function record(g) {
    if (g.counted === g.handNo) return;
    g.counted = g.handNo;
    const t = save.stats, res = g.result;
    if (hearts) {
      t.hands++; t.points += res.add[0];
      if (res.moon === 0) t.moons++; else if (res.moon !== null) t.moonsAgainst++;
      if (g.queen === 0 && res.moon === null) t.queens++;
      if (!res.add[0]) t.clean++;
      t.history.push({ us: res.add[0] });
    } else if (spades) {
      t.hands++;
      const us = res.teams[0];
      if (us.contract) us.set ? t.bidsSet++ : t.bidsMade++;
      for (const n of us.nils.filter(n => n.p === 0)) {
        if (n.blind) n.ok ? t.blindMade++ : t.blindFailed++;
        else n.ok ? t.nilMade++ : t.nilFailed++;
      }
      t.bags += us.bags; if (us.penalty) t.bagPenalties++;
      t.history.push({ us: us.points - us.penalty, them: res.teams[1].points - res.teams[1].penalty });
    } else if (!res.thrownIn) {
      t.hands++;
      const ours = g.maker % 2 === 0;
      if (g.maker === 0 && !res.euchred) t.callsMade++;
      if (g.maker === 0 && g.alone === 0 && res.took === 5) t.aloneSweeps++;
      if (ours && res.took === 5) t.sweeps++;
      if (res.euchred) ours ? t.euchred++ : t.euchres++;
      t.history.push({ us: res.team === 0 ? res.points : 0, them: res.team === 1 ? res.points : 0 });
    }
    t.history = t.history.slice(-60);
    if (g.phase === 'over') {
      const row = t.byLevel[g.opts.level - 1];
      if (g.winner === 0) { row.won++; t.streak++; t.bestStreak = Math.max(t.bestStreak, t.streak); }
      else { row.lost++; t.streak = 0; }
    }
  }

  // ---------- Drawing the table ----------
  function sortHand(hand, trump) {
    const order = { S: 0, H: 1, C: 2, D: 3 };
    const suit = c => euchre ? G.suitOf(c, trump) : c[1];
    const value = c => euchre ? G.power(c, suit(c), trump) : K.RANK[c[0]];
    // Trump first, then colors alternate.
    const list = trump ? [trump].concat({ S: ['H', 'C', 'D'], C: ['H', 'S', 'D'], H: ['S', 'D', 'C'], D: ['S', 'H', 'C'] }[trump]) : null;
    const place = c => list ? list.indexOf(suit(c)) : order[suit(c)];
    return hand.slice().sort((a, b) => place(a) - place(b) || value(b) - value(a));
  }

  function badge(g, p) {
    const parts = [];
    if (hearts) {
      parts.push(`${g.scores[p]} pts`);
      if (g.taken[p] && g.phase !== 'handdone' && g.phase !== 'over') parts.push(`+${g.taken[p]}`);
    } else if (spades) {
      if (g.bids[p] !== null) parts.push(g.bids[p] === 0 ? (g.blind[p] ? 'blind nil' : 'nil') + (g.phase === 'bid' ? '' : ` · ${g.won[p]}`) : `${g.won[p]} of ${g.bids[p]}`);
    } else {
      if (g.said[p]) parts.push(g.said[p]);
      if (g.maker === p) parts.push(`<span class="called">${pip(g.trump)}${g.alone === p ? 'alone' : 'called'}</span>`);
      if (g.won[p]) parts.push(`${g.won[p]} trick${g.won[p] > 1 ? 's' : ''}`);
      if (g.maker !== null && G.sitting(g, p)) parts.push('sitting out');
    }
    return parts.join(' · ');
  }

  function renderSeat(g, p) {
    const el = $('seat' + p), active = g.turn === p && !['trickdone', 'handdone', 'over'].includes(g.phase);
    el.classList.toggle('active', active);
    const backs = p && !(euchre && g.maker !== null && G.sitting(g, p)) ? `<div class="backs">${'<i></i>'.repeat(g.hands[p].length)}</div>` : '';
    const deals = g.dealer === p, partner = p === 2 && !hearts ? '<span class="mate">your partner</span>' : '';
    el.innerHTML = `${euchre && deals ? '<strong class="deals">DEALER</strong>' : ''}<div class="who">${NAMES[p]}${!euchre && spades && deals ? '<em title="dealer">D</em>' : ''}</div>${partner}<small>${badge(g, p) || '&nbsp;'}</small>${backs}`;
  }

  const TO = { 1: 'to the left', 2: 'across', 3: 'to the right' };
  let chosen = [];
  function message(g) {
    if (g.phase === 'pass') return humanTurn(g) ? `Choose 3 cards to pass ${TO[g.passBy]}` : 'Others are choosing';
    if (g.phase === 'blind') return 'You are far behind. Bid blind nil for double points?';
    if (g.phase === 'bid') return humanTurn(g) ? 'How many tricks will you take?' : `${NAMES[g.turn]} is bidding`;
    if (g.phase === 'order') return humanTurn(g) ? (g.dealer === 0 ? 'Pick it up?' : `Order it up to ${NAMES[g.dealer]}?`) : `${NAMES[g.turn]} is deciding`;
    if (g.phase === 'call') return humanTurn(g) ? (G.mustCall(g) ? 'Stick the dealer: name trump' : 'Name trump, or pass') : `${NAMES[g.turn]} is deciding`;
    if (g.phase === 'discard') return humanTurn(g) ? 'Tap a card to discard' : 'Dealer is discarding';
    if (g.phase === 'trickdone') return g.turn === 0 ? 'You take it' : `${NAMES[g.turn]} takes it`;
    return humanTurn(g) && !g.trick.length ? 'Your lead' : '';
  }

  const button = (text, data, primary) => `<button class="btn${primary ? ' primary' : ''}" ${data}>${text}</button>`;
  function choices(g) {
    if (!humanTurn(g)) return '';
    if (g.phase === 'pass') return button(`Pass ${chosen.length} of 3`, `data-give="1" ${chosen.length === 3 ? '' : 'disabled'}`, chosen.length === 3);
    if (g.phase === 'blind') return button('Bid blind nil', 'data-blind="1"') + button('Look at my cards', 'data-blind="0"', true);
    if (g.phase === 'bid') return `<div class="bids">${button('Nil', 'data-bid="0"')}${Array.from({ length: 13 }, (_, i) => button(i + 1, `data-bid="${i + 1}"`)).join('')}</div>`;
    if (g.phase === 'order') return button(g.dealer === 0 ? 'Pick it up' : 'Order up', 'data-order="0"', true) + button('Go alone', 'data-order="1"') + button('Pass', 'data-pass="1"');
    if (g.phase === 'call') {
      const suits = K.SUITS.filter(s => s !== G.offered(g));
      return `<label class="alone"><input type="checkbox" id="alone"> Go alone</label><div class="suits">${suits.map(s => `<button class="btn suit" data-call="${s}" aria-label="${SUIT_NAME[s]}">${pip(s)}</button>`).join('')}${G.mustCall(g) ? '' : button('Pass', 'data-pass="1"')}</div>`;
    }
    return '';
  }

  function renderHand(g, deal) {
    const host = $('hand');
    host.textContent = '';
    if (g.phase === 'blind') { host.innerHTML = `<div class="row">${'<div class="card back"></div>'.repeat(7)}</div><div class="row">${'<div class="card back"></div>'.repeat(6)}</div>`; return; }
    const cards = sortHand(g.hands[0], euchre ? g.trump : null);
    const mine = humanTurn(g) && (g.phase === 'play' || g.phase === 'discard');
    const passing = humanTurn(g) && g.phase === 'pass';
    const legal = new Set(mine && g.phase === 'play' ? G.legalCards(g, 0) : cards);
    const top = cards.length > 7 ? Math.ceil(cards.length / 2) : cards.length;
    [cards.slice(0, top), cards.slice(top)].forEach(part => {
      if (!part.length) return;
      const row = document.createElement('div');
      row.className = 'row';
      part.forEach(c => {
        const el = document.createElement('div');
        el.className = 'card' + (mine && !legal.has(c) ? ' no' : '') + (mine && legal.has(c) ? ' yes' : '') + (passing && chosen.includes(c) ? ' picked' : '') + (euchre && g.trump && G.suitOf(c, g.trump) === g.trump ? ' trump' : '');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', label(c));
        el.innerHTML = face(c);
        Kit.ticker(el);
        el.addEventListener('click', () => play(c));
        row.appendChild(el);
      });
      host.appendChild(row);
    });
    if (deal && !Kit.still.matches) host.querySelectorAll('.card').forEach((el, i) => el.animate(
      [{ opacity: 0, transform: 'translateY(-90px) rotate(-12deg)' }, { opacity: 1, transform: 'none' }],
      { duration: 280, delay: i * 45, easing: 'cubic-bezier(.25,1.3,.5,1)', fill: 'backwards' }));
  }

  function play(card) {
    const g = save.game;
    if (busy || !humanTurn(g)) return;
    if (g.phase === 'discard') return act({ type: 'discard', card });
    if (g.phase === 'pass') {
      if (chosen.includes(card)) chosen = chosen.filter(c => c !== card);
      else if (chosen.length < 3) chosen.push(card);
      return render();
    }
    if (g.phase !== 'play') return toast(spades ? 'Bid first' : 'Choose trump first');
    if (!G.legalCards(g, 0).includes(card)) return toast(g.trick.length ? (hearts && g.played.length < 4 ? 'No points on the first trick' : 'You must follow suit')
      : hearts ? (g.played.length ? 'Hearts are not broken yet' : 'The 2 of clubs leads') : 'Spades are not broken yet');
    act({ type: 'play', card });
  }

  let shown = 0;
  function render(deal) {
    const g = save.game;
    if (!g) return;
    placeName = Kit.scene(save.salt, save.scenes);
    $('sub').textContent = placeName;
    $('us').textContent = g.scores[0];
    $('them').textContent = hearts ? Math.min(...g.scores.slice(1)) : g.scores[1];
    if (spades) $('extra').textContent = g.bagCount[0];
    else if (hearts) $('extra').textContent = g.taken[0];
        [0, 1, 2, 3].forEach(p => renderSeat(g, p));
    if (euchre) {
      $('trump').innerHTML = `<span>TRUMP</span>${g.trump ? `<i>${pip(g.trump)}</i><b>${SUIT_NAME[g.trump]}</b>` : '<i>?</i><b>not yet</b>'}`;
      $('trump').classList.toggle('set', !!g.trump);
      $('dealer').innerHTML = `<span>DEALER</span><b>${g.dealer === 0 ? 'You' : NAMES[g.dealer]}</b>`;
    }
    // Only the newest card slides in; the others are already down.
    const fresh = g.trick.length > shown;
    shown = g.trick.length;
    $('trick').innerHTML = g.trick.map((t, i) => `<div class="card at${t.p}${fresh && i === g.trick.length - 1 ? ' fresh' : ''}" aria-label="${NAMES[t.p]}: ${label(t.c)}">${face(t.c)}</div>`).join('') +
      (euchre && (g.phase === 'order') ? `<div class="card up">${face(g.up)}</div>` : '') +
      (euchre && g.phase === 'call' ? '<div class="card back up"></div>' : '');
    $('say').textContent = message(g);
    $('choices').innerHTML = choices(g);
    $('choices').querySelectorAll('button, label').forEach(Kit.ticker);
    renderHand(g, deal);
  }

  $('choices').addEventListener('click', e => {
    const b = e.target.closest('button') || (e.target.classList.contains('ticker') && e.target.parentElement.tagName === 'BUTTON' && e.target.parentElement);
    const g = save.game;
    if (!b || !humanTurn(g)) return;
    const d = b.dataset, alone = !!$('alone')?.checked;
    if (d.blind !== undefined) { act({ type: 'blind', yes: d.blind === '1' }); render(true); }
    else if (d.bid !== undefined) act({ type: 'bid', n: +d.bid });
    else if (d.order !== undefined) act({ type: 'order', alone: d.order === '1' });
    else if (d.call) act({ type: 'call', suit: d.call, alone });
    else if (d.pass) act({ type: 'pass' });
    else if (d.give && chosen.length === 3) {
      const cards = chosen; chosen = [];
      act({ type: 'passcards', cards });
      // The other three choose at once, then the cards change hands.
      while (g.phase === 'pass') G.apply(g, G.choose(g, g.opts.level, Kit.random), Kit.random);
      persist(); render(true); run();
      toast('You received ' + g.received.map(label).join(', '));
    }
  });

  // ---------- Pop-ups ----------
  const signed = n => n > 0 ? '+' + n : String(n);

  function summary() {
    const g = save.game, res = g.result, over = g.phase === 'over';
    let body = '';
    if (hearts) {
      body = `${res.moon === null ? '' : `<p>${NAMES[res.moon]} shot the moon!</p>`}<table><tr><th></th><th>This hand</th><th>Score</th></tr>
        ${NAMES.map((n, p) => `<tr><td>${n}</td><td>${res.add[p]}</td><td><b>${g.scores[p]}</b></td></tr>`).join('')}</table>`;
    } else if (spades) {
      const [a, b] = res.teams;
      const row = (name, x, y) => `<tr><td>${name}</td><td>${x}</td><td>${y}</td></tr>`;
      const nil = t => t.nils.length ? t.nils.map(n => `${NAMES[n.p]} ${n.ok ? 'made' : 'failed'}`).join(', ') : '-';
      body = `<table><tr><th></th><th>Your side</th><th>Them</th></tr>
        ${row('Bid', a.contract, b.contract)}${row('Tricks', a.tricks, b.tricks)}${row('Nil', nil(a), nil(b))}
        ${row('Bags this hand', a.bags, b.bags)}${a.penalty || b.penalty ? row('Ten bags', signed(-a.penalty), signed(-b.penalty)) : ''}
        ${row('Points', signed(a.points - a.penalty), signed(b.points - b.penalty))}${row('<b>Score</b>', `<b>${g.scores[0]}</b>`, `<b>${g.scores[1]}</b>`)}</table>`;
    } else if (res.thrownIn) body = '<p>Everyone passed twice. The cards are dealt again.</p>';
    else {
      const who = res.team === 0 ? 'Your side' : 'Their side';
      body = `<p>${res.euchred ? `Euchred! ${who} scores ${res.points}.` : `${who} took ${res.took} tricks and scores ${res.points}.`}</p>
        <div class="grid two">${stat(g.scores[0], 'your side')}${stat(g.scores[1], 'them')}</div>`;
    }
    const title = over ? (g.winner === 0 ? 'You win!' : hearts ? NAMES[g.winner] + ' wins' : 'They win') : res.thrownIn ? 'Thrown in' : 'Hand over';
    Kit.show(`<h2>${title}</h2>${body}<div class="actions">${over
      ? button('New game', 'data-do="again"', true) + button('See all stats', 'data-do="stats"') + '<a class="btn" href="index.html">Home</a>'
      : button('Deal the next hand', 'data-do="deal"', true)}</div>`, false);
    if (over && g.winner === 0 && !g.cheered) { g.cheered = true; persist(); Kit.confetti(); }
  }

  function statsScreen() {
    const t = save.stats;
    const won = t.byLevel.reduce((n, x) => n + x.won, 0), lost = t.byLevel.reduce((n, x) => n + x.lost, 0);
    const rate = (a, b) => a + b ? Math.round(a / (a + b) * 100) + '%' : '-';
    Kit.show(`<h2>${TITLE} stats</h2>
      <div class="grid">${stat(won, 'games won')}${stat(lost, 'games lost')}${stat(rate(won, lost), 'win rate')}
      ${stat(t.streak, 'win streak')}${stat(t.bestStreak, 'best streak')}${stat(t.hands, 'hands played')}
      ${hearts
        ? `${stat(t.hands ? (t.points / t.hands).toFixed(1) : '-', 'points a hand')}${stat(t.clean, 'hands with none')}${stat(t.tricks, 'tricks taken')}
           ${stat(t.moons, 'moons you shot')}${stat(t.moonsAgainst, 'moons against you')}${stat(t.queens, 'queens eaten')}
           ${stat(t.started, 'games started')}`
        : spades
        ? `${stat(t.bidsMade, 'bids made')}${stat(t.bidsSet, 'times set')}${stat(rate(t.bidsMade, t.bidsSet), 'bids made rate')}
           ${stat(`${t.nilMade}/${t.nilMade + t.nilFailed}`, 'your nils made')}${stat(`${t.blindMade}/${t.blindMade + t.blindFailed}`, 'your blind nils')}${stat(t.tricks, 'tricks your side')}
           ${stat(t.bags, 'bags taken')}${stat(t.bagPenalties, 'bag penalties')}${stat(t.started, 'games started')}`
        : `${stat(t.calls, 'times you called')}${stat(rate(t.callsMade, t.calls - t.callsMade), 'your calls made')}${stat(t.aloneCalls, 'gone alone')}
           ${stat(t.aloneSweeps, 'alone, all 5')}${stat(t.sweeps, 'side took all 5')}${stat(t.tricks, 'tricks your side')}
           ${stat(t.euchres, 'you euchred them')}${stat(t.euchred, 'you got euchred')}${stat(t.started, 'games started')}`}</div>
      <h3>By difficulty</h3><table><tr><th>Level</th><th>Won</th><th>Lost</th><th>Win rate</th></tr>
      ${t.byLevel.map((x, i) => `<tr><td>${LEVELS[i + 1]}</td><td>${x.won}</td><td>${x.lost}</td><td>${rate(x.won, x.lost)}</td></tr>`).join('')}</table>
      <div class="actions">${button('Back to the game', 'data-do="back"', true)}</div>`, false);
  }

  const RULES = hearts
    ? 'Every player for themselves. Each heart taken is 1 point and the queen of spades is 13. Pass 3 cards left, right, across, then keep, in turn. The 2 of clubs leads, and no points fall on the first trick. Take all 26 and everyone else gets 26. The game ends when someone reaches 100. Lowest score wins.'
    : spades
    ? 'You and your partner against two. Spades are always trump. Make your side\'s bid for 10 points a trick; miss it and lose the same. Extra tricks are bags, 1 point each, and every 10 bags cost 100. Nil is worth 100, blind nil 200 (offered when you trail by 100 or more, with no card passing). First to 500 wins; falling to -200 loses.'
    : 'You and your partner against two, with 9 through ace. The jack of trump is highest, then the other jack of the same color. Makers score 1 for three or four tricks, 2 for all five, 4 for all five alone. Stop them taking three and you score 2. First to 10 wins. With the joker on, it is the highest trump, and counts as spades if turned up.';

  function settingsScreen(first) {
    const o = save.settings;
    const pick = (key, options) => `<div class="seg">${options.map(([v, text]) => button(text, `data-do="set" data-arg="${key}:${v}"`, String(o[key]) === String(v))).join('')}</div>`;
    const g = save.game;
    const changed = g && g.phase !== 'over' && (g.opts.level !== o.level || (euchre && (g.opts.stick !== o.stick || g.opts.joker !== o.joker)));
    Kit.show(`<h2>${first ? TITLE : 'Settings'}</h2>
      <h3>Computer players</h3>${pick('level', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']])}
      ${!euchre ? '' : `<h3>If everyone passes</h3>${pick('stick', [[true, 'Stick the dealer'], [false, 'Throw it in']])}<h3>Joker (the Benny)</h3>${pick('joker', [[false, 'Off'], [true, 'On']])}`}
      <h3>Speed</h3>${pick('speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']])}
      <h3>Rules</h3><p>${RULES}</p>
      <div class="actions">${first ? button('Deal', 'data-do="again"', true)
        : button('Back to the game', 'data-do="back"', !changed) + button(changed ? 'Start a new game with these' : 'Start a new game', 'data-do="ask"', changed)}
      ${changed ? '<p>Level and rule changes apply to the next game.</p>' : ''}<a class="btn" href="index.html">Home</a></div>`, false);
    $('panel').dataset.first = first ? '1' : '';
  }

  Kit.onSheet({
    back() { Kit.close(); render(); run(); },
    deal() { chosen = []; Kit.close(); G.apply(save.game, { type: 'deal' }, Kit.random); shown = 0; newHand(); },
    again() { chosen = []; Kit.close(); shown = 0; newGame(); },
    stats: statsScreen,
    set(arg) {
      const [key, v] = arg.split(':');
      save.settings[key] = key === 'level' ? +v : v === 'true' ? true : v === 'false' ? false : v;
      persist();
      settingsScreen($('panel').dataset.first === '1');
    },
    ask() {
      const g = save.game;
      if (!g || g.phase === 'over') return this.again();
      Kit.show(`<h2>Start over?</h2><p>The game in progress will be dropped. It will not count as a win or a loss.</p>
        <div class="actions">${button('Keep playing', 'data-do="back"', true)}${button('Start a new game', 'data-do="again"')}</div>`, false);
    }
  });

  // The bottom buttons get a wrapper so the haptic switch can sit on top.
  document.querySelectorAll('nav button').forEach(b => {
    const wrap = document.createElement('span');
    wrap.className = 'wrap';
    b.replaceWith(wrap);
    wrap.appendChild(b);
    Kit.ticker(wrap);
    wrap.addEventListener('click', e => { if (e.target.classList.contains('ticker')) b.click(); });
  });
  $('settings').onclick = () => { clearTimeout(timer); settingsScreen(false); };
  $('menu').onclick = () => { clearTimeout(timer); statsScreen(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); persist(); } else if (!busy) run(); });

  if (save.game) { render(); run(); }
  else { Kit.scene(save.salt, 1); settingsScreen(true); }
  Kit.offline();
})();
