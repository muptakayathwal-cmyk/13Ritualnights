{
const $ = id => document.getElementById(id), body = document.body, stage = $('stage'), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q;
const wait = ms => new Promise(r => setTimeout(r, ms));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ================= state =================
const fresh = () => ({ v: 1, step: 'title', vibe: 'candle', paper: { color: 'page', tex: 'crumple', grid: 'plain' }, wishes: [...Array(13)].map(() => ({ t: '', f: false })), cur: 0, mode: null, start: null, burnt: [], omens: [], shakes: 0, peeks: 0, opened: false, step1: '', sound: true, vol: { music: .7, amb: .7 }, at: 0 });
let S = fresh(), hadLocal = false, cloud = null, saveT = 0, saving = false, again = false;
const KEY = 'thirteen-wishes-1';
const good = o => o && o.v === 1 && Array.isArray(o.wishes) && o.wishes.length === 13;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (good(o)) { S = { ...fresh(), ...o }; hadLocal = true; } } catch (e) {}
if (good(window.claude?.hot?.data)) S = { ...fresh(), ...window.claude.hot.data };
window.claude?.hot?.snapshot?.(() => S);
function save() {
  S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  clearTimeout(saveT); saveT = setTimeout(push, 700);
}
async function push() { // private copy, so a round survives thirteen nights and a change of phone
  if (!cloud) return; if (saving) { again = true; return; } saving = true;
  try { await cloud.set({ at: S.at, json: JSON.stringify(S) }); } catch (e) {} saving = false; if (again) { again = false; push(); }
}
async function connect() {
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = await user?.id(); if (!db || !id) return;
    const ref = db.doc('data/users/' + id + '/ritual'), snap = await ref.get();
    if (snap.metadata?.fromCache && !snap.exists) return; cloud = ref;
    if (snap.exists) { const d = snap.data(); let o = null; try { o = JSON.parse(d.json); } catch (e) {} if (good(o) && !busy && (d.at > S.at || (!hadLocal && !S.wishes.some(w => w.f)))) { S = { ...fresh(), ...o }; try { localStorage.setItem(KEY, d.json); } catch (e) {} boot(); return; } }
    if (S.at) push();
  } catch (e) {}
}

