'use strict';
// Кубический мир: вся графика рисуется кодом. 1 блок = 16 мировых единиц.
const $ = id => document.getElementById(id);
const cv = $('world'), ctx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const GOAL = 5;

const WISHES = [
  ['Здоровья', 'Полной полоски сердец и вечной регенерации.'],
  ['Удачи', 'Чтобы «Удача III» работала не только на кирке.'],
  ['Друзей', 'Таких, с кем и в Незер спуститься не страшно.'],
  ['Богатства', 'Стак алмазов в сундуке и ещё один про запас.'],
  ['Настроения', 'Пусть даже криперы приходят только обниматься.'],
];
const SPLASHES = ['Сделано из блоков!', 'Торт — не ложь!', 'Криперы одобряют!', '100% без лавы!',
  'Николай — легенда!', 'Никогда не копай под себя!', 'Теперь с фейерверками!', 'Редкий дроп!'];
const PHRASES = ['Ура!', 'Где мой торт?', 'Ещё блок!', 'Копаем!', 'Лучший день!'];
const PARTY = ['#ff5555', '#ffcf33', '#55e055', '#4fd8ff', '#d66bff', '#ffffff'];

/* ---------- Текстуры 16×16 ---------- */
function tex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  draw((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); });
  return c;
}
const noise = (p, cols) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p(x, y, 1, 1, pick(cols)); };
const DIRT = ['#866043', '#79553a', '#916a4a', '#6b4a32', '#866043'];
const STONE = ['#7f7f7f', '#777', '#868686', '#7f7f7f', '#6d6d6d'];
const ore = (hi, mid, lo) => tex(p => {
  noise(p, STONE);
  for (const [x, y] of [[2, 2], [9, 1], [5, 7], [11, 8], [2, 11], [8, 12]]) {
    p(x, y, 4, 3, lo); p(x, y, 3, 2, mid); p(x + 1, y, 1, 1, hi);
  }
});
const T = {
  dirt: tex(p => noise(p, DIRT)),
  grass: tex(p => {
    noise(p, DIRT);
    for (let x = 0; x < 16; x++) { const d = 3 + Math.floor(Math.random() * 3); for (let y = 0; y < d; y++) p(x, y, 1, 1, pick(['#62a83a', '#58993a', '#70b848', '#4f8a30'])); }
  }),
  stone: tex(p => noise(p, STONE)),
  coal: ore('#555', '#2d2d2d', '#1b1b1b'),
  gold: ore('#fffbb0', '#fcdc4a', '#c98f1c'),
  diamond: ore('#eaffff', '#5decf5', '#1fa7b0'),
  bedrock: tex(p => noise(p, ['#333', '#555', '#222', '#777', '#444'])),
  log: tex(p => { for (let x = 0; x < 16; x++) { const c = pick(['#6b5231', '#5a4427', '#7a6039']); p(x, 0, 1, 16, c); p(x, Math.floor(rnd(0, 14)), 1, 2, '#4a371f'); } }),
  leaves: tex(p => noise(p, ['#3f7d22', '#356b1c', '#4b8f2a', '#2c5a17'])),
};
const BITS = { dirt: '#866043', grass: '#62a83a', stone: '#7f7f7f', coal: '#2d2d2d', gold: '#fcdc4a', diamond: '#5decf5', bedrock: '#444', log: '#6b5231', leaves: '#3f7d22' };
const GEM = tex(p => {
  p(4, 2, 8, 2, '#12605f'); p(2, 4, 12, 4, '#12605f'); p(4, 8, 8, 3, '#12605f'); p(6, 11, 4, 3, '#12605f');
  p(5, 3, 6, 1, '#b5fbf5'); p(3, 5, 10, 2, '#4ee5dc'); p(5, 7, 6, 3, '#35cfc6'); p(7, 10, 2, 3, '#1fa39c'); p(4, 5, 3, 1, '#fff');
});

/* ---------- Мир ---------- */
let S = 3, W = 0, H = 0, cols = 0, rows = 0, dpr = 1;
let grid = [], ents = [], bits = [], rockets = [], clouds = [], stars = [];
let found = 0, night = false, dark = 0, hover = null, lastW = 0, lastH = 0;

