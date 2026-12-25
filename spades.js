// Spades: rules, scoring and the computer players. No screen code.
// Seats go clockwise: 0 you, 1 left, 2 partner, 3 right. Teams are seats 0+2 and 1+3.
(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' ? require('./cards.js') : root.Cards;
  const { RANK } = K;
  const GOAL = 500, FLOOR = -200, BLIND_GAP = 100;
  const suit = c => c[1];
  const rank = c => RANK[c[0]];
  const next = p => (p + 1) % 4;
  const power = (c, led) => suit(c) === 'S' ? 100 + rank(c) : suit(c) === led ? rank(c) : 0;
  function best(trick) {
    const led = suit(trick[0].c);
    return trick.reduce((a, b) => power(b.c, led) > power(a.c, led) ? b : a);
  }

  function newGame(opts, r) {
    const s = { opts, scores: [0, 0], bagCount: [0, 0], dealer: Math.floor(r() * 4), handNo: 0 };
    deal(s, r);
    return s;
  }

  function deal(s, r) {
    if (s.handNo) s.dealer = next(s.dealer);
    s.handNo++;
    const d = K.shuffle(r, K.deck(2));
    s.hands = [0, 1, 2, 3].map(p => d.slice(p * 13, p * 13 + 13));
    s.bids = [null, null, null, null];
    s.blind = [false, false, false, false];
    s.won = [0, 0, 0, 0];
    s.trick = []; s.played = []; s.voids = [{}, {}, {}, {}];
    s.broken = false; s.result = null; s.tookIt = null;
    s.turn = next(s.dealer);
    // You may bid blind nil only when your side is far enough behind, before seeing your cards.
    s.phase = s.scores[1] - s.scores[0] >= BLIND_GAP ? 'blind' : 'bid';
    if (s.phase === 'blind') s.turn = 0;
  }

  function legalCards(s, p) {
    const hand = s.hands[p];
    if (s.trick.length) {
      const follow = hand.filter(c => suit(c) === suit(s.trick[0].c));
      return follow.length ? follow : hand.slice();
    }
    if (s.broken) return hand.slice();
    const plain = hand.filter(c => suit(c) !== 'S');
    return plain.length ? plain : hand.slice();
  }

  function startBidding(s) {
    s.phase = 'bid';
    s.turn = next(s.dealer);
    while (s.bids[s.turn] !== null) s.turn = next(s.turn);
  }

  function apply(s, a, r) {
    const p = s.turn;
    if (a.type === 'blind') { // your yes or no, before looking
      if (a.yes) { s.bids[0] = 0; s.blind[0] = true; }
      startBidding(s);
    } else if (a.type === 'bid') {
      s.bids[p] = a.n;
      if (a.blind) s.blind[p] = true;
      if (s.bids.every(b => b !== null)) { s.phase = 'play'; s.turn = next(s.dealer); }
      else { do s.turn = next(s.turn); while (s.bids[s.turn] !== null); }
    } else if (a.type === 'play') {
      if (s.phase !== 'play' || !legalCards(s, p).includes(a.card)) throw new Error('illegal card ' + a.card);
      if (s.trick.length && suit(a.card) !== suit(s.trick[0].c)) s.voids[p][suit(s.trick[0].c)] = true;
      s.hands[p].splice(s.hands[p].indexOf(a.card), 1);
      s.trick.push({ p, c: a.card });
      s.played.push(a.card);
      if (suit(a.card) === 'S') s.broken = true;
      if (s.trick.length === 4) { s.phase = 'trickdone'; s.turn = best(s.trick).p; }
      else s.turn = next(p);
    } else if (a.type === 'collect') {
      s.won[s.turn]++;
      s.trick = [];
      if (s.hands[0].length) s.phase = 'play'; else finishHand(s);
    } else if (a.type === 'deal') deal(s, r);
  }

  // Points for one team for a finished hand.
  function teamScore(s, t) {
    const seats = [t, t + 2];
    let points = 0, contract = 0, made = 0, loose = 0;
    const nils = [];
    for (const p of seats) {
      if (s.bids[p] === 0) {
        const value = s.blind[p] ? 200 : 100, ok = s.won[p] === 0;
        points += ok ? value : -value;
        loose += s.won[p];
        nils.push({ p, ok, blind: s.blind[p] });
      } else { contract += s.bids[p]; made += s.won[p]; }
    }
    let bags, set = false;
    if (!contract) bags = made + loose;
    else if (made >= contract) { points += 10 * contract; bags = made - contract + loose; }
    else { points -= 10 * contract; bags = loose; set = true; }
    points += bags;
    return { contract, tricks: made + loose, bags, set, nils, points };
  }

  function finishHand(s) {
    const teams = [0, 1].map(t => {
      const res = teamScore(s, t);
      s.bagCount[t] += res.bags;
      res.penalty = 0;
      while (s.bagCount[t] >= 10) { s.bagCount[t] -= 10; res.penalty += 100; }
      s.scores[t] += res.points - res.penalty;
      return res;
    });
    s.result = { teams };
    const [us, them] = s.scores;
    const ended = (us >= GOAL || them >= GOAL || us <= FLOOR || them <= FLOOR) && us !== them;
    s.phase = ended ? 'over' : 'handdone';
    if (ended) s.winner = us > them ? 0 : 1;
  }

  // ---------- Computer players ----------
  // They see only their own cards and what has happened on the table.

  // Is this card the highest of its suit still unplayed?
  const isBoss = (s, c) => {
    for (const k in RANK) if (RANK[k] > rank(c) && !s.played.includes(k + suit(c))) {
      if (!s.hands[s.turn].includes(k + suit(c))) return false;
    }
    return true;
  };
  const low = list => list.reduce((a, b) => weight(b) < weight(a) ? b : a);
  const high = list => list.reduce((a, b) => weight(b) > weight(a) ? b : a);
  const weight = c => rank(c) + (suit(c) === 'S' ? 20 : 0);

  function goal(s, p) {
    if (s.bids[p] === 0 && s.won[p] === 0) return 'duck';
    const mate = (p + 2) % 4;
    if (s.bids[mate] === 0 && s.won[mate] === 0) return 'cover';
    const need = s.bids[p] + s.bids[mate] - (s.bids[p] ? s.won[p] : 0) - (s.bids[mate] ? s.won[mate] : 0);
    if (need > 0) return 'take';
    // Contract made: avoid bags, unless there is still a chance to set the other side or their nil.
    const theirs = [next(p), (p + 3) % 4];
    if (theirs.some(q => s.bids[q] === 0 && s.won[q] === 0)) return 'duck';
    const theirNeed = theirs.reduce((n, q) => n + (s.bids[q] ? s.bids[q] - s.won[q] : 0), 0);
    const left = s.hands[p].length;
    return theirNeed > 0 && theirNeed >= left - 1 ? 'take' : 'duck';
  }

  // A sensible card without looking ahead. Also used to play out imagined deals.
  function rule(s, smart) {
    const p = s.turn, legal = legalCards(s, p), want = goal(s, p);
    if (legal.length === 1) return legal[0];
    const mate = (p + 2) % 4;
    if (!s.trick.length) {
      if (want === 'duck') return low(legal);
      const sure = legal.filter(c => smart ? isBoss(s, c) : rank(c) === 14);
      const side = sure.filter(c => suit(c) !== 'S');
      if (side.length) return side[0];
      if (want === 'cover') return high(legal);
      if (sure.length) return sure[0];
      const plain = legal.filter(c => suit(c) !== 'S');
      return low(plain.length ? plain : legal);
    }
    const led = suit(s.trick[0].c), top = best(s.trick), bar = power(top.c, led);
    const winners = legal.filter(c => power(c, led) > bar), losers = legal.filter(c => power(c, led) <= bar);
    if (want === 'duck') return losers.length ? high(losers) : (s.trick.length === 3 ? high(winners) : low(winners));
    if (want === 'cover') {
      const nilWinning = top.p === mate;
      if (winners.length && (nilWinning || s.trick.every(t => t.p !== mate))) return s.trick.length === 3 ? low(winners) : high(winners);
      return low(legal);
    }
    const partnerHas = top.p === mate && (s.trick.length === 3 || (smart && isBoss(s, top.c)) || rank(top.c) >= 13);
    if (partnerHas || !winners.length) return low(legal);
    if (s.trick.length === 3) return low(winners);
    // With players still to come, use a card that is hard to beat.
    const firm = winners.filter(c => smart && isBoss(s, c));
    return firm.length ? low(firm) : suit(winners[0]) === led && led !== 'S' ? high(winners) : low(winners);
  }

  // Copies the game with a guess at the hidden cards that fits what is public.
  function imagine(s, me, r) {
    const all = K.deck(2);
    const unseen = all.filter(c => !s.played.includes(c) && !s.hands[me].includes(c));
    const need = [0, 1, 2, 3].map(p => p === me ? 0 : s.hands[p].length);
    const dealt = K.dealUnseen(r, unseen, need, s.voids, suit);
    return {
      ...s, hands: dealt.hands.map((h, p) => p === me ? s.hands[me].slice() : h),
      bids: s.bids.slice(), won: s.won.slice(), trick: s.trick.slice(), played: s.played.slice(),
      scores: s.scores.slice(), bagCount: s.bagCount.slice(), voids: s.voids.map(v => ({ ...v }))
    };
  }
  function playOut(s) {
    while (s.phase === 'play' || s.phase === 'trickdone') {
      apply(s, s.phase === 'trickdone' ? { type: 'collect' } : { type: 'play', card: rule(s, true) });
    }
  }
  // How good a finished hand is for one team.
  function value(s, t) {
    const worth = i => {
      const res = teamScore(s, i);
      // A bag costs more than its 1 point, because ten of them lose 100.
      return res.points - res.bags * 9;
    };
    return worth(t) - worth(1 - t);
  }

  function search(s, r, samples) {
    const me = s.turn, legal = legalCards(s, me);
    if (legal.length === 1) return legal[0];
    const first = rule(s, true), total = legal.map(c => c === first ? samples * 1.5 : 0); // ties go to the sensible card
    for (let n = 0; n < samples; n++) {
      const world = imagine(s, me, r);
      legal.forEach((card, i) => {
        const w = { ...world, hands: world.hands.map(h => h.slice()), trick: world.trick.slice(), played: world.played.slice(),
          won: world.won.slice(), scores: world.scores.slice(), bagCount: world.bagCount.slice(), voids: world.voids.map(v => ({ ...v })) };
        apply(w, { type: 'play', card });
        playOut(w);
        total[i] += value(w, me % 2);
      });
    }
    return legal[total.indexOf(Math.max(...total))];
  }

  // Rough count of likely tricks.
  function count(hand) {
    let n = 0;
    for (const s of K.SUITS) {
      const cards = hand.filter(c => suit(c) === s), has = k => cards.includes(k + s);
      if (s === 'S') {
        if (has('A')) n += 1;
        if (has('K') && cards.length >= 2) n += 1;
        if (has('Q') && cards.length >= 3) n += .8;
        n += Math.max(0, cards.length - 3) * .9;
      } else {
        if (has('A')) n += .95;
        if (has('K') && cards.length >= 2 && cards.length <= 5) n += .65;
        if (has('Q') && cards.length >= 3 && cards.length <= 4) n += .2;
        const trumps = hand.filter(c => suit(c) === 'S').length;
        if (cards.length <= 1 && trumps >= 2 && trumps <= 4) n += cards.length ? .4 : .8;
      }
    }
    return n;
  }
  // Could this hand plausibly take no tricks at all?
  function nilShape(hand) {
    const spades = hand.filter(c => suit(c) === 'S');
    if (spades.length > 4 || spades.some(c => rank(c) >= 12)) return false;
    return K.SUITS.every(s => {
      const cards = hand.filter(c => suit(c) === s).map(rank).sort((a, b) => a - b);
      return !cards.length || (cards[0] <= 6 && cards.filter(v => v >= 13).length === 0) || cards.length >= 5;
    });
  }

  // Imagines the hand being played with this bid, to see how it tends to go.
  function trial(s, me, r, bid, samples) {
    let tricks = 0, clean = 0;
    for (let n = 0; n < samples; n++) {
      const w = imagine(s, me, r);
      for (let p = 0; p < 4; p++) if (w.bids[p] === null) w.bids[p] = Math.max(1, Math.round(count(w.hands[p])));
      w.bids[me] = bid;
      w.phase = 'play'; w.turn = next(w.dealer);
      playOut(w);
      tricks += w.won[me]; if (!w.won[me]) clean++;
    }
    return { tricks: tricks / samples, clean: clean / samples };
  }

  function chooseBid(s, level, r) {
    const p = s.turn, hand = s.hands[p], mate = (p + 2) % 4, t = p % 2;
    const behind = s.scores[1 - t] - s.scores[t];
    if (level > 1 && behind >= 300 && s.bids[mate] !== 0 && r() < .25) return { type: 'bid', n: 0, blind: true }; // chosen unseen
    const rough = count(hand);
    if (level === 1) return { type: 'bid', n: Math.max(1, Math.min(8, Math.round(rough + (r() * 3 - 1.5)))) };
    if (s.bids[mate] !== 0 && nilShape(hand) && rough < 2) {
      if (level === 2 ? rough < 1.2 : trial(s, p, r, 0, 60).clean > .62) return { type: 'bid', n: 0 };
    }
    let n = Math.round(rough - .2);
    if (level === 3) n = Math.round((rough + trial(s, p, r, Math.max(1, Math.round(rough)), 80).tricks) / 2 - .2);
    return { type: 'bid', n: Math.max(1, Math.min(13 - (s.bids[mate] || 0), n)) };
  }

  // What the computer does for the seat whose turn it is.
  function choose(s, level, r) {
    if (s.phase === 'bid') return chooseBid(s, level, r);
    const legal = legalCards(s, s.turn);
    if (level === 1) return { type: 'play', card: r() < .35 ? legal[Math.floor(r() * legal.length)] : rule(s, false) };
    return { type: 'play', card: level === 3 ? search(s, r, 40) : rule(s, true) };
  }

  const api = { newGame, apply, choose, legalCards, teamScore, best, GOAL, FLOOR, BLIND_GAP };
  if (typeof module !== 'undefined') module.exports = api; else root.Spades = api;
})(this);