// ================= dates =================
// A ritual night runs from 5 pm to 5 am, so 1 am still belongs to the evening before.
const clock = () => new Date(Date.now() + (window.__shift || 0));
const day = (y, m, d) => new Date(y, m, d, 12), add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const nightOf = t => { const k = new Date(t.getTime() - 5 * 36e5); return day(k.getFullYear(), k.getMonth(), k.getDate()); };
const isDark = t => t.getHours() >= 17 || t.getHours() < 5, diff = (a, b) => Math.round((a - b) / 864e5);
const fmt = (d, o = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('en-GB', o).format(d);
const seasonYear = () => { const n = nightOf(clock()); return n.getMonth() === 0 && n.getDate() < 7 ? n.getFullYear() - 1 : n.getFullYear(); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, fromIso = s => { const [y, m, d] = s.split('-').map(Number); return day(y, m - 1, d); };
const phaseOf = d => { const p = ((d - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1; return p < 0 ? p + 1 : p; };
const nights = n => n === 1 ? '1 night' : n + ' nights';
function status() {
  const done = S.burnt.length, left = 12 - done; if (S.mode !== 'real') return { done, left, ready: left, can: left > 0 };
  const t = clock(), i = diff(nightOf(t), fromIso(S.start)), open = i < 0 ? 0 : Math.min(12, i + (isDark(t) ? 1 : 0)), nx = add(fromIso(S.start), open); nx.setHours(17, 0, 0, 0);
  return { done, left, ready: Math.max(0, open - done), can: open > done && left > 0, next: nx };
}
const until = d => { const m = Math.max(1, Math.round((d - clock()) / 6e4)), h = Math.floor(m / 60); return h >= 48 ? Math.round(h / 24) + ' days' : h ? h + ' h ' + (m % 60) + ' min' : m + ' min'; };

// ================= room and camera =================
let W = 0, H = 0, U = 1, V = Art.VIBES[S.vibe], layers = {}, t = 0, last = 0, busy = false, flare = 0, embers = 1;
const cam = { x: 0, y: 0, z: 1 }, look = { x: 0, y: 0, px: 0, py: 0 };
const SHOT = { title: [-6, -34, 1.03], paper: [0, 60, 1.05], write: [10, 26, 1.05], shake: [0, 90, 1.1], start: [0, -36, 1.03], night: [0, 0, 1], last: [0, -110, 1.05] };
const DEPTH = { sky: .1, trees: .26, wall: .55, hang: .76, desk: 1, pot: 1, bowl: 1, fore: 1.7 };
const project = (d, x, y) => { const k = U * (1 + (cam.z - 1) * d); return [W / 2 + (x - cam.x * d) * k, H / 2 + (y - 500 - cam.y * d) * k, k]; };
function setLayer(id, z, box, inner) {
  const [x0, x1, y0, y1] = box, w = x1 - x0, h = y1 - y0; let el = layers[id]?.el;
  if (!el) { el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.classList.add('layer'); el.style.zIndex = z; stage.append(el); }
  el.setAttribute('viewBox', `${x0} ${y0} ${w} ${h}`); el.setAttribute('width', w * U); el.setAttribute('height', h * U); el.innerHTML = inner;
  const ox = -x0 * U, oy = (500 - y0) * U; el.style.transformOrigin = `${ox}px ${oy}px`; layers[id] = { el, d: DEPTH[id], ox, oy };
}
let hw = 300, top0 = 0, bot0 = 1000;
const box = d => [-(hw + 80 * d + 30), hw + 80 * d + 30, top0 - 130 * d - 30, bot0 + 130 * d + 40];
const moonDay = () => S.mode === 'quick' ? add(clock(), S.burnt.length) : clock();
const drawSky = () => setLayer('sky', 10, [-290, 290, 30, 640], Art.sky(V, S.vibe, phaseOf(moonDay())));
const lit = () => S.burnt.length + (S.opened ? 1 : 0);
const drawHang = () => { const b = box(DEPTH.hang); setLayer('hang', 60, [b[0], b[1], b[2], 420], Art.hang(V, S.vibe, b[0], b[1], lit())); };
function build() {
  V = Art.VIBES[S.vibe]; Art.flames.length = 0; body.dataset.vibe = S.vibe;
  for (const k in V.ui) if (k !== 'scheme') root.style.setProperty('--' + k, V.ui[k]); root.style.setProperty('--vig', V.vig);
  hw = W / U / 2; top0 = 500 - H / U / 2; bot0 = 500 + H / U / 2;
  drawSky(); setLayer('trees', 20, [-290, 290, 260, 720], Art.trees(V, S.vibe));
  let b = box(DEPTH.wall); setLayer('wall', 40, [b[0], b[1], b[2], 700], Art.wall(V, S.vibe, b[0], b[1])); drawHang();
  b = box(1); setLayer('desk', 70, [b[0], b[1], 520, b[3]], Art.desk(V, S.vibe, b[0], b[1]));
  setLayer('pot', 100, [-150, 150, 570, 780], Art.potFront(V, S.vibe)); setLayer('bowl', 120, [-135, 135, 836, 946], Art.bowlFront(V, S.vibe));
  b = box(1.7); setLayer('fore', 140, [b[0], b[1], bot0 - 420, b[3]], Art.fore(V, S.vibe, hw, bot0 + (W < 600 ? 60 : 30)));
  $('cat').innerHTML = Art.cat(S.vibe, V); $('cat').style.width = 178 * U + 'px'; pupils = $('cat').querySelector('.pupils');
  const g = 1050 * U; Object.assign($('glow').style, { width: g + 'px', height: g + 'px', background: `radial-gradient(circle, rgba(${V.glow},${V.glowA}) 0, rgba(${V.glow},${V.glowA * .45}) 32%, rgba(${V.glow},0) 68%)` });
  makeSprites(); skin();
}
function measure(force) {
  const w = innerWidth, h = innerHeight; if (!force && w === W && (h === H || document.activeElement?.matches('textarea,input'))) return;
  W = w; H = h; U = clamp(Math.min(H / 1000, W / 470), .3, 1.5);
  const q = Math.min(devicePixelRatio || 1, 1.6); FX.width = W * q; FX.height = H * q; FX.style.width = W + 'px'; FX.style.height = H + 'px'; fx.setTransform(q, 0, 0, q, 0, 0);
  BK.width = 440 * U * q; BK.height = 470 * U * q; BK.style.width = 440 * U + 'px'; BK.style.height = 470 * U + 'px'; bk.setTransform(U * q, 0, 0, U * q, 220 * U * q, -90 * U * q);
  build(); place(true); if (S.step === 'last' && !S.opened) lastStep();
}

// ================= drawing: fire, smoke, snow =================
const FX = $('fx'), fx = FX.getContext('2d'), BK = $('back'), bk = BK.getContext('2d'); let sprite = {}, pupils = null, bits = [], flakes = [], rockets = [];
function dot(rgb, a = 1) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), q = g.createRadialGradient(48, 48, 0, 48, 48, 48); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(.35, `rgba(${rgb},${a * .42})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(0, 0, 96, 96); return c; }
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',');
function makeSprites() { sprite = { glow: dot(V.glow, .8), smoke: dot(V.smoke, .55), hot: dot('255,240,190', 1), bulbs: V.bulb.map(c => dot(hexRgb(c), .75)) }; }
const stamp = (c, img, x, y, r, a = 1) => { c.globalAlpha = a; c.drawImage(img, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
function fire(x, y, w, h, seed) { // storybook flame: three nested, wobbling tongues
  for (let k = 0; k < 3; k++) {
    const ww = w * (1 - .27 * k), hh = h * (1 - .27 * k), n = k === 2 ? 3 : 5, x0 = x - ww / 2; fx.beginPath(); fx.moveTo(x0, y);
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n, prof = Math.pow(Math.sin(Math.PI * a), .85), tip = hh * prof * (.74 + .26 * Math.sin(t * (5 + i * 1.3) + seed + i * 2.1 + k * .7)), px = x0 + ww * a + Math.sin(t * 3.1 + seed + i * 1.7) * ww * .055, l = x0 + ww * i / n, r = l + ww / n, end = i === n - 1, val = end ? 0 : hh * .3 * Math.sin(Math.PI * (i + 1) / n);
      fx.quadraticCurveTo(l - ww * .015, y - tip * .62, px, y - tip); fx.quadraticCurveTo(r + ww * .015, y - tip * .62, r, y - val);
    }
    fx.quadraticCurveTo(x, y + ww * .2, x0, y); fx.fillStyle = V.flame[k]; fx.fill();
  }
}
function wick(x, y, h, seed) { const s = Math.sin(t * 2.3 + seed) * h * .1 + Math.sin(t * 7.7 + seed * 2) * h * .04, hh = h * (.94 + .08 * Math.sin(t * 9 + seed));
  [[1, 1, 1], [.62, .6, 2]].forEach(([a, b, c]) => { fx.beginPath(); fx.moveTo(x, y + h * .12); fx.bezierCurveTo(x + h * .42 * a, y, x + h * .2 * a + s * .5, y - hh * .5 * b, x + s * b, y - hh * b); fx.bezierCurveTo(x - h * .2 * a + s * .5, y - hh * .5 * b, x - h * .42 * a, y, x, y + h * .12); fx.fillStyle = V.flame[c]; fx.fill(); }); }
const spark = (x, y, p = {}) => bits.length < 260 && bits.push({ k: 's', x, y, vx: rand(-22, 22), vy: rand(-150, -70), life: 0, max: rand(.8, 2.1), r: rand(1.3, 3.2), c: pick([V.flame[1], V.flame[2], '#fff3c0']), w: rand(0, 6), ...p });
function stepBits(dt) {
  for (let i = bits.length; i--;) {
    const b = bits[i]; b.life += dt;
    if (b.k === 's') { b.vy += (b.g || -6) * dt; b.x += (b.vx + Math.sin(t * 4 + b.w) * 16) * dt; b.y += b.vy * dt; const q = 1 - b.life / b.max; if (q > 0) { fx.globalAlpha = Math.min(1, q * 1.6); fx.fillStyle = b.c; fx.beginPath(); fx.arc(b.x, b.y, b.r * (.5 + q * .5), 0, 7); fx.fill(); fx.globalAlpha = 1; } }
    else if (b.k === 'o') { // smoke gathering into an omen
      const q = clamp((b.life - b.wait) / 1.15, 0, 1), e = 1 - Math.pow(1 - q, 3), gone = clamp((b.life - b.wait - 3.3) / 1.3, 0, 1); if (b.life > b.wait) {
        const [cx, cy, k] = project(.55, b.tx, b.ty), x = lerp(b.x, cx, e) + Math.sin(t * 1.4 + b.w) * (3 + (1 - e) * 46 + gone * 30) * U + gone * b.vx * U, y = lerp(b.y, cy, e) + Math.cos(t * 1.1 + b.w) * 2.4 * U - gone * 70 * U;
        stamp(fx, sprite.smoke, x, y, (11 + (1 - e) * 20 + gone * 26) * k, Math.min(1, q * 3) * (1 - gone)); if (e > .7) stamp(fx, sprite.hot, x, y, 4.6 * k, (e - .7) * 2.4 * (1 - gone)); }
    } else if (b.k === 'm') { // the wish itself, flying to its light on the garland
      const q = clamp(b.life / b.max, 0, 1), e = q * q * (3 - 2 * q), bl = Art.bulbs[b.i], [x2, y2] = project(DEPTH.hang, bl.x, bl.y + 6), x = lerp(b.x, x2, e) + Math.sin(e * Math.PI) * b.sw * U, y = lerp(b.y, y2, e) - Math.sin(e * Math.PI) * 30 * U;
      if (V.lite) stamp(fx, sprite.glow, x, y, 34 * U); stamp(fx, sprite.hot, x, y, 26 * U); if (Math.random() < .8) spark(x, y, { vx: rand(-14, 14), vy: rand(-8, 30), max: .7, g: 40 });
      if (q >= 1) { b.life = b.max + 1; b.done(); for (let j = 0; j < 16; j++) { const a = j / 16 * 6.28; spark(x2, y2, { vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, g: 60, max: .8 }); } }
    }
    if (b.life > b.max) bits.splice(i, 1);
  }
}
function weather(dt) {
  bk.clearRect(-220, 90, 440, 470); const n = calm ? 0 : S.vibe === 'snow' ? 80 : S.vibe === 'candle' ? 42 : 14;
  while (flakes.length < n) flakes.push({ x: rand(-210, 210), y: rand(90, 540), r: rand(1.4, 4.2), w: rand(0, 6), v: rand(18, 50) }); flakes.length = Math.min(flakes.length, n);
  for (const f of flakes) { f.y += f.v * dt; f.x += Math.sin(t * .8 + f.w) * 14 * dt; if (f.y > 545) { f.y = 92; f.x = rand(-210, 210); } bk.globalAlpha = V.lite ? .75 : .5 + f.r / 9; bk.fillStyle = V.lite ? pick2(f, ['#5fae56', '#fffbe6', '#f08bb0']) : '#fff'; bk.beginPath(); V.lite ? bk.ellipse(f.x, f.y, f.r * 1.5, f.r * .7, t + f.w, 0, 7) : bk.arc(f.x, f.y, f.r, 0, 7); bk.fill(); }
  bk.globalAlpha = 1;
  for (let i = rockets.length; i--;) { const r = rockets[i]; r.l += dt; if (r.l < 0) continue;
    if (r.l < .7) { const q = r.l / .7; bk.fillStyle = r.c; bk.beginPath(); bk.arc(lerp(r.x0, r.x, q), lerp(520, r.y, 1 - (1 - q) ** 2), 3, 0, 7); bk.fill(); }
    else { if (!r.b) { r.b = 1; Sound.boom(); } const q = (r.l - .7) / 1.5; if (q > 1) { rockets.splice(i, 1); continue; } bk.globalAlpha = 1 - q * q; for (let j = 0; j < 40; j++) { const a = j * 2.4, R = r.R * (1 - (1 - q) ** 3) * (.35 + (j % 5) * .16); bk.fillStyle = j % 3 ? r.c : '#fff'; bk.beginPath(); bk.arc(r.x + Math.cos(a) * R, r.y + Math.sin(a) * R + q * q * 40, 3.4 * (1 - q * .6), 0, 7); bk.fill(); } bk.globalAlpha = 1; } }
}
const pick2 = (f, a) => a[Math.floor(f.w * 9) % a.length];
const fireworks = n => { if (!calm) for (let i = 0; i < n; i++) rockets.push({ l: -i * .55, x0: rand(-60, 60), x: rand(-140, 140), y: rand(180, 330), R: rand(80, 130), c: pick(V.bulb) }); };

// ================= the thirteen chits =================
let cs = 80, skinUrl = '', chitCanvas = null; const chits = [];
const SLOT = [[0, 842], [-46, 838], [48, 839], [24, 818], [-26, 816], [-86, 834], [88, 834], [70, 814], [-68, 812], [2, 794], [44, 792], [-44, 790], [-92, 806]];
for (let i = 0; i < 13; i++) { const el = document.createElement('button'); el.type = 'button'; el.className = 'chit'; el.tabIndex = -1; $('actors').append(el); const c = { i, el, x: 0, y: 0, r: rand(-20, 20), s: 0, vx: 0, vy: 0, vr: 0, vs: 0, tx: 0, ty: 0, tr: 0, ts: 0, home: 0, tilt: rand(-26, 26), k: 90, slot: i, pin: null }; chits.push(c); drag(c); }
function skin() {
  cs = clamp(98 * U, 58, 118); chitCanvas = Art.folded(240, S.paper, V.ui.accent); skinUrl = `url(${chitCanvas.toDataURL('image/jpeg', .9)})`;
  const png = `url(${chitCanvas.toDataURL()})`; for (const c of chits) { c.el.style.width = c.el.style.height = cs + 'px'; c.el.style.backgroundImage = png; } skinUrl = png;
  const sh = Art.paper(680, 508, S.paper, 2.3, 3).toDataURL('image/jpeg', .86); sheetUrl = `url(${sh})`; $('sheet').style.backgroundImage = $('lastSheet').style.backgroundImage = sheetUrl; root.style.setProperty('--paperInk', Art.PAPER.color[S.paper.color][2]); pips();
}
let sheetUrl = '';
const inBowl = c => S.wishes[c.i].f && !S.wishes[c.i].b;
function place(now) { // where every chit wants to be, for the current step
  if (S.step === 'paper') {
    const top = 66, r = $('s-paper').getBoundingClientRect(), bot = Math.max(top + 120, r.top - 8), h = bot - top, rows = [4, 5, 4], g = Math.min(h / 3, W / 5.3, 128), sc = g * .93 / cs; let i = 0;
    rows.forEach((n, j) => { for (let q = 0; q < n; q++, i++) Object.assign(chits[i], { pin: [W / 2 + (q - (n - 1) / 2) * g, top + h / 2 + (j - 1) * g], tr: chits[i].tilt * .22, ts: sc }); });
  } else {
    let s = 0; for (const c of chits) { if (c.fix) continue; c.pin = null; if (inBowl(c)) { c.slot = s++; c.tr = c.tilt; c.ts = .84; } else c.ts = 0; }
  }
  for (const c of chits) if (!c.held && !c.fix) { c.el.style.zIndex = S.step === 'paper' ? 160 : c.air ? 210 : 110 + Math.round((SLOT[c.slot][1] - 788) / 6); c.el.disabled = S.step !== 'night'; }
  const first = chits.find(inBowl); for (const c of chits) { if (c.fix) continue; c.el.tabIndex = S.step === 'night' && c === first ? 0 : -1; c.el.setAttribute('aria-label', 'A folded chit. Press Enter to burn it.'); }
  if (now) for (const c of chits) { target(c); c.x = c.tx; c.y = c.ty; c.r = c.tr; c.s = c.ts; }
}
function target(c) { if (c.held || c.fix) return; if (c.pin) [c.tx, c.ty] = c.pin; else { const [x, y] = project(1, ...SLOT[c.slot]); c.tx = x; c.ty = y; } }
function moveChits(dt) {
  const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
  for (const c of chits) {
    target(c); const k = c.held ? 420 : c.k, d = c.held ? 30 : 2 * Math.sqrt(k) * .72;
    if (calm) { c.x = c.tx; c.y = c.ty; c.r = c.tr; c.s = c.ts; }
    else for (let j = 0; j < n; j++) { c.vx += ((c.tx - c.x) * k - c.vx * d) * h; c.vy += ((c.ty - c.y) * k - c.vy * d) * h; c.vr += ((c.tr + (c.held ? clamp(c.vx * .035, -34, 34) : 0) - c.r) * 90 - c.vr * 13) * h; c.vs += ((c.ts - c.s) * 150 - c.vs * 19) * h; c.x += c.vx * h; c.y += c.vy * h; c.r += c.vr * h; c.s += c.vs * h; }
    const s = Math.max(0, c.s); c.el.style.visibility = s < .02 ? 'hidden' : 'visible'; c.el.style.transform = `translate3d(${(c.x - cs / 2).toFixed(1)}px,${(c.y - cs / 2).toFixed(1)}px,0) rotate(${c.r.toFixed(2)}deg) scale(${s.toFixed(3)})${c.flip ? ` rotateY(${c.flip}deg)` : ''}`;
    if (c.air && Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) < 26 * U) { c.air = false; place(); }
  }
}
const nearFire = c => { const [x, y] = project(1, 0, 560); return Math.abs(c.x - x) < 118 * U && c.y > y - 190 * U && c.y < y + 130 * U; };
function drag(c) {
  let sx, sy, moved, was, hotT; const el = c.el;
  el.addEventListener('pointerdown', e => { if (S.step !== 'night' || busy) return; e.preventDefault(); Sound.init(); el.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; moved = was = false; c.held = true; c.tx = e.clientX; c.ty = e.clientY - (touch ? 26 : 0); c.ts = 1.12; el.style.zIndex = 210; el.classList.add('hold'); Sound.rustle(); });
  el.addEventListener('pointermove', e => {
    if (!c.held) return; if (Math.hypot(e.clientX - sx, e.clientY - sy) > 9) moved = true;
    if (moved && !status().can) { drop(); refuse(); return; }
    c.tx = e.clientX; c.ty = e.clientY - (touch ? 26 : 0); look.px = (e.clientX - W / 2) / W; look.py = (e.clientY - H / 2) / H;
    const hot = nearFire(c); el.classList.toggle('hot', hot); flare = hot ? Math.max(flare, .5) : 0; if (hot && !was) { was = true; clearTimeout(hotT); hotT = setTimeout(() => c.held && nearFire(c) && up(), 650); } if (!hot) clearTimeout(hotT);
  });
  const drop = () => { c.held = false; clearTimeout(hotT); el.classList.remove('hold', 'hot'); flare = 0; look.px = look.py = 0; place(); };
  const up = () => { if (!c.held) return; const hot = nearFire(c); drop(); if (hot && status().can) return burn(c); if (!moved) { S.peeks++; save(); c.vr = 420 * (Math.random() < .5 ? -1 : 1); Sound.nope(); say(pick(PEEK)); } else if (was) say(pick(['Cold feet? It was barely warm.', 'So close. The fire is a little offended.', 'Changing your mind is allowed. Pick another.'])); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => c.held && drop());
  el.addEventListener('click', e => { if (e.detail === 0 && S.step === 'night' && !busy) status().can ? burn(c) : refuse(); });
}
const PEEK = ['No peeking!', 'I saw that. Paws off the seal.', 'It says "mind your own business". Drag it, don\'t open it.', 'If you look, it is just a to-do list.', 'Nice try. Even I don\'t know which one that is.'];
function refuse() { const s = status(); Sound.nope(); say(s.left ? `Not yet. The next one burns ${s.next - clock() < 864e5 ? 'after dark' : 'on ' + fmt(s.next, { weekday: 'long', day: 'numeric', month: 'long' })}. That's in ${until(s.next)}.` : 'All twelve are gone. One left!'); }

// ================= burning =================
const BN = 150, noiseMap = (() => { const r = Art.rng(77), g = [7, 15, 31].map(n => [n, [...Array((n + 2) ** 2)].map(r)]), m = new Float32Array(BN * BN); for (let y = 0; y < BN; y++) for (let x = 0; x < BN; x++) { let v = 0, a = .55; for (const [n, d] of g) { const u = x / BN * n, w = y / BN * n, i = u | 0, j = w | 0, s = q => q * q * (3 - 2 * q), p = s(u - i), q = s(w - j), o = n + 2; v += a * lerp(lerp(d[j * o + i], d[j * o + i + 1], p), lerp(d[(j + 1) * o + i], d[(j + 1) * o + i + 1], p), q); a *= .5; } m[y * BN + x] = clamp(v * .8 + (1 - y / BN) * .34 + Math.hypot(x / BN - .5, y / BN - .6) * -.06, 0, 1.1); } return m; })();
const B = { on: false, p: 0 }, bc = $('burn').getContext('2d', { willReadFrequently: true });
function startBurn(c) { bc.clearRect(0, 0, BN, BN); bc.drawImage(chitCanvas, 0, 0, BN, BN); B.src = bc.getImageData(0, 0, BN, BN); B.out = bc.createImageData(BN, BN); Object.assign(B, { on: true, p: 0, x: c.x, y: c.y, r: c.r, s: Math.max(.8, c.s) }); $('burn').style.width = $('burn').style.height = cs + 'px'; $('burn').style.visibility = 'visible'; }
function stepBurn(dt) {
  if (!B.on) return; B.p += dt / (calm ? 1 : 2.35); const p = B.p * 1.16 - .06, s = B.src.data, o = B.out.data, [fx0, fy0] = project(1, 0, 566), e = clamp(B.p * 2.6, 0, 1), q = 1 - (1 - e) ** 3;
  for (let i = 0, j = 0; i < noiseMap.length; i++, j += 4) { const d = noiseMap[i] - p, a = s[j + 3]; if (d < 0 || !a) { o[j + 3] = 0; continue; } o[j + 3] = a; if (d < .022) { o[j] = 255; o[j + 1] = 236; o[j + 2] = 150; } else if (d < .05) { o[j] = 255; o[j + 1] = 116; o[j + 2] = 24; } else if (d < .1) { o[j] = 40; o[j + 1] = 20; o[j + 2] = 16; } else { const m = d < .27 ? (d - .1) / .17 : 1; o[j] = lerp(74, s[j], m); o[j + 1] = lerp(38, s[j + 1], m); o[j + 2] = lerp(20, s[j + 2], m); } }
  bc.putImageData(B.out, 0, 0); const x = lerp(B.x, fx0, q), y = lerp(B.y, fy0 - 112 * U, q) + B.p ** 3 * 84 * U, r = B.r + Math.sin(B.p * 7) * 8, sc = lerp(B.s, .82, B.p); B.cx = x; B.cy = y;
  $('burn').style.transform = `translate3d(${x - cs / 2}px,${y - cs / 2}px,0) rotate(${r}deg) scale(${sc})`;
  for (let k = 0; k < 30 && !calm; k++) { const i = Math.random() * noiseMap.length | 0; if (Math.abs(noiseMap[i] - p) < .03 && B.src.data[i * 4 + 3]) { spark(x + (i % BN / BN - .5) * cs * sc, y + ((i / BN | 0) / BN - .5) * cs * sc, { vy: rand(-240, -90) * U }); if (k > 12) break; } }
  if (B.p >= 1) { B.on = false; $('burn').style.visibility = 'hidden'; }
}
function omen(key) {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', Art.OMENS[key][0]); const len = p.getTotalLength(), n = calm ? 60 : 110, [sx, sy] = project(1, 0, 520);
  for (let i = 0; i < n; i++) { const q = p.getPointAtLength(len * i / n); bits.push({ k: 'o', x: sx + rand(-30, 30) * U, y: sy + rand(-20, 20) * U, tx: (q.x - 50) * 1.6 - 4, ty: (q.y - 50) * 1.6 + 244, w: rand(0, 6), vx: rand(-60, 60), wait: calm ? 0 : rand(0, .8), life: 0, max: 6 }); }
}
async function burn(c) {
  if (busy || !inBowl(c)) return; busy = true; hush(); const n = S.burnt.length, w = S.wishes[c.i];
  if (!S.omens.length) S.omens = Object.keys(Art.OMENS).sort(() => Math.random() - .5);
  const key = S.omens[n]; startBurn(c); w.b = true; w.t = ''; S.burnt.push({ o: key, at: clock().getTime() }); save(); c.s = 0; c.ts = 0; c.el.style.visibility = 'hidden'; place(); hint(); label();
  flare = .85; Sound.burn(); navigator.vibrate?.(30); await wait(calm ? 700 : 1500); omen(key); await wait(500); flare = .4;
  const [x, y] = project(1, 0, 500); bits.push({ k: 'm', i: n, x, y, sw: rand(-70, 70), life: 0, max: calm ? .1 : 1.5, done: () => { drawHang(); Sound.chime(n); } });
  await wait(500); flare = 0; say(Art.OMENS[key][1].replace('{m}', MONTHS[n]), 9); await wait(2300);
  const real = S.mode === 'real', eve = real ? nightOf(clock()).getMonth() === 11 && nightOf(clock()).getDate() === 31 : n === 7; if (eve) { fireworks(7); await wait(900); say('Happy New Year! Those bangs are for you.', 6); await wait(1600); }
  busy = false; if (S.mode === 'quick') drawSky();
  if (S.burnt.length === 12) { await wait(1500); go('last'); } else { hint(); setTimeout(() => { if (S.step === 'night' && !busy) say(nightLine()); }, 3600); }
}

// ================= Kajal the cat =================
let sayT = 0; const bub = $('bubble');
function say(text, secs = 0) { clearTimeout(sayT); bub.firstElementChild.textContent = text; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('on', 'pop'); if (secs) sayT = setTimeout(hush, secs * 1000); }
const hush = () => bub.classList.remove('on');
$('cat').addEventListener('click', () => { Sound.init(); Math.random() < .6 ? Sound.purr() : Sound.meow(); $('cat').classList.add('happy'); setTimeout(() => $('cat').classList.remove('happy'), 1700); say(pick(['Prrrr. Yes, that spot.', 'I am Kajal. I read smoke, and I nap.', 'Did you know I was hired for my eyes?', 'The secret ingredient is always more candles.', S.peeks > 2 ? `You have tried to peek ${S.peeks} times. I keep notes.` : 'You may continue.']), 5); });
function titleLine() {
  const n = nightOf(clock()), y = seasonYear(), d = diff(n, day(y, 11, 21));
  if (d < 0) return d < -40 ? `${-d} nights until 21 December. Fancy a practice round?` : `Burning starts in ${nights(-d)}, on 21 December. Good time to write.`;
  if (d === 0) return clock().getHours() < 5 ? 'Still the night of the 21st, the longest one. Right on time.' : 'It is 21 December, the longest night. You are right on time.';
  if (d < 3) return `The 21st was ${nights(d)} ago. Catch up, or start on the 24th.`;
  if (d === 3) return 'Christmas Eve! The classic night to begin.';
  return d < 16 ? 'The Twelve Nights are running. You can still join in.' : 'Fancy a practice round?';
}
function nightLine() {
  const s = status(), n = s.done + 1; if (S.mode === 'quick') return n === 1 ? 'Drag any chit into the fire. I promise not to look either.' : pick([`Night ${n}. This one belongs to ${MONTHS[s.done]}.`, `Next! ${MONTHS[s.done]} is waiting.`, `Night ${n}. Trust your paw.`]);
  if (!s.can) return s.done ? pick(['That is tonight done. Go to bed.', 'Lovely burn. See you tomorrow after dark.', 'Done for tonight. I will guard the bowl.']) : `Your wishes are safe with me until ${fmt(s.next, { weekday: 'long', day: 'numeric', month: 'long' })}.`;
  if (s.ready > 1) return `You have ${s.ready} chits to burn: ${s.ready - 1} to catch up, and ${isDark(clock()) ? 'one for tonight' : 'more after dark'}.`.replace('and more', 'with more');
  return `Night ${n}, for ${MONTHS[s.done]}. Drag any chit into the fire.`;
}

// ================= steps =================
function label() { const n = S.burnt.length; $('nightLabel').textContent = S.mode ? n >= 12 ? 'Last wish' : `Night ${n + 1} of 12` : 'When to burn'; }
function hint() {
  if (S.step !== 'night') return; const s = status(); let h = '';
  if (busy) h = `${s.done} burnt, ${13 - s.done} left`; else if (s.can) h = s.ready > 1 && S.mode === 'real' ? `Drag a chit into the fire. ${s.ready} waiting.` : 'Drag a chit into the fire'; else if (s.left) h = s.next - clock() < 864e5 ? `Next burn in ${until(s.next)}` : `Next burn: ${fmt(s.next, { weekday: 'short', day: 'numeric', month: 'short' })}, after 5 pm`;
  $('hint').textContent = h; $('hint').hidden = !h; embers = s.can || busy ? 1 : .42;
}
function go(step, quiet) {
  const old = S.step; S.step = step; body.dataset.step = step; if (!quiet) save(); hush(); label(); embers = 1; if (step !== 'last') $('s-last').classList.remove('on');
  if (step === 'write') openWish(S.cur); if (step === 'shake') ticks(); if (step === 'start') starts(); if (step === 'last') lastStep(); hint(); place(old === step);
  if (step === 'title') setTimeout(() => S.step === 'title' && say(titleLine()), 500); if (step === 'night') setTimeout(() => S.step === 'night' && !busy && say(nightLine()), 700);
}
$('go').onclick = () => { Sound.init(); Sound.start(S.vibe); Sound.meow(); go('paper'); };

// paper
const swatch = o => `url(${Art.paper(132, 88, o, 1.15, 5).toDataURL('image/jpeg', .85)})`;
function papers() {
  [['oColor', 'color'], ['oTex', 'tex'], ['oGrid', 'grid']].forEach(([id, k]) => { const box = $(id); box.textContent = ''; for (const v in Art.PAPER[k]) { const b = document.createElement('button'), i = document.createElement('i'), name = k === 'color' ? Art.PAPER[k][v][0] : Art.PAPER[k][v]; b.type = 'button'; b.setAttribute('aria-pressed', S.paper[k] === v); i.style.backgroundImage = swatch({ ...S.paper, [k]: v }); b.append(i, name); b.onclick = () => { S.paper = { ...S.paper, [k]: v }; Sound.rustle(); save(); papers(); flipAll(); }; box.append(b); } });
}
function flipAll() { // ripple the new paper through all thirteen
  if (calm) return skin(); chits.forEach((c, i) => { const t0 = performance.now() + i * 34; let done = false; const f = n => { const q = clamp((n - t0) / 340, 0, 1); c.flip = q < .5 ? q * 180 : (q - 1) * 180; if (q >= .5 && !done) { done = true; if (!i) skin2 = null; c.el.style.backgroundImage = (skin2 ??= freshSkin()); } if (q < 1) requestAnimationFrame(f); else { c.flip = 0; if (i === 12) skin(); } }; requestAnimationFrame(f); });
}
let skin2 = null; const freshSkin = () => `url(${Art.folded(240, S.paper, V.ui.accent).toDataURL()})`;
$('paperDone').onclick = () => { Sound.fold(); S.cur = Math.max(0, S.wishes.findIndex(w => !w.f)); go('write'); };

// writing
const IDEAS = ['I sleep well and wake up before the alarm.', 'I say no without writing a paragraph about it.', 'I have work I am proud to show people.', 'My home feels calm when I walk in.', 'I laugh until it hurts at least once a week.', 'I saved more than I spent.', 'I took the trip I keep talking about.', 'My body feels strong.', 'I call the people I love more often.', 'I made something with my hands and kept it.', 'I am brave in the meetings that matter.', 'I read a book every month.', 'My plants are alive and thriving.', 'I found my people in this city.', 'I ask for help early.', 'I learned to cook five things really well.', 'I am paid what my work is worth.', 'I forgave someone, quietly.', 'I spend mornings away from my phone.', 'I finished the thing I started.', 'I danced at a wedding.', 'I feel at home in my own skin.', 'I said yes to one ridiculous adventure.', 'Good news arrived when I had stopped waiting.'];
let ideaBag = []; const idea = () => { if (!ideaBag.length) ideaBag = IDEAS.filter(x => !S.wishes.some(w => w.t === x)).sort(() => Math.random() - .5); return ideaBag.pop() || pick(IDEAS); };
const wish = $('wish'); let blankOk = false;
const HINT = 'Write it as if it has already come true.';
function openWish(i) { S.cur = i; blankOk = false; const w = S.wishes[i]; wish.value = w.t; $('wishNo').textContent = `Wish ${i + 1} of 13`; $('fold').textContent = 'Fold it'; $('writeHint').textContent = w.w ? 'This is your wild card. Leave it blank or fill it in.' : i === 12 ? 'Last one. Make it a good one.' : HINT; const all = S.wishes.every(w => w.f); $('toBowl').hidden = !all; $('rest').hidden = all; $('sheet').style.visibility = ''; pips(); }
function pips() { if (S.step !== 'write') return; const box = $('pips'); if (!box.children.length) S.wishes.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.onclick = () => { stash(); Sound.tap(); openWish(i); }; box.append(b); }); [...box.children].forEach((b, i) => { const w = S.wishes[i]; b.className = (w.f ? 'f' : '') + (i === S.cur ? ' cur' : ''); b.style.backgroundImage = w.f ? skinUrl : ''; b.setAttribute('aria-label', `Wish ${i + 1}, ${w.f ? 'folded' : 'not written yet'}`); }); }
const stash = () => { S.wishes[S.cur].t = wish.value; };
wish.addEventListener('input', () => { stash(); if (blankOk) { blankOk = false; $('fold').textContent = 'Fold it'; $('writeHint').textContent = HINT; } save(); });
$('idea').onclick = () => { Sound.tap(); wish.value = idea(); stash(); save(); };
let folding = false;
$('fold').onclick = async () => {
  if (folding) return; const text = wish.value.trim(), w = S.wishes[S.cur];
  if (!text) { if (S.wishes.some((x, i) => i !== S.cur && x.w)) { $('writeHint').textContent = 'You already have one wild card. Give this one a few words.'; Sound.nope(); return; } if (!blankOk && !w.w) { blankOk = true; $('fold').textContent = 'Fold it blank'; $('writeHint').textContent = 'Blank means wild card. If it is the last chit left, you write it then.'; return; } }
  folding = true; stopVoice(); wish.blur(); w.t = text; w.f = true; w.w = !text; const c = chits[S.cur]; await foldSheet(c, text); save();
  const nx = S.wishes.findIndex(x => !x.f); if (nx < 0) { await wait(650); go('shake'); say('All thirteen are in. Ready to mix them up?'); } else { openWish(nx); if (!calm) $('sheet').animate([{ transform: 'translateY(-46px) rotate(-7deg)', opacity: 0 }, { transform: 'rotate(-1deg)', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); if (!touch) wish.focus(); } folding = false;
};
async function foldSheet(c, text) {
  const sh = $('sheet'), r = { x: sh.offsetLeft, y: sh.offsetTop, w: sh.offsetWidth, h: sh.offsetHeight }; Sound.fold(); const cx = r.x + r.w * .75, cy = r.y + r.h * .75;
  if (!calm) {
    const F = document.createElement('div'); F.id = 'folder'; Object.assign(F.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); document.body.append(F); sh.style.visibility = 'hidden';
    const part = (x, y, w, h, o = {}) => { const i = document.createElement('i'); Object.assign(i.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', backgroundImage: sheetUrl, backgroundSize: `${r.w}px ${r.h}px`, backgroundPosition: `${-x}px ${-y}px`, ...o }); F.append(i); return i; };
    const h2 = r.h / 2, w2 = r.w / 2, ease = 'cubic-bezier(.5,0,.4,1)'; part(0, h2, r.w, h2); const T = part(0, 0, r.w, h2, { transformOrigin: '50% 100%' }), K = part(0, 0, r.w, h2, { transformOrigin: '50% 100%', filter: 'brightness(.92)' });
    T.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-180deg)' }], { duration: 250, easing: ease, fill: 'both' }); await K.animate([{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }], { duration: 250, easing: ease, fill: 'both' }).finished.catch(() => {});
    F.textContent = ''; part(w2, h2, w2, h2, { filter: 'brightness(.95)' }); const T2 = part(0, h2, w2, h2, { transformOrigin: '100% 50%', filter: 'brightness(.92)' }), K2 = part(0, h2, w2, h2, { transformOrigin: '100% 50%', filter: 'brightness(.86)' });
    T2.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(180deg)' }], { duration: 230, easing: ease, fill: 'both' }); await K2.animate([{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0)' }], { duration: 230, easing: ease, fill: 'both' }).finished.catch(() => {}); F.remove();
  }
  Object.assign(c, { x: cx, y: cy, s: r.h / 2 / cs, r: 0, vx: 0, vy: -240, vr: 260, vs: 0, air: true, k: 60 }); place(); pips(); setTimeout(() => { c.k = 90; c.air = false; place(); Sound.rustle(); }, 620); await wait(calm ? 0 : 180);
}
$('rest').onclick = async () => { if (folding) return; folding = true; stash(); for (let i = 0; i < 13; i++) { const w = S.wishes[i]; if (w.f) continue; if (!w.t.trim()) w.t = idea(); w.f = true; const c = chits[i]; Object.assign(c, { x: W / 2 + rand(-60, 60), y: H * .3, s: .4, vx: rand(-500, 500), vy: -300, vr: rand(-500, 500), air: true }); place(); pips(); Sound.rustle(); await wait(calm ? 0 : 90); } save(); await wait(700); folding = false; go('shake'); say('I wrote what any sensible cat would want.'); };
$('toBowl').onclick = () => { stash(); if (!wish.value.trim()) S.wishes[S.cur].w = !S.wishes.some((x, i) => i !== S.cur && x.w); save(); go('shake'); };

// dictation, where the browser offers it; the keyboard's own mic everywhere else
let dict = null, hearing = false, baseText = '';
function webSpeech() { // the browser's own voice typing, used when the page runs on its own outside Claude
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR || window.claude) return null;
  let rec = null; const cb = {};
  return {
    onPartial: f => { cb.partial = f; }, onFinal: f => { cb.final = f; }, onState: f => { cb.state = f; },
    start: () => new Promise((ok, no) => {
      rec = new SR(); rec.lang = navigator.language || 'en-GB'; rec.interimResults = true; rec.continuous = true;
      rec.onstart = () => { cb.state?.({ state: 'listening' }); ok(); };
      rec.onresult = e => { let part = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) cb.final?.({ text: r[0].transcript.trim() }); else part += r[0].transcript; } cb.partial?.({ text: part.trim() }); };
      rec.onerror = e => no({ code: /not-allowed|service-not-allowed/.test(e.error) ? 'not_granted' : e.error });
      rec.onend = () => cb.state?.({ state: 'idle' });
      try { rec.start(); } catch (e) { no(e); }
    }),
    stop: () => { rec?.stop(); return Promise.resolve(); }
  };
}
const micHint = m => { $('writeHint').textContent = m; };
function stopVoice() { if (hearing) dict?.stop?.().catch?.(() => {}); }
async function voice() {
  try { dict = await window.claude?.use?.('dictation') || null; } catch (e) { dict = null; } dict = dict || webSpeech(); if (!dict) return;
  dict.onPartial(({ text }) => { wish.value = (baseText + ' ' + text).trim(); stash(); }); dict.onFinal(({ text }) => { baseText = (baseText + ' ' + text).trim(); wish.value = baseText; stash(); save(); });
  dict.onState(({ state }) => { hearing = state !== 'idle'; $('speak').classList.toggle('live', hearing); $('speak').lastElementChild.textContent = hearing ? 'Listening' : 'Speak it'; if (!hearing) micHint(HINT); });
}
$('speak').onclick = () => {
  if (!dict) { wish.focus(); micHint(touch ? 'Now tap the mic on your keyboard and say it.' : 'This browser has no voice typing here. Use your computer\'s dictation key, or open this in Chrome.'); return; }
  if (hearing) return stopVoice(); baseText = wish.value.trim(); micHint('Say your wish. Tap again when you are done.'); dict.start().catch(e => { hearing = false; micHint(e?.code === 'not_granted' ? 'The mic is off for this page. Typing works just as well.' : 'I did not catch that. Try again, or type it.'); });
};

