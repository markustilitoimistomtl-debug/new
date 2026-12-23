// Luvun 2 taso 27: lumisadepallon kuva (globe-img.js, 1672 x 941) ja pallon mitat. Kapealla ruudulla kuvaa jatketaan: pallon laki ylös, jalusta ja hanki alas.
const Globe = {
  img: null,
  load(done) { if (this.img) return; const i = this.img = new Image(); i.onload = done; i.src = GLOBE_IMG; },
  ready() { return !!this.img && this.img.naturalWidth > 0; },
  // s = maailman yksikköä kuvapisteessä, top = kuvan yläreunan korkeus maailmassa
  geo(W, H) { const s = Math.max(W / 1672, Math.min(H / 941, W / 1340)), gap = H - 941 * s, top = gap > 0 ? H / 2 - gap * .42 : -H / 2 + 941 * s, y = v => top - v * s; return { s, top, R: 590 * s, cy: y(462), y0: y(836), half: 455 * s, smoke: [277 * s, y(362)] }; },
  back(W, H, px) {
    const c = document.createElement('canvas'), k = Math.min(px / Math.max(W, H), 90), { s, top } = this.geo(W, H), g = c.getContext('2d'); c.width = W * k; c.height = H * k;
    const q = s * k, X = c.width / 2 - 836 * q, Y = (H / 2 - top) * k, iw = 1672 * q, ih = 941 * q, lin = (a, b, ...st) => { const l = g.createLinearGradient(0, a, 0, b); st.forEach((x, i) => l.addColorStop(i / (st.length - 1), x)); return l; };
    if (Y <= 1) { g.drawImage(this.img, X, Y, iw, ih); return c; }
    const cx = c.width / 2, el = (dx, dy) => { g.beginPath(); g.ellipse(cx, Y + 465 * q, (637 + dx) * q, (577 + dy) * q, 0, 0, 7); };
    g.fillStyle = lin(0, Y + 60 * q, '#010f36', '#04246a'); g.fillRect(0, 0, c.width, Y + 80 * q);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(200,225,255,${.15 + (i * 37 % 60) / 100})`; const z = (1 + i % 3) * c.width / 900; g.fillRect(i * 733 % 997 / 997 * c.width, i * 389 % 991 / 991 * (Y - 100 * q), z, z); }
    g.save(); el(0, 0); g.clip(); g.fillStyle = lin(Y - 112 * q, Y + 60 * q, '#0a3f96', '#094498'); g.fillRect(0, 0, c.width, Y + 80 * q); g.restore();
    // kuva, jonka yläreuna häipyy pehmeästi
    const t = document.createElement('canvas'), h = t.getContext('2d'); t.width = c.width; t.height = Math.ceil(ih); h.drawImage(this.img, X, 0, iw, ih); h.globalCompositeOperation = 'destination-out'; const f = h.createLinearGradient(0, 0, 0, 70 * q); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = f; h.fillRect(0, 0, t.width, 70 * q);
    const by = Y + ih; g.fillStyle = lin(by - 4, c.height, '#3d82ed', '#2a62c4', '#12367f', '#081d4c'); g.fillRect(0, by - 2, c.width, c.height - by + 2); g.drawImage(t, 0, Y);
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
