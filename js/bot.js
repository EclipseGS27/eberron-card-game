// A plain player used for balance checks and for the "suggest a move" hint: it tries every move one step ahead and keeps the best board.
import { getCard, needsTarget, HEROES } from './cards.js';
import { play, duet, step, canPlay, endTurn, offer, foeDamage, landing, pairs, bondNeed } from './battle.js';

export function score(b) {
  if (b.over === 'won') return 1e5 + b.heroes.reduce((a, h) => a + Math.max(0, h.hp), 0) * 10; if (b.over === 'lost') return -1e5;
  let s = 0; const take = [0, 0, 0];
  b.foes.forEach(f => {
    if (!f || f.hp <= 0) return; s -= 22 + f.hp * 1.15 * (f.x.hands > 0 ? 1.4 : 1) + (f.st.might || 0) * 5; s += Math.min(f.st.burn || 0, 9) * 2.2 + (f.st.crack || 0) * 4 + (f.sun ? 3 : 0) + (f.moon ? 3 : 0) + (f.st.dim ? 2 : 0) - (f.guard || 0) * 0.5; if (f.x.breath) s -= Math.max(0, f.x.breath.need) * 0.9; if (f.x.hands) s -= f.x.hands * 6;
    if (f.st.still > 0) return; for (const a of f.intent || []) if (a.k === 'hit') for (const t of landing(b, a.lanes)) take[t] += foeDamage(b, f, a, t) * a.x;
  });
  b.heroes.forEach((h, i) => { if (h.hp <= 0) { s -= 60; return; } const n = Math.max(0, take[i] - h.guard), left = h.hp - n; s += left * 1.25 - (left <= 0 ? 55 : left < 8 ? 10 : 0) + (h.st.might || 0) * 5 + (h.st.thorns || 0) * 1.5 + (h.st.regrow || 0) * 1.5 + h.candles * 0.6 + Math.min(4, h.guard) * 0.1; });
  s += b.hand.length * 1.4; for (const p of pairs(b)) s += Math.min(p.n, bondNeed(b) + 2) * 2.2; s -= b.hand.filter(c => c.c === 'chain-link').length * 4; return s;
}
export function moves(b) {
  const out = [], seen = new Set();
  for (const c of b.hand) {
    if (seen.has(c.c) || !canPlay(b, c)) continue; seen.add(c.c); const t = needsTarget(getCard(c.c));
    const F = t.foe ? [0, 1, 2].filter(i => b.foes[i]?.hp > 0) : [null], H = t.hero || getCard(c.c).hero === 'ally' ? [0, 1, 2].filter(i => b.heroes[i].hp > 0) : [null];
    for (const foe of F) for (const hero of H) out.push({ k: 'play', uid: c.uid, foe, hero });
  }
  for (const p of pairs(b)) if (p.ok && p.n >= bondNeed(b)) out.push({ k: 'duet', i: p.i }); if (!b.steps) out.push({ k: 'step', i: 0 }, { k: 'step', i: 1 }); return out;
}
export const doMove = (b, m) => (m.k === 'play' ? play(b, m.uid, m) : m.k === 'duet' ? duet(b, m.i) : step(b, m.i));
const copy = b => { const e = b.ev; b.ev = []; const c = JSON.parse(JSON.stringify(b)); b.ev = e; return c; };
export function best(b) { let top = null, s0 = score(b) + 0.4; for (const m of moves(b)) { const c = copy(b); if (!doMove(c, m)) continue; const v = score(c) - (m.k === 'step' ? 1.5 : 0); if (v > s0) { s0 = v; top = m; } } return top; }
export function autoplay(b, cap = 60) {
  while (!b.over && b.turn < cap) { b.ev.length = 0; if (b.pending) offer(b, 1); let n = 0, m; while (!b.over && n++ < 40 && (m = best(b))) doMove(b, m); if (!b.over) endTurn(b); }
  return b;
}
export { HEROES };