// shaking
const ticks = () => { $('shake').textContent = ['Shake the bowl', 'Shake again', 'One more'][S.shakes % 3]; };
function shake() {
  if (S.step !== 'shake' || busy) return; S.shakes++; Sound.shake(); navigator.vibrate?.(25); for (const c of chits) { c.vy = rand(-1500, -700) * U; c.vx = rand(-900, 900) * U; c.vr = rand(-900, 900); c.tilt = rand(-28, 28); }
  if (!calm) layers.bowl.el.animate([0, -9, 8, -6, 4, 0].map(r => ({ rotate: r + 'deg' })), { duration: 420 });
  if (S.shakes >= 3) { S.wishes = S.wishes.map(w => [Math.random(), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]); busy = true; setTimeout(() => { busy = false; Sound.chime(4); go('start'); say('Mixed. Even I lost track.'); }, 900); } else ticks(); save();
}
// shaking the phone: one firm shake counts as one shake of the bowl
const DM = window.DeviceMotionEvent; let feels = false, noShake = false, lastG = null, lastShake = 0, hearingMotion = false;
function jiggle() { Sound.shake(); navigator.vibrate?.(15); for (const c of chits) if (inBowl(c)) { c.vy = rand(-700, -300) * U; c.vx = rand(-300, 300) * U; c.vr = rand(-400, 400); } if (!calm) layers.bowl.el.animate([0, -5, 4, 0].map(r => ({ rotate: r + 'deg' })), { duration: 300 }); if (Math.random() < .3) say(pick(['Careful, the fire is right there.', 'Shaking it won\'t make it pick for you.', 'I felt that in my whiskers.']), 3); }
function onMotion(e) {
  if (!feels) { feels = true; motionUi(); }
  const a = e.acceleration, g = e.accelerationIncludingGravity; let m = 0;
  if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z); else if (g && g.x != null) { if (lastG) m = Math.hypot(g.x - lastG[0], g.y - lastG[1], g.z - lastG[2]); lastG = [g.x, g.y, g.z]; }
  const n = performance.now(); if (m < 13 || n - lastShake < 650 || busy || document.hidden || document.querySelector('dialog[open]')) return; lastShake = n;
  if (S.step === 'shake') shake(); else if (S.step === 'night' && !chits.some(c => c.held)) jiggle();
}
const listenMotion = () => { if (!hearingMotion) { hearingMotion = true; addEventListener('devicemotion', onMotion); } };
function motionUi() { $('motionHint').hidden = !feels && !noShake; $('motionBtn').hidden = feels || noShake || !DM || !touch; if (noShake) $('motionHint').textContent = 'Shaking your phone doesn\'t work here, so use the button.'; }
function noMotion() { noShake = true; motionUi(); }
if (DM && touch) listenMotion(); // where no permission is needed, shakes simply start arriving
$('motionBtn').onclick = async () => {
  Sound.init(); const ask = typeof DM?.requestPermission === 'function' ? DM.requestPermission().catch(() => 'denied') : null; // has to start inside the tap
  if (window.claude) { try { const p = await Promise.race([claude.use('permissions'), wait(3000)]); if (p?.state && await p.state('motion') === 'unavailable') return noMotion(); if (p?.request) await p.request(['motion']); } catch (e) {} }
  if (ask && await ask !== 'granted') return noMotion();
  listenMotion(); $('motionBtn').textContent = 'Listening for a shake'; setTimeout(() => { if (!feels) noMotion(); }, 1500);
};
motionUi();
$('shake').onclick = shake; $('reread').onclick = () => { S.shakes = 0; S.cur = 0; go('write'); };

