// Hearts: rules, scoring and the computer players. No screen code.
// Seats go clockwise: 0 you, 1 left, 2 across, 3 right. Everyone plays for themselves; low score wins.
(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' ? require('./cards.js') : root.Cards;
  const { RANK } = K;
  const GOAL = 100;
  const suit = c => c[1];
  const rank = c => RANK[c[0]];
  const next = p => (p + 1) % 4;
  const points = c => c === 'QS' ? 13 : suit(c) === 'H' ? 1 : 0;
  const PASS = [1, 3, 2, 0]; // seats to the giver's left, right, across, then keep
  function best(trick) {
    const led = suit(trick[0].c);
    return trick.reduce((a, b) => suit(b.c) === led && rank(b.c) > rank(a.c) ? b : a);
  }

  function newGame(opts, r) {
    const s = { opts, scores: [0, 0, 0, 0], handNo: 0 };
    deal(s, r);
    return s;
  }
  function deal(s, r) {
    s.handNo++;
    const d = K.shuffle(r, K.deck(2));
    s.hands = [0, 1, 2, 3].map(p => d.slice(p * 13, p * 13 + 13));
    s.passBy = PASS[(s.handNo - 1) % 4];
    s.passing = [null, null, null, null];
    s.trick = []; s.played = []; s.voids = [{}, {}, {}, {}];
    s.taken = [0, 0, 0, 0]; s.queen = null; s.broken = false; s.result = null;
    if (s.passBy) { s.phase = 'pass'; s.turn = 0; } else startPlay(s);
  }
  function startPlay(s) {
    s.phase = 'play';
    s.turn = s.hands.findIndex(h => h.includes('2C'));
  }

  function legalCards(s, p) {
    const hand = s.hands[p], first = s.played.length < 4;
    if (!s.trick.length) {
      if (!s.played.length) return ['2C'];
      if (s.broken) return hand.slice();
      const other = hand.filter(c => suit(c) !== 'H');
      return other.length ? other : hand.slice();
    }
    const follow = hand.filter(c => suit(c) === suit(s.trick[0].c));
    if (follow.length) return follow;
    if (first) { // no points on the first trick, unless there is nothing else
      const clean = hand.filter(c => !points(c));
      if (clean.length) return clean;
    }
    return hand.slice();
  }

  function apply(s, a, r) {
    const p = s.turn;
    if (a.type === 'passcards') {
      if (s.phase !== 'pass' || new Set(a.cards).size !== 3 || !a.cards.every(c => s.hands[p].includes(c))) throw new Error('bad pass');
      s.passing[p] = a.cards.slice();
      if (s.passing.every(Boolean)) {
        s.passing.forEach((cards, from) => {
          s.hands[from] = s.hands[from].filter(c => !cards.includes(c));
          s.hands[(from + s.passBy) % 4].push(...cards);
        });
        s.received = s.passing[(4 - s.passBy) % 4];
        startPlay(s);
      } else s.turn = next(p);
    } else if (a.type === 'play') {
      if (s.phase !== 'play' || !legalCards(s, p).includes(a.card)) throw new Error('illegal card ' + a.card);
      if (s.trick.length && suit(a.card) !== suit(s.trick[0].c)) s.voids[p][suit(s.trick[0].c)] = true;
      s.hands[p].splice(s.hands[p].indexOf(a.card), 1);
      s.trick.push({ p, c: a.card });
      s.played.push(a.card);
      if (suit(a.card) === 'H') s.broken = true;
      if (s.trick.length === 4) { s.phase = 'trickdone'; s.turn = best(s.trick).p; }
      else s.turn = next(p);
    } else if (a.type === 'collect') {
      for (const t of s.trick) { s.taken[p] += points(t.c); if (t.c === 'QS') s.queen = p; }
      s.trick = [];
      if (s.played.length < 52) s.phase = 'play'; else finishHand(s);
    } else if (a.type === 'deal') deal(s, r);
  }

  // Points each player gets. Taking all 26 gives them to everyone else instead.
  function scoreHand(taken) {
    const moon = taken.indexOf(26);
    return { moon: moon < 0 ? null : moon, add: moon < 0 ? taken.slice() : taken.map((_, p) => p === moon ? 0 : 26) };
  }
  function finishHand(s) {
    s.result = scoreHand(s.taken);
    s.result.add.forEach((n, p) => { s.scores[p] += n; });
    const low = Math.min(...s.scores), winners = s.scores.filter(n => n === low).length;
    s.phase = s.scores.some(n => n >= GOAL) && winners === 1 ? 'over' : 'handdone';
    if (s.phase === 'over') s.winner = s.scores.indexOf(low);
  }

  // ---------- Computer players ----------
  // They see only their own cards, what has been played, and what they passed on.
  const low = list => list.reduce((a, b) => rank(b) < rank(a) ? b : a);
  const high = list => list.reduce((a, b) => rank(b) > rank(a) ? b : a);

  function passCards(hand, level, r) {
    if (level === 1) return K.shuffle(r, hand.slice()).slice(0, 3);
    const count = s => hand.filter(c => suit(c) === s).length;
    const danger = c => {
      if (suit(c) === 'S') return rank(c) >= 12 ? (count('S') < 5 ? 40 + rank(c) : 3) : -5; // low spades protect you
      let v = rank(c) + (suit(c) === 'H' ? 2 : 0);
      if (suit(c) !== 'H' && count(suit(c)) <= 3) v += 6; // emptying a suit lets you throw points away
      if (c === '2C') v += 4;
      return v;
    };
    return hand.slice().sort((a, b) => danger(b) - danger(a)).slice(0, 3);
  }

  // A sensible card without looking ahead. Also used to play out imagined deals.
  function rule(s) {
    const p = s.turn, legal = legalCards(s, p);
    if (legal.length === 1) return legal[0];
    const queenOut = !s.played.includes('QS');
    if (!s.trick.length) {
      // Flush out the queen with low spades when it is not yours to worry about.
      const spades = legal.filter(c => suit(c) === 'S' && rank(c) < 12);
      if (queenOut && spades.length && !s.hands[p].includes('QS')) return high(spades);
      const calm = legal.filter(c => c !== 'QS' && !(queenOut && suit(c) === 'S' && rank(c) > 12));
      return low(calm.length ? calm : legal);
    }
    const led = suit(s.trick[0].c), bar = rank(best(s.trick).c);
    if (suit(legal[0]) === led && legal.every(c => suit(c) === led)) {
      if (legal.includes('QS') && bar > 12) return 'QS';
      const under = legal.filter(c => rank(c) < bar && c !== 'QS');
      const hasPoints = s.trick.some(t => points(t.c));
      if (under.length) return high(under);
      const rest = legal.filter(c => c !== 'QS');
      if (!rest.length) return 'QS';
      // Forced over: last to play on a clean trick can safely shed a high card.
      return s.trick.length === 3 && !hasPoints ? high(rest) : s.trick.length === 3 ? high(rest) : low(rest);
    }
    // Cannot follow: throw away the worst card.
    if (legal.includes('QS')) return 'QS';
    const spadeRisk = queenOut ? legal.filter(c => c === 'AS' || c === 'KS') : [];
    if (spadeRisk.length) return high(spadeRisk);
    const hearts = legal.filter(c => suit(c) === 'H');
    return high(hearts.length ? hearts : legal);
  }

  const clone = s => ({ ...s, hands: s.hands.map(h => h.slice()), trick: s.trick.slice(), played: s.played.slice(),
    scores: s.scores.slice(), taken: s.taken.slice(), voids: s.voids.map(v => ({ ...v })) });
  function imagine(s, me, r) {
    let unseen = K.deck(2).filter(c => !s.played.includes(c) && !s.hands[me].includes(c));
    const need = [0, 1, 2, 3].map(p => p === me ? 0 : s.hands[p].length);
    // Cards you passed are known to be with that player.
    const to = (me + s.passBy) % 4;
    const known = s.passBy && s.passing[me] ? s.passing[me].filter(c => unseen.includes(c)) : [];
    unseen = unseen.filter(c => !known.includes(c));
    need[to] -= known.length;
    const dealt = K.dealUnseen(r, unseen, need, s.voids, suit);
    const w = clone(s);
    w.hands = dealt.hands.map((h, p) => p === me ? s.hands[me].slice() : h);
    if (known.length) w.hands[to].push(...known);
    return w;
  }

  function search(s, r, samples) {
    const me = s.turn, legal = legalCards(s, me);
    if (legal.length === 1) return legal[0];
    const first = rule(s), total = legal.map(c => c === first ? samples * .3 : 0);
    for (let n = 0; n < samples; n++) {
      const world = imagine(s, me, r);
      legal.forEach((card, i) => {
        const w = clone(world);
        apply(w, { type: 'play', card });
        while (w.phase === 'play' || w.phase === 'trickdone') apply(w, w.phase === 'trickdone' ? { type: 'collect' } : { type: 'play', card: rule(w) });
        const add = w.result.add;
        // Fewer points for me, more for the others.
        total[i] += (add[0] + add[1] + add[2] + add[3] - add[me]) / 3 - add[me];
      });
    }
    return legal[total.indexOf(Math.max(...total))];
  }

  // What the computer does for the seat whose turn it is.
  function choose(s, level, r) {
    if (s.phase === 'pass') return { type: 'passcards', cards: passCards(s.hands[s.turn], level, r) };
    const legal = legalCards(s, s.turn);
    if (level === 1) return { type: 'play', card: r() < .45 ? legal[Math.floor(r() * legal.length)] : rule(s) };
    return { type: 'play', card: level === 3 ? search(s, r, 60) : rule(s) };
  }

  const api = { newGame, apply, choose, legalCards, scoreHand, points, best, GOAL };
  if (typeof module !== 'undefined') module.exports = api; else root.Hearts = api;
})(this);