function build() {
  const w = innerWidth, h = innerHeight;
  lastW = w; lastH = h; dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = w * dpr; cv.height = h * dpr;
  S = w < 700 || h < 620 ? 2 : w < 1700 ? 3 : 4;
  W = w / S; H = h / S; cols = Math.ceil(W / 16); rows = Math.ceil(H / 16);
  const base = Math.round(rows * .64), seed = rnd(0, 9);
  grid = [];
  for (let x = 0; x < cols; x++) {
    const top = base + Math.round(Math.sin(x * .55 + seed) * .9);
    grid[x] = [];
    for (let y = 0; y < rows; y++) {
      const d = y - top, r = Math.random();
      grid[x][y] = d < 0 ? null : y === rows - 1 ? 'bedrock' : d === 0 ? 'grass' : d < 2 ? 'dirt' : r < .08 ? 'coal' : r < .12 ? 'gold' : 'stone';
    }
  }
  // Алмазы — по одному в каждой пятой части карты, выше панели инструментов
  const maxRow = Math.max(base + 2, Math.floor((H - 108 / S) / 16) - 1);
  for (let i = found; i < GOAL; i++) {
    const x = Math.min(cols - 2, Math.floor((i + rnd(.15, .85)) * (cols - 1) / GOAL));
    grid[x][Math.floor(rnd(base + 2, maxRow + 1))] = 'diamond';
  }
  if (cols >= 20) { tree(1); tree(cols - 3); }
  const E = (type, f, w, h) => ({ type, x: Math.floor(cols * f) * 16 + 8, y: -rnd(20, 90), vy: 0, w, h, t: 0, ground: false });
  ents = [E('creeper', .2, 10, 26), E('hero', .42, 16, 32), E('cake', .6, 14, 10), E('chest', .71, 14, 13), E('tnt', .81, 16, 16)];
  clouds = Array.from({ length: Math.ceil(W / 90) + 1 }, (_, i) => ({ x: i * 90 + rnd(0, 40), y: rnd(6, H * .4), w: Math.round(rnd(3, 6)) * 8, v: rnd(1.5, 4) }));
  stars = Array.from({ length: 70 }, () => [rnd(0, W), rnd(0, H * .55), rnd(1, 2)]);
}
function tree(x) {
  const g = grid[x + 1].findIndex(b => b);
  for (let i = 1; i <= 4; i++) grid[x + 1][g - i] = 'log';
  for (let dx = 0; dx < 3; dx++) for (let y = g - 5; y <= g - 3; y++)
    if (y >= 0 && !(dx === 1 && y === g - 3) && grid[x + dx]) grid[x + dx][y] = 'leaves';
}
const solid = (x, y) => grid[x] && grid[x][y];

/* ---------- Эффекты ---------- */
function spray(x, y, colors, n, power) {
  if (calm) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.28), v = rnd(.2, 1) * power;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .3, c: pick([].concat(colors)), s: rnd(1.5, 3.5), life: rnd(.6, 1.5) });
  }
  if (bits.length > 1400) bits.splice(0, bits.length - 1400);
}
function firework(x = rnd(W * .1, W * .9)) {
  rockets.push({ x, y: H * .62, ty: rnd(H * .08, H * .35), c: [pick(PARTY), pick(PARTY)] });
  noiseSnd(.25, .05, 2500);
}
const salute = n => { for (let i = 0; i < n; i++) setTimeout(firework, i * 230); };

/* ---------- Звук (синтезируется на лету) ---------- */
let ac = null, sound = true;
function audio() {
  if (!sound) return null;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { return null; }
  return ac;
}
function beep(f, at = 0, len = .12, vol = .06) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = 'square'; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + len);
}
function noiseSnd(len, vol, freq) {
  const a = audio(); if (!a) return;
  const b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
const tune = notes => notes.forEach((n, i) => n && beep(n, i * .13, .2));

/* ---------- Интерфейс ---------- */
let toastTimer;
function toast(title, text) {
  $('toastTitle').textContent = title; $('toastText').textContent = text;
  $('toast').hidden = true; void $('toast').offsetWidth; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4200);
}
function hotbar() {
  const bar = $('hotbar'); bar.textContent = '';
  for (let i = 0; i < GOAL; i++) {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    if (i < found) c.getContext('2d').drawImage(GEM, 0, 0);
    bar.append(c);
  }
  bar.setAttribute('aria-label', `Найдено алмазов: ${found} из ${GOAL}`);
  $('hint').textContent = found < GOAL ? (found ? `Осталось алмазов: ${GOAL - found}` : 'Ломай блоки и найди 5 алмазов') : 'Мир пройден!';
}
function openDialog(d) { if (!document.querySelector('dialog[open]')) d.showModal(); }

