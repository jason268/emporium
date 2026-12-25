// What the home screen and card games share: saving, haptics, pop-up sheet, messages and scenery.
(function (root) {
  'use strict';
  const E = root.Engine;
  const $ = id => document.getElementById(id);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch (e) {
      // Keep a copy of unreadable data instead of silently overwriting it.
      try { localStorage.setItem(key + '-damaged', localStorage.getItem(key)); } catch (_) {}
      return null;
    }
  }
  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { toast('This browser is not saving progress'); return false; }
  }
  const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  const newSalt = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('');

  // iPhone ticks only when a real finger taps a native switch, so one is laid over each tap target.
  const canTick = 'switch' in HTMLInputElement.prototype;
  function ticker(host) {
    if (!canTick || host.querySelector(':scope > .ticker')) return;
    const s = document.createElement('input');
    s.type = 'checkbox'; s.setAttribute('switch', ''); s.className = 'ticker'; s.tabIndex = -1;
    s.setAttribute('aria-hidden', 'true');
    host.appendChild(s);
  }

  let dismissable = false, open = false;
  function show(html, canClose) {
    dismissable = canClose; open = true;
    $('panel').innerHTML = html; $('panel').scrollTop = 0; $('sheet').hidden = false;
  }
  function close() { open = false; $('sheet').hidden = true; }
  function onSheet(actions) {
    $('sheet').addEventListener('click', e => {
      const b = e.target.closest('[data-do]');
      if (b) actions[b.dataset.do](b.dataset.arg);
      else if (e.target.id === 'sheet' && dismissable) close();
    });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 1900);
  }

  function confetti() {
    if (still.matches) return;
    for (let k = 0; k < 70; k++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      c.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 85% 62%)`;
      document.body.appendChild(c);
      c.animate([
        { transform: 'translateY(-6vh)', opacity: 1 },
        { transform: `translate(${(Math.random() - .5) * 140}px, ${70 + Math.random() * 40}vh) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }
      ], { duration: 1400 + Math.random() * 1200, delay: Math.random() * 350, fill: 'both' }).onfinish = () => c.remove();
    }
  }

  const FACE = { ivory: '#fbf6e8', porcelain: '#ffffff', mint: '#e2f6e6', blush: '#ffeae8', butter: '#fff2bd', lilac: '#eee6ff', ice: '#e0f2ff' };
  const EDGE = { bone: ['#e3d8b9', '#a8986c'], jade: ['#3fae7c', '#17674a'], lacquer: ['#d8434f', '#8c1c2b'], gold: ['#f0c24a', '#a87812'],
    cobalt: ['#4a7be0', '#22448f'], bamboo: ['#d9a15b', '#8a5a24'], plum: ['#a75cc0', '#642c7c'], teal: ['#34b9c4', '#12707a'], onyx: ['#4a4f5c', '#14161c'] };
  const CORNER = { soft: '12% / 9%', square: '5% / 4%', round: '20% / 14%', leaf: '24% 5% / 17% 4%' };
  const FONT = { rounded: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold"', serif: 'ui-serif, "New York", Georgia',
    futura: 'Futura, "Trebuchet MS"', copperplate: 'Copperplate, "Copperplate Gothic Light", serif',
    typewriter: '"American Typewriter", "Courier New"', didot: 'Didot, "Bodoni 72", serif' };

  // A different real place, and matching card colors, for every hand. Returns the place name.
  let drawn = '';
  function scene(salt, number) {
    const theme = E.makeTheme(salt, number, null), view = root.Scenes.pick(salt, number, E.rng);
    const set = (k, v) => document.documentElement.style.setProperty(k, v);
    set('--face', FACE[theme.face]); set('--side1', EDGE[theme.edge][0]); set('--side2', EDGE[theme.edge][1]);
    set('--radius', CORNER[theme.corner]); set('--title-font', FONT[theme.font]); set('--hue', view.hue);
    document.documentElement.dataset.frame = theme.frame;
    if (drawn !== salt + number) {
      drawn = salt + number;
      $('scene').innerHTML = root.Scenes.draw(view.place, view.tint, E.rng('scene' + theme.seed));
    }
    return view.name;
  }

  const stat = (v, label) => `<div class="stat"><b>${v}</b><span>${label}</span></div>`;

  function offline() {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  }

  root.Kit = { $, still, load, store, random, newSalt, canTick, ticker, show, close, onSheet, isOpen: () => open, toast, confetti, scene, stat, offline };
})(this);
