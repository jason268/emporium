// A background about each Box of Rocks question, drawn from shapes in code. No picture files.
// The screen is 400 wide and 800 tall. The question card covers the upper middle, so each
// subject is drawn in a 200 by 170 box that sits low on the screen (its ground is y = 170).
// The list at the bottom is in question order. A picture shows the subject, never the answer.
(function (root) {
  'use strict';
  const INK = '#2a1a14', W = '#fbf6e8', RED = '#d0463b', GOLD = '#f0c24a', BLUE = '#3f74c9', GREEN = '#3f9e5f', BROWN = '#8a5a2e', GREY = '#9aa3b2', PINK = '#f29bb2', ORANGE = '#f08a3c', NAVY = '#1f3a5f', TAN = '#d8a96a', TEAL = '#2aa6a0', PURPLE = '#8a58b8', BLACK = '#22222a';

  // ---------- Shapes ----------
  const R = (x, y, w, h, f, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" fill="${f}"/>`;
  const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const E = (x, y, rx, ry, f, turn) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`;
  const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 4}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const T = (x, y, size, text, f) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" font-family="Rockwell, Georgia, serif" text-anchor="middle" fill="${f || INK}">${text}</text>`;
  const many = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');
  const eye = (x, y, r) => C(x, y, r || 4, W) + C(x + 1, y, (r || 4) * .6, INK);
  const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  const move = (kind, seconds, inner, delay) => `<g class="m ${kind}" style="animation-duration:${seconds}s;animation-delay:-${delay || 0}s">${inner}</g>`;
  const star = (x, y, r, f) => P(`M${x} ${y - r}l${r * .29} ${r * .65}l${r * .71} ${r * .08}l-${r * .53} ${r * .48}l${r * .15} ${r * .7}l-${r * .62}-${r * .36}l-${r * .62} ${r * .36}l${r * .15}-${r * .7}l-${r * .53}-${r * .48}l${r * .71}-${r * .08}z`, f);

  // ---------- Things used more than once ----------
  const paper = (x, y, w, h, inner) => R(x, y, w, h, W, 4) + many(5, i => L(`M${x + 12} ${y + 20 + i * 16}h${w - 24 - (i % 2) * 18}`, '#b8ab8c', 3)) + (inner || '');
  const person = (x, y, coat, s) => at(x, y, s || 1, C(0, -62, 12, '#eec39a') + P('M-16 0l5-48h22l5 48z', coat));
  const pyramid = (x, w, h) => P(`M${x - w / 2} 170L${x} ${170 - h}L${x + w / 2} 170z`, '#d9a95a') + P(`M${x} ${170 - h}L${x + w / 2} 170H${x + w * .14}z`, '#a8752f');
  const eiffel = P('M100 6l7 62l30 96h-22q-15-34-30 0H63l30-96z', '#6d5340') + R(80, 66, 40, 7, INK) + R(68, 108, 64, 8, INK) + L('M100 8v-8', INK, 3);
  const planet = (x, y, r, f, band) => C(x, y, r, f) + (band ? E(x, y - r * .3, r * .92, r * .12, band) + E(x, y + r * .25, r * .95, r * .16, band) : '') + P(`M${x} ${y - r}a${r} ${r} 0 0 1 0 ${2 * r}a${r * .55} ${r} 0 0 0 0-${2 * r}z`, '#0003');
  const sun = (x, y, r) => C(x, y, r * 1.5, '#ffb23e44') + C(x, y, r, '#ffd23f') + many(10, i => at(x, y, 1, `<g transform="rotate(${i * 36})">${L(`M0 ${-r - 8}v-10`, '#ffd23f', 5)}</g>`));
  const fish = (x, y, s, f) => at(x, y, s, E(0, 0, 26, 15, f) + P('M-22 0l-22-15v30z', f) + eye(13, -3));
  const boat = (hull, sail) => P('M20 130h160l-28 34H48z', hull) + R(97, 40, 6, 90, INK) + P('M103 44l52 70h-52z', sail) + P('M97 56l-42 58h42z', sail);
  const ship = P('M10 120h180l-24 44H36z', BLACK) + R(10, 116, 180, 8, RED) + R(45, 90, 110, 28, W) + many(4, i => R(56 + i * 24, 58, 14, 34, ORANGE) + R(56 + i * 24, 58, 14, 8, INK)) + many(9, i => C(34 + i * 17, 136, 3, GOLD));
  const book = f => R(52, 40, 96, 124, f, 6) + R(60, 40, 6, 124, '#0004') + R(70, 58, 64, 26, W, 3) + L('M76 67h52M76 76h36', INK, 3);
  const flag = (x, y, f, mid) => R(x, y, 4, 170 - y, INK) + P(`M${x + 4} ${y}q18 8 34 0t34 0v36q-18-8-34 0t-34 0z`, f) + (mid || '');
  const dice = (x, y, n) => R(x, y, 62, 62, W, 10) + [[31, 31], [15, 15], [47, 47], [15, 47], [47, 15]].slice(n % 2 ? 0 : 1, n % 2 ? n : n + 1).map(([a, b]) => C(x + a, y + b, 6, INK)).join('');
  const camel = P('M38 130q-4-34 26-40q14-44 36-2q18-40 34 2l14-4l10-40q2-12 18-10l12 10q-4 8-18 6l-6 42q-4 16-24 14l-4 8H62z', TAN) + many(4, i => R([52, 70, 118, 136][i], 112, 8, 56, '#b98a4c', 3)) + eye(172, 46, 3);
  const skyline = f => many(7, i => R(12 + i * 26, 170 - [60, 100, 76, 132, 90, 64, 108][i], 22, [60, 100, 76, 132, 90, 64, 108][i], f) + many(4, k => R(17 + i * 26, 170 - [60, 100, 76, 132, 90, 64, 108][i] + 8 + k * 13, 5, 6, GOLD)));
  const map = inner => R(20, 36, 160, 124, '#e9d3a0', 6) + L('M73 40v116M127 40v116', '#c7a96c', 2) + inner;
  const ruler = R(16, 118, 168, 34, GOLD, 4) + many(17, i => L(`M${24 + i * 9.5} 118v${i % 2 ? 9 : 15}`, INK, 2));
  const clock = (x, y, r) => C(x, y, r, W) + L(`M${x} ${y - r + 8}V${y}l${r * .45} ${r * .2}`, INK, 5) + many(12, i => at(x, y, 1, `<g transform="rotate(${i * 30})">${L(`M0 ${-r + 3}v5`, INK, 3)}</g>`));
  const calendar = big => R(40, 44, 120, 118, W, 8) + R(40, 44, 120, 28, RED, 8) + R(62, 34, 8, 20, INK, 3) + R(130, 34, 8, 20, INK, 3) + T(100, 140, big.length > 2 ? 46 : 62, big);
  const trophy = P('M70 40h60v34q-4 36-30 40q-26-4-30-40z', GOLD) + L('M70 50q-28-4-20 26q6 16 28 16M130 50q28-4 20 26q-6 16-28 16', GOLD, 8) + R(92, 112, 16, 30, GOLD) + R(70, 140, 60, 24, BROWN, 4);
  const bulbBolt = P('M112 4L60 92h34L78 166l66-98h-36l28-64z', '#ffe95c');
  const laurel = (x, y) => many(7, i => E(x - 44 + i * 2, y + 30 - i * 13, 11, 5, GREEN, -50 - i * 8) + E(x + 44 - i * 2, y + 30 - i * 13, 11, 5, GREEN, 50 + i * 8));
  const column = x => R(x, 70, 16, 90, W) + R(x - 4, 62, 24, 10, W) + R(x - 4, 158, 24, 10, W) + L(`M${x + 5} 74v82M${x + 11} 74v82`, '#cfc6ae', 2);
  const temple = many(5, i => column(30 + i * 31)) + P('M18 62L100 22l82 40z', W) + R(14, 166, 172, 6, GREY);
  const flask = f => P('M86 40h28v38l34 68q8 18-14 20H66q-22-2-14-20l34-68z', '#dff2ff88') + P('M70 118h60l18 30q6 14-14 16H66q-20-2-14-16z', f) + R(82, 34, 36, 9, W, 3) + many(4, i => move('rise', 4 + i, C(86 + i * 9, 150, 4, '#fff9'), i));
  const atom = L('M30 96a70 26 0 1 0 140 0a70 26 0 1 0-140 0', TEAL, 3) + `<g transform="rotate(60 100 96)">${L('M30 96a70 26 0 1 0 140 0a70 26 0 1 0-140 0', ORANGE, 3)}</g><g transform="rotate(-60 100 96)">${L('M30 96a70 26 0 1 0 140 0a70 26 0 1 0-140 0', PINK, 3)}</g>` + C(100, 96, 17, RED) + C(93, 90, 7, BLUE);

  // ---------- The subjects ----------
  const leaf = P('M100 160Q30 120 56 56q30-36 110-24q6 100-66 128z', GREEN) + L('M100 160q8-60 46-106M108 120l-30-24M116 96l30 2M126 76l-26-20', '#2b6e40', 4) + many(4, i => move('rise', 5 + i, C(60 + i * 30, 90, 6, '#dff8ff99'), i));
  const sushi = R(16, 140, 168, 16, BROWN, 6) + many(3, i => at(22 + i * 54, 88, 1, R(0, 18, 48, 36, BLACK, 16) + E(24, 20, 24, 12, W) + C(24, 20, 8, [ORANGE, GREEN, RED][i])));
  const penguin = x => at(x, 0, 1, E(0, 110, 34, 54, BLACK) + E(0, 120, 22, 40, W) + C(0, 62, 22, BLACK) + E(-20, 72, 7, 12, GOLD, 30) + eye(-7, 56) + eye(9, 56) + P('M-4 64h14l-7 12z', ORANGE) + E(-12, 166, 13, 5, ORANGE) + E(14, 166, 13, 5, ORANGE));
  const salt = P('M74 62h52l12 100H62z', '#eef6ffcc') + R(68, 34, 64, 30, GREY, 12) + many(5, i => C(82 + i * 9, 46 + (i % 2) * 6, 3, INK)) + T(100, 126, 24, 'SALT') + many(14, i => C(20 + i * 12, 164 - (i % 3) * 3, 3, W));
  const email = R(22, 56, 156, 104, W, 8) + L('M24 60l76 58l76-58', '#b8ab8c', 5) + C(100, 118, 30, BLUE) + T(100, 130, 40, '@', W);
  const elephant = E(92, 92, 66, 48, GREY) + C(150, 76, 34, GREY) + E(130, 78, 24, 34, '#848da0') + L('M168 88q24 18 14 60q-2 14 12 10', GREY, 16) + L('M160 100q4 18 20 20', W, 7) + many(4, i => R([40, 66, 100, 126][i], 112, 20, 56, GREY, 6)) + eye(158, 66, 5) + L('M27 90q-18 14-14 36', GREY, 6);
  const palette = P('M100 46c60 0 88 34 80 66c-6 26-40 6-50 24s10 30-24 30c-50 0-86-24-86-60s30-60 80-60z', TAN) + [RED, ORANGE, GOLD, GREEN, BLUE].map((f, i) => C([52, 80, 114, 146, 56][i], [98, 72, 66, 84, 132][i], 13, f)).join('') + L('M120 170l60-120', BROWN, 7) + P('M176 52q6-30 18-30q4 20-6 36z', INK);
  const pins = many(5, i => at(20 + i * 30 + 10, i % 2 ? 62 : 74, 1, P('M0 0q14 0 9 24q18 34 8 66h-34q-10-32 8-66q-5-24 9-24z', W) + R(-9, 24, 18, 6, RED))) + C(166, 138, 30, BLUE) + C(160, 126, 4, INK) + C(174, 128, 4, INK) + C(166, 140, 4, INK);
  const otter = E(100, 136, 78, 22, BROWN) + C(160, 110, 30, BROWN) + E(166, 120, 16, 11, TAN) + eye(152, 102) + eye(172, 102) + C(168, 116, 4, INK) + E(96, 120, 20, 12, TAN) + C(96, 112, 13, GREY) + P('M26 132L2 112q-4 24 12 36z', BROWN) + L('M0 160q25-10 50 0t50 0t50 0t50 0', '#bfe8ff', 4);
  const droplets = R(42, 36, 116, 128, W, 8) + T(68, 64, 22, '80') + T(100, 132, 62, 'Hg');
  const porcupine = many(17, i => L(`M${54 + i * 6} 130l${-42 + i * 4} ${-58 - (i % 3) * 14}`, i % 2 ? '#efe3c8' : BROWN, 4)) + E(100, 134, 62, 32, '#6a4a30') + E(158, 144, 26, 20, TAN) + eye(164, 138) + C(184, 148, 5, INK) + R(70, 156, 16, 14, INK, 5) + R(126, 156, 16, 14, INK, 5);
  const mouseEars = C(70, 96, 46, GREY) + C(70, 96, 14, INK) + [0, 1, 2, 3, 4].map(i => C(70 + Math.cos(i * 1.26) * 29, 96 + Math.sin(i * 1.26) * 29, 10, INK)).join('') + R(112, 110, 66, 46, BLACK, 8) + P('M178 120l22-12v50l-22-12z', BLACK) + L('M70 142q30 22 52-4', INK, 5);
  const poppies = L('M0 165h200', '#5a4a2a', 8) + many(8, i => L(`M${14 + i * 25} 166v-${40 + (i % 3) * 20}`, GREEN, 3) + C(14 + i * 25, 122 - (i % 3) * 20, 11, RED) + C(14 + i * 25, 122 - (i % 3) * 20, 4, INK)) + at(72, -8, 1, P('M10 60q18-30 46 0z', '#6b7048') + R(6, 58, 56, 7, '#555a38', 3));
  const violin = E(100, 134, 36, 34, '#b06a2c') + E(100, 86, 28, 26, '#b06a2c') + R(88, 92, 24, 28, '#b06a2c') + R(95, 6, 10, 100, INK, 3) + C(100, 8, 9, BROWN) + L('M97 16v128M103 16v128', W, 1.5) + L('M82 120q10 12 0 26M118 120q-10 12 0 26', INK, 3) + L('M36 160L170 60', TAN, 4);
  const canal = R(0, 118, 200, 52, '#d8a96a') + P('M70 118h60l40 52H30z', BLUE) + at(58, 56, .42, ship);
  const dryice = R(56, 96, 88, 72, '#e4f4ff', 8) + L('M70 112l20 20M112 114l16 30', '#b5d8ee', 4) + star(100, 62, 20, W) + star(46, 100, 10, W) + star(160, 90, 12, W);
  const butterfly = E(64, 80, 40, 32, ORANGE, -25) + E(136, 80, 40, 32, ORANGE, 25) + E(72, 128, 28, 24, GOLD, 30) + E(128, 128, 28, 24, GOLD, -30) + E(100, 104, 8, 46, INK) + L('M96 62q-10-30-24-34M104 62q10-30 24-34', INK, 3) + C(58, 74, 9, W) + C(142, 74, 9, W);
  const bat = P('M100 70q-12-16-18-6q-24-30-78-12q28 14 22 48q22-18 36 2q16-18 26 8l12 14l12-14q10-26 26-8q14-20 36-2q-6-34 22-48q-54-18-78 12q-6-10-18 6z', BLACK) + C(100, 84, 20, BLACK) + P('M84 70l-2-24l16 16zM116 70l2-24l-16 16z', BLACK) + eye(93, 82) + eye(108, 82);
  const tango = person(72, 168, BLACK, 1.6) + at(124, 168, 1.6, C(0, -62, 12, '#eec39a') + P('M-4-50h10l24 46q-22 12-42 0z', RED) + C(10, -72, 6, RED)) + L('M76 108q22-22 44 0', '#eec39a', 6);
  const medal = P('M62 10h28l28 70H90zM138 10h-28l-28 70h28z', BLUE) + C(100, 118, 46, GOLD) + C(100, 118, 34, '#e0a828') + star(100, 118, 26, W);
  const wall = many(5, k => many(6, i => i * 34 + (k % 2) * 17 < 180 && !(k < 3 && i === 2) ? R(i * 34 + (k % 2) * 17, 56 + k * 23, 31, 20, '#a9adb8', 2) : '')) + L('M20 110l30-18M130 140l40-26', PINK, 6) + L('M128 74q20 16 36 0', BLUE, 6) + many(4, i => R(62 + i * 14, 156 - i * 5, 12, 11, '#a9adb8'));
  const david = R(56, 138, 88, 30, GREY, 4) + C(100, 34, 18, W) + P('M84 52h32l8 52l-10 4l-4 30h-10l0-30l-8 0l-2 30H80l2-30l-6-4z', W) + L('M116 58l16 22l-20-6M84 58l-8 50', W, 9);
  const snake = L('M20 156q40-40 80 0t60-6q18-20 0-40t4-44', GREEN, 22) + L('M20 156q40-40 80 0t60-6', '#e9d94a', 5) + E(168, 58, 20, 15, GREEN) + eye(172, 54) + L('M186 62l12 4m-12-4l12-6', RED, 3);
  const rhino = E(86, 108, 66, 42, GREY) + P('M132 76q40 2 58 46q4 22-20 22h-38z', GREY) + P('M174 108q4-34 20-50q0 30-4 58zM160 92q2-18 12-24q0 14-2 28z', W) + many(4, i => R([30, 54, 96, 120][i], 126, 18, 42, GREY, 5)) + eye(158, 106) + P('M134 76l-4-20l16 16z', GREY);
  const nusantara = many(3, i => L(`M${20 + i * 16} 168q4-40 0-60`, BROWN, 7) + many(5, k => E(20 + i * 16 + Math.cos(k * 1.26) * 16, 106 + Math.sin(k * 1.26) * 9, 15, 6, GREEN, k * 72))) + R(90, 96, 30, 72, W) + R(126, 60, 30, 108, TEAL) + R(162, 112, 26, 56, W) + many(5, k => R(132, 68 + k * 19, 18, 8, W)) + L('M141 60V30', INK, 3);
  const kettle = P('M50 160q-8-70 30-86h40q38 16 30 86z', RED) + R(84, 60, 32, 16, BLACK, 6) + L('M62 84q38-60 76 0', BLACK, 9) + L('M150 122q30-8 36-38', RED, 14) + many(4, i => move('rise', 5 + i, C(186, 76, 7 + i * 2, '#ffffff99'), i)) + P('M70 170q10-20 16 0q8-24 16 0q10-20 16 0q6-14 12 0z', ORANGE);
  const hieroglyph = R(30, 24, 140, 146, '#c7a46a', 6) + L('M50 46q10-14 20 0t-20 0M96 40v22h16M140 42l-14 20h26z', INK, 4) + L('M48 92h26m-13-14v28M92 80q18 0 18 14t-18 14zM132 90q14-20 28 0q-14 18-28 0z', INK, 4) + L('M50 134q14-18 28 0M96 128l10 24l10-24M136 130h22v18h-22z', INK, 4);
  const tardigrade = E(96, 108, 62, 38, '#c7b299') + C(158, 100, 28, '#c7b299') + E(182, 104, 8, 12, '#8d7760') + many(4, i => L(`M${52 + i * 30} 132q-4 24 8 30`, '#b39c80', 16)) + eye(164, 90) + L('M62 76q12 24 0 62M96 70q12 30 0 76M128 76q12 24 0 62', '#a08a70', 3);
  const hoop = R(52, 4, 96, 70, W, 6) + L('M82 36h36v26H82z', RED, 4) + L('M76 74h48', ORANGE, 8) + L('M100 74v96', GREY, 7) + C(154, 144, 24, ORANGE) + L('M130 144h48M154 120v48', INK, 2);
  const dodeca = P('M100 22l66 40v80l-66 30l-66-30V62z', PURPLE) + P('M100 56l36 27l-14 43H78L64 83z', '#a878d8') + L('M100 22v34M136 83l30-21M122 126l20 26M78 126l-20 26M64 83L34 62', W, 3);
  const tomato = C(100, 112, 56, '#e0463a') + E(80, 92, 14, 20, '#ff9a8a', 30) + star(100, 62, 30, GREEN) + L('M100 58q0-18 12-24', GREEN, 7);
  const astronaut = C(100, 56, 34, W) + E(100, 56, 24, 19, NAVY) + C(90, 50, 5, '#fff8') + R(68, 86, 64, 56, W, 18) + R(84, 100, 32, 20, GREY, 4) + L('M70 98l-30 22M130 98l30-26M84 140l-8 28M116 140l8 28', W, 18);
  const filament = C(100, 74, 56, '#fff3c455') + C(100, 74, 46, '#eef8ff55') + L('M82 122v-40l8 14l10-22l10 22l8-14v40', '#ffb23e', 5) + R(76, 118, 48, 40, GREY, 6) + L('M76 130h48M76 142h48', INK, 3);
  const sherlock = P('M52 74q4-50 48-50t48 50q-24-8-48-8t-48 8z', BROWN) + L('M54 70q-14 4-18 14M146 70q14 4 18 14M100 26v40', BROWN, 9) + C(118, 120, 34, '#cfeaff66') + L('M118 86a34 34 0 1 0 1 0M94 144l-36 28', INK, 9);
  const nobelMath = at(0, 0, 1, medal) + T(40, 60, 40, '∑', W) + T(166, 66, 40, 'π', W);
  const twenty = R(52, 30, 96, 136, W, 10) + T(100, 122, 66, '?') + L('M66 46h68M66 150h68', RED, 5);
  const liver = P('M26 70q70-34 148 4q6 46-42 56q-24 4-40 30q-24 14-44-10q-30-30-22-80z', '#8e3b34') + L('M110 62q-10 40 6 62', '#b85a50', 5) + star(160, 130, 20, W);
  const fulgurite = bulbBolt + P('M0 170q100-44 200 0z', TAN);
  const stapes = `<g transform="rotate(-35 100 100)">${R(46, 86, 108, 28, W)}${C(46, 86, 20, W)}${C(46, 114, 20, W)}${C(154, 86, 20, W)}${C(154, 114, 20, W)}</g>`;
  const calendarLeap = calendar('29');
  const hippo = E(92, 110, 70, 46, '#9a7a9c') + E(156, 108, 40, 30, '#9a7a9c') + E(174, 120, 22, 16, '#b595b4') + C(170, 116, 3, INK) + C(184, 116, 3, INK) + eye(146, 86, 5) + E(134, 76, 7, 10, '#9a7a9c') + E(160, 74, 7, 10, '#9a7a9c') + many(3, i => C(60 + i * 26, 90, 5, RED)) + L('M0 150q25-10 50 0t50 0t50 0t50 0', '#bfe8ff', 6) + R(0, 154, 200, 16, '#3f74c9aa');
  const lincoln = R(68, 8, 64, 56, BLACK, 3) + R(52, 60, 96, 10, BLACK, 4) + C(100, 98, 30, '#eec39a') + P('M70 100q0 44 30 46q30-2 30-46q-10 22-30 22t-30-22z', '#3a2a20') + eye(90, 90) + eye(111, 90) + P('M62 170l14-30h48l14 30z', BLACK);
  const starfish = star(100, 100, 70, ORANGE) + many(9, i => C(100 + Math.cos(i * .7) * 22, 102 + Math.sin(i * .7) * 22, 4, '#ffd9a0'));
  const pisa = `<g transform="rotate(9 100 170)">${R(70, 26, 60, 144, W, 4) + many(6, i => R(64, 44 + i * 21, 72, 5, '#cfc6ae') + many(4, k => R(76 + k * 14, 52 + i * 21, 7, 12, '#8d8470', 3))) + R(80, 8, 40, 20, W, 4)}</g>`;
  const oz = P('M0 170q70-40 200-24v24z', '#e9c84a') + many(12, i => L(`M${10 + i * 16} ${168 - i}h9`, '#a8862a', 3)) + many(4, i => R(96 + i * 18, 74 - [0, 24, 12, 0][i], 15, 70 + [0, 24, 12, 0][i], GREEN) + P(`M${96 + i * 18} ${74 - [0, 24, 12, 0][i]}l7-18l8 18z`, '#7fe0a0'));
  const colosseum = P('M20 170V66q80-26 160 0v104z', TAN) + many(3, k => many(6, i => P(`M${32 + i * 24} ${108 + k * 26}v-10a7 8 0 0 1 14 0v10z`, '#6a4a2a'))) + P('M146 58l34 8v30z', '#0006');
  const olympics = temple + at(0, 0, 1, C(40, 30, 14, '#0000').replace('fill="#0000"', `fill="none" stroke="${BLUE}" stroke-width="5"`)) + laurel(100, 110);
  const redwood = many(3, i => R([34, 90, 150][i], [40, 0, 56][i], 26, 170, '#8a4a2a') + P(`M${[47, 103, 163][i]} ${[-10, -50, 10][i]}l40 80h-80z`, '#2f6e48')) + person(128, 168, RED, .5);
  const sloth = L('M0 30h200', BROWN, 12) + E(100, 104, 44, 52, '#8d7a5e') + L('M70 70L52 34M130 70l18-36', '#8d7a5e', 16) + C(100, 72, 30, '#d8c5a0') + E(88, 70, 11, 7, BROWN, 20) + E(112, 70, 11, 7, BROWN, -20) + eye(88, 70, 3) + eye(113, 70, 3) + C(100, 82, 4, INK) + L('M92 90q8 6 16 0', INK, 3);
  const magna = paper(46, 24, 108, 136, C(132, 140, 16, RED) + L('M126 154l-8 16M138 154l8 16', RED, 6)) + L('M160 160q10-60 34-90', W, 5);
  const beethoven = many(5, i => L(`M10 ${70 + i * 16}h180`, W, 2)) + [[40, 118], [76, 102], [112, 86], [148, 110]].map(([x, y]) => E(x, y, 13, 9, INK, -20) + L(`M${x + 11} ${y - 2}v-46`, INK, 4)).join('') + L('M118 40h36', INK, 8);
  const blood = many(5, i => move('float', 6 + i, at([40, 100, 160, 70, 130][i], [70, 110, 66, 140, 146][i], 1, E(0, 0, 28, 22, '#c4303a') + E(0, 0, 13, 9, '#8e1f28')), i));
  const magnet = P('M46 40h36v62q0 20 18 20t18-20V40h36v66q0 56-54 56t-54-56z', RED) + R(46, 30, 36, 24, GREY) + R(118, 30, 36, 24, GREY) + R(84, 8, 32, 22, '#cfd6e2', 4);
  const toys = R(62, 70, 76, 70, TEAL, 12) + R(70, 30, 60, 44, GOLD, 10) + eye(86, 52, 9) + eye(114, 52, 9) + L('M84 66h32', INK, 4) + R(70, 140, 18, 30, INK, 4) + R(112, 140, 18, 30, INK, 4) + L('M62 84l-30 24M138 84l30 24', GREY, 10) + C(100, 104, 12, RED);
  const lemur = E(100, 120, 34, 40, GREY) + C(100, 64, 28, W) + P('M76 50l-6-26l26 14zM124 50l6-26l-26 14z', GREY) + C(88, 64, 11, INK) + C(112, 64, 11, INK) + C(88, 64, 6, ORANGE) + C(112, 64, 6, ORANGE) + C(100, 78, 4, INK) + L('M128 140q44 6 44-36t-20-34', W, 16) + L('M150 140l4 14M170 116l14 2M164 80l12-8', INK, 9) + L('M20 166h150', BROWN, 10);
  const plane = L('M10 44h180M10 96h180', TAN, 14) + L('M30 44v52M76 44v52M124 44v52M170 44v52', BROWN, 4) + R(60, 90, 90, 10, W) + C(100, 80, 11, '#eec39a') + L('M100 96v44M80 144h40', BROWN, 6) + move('spin', .8, E(44, 70, 5, 28, INK));
  const fib = L('M100 100a8 8 0 0 1 16 0a16 16 0 0 1-32 0a24 24 0 0 1 48 0a40 40 0 0 1-80 0a56 56 0 0 1 112 0a66 66 0 0 1-66 66', GOLD, 9);
  const elephantEar = at(0, 0, 1, elephant) + L('M10 50q-10 14 0 28M24 40q-16 24 0 48', W, 4);
  const angle = P('M46 30v130h130z', TEAL) + L('M46 130h30v30', W, 5) + T(130, 80, 44, '?', W);
  const haiku = paper(52, 20, 96, 142) + L('M160 150q16-60-4-110', BROWN, 6) + many(6, i => C(150 + (i % 3) * 12, 40 + i * 14, 8, PINK));
  const library = temple + many(5, i => move('ember', 3 + i, C(40 + i * 32, 60, 7, ORANGE), i)) + P('M50 62q10-40 26-8q8-34 24-6q10-30 24 4q14-20 22 10z', ORANGE);
  const seahorse = L('M108 52q-44 6-30 52q20 16 14 38q-6 24-26 14q-12-10 2-18', ORANGE, 24) + C(114, 46, 24, ORANGE) + L('M134 52l40 12', ORANGE, 12) + eye(118, 40, 6) + P('M70 82q-24 10-4 34z', GOLD) + E(104, 108, 14, 22, '#ffb46a');
  const iceberg = P('M36 92l34-60l24 30l18-40l48 70z', W) + P('M20 100h160l-22 50l-40 20l-46-12l-32-30z', '#bfe3ff99') + R(0, 92, 200, 6, '#bfe8ff');
  const ballot = R(44, 90, 112, 76, NAVY, 6) + R(72, 90, 56, 8, INK) + `<g transform="rotate(-8 100 60)">${paper(70, 20, 60, 72)}</g>` + L('M84 130l12 12l24-24', W, 8);
  const sunlight = sun(46, 46, 30) + L('M80 70L142 130', '#ffe88a', 6) + planet(154, 142, 26, BLUE) + E(146, 136, 10, 7, GREEN) + clock(150, 48, 26);
  const floppy = R(46, 36, 112, 124, NAVY, 8) + R(68, 36, 68, 42, GREY, 3) + R(108, 42, 18, 28, NAVY) + R(62, 96, 80, 64, W, 4) + T(102, 138, 30, 'KB');
  const longship = P('M10 120q90 56 180 0l-10 34q-80 30-160 0z', BROWN) + L('M10 120q-10-34 14-46M190 120q10-34-14-46', BROWN, 8) + R(97, 20, 6, 116, INK) + R(52, 30, 96, 70, W, 4) + many(3, i => R(62 + i * 32, 30, 16, 70, RED)) + many(5, i => C(48 + i * 26, 138, 12, i % 2 ? GOLD : RED));
  const sanmarino = P('M0 170q50-130 100-126t100 126z', '#5f8a4a') + [60, 100, 140].map((x, i) => R(x - 14, [46, 22, 52][i], 28, [44, 40, 44][i], TAN) + many(3, k => R(x - 14 + k * 10, [38, 14, 44][i], 8, 9, TAN)) + R(x - 4, [62, 36, 68][i], 8, 14, INK)).join('');
  const bricks = [[24, 130, RED], [88, 130, BLUE], [152, 130, GOLD], [56, 92, GREEN], [120, 92, RED], [88, 54, GOLD]].map(([x, y, f]) => R(x - 8, y, 62, 36, f, 3) + R(x, y - 8, 16, 10, f, 2) + R(x + 28, y - 8, 16, 10, f, 2)).join('');
  const knights = P('M50 40h100v60q-6 46-50 66q-44-20-50-66z', BLUE) + L('M100 44v114M54 88h92', GOLD, 14) + L('M26 160L170 20M174 160L30 20', GREY, 7);
  const melting = R(10, 134, 120, 34, TAN, 4) + P('M40 60q40-30 68 2q14 24-6 46q-4 40-14 40q-10-2-6-34q-52 6-50-24z', W) + L('M72 62v24l20 8', INK, 5) + L('M150 168v-90l24-30m-24 56l-22-22', BROWN, 7);
  const nautical = at(0, -20, 1, boat(BROWN, W)) + L('M0 164q25-12 50 0t50 0t50 0t50 0', '#bfe8ff', 5);
  const pi = T(100, 150, 150, 'π', W) + T(36, 60, 28, '3.14', GOLD) + T(170, 90, 24, '159', GOLD);
  const coast = P('M0 170V70q40 10 34 40t40 30q10 26 50 30z', GREEN) + P('M20 70l20-34l20 34zM0 74l14-26l14 26z', '#2f6e48') + many(4, i => L(`M${80 + i * 12} ${92 + i * 20}q14-10 28 0t28 0t28 0`, '#bfe8ff', 5));
  const coral = many(5, i => { const x = 24 + i * 38, f = [RED, ORANGE, PURPLE, PINK, GOLD][i]; return L(`M${x} 170v-${50 + (i % 3) * 22}m0 30l-18-30m18 14l18-36m-18 62l14-24`, f, 11); });
  const ger = E(100, 110, 74, 34, W) + R(26, 110, 148, 56, W) + L('M26 124h148', RED, 6) + P('M26 108q74-64 148 0z', '#e8dfca') + R(84, 122, 32, 44, ORANGE, 3) + R(92, 66, 16, 12, BROWN) + person(180, 168, BLUE, .7);
  const domes = R(30, 100, 140, 70, TAN) + P('M54 100q0-60 46-64q46 4 46 64z', '#b0685a') + L('M100 36V16', GOLD, 4) + [18, 182].map(x => R(x - 7, 36, 14, 134, W) + P(`M${x - 8} 36l8-26l8 26z`, '#7a8aa0')).join('') + many(5, i => P(`M${42 + i * 26} 168v-28a8 9 0 0 1 16 0v28z`, INK));
  const gross = many(6, k => many(8, i => E(30 + i * 20, 50 + k * 22, 8, 10, (i + k) % 3 ? W : TAN)));
  const platypus = E(92, 122, 60, 30, BROWN) + C(146, 110, 26, BROWN) + E(178, 118, 24, 10, '#4a3a34') + eye(150, 102) + P('M36 122Q4 100 0 130q14 22 38 10z', '#6a441f') + E(72, 152, 18, 7, '#4a3a34') + E(122, 152, 18, 7, '#4a3a34');
  const seasons = [[50, 66, GREEN, PINK], [150, 66, GREEN, GOLD], [50, 144, ORANGE, RED], [150, 144, W, W]].map(([x, y, f, d]) => R(x - 3, y - 10, 6, 30, BROWN) + C(x, y - 24, 26, f) + many(4, i => C(x - 14 + i * 9, y - 30 + (i % 2) * 14, 4, d))).join('');
  const shrimp = E(96, 106, 64, 22, GREEN) + many(5, i => L(`M${56 + i * 18} 122l-6 30`, ORANGE, 6)) + P('M36 100L2 78q-6 36 14 46z', ORANGE) + C(156, 98, 22, TEAL) + L('M166 82l8-22M150 80l-4-24', TEAL, 5) + C(176, 56, 12, PINK) + C(146, 52, 12, PURPLE) + C(176, 56, 5, INK) + C(146, 52, 5, INK) + L('M168 114q28 4 18 36', RED, 10);
  const sputnik = C(120, 76, 32, '#d5dbe6') + C(108, 66, 9, W) + L('M104 100L20 164M130 106L90 172M96 90L6 114M142 100l-6 68', '#d5dbe6', 3);
  const chess = many(8, i => R(20 + (i % 4) * 40, 146 + Math.floor(i / 4) * 12, 40, 12, (i + Math.floor(i / 4)) % 2 ? BLACK : W)) + at(62, 0, 1, C(0, 62, 16, W) + P('M-14 80h28l10 66h-48z', W) + L('M0 46v-22M-9 33h18', W, 7)) + at(140, 0, 1, P('M-22 58h10v10h8V58h8v10h8V58h10v24h-6l6 64h-36l6-64h-8z', BLACK));
  const flags = xs => xs.map((f, i) => flag(16 + i * 62, 50 + (i % 2) * 14, f)).join('');
  const quixote = P('M70 170l14-100h32l14 100z', W) + P('M78 70l22-30l22 30z', RED) + move('spin', 14, L('M100 70L48 22M100 70l52-48M100 70l-52 48M100 70l52 48', BROWN, 9)) + C(100, 70, 7, INK) + R(92, 138, 16, 32, BROWN, 6);
  const owl = E(100, 112, 46, 56, BROWN) + P('M60 76l-4-34l30 16zM140 76l4-34l-30 16z', BROWN) + C(80, 88, 22, W) + C(120, 88, 22, W) + C(80, 88, 11, GOLD) + C(120, 88, 11, GOLD) + C(80, 88, 6, INK) + C(120, 88, 6, INK) + P('M92 100h16l-8 18z', ORANGE) + E(100, 138, 24, 26, TAN) + L('M20 168h160', '#5a3a1e', 9);
  const fax = R(36, 104, 128, 60, GREY, 8) + paper(68, 24, 64, 86) + R(36, 104, 128, 14, '#6a7282', 4) + many(6, i => C(108 + (i % 3) * 18, 134 + Math.floor(i / 3) * 16, 5, INK)) + L('M48 130h36', TEAL, 8);
  const rosetta = P('M40 170V60l26-36l70-8l26 28v126z', '#4a4f5c') + many(9, i => L(`M54 ${48 + i * 13}h${92 - (i % 3) * 10}`, '#c9d0dc', 3));
  const monopoly = R(20, 92, 160, 76, '#cfe8c9', 6) + many(6, i => R(26 + i * 26, 146, 22, 18, W) + R(26 + i * 26, 146, 22, 5, [RED, BLUE, GOLD, GREEN, ORANGE, PURPLE][i])) + at(26, 0, 1, dice(0, 70, 5)) + P('M118 132V96l24-22l24 22v36z', RED);
  const penicillin = E(100, 118, 82, 46, '#eef8ff99') + E(100, 114, 70, 36, '#e8d9a0') + C(80, 108, 20, '#6fae7a') + C(80, 108, 10, '#d8efd8') + many(8, i => C(118 + (i % 4) * 13, 102 + Math.floor(i / 4) * 20 + (i % 2) * 5, 4, BROWN));
  const peanut = [[60, 148], [100, 152], [140, 146], [80, 122], [122, 120]].map(([x, y], i) => `<g transform="rotate(${i * 40 - 60} ${x} ${y})">${C(x - 11, y, 17, TAN) + C(x + 11, y, 17, TAN) + L(`M${x - 18} ${y - 4}q8 8 0 12M${x + 10} ${y - 8}q10 10 2 16`, BROWN, 2)}</g>`).join('');
  const whale = E(92, 108, 82, 42, BLUE) + P('M14 108L-6 66q22 2 30 26q8-24 30-26l-22 42z', BLUE) + E(110, 130, 56, 16, '#a9c8f0') + eye(148, 100, 6) + L('M138 122q18 10 34 0', INK, 3) + move('pulse', 3, L('M120 62q-4-26-20-34M122 62q8-30 24-32', '#cfeaff', 5));
  const depression = P('M30 170V92l70-44l70 44v78z', '#8a7a66') + R(52, 108, 96, 26, W, 3) + T(100, 128, 20, 'BANK') + R(86, 140, 28, 30, INK) + many(4, i => person(22 + i * 14, 170, '#3a3430', .5));
  const miles = L('M100 170L60 40M100 170l40-130', GREY, 3) + P('M58 170L92 40h16l34 130z', '#555b66') + many(6, i => L(`M100 ${160 - i * 21}v-10`, GOLD, 5)) + R(146, 90, 46, 34, GREEN, 4) + T(169, 113, 20, 'mi', W) + L('M169 124v44', GREY, 5);
  const earthCut = planet(100, 100, 68, BLUE) + P('M100 100V32a68 68 0 0 1 68 68z', '#8a5a2e') + P('M100 100V52a48 48 0 0 1 48 48z', ORANGE) + P('M100 100V74a26 26 0 0 1 26 26z', '#ffe95c') + E(70, 84, 22, 16, GREEN) + E(92, 134, 18, 12, GREEN);
  const angkor = R(14, 140, 172, 28, '#8d7760') + [40, 70, 100, 130, 160].map((x, i) => { const h = [58, 80, 112, 80, 58][i]; return P(`M${x - 15} 142q0-${h * .7} 15-${h}q15 ${h * .3} 15 ${h}z`, TAN) + many(3, k => L(`M${x - 11 + k * 2} ${132 - k * h * .2}h${22 - k * 4}`, BROWN, 3)); }).join('');
  const primes = [[34, 80, '8'], [100, 62, '3'], [166, 86, '51'], [58, 140, '12'], [138, 142, '7']].map(([x, y, n], i) => move('float', 6 + i, C(x, y, 29, [RED, BLUE, GREEN, ORANGE, PURPLE][i]) + T(x, y + 12, 32, n, W), i)).join('');
  const diamond = P('M58 56h84l34 36l-76 76l-76-76z', '#bfeaff') + P('M24 92h152l-76 76z', '#8fd0f0') + L('M58 56l14 36l28-36l28 36l14-36M72 92l28 76l28-76', W, 3) + star(168, 44, 16, W) + star(36, 50, 10, W);
  const robot = R(56, 36, 88, 66, GREY, 10) + eye(80, 64, 11) + eye(120, 64, 11) + R(76, 84, 48, 8, INK, 3) + L('M100 36V16', INK, 4) + C(100, 14, 7, RED) + R(66, 106, 68, 46, '#7f899a', 6) + many(3, i => C(82 + i * 18, 126, 6, [RED, GOLD, GREEN][i])) + L('M66 114l-28 30M134 114l28 30', GREY, 11) + R(74, 152, 16, 18, INK) + R(110, 152, 16, 18, INK);
  const triangle = P('M100 30l80 132H20z', GOLD) + L('M45 160a26 26 0 0 0-12-22M155 160a26 26 0 0 1 12-22M86 54q14 12 28 0', INK, 4) + T(100, 130, 44, '?');
  const turtle = E(96, 112, 58, 42, GREEN) + P('M96 80l26 18l-10 30H80l-10-30z', '#2b6e40') + C(166, 106, 19, '#8fc46a') + eye(171, 101) + E(50, 148, 22, 10, '#8fc46a', -30) + E(140, 150, 22, 10, '#8fc46a', 30) + P('M40 112l-22 6l22 8z', '#8fc46a') + many(3, i => move('rise', 5 + i, C(24 + i * 8, 100, 5, '#fff8'), i));
  const bell = R(30, 8, 140, 16, BROWN, 4) + P('M100 26q48 4 50 68q2 30 24 48H26q22-18 24-48q2-64 50-68z', '#b98a3e') + L('M44 128h112', '#8a6028', 6) + C(100, 154, 13, '#8a6028') + R(30, 24, 8, 146, BROWN) + R(162, 24, 8, 146, BROWN);
  const spider = L('M100 0v70', W, 2) + [-1, 1].map(s => many(4, i => L(`M100 ${96 + i * 8}q${s * 40} ${-34 + i * 14} ${s * (78 - i * 6)} ${-8 + i * 22}`, BLACK, 7))).join('') + C(100, 118, 34, BLACK) + C(100, 78, 22, BLACK) + eye(92, 74) + eye(109, 74) + star(100, 122, 12, RED);
  const castle = R(24, 90, 152, 80, '#7d7f90') + [24, 88, 152].map(x => R(x, 40, 30, 130, '#8d8fa0') + P(`M${x - 4} 40l19-34l19 34z`, '#4a3a5a') + R(x + 10, 60, 10, 18, GOLD, 4)).join('') + P('M84 170v-36a16 18 0 0 1 32 0v36z', INK) + L('M176 4l-16 30h14l-10 28', '#ffe95c', 5);
  const soccer = C(100, 110, 58, W) + P('M100 88l20 15l-8 24H88l-8-24z', INK) + L('M100 88V54M120 103l34-12M112 127l22 32M88 127l-22 32M80 103l-34-12', INK, 4) + P('M84 56h32l-16 16zM156 92l2 30l-18-12zM44 92l-2 30l18-12z', INK);
  const napoleon = map(P('M84 50q40 10 44 40q-8 30-30 50q-24 6-30-20q-10-40 16-70z', '#d98a6a')) + P('M54 36q46-46 92 0q-22-8-46-8t-46 8z', BLACK) + C(100, 22, 7, RED);
  const titan = planet(150, 56, 40, '#e8c98a', '#c9a262') + L('M96 62a58 14 0 1 0 108-10', '#f3e0b0', 5) + planet(56, 90, 30, ORANGE) + E(80, 156, 74, 14, '#3a2a20');
  const louisiana = map(P('M70 50h40l10 34l-6 30l16 34h-40l-8-30l-24-22z', GOLD) + L('M104 50q-8 30 6 50t0 48', BLUE, 4));
  const ww1 = poppies;
  const jacko = calendar('?');
  const brazil = map(P('M64 56q40-20 70 14q14 26-14 40l-10 36l-24-4l-4-30l-28-14z', GREEN) + star(100, 90, 16, GOLD));
  const lesotho = P('M0 170l60-110l30 44l24-62l46 74l40-30v84z', '#7a6a58') + P('M114 42l14 22h-28z', W) + person(70, 168, RED, .9) + P('M50 112l20-24l20 24z', TAN);
  const bolivia = P('M0 130h200v40H0z', '#f2f0ea') + L('M20 140l30 8l24-10l34 14l40-12l30 8', '#cfc9bd', 2) + P('M20 130l40-70l26 40l22-56l46 86z', '#8a6a5a') + flag(166, 60, '#e9b949') + L('M100 160v-30m0 4l-8-10m8 10l10-10', PINK, 7);

  // ---------- Where each subject stands ----------
  const SKY = {
    day: ['#4a90d9', '#a9d6ff', '#f4e8c8', '#6fae5a', '#4f8a46'],
    dusk: ['#2b2d6e', '#c66a93', '#ffc3a0', '#5a4a78', '#352a55'],
    night: ['#060a22', '#17234e', '#2e3f72', '#1b2a4a', '#0e1830'],
    desert: ['#1f5f9f', '#e8a15a', '#ffd98a', '#d9873a', '#a85c24'],
    snow: ['#1a3a6a', '#5a8ac0', '#cfe6ff', '#eef5ff', '#c4d8f0'],
    sea: ['#1aa0b4', '#0a6a90', '#05304a', '#c9a56a', '#a8844c'],
    water: ['#3a86c8', '#9ad0f4', '#e8f4ff', '#2f6ea8', '#22507e'],
    space: ['#02030e', '#0f1238', '#241a4a', '#3a3450', '#24203a'],
    warm: ['#3a1c48', '#a8455a', '#f0a060', '#6a3a30', '#46241e']
  };
  function extras(sky) {
    if (sky === 'night' || sky === 'space') return many(46, i => { const c = C((i * 89) % 400, (i * 151) % 560, .8 + (i % 3) * .5, '#fff'); return i % 4 ? c : move('twinkle', 3 + i % 4, c, i % 5); });
    if (sky === 'snow') return many(40, i => move('fall', 9 + i % 8, C((i * 97) % 400, (i * 61) % 600 - 40, 1.5 + i % 3, '#fff'), i % 11));
    if (sky === 'sea') return many(14, i => move('rise', 9 + i % 7, C(20 + (i * 71) % 360, 760, 3 + i % 4, '#dfffff66'), i));
    return many(3, i => move('cross', 70 + i * 17, at(-60, 90 + i * 30, 1, E(0, 0, 34, 11, '#fff9') + E(16, -7, 22, 13, '#fff9') + E(-18, -3, 18, 9, '#fff9')), i * 29 + 8));
  }
  function backdrop(sky) {
    const [a, b, c, near, far] = SKY[sky];
    const land = sky === 'water'
      ? R(0, 690, 400, 110, near) + many(20, i => move('shimmer', 3 + i % 4, L(`M${(i * 83) % 370} ${700 + i * 5}h${14 + i % 3 * 10}`, '#cfeaff', 2), i % 5))
      : P('M0 800V690q100-36 200-6t200-10v126z', far) + P('M0 800V722q120-24 220 0t180-6v84z', near);
    return `<linearGradient id="rsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><rect width="400" height="800" fill="url(#rsky)"/>${extras(sky)}${land}`;
  }

  // One entry per question, in order: [header words, sky, drawing] or ["@Name of a real place"].
  const LIST = [
    ['A Green Leaf', 'day', leaf], ['Sushi', 'dusk', sushi], ['Emperor Penguin', 'snow', penguin(100)], ['@Pyramids of Giza'], ['Bolivia', 'day', bolivia],
    ['Table Salt', 'dusk', salt], ['Email', 'night', email], ['African Elephant', 'desert', elephant], ['@Great Barrier Reef'], ['The Painter', 'warm', palette],
    ['Bowling', 'night', pins], ['Saturn and Titan', 'space', titan], ['The Danube', 'water', at(0, -12, 1, boat(NAVY, W))], ['Sea Otter', 'water', otter], ['Napoleon', 'warm', napoleon],
    ['Mercury', 'night', droplets], ['Porcupine', 'dusk', porcupine], ['Mickey Mouse', 'night', mouseEars], ['@Venice'], ['The First World War', 'dusk', ww1],
    ['The Britannic', 'water', ship], ['The Violin', 'warm', violin], ['The Suez Canal', 'desert', canal], ['Dry Ice', 'night', dryice], ['Butterfly', 'day', butterfly],
    ['Bats', 'night', bat], ['@Jupiter'], ['The Tango', 'warm', tango], ['The Nobel Prize', 'night', medal], ['@Niagara Falls'],
    ['The Berlin Wall', 'dusk', wall], ['Michelangelo’s David', 'warm', david], ['Snakes', 'desert', snake], ['@Surface of the Sun'], ['The Calendar', 'day', jacko],
    ['Roman Concrete', 'water', at(0, 0, 1, colosseum)], ['Harry Potter', 'night', P('M58 128L104 20l38 108z', PURPLE) + E(100, 132, 66, 14, PURPLE) + star(102, 90, 12, GOLD) + L('M30 168L86 148', BROWN, 7) + star(22, 164, 12, W)], ['Rhinoceros', 'desert', rhino], ['Nusantara', 'day', nusantara], ['Boiling Water', 'warm', kettle],
    ['Hieroglyphs', 'desert', hieroglyph], ['Tardigrade', 'water', tardigrade], ['The Nile', 'water', pyramid(46, 76, 62) + at(34, -10, .82, boat(BROWN, W))], ['Early Basketball', 'dusk', hoop], ['@Pillars of Creation'],
    ['Dodecahedron', 'night', dodeca], ['Tomato', 'day', tomato], ['Into Space', 'space', astronaut], ['Tungsten', 'night', filament], ['Sherlock Holmes', 'night', sherlock],
    ['The Panama Canal', 'water', ship], ['Mathematics', 'night', nobelMath], ['Counting', 'dusk', twenty], ['@Bamboo Forest'], ['The Liver', 'warm', liver],
    ['Lightning and Sand', 'night', fulgurite], ['Lesotho', 'day', lesotho], ['Leap Year', 'dusk', calendarLeap], ['Hippopotamus', 'day', hippo], ['Abraham Lincoln', 'warm', lincoln],
    ['@Earth from the Moon'], ['Starfish', 'sea', starfish], ['Leaning Tower of Pisa', 'day', pisa], ['The Wizard of Oz', 'dusk', oz], ['The Colosseum', 'warm', colosseum],
    ['A Millennium', 'night', clock(100, 104, 62)], ['@Serengeti'], ['Ancient Olympics', 'day', olympics], ['Mozart', 'dusk', at(0, -6, 1, violin) + T(36, 60, 40, '♪', W) + T(170, 80, 48, '♫', W)], ['Coast Redwoods', 'dusk', redwood],
    ['@Mount Fuji'], ['Sloth', 'day', sloth], ['The Oscars', 'night', trophy], ['Magna Carta', 'warm', magna], ['Dice', 'dusk', at(20, 70, 1.2, dice(0, 0, 5)) + at(110, 90, 1.1, dice(0, 0, 4))],
    ['@Antarctica'], ['Beethoven', 'warm', beethoven], ['Greenland', 'snow', iceberg], ['Blood', 'warm', blood], ['Machu Picchu', 'day', P('M0 170L60 20l34 70l20-40l86 120z', '#5f8a4a') + many(5, k => R(40 + k * 6, 112 + k * 12, 130 - k * 12, 9, TAN)) + many(5, i => R(56 + i * 22, 92, 16, 20, '#c9b98a'))],
    ['Magnets', 'night', magnet], ['Toy Story', 'day', toys], ['Madagascar', 'dusk', lemur], ['The Wright Brothers', 'day', plane], ['Fibonacci’s Spiral', 'night', fib],
    ['Elephant Ears', 'dusk', elephantEar], ['Angles', 'day', angle], ['@Neptune'], ['Haiku', 'dusk', haiku], ['Library of Congress', 'night', library],
    ['Seahorse', 'sea', seahorse], ['Ice and Water', 'snow', many(6, i => `<g transform="rotate(${i * 60} 100 96)">${L('M100 96V30M100 52l-14-14M100 52l14-14', W, 6)}</g>`)], ['The Vote', 'day', ballot], ['A Fortnight', 'dusk', calendar('?')], ['@Mount Fuji'],
    ['Sunlight', 'space', sunlight], ['Computer Memory', 'night', floppy], ['Viking Longship', 'water', longship], ['San Marino', 'day', sanmarino], ['LEGO', 'day', bricks],
    ['The Hundred Years’ War', 'dusk', knights], ['Melting Clocks', 'desert', melting], ['Camel', 'desert', camel], ['@Pluto'], ['At Sea', 'water', nautical],
    ['The Grammys', 'night', star(100, 70, 52, GOLD) + R(92, 108, 16, 34, GOLD) + R(68, 140, 64, 26, BLACK, 4)], ['Pi', 'space', pi], ['Canada’s Coast', 'day', coast], ['@Paris'], ['Coral', 'sea', coral],
    ['Mongolia', 'day', ger], ['Istanbul', 'dusk', domes], ['A Dozen Dozen', 'warm', gross], ['Platypus', 'water', platypus], ['The Seasons', 'day', seasons],
    ['Mantis Shrimp', 'sea', shrimp], ['Smallest Bone', 'night', stapes], ['Sputnik', 'space', sputnik], ['Chess', 'warm', chess], ['Brazil', 'day', brazil],
    ['Don Quixote', 'dusk', quixote], ['Owl', 'night', owl], ['Lake Baikal', 'snow', R(0, 110, 200, 60, BLUE) + P('M0 112l50-66l30 38l34-58l60 86z', '#8aa8c8') + P('M114 26l16 23h-30z', W) + R(30, 130, 60, 5, W) + R(110, 148, 70, 5, W)], ['@Surface of the Sun'], ['The Fax Machine', 'night', fax],
    ['The Rosetta Stone', 'desert', rosetta], ['Monopoly', 'dusk', monopoly], ['Penicillin', 'night', penicillin], ['Heptagon', 'dusk', R(50, 40, 100, 100, W, 10) + T(100, 116, 72, '?')], ['Peanuts', 'day', peanut],
    ['Blue Whale', 'sea', whale], ['@Sahara Desert'], ['The Great Depression', 'dusk', depression], ['The Long Road', 'desert', miles], ['Lightning', 'night', bulbBolt],
    ['Inside the Earth', 'space', earthCut], ['The Eiffel Tower', 'dusk', eiffel], ['Angkor Wat', 'warm', angkor], ['Numbers', 'night', primes], ['@Amazon Rainforest'],
    ['Diamond', 'night', diamond], ['@Sydney Harbour'], ['Robots', 'night', robot], ['Triangles', 'day', triangle], ['Turtle', 'sea', turtle],
    ['The Liberty Bell', 'day', bell], ['Spider', 'night', spider], ['Switzerland', 'snow', P('M10 170l70-130l24 44l20-30l66 116z', '#7d8aa5') + P('M80 40l18 33h-35z', W) + flag(150, 70, RED, R(178, 84, 8, 24, W) + R(170, 92, 24, 8, W))], ['Frankenstein', 'night', castle], ['The Soccer Ball', 'day', soccer]
  ];

  // Draws the picture for question number n (the first is 0). Returns the header words.
  function draw(n, seeded) {
    const item = LIST[n];
    if (!item) return null;
    const [name, sky, art] = item;
    if (name[0] === '@') {
      const place = root.Scenes.PLACES.find(p => p[0] === name.slice(1));
      return { name: place[0], hue: place[2], svg: root.Scenes.draw(place, '', seeded) };
    }
    const tint = { day: 205, dusk: 330, night: 225, desert: 32, snow: 205, sea: 180, water: 200, space: 260, warm: 16 }[sky];
    const shadow = E(100, 170, 92, 9, '#0004');
    return { name, hue: tint, svg: `<svg class="view" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">${backdrop(sky)}<g transform="translate(80 545) scale(1.2)">${shadow}${art}</g></svg>` };
  }

  const api = { LIST, draw };
  if (typeof module !== 'undefined') module.exports = api; else root.RockScenes = api;
})(this);
