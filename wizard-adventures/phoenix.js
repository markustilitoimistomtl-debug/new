// Feenikslintu, joksi velho muuttuu löydettyään taikaikkunan. Katsoo oikealle (+x).
const Phoenix = (() => {
  const T = THREE, { toon, part } = Hero;
  const M = { red: toon('#e8372c'), orange: toon('#ff7a1c'), gold: toon('#ffc531'), pale: toon('#fff0a8'), pink: toon('#d6246e'), teal: toon('#2fd0c4'), dark: new T.MeshBasicMaterial({ color: '#1a1020' }), white: new T.MeshBasicMaterial({ color: '#ffffff' }) };
  const sph = new T.SphereGeometry(1, 20, 14);
  function create() {
    const root = new T.Group(), body = new T.Group(); root.add(body); root.visible = false;
    part(sph, M.orange, body, [0, 0, 0], [.62, .34, .32]); part(sph, M.gold, body, [.18, -.08, 0], [.42, .27, .29], 0);
    const neck = new T.Group(); neck.position.set(.45, .16, 0); body.add(neck);
    part(sph, M.orange, neck, [.08, .12, 0], [.2, .3, .19]).rotation.z = -.5; part(sph, M.red, neck, [.27, .38, 0], [.25, .23, .22]);
    part(new T.ConeGeometry(.09, .3, 12).rotateZ(-Math.PI / 2), M.gold, neck, [.6, .35, 0]);
    [-1, 1].forEach(d => { part(sph, M.pale, neck, [.36, .42, d * .17], [.1, .1, .06], 0); part(sph, M.dark, neck, [.39, .42, d * .22], [.055, .07, .03], 0); part(sph, M.white, neck, [.41, .45, d * .245], [.02, .02, .01], 0); });
    const crest = [0, 1, 2].map(i => { const g = new T.Group(); g.position.set(.2 - i * .09, .56 - i * .03, 0); neck.add(g); part(sph, [M.gold, M.orange, M.pink][i], g, [-.12, .16, 0], [.055, .24, .05], .02).rotation.z = .75; return g; });
    // Siivet: kolme kerrosta sulkia viuhkana
    const wings = [-1, 1].map(d => {
      const w = new T.Group(); w.position.set(.1, .14, d * .2); body.add(w);
      const tip = new T.Group(); tip.position.set(-.05, 0, d * .72); w.add(tip);
      part(sph, M.red, w, [0, 0, d * .38], [.26, .085, .48], .025);
      for (let i = 0; i < 5; i++) part(sph, [M.orange, M.gold][i % 2], w, [-.3 - i * .015, -.03, d * (.16 + i * .15)], [.34, .035, .1], .018).rotation.y = d * (-.12 + i * .05);
      for (let i = 0; i < 6; i++) { const a = -.1 + i * .27, m = part(sph, [M.pink, M.red, M.orange, M.gold, M.pale, M.gold][i], tip, [-Math.cos(a) * .42, -.02, d * Math.sin(a) * .5], [.5, .035, .1], .018); m.rotation.y = d * a; }
      return { w, tip, d };
    });
    // Pyrstö: liehuvat liekkinauhat
    const tails = [-1, 0, 1].map((d, n) => { let at = body; const seg = []; for (let i = 0; i < 9; i++) { const g = new T.Group(); g.position.set(i ? -.24 : -.5, 0, i ? 0 : d * .12); at.add(g); part(sph, [M.gold, M.orange, M.red, M.pink][Math.min(3, i / 2.2 | 0)], g, [-.13, 0, 0], [.18, .1 - i * .006, .08 - i * .004], .02); seg.push(g); at = g; } part(sph, M.teal, at, [-.34, 0, 0], [.17, .13, .09], .02); part(sph, M.pale, at, [-.34, 0, .06], [.08, .065, .05], 0); return { seg, d, n }; });
    let t = 0;
    return { root, update(dt, lift) {
      t += dt; const f = Math.sin(t * 9), f2 = Math.sin(t * 9 - .8);
      for (const { w, tip, d } of wings) { w.rotation.x = -d * (f * .7 + .35); tip.rotation.x = -d * f2 * .5; }
      body.position.y = -f * .09; body.rotation.z = lift; neck.rotation.z = -lift * .5 + f * .05;
      crest.forEach((g, i) => { g.rotation.z = Math.sin(t * 7 - i) * .14; });
      for (const { seg, d, n } of tails) seg.forEach((g, i) => { g.rotation.z = Math.sin(t * 5 - i * .55 + n * .7) * .13 + d * (i < 2 ? .16 : -.02); g.rotation.y = Math.sin(t * 3.4 - i * .5 + n) * .09; });
    } };
  }
  return { create };
})();