// choosing the start
function starts() {
  const n = nightOf(clock()), y = seasonYear(), dark = isDark(clock()), box = $('starts'); box.textContent = '';
  const when = d => { const q = diff(n, d); return q < 0 ? `Starts in ${nights(-q)}.` : q === 0 ? (dark ? 'That is tonight.' : 'That is tonight, after dark.') : q < 14 ? `Began ${nights(q)} ago, so you would catch up on ${q === 1 ? 'one chit' : Math.min(12, q) + ' chits'}.` : 'Already finished this season.'; };
  const row = (title, text, note, mode, date) => { const b = document.createElement('button'); b.type = 'button'; for (const [tag, v] of [['b', title], ['span', text], ['em', note]]) { const e = document.createElement(tag); e.textContent = v; b.append(e); } b.onclick = () => { S.mode = mode; S.start = date ? iso(date) : null; Sound.chime(0); busy = false; go('night'); drawSky(); }; box.append(b); };
  const a = day(y, 11, 21), b = day(y, 11, 24);
  row('21 December', 'Winter solstice, the longest night. Last burn on 1 January.', when(a), 'real', a); row('24 December', 'Christmas Eve, the classic Twelve Nights. Last burn on 4 January.', when(b), 'real', b);
  if (diff(n, a) && diff(n, b)) row(`Tonight, ${fmt(n)}`, `Start whenever you like. Last burn on ${fmt(add(n, 11))}.`, 'No catching up needed.', 'real', n);
  row('All in one sitting', 'Quick play. Twelve nights pass in a few minutes.', 'Good for a first try.', 'quick');
}

