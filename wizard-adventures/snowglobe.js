// Luvun 2 taso 27: lumisadepallon piirros. back = huone, jalusta ja pallon sisus, front = lasin heijastukset hahmon edessä.
const Globe = {
  R(W, H) { return Math.min(.4 * H, .47 * W); },
  geo(W, H) { const R = this.R(W, H), cy = W < H ? 2.2 : .75, y0 = cy - .52 * R; return { R, cy, y0, half: R * .84 }; },
  canvas(W, H, px) { const c = document.createElement('canvas'), s = Math.min(px / Math.max(W, H), 90); c.width = W * s; c.height = H * s; const g = c.getContext('2d'); g.setTransform(s, 0, 0, -s, c.width / 2, c.height / 2); return [c, g]; }, // maailman yksiköt, y ylöspäin
  back(W, H, px) {
    const [c, g] = this.canvas(W, H, px), { R, cy, y0 } = this.geo(W, H); let sd = 7; const rn = (a, b) => { sd = (sd * 16807) % 2147483647; return a + sd / 2147483647 * (b - a); };
    const lin = (a, b, ...s) => { const q = g.createLinearGradient(0, a, 0, b); s.forEach((x, i) => q.addColorStop(i / (s.length - 1), x)); return q; };
    const rad = (x, y, r, ...s) => { const q = g.createRadialGradient(x, y, 0, x, y, r); s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
    const poly = (p, f) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); }, disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    // Hämärä huone ja sen epätarkat valot
    const T = cy - R * .82; g.fillStyle = lin(H / 2, T, '#1d1626', '#3a2230', '#5b3328'); g.fillRect(-W / 2, -H / 2, W, H);
    for (let i = 0; i < 46; i++) { const x = rn(-W / 2, W / 2), y = rn(T + .6, H / 2), r = rn(.35, 1.3), k = ['255,176,84', '255,120,70', '255,214,150', '130,170,255'][i % 4], q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${k},.2)`); q.addColorStop(.8, `rgba(${k},.26)`); q.addColorStop(1, `rgba(${k},0)`); disc(x, y, r, q); }
    g.fillStyle = lin(T, -H / 2, '#7a4527', '#4c2a1a', '#27150f'); g.fillRect(-W / 2, -H / 2, W, T + H / 2);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 2 ? '255,190,120' : '20,8,4'},${rn(.03, .1)})`; g.fillRect(rn(-W / 2, W / 2) - 4, rn(-H / 2, T), rn(3, 12), rn(.02, .09)); }
    disc(0, cy, R * 1.5, rad(0, cy, R * 1.5, 'rgba(130,180,255,.35)', 'rgba(130,180,255,.24)', 'rgba(130,180,255,0)'));
    // Jalusta
    g.save(); g.translate(0, cy - R * 1.16); g.scale(1, .13); disc(0, 0, R * .98, rad(0, 0, R * .98, 'rgba(0,0,0,.75)', 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)')); g.restore();
    const side = (...s) => { const q = g.createLinearGradient(-R * .8, 0, R * .8, 0); s.forEach((x, i) => q.addColorStop(i / (s.length - 1), x)); return q; }, wood = side('#2a120b', '#8a4a26', '#c27a43', '#7a3d1f', '#220e08'), brass = side('#5a3a10', '#e0aa4a', '#fff0b8', '#c98f32', '#4a2e0c');
    const ring = (a, b, y1, y2, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(-a, y1); g.quadraticCurveTo(0, y1 - .12 * R, a, y1); g.lineTo(b, y2); g.quadraticCurveTo(0, y2 - .12 * R, -b, y2); g.closePath(); g.fill(); };
    const Y = cy - R * .8; ring(R * .6, R * .74, Y, Y - R * .3, wood); ring(R * .74, R * .76, Y - R * .29, Y - R * .37, brass); ring(R * .59, R * .62, Y + R * .04, Y - R * .03, brass);
    // Pallon sisus
    g.save(); g.beginPath(); g.arc(0, cy, R, 0, 7); g.clip(); g.fillStyle = lin(cy + R, y0, '#0e1a44', '#234a86', '#6b8fc4', '#f3c9b4'); g.fillRect(-R, cy - R, 2 * R, 2 * R);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${rn(.25, .9)})`; const s = rn(.03, .09); g.fillRect(rn(-R, R), rn(cy + R * .1, cy + R), s, s); }
    const mx = R * .42, my = cy + R * .52; disc(mx, my, R * .4, rad(mx, my, R * .4, 'rgba(255,244,214,.55)', 'rgba(255,244,214,.12)', 'rgba(255,244,214,0)')); disc(mx, my, R * .085, '#fff6dc'); disc(mx - .1, my + .08, R * .022, '#efe0bd');
    for (const [b, h, col, n] of [[.42, .36, '#8fa9d6', 6], [.22, .3, '#6d8bc2', 8]]) { let x = -R * 1.1; const st = R * 2.4 / n; for (let i = 0; i <= n; i++, x += st) { const t = y0 + R * (b + rn(0, h)), w = st * rn(.8, 1.15); poly([[x - w, y0], [x, t], [x + w, y0]], col); const k = (t - y0) * .3, f = k / (t - y0) * w; poly([[x - f, t - k], [x - f * .45, t - k * .7], [x - f * .1, t - k * 1.15], [x + f * .4, t - k * .75], [x + f, t - k], [x, t]], '#eef4ff'); } }
    g.fillStyle = '#a9c0e4'; g.beginPath(); g.moveTo(-R, y0 - 1); for (let i = 0; i <= 40; i++) { const x = -R + i / 20 * R; g.lineTo(x, y0 + R * (.13 + .035 * Math.sin(x * .7) + .02 * Math.sin(x * 1.9 + 1))); } g.lineTo(R, y0 - 1); g.fill();
    const pine = (x, y, s) => { g.fillStyle = '#3a2418'; g.fillRect(x - s * .05, y, s * .1, s * .2); for (let i = 0; i < 4; i++) { const b = y + s * (.14 + i * .2), w = s * (.36 - i * .075); poly([[x - w, b], [x, b + s * .38], [x + w, b]], i % 2 ? '#1c4a4c' : '#17403f'); poly([[x - w * .72, b + s * .11], [x, b + s * .38], [x + w * .5, b + s * .19], [x + w * .1, b + s * .16], [x - w * .25, b + s * .2]], '#eaf2ff'); } };
    for (let i = 0; i < 13; i++) { const x = (-.88 + i * .147) * R; if (x > -.62 * R && x < -.12 * R) continue; pine(x + rn(-.2, .2), y0 + R * rn(.04, .1), R * rn(.24, .4)); }
    // Mökki, jonka ikkunoissa on valo
    const hx = -R * .37, hy = y0 + R * .03, u = R * .1; disc(hx, hy + u, u * 4.2, rad(hx, hy + u, u * 4.2, 'rgba(255,184,90,.5)', 'rgba(255,184,90,0)')); g.fillStyle = '#4a2c1d'; g.fillRect(hx + u * .75, hy + 2.2 * u, u * .5, u * 1.3); g.fillStyle = '#eef4ff'; g.fillRect(hx + u * .68, hy + 3.4 * u, u * .64, u * .18);
    g.fillStyle = '#6b3e26'; g.fillRect(hx - 1.6 * u, hy, 3.2 * u, 1.8 * u); g.fillStyle = 'rgba(30,12,6,.35)'; for (let i = 1; i < 6; i++) g.fillRect(hx - 1.6 * u, hy + i * .3 * u, 3.2 * u, .04 * u);
    poly([[hx - 2 * u, hy + 1.65 * u], [hx, hy + 3.2 * u], [hx + 2 * u, hy + 1.65 * u]], '#6b3e26'); poly([[hx - 2.15 * u, hy + 1.6 * u], [hx, hy + 3.5 * u], [hx + 2.15 * u, hy + 1.6 * u], [hx + 1.85 * u, hy + 1.5 * u], [hx, hy + 2.95 * u], [hx - 1.85 * u, hy + 1.5 * u]], '#f4f8ff');
    for (const d of [-.95, .95]) { g.fillStyle = '#ffc75a'; g.fillRect(hx + d * u - .32 * u, hy + .7 * u, .64 * u, .64 * u); g.fillStyle = '#5a321e'; g.fillRect(hx + d * u - .03 * u, hy + .7 * u, .06 * u, .64 * u); g.fillRect(hx + d * u - .32 * u, hy + .99 * u, .64 * u, .06 * u); } g.fillStyle = '#8c2f2a'; g.fillRect(hx - .3 * u, hy, .6 * u, 1.15 * u);
    // Paljas maa irtolumen alla: routainen nurmi ja kivet, jotta puhdas kohta erottuu
    g.fillStyle = lin(y0 + .12, cy - R, '#5f7a62', '#3b5548', '#22342f', '#141f22'); g.fillRect(-R, cy - R, 2 * R, y0 + .06 - cy + R);
    for (let i = 0; i < 150; i++) { const x = rn(-R, R), y = y0 - rn(-.02, R * .4); g.fillStyle = ['#7f9a78', '#4b6a56', '#2c463d', '#93aa8c'][i % 4]; g.fillRect(x, y, rn(.06, .3), .06); }
    for (let i = 0; i < 34; i++) { const x = rn(-R, R), y = y0 - rn(.25, R * .4), w = rn(.2, .6); g.fillStyle = '#26353a'; g.fillRect(x, y - .07, w, w * .45); g.fillStyle = ['#7c8a92', '#66747d', '#8f9aa0'][i % 3]; g.fillRect(x, y, w, w * .4); }
    const q = g.createRadialGradient(0, cy, R * .7, 0, cy, R); q.addColorStop(0, 'rgba(8,14,40,0)'); q.addColorStop(.8, 'rgba(8,14,40,.28)'); q.addColorStop(1, 'rgba(8,14,40,.7)'); g.fillStyle = q; g.fillRect(-R, cy - R, 2 * R, 2 * R); g.restore(); return c;
  },
  front(W, H, px) {
    const [c, g] = this.canvas(W, H, px), { R, cy } = this.geo(W, H), arc = (r, a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(0, cy, r, a, b); g.stroke(); };
    const q = g.createRadialGradient(0, cy, R * .86, 0, cy, R); q.addColorStop(0, 'rgba(210,232,255,0)'); q.addColorStop(.75, 'rgba(210,232,255,.1)'); q.addColorStop(1, 'rgba(230,244,255,.4)'); g.fillStyle = q; g.beginPath(); g.arc(0, cy, R, 0, 7); g.fill();
    if ('filter' in g) g.filter = 'blur(3px)'; arc(R * .9, 2.2, 2.95, R * .05, 'rgba(255,255,255,.34)'); arc(R * .9, 1.98, 2.08, R * .05, 'rgba(255,255,255,.3)'); arc(R * .93, 5.5, 6.05, R * .025, 'rgba(255,214,160,.3)');
    const w = g.createLinearGradient(-R * .6, cy + R * .7, -R * .2, cy + R * .2); w.addColorStop(0, 'rgba(255,255,255,.16)'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.beginPath(); g.ellipse(-R * .42, cy + R * .5, R * .36, R * .2, .75, 0, 7); g.fill(); return c;
  }
};
