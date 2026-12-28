// Balance simulator:  node tools/sim.mjs [runs per level] [level]
import { HEROES, getCard, CARDS } from '../js/cards.js';
import { DAYS } from '../js/foes.js';
import { STORIES } from '../js/story.js';
import { rand } from '../js/battle.js';
import { newRun, battleFor, settle, advance, applyStory, offerCards, canImprove, living, stock } from '../js/run.js';
import { autoplay } from '../js/bot.js';

const N = +(process.argv[2] || 20), only = process.argv[3];
const improve = r => { const L = r.deck.map((c, i) => [c, i]).filter(([c]) => canImprove(c)).sort((a, b) => CARDS[b[0]].r - CARDS[a[0]].r); if (L.length) r.deck[L[0][1]] += '+'; };
const cut = r => { let i = r.deck.findIndex(c => c.startsWith('chain')); if (i < 0) i = r.deck.findIndex(c => c.endsWith('-strike')); if (i >= 0) r.deck.splice(i, 1); };
const take = (r, L) => { if (r.deck.length > 24) return; r.deck.push(L.slice().sort((a, b) => getCard(b).r - getCard(a).r)[0]); };
export function simRun(level, seed) {
  const o = { seed }, ids = Object.keys(HEROES), party = []; while (party.length < 3) { const h = ids[Math.floor(rand(o) * ids.length)]; if (!party.includes(h)) party.push(h); }
  const r = newRun({ party, level, seed }); r.log = []; r.t = 0; const hero = {};
  while (!r.done) {
    const hurt = living(r).reduce((a, h) => a + h.hp, 0) / living(r).reduce((a, h) => a + h.max, 0);
    const n = r.options.find(x => (hurt < 0.6 ? x.k === 'rest' : hurt > 0.8 ? x.k === 'elite' : false)) || r.options.find(x => x.k !== 'elite') || r.options[0];
    if (['fight', 'elite', 'boss'].includes(n.k)) { const b = autoplay(battleFor(r, n)); r.t += b.turn; r.log.push([r.day, n.k, b.turn, b.heroes.map(h => h.hp).join('/'), String(n.foes)]); if (!b.over) b.over = 'lost'; const w = settle(r, b, n); if (!w) { r.killer = String(n.foes); break; } if (w.relic) r.relics.push(w.relic); take(r, w.cards); }
    else if (n.k === 'rest') { if (hurt < 0.75) for (const h of living(r)) h.hp = Math.min(h.max, h.hp + Math.ceil(h.max * 0.35)); else improve(r); }
    else if (n.k === 'shop') { const s = stock(r); if (r.shards > s.remove) { r.shards -= s.remove; r.cuts = (r.cuts || 0) + 1; cut(r); } for (const c of s.relics) if (c.price < r.shards) { r.shards -= c.price; r.relics.push(c.id); } }
    else { r.seen.push(n.id); const s = STORIES.find(x => x.id === n.id), a = applyStory(r, s.options[Math.floor(rand(r) * s.options.length)][2]); for (const q of a) for (let i = 0; i < (q.k === 'card' ? 1 : q.n); i++) q.k === 'card' ? take(r, offerCards(r, q.n)) : q.k === 'upgrade' ? improve(r) : cut(r); }
    advance(r);
  }
  return r;
}
if (process.argv[1].endsWith('sim.mjs')) for (const lv of only != null ? [+only] : [0, 1, 2, 3]) {
  const t0 = Date.now(), died = {}, dayN = Array(7).fill(0), H = {}, turns = {}; let won = 0, tot = 0, bt = 0;
  for (let i = 0; i < N; i++) { const r = simRun(lv, 1000 + i * 77); const w = r.done === 'won'; won += w; for (const h of r.party) { H[h.id] ??= [0, 0]; H[h.id][1]++; H[h.id][0] += w; } if (!w) { died[r.killer] = (died[r.killer] || 0) + 1; dayN[r.day]++; } tot += r.t; bt += r.log.length; for (const l of r.log) if (l[1] === 'boss') { turns[l[4]] ??= []; turns[l[4]].push(l[2]); } }
  console.log(`level ${lv}: won ${won}/${N}, ${(tot / bt).toFixed(1)} turns a battle, ${(bt / N).toFixed(1)} battles a run, ${((Date.now() - t0) / 1000).toFixed(0)}s`); console.log('  lost on day', dayN.join(' '), JSON.stringify(Object.entries(died).sort((a, b) => b[1] - a[1]).slice(0, 7)));
  console.log('  boss turns', Object.entries(turns).map(([k, v]) => k + ' ' + (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)).join(', ')); console.log('  hero wins', Object.entries(H).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', '));
}
