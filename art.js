// Scene art. Every function returns an SVG string in scene units:
// x is 0 at the centre, y runs 0 (top of the room) to 1000 (bottom of the desk).
const Art = (() => {
  const f = n => Math.round(n * 10) / 10;
  const rng = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Smooth curve through points, for hand-cut looking edges.
  const curve = (p, closed = true) => {
    const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
      d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    }
    return d + (closed ? 'Z' : '');
  };
  const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
  const L = (d, c, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const C = (x, y, r, c, e = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" ${e}/>`;
  const E = (x, y, a, b, c, e = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}" fill="${c}" ${e}/>`;
  const G = (x, y, s, r, inner) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${s})">${inner}</g>`;
  let gid = 0;
  const grad = (stops, v = true) => {
    const id = 'g' + (++gid);
    return [id, `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`];
  };
  const starPath = (r, k = .42, n = 5) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r * k : r;
      d += (i ? 'L' : 'M') + f(Math.cos(a) * q) + ' ' + f(Math.sin(a) * q);
    }
    return d + 'Z';
  };

  const VIBES = {
    candle: {
      name: 'Candlelit witch', note: 'Dim yellow light, dried herbs, singing bowls',
      ui: { panel: '#f7dfa0', panel2: '#edcb7c', ink: '#34150e', soft: '#6d3f22', accent: '#a51d30', accentInk: '#fff0c9', line: '#34150e', title: '#ffdf7e', outline: '#34110c', page: '#2b110b', veil: '#220b06', scheme: 'light' },
      wallA: '#b0681f', wallB: '#54230f', motif: '#8d4c17', frame: '#3b170c', frameHi: '#a65b22', sill: '#4a1e0f', sillHi: '#c67a2c',
      skyA: '#12302f', skyB: '#4b7a63', moon: '#ffe9a6', moonDk: '#1c3f3b', star: '#ffedb5', far: '#2b564b', near: '#12302b', ground: '#7ea58c', ground2: '#a9c4a4',
      desk: '#7a3a19', deskB: '#4a1f0f', grain: '#602a12', runner: '#8c1c2c', runner2: '#ecb04a',
      pot: '#2a1c1d', potHi: '#8a5a35', potSh: '#170e10', emblem: '#d9973a', bowl: '#c98a2b', bowlHi: '#ffd676', bowlSh: '#7d4a14', bowlIn: '#5b3010',
      leaf: '#56702f', leaf2: '#334a22', berry: '#c22738', wax: ['#f3dcaa', '#e8b765', '#b5283a', '#f3dcaa'],
      flame: ['#e2521b', '#ff9a1f', '#ffe27a'], glow: '255,190,70', glowA: .5, smoke: '255,236,200', vig: 'rgba(30,8,4,.82)', bulb: ['#ffd45c', '#ff7a4a', '#ffd45c', '#e9c0ff'], lite: false
    },
    plant: {
      name: 'Plant desk', note: 'Morning green, leaves everywhere, birds and a stream',
      ui: { panel: '#fbf8df', panel2: '#e2e8b8', ink: '#1c3520', soft: '#4b6440', accent: '#c4431f', accentInk: '#fffbe6', line: '#1c3520', title: '#fff9d6', outline: '#1d3c24', page: '#a9c37c', veil: '#173822', scheme: 'light' },
      wallA: '#d6e0a4', wallB: '#94b56b', motif: '#bccf87', frame: '#fbf6da', frameHi: '#ffffff', sill: '#f1e9c2', sillHi: '#ffffff',
      skyA: '#8fcabd', skyB: '#fbe6bd', moon: '#fffdf0', moonDk: '#a4d3c6', star: '#ffffff', far: '#7fb08a', near: '#3f7d58', ground: '#dcebc0', ground2: '#f4f7da',
      desk: '#d39a5c', deskB: '#a96c38', grain: '#bd8246', runner: '#f6efcf', runner2: '#3c7a4e',
      pot: '#b9532c', potHi: '#f0a070', potSh: '#833518', emblem: '#fbe3b0', bowl: '#2f7a68', bowlHi: '#8ed0b4', bowlSh: '#1b5045', bowlIn: '#173f37',
      leaf: '#4b9a4a', leaf2: '#236338', berry: '#d8432f', wax: ['#fffbe8', '#f4d98d', '#e98d62', '#fffbe8'],
      flame: ['#e8501c', '#ff9425', '#ffe67e'], glow: '255,214,110', glowA: .34, smoke: '46,84,66', vig: 'rgba(38,82,40,.42)', bulb: ['#ffcf3f', '#e5532f', '#ffffff', '#f08bb0'], lite: true
    },
    snow: {
      name: 'Snowed in', note: 'Northern lights, fir and berries, wind and a music box',
      ui: { panel: '#f1f6ee', panel2: '#cfe3dc', ink: '#10303a', soft: '#3f626a', accent: '#c21f3a', accentInk: '#fff6ee', line: '#10303a', title: '#f7fff4', outline: '#0b2a36', page: '#0d2a35', veil: '#071c26', scheme: 'light' },
      wallA: '#2f7480', wallB: '#123c4a', motif: '#266472', frame: '#eef4ee', frameHi: '#ffffff', sill: '#dbe8e4', sillHi: '#ffffff',
      skyA: '#0a1f3a', skyB: '#1f5f74', moon: '#f6fbff', moonDk: '#143450', star: '#ffffff', far: '#2c6c7a', near: '#0d3545', ground: '#bfdde0', ground2: '#eef7f5',
      desk: '#8e2b35', deskB: '#5e1724', grain: '#7a222d', runner: '#f3efe0', runner2: '#1f6a55',
      pot: '#b5622f', potHi: '#ffc08a', potSh: '#74371a', emblem: '#ffe7c4', bowl: '#eef2ec', bowlHi: '#ffffff', bowlSh: '#a9c0be', bowlIn: '#55787c',
      leaf: '#2f7c5c', leaf2: '#164a3b', berry: '#e02b45', wax: ['#fbf6ea', '#d63148', '#fbf6ea', '#2f7c5c'],
      flame: ['#e2481f', '#ff9a2e', '#ffe98c'], glow: '255,190,110', glowA: .34, smoke: '226,244,246', vig: 'rgba(4,20,32,.72)', bulb: ['#ff4d5e', '#ffd45c', '#59e0a4', '#7cc4ff'], lite: false
    }
  };

  // ---------- pieces ----------
  const ARCH = 'M-182 526V300C-182 214 -104 150 0 112C104 150 182 214 182 300V526Z';

  const pine = (x, y, h, w, c, snow) => {
    let s = '', n = 4;
    for (let i = 0; i < n; i++) {
      const top = y - h + i * h * .2, bot = top + h * .42, hw = w * (.34 + .66 * (i + 1) / n) / 2;
      s += P(`M${f(x)} ${f(top)}Q${f(x + hw * .35)} ${f(bot - h * .12)} ${f(x + hw)} ${f(bot)}Q${f(x + hw * .5)} ${f(bot - h * .03)} ${f(x + hw * .28)} ${f(bot + h * .03)}Q${f(x)} ${f(bot - h * .02)} ${f(x - hw * .3)} ${f(bot + h * .03)}Q${f(x - hw * .5)} ${f(bot - h * .03)} ${f(x - hw)} ${f(bot)}Q${f(x - hw * .35)} ${f(bot - h * .12)} ${f(x)} ${f(top)}Z`, c);
      if (snow) s += P(`M${f(x)} ${f(top)}Q${f(x - hw * .3)} ${f(bot - h * .14)} ${f(x - hw * .72)} ${f(bot - h * .05)}Q${f(x - hw * .3)} ${f(bot - h * .1)} ${f(x)} ${f(top + h * .1)}Z`, snow);
    }
    return s;
  };
  const leaf = (x, y, len, wid, r, c, v) => G(x, y, 1, r, P(`M0 0C${f(wid)} ${f(-len * .25)} ${f(wid * .8)} ${f(-len * .8)} 0 ${-len}C${f(-wid * .8)} ${f(-len * .8)} ${f(-wid)} ${f(-len * .25)} 0 0Z`, c) + (v ? L(`M0 0V${f(-len * .86)}`, v, Math.max(1.2, len * .03)) : ''));
  const holly = (x, y, s, r, p) => {
    const lf = a => G(0, 0, 1, a, P('M0 0C10 -4 10 -12 18 -13C15 -21 21 -26 16 -33C20 -39 14 -46 12 -50C2 -56 -3 -56 -12 -50C-14 -46 -20 -39 -16 -33C-21 -26 -15 -21 -18 -13C-10 -12 -10 -4 0 0Z', p.leaf) + P('M0 0C-10 -4 -10 -12 -18 -13C-15 -21 -21 -26 -16 -33C-20 -39 -14 -46 -12 -50C-7 -53 -4 -54 0 -54Z', p.leaf2) + L('M0 -4V-46', '#ffffff55', 1.6));
    return G(x, y, s, r, lf(-62) + lf(58) + lf(-4) + C(-8, 3, 8, p.berry) + C(8, 5, 8, p.berry) + C(0, -7, 8, p.berry) + C(-10, 0, 2.2, '#ffffffaa') + C(6, 2, 2.2, '#ffffffaa') + C(-2, -10, 2.2, '#ffffffaa'));
  };
  const flames = [];
  const candle = (x, y, w, h, c, p, depth = 1) => {
    const d = x < 0 ? 1 : -1, t = y - h, [id, g] = grad([[0, '#fff3c4'], [.28, c], [1, c]]);
    flames.push({ x, y: t - 7, h: Math.min(36, 16 + w * .5), depth });
    return `<defs>${g}</defs>` + E(x + 3, y + 1, w * .95, w * .24, '#0000004d') + E(x, y - 2, w * .8, w * .22, p.lite ? '#8a5a30' : p.potHi) + E(x, y - 4, w * .7, w * .17, p.lite ? '#c48b51' : p.bowl) +
      P(`M${x - w / 2} ${t + 4}Q${x} ${t - 6} ${x + w / 2} ${t + 4}V${y - 6}Q${x} ${y + 3} ${x - w / 2} ${y - 6}Z`, `url(#${id})`) +
      P(`M${x - d * w / 2} ${t + 4}V${y - 6}Q${x - d * w * .25} ${y - 1} ${x - d * w * .18} ${y - 1}L${x - d * w * .22} ${t + 1}Z`, '#00000022') +
      P(`M${x + d * w / 2} ${t + 4}q${-d * 1} ${h * .22} ${-d * w * .14} ${h * .24}q${-d * w * .12} -2 ${-d * w * .1} ${-h * .12}q${-d * w * .1} -4 ${-d * w * .16} ${-h * .11}Z`, '#fff8dd') +
      E(x, t + 1, w * .42, w * .11, '#fff3bd') + L(`M${x} ${t}v-7`, '#3a1a10', 2.4);
  };
  const book = (x, y, w, h, c, b, tilt = 0) => G(x, y, 1, tilt, P(`M${-w / 2} ${-h}H${w / 2 - 6}q6 0 6 ${h / 2}q0 ${h / 2} -6 ${h / 2}H${-w / 2}q-7 0 -7 ${-h / 2}q0 ${-h / 2} 7 ${-h / 2}Z`, c) + P(`M${-w / 2 + 14} ${-h + 4}H${w / 2 - 2}V-4H${-w / 2 + 14}Z`, '#f4e3b8') + L(`M${-w / 2 + 16} ${-h * .66}H${w / 2 - 5}M${-w / 2 + 16} ${-h * .36}H${w / 2 - 5}`, '#c9ab72', 1.4) + P(`M${-w / 2} ${-h}H${w / 2 - 4}v4H${-w / 2 + 10}V-4H${w / 2 - 4}v4H${-w / 2}q-7 0 -7 ${-h / 2}q0 ${-h / 2} 7 ${-h / 2}Z`, c) + L(`M${-w / 2 + 1} ${-h + 3}V-3`, b, 2.4));
  const jar = (x, y, w, h, fill, lid, p, extra = '') => E(x, y, w * .5, 5, '#0004') + P(`M${x - w / 2} ${y - h + 10}q0 -8 8 -9H${x + w / 2 - 8}q8 1 8 9V${y - 6}q-1 6 -8 6H${x - w / 2 + 8}q-7 0 -8 -6Z`, p.lite ? '#ffffff99' : '#ffe9b833') + P(`M${x - w / 2 + 4} ${y - h * .58}q${w * .22} -7 ${w * .46} 0t${w * .46} 0V${y - 7}q-1 4 -5 4H${x - w / 2 + 9}q-5 0 -5 -4Z`, fill) + extra + P(`M${x - w * .36} ${y - h - 9}h${w * .72}v11h${-w * .72}Z`, lid) + L(`M${x - w / 2 + 6} ${y - h + 16}V${y - 14}`, '#ffffff88', 3);
  const star5 = (x, y, r, c, rot = 0, k = .42) => G(x, y, 1, rot, P(starPath(r, k), c));
  const mush = (x, y, s, c) => G(x, y, s, 0, P('M-7 0C-5 -14 -6 -22 -5 -30H6C6 -20 6 -12 9 0Q0 4 -7 0Z', '#f7e8c8') + P('M-25 -27C-22 -56 22 -56 26 -27Q0 -18 -25 -27Z', c) + C(-10, -38, 4, '#fff3d8') + C(6, -44, 3.4, '#fff3d8') + C(14, -33, 3, '#fff3d8'));
  const ginger = (x, y, s, r) => G(x, y, s, r, P('M0 -66C16 -66 22 -52 17 -40C28 -42 40 -42 42 -34C43 -25 30 -23 17 -22C19 -8 28 2 26 12C22 22 10 20 0 2C-10 20 -22 22 -26 12C-28 2 -19 -8 -17 -22C-30 -23 -43 -25 -42 -34C-40 -42 -28 -42 -17 -40C-22 -52 -16 -66 0 -66Z', '#a9622b') + L('M-33 -36q4 5 0 9M33 -36q-4 5 0 9M-23 6q6 1 7 7M23 6q-6 1 -7 7M-7 -47q7 7 14 0', '#fff4dc', 2.6) + C(-6, -55, 2.4, '#3a1a10') + C(6, -55, 2.4, '#3a1a10') + C(0, -30, 3, '#c21f3a') + C(0, -19, 3, '#2f7c5c'));
  const cane = (x, y, s, r) => G(x, y, s, r, L('M0 0V-58C0 -82 34 -82 34 -58', '#fff6e8', 13) + `<path d="M0 0V-58C0 -82 34 -82 34 -58" fill="none" stroke="#c21f3a" stroke-width="13" stroke-dasharray="9 11"/>`);
  const gift = (x, y, w, h, c, b) => E(x, y, w * .56, 7, '#0004') + P(`M${x - w / 2} ${y - h}h${w}v${h}h${-w}Z`, c) + P(`M${x + w * .22} ${y - h}h${w * .28}v${h}h${-w * .28}Z`, '#00000020') + P(`M${x - 8} ${y - h}h16v${h}h-16Z`, b) + P(`M${x - w / 2 - 5} ${y - h - 4}h${w + 10}v16h${-w - 10}Z`, c) + P(`M${x - w / 2 - 5} ${y - h + 8}h${w + 10}v4h${-w - 10}Z`, '#0000002a') + P(`M${x - 8} ${y - h - 4}h16v16h-16Z`, b) + P(`M${x} ${y - h - 4}c-30 -34 -44 -8 -4 0c40 -8 38 -34 4 0Z`, b);
  const cinnamon = (x, y, r) => G(x, y, 1, r, [0, 1, 2].map(i => P(`M-34 ${-i * 9 + 4}h68q6 0 6 5t-6 5h-68q-6 0 -6 -5t6 -5Z`, ['#7b3c1a', '#955022', '#ad6530'][i]) + C(35, -i * 9 + 9, 3, '#4a200d')).join('') + L('M-4 -16V16M3 -16V16', '#e8cf9a', 3));
  const orange = (x, y, r) => C(x, y, r, '#c8641b') + C(x, y, r * .86, '#ffd58a') + C(x, y, r * .76, '#f0962d') + [...Array(8)].map((_, i) => L(`M${x} ${y}L${f(x + Math.cos(i * Math.PI / 4) * r * .74)} ${f(y + Math.sin(i * Math.PI / 4) * r * .74)}`, '#ffd58a', 2.4)).join('');
  const herbs = (x, y, len, p, kind) => {
    const r = rng(Math.round(x * 7 + 99)); let s = L(`M${x} -120V${y}`, p.lite ? '#a77c46' : '#d6a75c', 2.5), c = kind ? ['#9a6bb0', '#7a4f92', '#b98ccb'] : [p.leaf, p.leaf2, '#7c8b3e'];
    for (let i = 0; i < 13; i++) {
      const a = (r() - .5) * 54, l = len * (.68 + r() * .36), ex = x + Math.sin(a * Math.PI / 180) * l * .7, ey = y + Math.cos(a * Math.PI / 180) * l;
      s += L(`M${x} ${y}Q${f(x + (ex - x) * .3)} ${f(y + l * .5)} ${f(ex)} ${f(ey)}`, '#6b5a2a', 2);
      for (let k = 3; k < 8; k++) { const q = k / 7.5; s += E(x + (ex - x) * q + (k % 2 ? 5 : -5), y + (ey - y) * q, 3.6, 7.5, c[(i + k) % 3], `transform="rotate(${f(-a + (k % 2 ? 35 : -35))} ${f(x + (ex - x) * q)} ${f(y + (ey - y) * q)})"`); }
    }
    return s + P(`M${x - 9} ${y - 5}h18v12h-18Z`, p.berry);
  };
  const vine = (x, y, len, amp, p, seed) => {
    const r = rng(seed); let s = '', pts = [];
    for (let i = 0; i <= 9; i++) pts.push([x + Math.sin(i * .8 + seed) * amp * i / 9, y + len * i / 9]);
    s += L(curve(pts, false), p.leaf2, 3);
    pts.forEach(([a, b], i) => { if (i) s += heartLeaf(a, b, 13 + r() * 9, (i % 2 ? 60 : -60) + r() * 30 + 90 * (i % 2 ? .4 : -.4), i % 3 ? p.leaf : '#7dbb5b', p.leaf2); });
    return s;
  };
  const heartLeaf = (x, y, s, r, c, v) => G(x, y, s / 20, r, P('M0 0C-10 -8 -22 0 -20 14C-18 28 -6 34 0 42C6 34 18 28 20 14C22 0 10 -8 0 0Z', c) + L('M0 2V34', v, 1.8));
  const monstera = (x, y, s, r, c, v, dk) => G(x, y, s, r, P('M0 0C-16 -14 -48 -10 -56 16L-34 20L-60 30C-62 42 -58 54 -52 62L-28 46L-46 72C-40 82 -30 90 -20 96L-10 66L-12 102C-6 108 -2 112 0 116C2 112 6 108 12 102L10 66L20 96C30 90 40 82 46 72L28 46L52 62C58 54 62 42 60 30L34 20L56 16C48 -10 16 -14 0 0Z', c) + P('M0 0C16 -14 48 -10 56 16L34 20L60 30C62 42 58 54 52 62L28 46L46 72C40 82 30 90 20 96L10 66L12 102C6 108 2 112 0 116Z', dk) + L('M0 4V104M0 24L-32 18M0 24L32 18M0 44L-34 44M0 44L34 44M0 64L-24 74M0 64L24 74', v, 2.6));
  const potted = (x, y, w, h, c, hi, sh, inner) => inner + E(x, y + 1, w * .55, 7, '#0003') + P(`M${x - w / 2} ${y - h}H${x + w / 2}L${x + w * .36} ${y}H${x - w * .36}Z`, c) + P(`M${x + w * .16} ${y - h}H${x + w / 2}L${x + w * .36} ${y}H${x + w * .12}Z`, sh) + P(`M${x - w * .56} ${y - h - 6}h${w * 1.12}v15h${-w * 1.12}Z`, c) + P(`M${x - w * .56} ${y - h - 6}h${w * .3}v15h${-w * .3}Z`, hi);
  const snakePlant = (x, y, p) => [-26, 22, -12, 10, 0].map((o, i) => G(x + o * .5, y, 1, o * .75, P(`M-9 0C-14 -50 -8 -${100 + i * 12} 0 -${126 + i * 12}C8 -${100 + i * 12} 14 -50 9 0Z`, '#d8d96a') + P(`M-5.5 0C-9 -50 -5 -${96 + i * 12} 0 -${112 + i * 12}C5 -${96 + i * 12} 9 -50 5.5 0Z`, i % 2 ? p.leaf : p.leaf2))).join('');
  const cactus = (x, y, p) => P(`M${x - 22} ${y}V${y - 72}C${x - 22} ${y - 106} ${x + 22} ${y - 106} ${x + 22} ${y - 72}V${y}Z`, p.leaf) + P(`M${x + 6} ${y}V${y - 95}C${x + 18} ${y - 90} ${x + 22} ${y - 82} ${x + 22} ${y - 72}V${y}Z`, p.leaf2) + L(`M${x - 20} ${y - 40}h-10q-9 0 -9 -10v-12M${x + 20} ${y - 30}h10q9 0 9 -10v-16`, p.leaf, 15) + L(`M${x - 10} ${y - 84}v70M${x + 1} ${y - 90}v80`, '#ffffff44', 2, 'stroke-dasharray="3 9"') + star5(x, y - 106, 17, '#ffcf3f', 0, .48) + C(x - 12, y - 58, 5, '#e5532f') + C(x + 9, y - 38, 5, '#ffcf3f') + C(x - 7, y - 24, 5, '#f08bb0');
  const paperStar = (x, y, r, a, b, line) => { let s = L(`M${x} -120V${y - r}`, line, 2); for (let i = 0; i < 7; i++) { const t = i * 360 / 7; s += G(x, y, 1, t, P(`M0 0L${f(-r * .22)} ${f(-r * .46)}L0 ${-r}Z`, a) + P(`M0 0L${f(r * .22)} ${f(-r * .46)}L0 ${-r}Z`, b)); } return s + C(x, y, r * .1, '#fff4c0'); };
  const branch = (x, y, len, r, p, snow, berries) => {
    let s = L(`M0 0Q${len * .5} ${-len * .1} ${len} ${len * .06}`, '#5a3418', 7);
    for (let i = 1; i < 17; i++) {
      const q = i / 17, bx = len * q, by = -len * .2 * q * (1 - q) + len * .06 * q * q, l = len * .34 * (1 - q * .62);
      s += P(`M${f(bx)} ${f(by)}q${f(l * .5)} ${f(-l * .42)} ${f(l * .86)} ${f(-l * .74)}q${f(-l * .22)} ${f(l * .5)} ${f(-l * .62)} ${f(l * .78)}Z`, i % 2 ? p.leaf : p.leaf2) + P(`M${f(bx)} ${f(by)}q${f(l * .5)} ${f(l * .4)} ${f(l * .9)} ${f(l * .62)}q${f(-l * .3)} ${f(-l * .46)} ${f(-l * .7)} ${f(-l * .66)}Z`, i % 2 ? p.leaf2 : p.leaf);
      if (snow && i % 2) s += P(`M${f(bx + 3)} ${f(by - 4)}q${f(l * .4)} ${f(-l * .34)} ${f(l * .66)} ${f(-l * .54)}q${f(-l * .3)} ${f(l * .18)} ${f(-l * .6)} ${f(l * .56)}Z`, '#f6fbf8');
      if (berries && i % 4 === 2) s += C(bx + 6, by + 6, 8, p.berry) + C(bx + 3, by + 3, 2.4, '#ffffffaa');
    }
    return G(x, y, 1, r, s);
  };

  // ---------- layers ----------
  function sky(p, k, phase) {
    const [id, g] = grad([[0, p.skyA], [1, p.skyB]]), r = rng(8); let s = `<defs>${g}</defs><rect x="-320" y="-20" width="640" height="680" fill="url(#${id})"/>`;
    for (let i = 0; i < (p.lite ? 12 : 70); i++) { const x = -300 + r() * 600, y = 40 + r() * 340; s += i % 6 ? C(x, y, .8 + r() * 1.7, p.star, `opacity="${f(.4 + r() * .6)}"`) : star5(x, y, 5 + r() * 3, p.star, r() * 60, .3); }
    if (k === 'snow') s += P('M-320 250C-220 130 -140 270 -40 170C60 80 120 230 320 90V150C160 290 90 170 -20 260C-120 340 -220 220 -320 330Z', '#4fe0a0', 'opacity=".42"') + P('M-320 210C-200 110 -130 220 -30 130C70 60 150 170 320 50V84C170 230 60 130 -30 200C-130 280 -210 180 -320 270Z', '#9af0c4', 'opacity=".3"') + P('M-320 310C-210 230 -130 330 -20 250C80 180 180 280 320 180V200C180 320 80 240 -20 300C-120 360 -210 290 -320 350Z', '#6fb6ff', 'opacity=".28"');
    if (k === 'plant') s += P('M-300 330q30 -34 70 -20q26 -36 70 -12q40 -14 52 20q30 6 24 22H-300Z', '#fffaf0', 'opacity=".85"') + P('M60 290q20 -26 52 -14q24 -28 60 -6q34 -6 44 20H56q-6 -4 4 0Z', '#fffaf0', 'opacity=".75"');
    // The moon shows tonight's real phase (0 new, .5 full).
    const mx = -66, my = 232, R = 46, lit = phase <= .5, q = Math.cos(phase * 2 * Math.PI), rx = Math.abs(q) * R;
    s += C(mx, my, R * 2.1, p.moon, 'opacity=".09"') + C(mx, my, R * 1.55, p.moon, 'opacity=".13"') + C(mx, my, R, p.moonDk);
    const sweepA = lit ? 1 : 0, inner = (q > 0) === lit ? 0 : 1;
    s += P(`M${mx} ${my - R}A${R} ${R} 0 0 ${sweepA} ${mx} ${my + R}A${f(rx)} ${R} 0 0 ${inner} ${mx} ${my - R}Z`, p.moon);
    if (phase > .3 && phase < .7) s += C(mx - 14, my - 10, 8, '#00000012') + C(mx + 13, my + 12, 11, '#00000010') + C(mx + 9, my - 20, 5, '#00000012');
    return s;
  }
  function trees(p, k) {
    const r = rng(21); let s = P('M-330 430C-220 380 -120 424 0 396C120 370 220 420 330 388V700H-330Z', p.far);
    for (let i = 0; i < 15; i++) s += pine(-310 + i * 44 + r() * 14, 440 + r() * 14, 84 + r() * 50, 50 + r() * 14, p.far, k === 'plant' ? '' : '#ffffff22');
    s += P('M-330 478C-200 440 -90 482 20 460C130 440 230 474 330 452V700H-330Z', p.ground);
    // a tiny cabin with the lights on
    s += G(84, 474, 1, 0, P('M-30 0V-30H30V0Z', p.lite ? '#8a4a2a' : '#4a2416') + P('M-40 -26L0 -58L40 -26L34 -22H-34Z', p.ground2) + P('M14 -52h9v-14h-9Z', p.lite ? '#8a4a2a' : '#4a2416') + P('M-18 -20h13v12h-13ZM5 -22h12v22H5Z', '#ffd45c'));
    s += pine(-150, 520, 190, 104, p.near, k === 'plant' ? '' : '#ffffff2e') + pine(-88, 512, 118, 70, p.near, k === 'plant' ? '' : '#ffffff2e') + pine(152, 526, 206, 112, p.near, k === 'plant' ? '' : '#ffffff2e') + pine(24, 506, 78, 48, p.near, k === 'plant' ? '' : '#ffffff2e') + pine(-228, 520, 170, 96, p.near) + pine(236, 520, 160, 96, p.near);
    return s + P('M-330 520C-200 486 -80 520 40 504C150 490 240 512 330 500V720H-330Z', p.ground2);
  }
  function wall(p, k, x0, x1) {
    gid++; const id = 'w' + gid; let s = `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="560" r="760"><stop offset="0" stop-color="${p.wallA}"/><stop offset="1" stop-color="${p.wallB}"/></radialGradient></defs>`;
    s += P(`M${x0} -420H${x1}V1500H${x0}Z ${ARCH.replace('M', 'M')}`, `url(#${id})`, 'fill-rule="evenodd"');
    // wallpaper doodles, kept clear of the window
    const r = rng(4);
    for (let y = -330, j = 0; y < 660; y += 74, j++) for (let x = Math.ceil(x0 / 86) * 86 + (j % 2 ? 43 : 0); x < x1; x += 86) {
      if (Math.abs(x) < 232 && y > 70 && y < 580) continue;
      const m = (Math.round(x / 43) + j) % 3;
      s += k === 'plant' ? leaf(x, y + 14, 27, 9, m * 40 - 40, p.motif) : k === 'snow' ? G(x, y, 1, m * 15, L('M0 -11V11M-9.5 -5.5L9.5 5.5M-9.5 5.5L9.5 -5.5', p.motif, 3.4)) : m ? star5(x, y, 9, p.motif, r() * 40, .36) : P(`M${x + 4} ${y - 11}a12 12 0 1 0 8 17a10 10 0 1 1 -8 -17Z`, p.motif);
    }
    s += L(ARCH, '#0000002e', 58) + L(ARCH, p.frame, 34) + L(ARCH, p.frameHi, 3.5, 'transform="translate(0 5) scale(.965 .985)" opacity=".8"');
    s += L('M0 114V526', p.frame, 11) + L('M-180 352H180', p.frame, 10) + L('M-180 300C-120 292 -46 230 0 176C46 230 120 292 180 300', p.frame, 9);
    s += P('M-232 522H232L246 548H-246Z', p.sill) + P('M-232 522H232L235 528H-235Z', p.sillHi) + P('M-246 548H246V556H-246Z', '#0000004a');
    if (k === 'snow') s += P('M-176 524C-140 500 -96 514 -60 512C-30 504 20 516 60 508C90 502 150 512 176 524Z', '#ffffff') + P('M-170 350q30 -11 62 0ZM40 350q34 -13 80 0Z', '#ffffff');
    // shelves for wide screens
    const shelf = (a, b, y) => P(`M${a} ${y}H${b}V${y + 15}H${a}Z`, p.lite ? '#c98f52' : k === 'snow' ? '#e6efe9' : '#4a1e0f') + P(`M${a} ${y}H${b}V${y + 4}H${a}Z`, p.lite ? '#f0c48c' : k === 'snow' ? '#fff' : '#c67a2c') + P(`M${a} ${y + 15}H${b}V${y + 21}H${a}Z`, '#0003') + P(`M${a + 36} ${y + 15}h12l-6 26h-6ZM${b - 48} ${y + 15}h12l0 26h-6Z`, p.lite ? '#a96c38' : k === 'snow' ? '#c3d6d2' : '#33130a');
    s += shelf(-700, -276, 268) + shelf(-700, -276, 474) + shelf(276, 700, 268) + shelf(276, 700, 474);
    if (k === 'candle') {
      s += jar(-318, 268, 48, 74, '#7c8b3e', '#c98a2b', p) + jar(-376, 268, 54, 92, '#a5283a', '#c98a2b', p) + book(-470, 268, 100, 22, '#7a1e2c', '#ecb04a') + book(-464, 246, 86, 19, '#2f5148', '#ecb04a') + mush(-452, 227, .8, '#c22738') + jar(-568, 268, 58, 84, '#e0b04c', '#8a5a35', p) + candle(-636, 268, 24, 60, p.wax[0], p, .55);
      s += [[-330, '#7a1e2c', 96], [-306, '#c98a2b', 84], [-352, '#2f5148', 104], [-376, '#54301a', 90]].map(([x, c, h]) => P(`M${x - 11} ${474 - h}h22v${h}h-22Z`, c) + L(`M${x - 6} ${474 - h + 14}h12M${x - 6} ${474 - 16}h12`, '#ecb04a', 2.4)).join('') + G(-466, 474, 1, 0, C(0, -44, 38, '#9fd3c4') + C(0, -44, 38, '#1c3f3b66') + C(-10, -52, 24, '#e6fff2', 'opacity=".55"') + star5(6, -40, 12, '#ffedb5') + P('M-28 0C-24 -14 24 -14 28 0Z', '#c98a2b')) + jar(-560, 474, 52, 70, '#5b7d6a', '#c98a2b', p) + mush(-622, 474, 1.1, '#c22738') + mush(-598, 474, .7, '#e0802c');
      s += candle(310, 268, 26, 52, p.wax[2], p, .55) + candle(346, 268, 22, 78, p.wax[0], p, .55) + jar(412, 268, 56, 86, '#d9973a', '#8a5a35', p) + book(516, 268, 112, 24, '#2f5148', '#ecb04a') + book(510, 244, 96, 20, '#7a1e2c', '#ecb04a', -2) + jar(620, 268, 46, 66, '#7c8b3e', '#c98a2b', p);
      s += G(334, 474, 1, 0, P('M-30 0H30V-6H-30ZM-30 -86H30V-92H-30Z', '#c98a2b') + P('M-22 -8C-22 -34 -4 -40 -4 -46C-4 -52 -22 -58 -22 -84H22C22 -58 4 -52 4 -46C4 -40 22 -34 22 -8Z', '#ffe9b844') + P('M-18 -8C-16 -24 0 -28 0 -28C0 -28 16 -24 18 -8ZM-14 -66H14C10 -56 2 -52 0 -48C-2 -52 -10 -56 -14 -66Z', '#ecb04a')) + jar(410, 474, 50, 88, '#a5283a', '#c98a2b', p) + gift(500, 474, 78, 56, '#2f5148', '#ecb04a') + gift(504, 412, 52, 36, '#a51d30', '#ecb04a') + candle(590, 474, 26, 74, p.wax[1], p, .55) + candle(626, 474, 22, 46, p.wax[0], p, .55);
    }
    if (k === 'plant') {
      s += vine(-560, 262, 170, 26, p, 5) + vine(-346, 268, 130, 20, p, 11) + vine(600, 262, 190, 26, p, 17) + vine(330, 268, 120, 20, p, 23);
      s += potted(-346, 268, 62, 48, '#fbf6da', '#fff', '#d8d2a8', [...Array(9)].map((_, i) => leaf(-346, 226, 60 + i % 3 * 14, 10, -72 + i * 18, i % 2 ? p.leaf : p.leaf2, '#ffffff33')).join('')) + potted(-450, 268, 58, 44, p.pot, p.potHi, p.potSh, cactus(-450, 226, p)) + potted(-560, 268, 72, 50, '#3c7a4e', '#8ed0b4', '#236338', [...Array(7)].map((_, i) => heartLeaf(-560 - 42 + i * 14, 214 - (i % 2) * 24, 24, -40 + i * 14 + 180, i % 2 ? p.leaf : '#7dbb5b', p.leaf2)).join(''));
      s += potted(-330, 474, 60, 46, '#e98d62', '#ffc3a0', '#b9532c', snakePlant(-330, 432, p)) + book(-440, 474, 104, 22, '#c4431f', '#ffe9b0') + book(-436, 452, 88, 18, '#3c7a4e', '#ffe9b0') + mush(-430, 434, .9, '#e5532f') + jar(-540, 474, 58, 84, '#8fcabd', '#c98f52', p, leaf(-540, 440, 70, 10, -14, p.leaf, '#fff5') + leaf(-538, 440, 76, 10, 12, p.leaf2, '#fff5'));
      s += potted(330, 268, 60, 46, '#2f7a68', '#8ed0b4', '#1b5045', [...Array(11)].map((_, i) => leaf(330, 226, 54 + i % 3 * 16, 7, -80 + i * 16, i % 2 ? p.leaf : '#7dbb5b')).join('')) + jar(424, 268, 54, 82, '#f4d98d', '#c98f52', p) + potted(600, 268, 74, 50, p.pot, p.potHi, p.potSh, [...Array(7)].map((_, i) => heartLeaf(558 + i * 14, 214 - (i % 2) * 22, 24, -40 + i * 14 + 180, i % 2 ? p.leaf : '#7dbb5b', p.leaf2)).join('')) + book(512, 268, 80, 20, '#f08bb0', '#fff');
      s += G(336, 474, 1, 0, P('M-34 0L-28 -56H28L34 0Z', '#2f7a68') + P('M8 0L10 -56H28L34 0Z', '#1b5045') + L('M-26 -46C-60 -52 -58 -6 -32 -10', '#2f7a68', 8) + P('M26 -20L66 -58L74 -50L30 -4Z', '#2f7a68') + P('M60 -64L82 -46L72 -40L56 -58Z', '#8ed0b4')) + potted(470, 474, 76, 54, '#fbf6da', '#fff', '#d8d2a8', monstera(446, 420, .7, 150, p.leaf, '#ffffff66', p.leaf2) + monstera(496, 424, .74, 206, p.leaf, '#ffffff66', p.leaf2) + monstera(470, 414, .8, 180, '#5fae56', '#ffffff66', p.leaf)) + candle(590, 474, 28, 60, p.wax[1], p, .55);
    }
    if (k === 'snow') {
      s += gift(-324, 268, 66, 50, '#c21f3a', '#f3efe0') + gift(-410, 268, 80, 66, '#2f7c5c', '#ffd45c') + gift(-412, 196, 46, 32, '#ffd45c', '#c21f3a') + G(-520, 268, 1, 0, C(0, -48, 42, '#d9f2f5', 'opacity=".55"') + P('M-38 -34Q0 -46 38 -34C32 -14 14 -8 0 -8C-14 -8 -32 -14 -38 -34Z', '#fff') + pine(-6, -34, 44, 30, '#2f7c5c') + C(14, -60, 2.4, '#fff') + C(-22, -62, 2.4, '#fff') + C(22, -44, 2, '#fff') + P('M-34 0C-32 -14 32 -14 34 0Z', '#c21f3a')) + candle(-620, 268, 28, 64, p.wax[1], p, .55);
      s += [[-322, '#c21f3a', 96], [-298, '#f3efe0', 84], [-346, '#1f6a55', 104]].map(([x, c, h]) => P(`M${x - 11} ${474 - h}h22v${h}h-22Z`, c) + L(`M${x - 6} ${474 - h + 14}h12M${x - 6} ${474 - 16}h12`, '#ffd45c', 2.4)).join('') + G(-440, 474, 1, 0, P('M-46 0V-52H46V0Z', '#a9622b') + P('M-58 -46L0 -100L58 -46Z', '#7d431b') + L('M-56 -46q8 12 16 0t16 0t16 0t16 0t16 0t16 0t16 0', '#fff', 7) + P('M-12 0V-28q12 -14 24 0V0Z', '#ffd45c') + P('M-36 -38h16v15h-16ZM20 -38h16v15H20Z', '#ffd45c') + C(-28, -70, 5, '#c21f3a') + C(0, -82, 5, '#59e0a4') + C(28, -70, 5, '#ffd45c')) + pine(-560, 474, 120, 80, '#2f7c5c', '#fff') + star5(-560, 352, 13, '#ffd45c');
      s += pine(320, 268, 104, 66, '#2f7c5c', '#fff') + star5(320, 162, 11, '#ffd45c') + pine(382, 268, 74, 50, '#1f6a55', '#fff') + candle(446, 268, 28, 58, p.wax[0], p, .55) + jar(516, 268, 58, 84, '#e02b45', '#f3efe0', p) + gift(612, 268, 70, 54, '#1f6a55', '#f3efe0');
      s += G(340, 474, 1, 0, P('M-30 0L-34 -56H34L30 0Q0 6 -30 0Z', '#c21f3a') + L('M32 -44C60 -46 56 -10 30 -14', '#c21f3a', 9) + P('M-36 -58C-30 -74 -8 -70 0 -74C10 -80 34 -72 36 -58Z', '#fff') + L('M-26 -28q8 -10 16 0t16 0t16 0', '#fff', 4) + cane(12, -58, .5, 8)) + gift(456, 474, 88, 62, '#f3efe0', '#c21f3a') + candle(560, 474, 26, 78, p.wax[3], p, .55) + candle(598, 474, 24, 50, p.wax[0], p, .55);
    }
    return s;
  }
  // 13 bulbs on the garland: 12 nights and one star.
  const bulbs = [...Array(13)].map((_, i) => { const q = (i - 6) / 6; return { x: q * 196, y: 118 - 46 * q * q + (i % 2 ? 5 : 0) }; });
  function hang(p, k, x0, x1, lit) {
    let s = ''; const r = rng(33);
    const yAt = x => { const a = Math.abs(x); if (a <= 224) return 96 - 46 * (x / 196) ** 2; const q = ((a - 224) % 230) / 230; return 36 + 60 * 4 * q * (1 - q); };
    if (k === 'candle') s += herbs(-296, 40, 124, p, 0) + herbs(300, 30, 130, p, 1) + herbs(-392, 20, 104, p, 1) + herbs(408, 26, 118, p, 0) + herbs(-640, 40, 120, p, 0) + herbs(660, 30, 120, p, 1) + G(520, 60, 1, 0, L('M0 -180V0', '#d6a75c', 2) + P('M10 -26a26 26 0 1 0 16 38a22 22 0 1 1 -16 -38Z', '#ecb04a')) + G(-520, 70, 1, 0, L('M0 -190V0', '#d6a75c', 2) + star5(0, 20, 24, '#ecb04a'));
    if (k === 'plant') s += [[-300, 90, 1], [306, 70, 2], [-600, 60, 3], [640, 84, 4]].map(([x, y, q]) => L(`M${x} -180L${x - 34} ${y}M${x} -180L${x + 34} ${y}`, '#a77c46', 2.5) + vine(x - 26, y + 8, 200, 20, p, q) + vine(x + 24, y + 8, 160, 18, p, q + 7) + vine(x, y + 20, 240, 16, p, q + 13) + P(`M${x - 38} ${y}H${x + 38}C${x + 36} ${y + 40} ${x + 16} ${y + 52} ${x} ${y + 52}C${x - 16} ${y + 52} ${x - 36} ${y + 40} ${x - 38} ${y}Z`, q % 2 ? p.pot : '#fbf6da') + P(`M${x + 10} ${y}H${x + 38}C${x + 36} ${y + 40} ${x + 16} ${y + 52} ${x + 2} ${y + 52}Z`, '#0000001c') + [...Array(7)].map((_, i) => heartLeaf(x - 40 + i * 13, y - 14 - (i % 2) * 12, 19, 150 + i * 10, i % 2 ? p.leaf : '#7dbb5b', p.leaf2)).join('')).join('');
    if (k === 'snow') s += paperStar(-302, 116, 64, '#ffd45c', '#e6a92f', '#cfe3dc') + paperStar(310, 100, 56, '#ff6b74', '#c21f3a', '#cfe3dc') + paperStar(-430, 60, 40, '#f7fff4', '#bfdde0', '#cfe3dc') + paperStar(450, 66, 46, '#f7fff4', '#bfdde0', '#cfe3dc') + paperStar(-620, 110, 58, '#ff6b74', '#c21f3a', '#cfe3dc') + paperStar(640, 120, 62, '#ffd45c', '#e6a92f', '#cfe3dc');
    for (let x = x0; x < x1; x += 8.5) {
      const y = yAt(x);
      for (let j = 0; j < 3; j++) { const a = r() * 6.28, l = 15 + r() * 12; s += L(`M${f(x)} ${f(y)}L${f(x + Math.cos(a) * l)} ${f(y + Math.sin(a) * l * .8)}`, j ? p.leaf : p.leaf2, 4.2); }
      if (k === 'snow' && r() < .16) s += C(x, y - 12, 5 + r() * 3, '#fff');
    }
    for (let x = -238 - 230 * 3; x < x1; x += 57) if (Math.abs(x) > 232) s += C(x, yAt(x) + 10, 7, p.berry) + C(x - 2, yAt(x) + 8, 2, '#fff9');
    s += bulbs.map((b, i) => {
      const on = lit > i, c = p.bulb[i % 4];
      if (i === 12) return '';
      return L(`M${f(b.x)} ${f(b.y - 16)}v8`, '#2a1a12', 5) + P(`M${f(b.x - 8)} ${f(b.y - 8)}h16c4 12 -2 22 -8 26c-6 -4 -12 -14 -8 -26Z`, on ? c : p.lite ? '#8da067' : '#00000055', `stroke="${on ? '#fff8' : p.lite ? '#5d7440' : '#ffffff40'}" stroke-width="1.6"`) + (on ? E(b.x - 3, b.y, 2.2, 5, '#fff') : '');
    }).join('');
    const b = bulbs[12]; s += L(`M${f(b.x)} ${f(b.y - 14)}v8`, '#2a1a12', 4) + star5(b.x, b.y + 8, 19, lit > 12 ? '#ffdf5e' : p.lite ? '#8da067' : '#00000055', 0, .46).replace('/>', ` stroke="${lit > 12 ? '#fff' : p.lite ? '#5d7440' : '#ffffff55'}" stroke-width="1.8"/>`);
    return s;
  }
  function desk(p, k, x0, x1) {
    const [id, g] = grad([[0, p.desk], [.5, p.desk], [1, p.deskB]]), r = rng(5); let s = `<defs>${g}</defs><rect x="${x0}" y="640" width="${x1 - x0}" height="900" fill="url(#${id})"/>` + P(`M${x0} 640H${x1}V650H${x0}Z`, p.lite ? '#f0c48c' : k === 'snow' ? '#c2505a' : '#c67a2c') + P(`M${x0} 622H${x1}V640H${x0}Z`, '#0000003a');
    for (let i = 0; i < 16; i++) { const y = 676 + i * 32 + r() * 12, a = x0 + r() * 400; s += L(curve([[a, y], [a + 200, y - 5], [a + 420, y + 5], [a + 640 + r() * 300, y]], false), p.grain, 3); }
    // cloth runner
    s += P('M-168 640H168L236 1500H-236Z', p.runner) + P('M-168 640H-154L-218 1500H-236ZM168 640H154L218 1500H236Z', p.runner2) + [...Array(9)].map((_, i) => { const y = 690 + i * 64, w = 140 + i * 6; return star5(-w, y, 8, p.runner2) + star5(w, y, 8, p.runner2); }).join('');
    s += E(0, 748, 130, 20, '#00000050') + E(0, 930, 112, 15, '#00000048');
    if (k === 'candle') {
      s += candle(-160, 706, 30, 92, p.wax[0], p) + candle(-198, 722, 26, 58, p.wax[2], p) + candle(158, 704, 28, 74, p.wax[1], p) + candle(196, 724, 30, 110, p.wax[0], p);
      s += book(-330, 760, 150, 30, '#2f5148', '#ecb04a') + book(-322, 730, 130, 26, '#7a1e2c', '#ecb04a', -2) + candle(-330, 703, 30, 66, p.wax[0], p) + mush(-262, 772, 1.1, p.berry) + G(330, 776, 1.3, 0, E(0, 2, 44, 7, '#0005') + C(0, -52, 44, '#7fb8a6') + C(0, -52, 44, '#17383b55') + C(-12, -62, 28, '#e6fff2', 'opacity=".5"') + star5(8, -46, 14, '#ffedb5') + star5(-14, -34, 6, '#ffedb5') + P('M-34 4C-28 -14 28 -14 34 4Z', '#c98a2b')) + candle(420, 730, 34, 120, p.wax[2], p) + candle(-450, 748, 34, 130, p.wax[0], p);
      s += ginger(196, 888, .82, 14) + cinnamon(-190, 884, -18) + orange(-196, 838, 19) + holly(186, 806, .56, 150, p);
      s += G(-360, 880, 1, -12, [[-34, '#7a1e2c', -14], [0, '#2f5148', 0], [34, '#c98a2b', 14]].map(([o, c, a], i) => G(o, 0, 1, a, P('M-32 -92H32V0H-32Z', '#f4e3b8') + P('M-27 -87H27V-5H-27Z', c) + (i === 1 ? P('M6 -66a22 22 0 1 0 14 34a18 18 0 1 1 -14 -34Z', '#ffe08a') : star5(0, -46, 18, '#ffe08a')))).join('')) + holly(-280, 960, 1, 30, p) + G(340, 900, 1, 6, P('M-24 0C-46 -8 -50 -56 -14 -70V-96H14V-70C50 -56 46 -8 24 0Z', '#7a4f92aa') + P('M-36 -34C-20 -42 10 -28 36 -36C36 -14 28 -4 22 -2H-22C-30 -6 -36 -16 -36 -34Z', '#b98ccb') + P('M-11 -110H11V-94H-11Z', '#c98a5a') + C(-10, -22, 4, '#fff8') + C(8, -18, 3, '#fff8')) + ginger(450, 900, 1.1, -10) + orange(-470, 900, 30) + cinnamon(-520, 960, 20);
    }
    if (k === 'plant') {
      s += potted(-186, 716, 66, 50, '#fbf6da', '#ffffff', '#d8d2a8', monstera(-214, 670, .52, 132, p.leaf, '#ffffff66', p.leaf2) + monstera(-160, 668, .5, 214, p.leaf, '#ffffff66', p.leaf2) + monstera(-190, 662, .62, 176, '#5fae56', '#ffffff66', p.leaf)) + potted(182, 714, 62, 46, '#e98d62', '#ffc3a0', '#b9532c', cactus(182, 672, p)) + candle(-134, 728, 26, 44, p.wax[1], p) + candle(134, 726, 26, 58, p.wax[0], p);
      s += potted(-340, 772, 104, 78, '#2f7a68', '#8ed0b4', '#1b5045', snakePlant(-352, 700, p) + snakePlant(-322, 700, p)) + potted(340, 772, 110, 80, p.pot, p.potHi, p.potSh, monstera(300, 694, .95, 146, p.leaf, '#ffffff66', p.leaf2) + monstera(384, 696, .95, 212, p.leaf, '#ffffff66', p.leaf2) + monstera(340, 684, 1.12, 180, '#5fae56', '#ffffff66', p.leaf)) + potted(-468, 760, 84, 60, '#f4d98d', '#fff', '#d3b05c', [...Array(13)].map((_, i) => leaf(-468, 706, 84 + i % 3 * 22, 9, -84 + i * 14, i % 2 ? p.leaf : '#7dbb5b')).join('')) + candle(456, 744, 34, 90, p.wax[2], p);
      s += orange(-194, 848, 19) + G(-190, 900, .85, 20, leaf(0, 0, 56, 14, -50, p.leaf, '#fff6') + leaf(0, 0, 60, 14, -10, p.leaf2, '#fff6') + leaf(0, 0, 52, 14, 30, '#7dbb5b', '#fff6')) + mush(188, 898, .95, p.berry) + mush(214, 902, .66, '#e98d62') + holly(190, 812, .5, 150, p);
      s += G(-340, 900, 1, -8, P('M-60 -60H60V24H-60Z', '#fffbe8') + P('M-60 -60H-46V24H-60Z', '#c4431f') + leaf(10, 8, 54, 14, 14, p.leaf, p.leaf2) + L('M-34 -40h44M-34 -26h30', '#b9b184', 3)) + orange(-460, 896, 28) + cinnamon(-260, 962, 12) + mush(360, 910, 1.4, p.berry) + mush(404, 916, 1, '#e98d62') + leaf(470, 930, 90, 20, 60, p.leaf, '#fff6') + leaf(470, 930, 80, 20, 100, p.leaf2, '#fff6');
    }
    if (k === 'snow') {
      s += pine(-196, 728, 120, 76, '#2f7c5c', '#fff') + star5(-196, 606, 11, '#ffd45c') + candle(-142, 724, 28, 58, p.wax[1], p) + candle(150, 710, 28, 92, p.wax[0], p) + G(200, 730, 1, 0, P('M-26 0L-29 -46H29L26 0Q0 5 -26 0Z', '#1f6a55') + L('M27 -36C50 -38 46 -8 25 -12', '#1f6a55', 8) + P('M-31 -47C-26 -61 -6 -58 0 -62C8 -66 29 -60 31 -47Z', '#fff') + L('M-21 -24q7 -9 14 0t14 0t14 0', '#fff', 3.4));
      s += pine(-330, 768, 210, 130, '#2f7c5c', '#fff') + star5(-330, 554, 17, '#ffd45c') + gift(-420, 790, 104, 76, '#f3efe0', '#1f6a55') + candle(-500, 750, 34, 104, p.wax[1], p) + gift(330, 776, 112, 84, '#1f6a55', '#ffd45c') + gift(334, 684, 66, 42, '#f3efe0', '#c21f3a') + candle(430, 744, 34, 116, p.wax[0], p) + candle(474, 758, 30, 70, p.wax[1], p);
      s += ginger(-194, 896, .84, -14) + cane(186, 902, .78, -24) + holly(196, 812, .54, 150, p) + orange(-196, 836, 16) + cinnamon(-330, 890, -16) + holly(-280, 960, 1, 24, p) + ginger(350, 910, 1.15, 10) + cane(450, 930, 1.1, 14) + orange(-450, 900, 28);
    }
    // back half of pot and bowl
    s += E(0, 592, 92, 17, p.potSh) + E(0, 596, 76, 11, '#ff7a1f') + E(0, 850, 124, 23, p.bowlIn);
    return s;
  }
  function potFront(p, k) {
    const legs = k === 'candle' ? P('M-66 722L-84 764H-66L-46 736ZM66 722L84 764H66L46 736ZM-8 740V768H10V740Z', p.potSh) : k === 'plant' ? E(0, 750, 92, 15, p.potSh) + E(0, 745, 92, 14, p.pot) : P('M-52 736H52L60 762H-60Z', p.potSh);
    const body = 'M-92 592C-136 640 -118 750 0 752C118 750 136 640 92 592Q0 626 -92 592Z';
    let s = L('M-108 622C-142 616 -142 664 -114 662M108 622C142 616 142 664 114 662', k === 'plant' ? p.potSh : p.potHi, 7) + legs + P(body, p.pot) + P('M92 592C136 640 118 750 0 752C70 730 96 660 74 602Z', p.potSh) + P('M-88 606C-118 650 -100 716 -56 736C-86 700 -92 650 -70 612Z', p.potHi, 'opacity=".75"') + P('M-98 588Q0 628 98 588L95 604Q0 646 -95 604Z', p.potHi) + P('M-95 604Q0 646 95 604L93 610Q0 654 -93 610Z', '#0004');
    if (k === 'candle') s += P('M8 652a30 30 0 1 0 20 46a24 24 0 1 1 -20 -46Z', p.emblem) + star5(18, 676, 9, p.emblem);
    if (k === 'plant') s += L('M-84 690Q0 724 84 690', p.emblem, 4) + leaf(-2, 716, 44, 15, -34, p.emblem) + leaf(2, 716, 44, 15, 34, p.emblem) + leaf(0, 716, 52, 14, 0, p.emblem);
    if (k === 'snow') s += G(0, 682, 1, 0, L('M0 -30V30M-26 -15L26 15M-26 15L26 -15M-7 -24L0 -17L7 -24M-7 24L0 17L7 24M-25 -6L-16 -9L-17 -19M25 6L16 9L17 19M-25 6L-16 9L-17 19M25 -6L16 -9L17 -19', p.emblem, 4.6));
    return s;
  }
  function bowlFront(p, k) {
    const body = 'M-124 850C-118 906 -74 936 0 936C74 936 118 906 124 850Q0 900 -124 850Z';
    let s = P(body, p.bowl) + P('M124 850C118 906 74 936 0 936C56 920 84 896 92 866Z', p.bowlSh) + P('M-112 866C-104 896 -84 916 -56 924C-82 904 -92 886 -92 874Z', p.bowlHi, 'opacity=".9"') + P('M-126 846Q0 896 126 846L125 858Q0 910 -125 858Z', p.bowlHi);
    if (k === 'snow') s = s.replace(/$/, P('M-126 846Q0 896 126 846L125 856Q0 907 -125 856Z', '#c21f3a') + star5(-40, 906, 9, '#c21f3a') + star5(0, 913, 9, '#1f6a55') + star5(40, 906, 9, '#c21f3a'));
    else if (k === 'plant') s += L('M-88 892Q0 928 88 892', '#fbe3b0', 3.6, 'stroke-dasharray="1 12"') + L('M-94 880Q0 918 94 880', '#fbe3b0', 3);
    else s += [-60, -30, 0, 30, 60].map((x, i) => i % 2 ? star5(x, 904 - Math.abs(x) * .12, 7, p.bowlSh) : P(`M${x + 3} ${897 - Math.abs(x) * .14}a9 9 0 1 0 6 13a7.5 7.5 0 1 1 -6 -13Z`, p.bowlSh)).join('');
    return s;
  }
  // Foreground, pinned to the edges of whatever screen this is.
  function fore(p, k, hw, bottom) {
    const w = Math.min(1.5, .72 + hw / 900);
    if (k === 'plant') return monstera(-hw - 30, bottom - 150 * w, 1.5 * w, -58, '#2c7442', '#ffffff3a', '#1b5532') + monstera(-hw - 40, bottom - 40, 1.6 * w, -92, '#3f8f4c', '#ffffff3a', '#236338') + monstera(hw + 34, bottom - 130 * w, 1.5 * w, 62, '#2c7442', '#ffffff3a', '#1b5532') + monstera(hw + 40, bottom - 20, 1.6 * w, 96, '#3f8f4c', '#ffffff3a', '#236338');
    const b = k === 'snow';
    return branch(-hw - 60, bottom - 26, 230 * w, -24, p, b, 1) + branch(-hw - 70, bottom - 110 * w, 180 * w, -2, p, b, 0) + `<g transform="scale(-1 1)">${branch(-hw - 60, bottom - 20, 230 * w, -26, p, b, 1)}${branch(-hw - 70, bottom - 120 * w, 180 * w, -4, p, b, 0)}</g>`;
  }

  // Kajal the cat, drawn in a 200 x 250 box, sitting on the line y = 226.
  function cat(k, p) {
    const fur = '#231518', edge = p.lite ? '#4d3a35' : '#a8622e';
    const hats = {
      candle: P('M44 66C70 54 130 54 158 64C150 76 60 78 44 66Z', '#4a2247') + P('M68 62C80 40 84 14 118 -10C124 -14 130 -6 124 0C116 10 126 40 134 61C112 68 88 68 68 62Z', '#5d2c58') + P('M70 58C90 66 114 66 133 57L134 63C112 70 88 70 67 64Z', '#ecb04a') + star5(100, 40, 9, '#ecb04a', 12),
      plant: [...Array(9)].map((_, i) => { const a = -150 + i * 15; return leaf(100 + Math.cos(a * Math.PI / 180 + .5) * 40, 68 + Math.sin(a * Math.PI / 180 + .5) * 14, 24, 8, -60 + i * 15, i % 2 ? '#4b9a4a' : '#7dbb5b', '#236338'); }).join('') + [[70, 60, '#f08bb0'], [100, 52, '#ffcf3f'], [130, 60, '#e5532f']].map(([x, y, c]) => [0, 72, 144, 216, 288].map(a => E(x, y - 7, 5, 7.5, c, `transform="rotate(${a} ${x} ${y})"`)).join('') + C(x, y, 4.4, '#fffbe6')).join(''),
      snow: P('M62 62C60 20 138 18 138 62Z', '#c21f3a') + L('M84 30L78 56M100 26V56M116 30L122 56', '#fff6ee', 5) + P('M56 56Q100 44 144 56V72Q100 60 56 72Z', '#fff6ee') + C(100, 18, 13, '#fff6ee')
    };
    return `<svg viewBox="0 -24 210 254" aria-hidden="true"><g class="tail">${L('M138 208C178 220 196 190 180 164C172 150 184 138 194 148', fur, 15)}${L('M184 158C178 148 186 140 192 146', edge, 3, 'opacity=".7"')}</g>
      ${P('M54 226C36 172 60 118 100 116C140 118 164 172 146 226Z', fur)}${L('M58 214C46 172 64 132 86 122', edge, 3.4, 'opacity=".75"')}
      ${P('M70 226C66 210 74 200 84 202C94 204 96 214 94 226ZM106 226C104 214 106 204 116 202C126 200 134 210 130 226Z', '#2e1d20')}${L('M78 216v8M86 216v8M114 216v8M122 216v8', '#120a0c', 2)}
      ${P('M58 72C54 50 54 36 60 24C72 32 84 44 92 58ZM142 72C146 50 146 36 140 24C128 32 116 44 108 58Z', fur)}${P('M64 58C61 48 62 42 64 36C70 42 76 48 80 56ZM136 58C139 48 138 42 136 36C130 42 124 48 120 56Z', '#8a4350')}
      ${P('M100 54C130 54 146 72 146 94C146 118 124 130 100 130C76 130 54 118 54 94C54 72 70 54 100 54Z', fur)}${L('M57 98C56 80 66 66 80 60', edge, 3.4, 'opacity=".75"')}
      <g class="eyes">${E(81, 92, 12.5, 13, '#ffd84f')}${E(119, 92, 12.5, 13, '#ffd84f')}<g class="pupils">${E(81, 92, 5, 10, '#140b0d')}${E(119, 92, 5, 10, '#140b0d')}${C(83.5, 87, 2.4, '#fff')}${C(121.5, 87, 2.4, '#fff')}</g></g>
      <g class="lids">${L('M69 94Q81 102 93 94M107 94Q119 102 131 94', '#ffd84f', 3.4)}</g>
      ${P('M95 106H105L100 112Z', '#e58a94')}${L('M100 112C98 118 91 118 89 114M100 112C102 118 109 118 111 114', '#c9a29b', 2.2)}${L('M66 108L42 104M66 114L44 118M134 108L158 104M134 114L156 118', '#e8d5c0', 1.6)}
      ${P('M66 124C86 136 114 136 134 124L136 136C114 148 86 148 64 136Z', p.ui.accent)}${C(100, 144, 7.5, '#ffd45c')}${L('M96 145h8', '#7d4a14', 2)}
      ${hats[k]}</svg>`;
  }

  const OMENS = {
    star: ['M50 8L61 38L93 39L67 58L77 90L50 71L23 90L33 58L7 39L39 38Z', 'A star. Someone says your name in a good room this {m}.'],
    key: ['M47 34A17 17 0 1 1 13 34A17 17 0 1 1 47 34M42 46L86 90M70 74L81 63M80 84L91 73', 'A key. Something stuck comes loose in {m}.'],
    heart: ['M50 86C12 58 6 34 20 20C34 8 48 20 50 32C52 20 66 8 80 20C94 34 88 58 50 86Z', 'A heart. {m} turns out softer than you expect.'],
    moon: ['M64 10A42 42 0 1 0 88 66A34 34 0 1 1 64 10Z', 'A moon. Sleep early in {m}. The good idea comes overnight.'],
    cup: ['M16 38H74C74 66 64 84 45 84C26 84 16 66 16 38ZM74 46C94 42 92 70 68 66M34 28C28 20 40 16 34 8M54 28C48 20 60 16 54 8', 'A teacup. {m} brings the long chat you needed.'],
    boat: ['M10 66H90L76 88H24ZM50 60V10L82 56H50M43 60V22L18 56H43', 'A little boat. Keep a bag half packed in {m}.'],
    paw: ['M50 90C28 92 26 72 38 60C46 50 54 50 62 60C74 72 72 92 50 90ZM30 46A9 11 0 1 1 12 46A9 11 0 1 1 30 46M48 28A9 11 0 1 1 30 28A9 11 0 1 1 48 28M70 28A9 11 0 1 1 52 28A9 11 0 1 1 70 28M88 46A9 11 0 1 1 70 46A9 11 0 1 1 88 46', 'A paw! A cat is clearly involved in your {m}. You are welcome.'],
    feather: ['M16 92C22 42 48 16 88 8C90 46 64 76 28 80M16 92L66 34M44 60L40 40M56 46L74 46', 'A feather. {m} wants you to carry less.'],
    mushroom: ['M8 52C10 16 90 16 92 52C70 62 30 62 8 52ZM38 59C40 72 36 84 33 90H67C64 84 60 72 62 59M34 38A5 5 0 1 1 33 38M62 32A6 6 0 1 1 61 32', 'A mushroom. Something grows in {m} while you are not looking.'],
    letter: ['M10 22H90V80H10ZM10 22L50 54L90 22', 'A letter. Check your inbox twice in {m}.'],
    mountain: ['M6 86L38 20L56 56L67 38L94 86ZM27 43L38 52L49 42', 'A mountain. Big climb in {m}, ridiculous view.'],
    bell: ['M50 14C74 16 74 40 78 62L88 74H12L22 62C26 40 26 16 50 14ZM50 14V6M41 78C41 92 59 92 59 78', 'A bell. {m} has news, the cheerful kind.'],
    house: ['M10 48L50 14L90 48M22 40V88H78V40M42 88V62H58V88', 'A house. {m} feels like home, wherever that is.']
  };

  // ---------- paper ----------
  const PAPER = {
    color: { page: ['Old page', '#f2dca6', '#3a1c14'], milk: ['Moon milk', '#eef0ee', '#1f2b3a'], rose: ['Rosehip', '#efa598', '#43131a'], saffron: ['Saffron', '#f4b942', '#43200a'], sage: ['Sage', '#b7cd98', '#1c351f'], night: ['Midnight', '#2c3556', '#ffe7ab'] },
    tex: { smooth: 'Smooth', crumple: 'Crumpled', fibre: 'Handmade', parch: 'Parchment', fleck: 'Star dust' },
    grid: { plain: 'Plain', lines: 'Lined', squares: 'Squares', dots: 'Dots', moons: 'Moons' }
  };
  const mix = (hex, to, a) => { const h = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), A = h(hex), B = h(to); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * a)).join(',')})`; };
  function paper(w, h, o, unit = 1, seed = 3) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = rng(seed);
    const base = PAPER.color[o.color][1], ink = PAPER.color[o.color][2], dk = o.color === 'night', shade = (a) => dk ? `rgba(0,0,0,${a * 1.5})` : `rgba(70,30,10,${a})`, light = a => `rgba(255,255,255,${dk ? a * .35 : a})`, tan = a => dk ? shade(a * .7) : `rgba(166,92,24,${a})`;
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 220; i++) { g.fillStyle = i % 2 ? shade(.05) : light(.12); g.fillRect(r() * w, r() * h, unit * 1.4, unit * 1.4); }
    if (o.tex === 'crumple') { // soft dents first, then fine crease lines with a lit and a shaded side
      const D = Math.max(w, h);
      for (let i = 0; i < 34; i++) { const x = r() * w, y = r() * h, R = D * (.07 + r() * .16), k = i % 2, q = g.createRadialGradient(x, y, 0, x + R * .3, y + R * .3, R); q.addColorStop(0, k ? shade(.09) : light(.3)); q.addColorStop(1, k ? shade(0) : light(0)); g.fillStyle = q; g.fillRect(0, 0, w, h); }
      for (let i = 0; i < 30; i++) {
        let x = r() * w, y = r() * h, a = r() * 6.28; const pts = [[x, y]]; for (let j = 0; j < 4; j++) { a += (r() - .5) * 1.1; x += Math.cos(a) * D * .06 * (1 + r()); y += Math.sin(a) * D * .06 * (1 + r()); pts.push([x, y]); }
        [[0, shade(.1)], [unit * 1.6, light(.3)]].forEach(([o2, c2]) => { g.strokeStyle = c2; g.lineWidth = unit * 1.3; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([p, q], j) => j ? g.lineTo(p + o2, q + o2) : g.moveTo(p + o2, q + o2)); g.stroke(); });
      }
    }
    if (o.tex === 'fibre') { for (let i = 0; i < w * h / (900 * unit); i++) { const x = r() * w, y = r() * h, l = (8 + r() * 20) * unit; g.strokeStyle = i % 3 ? shade(.24) : light(.7); g.lineWidth = unit * (.7 + r()); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * l * 2, y + (r() - .5) * l * 2, x + (r() - .5) * l * 2, y + (r() - .5) * l * 2); g.stroke(); } for (let i = 0; i < w * h / (9000 * unit * unit); i++) { g.fillStyle = ['#b9485a', '#5c8a4a', '#d99a35'][i % 3] + 'aa'; g.beginPath(); g.ellipse(r() * w, r() * h, unit * 4, unit * 2, r() * 6, 0, 7); g.fill(); } }
    if (o.tex === 'parch') { for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, R = (.1 + r() * .25) * w, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, tan(.2)); q.addColorStop(.8, tan(.13)); q.addColorStop(1, tan(0)); g.fillStyle = q; g.fillRect(0, 0, w, h); } [[0, 0, w, 0], [0, 0, 0, h], [w, 0, -w, 0], [0, h, 0, -h]].forEach(([x, y, dx, dy]) => { const q = g.createLinearGradient(x, y, x + dx * .16, y + dy * .16); q.addColorStop(0, tan(.6)); q.addColorStop(1, tan(0)); g.fillStyle = q; g.fillRect(0, 0, w, h); }); }
    g.strokeStyle = g.fillStyle = ink; g.globalAlpha = dk ? .28 : .26; g.lineWidth = Math.max(1, unit * 1.1); const st = 26 * unit;
    if (o.grid === 'lines' || o.grid === 'squares') for (let y = st; y < h; y += st) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - .5) * unit); g.stroke(); }
    if (o.grid === 'squares') for (let x = st * .6; x < w; x += st) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    if (o.grid === 'dots') { g.globalAlpha = .4; for (let y = st * .7; y < h; y += st * .8) for (let x = st * .5; x < w; x += st * .8) { g.beginPath(); g.arc(x, y, unit * 1.7, 0, 7); g.fill(); } }
    if (o.grid === 'moons') for (let y = st, j = 0; y < h; y += st * 1.5, j++) for (let x = st * (j % 2 ? .7 : 1.6); x < w; x += st * 1.9) { g.save(); g.translate(x, y); g.scale(unit, unit); g.rotate(-.5); g.fill(new Path2D('M2 -8a8.5 8.5 0 1 0 6 12a7 7 0 1 1 -6 -12Z')); g.restore(); }
    g.globalAlpha = 1;
    if (o.tex === 'fleck') for (let i = 0; i < w * h / (1700 * unit * unit); i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6); g.fillStyle = i % 3 ? (dk ? '#ffd76acc' : '#c98a1fcc') : '#ffffffdd'; const q = unit * (1.2 + r() * 3.2); g.scale(q / 5, q / 5); g.fill(new Path2D(starPath(7, .36, i % 2 ? 4 : 5))); g.restore(); }
    return c;
  }
  // One folded chit. All thirteen use this same picture.
  function folded(px, o, seal) {
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), m = px * .06, a = m, b = px - m, u = px / 100;
    g.save(); g.beginPath(); g.moveTo(a + u, a + 2 * u); g.lineTo(b - 2 * u, a); g.lineTo(b, b - 2 * u); g.lineTo(a, b); g.closePath(); g.clip(); g.drawImage(paper(px, px, o, u * .9, 9), 0, 0);
    const fl = (p, col) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }, M = px / 2;
    fl([[a, a], [a, b], [M, M]], 'rgba(255,255,255,.16)'); fl([[b, a], [b, b], [M, M]], 'rgba(50,15,5,.17)'); fl([[a, b], [b, b], [M, M]], 'rgba(50,15,5,.09)');
    g.shadowColor = 'rgba(40,10,0,.5)'; g.shadowBlur = 4 * u; g.shadowOffsetY = 2 * u; g.save(); g.beginPath(); g.moveTo(a, a); g.lineTo(b, a); g.lineTo(M + 2 * u, M + 9 * u); g.closePath(); g.fillStyle = PAPER.color[o.color][1]; g.fill(); g.shadowColor = 'transparent'; g.clip(); g.drawImage(paper(px, px, o, u * .9, 14), 0, 0); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, px, px); g.restore();
    g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(50,15,5,.32)'; g.lineWidth = 1.1 * u; g.beginPath(); g.moveTo(a, b); g.lineTo(M, M + 6 * u); g.lineTo(b, b); g.moveTo(a, a); g.lineTo(M + 2 * u, M + 9 * u); g.lineTo(b, a); g.stroke();
    g.fillStyle = seal; g.shadowColor = 'rgba(40,10,0,.45)'; g.shadowBlur = 3 * u; g.shadowOffsetY = 1.5 * u; g.beginPath(); for (let i = 0; i <= 14; i++) { const t = i / 14 * 6.283, R = (12.4 + (i % 14 % 3) * .9) * u; g.lineTo(M + 1.5 * u + Math.cos(t) * R, M + 5 * u + Math.sin(t) * R); } g.fill(); g.shadowColor = 'transparent';
    g.translate(M + 1.5 * u, M + 5 * u); g.scale(u, u); g.fillStyle = 'rgba(255,235,190,.9)'; g.fill(new Path2D(starPath(7.6, .44))); g.restore();
    return c;
  }
  return { VIBES, PAPER, OMENS, rng, sky, trees, wall, hang, desk, potFront, bowlFront, fore, cat, paper, folded, flames, bulbs, starPath };
})();
