// Luvun 2 taso 27: lumisadepallon kuva (globe-img.js, 1672 x 941) ja pallon mitat. Kapealla ruudulla kuvaa jatketaan: pallon laki ylös, jalusta ja hanki alas.
const Globe = {
  img: null,
  load(done) { if (this.img) return; const i = this.img = new Image(); i.onload = done; i.src = GLOBE_IMG; },
  ready() { return !!this.img && this.img.naturalWidth > 0; },
  // s = maailman yksikköä kuvapisteessä, top = kuvan yläreunan korkeus maailmassa
  // ring = taso 28: koko kupu näkyy, ja reitti kiertää lasin sisäpintaa
  ring: false,
  geo(W, H) { const r = this.ring, s = r ? Math.min(H / 1200, W / 1340) : Math.max(W / 1672, Math.min(H / 941, W / 1340)), gap = H - 941 * s, top = r ? H / 2 - 128 * s - (H - 1200 * s) * .42 : gap > 0 ? H / 2 - gap * .42 : -H / 2 + 941 * s, y = v => top - v * s; return { s, top, R: 590 * s, cy: y(462), y0: y(836), half: 455 * s, smoke: [277 * s, y(362)] }; },
  // Suljettu reitti kaaren pituuden mukaan: hanki alhaalla, muualla lasi. u = 0 keskellä hankea, kasvaa vastapäivään. at(u, h) = [x, y, kulma], h = korkeus pinnasta kohti kuvun keskustaa
  path(W, H) {
    const key = W + 'x' + H; if (this.pk === key) return this.p; this.pk = key; const { s, y0, top } = this.geo(W, H), cy = top - 465 * s, N = 720, raw = [], len = [0];
    for (let i = 0; i <= 4000; i++) { const a = -Math.PI / 2 + i / 4000 * 2 * Math.PI; raw.push([600 * s * Math.cos(a), Math.max(y0, cy + 545 * s * Math.sin(a))]); if (i) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); }
    const L0 = len[4000], pts = []; for (let i = 0, j = 0; i < N; i++) { const d = i / N * L0; while (len[j + 1] < d) j++; const k = (d - len[j]) / (len[j + 1] - len[j] || 1); pts.push([0, 1].map(c => raw[j][c] + (raw[j + 1][c] - raw[j][c]) * k)); }
    const soft = (a, w) => a.map((_, i) => { let x = 0, y = 0; for (let k = -w; k <= w; k++) { const p = a[(i + k + N) % N]; x += p[0]; y += p[1]; } return [x / (2 * w + 1), y / (2 * w + 1)]; }), P = soft(soft(pts, 10), 10), T = soft(P.map((_, i) => { const a = P[(i + 1) % N], b = P[(i + N - 1) % N], l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; }), 8);
    let L = 0; P.forEach((p, i) => { const q = P[(i + 1) % N]; L += Math.hypot(q[0] - p[0], q[1] - p[1]); });
    return this.p = { L, at(u, h = 0) { const f = ((u / L % 1) + 1) % 1 * N, i = f | 0, k = f - i, j = (i + 1) % N, m = (A, c) => A[i % N][c] + (A[j][c] - A[i % N][c]) * k, tx = m(T, 0), ty = m(T, 1), l = Math.hypot(tx, ty); return [m(P, 0) - ty / l * h, m(P, 1) + tx / l * h, Math.atan2(ty, tx)]; } };
  },
  back(W, H, px) {
    const c = document.createElement('canvas'), k = Math.min(px / Math.max(W, H), 90), { s, top } = this.geo(W, H), g = c.getContext('2d'); c.width = W * k; c.height = H * k;
    const q = s * k, X = Math.round(c.width / 2 - 836 * q), Y = Math.round((H / 2 - top) * k), iw = c.width - 2 * X, ih = 941 * q, lin = (a, b, ...st) => { const l = g.createLinearGradient(0, a, 0, b); st.forEach((x, i) => l.addColorStop(i / (st.length - 1), x)); return l; };
    if (Y <= 1) { g.drawImage(this.img, X, Y, iw, ih); return c; }
    const cx = c.width / 2, el = (dx, dy) => { g.beginPath(); g.ellipse(cx, Y + 465 * q, (637 + dx) * q, (577 + dy) * q, 0, 0, 7); };
    const stars = () => { for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(200,225,255,${.15 + (i * 37 % 60) / 100})`; const z = (1 + i % 3) * c.width / 900; g.fillRect(i * 733 % 997 / 997 * c.width, i * 389 % 991 / 991 * (Y - 100 * q), z, z); } };
    const flip = (sy, sh, y0, fade) => { // peilaa kuvan reunakaistan jatkeeksi ja häivyttää sen; fade = 1 alas, -1 ylös
      const m = document.createElement('canvas'), n = m.getContext('2d'), hh = Math.ceil(sh * q); m.width = c.width; m.height = hh; n.translate(0, hh); n.scale(1, -1); n.drawImage(t, 0, sy * q, c.width, sh * q, 0, 0, c.width, hh); n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'destination-in'; const l = n.createLinearGradient(0, fade > 0 ? 0 : hh, 0, fade > 0 ? hh : 0); l.addColorStop(0, '#000'); l.addColorStop(.25, 'rgba(0,0,0,.9)'); l.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = l; n.fillRect(0, 0, c.width, hh); g.drawImage(m, 0, y0); };
    // kuva, jonka yläreuna häipyy pehmeästi
    const t = document.createElement('canvas'), h = t.getContext('2d'); t.width = c.width; t.height = Math.ceil(ih); h.drawImage(this.img, X, 0, iw, ih);
    if (X > 0) for (const [x, sx] of [[X, 0], [X + iw + X, 1487]]) { h.save(); h.translate(x, 0); h.scale(-1, 1); h.drawImage(this.img, sx, 0, 185, 941, 0, 0, X, ih); h.restore(); } // leveällä ruudulla sumea metsä jatkuu peilattuna
    const by = Y + ih; g.fillStyle = lin(by - 4, c.height, '#3d82ed', '#2a62c4', '#12367f', '#081d4c'); g.fillRect(0, by - 2, c.width, c.height - by + 2); g.drawImage(t, 0, Y);
    // taivas kuvan yläpuolella: kuvan ylärivin värit jatkuvat ylös ja tummuvat, pallon sisällä kuva peilautuu
    const l0 = Math.round(X + 350 * q), r0 = Math.round(X + 1335 * q), pick = x => { const d = h.getImageData(Math.round(x), 1, 1, 1).data; return `rgba(${d[0]},${d[1]},${d[2]},.2)`; }, sky = g.createLinearGradient(l0, 0, r0, 0); sky.addColorStop(0, pick(l0)); sky.addColorStop(1, pick(r0));
    g.drawImage(t, 0, 0, l0, 2, 0, 0, l0, Y); g.drawImage(t, r0, 0, c.width - r0, 2, r0, 0, c.width - r0, Y); g.fillStyle = sky; g.fillRect(l0, 0, r0 - l0, Y); g.fillStyle = lin(Y, Math.max(-Y, Y - 420 * q), 'rgba(1,12,48,0)', 'rgba(1,12,48,.3)'); g.fillRect(0, 0, c.width, Y); stars();
    g.save(); g.beginPath(); g.rect(0, 0, c.width, Y); g.clip(); el(0, 0); g.clip(); g.clearRect(0, 0, c.width, Y); flip(0, 150, Y - Math.ceil(150 * q), -1); g.restore(); flip(811, 130, by - 1, 1);
    // lasin laki
    g.save(); g.beginPath(); g.rect(0, 0, c.width, Y + 46 * q); g.clip(); for (const [d, w, col] of [[-26, 46, 'rgba(110,175,255,.16)'], [-10, 20, 'rgba(150,200,255,.3)'], [-34, 5, 'rgba(190,222,255,.35)'], [-18, 4, 'rgba(205,230,255,.5)'], [-3, 5, 'rgba(225,240,255,.8)']]) { el(d, d); g.lineWidth = w * q; g.strokeStyle = col; g.stroke(); } g.restore();
    // jalusta
    const w = 418 * q, side = (...st) => { const l = g.createLinearGradient(cx - w * 1.2, 0, cx + w * 1.2, 0); st.forEach((x, i) => l.addColorStop(i / (st.length - 1), x)); return l; }, wood = side('#170b10', '#4a2a22', '#8a5638', '#43241d', '#12080d'), ring = (a, b, y1, y2, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx - a, y1); g.quadraticCurveTo(cx, y1 + 34 * q, cx + a, y1); g.lineTo(cx + b, y2); g.quadraticCurveTo(cx, y2 + 44 * q, cx - b, y2); g.fill(); };
    const sh = g.createRadialGradient(0, 0, 0, 0, 0, w * 1.5); sh.addColorStop(0, 'rgba(2,8,30,.8)'); sh.addColorStop(.7, 'rgba(2,8,30,.55)'); sh.addColorStop(1, 'rgba(2,8,30,0)'); g.save(); g.translate(cx, by + 150 * q); g.scale(1, .17); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, w * 1.5, 0, 7); g.fill(); g.restore();
    ring(w, w * 1.03, by - 22 * q, by + 12 * q, wood); ring(w * 1.03, w * 1.16, by + 10 * q, by + 118 * q, wood); ring(w * 1.15, w * 1.18, by + 114 * q, by + 146 * q, side('#1c2b52', '#7fa6e8', '#e8f3ff', '#6f97dc', '#16234a'));
    g.fillStyle = '#e4efff'; g.beginPath(); g.moveTo(cx - w, by - 22 * q); g.quadraticCurveTo(cx, by + 12 * q, cx + w, by - 22 * q); g.quadraticCurveTo(cx + w * .6, by + 14 * q, cx + w * .3, by + 6 * q); g.quadraticCurveTo(cx, by + 30 * q, cx - w * .4, by + 8 * q); g.quadraticCurveTo(cx - w * .7, by + 16 * q, cx - w, by - 22 * q); g.fill();
    return c;
  }
};