/* ---------- Действия ---------- */
function mine(x, y, quiet) {
  const b = solid(x, y); if (!b) return;
  if (b === 'bedrock') { if (!quiet) { beep(90, 0, .1); toast('Бедрок', 'Его не сломать даже в праздник.'); } return; }
  grid[x][y] = null;
  spray(x * 16 + 8, y * 16 + 8, BITS[b], 14, 60);
  if (!quiet) noiseSnd(.12, .25, b === 'grass' || b === 'dirt' || b === 'leaves' ? 700 : 1600);
  if (b === 'diamond') {
    const [t, d] = WISHES[found++];
    hotbar(); toast(t, d); tune([659, 784, 988, 1319]);
    spray(x * 16 + 8, y * 16 + 8, ['#5decf5', '#eaffff'], 30, 110);
    if (found === GOAL) setTimeout(() => { salute(14); tune([523, 659, 784, 1047, 784, 1047, 1319, 0, 1175, 1319, 1568]); openDialog($('finale')); }, 1500);
  }
}
function boom(e, radius) {
  noiseSnd(.7, .5, 500);
  spray(e.x, e.y - e.h / 2, PARTY, 90, 170);
  if (radius) {
    const cx = Math.floor(e.x / 16), cy = Math.floor((e.y + 4) / 16);
    for (let x = cx - radius; x <= cx + radius; x++) for (let y = cy - radius; y <= cy + radius; y++)
      if (Math.hypot(x - cx, y - cy) <= radius + .2) mine(x, y, true);
  }
  e.fuse = 0; e.y = -120; e.vy = 0; e.wait = 2.5; e.ground = false;
}
function poke(e) {
  if (e.wait > 0) return;
  if (e.type === 'hero') { if (e.ground) e.vy = -150; e.say = pick(PHRASES); e.sayT = 1.8; tune([392, 523]); }
  else if (e.type === 'chest') { tune([330, 440]); openDialog($('book')); }
  else if (e.type === 'cake') {
    e.t = (e.t + 1) % 7; noiseSnd(.1, .25, 1200); spray(e.x, e.y - 8, ['#ff5555', '#fff'], 10, 50);
    if (!e.t) toast('Торт съеден', 'Но на празднике он появляется снова!');
  }
  else if (!e.fuse) { e.fuse = 1.3; noiseSnd(1.2, .12, 5000); }
}

