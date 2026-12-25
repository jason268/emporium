// Klondike solitaire: the rules. No screen code.
// A spot is { z: 'waste' }, { z: 'found', i: 0-3 } or { z: 'pile', i: 0-6, n: index of the card }.
(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' ? require('./cards.js') : root.Cards;
  const value = c => c[0] === 'A' ? 1 : K.RANK[c[0]];
  const red = c => c[1] === 'H' || c[1] === 'D';

  function newGame(draw, r) {
    const d = K.shuffle(r, K.deck(2));
    const piles = [0, 1, 2, 3, 4, 5, 6].map(i => ({ down: d.splice(0, i), up: d.splice(0, 1) }));
    return { draw, stock: d, waste: [], found: [[], [], [], []], piles };
  }

  const cardsAt = (s, from) => from.z === 'waste' ? s.waste.slice(-1) : from.z === 'found' ? s.found[from.i].slice(-1) : s.piles[from.i].up.slice(from.n);

  function canPlace(s, cards, to) {
    if (!cards.length) return false;
    const c = cards[0];
    if (to.z === 'found') {
      const f = s.found[to.i], top = f[f.length - 1];
      return cards.length === 1 && (top ? top[1] === c[1] && value(c) === value(top) + 1 : value(c) === 1);
    }
    const p = s.piles[to.i], top = p.up[p.up.length - 1];
    if (!top) return !p.down.length && value(c) === 13;
    return red(c) !== red(top) && value(c) === value(top) - 1;
  }

  // Everywhere the cards at a spot could go, foundation first.
  function targets(s, from) {
    const cards = cardsAt(s, from), out = [];
    if (from.z !== 'found') {
      const i = s.found.findIndex((_, i) => canPlace(s, cards, { z: 'found', i }));
      if (i >= 0) out.push({ z: 'found', i });
    }
    let empty = false;
    s.piles.forEach((p, i) => {
      if (from.z === 'pile' && from.i === i) return;
      if (!canPlace(s, cards, { z: 'pile', i })) return;
      if (!p.up.length) {
        // One empty column is as good as another, and moving a king from one to another does nothing.
        if (empty || (from.z === 'pile' && from.n === 0 && !s.piles[from.i].down.length)) return;
        empty = true;
      }
      out.push({ z: 'pile', i });
    });
    return out;
  }

  function move(s, from, to) {
    const cards = cardsAt(s, from);
    if (!canPlace(s, cards, to)) throw new Error('illegal move');
    if (from.z === 'waste') s.waste.pop();
    else if (from.z === 'found') s.found[from.i].pop();
    else {
      const p = s.piles[from.i];
      p.up.length = from.n;
      if (!p.up.length && p.down.length) p.up.push(p.down.pop());
    }
    if (to.z === 'found') s.found[to.i].push(cards[0]); else s.piles[to.i].up.push(...cards);
  }

  // Turns cards from the stock, or gathers the waste back when the stock is empty.
  function draw(s) {
    if (s.stock.length) for (let n = 0; n < s.draw && s.stock.length; n++) s.waste.push(s.stock.pop());
    else if (s.waste.length) { s.stock = s.waste.reverse(); s.waste = []; }
    else return false;
    return true;
  }

  const won = s => s.found.every(f => f.length === 13);
  // Once nothing is hidden and the stock is used up, the rest plays itself.
  const settled = s => !s.stock.length && s.waste.length <= 1 && s.piles.every(p => !p.down.length);
  function autoStep(s) {
    const spots = [{ z: 'waste' }].concat(s.piles.map((p, i) => ({ z: 'pile', i, n: p.up.length - 1 })));
    for (const from of spots) {
      if (from.z === 'pile' && from.n < 0) continue;
      const to = targets(s, from)[0];
      if (to && to.z === 'found') return { from, to };
    }
    return null;
  }

  // A move worth suggesting: one that gets somewhere.
  function hint(s) {
    const spots = [];
    s.piles.forEach((p, i) => { if (p.up.length) spots.push({ z: 'pile', i, n: p.up.length - 1 }); });
    spots.push({ z: 'waste' });
    for (const from of spots) {
      const to = targets(s, from).find(t => t.z === 'found');
      if (to) return { from, to };
    }
    // Uncover a hidden card or empty a column.
    const deepest = s.piles.map((p, i) => ({ p, i })).filter(x => x.p.up.length).sort((a, b) => b.p.down.length - a.p.down.length);
    for (const { p, i } of deepest) {
      const from = { z: 'pile', i, n: 0 };
      const to = targets(s, from).find(t => t.z === 'pile');
      if (to && (p.down.length || s.piles[to.i].up.length)) return { from, to };
    }
    if (s.waste.length) {
      const to = targets(s, { z: 'waste' })[0];
      if (to) return { from: { z: 'waste' }, to };
    }
    return s.stock.length || s.waste.length ? { draw: true } : null;
  }

  const api = { newGame, cardsAt, canPlace, targets, move, draw, won, settled, autoStep, hint };
  if (typeof module !== 'undefined') module.exports = api; else root.Klondike = api;
})(this);
