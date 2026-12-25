// Cards and the things every card game here shares.
// A card is a rank and a suit, such as "AS" or "TH". "JK" is the joker.
(function (root) {
  'use strict';
  const SUITS = ['S', 'H', 'C', 'D'];
  const RANK = { 9: 9, T: 10, J: 11, Q: 12, K: 13, A: 14 };
  for (let n = 2; n <= 8; n++) RANK[n] = n;

  function shuffle(r, list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  const deck = lowest => SUITS.flatMap(s => Object.keys(RANK).filter(k => RANK[k] >= lowest).map(k => k + s));

  // Deals the cards a player cannot see among the others, respecting what is
  // publicly known: how many each holds, and suits they have shown they lack.
  function dealUnseen(r, unseen, need, voids, suitOf) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const pool = shuffle(r, unseen.slice()), hands = need.map(() => []);
      const strict = attempt < 29;
      // Players with the most missing suits are served first.
      const order = need.map((_, p) => p).sort((a, b) => Object.keys(voids[b] || {}).length - Object.keys(voids[a] || {}).length);
      let ok = true;
      for (const p of order) {
        for (let i = pool.length - 1; i >= 0 && hands[p].length < need[p]; i--) {
          if (!strict || !voids[p] || !voids[p][suitOf(pool[i])]) hands[p].push(pool.splice(i, 1)[0]);
        }
        if (hands[p].length < need[p]) { ok = false; break; }
      }
      if (ok) return { hands, rest: pool };
    }
  }

  const api = { SUITS, RANK, shuffle, deck, dealUnseen };
  if (typeof module !== 'undefined') module.exports = api; else root.Cards = api;
})(this);