// the last wish
const W13 = () => S.wishes.find(w => !w.b);
async function lastStep() {
  const c = chits.find(inBowl), w = W13(); if (!w) return; const by = add(clock(), 7); $('stepLabel').textContent = `First step, by ${fmt(by, { weekday: 'long', day: 'numeric', month: 'long' })}`; $('step1').value = S.step1;
  $('lastText').hidden = !!w.w; $('lastText').textContent = w.t; $('lastWild').hidden = !w.w; $('lastWild').value = w.w ? w.t : ''; $('lastSheet').style.minHeight = w.w ? '220px' : '';
  if (S.opened) { if (c) { c.fix = true; c.ts = 0; } $('s-last').classList.add('on'); return; }
  const lift = () => { if (!c) return; c.fix = true; c.tx = W / 2; c.ty = H * .77; c.tr = -4; c.ts = Math.min(1.7, H * .3 / cs); c.el.style.zIndex = 160; c.el.disabled = false; c.el.tabIndex = 0; c.el.setAttribute('aria-label', 'Open the last chit'); c.el.classList.add('hot'); };
  lift(); say('One left. This one is yours. Tap it.'); if (!c) return;
  c.el.onclick = async () => { if (S.opened || S.step !== 'last') return; c.el.onclick = null; S.opened = true; save(); Sound.fold(); Sound.chime(9); c.ts = 0; c.el.classList.remove('hot'); drawHang(); hush(); $('s-last').classList.add('on'); if (!calm) $('lastSheet').animate([{ transform: 'scale(.3,.18) rotate(8deg)' }, { transform: 'scale(1,.5) rotate(-3deg)', offset: .5 }, { transform: 'rotate(-1deg)' }], { duration: 620, easing: 'cubic-bezier(.3,1.2,.5,1)' }); fireworks(12); };
}
$('lastWild').addEventListener('input', e => { W13().t = e.target.value; save(); }); $('step1').addEventListener('input', e => { S.step1 = e.target.value; save(); });
$('copy').onclick = async () => { const s = W13().t + (S.step1 ? '\nFirst step: ' + S.step1 : ''); try { await navigator.clipboard.writeText(s); $('copy').textContent = 'Copied'; } catch (e) { $('copy').textContent = 'Copying is blocked here'; } setTimeout(() => $('copy').textContent = 'Copy my wish', 2200); };
let sure = 0; const restart = b => { if (sure !== b) { sure = b; const o = b.textContent; b.textContent = 'Erase everything? Tap again'; setTimeout(() => { if (sure === b) { sure = 0; b.textContent = o; } }, 3500); return; } sure = 0; const k = { vibe: S.vibe, paper: S.paper, sound: S.sound, vol: S.vol }; S = { ...fresh(), ...k }; $('pips').textContent = ''; for (const c of chits) { c.fix = false; c.el.onclick = null; c.el.classList.remove('hot'); } $('d-nights').close(); $('again').textContent = 'Start a new round'; $('reset').textContent = 'Start over'; drawHang(); drawSky(); go('title'); };
$('again').onclick = e => restart(e.currentTarget); $('reset').onclick = e => restart(e.currentTarget);

