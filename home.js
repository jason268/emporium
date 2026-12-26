// The home screen: pick a game. Each game keeps its own stats; this only reads them.
(function () {
  'use strict';
  const Kit = window.Kit;
  // Fills in each game's record under its name.
  function draw() {
    const mahjong = Kit.load('mahjong-save-v1');
    if (mahjong) Kit.$('about-mahjong').textContent = `Level ${mahjong.level} · ${mahjong.totals.cleared} cleared`;
    for (const game of ['spades', 'euchre', 'hearts']) {
      const s = Kit.load(`emporium-${game}-v1`);
      if (!s || !s.stats) continue;
      const sum = key => s.stats.byLevel.reduce((n, x) => n + x[key], 0);
      const g = s.game && s.game.phase !== 'over' ? ' · game in progress' : '';
      Kit.$('about-' + game).textContent = `${sum('won')} won, ${sum('lost')} lost${g}`;
    }
    const solo = Kit.load('emporium-solitaire-v1');
    if (solo && solo.stats) {
      const sum = key => Object.values(solo.stats.modes).reduce((n, x) => n + x[key], 0);
      Kit.$('about-solitaire').textContent = `${sum('won')} won of ${sum('played')} played`;
    }
    const rocks = Kit.load('emporium-rocks-v1');
    const played = rocks ? Object.values(rocks.days).filter(d => d.done) : [];
    if (played.length) Kit.$('about-rocks').textContent = `${played.length} played · average ${Math.round(played.reduce((n, d) => n + d.score, 0) / played.length)}`;
  }
  if (Kit.still.matches) document.querySelectorAll('#title animate').forEach(a => a.remove());
  // The poster stays put: a swipe must not drag or bounce it.
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  draw();
  // Coming back with the Back button shows the page as it was, so refresh it.
  window.addEventListener('pageshow', e => { if (e.persisted) draw(); });
  document.querySelectorAll('.game').forEach(a => Kit.ticker(a));
  document.querySelectorAll('.game .ticker').forEach(s => s.addEventListener('click', () => setTimeout(() => { location.href = s.parentElement.href; }, 60)));
  Kit.offline();
})();
