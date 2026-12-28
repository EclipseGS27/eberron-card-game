// A run: seven days, a party of three, a deck. Plain JSON as well.
import { HEROES, CARDS, RELICS, poolFor } from './cards.js';
import { DAYS } from './foes.js';
import { STORIES } from './story.js';
import { rand, pick, shuffle, startBattle } from './battle.js';

export function newRun({ party, level = 1, seed = (Math.random() * 2 ** 31) | 0 }) {
  const deck = party.flatMap(h => [`${h}-strike`, `${h}-strike`, `${h}-ward`, ...HEROES[h].start]);
  const r = { v: 1, seed, level, day: 0, step: 0, shards: 60, relics: [], deck, seen: [], mortal: false, party: party.map(id => ({ id, hp: HEROES[id].hp, max: HEROES[id].hp })), options: [], node: null, stats: { dmg: 0, eclipses: 0, duets: 0, best: 0, battles: 0, falls: 0 } };
  layOut(r); return r;
}
const story = r => { const L = STORIES.filter(s => s.day === r.day && !r.seen.includes(s.id)); return L.length ? { k: 'story', id: pick(r, L).id } : { k: 'rest' }; };
const fight = r => ({ k: 'fight', foes: pick(r, DAYS[r.day].groups) }), elite = r => ({ k: 'elite', foes: pick(r, DAYS[r.day].elite) });
export function layOut(r) { // two doors at each stop, always the same rhythm so a player can plan
  const d = r.day, a = [() => { const f = fight(r); let g = fight(r); for (let i = 0; i < 4 && String(g.foes) === String(f.foes); i++) g = fight(r); return String(g.foes) === String(f.foes) ? [f] : [f, g]; },
    () => [story(r), d ? { k: 'shop' } : fight(r)], () => [fight(r), elite(r)], () => [{ k: 'rest' }, d % 2 ? story(r) : { k: 'shop' }], () => [{ k: 'boss', foes: [DAYS[d].boss] }]];
  r.options = a[r.step](); r.node = null; r.party.sort(() => 0);
}
export const STOPS = 5;
export function advance(r) { r.step++; if (r.step >= STOPS) { r.step = 0; r.day++; } if (r.day >= DAYS.length) { r.done = 'won'; return; } layOut(r); }
export function battleFor(r, node) { return startBattle({ heroes: r.party, deck: r.deck, foes: node.foes, relics: r.relics, level: r.level, day: r.day, seed: (rand(r) * 2 ** 31) | 0 }); }

// Copy a finished battle back into the run and work out what was earned.
export function settle(r, b, node) {
  r.stats.battles++; for (const k of ['dmg', 'eclipses', 'duets']) r.stats[k] += b.stats[k]; r.stats.best = Math.max(r.stats.best, b.stats.best);
  if (b.over === 'lost') { r.done = 'lost'; return null; }
  const fallen = [], gone = r.party.filter(h => h.gone).map(h => h.id); r.party = b.heroes.map(h => { if (h.hp <= 0 && !gone.includes(h.id)) fallen.push(h.id); return { id: h.id, hp: h.hp, max: h.max }; }); r.stats.falls += fallen.length;
  for (const h of r.party) if (h.hp <= 0) { if (r.mortal) continue; h.hp = Math.ceil(h.max * 0.4); r.deck.push('chain-link'); }
  if (r.mortal) for (const h of r.party) if (h.hp <= 0) h.gone = true;
  let sh = { fight: 20, elite: 38, boss: 60 }[node.k] + Math.floor(rand(r) * 9); if (r.relics.includes('coin')) sh = Math.floor(sh * 1.5); r.shards += sh;
  if (node.k === 'boss') for (const h of r.party) if (!h.gone) h.hp = Math.min(h.max, h.hp + Math.ceil(h.max * 0.5));
  return { shards: sh, fallen, relic: node.k === 'elite' || node.k === 'boss' ? newRelic(r) : null, cards: offerCards(r, node.k === 'boss' ? 3 : node.k === 'elite' ? 2 : 1) };
}
export function newRelic(r) { const L = Object.keys(RELICS).filter(k => !r.relics.includes(k)); return L.length ? pick(r, L) : null; }
export const living = r => r.party.filter(h => !h.gone);
export function offerCards(r, tier = 1, n = 3) {
  const pool = poolFor(living(r).map(h => h.id)), out = [];
  for (let k = 0; k < n; k++) {
    const x = rand(r), rar = tier === 3 ? (k === 0 || x < 0.4 ? 3 : 2) : tier === 2 ? (x < 0.08 ? 3 : x < 0.65 ? 2 : 1) : x < 0.03 ? 3 : x < 0.28 ? 2 : 1;
    const h = living(r)[k % living(r).length].id; let L = pool.filter(c => c.r === rar && !out.includes(c.id) && (c.hero === h || (c.hero === 'ally' && rand(r) < 0.35))); if (!L.length) L = pool.filter(c => c.r === rar && !out.includes(c.id)); if (!L.length) L = pool.filter(c => !out.includes(c.id));
    out.push(pick(r, L).id);
  }
  return out.map(id => (rand(r) < 0.05 + r.day * 0.05 ? id + '+' : id));
}
export function stock(r) {
  const price = id => [0, 45, 70, 110][CARDS[id.replace('+', '')].r] + (id.endsWith('+') ? 15 : 0) + Math.floor(rand(r) * 9), cards = [...new Set([...offerCards(r, 1), ...offerCards(r, 2)])].slice(0, 5), L = shuffle(r, Object.keys(RELICS).filter(k => !r.relics.includes(k))).slice(0, 2);
  return { cards: cards.map(id => ({ id, price: price(id) })), relics: L.map(id => ({ id, price: 115 + Math.floor(rand(r) * 30) })), remove: 50 + 15 * (r.cuts || 0) };
}
export const canImprove = id => !id.endsWith('+') && !id.startsWith('chain-');
// Returns a list of follow-ups the screen must ask about: { k: 'card'|'upgrade'|'remove', n }
export function applyStory(r, fx) {
  const ask = [], L = living(r), hurt = (h, n) => { h.hp = Math.max(1, h.hp - n); };
  for (const [k, v] of fx) {
    if (k === 'shards') r.shards = Math.max(0, r.shards + v); if (k === 'heal') for (const h of L) h.hp = Math.min(h.max, h.hp + Math.ceil(h.max * v)); if (k === 'hurt') for (const h of L) hurt(h, v); if (k === 'hurtfront') hurt(L[0], v);
    if (k === 'max') for (const h of L) { h.max += v; h.hp += v; } if (k === 'relic') { if (!r.relics.includes(v)) r.relics.push(v); else r.shards += 60; } if (k === 'give') r.deck.push(v); if (k === 'junk') r.deck.push(v); if (k === 'chain') r.deck.push('chain-link');
    if (k === 'unchain') r.deck = r.deck.filter(c => c !== 'chain-link'); if (k === 'mortal') r.mortal = true; if (['card', 'upgrade', 'remove'].includes(k)) ask.push({ k, n: v });
  }
  return ask;
}
