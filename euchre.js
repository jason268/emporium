// Euchre: rules, scoring and the computer players. No screen code.
// Seats go clockwise: 0 you, 1 left, 2 partner, 3 right. Teams are seats 0+2 and 1+3.
(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' ? require('./cards.js') : root.Cards;
  const { RANK, SUITS } = K;
  const GOAL = 10;
  const SAME_COLOR = { S: 'C', C: 'S', H: 'D', D: 'H' };
  const next = p => (p + 1) % 4;
  const rank = c => RANK[c[0]];
  // The jack of the other suit of the same color counts as a trump. So does the joker.
  const suitOf = (c, trump) => c === 'JK' ? trump || 'S' : trump && c[0] === 'J' && c[1] === SAME_COLOR[trump] ? trump : c[1];
  function power(c, led, trump) {
    if (c === 'JK') return 200;
    if (c === 'J' + trump) return 190;
    if (c[0] === 'J' && c[1] === SAME_COLOR[trump]) return 180;
    const s = suitOf(c, trump);
    return s === trump ? 100 + rank(c) : s === led ? rank(c) : 0;
  }
  function best(trick, trump) {
    const led = suitOf(trick[0].c, trump);
    return trick.reduce((a, b) => power(b.c, led, trump) > power(a.c, led, trump) ? b : a);
  }
  const pack = opts => K.deck(9).concat(opts.joker ? ['JK'] : []);
  const sitting = (s, p) => s.alone !== null && p === (s.alone + 2) % 4;
  const after = (s, p) => { let q = next(p); if (sitting(s, q)) q = next(q); return q; };

  function newGame(opts, r) {
    const s = { opts, scores: [0, 0], dealer: Math.floor(r() * 4), handNo: 0 };
    deal(s, r);
    return s;
  }
  function deal(s, r) {
    if (s.handNo) s.dealer = next(s.dealer);
    s.handNo++;
    const d = K.shuffle(r, pack(s.opts));
    s.hands = [0, 1, 2, 3].map(p => d.slice(p * 5, p * 5 + 5));
    s.up = d[20];
    s.phase = 'order'; s.turn = next(s.dealer);
    s.trump = null; s.maker = null; s.alone = null; s.discard = null; s.pickedUp = false;
    s.trick = []; s.played = []; s.voids = [{}, {}, {}, {}]; s.won = [0, 0, 0, 0];
    s.said = [null, null, null, null];
    s.result = null;
  }

  // The suit offered by the turned-up card. A turned-up joker counts as spades.
  const offered = s => suitOf(s.up, null);
  function legalCards(s, p) {
    const hand = s.hands[p];
    if (!s.trick.length) return hand.slice();
    const led = suitOf(s.trick[0].c, s.trump);
    const follow = hand.filter(c => suitOf(c, s.trump) === led);
    return follow.length ? follow : hand.slice();
  }
  const mustCall = s => s.phase === 'call' && s.opts.stick && s.turn === s.dealer;

  function startPlay(s) { s.phase = 'play'; s.turn = after(s, s.dealer); }

  function apply(s, a, r) {
    const p = s.turn;
    if (a.type === 'pass') {
      s.said[p] = 'Pass';
      if (s.phase === 'order') {
        if (p === s.dealer) { s.phase = 'call'; s.said = [null, null, null, null]; }
        s.turn = next(p);
      } else if (p === s.dealer) {
        if (s.opts.stick) throw new Error('dealer must call');
        s.result = { thrownIn: true }; s.phase = 'handdone';
      } else s.turn = next(p);
    } else if (a.type === 'order' || a.type === 'call') {
      s.trump = a.type === 'order' ? offered(s) : a.suit;
      if (a.type === 'call' && s.trump === offered(s)) throw new Error('that suit was turned down');
      s.maker = p;
      s.alone = a.alone ? p : null;
      s.said = [null, null, null, null];
      // The dealer takes the turned-up card, unless the dealer is sitting out.
      if (a.type === 'order' && !sitting(s, s.dealer)) {
        s.hands[s.dealer].push(s.up);
        s.pickedUp = true;
        s.phase = 'discard'; s.turn = s.dealer;
      } else startPlay(s);
    } else if (a.type === 'discard') {
      s.discard = a.card;
      s.hands[p].splice(s.hands[p].indexOf(a.card), 1);
      startPlay(s);
    } else if (a.type === 'play') {
      if (s.phase !== 'play' || !legalCards(s, p).includes(a.card)) throw new Error('illegal card ' + a.card);
      if (s.trick.length) {
        const led = suitOf(s.trick[0].c, s.trump);
        if (suitOf(a.card, s.trump) !== led) s.voids[p][led] = true;
      }
      s.hands[p].splice(s.hands[p].indexOf(a.card), 1);
      s.trick.push({ p, c: a.card });
      s.played.push(a.card);
      if (s.trick.length === (s.alone === null ? 4 : 3)) { s.phase = 'trickdone'; s.turn = best(s.trick, s.trump).p; }
      else s.turn = after(s, p);
    } else if (a.type === 'collect') {
      s.won[s.turn]++;
      s.trick = [];
      if (s.won.reduce((x, y) => x + y) < 5) s.phase = 'play'; else finishHand(s);
    } else if (a.type === 'deal') deal(s, r);
  }

  // Who scores, and how much.
  function outcome(s) {
    const team = s.maker % 2, took = s.won[team] + s.won[team + 2];
    if (took < 3) return { team: 1 - team, points: 2, took, euchred: true };
    return { team, points: took === 5 ? (s.alone === null ? 2 : 4) : 1, took, euchred: false };
  }
  function finishHand(s) {
    s.result = outcome(s);
    s.scores[s.result.team] += s.result.points;
    s.phase = s.scores[s.result.team] >= GOAL ? 'over' : 'handdone';
    if (s.phase === 'over') s.winner = s.result.team;
  }

  // ---------- Computer players ----------
  // They see only their own cards and what has happened on the table.
  const strength = (c, trump) => power(c, suitOf(c, trump), trump);
  const lowest = (list, trump) => list.reduce((a, b) => strength(b, trump) < strength(a, trump) ? b : a);
  const highest = (list, trump) => list.reduce((a, b) => strength(b, trump) > strength(a, trump) ? b : a);

  // A sensible card without looking ahead. Also used to play out imagined deals.
  function rule(s) {
    const p = s.turn, legal = legalCards(s, p), trump = s.trump, mate = (p + 2) % 4;
    if (legal.length === 1) return legal[0];
    if (!s.trick.length) {
      const trumps = legal.filter(c => suitOf(c, trump) === trump);
      if (s.maker % 2 === p % 2 && trumps.length && (trumps.length >= 2 || s.maker === p) && strength(highest(trumps, trump), trump) >= 180) return highest(trumps, trump);
      const aces = legal.filter(c => c[0] === 'A' && suitOf(c, trump) !== trump);
      if (aces.length) return aces[0];
      const plain = legal.filter(c => suitOf(c, trump) !== trump);
      return plain.length ? lowest(plain, trump) : highest(trumps, trump);
    }
    const led = suitOf(s.trick[0].c, trump), top = best(s.trick, trump), bar = power(top.c, led, trump);
    const winners = legal.filter(c => power(c, led, trump) > bar);
    const last = s.trick.length === (s.alone === null ? 3 : 2);
    if (top.p === mate && (last || strength(top.c, trump) >= 112)) return lowest(legal, trump);
    if (!winners.length) return lowest(legal, trump);
    return last ? lowest(winners, trump) : highest(winners, trump);
  }

  const clone = s => ({ ...s, hands: s.hands.map(h => h.slice()), trick: s.trick.slice(), played: s.played.slice(),
    won: s.won.slice(), scores: s.scores.slice(), said: s.said.slice(), voids: s.voids.map(v => ({ ...v })) });

  // A guess at the hidden cards that fits what is public.
  function imagine(s, me, r) {
    let unseen = pack(s.opts).filter(c => !s.played.includes(c) && !s.hands[me].includes(c));
    const need = [0, 1, 2, 3].map(p => p === me ? 0 : s.hands[p].length);
    const upKnown = s.pickedUp && me !== s.dealer && !s.played.includes(s.up);
    // The turned-up card is in the dealer's hand if taken, or out of play if turned down.
    unseen = unseen.filter(c => c !== s.up && !(me === s.dealer && c === s.discard));
    if (upKnown) need[s.dealer]--;
    const dealt = K.dealUnseen(r, unseen, need, s.voids, c => suitOf(c, s.trump));
    const w = clone(s);
    w.hands = dealt.hands.map((h, p) => p === me ? s.hands[me].slice() : h);
    if (upKnown) w.hands[s.dealer].push(s.up);
    return w;
  }
  function playOut(s) {
    while (s.phase === 'discard' || s.phase === 'play' || s.phase === 'trickdone') {
      if (s.phase === 'discard') apply(s, { type: 'discard', card: pickDiscard(s.hands[s.turn], s.trump) });
      else apply(s, s.phase === 'trickdone' ? { type: 'collect' } : { type: 'play', card: rule(s) });
    }
  }
  // Points this finished hand gives a team (negative if the other side scores).
  const gain = (s, t) => (s.result.team === t ? 1 : -1) * s.result.points;

  function pickDiscard(hand, trump) {
    const plain = hand.filter(c => suitOf(c, trump) !== trump);
    if (!plain.length) return lowest(hand, trump);
    // Prefer emptying a suit, so it can be trumped later. Keep aces.
    const cost = c => rank(c) + (c[0] === 'A' ? 20 : 0) + (plain.filter(d => d[1] === c[1]).length === 1 ? -4 : 0);
    return plain.reduce((a, b) => cost(b) < cost(a) ? b : a);
  }

  function handScore(hand, trump) {
    let score = 0;
    for (const c of hand) {
      const v = power(c, null, trump);
      if (v >= 180) score += v === 200 ? 3.4 : v === 190 ? 3 : 2.6;
      else if (suitOf(c, trump) === trump) score += c[0] === 'A' ? 2 : c[0] === 'K' ? 1.6 : 1.1;
      else if (c[0] === 'A') score += 1;
    }
    score += Math.max(0, 3 - new Set(hand.map(c => suitOf(c, trump))).size) * .7;
    return score;
  }

  // Average points expected from calling a suit, over many imagined deals.
  function trial(s, me, r, action, samples) {
    let total = 0;
    for (let n = 0; n < samples; n++) {
      const w = imagine(s, me, r);
      apply(w, action);
      playOut(w);
      total += gain(w, me % 2);
    }
    return total / samples;
  }

  function chooseTrump(s, level, r) {
    const p = s.turn, forced = mustCall(s);
    const options = s.phase === 'order' ? [offered(s)] : SUITS.filter(x => x !== offered(s));
    const make = (suit, alone) => s.phase === 'order' ? { type: 'order', alone } : { type: 'call', suit, alone };
    if (level < 3) {
      const scored = options.map(suit => {
        let hand = s.hands[p];
        if (s.phase === 'order' && p === s.dealer) hand = hand.concat(s.up).filter((c, _, all) => c !== pickDiscard(all, suit));
        let score = handScore(hand, suit);
        // Ordering up gives the dealer a trump.
        if (s.phase === 'order' && p !== s.dealer) score += p % 2 === s.dealer % 2 ? 1 : -1;
        if (level === 1) score += r() * 4 - 2;
        return { suit, score };
      }).sort((a, b) => b.score - a.score)[0];
      if (scored.score >= (level === 1 ? 6 : 6.8) || forced) return make(scored.suit, level > 1 && scored.score >= 10.2);
      return { type: 'pass' };
    }
    let pick = null;
    for (const suit of options) {
      const together = trial(s, p, r, make(suit, false), 120);
      const alone = handScore(s.hands[p], suit) >= 7 ? trial(s, p, r, make(suit, true), 120) : -9;
      const value = Math.max(together, alone);
      if (!pick || value > pick.value) pick = { suit, value, alone: alone > together + .15 };
    }
    // Calling risks being euchred, so only do it when the odds are good.
    return forced || pick.value > (s.phase === 'order' ? .25 : .15) ? make(pick.suit, pick.alone) : { type: 'pass' };
  }

  function search(s, r, samples) {
    const me = s.turn, legal = legalCards(s, me);
    if (legal.length === 1) return legal[0];
    const first = rule(s), total = legal.map(c => c === first ? samples * .02 : 0);
    for (let n = 0; n < samples; n++) {
      const world = imagine(s, me, r);
      legal.forEach((card, i) => {
        const w = clone(world);
        apply(w, { type: 'play', card });
        playOut(w);
        total[i] += gain(w, me % 2);
      });
    }
    return legal[total.indexOf(Math.max(...total))];
  }

  // What the computer does for the seat whose turn it is.
  function choose(s, level, r) {
    if (s.phase === 'order' || s.phase === 'call') return chooseTrump(s, level, r);
    if (s.phase === 'discard') {
      const hand = s.hands[s.turn];
      return { type: 'discard', card: level === 1 && r() < .35 ? hand[Math.floor(r() * hand.length)] : pickDiscard(hand, s.trump) };
    }
    const legal = legalCards(s, s.turn);
    if (level === 1) return { type: 'play', card: r() < .35 ? legal[Math.floor(r() * legal.length)] : rule(s) };
    return { type: 'play', card: level === 3 ? search(s, r, 150) : rule(s) };
  }

  const api = { newGame, apply, choose, legalCards, suitOf, power, best, offered, mustCall, sitting, GOAL };
  if (typeof module !== 'undefined') module.exports = api; else root.Euchre = api;
})(this);
