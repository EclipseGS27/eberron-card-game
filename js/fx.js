// One canvas over everything: glass shards, light beams, embers.
const cv = document.getElementById('fx'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let P = [], raf = 0, last = 0, W, H;
const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
addEventListener('resize', size); size();
const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
function tick(t) {
  const dt = Math.min(0.04, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H); P = P.filter(p => (p.t += dt) < p.life);
  for (const p of P) {
    const k = Math.max(0, p.t / p.life); if (p.t < 0) continue;
    if (p.kind === 'beam') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) ** 1.6; const w = p.w * (1 - k * 0.7); g.fillStyle = p.c; const dx = p.x1 - p.x, dy = p.y1 - p.y, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x1 + nx, p.y1 + ny); g.lineTo(p.x1 - nx, p.y1 - ny); g.fill(); }
    else if (p.kind === 'ring') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.lineWidth = 10 * (1 - k) + 1; g.strokeStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - (1 - k) ** 3), 0, 7); g.stroke(); }
    else { p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; g.globalCompositeOperation = p.glow ? 'lighter' : 'source-over'; g.globalAlpha = Math.min(1, (1 - k) * 2); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.beginPath(); p.pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill(); if (!p.glow) { g.strokeStyle = '#0d0b12'; g.lineWidth = 1.5; g.stroke(); } g.restore(); }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; raf = P.length ? requestAnimationFrame(tick) : 0;
}
const R = (a, b) => a + Math.random() * (b - a), mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
export function shards(el, colors, n = 14, force = 260) {
  if (calm.matches || !el) return; const [x, y, r] = mid(el);
  for (let i = 0; i < n; i++) { const s = R(4, 13), a = R(0, 6.28), v = R(0.3, 1) * force; P.push({ t: 0, life: R(0.5, 1.1), x: x + R(-0.3, 0.3) * r.width, y: y + R(-0.3, 0.3) * r.height, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, gr: 720, a, va: R(-9, 9), c: colors[i % colors.length], pts: [[-s, R(-s, 0)], [R(0, s), -s], [s * 0.7, R(0, s)]] }); } go();
}
export function embers(el, c, n = 12) { if (calm.matches || !el) return; const [x, y, r] = mid(el); for (let i = 0; i < n; i++) { const s = R(1.5, 3.5); P.push({ t: -R(0, 0.25), life: R(0.6, 1.2), glow: true, x: x + R(-0.4, 0.4) * r.width, y: y + R(0, 0.4) * r.height, vx: R(-20, 20), vy: R(-130, -50), gr: 0, a: 0.8, va: 2, c, pts: [[-s, 0], [0, -s], [s, 0], [0, s]] }); } go(); }
export function beam(a, b, c, w = 26) { if (calm.matches || !a || !b) return; const [x, y] = mid(a), [x1, y1] = mid(b); P.push({ kind: 'beam', t: 0, life: 0.45, x, y, x1, y1, c, w }); go(); }
export function sky(b, c, w = 44) { if (calm.matches || !b) return; const [x1, y1, r] = mid(b); P.push({ kind: 'beam', t: 0, life: 0.6, x: x1 + (innerWidth / 2 - x1) * 0.4, y: -20, x1, y1: y1 + r.height * 0.4, c, w }); go(); }
export function ring(el, c, r = 150) { if (calm.matches || !el) return; const [x, y] = mid(el); P.push({ kind: 'ring', t: 0, life: 0.7, x, y, r, c }); go(); }
export const still = () => calm.matches;
