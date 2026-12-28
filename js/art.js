// Stained glass, drawn in code. Every picture in the game comes from this file:
// shapes are cut into irregular panes, each pane tinted a little differently,
// then leaded, lit from behind and grained. No image files are used.

export function rng(seed) {
  let a = 0;
  for (const c of String(seed)) a = (Math.imul(a ^ c.charCodeAt(0), 2654435761) + 0x9e37) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEAD = '#0d0b12';
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function tint(c, d, r = 0) {
  const [R, G, B] = hex(c);
  const f = v => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${f(R * (1 + d) + 40 * d + r * 14)},${f(G * (1 + d) + 40 * d)},${f(B * (1 + d) + 40 * d - r * 14)})`;
}

// Voronoi cells by half-plane clipping. Small counts only.
function cells(x, y, w, h, n, R) {
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / h))), rows = Math.max(1, Math.ceil(n / cols));
  const pts = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
    pts.push([x + ((i + 0.12 + R() * 0.76) * w) / cols, y + ((j + 0.12 + R() * 0.76) * h) / rows]);
  return pts.map((p, i) => {
    let poly = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    for (let k = 0; k < pts.length && poly.length; k++) {
      if (k === i) continue;
      const q = pts[k], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1];
      const side = a => (a[0] - mx) * dx + (a[1] - my) * dy;
      const out = [];
      for (let m = 0; m < poly.length; m++) {
        const a = poly[m], b = poly[(m + 1) % poly.length], sa = side(a), sb = side(b);
        if (sa <= 0) out.push(a);
        if (sa * sb < 0) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
      poly = out;
    }
    return poly;
  }).filter(p => p.length > 2);
}

// Path helpers: P = straight polygon, S = smooth closed curve, C = circle, E = ellipse.
export function P(...pts) { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); p.box = box(pts); return p; }
export function S(...pts) {
  const p = new Path2D(), n = pts.length;
  p.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n];
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  p.closePath(); p.box = box(pts, 14); return p;
}
export function E(x, y, rx, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); const m = Math.max(rx, ry); p.box = [x - m, y - m, 2 * m, 2 * m]; return p; }
const box = (pts, pad = 0) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), a = Math.min(...X) - pad, b = Math.min(...Y) - pad; return [a, b, Math.max(...X) + pad - a, Math.max(...Y) + pad - b]; };

export class Glass {
  constructor(w, h, seed, scale = 1.6) {
    this.c = document.createElement('canvas');
    this.c.width = Math.round(w * scale); this.c.height = Math.round(h * scale);
    this.g = this.c.getContext('2d'); this.g.scale(scale, scale); this.g.lineJoin = this.g.lineCap = 'round';
    this.w = w; this.h = h; this.R = rng(seed); this.scale = scale;
  }
  // Fill a shape with leaded panes. n = number of panes, v = tint variety.
  seg(color, path, n = 8, v = 0.16, lead = 1.7, edge = 3) {
    const { g, R } = this, colors = [].concat(color), [x, y, w, h] = path.box;
    g.save(); g.clip(path);
    for (const c of cells(x, y, w, h, n, R)) {
      g.beginPath(); c.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath();
      g.fillStyle = tint(colors[(R() * colors.length) | 0], (R() - 0.5) * 2 * v, R() - 0.5); g.fill();
      if (lead) { g.strokeStyle = LEAD; g.lineWidth = lead; g.stroke(); }
    }
    g.restore();
    if (edge) { g.strokeStyle = LEAD; g.lineWidth = edge; g.stroke(path); }
    return this;
  }
  one(color, path, edge = 2.6) { return this.seg(color, path, 1, 0.05, 0, edge); }
  // A painted line, as glass painters do faces.
  ink(pts, w = 2, color = LEAD) {
    const g = this.g; g.beginPath(); g.moveTo(...pts[0]);
    if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else for (const p of pts.slice(1)) g.lineTo(...p);
    g.strokeStyle = color; g.lineWidth = w; g.stroke(); return this;
  }
  glow(x, y, r, color, a = 0.8) {
    const g = this.g, k = g.createRadialGradient(x, y, 0, x, y, r), [R, G, B] = hex(color);
    k.addColorStop(0, `rgba(${R},${G},${B},${a})`); k.addColorStop(1, `rgba(${R},${G},${B},0)`);
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); return this;
  }
  bg(colors, n = 46) { const p = new Path2D(); p.rect(0, 0, this.w, this.h); p.box = [0, 0, this.w, this.h]; return this.seg(colors, p, n, 0.24, 2, 0); }
  rays(colors, cx, cy, n = 18) {
    const L = this.w + this.h, off = this.R();
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * 6.2832, b = ((i + 1 + off) / n) * 6.2832;
      const p = P([cx, cy], [cx + Math.cos(a) * L, cy + Math.sin(a) * L], [cx + Math.cos(b) * L, cy + Math.sin(b) * L]);
      this.one(tint2(colors[i % colors.length], (this.R() - 0.5) * 0.3), p, 2);
    }
    for (const r of [0.3, 0.55, 0.85]) { this.g.strokeStyle = LEAD; this.g.lineWidth = 1.8; this.g.stroke(E(cx, cy, r * Math.max(this.w, this.h) * 0.75)); }
    return this;
  }
  finish() {
    const { g, w, h, R } = this;
    g.save(); g.globalCompositeOperation = 'soft-light';
    let k = g.createRadialGradient(w / 2, h * 0.34, 10, w / 2, h * 0.4, h * 0.75);
    k.addColorStop(0, 'rgba(255,240,205,.75)'); k.addColorStop(1, 'rgba(10,4,30,.75)'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < (w * h) / 95; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.09)'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.22; g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'blur(9px)'; g.drawImage(this.c, 0, 0);
    g.restore(); return this.c;
  }
}
const tint2 = (c, d) => { const [r, g, b] = hex(c).map(v => Math.max(0, Math.min(255, Math.round(v * (1 + d))))); return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''); };

/* ---------- figures ---------- */

function halo(G, x, y, r, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, q = r * 0.74;
    G.one(tint2(color, i % 2 ? 0.12 : -0.18), P([x + Math.cos(a) * q, y + Math.sin(a) * q], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(b) * r, y + Math.sin(b) * r], [x + Math.cos(b) * q, y + Math.sin(b) * q]), 1.8);
  }
  G.one(tint2(color, 0.25), E(x, y, r * 0.74), 2.4);
}
function face(G, o) {
  const { skin = '#d9a27c', eye = '#2b6cb0', x = 150, y = 152, brow = 0, mouth = 0, lids = 0 } = o;
  G.one(tint2(skin, -0.18), P([x - 17, y + 40], [x + 17, y + 40], [x + 25, y + 96], [x - 25, y + 96]));
  if (o.ears) for (const s of [-1, 1]) G.one(skin, S([x + s * 36, y - 12], [x + s * (o.ears === 2 ? 78 : 60), y - (o.ears === 2 ? 30 : 24)], [x + s * 38, y + 14]));
  G.one(skin, S([x, y - 56], [x + 34, y - 40], [x + 41, y - 2], [x + 28, y + 36], [x, y + 57], [x - 28, y + 36], [x - 41, y - 2], [x - 34, y - 40]));
  // cheek panes give the face its glass look without crossing the features
  G.one(tint2(skin, -0.1), S([x + 40, y - 6], [x + 28, y + 36], [x + 6, y + 54], [x + 24, y + 14]), 1);
  for (const s of [-1, 1]) {
    G.ink([[x + s * 8, y - 14 + brow * 5], [x + s * 18, y - 22 - brow * 3], [x + s * 30, y - 15 - brow * 5]], 3);
    if (o.blind) continue;
    if (lids) { G.ink([[x + s * 9, y - 1], [x + s * 18, y + 6], [x + s * 28, y - 1]], 2.6); continue; }
    G.one('#f6efe0', S([x + s * 8, y], [x + s * 18, y - 7], [x + s * 29, y - 1], [x + s * 18, y + 5]), 1.8);
    G.one(eye, E(x + s * 18.5, y - 1, 5), 1.2); G.one(LEAD, E(x + s * 18.5, y - 1, 2), 0);
  }
  G.ink([[x + 2, y - 8], [x + 7, y + 13], [x - 3, y + 16]], 1.8);
  G.ink([[x - 12, y + 31 - mouth * 3], [x, y + 31 + mouth * 5], [x + 12, y + 31 - mouth * 3]], 2.6, '#5d1a24');
}
function shoulders(G, colors, n = 16, wide = 0) { G.seg(colors, S([150, 220], [196 + wide, 236], [262 + wide, 268], [292 + wide, 420], [8 - wide, 420], [38 - wide, 268], [104 - wide, 236]), n, 0.2); }
function wing(G, color, s, n = 9, y = 210, L = 150) {
  for (let i = n; i >= 0; i--) {
    const a = -1.45 + i * 0.2, x0 = 150 + s * 42, len = L * (1 - i * 0.045);
    const ex = x0 + s * Math.cos(a) * len, ey = y + Math.sin(a) * len, nx = Math.sin(a) * 13, ny = Math.cos(a) * 13;
    G.one(tint2([].concat(color)[i % [].concat(color).length], (i % 2) * 0.16 - 0.06), S([x0, y], [(x0 + ex) / 2 + nx, (y + ey) / 2 - ny * s * s], [ex, ey], [(x0 + ex) / 2 - nx, (y + ey) / 2 + ny]), 2);
  }
}
const horns = (G, c, k = 1) => { for (const s of [-1, 1]) G.seg(c, S([150 + s * 20, 104], [150 + s * 44, 84], [150 + s * (62 * k), 44], [150 + s * (48 * k), 14], [150 + s * (40 * k), 48], [150 + s * 10, 92]), 5, 0.2); };
const sword = (G, x, y, len, a = 0, c = '#cfe3ee', hilt = '#d8a531') => {
  const g = G.g; g.save(); g.translate(x, y); g.rotate(a);
  G.seg(c, P([-8, 0], [-7, -len + 18], [0, -len], [7, -len + 18], [8, 0]), 6, 0.18, 1.4, 2.4); G.one(hilt, P([-26, 0], [26, 0], [22, 9], [-22, 9])); G.one('#6b2f1d', P([-4, 9], [4, 9], [4, 36], [-4, 36])); G.one(hilt, E(0, 41, 6)); g.restore();
};

export const HERO_ART = {
  rook(G) {
    G.bg(['#1c3f7a', '#27569c', '#173163', '#3a6fb5']); halo(G, 150, 140, 98, '#e0b03a');
    G.seg(['#b9c3cf'], S([98, 120], [150, 76], [202, 120], [212, 232], [178, 250], [122, 250], [88, 232]), 8);
    shoulders(G, ['#8fa3b8', '#b5c4d3', '#6d84a0'], 20, 6);
    face(G, { skin: '#cfc6d8', eye: '#7a4fc0', brow: 0.4, mouth: 0.3 });
    G.seg(['#e9e4ef', '#cfc6df'], S([106, 142], [108, 96], [150, 74], [192, 96], [194, 142], [180, 108], [150, 112], [124, 104]), 6);
    for (const s of [-1, 1]) G.seg('#d8a531', S([150 + s * 60, 236], [150 + s * 112, 244], [150 + s * 132, 292], [150 + s * 78, 282]), 5);
    G.seg(['#8d1f2f', '#b22c3d'], P([104, 296], [196, 296], [190, 372], [150, 402], [110, 372]), 7); sword(G, 150, 372, 72, 0, '#f3e8c2');
  },
  vala(G) {
    G.bg(['#1f5a3a', '#2f7d4b', '#8a6a1f', '#174a33']); G.one('#f0b93a', E(226, 78, 40));
    horns(G, ['#4a2a22', '#6b3e2c'], 1.15);
    G.seg(['#3a1420', '#5a1d2c'], S([100, 130], [120, 84], [180, 84], [200, 130], [222, 250], [186, 300], [150, 250], [112, 300], [78, 250]), 12);
    shoulders(G, ['#5b3a1e', '#7a5230', '#3f5a2c'], 16);
    face(G, { skin: '#c4513f', eye: '#f2c232', brow: 1, mouth: -0.4, ears: 1 });
    G.seg(['#4c1826', '#6d2436'], S([108, 146], [108, 98], [150, 82], [194, 100], [192, 148], [176, 112], [140, 118]), 6);
    G.g.save(); G.g.lineWidth = 9; G.g.strokeStyle = LEAD; const b = new Path2D('M52 150 Q -12 268 60 392'); G.g.stroke(b); G.g.lineWidth = 5; G.g.strokeStyle = '#c98a34'; G.g.stroke(b); G.g.restore();
    G.ink([[52, 150], [60, 392]], 1.6, '#f2e6c4'); G.ink([[54, 268], [236, 268]], 5); G.ink([[54, 268], [236, 268]], 2.2, '#e8d9a8'); G.one('#cfd8dd', P([236, 258], [262, 268], [236, 278]));
  },
  dior(G) {
    G.bg(['#3a2a6b', '#55408f', '#c26a3a', '#2a1f55']); halo(G, 150, 136, 104, '#f0a24a', 20);
    G.seg(['#f3e6cf', '#d9c3e6'], S([96, 130], [122, 78], [178, 78], [204, 130], [224, 270], [190, 330], [150, 260], [110, 330], [76, 270]), 14);
    shoulders(G, ['#f3ead7', '#d8c7ef', '#8f74c9'], 18);
    face(G, { skin: '#e8c4a4', eye: '#e08a2c', mouth: 0.6 });
    G.seg(['#fff3dc', '#e8d6ef'], S([104, 150], [106, 96], [150, 76], [194, 96], [196, 150], [182, 116], [152, 98], [120, 114]), 7);
    G.one('#f7c04a', E(150, 104, 7), 2); G.one('#f7c04a', E(150, 298, 27)); G.seg('#4b3a94', S([150, 271], [178, 298], [150, 325], [164, 298]), 2);
    G.glow(150, 298, 60, '#ffb347', 0.5);
  },
  aaren(G) {
    G.bg(['#134e5e', '#1f7a86', '#0f3b4b', '#c08a2f']);
    for (let i = 0; i < 9; i++) G.ink([[0, 30 + i * 46], [150, 70 + i * 30], [300, 20 + i * 48]], 2.4, i % 2 ? '#f0c35a' : '#7be0d6');
    G.seg(['#2b1c16', '#4a2f22'], S([100, 122], [150, 74], [200, 122], [196, 190], [104, 190]), 7);
    shoulders(G, ['#7a4a22', '#9c6530', '#1f5f68'], 18);
    face(G, { skin: '#d9a883', eye: '#2fb3a7', mouth: 0.1 });
    G.seg(['#3a251b', '#5b3a28'], S([104, 140], [104, 92], [136, 72], [186, 80], [198, 138], [184, 108], [160, 116], [146, 100], [122, 116]), 7);
    for (const s of [-1, 1]) { G.one('#e2b04a', E(150 + s * 20, 104, 14)); G.one('#7be0d6', E(150 + s * 20, 104, 9), 1.6); }
    G.seg(['#d8a531', '#f0c35a'], E(150, 312, 40), 8); G.one('#134e5e', E(150, 312, 22)); G.one('#7be0d6', P([150, 294], [160, 312], [150, 330], [140, 312]));
  },
  argo(G) {
    G.bg(['#7a2f6b', '#a34a86', '#30406f', '#e08a4a']);
    for (const [x, y, c] of [[48, 74, '#f2c94c'], [250, 60, '#56ccf2'], [262, 176, '#eb5757'], [34, 190, '#6fcf97']]) G.one(c, S([x, y - 24], [x + 22, y - 8], [x + 17, y + 18], [x - 8, y + 24], [x - 25, y + 2]));
    G.seg(['#3fbf9a', '#58d6b0', '#2c9c86'], S([150, 58], [206, 92], [208, 170], [262, 262], [296, 420], [4, 420], [40, 262], [92, 170], [94, 92]), 24, 0.22);
    for (const s of [-1, 1]) { G.one('#f7fbe9', E(150 + s * 23, 146, 15, 18)); G.one('#5b2a86', E(150 + s * 21, 149, 8), 1.4); G.one('#ffffff', E(150 + s * 21 + 3, 145, 2.4), 0); }
    G.ink([[126, 186], [150, 202], [174, 186]], 3.4, '#0e4a3e');
    G.seg(['#24386b', '#33509a'], S([86, 236], [150, 262], [214, 236], [272, 300], [288, 420], [12, 420], [28, 300]), 12);
    G.seg('#f3e3b8', P([104, 306], [146, 318], [146, 392], [104, 380]), 3); G.seg('#f7ecc8', P([196, 306], [154, 318], [154, 392], [196, 380]), 3);
    G.ink([[112, 326], [138, 334]], 2, '#a34a86'); G.ink([[112, 342], [138, 350]], 2, '#2c9c86'); G.ink([[162, 334], [188, 326]], 2, '#e08a4a');
  },
  ruehnar(G) {
    G.bg(['#6b1f3a', '#8f2f4f', '#c9a24a', '#4a1630']); wing(G, ['#e9e0cc', '#cbb98f'], 1, 7, 262, 128); 
    G.seg(['#e6ddc6', '#cbbf9f'], S([98, 128], [122, 78], [178, 78], [202, 128], [218, 262], [184, 300], [116, 300], [82, 262]), 12);
    shoulders(G, ['#5b1d33', '#7d2a47', '#d0a645'], 16);
    face(G, { skin: '#c79a78', eye: '#3f8f5c', ears: 2, mouth: 0.5 });
    G.seg(['#f3ecd8', '#ddd0ad'], S([106, 148], [108, 98], [150, 78], [192, 98], [194, 148], [176, 104], [150, 108], [126, 104]), 7);
    G.seg(['#a8692c', '#c98a3f'], S([96, 300], [132, 286], [150, 306], [168, 286], [204, 300], [198, 372], [150, 394], [102, 372]), 9);
    for (let i = 0; i < 5; i++) G.ink([[126 + i * 12, 300], [130 + i * 10, 380]], 1.8, '#f7ecc8');
  },
  nadia(G) {
    G.bg(['#2a0f2e', '#4b1540', '#7a1836', '#1a0a22']); G.one('#e8d9e8', E(150, 128, 92));
    horns(G, ['#1d1220', '#3a2340'], 1.3);
    G.seg(['#1a1020', '#33203a'], S([98, 128], [122, 80], [178, 80], [202, 128], [232, 288], [192, 350], [150, 270], [108, 350], [68, 288]), 14);
    shoulders(G, ['#8f1530', '#b81f3f', '#3a1028'], 18);
    face(G, { skin: '#b98ab5', eye: '#d61f45', mouth: 0.15 });
    G.seg(['#271830', '#432a4e'], S([104, 156], [106, 98], [150, 78], [194, 98], [196, 156], [180, 112], [150, 100], [120, 112]), 7);
    rose(G, 150, 316, 40, '#d61f45');
    for (let i = 0; i < 9; i++) { const x = 20 + G.R() * 260, y = 20 + G.R() * 240; if (Math.abs(x - 150) > 62) G.one('#d61f45', S([x, y - 9], [x + 8, y], [x, y + 9], [x - 6, y]), 1.6); }
  },
  khazarath(G) {
    G.bg(['#7a3a12', '#a85a1c', '#d08a2a', '#4a200e']); halo(G, 150, 150, 112, '#8f1f1f', 22);
    G.seg(['#c98a1f', '#e0a933', '#a86a14'], S([150, 236], [226, 250], [292, 300], [300, 420], [0, 420], [8, 300], [74, 250]), 20);
    for (const s of [-1, 1]) G.seg(['#f0e2c0', '#d8c08a'], S([150 + s * 26, 104], [150 + s * 58, 74], [150 + s * 96, 22], [150 + s * 78, 84], [150 + s * 46, 126]), 5);
    G.seg(['#e0a933', '#c98a1f', '#f0c35a'], S([150, 84], [192, 104], [204, 150], [184, 186], [178, 232], [150, 252], [122, 232], [116, 186], [96, 150], [108, 104]), 15, 0.2);
    for (const s of [-1, 1]) { G.one('#fff2c0', S([150 + s * 18, 154], [150 + s * 34, 142], [150 + s * 42, 146], [150 + s * 32, 158])); G.one('#8f1f1f', E(150 + s * 32, 150, 3.4, 6.5), 1); G.ink([[150 + s * 12, 146], [150 + s * 30, 132], [150 + s * 48, 136]], 4); G.one(LEAD, E(150 + s * 11, 212, 3.4, 5), 0); }
    G.ink([[122, 228], [150, 238], [178, 228]], 3); for (const x of [132, 144, 156, 168]) G.one('#fff8e0', P([x - 4, 231], [x + 4, 231], [x, 242]), 1.2);
    G.seg(['#23305f', '#33478c'], P([98, 300], [202, 300], [222, 420], [78, 420]), 8); G.one('#7be0ff', P([150, 312], [168, 346], [150, 380], [132, 346])); G.glow(150, 346, 46, '#7be0ff', 0.5);
  },
};

function rose(G, x, y, r, c) {
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 6 - ring; i++) {
    const n = 6 - ring, a = (i / n) * 6.2832 + ring * 0.6, q = r * (0.66 - ring * 0.24);
    G.one(tint2(c, ring * 0.16 - 0.2 + (i % 2) * 0.1), E(x + Math.cos(a) * q, y + Math.sin(a) * q, r * (0.46 - ring * 0.09), r * (0.34 - ring * 0.06), a), 2);
  }
  G.one(tint2(c, 0.35), E(x, y, r * 0.16), 1.6);
}

/* ---------- foes ---------- */

const eyes = (G, x, y, d, c, r = 6) => { for (const s of [-1, 1]) { G.one(c, S([x + s * (d - r * 1.5), y + 2], [x + s * d, y - r * 0.8], [x + s * (d + r * 1.6), y - 4], [x + s * d, y + r * 0.7]), 1.6); G.glow(x + s * d, y, r * 4, c, 0.6); } };
const teeth = (G, x0, x1, y, h, n) => { for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; G.one('#f3ead0', P([a, y], [b, y], [(a + b) / 2, y + h]), 1.4); } };
function helm(G, c, slit, plume) {
  if (plume) G.seg(plume, S([150, 70], [176, 28], [232, 34], [250, 104], [206, 84], [168, 92]), 6);
  G.seg(c, S([150, 70], [196, 92], [204, 156], [190, 214], [150, 244], [110, 214], [96, 156], [104, 92]), 11);
  G.one(LEAD, P([112, 142], [188, 142], [184, 158], [154, 160], [154, 218], [146, 218], [146, 160], [116, 158]), 0); eyes(G, 150, 150, 19, slit, 5);
}
export const FOE_ART = {
  hound(G) {
    G.bg(['#5a2410', '#8a3a12', '#3a140a', '#b8621c']);
    G.seg(['#3b2620', '#573428', '#2a1a18'], S([150, 92], [206, 118], [270, 210], [290, 420], [10, 420], [30, 210], [94, 118]), 20);
    for (const s of [-1, 1]) G.seg('#2a1a18', P([150 + s * 26, 124], [150 + s * 76, 54], [150 + s * 68, 158]), 3);
    G.seg(['#6b4030', '#4a2c22'], S([150, 108], [198, 136], [192, 200], [176, 256], [150, 272], [124, 256], [108, 200], [102, 136]), 12);
    eyes(G, 150, 174, 26, '#ffb02e', 8); G.one(LEAD, S([134, 218], [166, 218], [150, 234]), 0);
    G.one('#8f1a1a', S([120, 246], [180, 246], [168, 292], [132, 292])); teeth(G, 122, 178, 246, 15, 6); for (let i = 0; i < 3; i++) G.glow(70 + i * 80, 330, 70, '#ff6a1c', 0.45);
  },
  ape(G) {
    G.bg(['#23466b', '#3a6a94', '#1a3350', '#8fb3c9']);
    G.seg(['#e8eef2', '#c3d2dd', '#9fb6c6'], S([150, 76], [220, 110], [292, 190], [300, 420], [0, 420], [8, 190], [80, 110]), 26);
    G.seg(['#6b7d8f', '#54677a'], S([150, 116], [194, 134], [198, 196], [176, 240], [124, 240], [102, 196], [106, 134]), 9);
    for (const s of [-1, 1]) { G.ink([[150 + s * 10, 162], [150 + s * 26, 148], [150 + s * 44, 154]], 6); G.seg('#d9c9a0', S([150 + s * 40, 124], [150 + s * 86, 104], [150 + s * 98, 58], [150 + s * 68, 82], [150 + s * 34, 104]), 4); }
    eyes(G, 150, 172, 24, '#8ff0ff', 7); G.one('#3a1420', S([118, 204], [182, 204], [172, 232], [128, 232])); teeth(G, 120, 180, 205, 13, 5);
  },
  soldier(G) {
    G.bg(['#3a3f4a', '#555c6b', '#2a2e38', '#7a2f2a']); shoulders(G, ['#5b616e', '#434955', '#7a2f2a'], 18, 4);
    face(G, { skin: '#a9b09c', eye: '#c0392b', brow: 0.7, mouth: -0.6 });
    G.seg(['#8a929e', '#6b7380'], S([150, 90], [196, 104], [198, 176], [176, 206], [152, 170], [150, 130]), 6); G.one('#ff5a3c', E(172, 150, 10)); G.glow(172, 150, 34, '#ff5a3c', 0.8);
    G.seg(['#2c313c', '#3d4452'], S([98, 112], [150, 70], [202, 112], [214, 128], [86, 128]), 6);
    for (const y of [280, 316, 352]) G.ink([[90, y], [210, y]], 4, '#c98a34');
  },
  stitched(G) {
    G.bg(['#2f3b2a', '#4a5a3a', '#5a2a3a', '#1f2a1e']);
    G.seg(['#8fa07a', '#b58a8a', '#7a8f9f', '#a89a6a'], S([140, 74], [214, 92], [238, 190], [296, 250], [300, 420], [0, 420], [14, 240], [70, 190], [84, 96]), 30, 0.18, 3);
    G.one('#1a0d12', S([106, 190], [196, 178], [206, 232], [150, 260], [96, 236])); teeth(G, 108, 200, 190, 18, 7);
    for (const [x, y, r] of [[118, 138, 13], [176, 124, 9], [198, 152, 6], [146, 108, 6]]) { G.one('#f3f0e0', E(x, y, r)); G.one('#1a0d12', E(x + 1, y + 1, r * 0.4), 0); }
    for (const [a, b] of [[[70, 270], [140, 300]], [[180, 290], [250, 280]], [[110, 340], [200, 350]]]) { G.ink([a, b], 3); for (let t = 0.1; t < 1; t += 0.2) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; G.ink([[x - 3, y - 9], [x + 3, y + 9]], 2.4); } }
  },
  knight(G) { G.bg(['#3a1218', '#5a1a22', '#201018', '#8a2f2a']); shoulders(G, ['#2b2a35', '#45434f', '#6b1a22'], 20, 14); helm(G, ['#3b3a47', '#585665'], '#ff3b2f', ['#8f1a22', '#c0303a']); sword(G, 236, 380, 250, 0.1, '#c9c2d0'); },
  brute(G) {
    G.bg(['#5a4a1a', '#7d6a2a', '#3a3214', '#a8862f']); shoulders(G, ['#6b4a2a', '#8a6238', '#4a3520'], 16, 20);
    G.seg(['#7a9a4a', '#94b35c', '#5f7d3a'], S([150, 88], [206, 108], [214, 178], [186, 236], [114, 236], [86, 178], [94, 108]), 12);
    for (const s of [-1, 1]) { G.seg('#7a9a4a', P([150 + s * 56, 130], [150 + s * 124, 104], [150 + s * 60, 176]), 3); G.one('#f3ead0', S([150 + s * 24, 214], [150 + s * 36, 212], [150 + s * 32, 178])); G.ink([[150 + s * 10, 150], [150 + s * 28, 136], [150 + s * 48, 142]], 5); }
    eyes(G, 150, 158, 26, '#ffd23c', 7); G.ink([[116, 214], [150, 204], [184, 214]], 5);
  },
  harpy(G) { G.bg(['#4a3a6b', '#6b568f', '#33264f', '#c09a4a']); for (const s of [-1, 1]) wing(G, ['#8f5a3a', '#c98a4a', '#5f3a2a'], s, 8, 236, 150); shoulders(G, ['#7a4a30', '#a86a3f'], 12, -30); face(G, { skin: '#c9a08a', eye: '#f2c232', brow: 1.2, mouth: -0.8 }); G.seg(['#5f3a2a', '#c98a4a'], S([104, 140], [92, 70], [124, 96], [150, 48], [176, 96], [208, 70], [196, 140], [172, 104], [128, 104]), 8); },
  sentinel(G) { G.bg(['#1f3f3a', '#2f5f55', '#16302d', '#b8a45a']); halo(G, 150, 146, 110, '#7fae9a', 12); shoulders(G, ['#d8cfae', '#b8ab82', '#5f8f82'], 18, 8); helm(G, ['#e8e0c4', '#c9bd92'], '#5ff0c0'); G.one('#5ff0c0', P([150, 82], [160, 102], [150, 124], [140, 102])); G.ink([[252, 40], [252, 400]], 7); G.ink([[252, 40], [252, 400]], 3.6, '#b8a45a'); G.seg('#d8efe6', S([252, 8], [272, 60], [252, 88], [232, 60]), 4); },
  shade(G) { G.bg(['#241a3a', '#3a2b5a', '#160f28', '#54407a']); G.seg(['#2f2350', '#43336b', '#1c1434'], S([150, 58], [214, 100], [230, 240], [286, 420], [14, 420], [70, 240], [86, 100]), 22); G.one('#ece8f3', S([150, 92], [188, 112], [186, 176], [150, 220], [114, 176], [112, 112])); for (const s of [-1, 1]) { G.one(LEAD, S([150 + s * 8, 150], [150 + s * 20, 138], [150 + s * 32, 146], [150 + s * 20, 158]), 0); G.ink([[150 + s * 20, 158], [150 + s * 18, 196]], 2.4, '#6b2fa0'); } G.ink([[150, 92], [142, 130], [156, 170], [148, 220]], 2); },
  giant(G) { G.bg(['#1f5a7a', '#3a86a8', '#164560', '#a8dcec']); G.seg(['#6aa3bf', '#8fc3d9', '#4a83a0'], S([150, 62], [226, 90], [244, 190], [300, 250], [300, 420], [0, 420], [0, 250], [56, 190], [74, 90]), 22); G.ink([[104, 150], [128, 140], [140, 152]], 7); G.ink([[196, 150], [172, 140], [160, 152]], 7); eyes(G, 150, 164, 30, '#e8ffff', 6); G.seg(['#e8f6fb', '#bfe3ef'], S([96, 196], [150, 184], [204, 196], [196, 292], [150, 344], [104, 292]), 12); for (const [x, y, h] of [[36, 0, 90], [84, 0, 50], [230, 0, 70], [272, 0, 110]]) G.one('#d6f3fb', P([x - 16, y], [x + 16, y], [x, y + h])); },
  hollowed(G) { G.bg(['#4a4636', '#6b654c', '#322f24', '#a89a5a']); halo(G, 150, 140, 104, '#c9b04a', 14); shoulders(G, ['#c9c2ae', '#a8a08a', '#8a836e'], 16); face(G, { skin: '#cfc8b6', lids: 1, mouth: -0.3 }); G.seg(['#b8b19c', '#99927d'], S([102, 160], [104, 96], [150, 74], [196, 96], [198, 160], [178, 112], [122, 112]), 7); G.one('#0d0b12', E(150, 306, 30)); G.glow(150, 306, 40, '#6b2fa0', 0.7); G.ink([[118, 126], [132, 180], [124, 216]], 2); },
  vesper(G) { G.bg(['#14244f', '#233a7a', '#0e1838', '#4a66b0']); G.one('#e6ecff', E(150, 148, 86)); G.seg(['#14244f', '#1d3166'], E(186, 130, 78), 6); for (let i = 0; i < 4; i++) G.seg('#c9d4f5', P([112 + i * 24, 226], [120 + i * 24, 226], [104 + i * 34, 420], [92 + i * 34, 420]), 4); G.one('#7aa0ff', S([84, 150], [104, 138], [124, 150], [104, 162])); G.one(LEAD, E(104, 150, 5), 0); G.glow(104, 150, 60, '#7aa0ff', 0.6); },
  lauds(G) { G.rays(['#b85a14', '#e08a1f', '#8f3f0e', '#f0b03a'], 150, 160, 22); G.seg(['#ffe39a', '#ffc94a'], E(150, 160, 66), 10); G.one('#fff8e0', S([104, 160], [150, 128], [196, 160], [150, 192])); G.one('#b8300e', E(150, 160, 18)); G.one(LEAD, E(150, 160, 7), 0); G.glow(150, 160, 150, '#ffd46a', 0.5); },
  roseling(G) { G.bg(['#2a0f1e', '#4a1530', '#1a0a14', '#2f4a2a']); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.seg(['#2f6b3a', '#3f8a4a'], S([150, 260 + i * 40], [150 + s * 70, 210 + i * 50], [150 + s * 136, 250 + i * 50], [150 + s * 70, 280 + i * 46]), 4); G.seg('#2f6b3a', P([140, 220], [160, 220], [168, 420], [132, 420]), 6); rose(G, 150, 150, 104, '#c01f3f'); G.one(LEAD, E(150, 150, 20), 0); teeth(G, 134, 166, 140, 12, 4); },
  luthar(G) { G.bg(['#4a5a2a', '#6b7a3a', '#33401c', '#a86a2a']); for (const s of [-1, 1]) wing(G, ['#8a4a2a', '#b8683a'], s, 7, 250, 150); shoulders(G, ['#4a2f1e', '#6b452c', '#2f4a2a'], 18, 8); face(G, { skin: '#d6ab8c', eye: '#6b8f3a', brow: 1, mouth: -1 }); G.seg(['#8f8578', '#b0a594'], S([102, 146], [100, 92], [150, 70], [200, 92], [198, 146], [182, 106], [118, 106]), 7); G.seg(['#8f8578', '#a89c8a'], S([112, 178], [136, 178], [150, 172], [164, 178], [188, 178], [178, 226], [150, 246], [122, 226]), 7); G.ink([[136, 190], [150, 184], [164, 190]], 2.6, '#5d1a24'); G.one('#e05a2a', S([150, 280], [182, 306], [170, 350], [150, 372], [130, 350], [118, 306])); G.glow(150, 326, 60, '#ff7a2a', 0.7); },
  nexus(G) { G.bg(['#103a3f', '#1c5a60', '#0a2629', '#3fa89a']); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; G.ink([[150, 170], [150 + Math.cos(a) * 90, 170 + Math.sin(a) * 120], [150 + Math.cos(a) * 220, 170 + Math.sin(a) * 260]], 5); G.ink([[150, 170], [150 + Math.cos(a) * 90, 170 + Math.sin(a) * 120], [150 + Math.cos(a) * 220, 170 + Math.sin(a) * 260]], 2, '#7bf0dc'); } G.seg(['#e08fa0', '#c96a80', '#f0b0b8'], S([150, 62], [218, 84], [246, 150], [222, 222], [150, 244], [78, 222], [54, 150], [82, 84]), 30, 0.16, 3); G.ink([[150, 64], [146, 150], [152, 242]], 5); for (const [x, y, r] of [[106, 138, 13], [190, 128, 15], [150, 190, 17], [92, 190, 8], [212, 186, 9]]) { G.one('#d8fff6', E(x, y, r)); G.one('#0a2629', E(x, y, r * 0.4), 0); G.glow(x, y, r * 3, '#7bf0dc', 0.7); } G.seg(['#5f6b78', '#8492a0'], P([80, 268], [220, 268], [250, 420], [50, 420]), 12); },
  sable(G) { G.bg(['#1c2a1c', '#2f4430', '#121c13', '#6b5a8a']); G.seg(['#131018', '#2a2333'], S([150, 28], [198, 96], [230, 240], [290, 420], [10, 420], [70, 240], [102, 96]), 18); face(G, { skin: '#8fa884', eye: '#b84ff0', brow: 1.3, mouth: 1.4 }); G.seg(['#131018', '#2a2333'], S([90, 118], [150, 82], [210, 118], [150, 104]), 4); G.one('#b84ff0', E(150, 306, 24)); G.glow(150, 306, 70, '#b84ff0', 0.8); },
  fist(G) { G.bg(['#4a1a14', '#6b2a1c', '#2f0f0c', '#a8542a']); shoulders(G, ['#8a3f2f', '#a8563f', '#6b2f24'], 18, 30); face(G, { skin: '#a8604a', eye: '#ffd23c', brow: 1.5, mouth: -1.2 }); horns(G, ['#2f1a14', '#4a2a20'], 1.5); for (const s of [-1, 1]) G.seg(['#c9a24a', '#a8812f'], S([150 + s * 60, 300], [150 + s * 110, 286], [150 + s * 136, 330], [150 + s * 112, 384], [150 + s * 64, 372]), 7); G.seg('#1c0f0c', S([102, 120], [150, 84], [198, 120], [150, 106]), 4); },
  oracle(G) { G.bg(['#2a1f4a', '#43336f', '#1a1230', '#8a7ac0']); halo(G, 150, 140, 118, '#8a7ac0', 24); G.seg(['#d8d0e8', '#b3a6d0'], S([92, 130], [150, 66], [208, 130], [250, 330], [200, 390], [150, 280], [100, 390], [50, 330]), 16); shoulders(G, ['#3a2b5f', '#54407f', '#c9a24a'], 14, -14); face(G, { skin: '#b9b0a6', blind: 1, mouth: -0.7 }); for (const [x, y, r] of [[132, 150, 9], [168, 150, 9], [150, 122, 12], [70, 70, 14], [232, 66, 11], [44, 200, 10], [256, 206, 13], [96, 316, 12], [204, 322, 12]]) { G.one('#f8f4e6', S([x - r * 1.5, y], [x, y - r * 0.8], [x + r * 1.5, y], [x, y + r * 0.8]), 2); G.one('#7a3fd0', E(x, y, r * 0.5), 1); } },
  varys(G) { G.bg(['#0f0d16', '#1f1a2a', '#3a2f4a', '#08070c']); for (let i = 0; i < 8; i++) G.seg(['#0d0b12', '#241d30'], P([10 + i * 38, 0], [30 + i * 38, 0], [20 + i * 38, 60 + G.R() * 120]), 2, 0.2, 1, 2); horns(G, ['#e8e2d2', '#c9c0aa'], 1.5); shoulders(G, ['#201a2c', '#3a3050', '#bdb49c'], 18, 6); face(G, { skin: '#ece7dc', eye: '#1f0f2a', brow: 0.8, mouth: -0.8 }); G.seg(['#d8d0c0', '#f3eee2'], S([102, 150], [98, 90], [150, 72], [202, 90], [198, 150], [180, 108], [120, 108]), 7); for (const s of [-1, 1]) G.ink([[150 + s * 18, 158], [150 + s * 20, 184], [150 + s * 16, 226]], 3.6); for (const [x, a] of [[70, -0.5], [230, 0.5], [40, -0.8], [260, 0.8]]) sword(G, x, 330, 150, a, '#3a3050', '#0d0b12'); },
  warden(G) { G.bg(['#3f3a5a', '#5a5480', '#2a2740', '#c9b46a']); const n = 8; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; G.ink([[150, 120], [150 + Math.cos(a) * 128, 120 + Math.sin(a) * 128]], 9); G.ink([[150, 120], [150 + Math.cos(a) * 128, 120 + Math.sin(a) * 128]], 4, '#e0c25a'); G.one(i % 2 ? '#f2b03a' : '#8fa8ff', E(150 + Math.cos(a) * 118, 120 + Math.sin(a) * 118, 15)); } G.g.lineWidth = 11; G.g.strokeStyle = LEAD; G.g.stroke(E(150, 120, 96)); G.g.lineWidth = 6; G.g.strokeStyle = '#e0c25a'; G.g.stroke(E(150, 120, 96)); shoulders(G, ['#e8e4f0', '#c3bcd8', '#9a92b8'], 22, 20); G.seg(['#f3f0f8', '#d3cde3'], S([150, 72], [190, 96], [194, 168], [172, 226], [128, 226], [106, 168], [110, 96]), 8); G.one(LEAD, S([112, 146], [188, 146], [182, 162], [118, 162]), 0); eyes(G, 150, 153, 18, '#ff5ac0', 5); G.ink([[150, 166], [150, 222]], 3); },
  hermit(G) { G.rays(['#14205a', '#22358a', '#0d1640', '#3a50b8'], 150, 150, 20); G.seg(['#2a3f9a', '#3f5ac0', '#1c2c70', '#5a7ae0'], S([36, 190], [90, 96], [190, 84], [262, 150], [274, 220], [236, 286], [130, 300], [60, 262]), 30, 0.2); G.seg(['#e8e0c0', '#cbbf92'], S([48, 226], [130, 254], [236, 236], [230, 286], [130, 302], [64, 264]), 10); for (const s of [0, 1]) G.seg(['#3f5ac0', '#5a7ae0'], S([120 + s * 80, 280], [70 + s * 150, 350], [96 + s * 110, 384], [150 + s * 40, 300]), 5); G.one('#fff3b8', E(98, 200, 12)); G.one(LEAD, E(98, 201, 5), 0); G.glow(98, 200, 60, '#fff3b8', 0.7); for (let i = 0; i < 16; i++) { const x = 80 + G.R() * 170, y = 100 + G.R() * 110; G.one('#fff3b8', P([x, y - 5], [x + 2, y - 1], [x + 5, y], [x + 2, y + 1], [x, y + 5], [x - 2, y + 1], [x - 5, y], [x - 2, y - 1]), 0); } G.seg('#f0c84a', P([110, 92], [122, 44], [146, 78], [160, 30], [178, 76], [204, 44], [208, 92]), 6); },
  architect(G) { G.rays(['#f3ead0', '#d8c48a', '#b89a4a', '#fff8e6'], 150, 136, 24); for (const s of [-1, 1]) wing(G, ['#fff8e6', '#d8c48a', '#1a1420'], s, 9, 236, 170); halo(G, 150, 136, 92, '#e0b03a', 7); G.seg(['#1a1420', '#2f2438'], S([102, 130], [150, 72], [198, 130], [206, 232], [94, 232]), 8); shoulders(G, ['#fbf6ea', '#e3d8bc', '#d0a645'], 18, 2); face(G, { skin: '#efe0cc', blind: 1, mouth: 1.1 }); G.seg(['#1a1420', '#33283d'], S([102, 142], [104, 92], [150, 72], [196, 92], [198, 142], [178, 104], [122, 104]), 6); G.seg(['#8f1a2a', '#b8263a'], S([106, 140], [150, 134], [194, 140], [193, 162], [150, 160], [107, 162]), 4); G.one('#050308', E(150, 310, 34)); G.one('#f3ead0', S([124, 310], [150, 292], [176, 310], [150, 328])); G.one('#b8263a', E(150, 310, 9)); G.one(LEAD, E(150, 310, 4), 0); G.glow(150, 310, 70, '#b8263a', 0.6); },
  masterpiece(G) { G.rays(['#0a0710', '#1a1028', '#2a1020', '#050308'], 150, 170, 26); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28, x = 150 + Math.cos(a) * 118, y = 176 + Math.sin(a) * 138; hand(G, x, y, a + 1.57, i % 3 ? '#d9b79a' : '#e0b03a', 1); } G.seg(['#e0b03a', '#b8842a', '#f3d27a'], E(150, 170, 92), 18); G.one('#fbf3e0', S([54, 170], [150, 96], [246, 170], [150, 244])); G.seg(['#8f1a2a', '#b8263a', '#5f0f1c'], E(150, 170, 48), 12); G.one('#050308', E(150, 170, 21)); G.glow(150, 170, 130, '#ff3a4a', 0.55); G.seg(['#fbf6ea', '#1a1420'], S([150, 268], [178, 296], [186, 372], [114, 372], [122, 296]), 6); },
};
function hand(G, x, y, a, c, k) { const g = G.g; g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); for (let i = 0; i < 4; i++) G.one(c, S([-13 + i * 8, 2], [-12 + i * 8.6, -30 + Math.abs(i - 1.4) * 5], [-6 + i * 8, -30 + Math.abs(i - 1.4) * 5], [-5 + i * 7.6, 2]), 1.6); G.one(c, S([12, 14], [26, -6], [30, 0], [14, 24]), 1.6); G.one(c, S([-15, 0], [15, 0], [13, 26], [-11, 28]), 1.8); g.restore(); }

/* ---------- card emblems, drawn at 240 x 150 ---------- */

const star = (x, y, r, n = 5, q = 0.42) => P(...Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI - Math.PI / 2, k = i % 2 ? r * q : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }));
export const EMBLEM = {
  sword: (G, c) => { sword(G, 120, 112, 96, 0.5, '#e6f0f5', c[1]); },
  swords: (G, c) => { sword(G, 96, 116, 100, 0.6, '#e6f0f5', c[1]); sword(G, 144, 116, 100, -0.6, '#e6f0f5', c[1]); },
  shield: (G, c) => { G.seg([c[1], c[2]], S([120, 22], [172, 34], [168, 90], [120, 136], [72, 90], [68, 34]), 9); G.one(c[3], star(120, 74, 26, 8, 0.4)); },
  bow: (G, c) => { const b = new Path2D('M92 14 Q 172 75 92 136'); G.g.lineWidth = 12; G.g.strokeStyle = LEAD; G.g.stroke(b); G.g.lineWidth = 7; G.g.strokeStyle = c[1]; G.g.stroke(b); G.ink([[92, 14], [92, 136]], 2, '#f3ead0'); G.ink([[54, 75], [196, 75]], 7); G.ink([[54, 75], [196, 75]], 3, c[3]); G.one('#e6f0f5', P([190, 62], [220, 75], [190, 88])); },
  arrows: (G, c) => { for (const y of [40, 75, 110]) { G.ink([[40, y + 10], [176, y - 4]], 7); G.ink([[40, y + 10], [176, y - 4]], 3, c[3]); G.one('#e6f0f5', P([170, y - 17], [206, y - 7], [172, y + 9])); } },
  sun: (G, c) => { G.one('#f0a020', star(120, 75, 66, 14, 0.62)); G.seg(['#ffd75a', '#ffe9a0'], E(120, 75, 36), 7); G.glow(120, 75, 90, '#ffcf5a', 0.5); },
  moon: (G, c) => { G.seg(['#e8edff', '#bccaf5'], E(120, 75, 54), 8); G.one(c[0], E(146, 60, 44)); G.one('#fff', star(166, 62, 13, 4, 0.3), 1.4); G.glow(100, 80, 80, '#9fb6ff', 0.45); },
  eclipse: (G, c) => { G.one('#f0a020', star(120, 75, 70, 16, 0.7)); G.one('#0d0b12', E(120, 75, 44)); G.g.lineWidth = 4; G.g.strokeStyle = '#ffe9a0'; G.g.stroke(E(120, 75, 46)); G.glow(120, 75, 90, '#ffcf5a', 0.5); },
  heart: (G, c) => { G.seg(['#d63a4a', '#f06a6a', '#a81f35'], S([120, 46], [152, 22], [182, 50], [160, 98], [120, 134], [80, 98], [58, 50], [88, 22]), 11); G.glow(120, 72, 70, '#ff8a8a', 0.4); },
  hand: (G, c) => { hand(G, 120, 86, 0, c[3], 2.3); G.glow(120, 60, 80, '#ffe9a0', 0.4); },
  hands: (G, c) => { hand(G, 82, 84, 0.9, c[3], 1.8); hand(G, 160, 84, -0.9, c[1], 1.8); G.glow(120, 70, 70, '#ffe9a0', 0.6); },
  book: (G, c) => { G.seg(c[1], P([44, 40], [118, 56], [118, 134], [44, 116]), 3); G.seg(c[1], P([196, 40], [122, 56], [122, 134], [196, 116]), 3); G.seg('#f7ecc8', P([54, 30], [118, 48], [118, 124], [54, 106]), 4); G.seg('#f7ecc8', P([186, 30], [122, 48], [122, 124], [186, 106]), 4); for (const y of [50, 66, 82]) { G.ink([[64, y], [108, y + 12]], 2, c[2]); G.ink([[132, y + 12], [176, y]], 2, c[2]); } },
  thread: (G, c) => { const L = [[24, 30], [80, 118], [130, 34], [180, 116], [218, 40]]; for (const o of [0, 9, 18]) { G.ink(L.map(([x, y]) => [x, y + o]), 7); G.ink(L.map(([x, y]) => [x, y + o]), 3.4, [c[3], c[1], '#7be0d6'][o / 9]); } G.one('#e6f0f5', P([210, 30], [234, 8], [224, 48])); },
  gear: (G, c) => { G.seg([c[1], c[3]], star(120, 75, 60, 10, 0.78), 10); G.one(c[0], E(120, 75, 24)); G.one('#7be0d6', E(120, 75, 11)); },
  flame: (G, c) => { G.seg(['#e0451f', '#f07a2a'], S([120, 8], [152, 54], [176, 92], [150, 138], [90, 138], [64, 92], [92, 58]), 9); G.seg(['#ffc23a', '#ffe48a'], S([122, 56], [146, 96], [136, 134], [104, 134], [94, 100]), 4); G.glow(120, 90, 90, '#ff8a2a', 0.5); },
  claw: (G, c) => { for (const x of [70, 112, 154]) G.seg([c[3], '#f3ead0'], S([x + 34, 12], [x + 28, 74], [x - 10, 138], [x + 6, 74]), 4); },
  wing: (G, c) => { const g = G.g; g.save(); g.translate(-90, -110); wing(G, [c[3], c[1]], 1, 9, 236, 130); g.restore(); },
  rose: (G, c) => { G.seg('#2f6b3a', S([120, 112], [170, 100], [206, 126], [160, 138]), 3); G.seg('#2f6b3a', S([120, 112], [70, 100], [34, 126], [80, 138]), 3); rose(G, 120, 70, 60, '#d61f45'); },
  drop: (G, c) => { G.seg(['#b81f3f', '#e04a5f', '#8f1530'], S([120, 10], [150, 62], [166, 98], [146, 134], [94, 134], [74, 98], [90, 62]), 8); G.one('#ffd0d0', S([98, 92], [106, 78], [108, 104], [100, 112]), 0); },
  note: (G, c) => { G.one(c[3], P([88, 24], [172, 12], [172, 34], [88, 46])); G.one(c[3], P([84, 24], [94, 24], [94, 112], [84, 112])); G.one(c[3], P([164, 14], [174, 14], [174, 100], [164, 100])); G.seg(c[1], E(74, 114, 22, 16, -0.3), 3); G.seg(c[1], E(154, 102, 22, 16, -0.3), 3); },
  brush: (G, c) => { G.seg(['#eb5757', '#f2c94c', '#56ccf2', '#6fcf97'], S([24, 110], [70, 80], [130, 112], [210, 76], [222, 116], [150, 140], [60, 138]), 12); const g = G.g; g.save(); g.translate(150, 64); g.rotate(0.7); G.one('#a8692c', P([-5, -60], [5, -60], [7, 0], [-7, 0])); G.one('#cfd8dd', P([-9, 0], [9, 0], [9, 14], [-9, 14])); G.one('#d63a4a', S([-9, 14], [9, 14], [0, 46])); g.restore(); },
  blob: (G, c) => { G.seg(['#3fbf9a', '#58d6b0', '#2c9c86'], S([120, 22], [168, 48], [186, 104], [160, 136], [80, 136], [54, 104], [72, 48]), 12); for (const s of [-1, 1]) { G.one('#fff', E(120 + s * 18, 76, 11, 13)); G.one('#5b2a86', E(120 + s * 17, 79, 5), 0); } G.ink([[106, 104], [120, 113], [134, 104]], 3); },
  dragon: (G, c) => { const g = G.g; g.save(); g.translate(30, -42); g.scale(0.6, 0.6); for (const s of [-1, 1]) G.seg('#f0e2c0', S([150 + s * 26, 104], [150 + s * 96, 62], [150 + s * 120, 84], [150 + s * 46, 134]), 4); G.seg(['#e0a933', '#c98a1f', '#f0c35a'], S([150, 84], [198, 104], [208, 160], [184, 206], [170, 290], [130, 290], [116, 206], [92, 160], [102, 104]), 12); eyes(G, 150, 168, 30, '#ff5a2a', 9); g.restore(); },
  chain: (G, c) => { for (let i = 0; i < 5; i++) { const x = 28 + i * 46, y = 75 + (i % 2) * 10; G.g.lineWidth = 15; G.g.strokeStyle = LEAD; const e = E(x, y, 27, 14, i % 2 ? 0.5 : -0.5); G.g.stroke(e); G.g.lineWidth = 9; G.g.strokeStyle = i % 2 ? '#8f97a3' : '#b9c1cc'; G.g.stroke(e); } },
  mask: (G, c) => { G.seg(['#ece8f3', '#d3cce0'], S([120, 12], [166, 30], [164, 88], [120, 138], [76, 88], [74, 30]), 6); for (const s of [-1, 1]) G.one(LEAD, S([120 + s * 10, 68], [120 + s * 24, 56], [120 + s * 36, 64], [120 + s * 24, 76]), 0); G.ink([[120, 14], [112, 50], [126, 90], [118, 136]], 2.4); },
  clock: (G, c) => { G.seg([c[3], c[1]], E(120, 75, 60), 12); G.one('#f7ecc8', E(120, 75, 45)); G.ink([[120, 75], [120, 42]], 5); G.ink([[120, 75], [146, 88]], 5); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; G.ink([[120 + Math.cos(a) * 36, 75 + Math.sin(a) * 36], [120 + Math.cos(a) * 41, 75 + Math.sin(a) * 41]], 2.6); } },
  door: (G, c) => { G.seg([c[1], c[2]], S([70, 140], [70, 60], [120, 12], [170, 60], [170, 140]), 8); G.one('#ffe9a0', P([112, 140], [112, 44], [154, 56], [154, 140])); G.glow(132, 96, 80, '#ffe9a0', 0.7); },
  eye: (G, c) => { G.one('#fbf3e0', S([36, 75], [120, 18], [204, 75], [120, 132])); G.seg([c[1], c[3]], E(120, 75, 36), 8); G.one(LEAD, E(120, 75, 15), 0); G.glow(120, 75, 70, c[3], 0.4); },
  star: (G, c) => { G.seg([c[3], '#fff3b8'], star(120, 78, 66, 5, 0.42), 9); G.glow(120, 75, 90, '#fff3b8', 0.4); },
  train: (G, c) => { G.seg(['#4a5a6b', '#6b7d90'], P([30, 50], [176, 50], [212, 84], [212, 116], [30, 116]), 10); for (const x of [46, 84, 122]) G.one('#ffe9a0', P([x, 62], [x + 26, 62], [x + 26, 84], [x, 84])); for (const x of [58, 104, 150, 192]) { G.one('#2a2e38', E(x, 120, 14)); G.one(c[3], E(x, 120, 5), 1); } G.glow(210, 96, 60, '#ffe9a0', 0.8); },
};
const PAL = {
  rook: ['#1c3f7a', '#d8a531', '#8d1f2f', '#f3e8c2'], vala: ['#1f5a3a', '#c98a34', '#6d2436', '#f0d9a0'], dior: ['#3a2a6b', '#e08a3a', '#55408f', '#ffe3b0'], aaren: ['#134e5e', '#d8a531', '#0f3b4b', '#a8f0e6'],
  argo: ['#6b2a5e', '#3fbf9a', '#30406f', '#f7e3a0'], ruehnar: ['#6b1f3a', '#c98a3f', '#4a1630', '#f3ecd8'], nadia: ['#2a0f2e', '#b81f3f', '#4b1540', '#f0c0d0'], khazarath: ['#7a3a12', '#e0a933', '#23305f', '#ffe9b0'], ally: ['#2f4a4f', '#a8b86a', '#1f3338', '#f3ead0'], chain: ['#1f1f28', '#8f97a3', '#101018', '#c9cfd8'],
};
export const palette = h => PAL[h] || PAL.ally;

const cache = new Map();
function memo(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }
export function portrait(id) {
  return memo('p:' + id, () => { const G = new Glass(300, 400, id); (HERO_ART[id] || FOE_ART[id] || FOE_ART.shade)(G); return G.finish().toDataURL('image/webp', 0.9); });
}
export function cardArt(id, hero, emblem) {
  return memo('c:' + id, () => {
    const G = new Glass(240, 150, id, 1.5), c = palette(hero);
    if (G.R() < 0.5) G.rays([c[0], c[2], tint2(c[0], 0.3)], 60 + G.R() * 120, 40 + G.R() * 70, 14); else G.bg([c[0], c[2], tint2(c[0], 0.35), tint2(c[2], 0.2)], 26);
    (EMBLEM[emblem] || EMBLEM.star)(G, c); return G.finish().toDataURL('image/webp', 0.88);
  });
}
// The title's rose window. Restored panes (0..7) are lit, the rest stay dark.
export function roseWindow(lit = 0, size = 640) {
  return memo('r:' + lit, () => {
    const G = new Glass(600, 600, 'rose-window', size / 600), g = G.g, c = 300;
    const hues = ['#c0562a', '#2f8f86', '#7d9a3a', '#3a3358', '#8fa8ff', '#2f4fc0', '#d8a531'];
    for (let i = 0; i < 7; i++) {
      const a0 = (i / 7) * 6.2832 - 1.5708 - 0.4488, on = i < lit, base = on ? hues[i] : '#23202c';
      for (const [r0, r1, n, o] of [[78, 170, 3, 0], [170, 236, 4, 0.12], [236, 286, 6, -0.12]]) for (let k = 0; k < n; k++) {
        const a = a0 + (k / n) * 0.8976 + 0.012, b = a0 + ((k + 1) / n) * 0.8976 - 0.012, p = new Path2D();
        p.arc(c, c, r1, a, b); p.arc(c, c, r0, b, a, true); p.closePath(); p.box = [0, 0, 600, 600];
        G.one(tint2(base, o + (G.R() - 0.5) * 0.5), p, 4);
      }
      const am = a0 + 0.4488, x = c + Math.cos(am) * 124, y = c + Math.sin(am) * 124;
      G.one(on ? '#ffe9a0' : '#2e2a3a', star(x, y, 26, 8, 0.45), 3); if (on) G.glow(x, y, 90, hues[i], 0.6);
    }
    G.seg(lit >= 7 ? ['#ffe9a0', '#f0c35a'] : ['#8f1a2a', '#5f0f1c'], E(c, c, 76), 14, 0.2, 2.4, 6);
    G.one('#fbf3e0', S([244, 300], [300, 262], [356, 300], [300, 338]), 4); G.one(lit >= 7 ? '#d8a531' : '#b8263a', E(c, c, 22), 3); G.one(LEAD, E(c, c, 9), 0);
    g.lineWidth = 12; g.strokeStyle = LEAD; g.stroke(E(c, c, 291)); return G.finish().toDataURL('image/webp', 0.92);
  });
}
