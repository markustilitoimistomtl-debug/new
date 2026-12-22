// Jokitasojen kuvat ja oliot: maisema, pikselikivet, putoavat lohkareet ja hyppivät 3D-kalat.
const River = (() => {
  const T = THREE, TOP = .5; // joen yläreuna kuvassa ylhäältä laskettuna
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pixelTex = c => { const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t; };

  /* Tason 8 piirretty pikselimaisema. Maski kertoo, missä joki on (valkoinen = jokea). */
  function scene() {
    const W = 448, H = 252, c = canvas(W, H), m = canvas(W, H), g = c.getContext('2d'), k = m.getContext('2d'), R = rng(5), P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w, h); };
    const sky = ['#7fc4ea', '#97d2ee', '#b3dff1', '#cfeaf2', '#e8f3ec']; for (let y = 0; y < 90; y++) for (let x = 0; x < W; x++) { const q = y / 90 * 4 + ((x + y) % 2 ? .28 : -.22); P(x, y, 1, 1, sky[Math.max(0, Math.min(4, Math.round(q)))]); }
    for (let i = 0; i < 7; i++) { const x = R() * W, y = 8 + R() * 34; for (let j = 0; j < 9; j++) { const w = 10 + R() * 26, d = R() * 5; P(x + R() * 46 - 23, y + d, w, 4, d > 3 ? '#dcebf2' : '#ffffff'); } }
    let hy = 62; for (let x = 0; x < W; x++) { hy += Math.round((R() - .5) * 2.4 + (58 - hy) * .03); P(x, hy, 1, 60, '#7fa9ad'); P(x, hy + 9 + (x % 3), 1, 50, '#6a9a98'); }
    const pine = (x, y, h, cols) => { for (let r = 0; r < h; r++) { const s = r % 7, w = Math.max(1, Math.round((r / h) * h * .34 * (.62 + s * .07))); for (let i = -w; i <= w; i++) P(x + i, y - h + r, 1, 1, i < -w * .3 ? cols[2] : i > w * .45 ? cols[0] : cols[1]); } P(x, y, 1, 3, '#3a2a22'); };
    for (const [y, a, b, n, cols] of [[92, 22, 34, 70, ['#386a62', '#457c6d', '#5a9179']], [104, 30, 48, 52, ['#24524a', '#2f6656', '#458067']], [116, 36, 62, 36, ['#153b35', '#1f4f41', '#357056']]]) for (let i = 0; i < n; i++) pine((i + R() * .8) * W / n, y + R() * 4, a + R() * (b - a), cols);
    const shore = x => 125 + Math.sin(x * .045) * 2.6 + Math.sin(x * .13 + 1) * 1.6;
    for (let x = 0; x < W; x++) { const s = shore(x) | 0; P(x, 112 + (x * 7 % 3), 1, 6, '#3f7d3f'); P(x, 115 + (x * 5 % 3), 1, s - 115, '#69a34c'); P(x, 119 + (x * 11 % 4), 1, s - 119, x * 13 % 5 ? '#c9ae7a' : '#b3965f'); P(x, s - 1, 1, 1, '#8a7148'); P(x, s, 1, H - s, '#4f9fc0'); k.fillStyle = '#fff'; k.fillRect(x, s, 1, H - s); }
    for (let i = 0; i < 80; i++) { const x = R() * W, w = 2 + R() * 6 | 0, y = shore(x) - 3 - R() * 3; P(x, y, w, 2, '#8d9298'); P(x, y - 1, w - 1, 1, '#c3c7c8'); }
    for (let i = 0; i < 420; i++) { const y = 130 + R() * 120, w = 3 + (y - 126) * .16 * R(); P(R() * W, y, w, 1, R() < .5 ? '#ffffff' : '#1f6f9c'); }
    // Pikselikaislikko rantaviivan päälle: tuppaita ja harvempia kohtia, latvat vedenpinnan yläpuolella
    for (let x = 0; x < W; x++) { const n = .5 + .5 * Math.sin(x * .07 + 1) * Math.sin(x * .023) + .3 * Math.sin(x * .31); if (R() > .2 + n * .65) continue; const y0 = (shore(x) | 0) + 1 + (R() * 5 | 0), h = 5 + (R() * 8 * (.5 + n * .6) | 0), lean = R() < .5 ? -1 : 1, c = ['#3f7d3f', '#5b8f3c', '#8aa84a', '#b7a85a'][R() * 4 | 0];
      for (let i = 0; i < h; i++) { const px = x + (i > h * .65 ? lean : 0), py = y0 - i; P(px, py, 1, 1, i < 2 ? '#2c5a3a' : i > h - 3 ? '#c3cf72' : c); k.fillStyle = '#000'; k.fillRect(px, py, 1, 1); } if (R() < .07) { P(x + lean, y0 - h - 2, 1, 3, '#7a4a28'); k.fillRect(x + lean, y0 - h - 2, 1, 3); }
      if (R() < .5) { P(x, y0 + 1, 1, 1 + R() * 2 | 0, '#8fd6d8'); k.fillStyle = '#777'; k.fillRect(x, y0 + 1, 1, 2); } }
    const wrap = t => { t.wrapS = T.MirroredRepeatWrapping; return t; };
    return { city: wrap(pixelTex(c)), mask: wrap(pixelTex(m)) };
  }

  /* SNES-tyylinen kivi: neljä harmaan sävyä, rasterivarjostus, sammalta ja vaahtoa vesirajassa. Leveys ja korkeus pikseleinä. */
  const TONES = [['#2b2f3d', '#4a5062', '#737a8c', '#a2a9b6', '#d6dbe0'], ['#33291f', '#5a4a3c', '#86735e', '#b39f84', '#e0d2b8'], ['#202c33', '#3b5058', '#5f7a80', '#8fa9aa', '#c8dbd6']];
  function rock(w, h, seed, wet) {
    const R = rng(seed), ton = TONES[seed % 3], frames = [0, 1].map(() => canvas(w, h)), bump = Array.from({ length: 9 }, () => R() * 2.2), moss = R() < .6;
    const inside = (x, y) => { const u = (x + .5) / w * 2 - 1, e = wet ? 5 : 2.1, v = wet ? (h - y) / h : 1 - Math.abs((y + .5) / h * 2 - 1); if (!wet) return Math.abs(u) ** e + Math.abs((y + .5) / h * 2 - 1) ** e < .92 + Math.sin(Math.atan2(y - h / 2, x - w / 2) * 5 + seed) * .07; const side = .74 + .26 * Math.sqrt(1 - v ** 3) - (bump[y * 8 / h | 0] * .7 + (u < 0 ? bump[8] : bump[7]) * v) / w; return Math.abs(u) < side && (y > 1 || Math.abs(u) < side - .07); };
    frames.forEach((c, f) => { const g = c.getContext('2d');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!inside(x, y)) continue;
        const edge = !inside(x - 1, y) || !inside(x + 1, y) || y === h - 1 && !wet || !inside(x, y - 1) || !wet && !inside(x, y + 1), top = wet && y < 4;
        let l = 2.6 - (x / w) * 1.7 - (y / h) * 1.6 + Math.sin(x * .55 + y * .9 + seed) * .4 + ((x + y) % 2 ? .28 : -.28); if (top) l = 3.7 - (x / w) * .7 + ((x + y) % 2 ? .2 : -.2);
        let col = ton[edge && !top ? 0 : Math.max(1, Math.min(4, Math.round(l)))];
        if (wet && moss && y < 3 + (Math.sin(x * 1.3 + seed) + 1) * 1.6 && x > 1 && x < w - 2) col = y < 1 ? '#b8e06a' : (x + y) % 3 ? '#6fb043' : '#3f7d35';
        if (wet && y > h * .72) col = (x + y) % 2 ? ton[0] : '#1d5d7c';
        g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      for (let i = 0; i < 1; i++) { let x = w * (.35 + R() * .3) | 0, y = h * .36 | 0; g.fillStyle = ton[0]; for (let j = 0; j < 5; j++) { if (inside(x, y)) g.fillRect(x, y, 1, 1); y++; x += R() * 3 - 1.5 | 0; } }
      if (wet) for (let x = 0; x < w; x++) { const y = h * .72 + Math.sin(x * .8 + f * 2.6) * 1.2 | 0; g.fillStyle = '#ffffff'; if ((x + f * 2) % 7 < 5) g.fillRect(x, y, 1, 1); g.fillStyle = '#9fe9ee'; if ((x + f * 3) % 5 < 3) g.fillRect(x, y + 1 + (x + f) % 2, 1, 1); g.clearRect(x, h - 1 - (x * 7 + seed) % 3, 1, 4); }
    });
    return frames.map(c => new T.MeshBasicMaterial({ map: pixelTex(c), transparent: true, alphaTest: .4 }));
  }

  /* Kirjolohi: ruumis pyöritetään profiilista, evät ovat ohuita pintoja. Varjostin taivuttaa koko kalaa päästä pyrstöön kulkevana aaltona. */
  let geo;
  function body() {
    const pos = [], nor = [], col = [], idx = [], N = 26, M = 14, c = new T.Color(), HT = [[-1, .035], [-.86, .075], [-.6, .15], [-.25, .235], [.1, .27], [.45, .25], [.72, .185], [.9, .1], [1, .012]];
    const prof = x => { for (let i = 1; i < HT.length; i++) if (x <= HT[i][0]) { const [a, p] = HT[i - 1], [b, q] = HT[i], k = (x - a) / (b - a), s = k * k * (3 - 2 * k); return p + (q - p) * s; } return .01; };
    const back = new T.Color('#2f6b4c'), side = new T.Color('#dbe7e6'), belly = new T.Color('#fbfaf2'), pink = new T.Color('#f2566c'), R = rng(3);
    for (let i = 0; i <= N; i++) { const x = -1 + 2 * i / N, r = prof(x), dr = (prof(Math.min(1, x + .02)) - prof(Math.max(-1, x - .02))) / .04;
      for (let j = 0; j <= M; j++) { const a = j / M * Math.PI * 2, s = Math.sin(a), q = Math.cos(a); pos.push(x, s * r, q * r * .56); const n = new T.Vector3(-dr, s, q / .56).normalize(); nor.push(n.x, n.y, n.z);
        c.copy(side).lerp(s > 0 ? back : belly, Math.min(1, Math.abs(s) * 1.35)); c.lerp(pink, Math.max(0, 1 - Math.abs(s - .02) * 4.5) * (x < .7 ? .75 : .9)); if (s > .05 && R() < .3) c.multiplyScalar(.5); col.push(c.r, c.g, c.b); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const fin = (pts, colr, z = 0) => { const o = pos.length / 3, f = new T.Color(colr); pts.forEach(([x, y, w], i) => { pos.push(x, y, z + (w || 0)); nor.push(0, .2, z < 0 ? -1 : 1); const q = f.clone().multiplyScalar(i ? 1 : .7); col.push(q.r, q.g, q.b); }); for (let i = 1; i < pts.length - 1; i++) idx.push(o, o + i, o + i + 1); };
    fin([[-.93, 0], [-1.42, .33], [-1.34, .16], [-1.24, 0], [-1.34, -.16], [-1.42, -.33]], '#8fa08a'); fin([[.12, .24], [.02, .47], [-.14, .42], [-.26, .2]], '#7d8f78'); fin([[-.62, .13], [-.72, .23], [-.76, .11]], '#c98a6a'); fin([[-.42, -.17], [-.58, -.36], [-.66, -.13]], '#e0a08a'); fin([[-.02, -.24], [-.18, -.38], [-.22, -.21]], '#e0a08a');
    for (const s of [1, -1]) fin([[.56, -.1], [.3, -.2, s * .22], [.28, -.1, s * .24], [.42, -.05, s * .08]], '#d8a890', s * .11);
    const g = new T.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); g.setIndex(idx); return g;
  }
  function fish() {
    geo = geo || body(); const u = { ph: { value: 0 }, amp: { value: .1 }, arch: { value: 0 } };
    const m = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 90, specular: '#cfe8f0', emissive: '#ffffff', emissiveIntensity: .1 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor*3.;'); s.vertexShader = 'uniform float ph,amp,arch;\nfloat env(float x){float q=clamp((.75-x)/2.1,0.,1.);return .12+q*q*2.6;}\nfloat wav(float x){return amp*env(x)*sin(x*2.5+ph)+arch*x*x;}\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat dz=(wav(position.x+.03)-wav(position.x-.03))/.06;objectNormal=normalize(vec3(objectNormal.x-dz*objectNormal.z,objectNormal.y,objectNormal.z));').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=wav(position.x);'); };
    const root = new T.Group(), tilt = new T.Group(), b = new T.Mesh(geo, m); b.frustumCulled = false; root.add(tilt); tilt.add(b); const eye = new T.SphereGeometry(.036, 10, 8);
    for (const s of [1, -1]) { const w = new T.Mesh(eye, new T.MeshPhongMaterial({ color: '#f2e6b0', shininess: 120 })), p = new T.Mesh(eye, new T.MeshPhongMaterial({ color: '#0a0c10', shininess: 200, specular: '#ffffff' })); w.position.set(.8, .045, s * .068); p.position.set(.803, .045, s * .083); p.scale.setScalar(.72); tilt.add(w, p); }
    root.visible = false; return { root, tilt, u, m };
  }
  return { TOP, scene, rock, fish };
})();