/* ---------- Персонажи ---------- */
function drawEnt(e, t) {
  if (e.wait > 0) return;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y));
  if (e.fuse) { const k = 1 + (1.3 - e.fuse) * .18; ctx.scale(k, k); }
  const flash = e.fuse && Math.floor(e.fuse * 8) % 2;
  if (e.type === 'hero') {
    const wave = calm ? 0 : Math.sin(t * 7) * .35;
    R(-4, -12, 4, 10, '#3b3f9e'); R(0, -12, 4, 10, '#343890'); R(-4, -2, 8, 2, '#555');
    R(-4, -24, 8, 12, '#e2572b'); R(-4, -24, 8, 2, '#f27a45'); R(-1, -21, 2, 5, '#ffcf33');
    R(-8, -24, 4, 4, '#c94820'); R(-8, -20, 4, 8, '#c99273');
    ctx.save(); ctx.translate(6, -23); ctx.rotate(Math.PI + .45 + wave);
    R(-2, 0, 4, 4, '#c94820'); R(-2, 4, 4, 8, '#c99273'); ctx.restore();
    R(-4, -32, 8, 8, '#d9a384'); R(-4, -32, 8, 2, '#5b3a1e'); R(-4, -30, 1, 1, '#5b3a1e'); R(3, -30, 1, 1, '#5b3a1e');
    R(-3, -28, 1, 1, '#fff'); R(-2, -28, 1, 1, '#2f6db5'); R(1, -28, 1, 1, '#2f6db5'); R(2, -28, 1, 1, '#fff');
    R(-1, -27, 2, 1, '#b97f62'); R(-2, -26, 4, 1, '#8c4a3a'); R(-3, -27, 1, 1, '#8c4a3a'); R(2, -27, 1, 1, '#8c4a3a');
    R(-4, -34, 8, 2, '#fcdc4a'); R(-4, -36, 2, 2, '#fcdc4a'); R(-1, -36, 2, 2, '#fcdc4a'); R(2, -36, 2, 2, '#fcdc4a'); R(-1, -34, 2, 1, '#ff5555');
    const label = e.sayT > 0 ? e.say : 'Николай';
    ctx.font = '700 10px "Handjet", sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 6;
    R(-w / 2, -49, w, 10, '#000a'); ctx.fillStyle = e.sayT > 0 ? '#ffff3f' : '#fff'; ctx.fillText(label, 0, -41.5);
  } else if (e.type === 'creeper') {
    const g = flash ? '#fff' : '#5fb04a', d = flash ? '#eee' : '#4a9138';
    R(-5, -5, 5, 5, d); R(0, -5, 5, 5, g); R(-3, -17, 6, 12, d); R(-3, -14, 3, 4, g);
    R(-5, -27, 10, 10, g); R(-5, -27, 3, 2, d); R(2, -20, 3, 3, d);
    R(-4, -25, 3, 3, '#111'); R(1, -25, 3, 3, '#111'); R(-1, -22, 2, 2, '#111'); R(-2, -21, 4, 2, '#111'); R(-2, -19, 1, 1, '#111'); R(1, -19, 1, 1, '#111');
    R(-4, -29, 8, 2, '#d66bff'); R(-3, -31, 6, 2, '#ffcf33'); R(-2, -33, 4, 2, '#d66bff'); R(-1, -35, 2, 2, '#fff');
  } else if (e.type === 'cake') {
    const w = 14 - e.t * 2;
    R(-7, -8, w, 8, '#b5652f'); R(-7, -8, w, 3, '#fff'); R(-7, -5, Math.min(2, w), 1, '#fff'); if (w > 7) R(-2, -5, 2, 1, '#fff');
    for (let i = 0; i < w - 1; i += 4) R(-6 + i, -8, 2, 1, '#e0342b');
    if (w > 8) { R(-1, -13, 2, 5, '#4fd8ff'); R(-1, -15 - (Math.sin(t * 12) > 0 ? 1 : 0), 2, 2, '#ffcf33'); }
  } else if (e.type === 'chest') {
    R(-7, -13, 14, 13, '#3a2610'); R(-6, -12, 12, 4, '#b07a35'); R(-6, -7, 12, 6, '#a06c2c'); R(-6, -12, 12, 1, '#c8924a'); R(-1, -9, 2, 4, '#d8d8d8');
  } else {
    R(-8, -16, 16, 16, flash ? '#fff' : '#d8402a'); for (let i = -6; i < 8; i += 4) R(i, -16, 1, 16, '#a82c1a');
    R(-8, -11, 16, 6, '#eee'); ctx.fillStyle = '#222';
    R(-6, -10, 3, 1, '#222'); R(-5, -10, 1, 4, '#222'); R(-2, -10, 1, 4, '#222'); R(-1, -9, 1, 1, '#222'); R(0, -8, 1, 1, '#222'); R(1, -10, 1, 4, '#222'); R(3, -10, 3, 1, '#222'); R(4, -10, 1, 4, '#222');
    R(-1, -18, 1, 2, '#555');
  }
  ctx.restore();
}

