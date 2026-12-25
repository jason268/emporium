// Card pictures, drawn in code.
(function (root) {
  'use strict';
  // Suits are drawn, so no phone swaps in an emoji.
  const PIP = {
    S: 'M12 2C9 7 3 9.500 3 14.500a4.700 4.700 0 0 0 8 3.200C10.800 19.800 10 21 8.500 22h7c-1.500-1-2.300-2.200-2.500-4.300a4.700 4.700 0 0 0 8-3.200C21 9.500 15 7 12 2z',
    H: 'M12 21C9 17 2.500 13.500 2.500 8.200A4.900 4.900 0 0 1 12 6.300a4.900 4.900 0 0 1 9.500 1.900C21.500 13.500 15 17 12 21z',
    D: 'M12 2 20 12 12 22 4 12z',
    C: 'M12 2.500a4.500 4.500 0 0 1 3.600 7.200a4.500 4.500 0 1 1-2.500 8c.2 2 1 3.300 2.400 4.300h-7c1.400-1 2.200-2.300 2.400-4.300a4.500 4.500 0 1 1-2.500-8A4.500 4.500 0 0 1 12 2.500z'
  };
  const SUIT_NAME = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
  const RANK_NAME = { T: '10', J: 'jack', Q: 'queen', K: 'king', A: 'ace' };
  const color = s => s === 'H' || s === 'D' ? '#c8243a' : '#161b26';
  const pip = s => `<svg class="pip" viewBox="0 0 24 24" aria-hidden="true"><path d="${PIP[s]}" fill="${color(s)}"/></svg>`;
  const label = c => c === 'JK' ? 'joker' : (RANK_NAME[c[0]] || c[0]) + ' of ' + SUIT_NAME[c[1]];
  function face(c) {
    if (c === 'JK') return '<span class="corner" style="color:#8a3ea8"><b>★</b></span><span class="mid joke">JOKER</span>';
    const r = c[0] === 'T' ? '10' : c[0], s = c[1];
    const crown = 'JQK'.includes(c[0]) ? '<svg class="crown" viewBox="0 0 24 14" aria-hidden="true"><path d="M2 13 1 3l6 5 5-7 5 7 6-5-1 10z" fill="#d9a520"/></svg>' : '';
    return `<span class="corner" style="color:${color(s)}"><b>${r}</b>${pip(s)}</span>${crown}<span class="mid">${pip(s)}</span>`;
  }
  root.Faces = { face, pip, label, SUIT_NAME };
})(this);
