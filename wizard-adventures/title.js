// Alkunäyttö: pelin nimi jättimäisinä, umpeen turvonneina kirjaimina, jotka liukuvat ruudun poikki oikealta vasemmalle.
const Title = (() => {
  const TEXT = 'WIZARD ADVENTURES', SHOWN = 4.5, PACE = 1.25; // kirjaimia kerralla näkyvissä, sekuntia kirjainta kohti
  const WIDE = { W: 1.32, I: .6, A: 1.06, V: 1.06, E: .9, N: 1.08, T: .96, ' ': .5 };
  // Pisteet murto-osina leveydestä ja korkeudesta. a, b = pystyraon reunat, u, v = vaakaraon puolikas korkeussuunnassa.
  const GLYPH = {
    W: () => [[[0, 0], [.27, 0], [.345, .6], [.4, .12], [.6, .12], [.655, .6], [.73, 0], [1, 0], [.87, 1], [.58, 1], [.5, .74], [.42, 1], [.13, 1]]],
    I: () => [[[0, 0], [1, 0], [1, 1], [0, 1]]],
    Z: () => [[[0, 0], [1, 0], [1, .36], [.56, .68], [1, .68], [1, 1], [0, 1], [0, .64], [.44, .32], [0, .32]]],
    A: (a, b) => [[[.2, 0], [.8, 0], [1, 1], [b, 1], [b, .76], [a, .76], [a, 1], [0, 1]], [[a, .3], [b, .3], [b, .5], [a, .5]]],
    R: (a, b) => [[[0, 0], [.78, 0], [1, .11], [1, .43], [.86, .53], [1, .63], [1, 1], [b, 1], [b, .7], [a, .7], [a, 1], [0, 1]], [[a, .24], [b, .24], [b, .4], [a, .4]]],
    D: (a, b) => [[[0, 0], [.66, 0], [1, .17], [1, .83], [.66, 1], [0, 1]], [[a, .27], [b, .27], [b, .73], [a, .73]]],
    V: () => [[[0, 0], [.4, 0], [.5, .56], [.6, 0], [1, 0], [.74, 1], [.26, 1]]],
    E: (a, b, u) => [[[0, 0], [1, 0], [1, .33 - u], [.48, .33 - u], [.48, .33 + u], [1, .33 + u], [1, .67 - u], [.48, .67 - u], [.48, .67 + u], [1, .67 + u], [1, 1], [0, 1]]],
    N: () => [[[0, 0], [.42, 0], [.64, .46], [.64, 0], [1, 0], [1, 1], [.58, 1], [.36, .54], [.36, 1], [0, 1]]],
    T: () => [[[0, 0], [1, 0], [1, .3], [.77, .3], [.77, 1], [.23, 1], [.23, .3], [0, .3]]],
    U: (a, b) => [[[0, 0], [a, 0], [a, .7], [b, .7], [b, 0], [1, 0], [1, .87], [.8, 1], [.2, 1], [0, .87]]],
    S: (a, b, u) => [[[.18, 0], [1, 0], [1, .33 - u], [.5, .33 - u], [.5, .33 + u], [1, .33 + u], [1, .9], [.82, 1], [0, 1], [0, .67 + u], [.5, .67 + u], [.5, .67 - u], [0, .67 - u], [0, .1]]]
  };
  const root = document.getElementById('title'), svg = root.querySelector('svg'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let anim, done, ask; const help = document.getElementById('help');
  function draw() {
    if (root.hidden) return;
    const vw = innerWidth, h = svg.parentNode.clientHeight, pitch = vw / SHOWN, r = pitch * .055, slit = pitch * .06, deep = pitch * .075, gap = pitch * .03;
    let x = 0, d = ''; const f = n => n.toFixed(1);
    for (const ch of TEXT) {
      const w = (WIDE[ch] || 1) * pitch, g = GLYPH[ch];
      if (g) { // muoto piirretään pyöristyssäteen verran pienempänä, ja paksu ääriviiva turvottaa sen täyteen kokoon
        const iw = w - gap - 2 * r, ih = h - deep - 2 * r, k = (slit / 2 + r) / iw;
        for (const p of g(.5 - k, .5 + k, (slit / 2 + r) / ih)) d += 'M' + p.map(([a, b]) => f(x + r + a * iw) + ' ' + f(r + b * ih)).join('L') + 'Z';
      }
      x += w;
    }
    const W = Math.ceil(x + deep), n = Math.max(4, Math.ceil(deep / 2)), use = (o, c) => `<use href="#tp" x="${f(o)}" y="${f(o)}" fill="${c}" stroke="${c}"/>`;
    let s = `<defs><path id="tp" d="${d}" fill-rule="evenodd" stroke-width="${f(2 * r)}" stroke-linejoin="round"/><linearGradient id="tg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${h}"><stop offset="0" stop-color="#ffe06a"/><stop offset=".55" stop-color="#ffc928"/><stop offset="1" stop-color="#f58a1f"/></linearGradient></defs>`;
    for (let i = n; i > 0; i--) s += use(deep * i / n, i === n ? '#2a1150' : '#5b2a9d');
    s += use(0, 'url(#tg)'); svg.innerHTML = s; svg.setAttribute('viewBox', `0 0 ${W} ${h}`);
    const at = anim ? anim.effect.getComputedTiming().progress : 0; anim?.cancel();
    if (calm) { svg.style.width = '94vw'; svg.style.height = 'auto'; svg.style.margin = 'auto'; return; } // vähennetty liike: koko nimi paikallaan
    svg.style.width = W + 'px'; svg.style.height = h + 'px';
    const T = (W + vw) / pitch * PACE * 1000;
    anim = svg.animate([{ transform: `translate3d(${vw}px,0,0)` }, { transform: `translate3d(${-W}px,0,0)` }], { duration: T, iterations: Infinity }); anim.currentTime = at * T;
  }
  function hide() { if (root.hidden) return false; root.hidden = true; anim?.cancel(); return true; }
  const go = () => { if (hide()) done(); };
  root.addEventListener('click', go); help.addEventListener('click', e => { e.stopPropagation(); if (hide()) ask(); });
  addEventListener('keydown', e => {
    if (root.hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(Shift|Control|Alt|Meta|Tab|CapsLock|F\d+)/.test(e.key)) return;
    if (e.target === help && (e.key === 'Enter' || e.key === ' ')) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.key === '?') help.click(); else go();
  }, true);
  addEventListener('resize', draw);
  return { show(play, how) { done = play; ask = how; root.hidden = false; draw(); root.querySelector('button:last-child').focus({ preventScroll: true }); }, hide };
})();
