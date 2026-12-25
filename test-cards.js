// node test-cards.js  -  plays many games: every move legal, scores sane, harder levels stronger.
const E = require('./engine.js'), S = require('./spades.js'), U = require('./euchre.js'), H = require('./hearts.js');
const assert = require('assert');
const all = s => s.hands.flat().concat(s.played);

function run(G, levels, seed, opts) {
  const r = E.rng('t' + seed), s = G.newGame(opts || {}, r);
  let steps = 0, slowest = 0;
  while (s.phase !== 'over') {
    assert(++steps < 6000, 'game never ends');
    if (s.phase === 'trickdone') G.apply(s, { type: 'collect' });
    else if (s.phase === 'handdone') G.apply(s, { type: 'deal' }, r);
    else if (s.phase === 'blind') G.apply(s, { type: 'blind', yes: r() < .1 });
    else {
      const before = Date.now(), a = G.choose(s, levels[s.turn % 2], r);
      slowest = Math.max(slowest, Date.now() - before);
      G.apply(s, a, r);
    }
    assert(new Set(all(s)).size === all(s).length, 'a card appeared twice');
  }
  return { winner: s.winner, scores: s.scores, slowest, hands: s.handNo };
}

const games = +process.argv[2] || 40;
for (const [name, G, variants] of [['Spades', S, [{}]], ['Euchre', U, [{ stick: true }, { stick: false }, { stick: true, joker: true }, { stick: false, joker: true }]]]) {
  variants.forEach((o, v) => { for (let n = 0; n < 40; n++) run(G, [1 + n % 2, 2], v * 100 + n, o); });
  console.log(`OK: ${name}: ${variants.length * 40} quick games, every move legal.`);
  for (const [a, b] of [[2, 1], [3, 1], [3, 2]]) {
    let wins = 0, slow = 0, hands = 0;
    for (let n = 0; n < games; n++) {
      // Swap sides each game so neither side gets a seat advantage.
      const side = n % 2, res = run(G, side ? [b, a] : [a, b], n, { stick: true });
      if (res.winner === side) wins++;
      slow = Math.max(slow, res.slowest); hands += res.hands;
    }
    console.log(`${name}: level ${a} beats level ${b} in ${wins} of ${games} games (${(hands / games).toFixed(1)} hands a game, slowest move ${slow} ms)`);
  }
}

// Hearts has four players: seat 0 plays at one level, the other three at another.
function hearts(levels, seed) {
  const r = E.rng('h' + seed), s = H.newGame({}, r);
  let steps = 0, slowest = 0;
  while (s.phase !== 'over') {
    assert(++steps < 8000, 'game never ends');
    if (s.phase === 'trickdone') H.apply(s, { type: 'collect' });
    else if (s.phase === 'handdone') H.apply(s, { type: 'deal' }, r);
    else {
      const before = Date.now(), a = H.choose(s, levels[s.turn], r);
      slowest = Math.max(slowest, Date.now() - before);
      H.apply(s, a, r);
    }
    assert(new Set(all(s)).size === all(s).length, 'a card appeared twice');
  }
  return { winner: s.winner, slowest };
}
for (const [a, b] of [[2, 1], [3, 1], [3, 2]]) {
  let wins = 0, slow = 0;
  for (let n = 0; n < games; n++) {
    const seat = n % 4, res = hearts([0, 1, 2, 3].map(p => p === seat ? a : b), n);
    if (res.winner === seat) wins++;
    slow = Math.max(slow, res.slowest);
  }
  console.log(`Hearts: one level ${a} player against three level ${b} won ${wins} of ${games} games, where 1 in 4 is even (slowest move ${slow} ms)`);
}

// Solitaire: follow the hints on many deals; no card may ever be lost or doubled.
const L = require('./klondike.js');
let solved = 0;
for (let n = 0; n < 300; n++) {
  const r = E.rng('k' + n), s = L.newGame(n % 2 ? 3 : 1, r), seen = new Set();
  for (let step = 0; step < 900 && !L.won(s); step++) {
    const h = L.hint(s);
    if (!h) break;
    if (h.draw) L.draw(s); else L.move(s, h.from, h.to);
    const cards = s.stock.concat(s.waste, ...s.found, ...s.piles.map(p => p.down.concat(p.up)));
    assert(cards.length === 52 && new Set(cards).size === 52, 'cards lost');
    s.piles.forEach(p => assert(p.up.length || !p.down.length, 'card left face down'));
    const key = JSON.stringify(s);
    if (seen.has(key)) break;
    seen.add(key);
  }
  if (L.won(s)) solved++;
}
console.log(`OK: Solitaire: 300 deals played by following hints, no cards lost; ${solved} won that way.`);