/* ---------- Кадр ---------- */
function step(dt) {
  dark += ((night ? 1 : 0) - dark) * Math.min(1, dt * 3);
  for (const c of clouds) { if (!calm) c.x += c.v * dt; if (c.x > W + 10) c.x = -c.w - 10; }
  for (const e of ents) {
    if (e.wait > 0) { e.wait -= dt; continue; }
    if (e.sayT > 0) e.sayT -= dt;
    if (e.fuse) { e.fuse -= dt; if (e.fuse <= 0) { boom(e, e.type === 'tnt' ? 2 : 0); continue; } }
    const prev = e.y, cx = Math.floor(e.x / 16);
    e.vy += 420 * dt; e.y += e.vy * dt; e.ground = false;
    if (e.vy >= 0) for (let r = Math.max(0, Math.floor((prev - .01) / 16)); r <= Math.floor(e.y / 16); r++)
      if (solid(cx, r) && r * 16 >= prev - .5) { e.y = r * 16; e.vy = 0; e.ground = true; break; }
    if (e.y > H + 60) { e.y = -40; e.vy = 0; }
  }
  for (const r of rockets) {
    r.y -= 190 * dt; bits.push({ x: r.x, y: r.y, vx: rnd(-6, 6), vy: 20, c: '#ffcf33', s: 1.5, life: .35 });
    if (r.y <= r.ty) { r.dead = true; spray(r.x, r.y, r.c, 60, 110); noiseSnd(.4, .2, 900); }
  }
  rockets = rockets.filter(r => !r.dead);
  for (const b of bits) { b.vy += 130 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  bits = bits.filter(b => b.life > 0);
}
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`;
function draw(t) {
  ctx.setTransform(S * dpr, 0, 0, S * dpr, 0, 0); ctx.imageSmoothingEnabled = false;
  const sky = ctx.createLinearGradient(0, 0, 0, H * .7);
  sky.addColorStop(0, mix([92, 158, 238], [8, 10, 32], dark)); sky.addColorStop(1, mix([188, 220, 255], [34, 40, 84], dark));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.globalAlpha = dark; for (const [x, y, s] of stars) ctx.fillRect(x, y, s, s);
  ctx.globalAlpha = 1;
  const sx = Math.round(W * .86), sy = Math.round(H * (W < 350 ? .46 : .3));
  ctx.fillStyle = mix([255, 244, 170], [206, 214, 230], dark); ctx.fillRect(sx - 12, sy - 12, 24, 24);
  ctx.fillStyle = mix([255, 255, 235], [236, 240, 250], dark); ctx.fillRect(sx - 8, sy - 8, 16, 16);
  ctx.fillStyle = '#fff'; ctx.globalAlpha = .8 - dark * .6;
  for (const c of clouds) { ctx.fillRect(Math.round(c.x), c.y | 0, c.w, 8); ctx.fillRect(Math.round(c.x) + 8, (c.y | 0) - 5, c.w - 16, 5); }
  ctx.globalAlpha = 1;
  for (let x = 0; x < cols; x++) {
    let open = true;
    for (let y = 0; y < rows; y++) {
      const b = grid[x][y];
      if (b) { ctx.drawImage(T[b], x * 16, y * 16, 16, 16); if (b !== 'leaves' && b !== 'log') open = false; }
      else if (!open || y > rows * .64 + 1) { ctx.drawImage(T.stone, x * 16, y * 16, 16, 16); ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fillRect(x * 16, y * 16, 16, 16); }
    }
  }
  if (dark > .01) { ctx.fillStyle = `rgba(6,8,36,${dark * .42})`; ctx.fillRect(0, 0, W, H); }
  for (const e of ents) drawEnt(e, t);
  if (hover && solid(hover[0], hover[1])) { ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.strokeRect(hover[0] * 16 + .5, hover[1] * 16 + .5, 15, 15); }
  for (const r of rockets) { ctx.fillStyle = '#e0342b'; ctx.fillRect(r.x - 1, r.y, 2, 5); }
  for (const b of bits) { ctx.globalAlpha = Math.min(1, b.life * 3); ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.s, b.s); }
  ctx.globalAlpha = 1;
}
let last = 0;
function frame(ms) { const dt = Math.min(.04, (ms - last) / 1000); last = ms; step(dt); draw(ms / 1000); requestAnimationFrame(frame); }

/* ---------- Ввод ---------- */
const at = ev => [ev.clientX / S, ev.clientY / S];
const entAt = (x, y) => ents.find(e => !(e.wait > 0) && Math.abs(x - e.x) <= e.w / 2 + 2 && y <= e.y && y >= e.y - e.h - 6);
cv.addEventListener('pointermove', ev => {
  const [x, y] = at(ev), e = entAt(x, y);
  hover = e || ev.pointerType === 'touch' ? null : [Math.floor(x / 16), Math.floor(y / 16)];
  cv.style.cursor = e || solid(Math.floor(x / 16), Math.floor(y / 16)) ? 'pointer' : 'default';
});
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('click', ev => {
  const [x, y] = at(ev), e = entAt(x, y);
  if (e) poke(e); else mine(Math.floor(x / 16), Math.floor(y / 16));
});
$('bookBtn').onclick = () => { tune([330, 440]); openDialog($('book')); };
$('fwBtn').onclick = () => salute(4);
$('nightBtn').onclick = () => { night = !night; $('nightBtn').textContent = night ? 'День' : 'Ночь'; $('nightBtn').setAttribute('aria-pressed', night); };
$('soundBtn').onclick = () => { sound = !sound; $('soundBtn').textContent = 'Звук: ' + (sound ? 'вкл' : 'выкл'); $('soundBtn').setAttribute('aria-pressed', sound); if (sound) beep(660); };
$('finale').addEventListener('close', () => { if ($('finale').returnValue === 'again') { found = 0; hotbar(); build(); } });
addEventListener('resize', () => { if (innerWidth !== lastW || Math.abs(innerHeight - lastH) > 130) build(); });

for (const [t, d] of WISHES) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = t + '. '; li.append(b, d); $('wishes').append(li); }
$('toastIcon').getContext('2d').drawImage(GEM, 0, 0);
setInterval(() => { $('splash').textContent = pick(SPLASHES.filter(s => s !== $('splash').textContent)); }, 4500);
hotbar(); build(); requestAnimationFrame(frame); salute(3);