// ================= dialogs =================
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.x').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });
const moonIcon = d => { const p = phaseOf(d), q = Math.cos(p * 2 * Math.PI), rx = (Math.abs(q) * 14).toFixed(1), l = p <= .5; return `<svg viewBox="0 0 34 34" aria-hidden="true"><circle class="moon" cx="17" cy="17" r="14"/><path class="lit" d="M17 3A14 14 0 0 ${l ? 1 : 0} 17 31A${rx} 14 0 0 ${(q > 0) === l ? 0 : 1} 17 3Z"/></svg>`; };
let preview = 21;
function nightsPanel() {
  const y = seasonYear(), real = S.mode === 'real', quick = S.mode === 'quick', st = real ? fromIso(S.start) : day(y, 11, preview), s = status(), today = nightOf(clock()); $('pickStart').hidden = !!S.mode;
  [...$('pickStart').children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === preview)); const lastBurn = add(st, 11), xmas = st.getMonth() === 11 && st.getDate() === 24;
  $('nightsText').textContent = (quick ? 'Quick play: no waiting. Each door shows the month its night stands for.' : `One chit a night after dark, from ${fmt(st)} to ${fmt(lastBurn)}. ${xmas ? 'Open the thirteenth on the night of 5 January, or on Epiphany morning, the 6th.' : `Open the thirteenth once the twelfth has burned, or on ${fmt(add(st, 12))}.`} Each door shows the month its night stands for.`);
  let h = ''; for (let i = 0; i < 12; i++) { const d = add(st, i), b = S.burnt[i], now = S.mode && !b && (quick ? i === s.done : i === s.done && s.can), miss = real && !b && diff(today, d) > 0 && !now; h += `<div class="door ${b ? 'burnt' : now ? 'now' : ''}"><b>${quick ? 'Night ' + (i + 1) : fmt(d, { day: 'numeric', month: 'short' })}</b>${b ? `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="om" d="${Art.OMENS[b.o][0]}"/></svg>` : quick ? '' : moonIcon(add(d, 0))}<span>${b ? 'Burnt' : now ? 'Burn now' : miss ? 'To catch up' : quick ? 'Waiting' : fmt(d, { weekday: 'long' })}<br>${MONTHS[i]}</span></div>`; }
  h += `<div class="door last ${S.opened ? 'burnt' : s.done === 12 ? 'now' : ''}"><b>${quick ? 'The thirteenth' : fmt(add(st, xmas ? 13 : 12), { day: 'numeric', month: 'short' })}</b><svg viewBox="0 0 100 100" aria-hidden="true"><path class="om" d="${Art.OMENS.star[0]}"/></svg><span>${S.opened ? 'Opened' : 'Open the last wish'}<br>yours to make happen</span></div>`;
  $('doors').innerHTML = h; $('ics').hidden = !dl || quick; $('rush').hidden = !(real && s.left); $('reset').hidden = !(S.at && S.step !== 'title');
}
$('bNights').onclick = () => { nightsPanel(); $('d-nights').showModal(); $('d-nights').scrollTop = 0; };
[...$('pickStart').children].forEach(b => b.onclick = () => { preview = +b.dataset.s; nightsPanel(); });
$('rush').onclick = () => { S.mode = 'quick'; S.start = null; save(); $('d-nights').close(); label(); hint(); say('Impatient. I respect it.'); };
$('bHelp').onclick = () => { $('d-help').showModal(); $('d-help').scrollTop = 0; };
let dl = null; (async () => { try { dl = await window.claude?.use?.('downloads') || null; } catch (e) {}
  if (!dl && !window.claude) dl = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar' })); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } }; })();
$('ics').onclick = async () => {
  const st = S.mode === 'real' ? fromIso(S.start) : day(seasonYear(), 11, preview), p = n => String(n).padStart(2, '0'), at = (d, h) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(h)}0000`, ev = []; const xmas = st.getDate() === 24;
  for (let i = S.burnt.length; i <= 12; i++) { const d = add(st, i); ev.push('BEGIN:VEVENT', `UID:wish-${iso(st)}-${i + 1}@thirteen-wishes`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${at(d, 21)}`, `DTEND:${at(d, 21).replace('210000', '211500')}`, i < 12 ? `SUMMARY:Burn wish ${i + 1} of 12 (for ${MONTHS[i]})` : 'SUMMARY:Open your thirteenth wish', i < 12 ? 'DESCRIPTION:Draw one chit without looking and burn it.' : `DESCRIPTION:This one is yours to make happen.${xmas ? ' Tonight or tomorrow morning\\, Epiphany.' : ''}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Thirteen Wishes', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'); }
  const b = $('ics'), o = b.textContent; try { await dl.save({ filename: 'thirteen-wishes.ics', data: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thirteen Wishes//EN', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n' }); b.textContent = 'Saved. Open the file to add them'; } catch (e) { b.textContent = 'Not saved'; } setTimeout(() => b.textContent = o, 3000);
};

const thumb = k => { const p = Art.VIBES[k]; return `<svg viewBox="-150 330 300 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-300" y="0" width="600" height="700" fill="${p.wallA}"/><path d="M-120 560V400Q-110 350 0 318Q110 350 120 400V560Z" fill="${p.skyA}" stroke="${p.frame}" stroke-width="18"/><circle cx="-34" cy="412" r="26" fill="${p.moon}"/><path d="M20 520L62 400L104 520ZM-110 520L-80 440L-50 520Z" fill="${p.near}"/><rect x="-300" y="512" width="600" height="60" fill="${p.desk}"/><path d="M-20 452C-6 470 -2 478 0 496H-40C-44 480 -34 470 -20 452Z" fill="${p.flame[1]}" transform="translate(20 -4)"/><path d="M-36 486C-52 510 -40 540 0 540C40 540 52 510 36 486Z" fill="${p.pot}"/><path d="M-40 482H40V492H-40Z" fill="${p.potHi}"/>${k === 'plant' ? `<path d="M150 560C90 520 84 460 104 430C140 450 160 500 150 560ZM-150 560C-96 530 -92 480 -108 452C-140 470 -158 520 -150 560Z" fill="${p.leaf}"/>` : k === 'snow' ? [[-70, 380], [30, 372], [70, 440], [0, 446], [-90, 440]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join('') : `<path d="M112 512V452H134V512Z" fill="${p.wax[0]}"/><path d="M123 446C112 434 118 426 123 414C128 426 134 434 123 446Z" fill="${p.flame[2]}"/>`}</svg>`; };
function vibePanel() { $('vibes').innerHTML = Object.entries(Art.VIBES).map(([k, p]) => `<button type="button" data-k="${k}" aria-pressed="${k === S.vibe}">${thumb(k)}<span><b>${p.name}</b>${p.note}</span></button>`).join(''); [...$('vibes').children].forEach(b => b.onclick = () => setVibe(b.dataset.k)); }
async function setVibe(k) { Sound.init(); if (k === S.vibe) return $('d-vibe').close(); $('d-vibe').close(); Sound.blow(); $('dark').classList.add('on'); await wait(calm ? 0 : 320); S.vibe = k; save(); flakes = []; build(); place(); if (S.step === 'paper') papers(); Sound.start(k); await wait(calm ? 0 : 160); $('dark').classList.remove('on'); }
$('bVibe').onclick = () => { vibePanel(); $('vMusic').value = S.vol.music; $('vAmb').value = S.vol.amb; $('d-vibe').showModal(); };
$('vMusic').oninput = e => { Sound.init(); S.vol.music = +e.target.value; Sound.volume('music', S.vol.music); save(); }; $('vAmb').oninput = e => { Sound.init(); S.vol.amb = +e.target.value; Sound.volume('amb', S.vol.amb); save(); };
$('bSound').onclick = () => { Sound.init(); S.sound = Sound.toggle(); $('bSound').setAttribute('aria-pressed', S.sound); save(); };

// ================= looking around =================
let pan = null; stage.addEventListener('pointerdown', e => { Sound.init(); if (S.step === 'shake') { const [x, y] = project(1, 0, 870); if (Math.hypot(e.clientX - x, e.clientY - y) < 150 * U) return shake(); } if (e.pointerType !== 'mouse') pan = [e.clientX, e.clientY]; });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { if (!chits.some(c => c.held)) { look.px = (e.clientX - W / 2) / W; look.py = (e.clientY - H / 2) / H; } } else if (pan) { look.px = clamp((pan[0] - e.clientX) / W * 1.6, -1, 1); look.py = clamp((pan[1] - e.clientY) / H * 1.6, -1, 1); } gaze = [e.clientX, e.clientY]; });
addEventListener('pointerup', () => { if (pan) { pan = null; look.px = look.py = 0; } }); let gaze = null;
document.addEventListener('pointerdown', () => { if (!Sound.on && S.sound) Sound.toggle(true); Sound.init(); if (!heard) { heard = true; Sound.start(S.vibe); } }, { capture: true }); let heard = false;

// ================= the loop =================
function frame(n) {
  const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (!calm) t += dt;
  const [cx, cy, cz] = SHOT[S.step], sway = calm ? 0 : 1, e = calm ? 1 : 1 - Math.exp(-dt * 3.1); look.x = lerp(look.x, look.px * sway, 1 - Math.exp(-dt * 5)); look.y = lerp(look.y, look.py * sway, 1 - Math.exp(-dt * 5));
  base.x = lerp(base.x, cx, e); base.y = lerp(base.y, cy, e); base.z = lerp(base.z, cz, e); cam.x = base.x + look.x * 44 + Math.sin(t * .42) * 9 * sway; cam.y = base.y + look.y * 26 + Math.sin(t * .31 + 1) * 5 * sway; cam.z = base.z;
  for (const k in layers) { const L = layers[k], z = 1 + (cam.z - 1) * L.d; L.el.style.transform = `translate3d(${(W / 2 - L.ox - cam.x * L.d * U * z).toFixed(2)}px,${(H / 2 - L.oy - cam.y * L.d * U * z).toFixed(2)}px,0) scale(${z.toFixed(4)})`; }
  let [x, y, k] = project(.38, -220, 90); BK.style.transform = `translate3d(${x}px,${y}px,0)`; weather(dt);
  [x, y] = project(.55, 128, 527); const cw = 178 * U; $('cat').style.transform = `translate3d(${x - cw / 2}px,${y - cw * 1.195}px,0)`;
  if (pupils) { const hx = x - cw * .02, hy = y - cw * .64, g = gaze || [hx - 40, hy + 60], a = Math.atan2(g[1] - hy, g[0] - hx), m = Math.min(1, Math.hypot(g[0] - hx, g[1] - hy) / 90); pupils.setAttribute('transform', `translate(${(Math.cos(a) * 5 * m).toFixed(1)} ${(Math.sin(a) * 3.6 * m).toFixed(1)})`); }
  const bx = x - cw * .33, bw = Math.min(300, bx - 10); bub.style.maxWidth = bw + 'px'; bub.style.transform = `translate3d(${bx}px,${y - cw * .54}px,0) translate(-100%,-100%)`;
  [x, y] = project(1, 0, 590); const gs = 525 * U; $('glow').style.transform = `translate3d(${x - gs}px,${y - gs}px,0) scale(${(1 + flare * .22 + Math.sin(t * 7) * .012 + Math.sin(t * 11.3) * .01).toFixed(3)})`; $('glow').style.opacity = (.62 + .38 * embers) * (.93 + .07 * Math.sin(t * 5.1) * Math.sin(t * 3.3));
  fx.clearRect(0, 0, W, H); if (!V.lite) fx.globalCompositeOperation = 'lighter';
  Art.flames.forEach((f, i) => { const [a, b, q] = project(f.depth, f.x, f.y); if (a > -60 && a < W + 60) stamp(fx, sprite.glow, a, b - 10 * q, (74 + Math.sin(t * 6 + i) * 3) * q, V.lite ? .5 : .55); });
  const on = lit(); Art.bulbs.forEach((b, i) => { if (i < on) { const [a, c, q] = project(DEPTH.hang, b.x, b.y + 6); stamp(fx, i === 12 ? sprite.glow : sprite.bulbs[i % 4], a, c, (i === 12 ? 62 : 34) * q, .7 + .3 * Math.sin(t * 1.7 + i * 1.9)); } });
  fx.globalCompositeOperation = 'source-over'; Art.flames.forEach((f, i) => { const [a, b, q] = project(f.depth, f.x, f.y); if (a > -40 && a < W + 40) wick(a, b, f.h * q, i * 1.7); });
  power = lerp(power, embers + flare * .55, 1 - Math.exp(-dt * 6)); fire(x, y + 8 * U, (92 + power * 44) * k0(), Math.max(20, power * 146) * k0(), 1);
  if (!calm && Math.random() < dt * 7 * power) spark(x + rand(-46, 46) * U, y - 20 * U, { vy: rand(-150, -60) * U * 1.2 });
  stepBurn(dt); stepBits(dt); moveChits(dt); requestAnimationFrame(frame);
}
const base = { x: 0, y: -34, z: 1.03 }; let power = 1; const k0 = () => U * cam.z;
function boot() { Sound.toggle(S.sound); Sound.volume('music', S.vol.music); Sound.volume('amb', S.vol.amb); $('bSound').setAttribute('aria-pressed', S.sound); const [a, b, c] = SHOT[S.step]; Object.assign(base, { x: a, y: b, z: c }); body.dataset.step = S.step; measure(true); papers(); go(S.step, true); place(true); }
new ResizeObserver(() => { measure(); if (S.step === 'paper') place(); }).observe(root);
setInterval(() => { if (S.step === 'night' && !busy) { const was = $('hint').textContent; hint(); if (was !== $('hint').textContent && status().can && was.startsWith('Next')) say(nightLine()); } }, 20000);
boot(); requestAnimationFrame(frame); connect(); voice(); document.fonts?.ready.then(() => S.step === 'paper' && place());
if (location.hash === '#test') window.__game = { get S() { return S; }, set S(v) { S = v; }, go, boot, burn, chits, status, say, fireworks, setVibe, project, omen };
}
