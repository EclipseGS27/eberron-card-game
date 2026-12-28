import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, HEROES, DUETS, RELICS, getCard, cardText, pairKey } from '../js/cards.js';
import { FOES, DAYS } from '../js/foes.js';
import { STORIES } from '../js/story.js';
import { startBattle, play, endTurn, step, duet, pairs, payment, offer } from '../js/battle.js';
import { newRun, battleFor, settle, applyStory } from '../js/run.js';
import { autoplay } from '../js/bot.js';
import { simRun } from '../tools/sim.mjs';

const battle = (ids = ['rook', 'vala', 'dior'], foes = ['giant'], x = {}) => startBattle({ heroes: ids.map(id => ({ id, hp: HEROES[id].hp, max: HEROES[id].hp })), deck: Array(12).fill('rook-strike'), foes, seed: 7, ...x });
const give = (b, c) => { const k = { uid: ++b.uid, c }; b.hand.push(k); return k.uid; };
const foe = b => b.foes.find(Boolean), at = b => b.foes.findIndex(Boolean);

test('every pair of heroes has a duet, and every reference exists', () => {
  const ids = Object.keys(HEROES); for (const a of ids) for (const b of ids) if (a < b) assert.ok(DUETS[pairKey(a, b)], pairKey(a, b));
  for (const id of ids) for (const c of HEROES[id].start) assert.ok(CARDS[c], c);
  for (const d of DAYS) for (const g of [...d.groups, ...d.elite, [d.boss]]) for (const f of g) assert.ok(FOES[f], f);
  for (const s of STORIES) for (const o of s.options) for (const [k, v] of o[2]) { if (k === 'relic') assert.ok(RELICS[v], v); if (k === 'give' || k === 'junk') assert.ok(CARDS[v.replace('+', '')], v); }
});
test('every card has readable text and a real upgrade', () => {
  for (const c of Object.values(CARDS)) { const t = cardText(c); assert.ok(t.length > 5 && !/undefined|NaN|null/.test(t), c.id + ': ' + t); if (!c.junk) assert.notDeepEqual([cardText(getCard(c.id + '+')), getCard(c.id + '+').cost], [t, c.cost], c.id); }
});
test('a hero pays first, then a neighbour lends and bond grows', () => {
  const b = battle(); b.heroes[0].candles = 0; const u = give(b, 'rook-strike'); assert.deepEqual(payment(b, b.hand.at(-1)).lend, [[1, 1]]);
  assert.ok(play(b, u)); assert.equal(b.heroes[1].candles, 1); assert.equal(pairs(b)[0].n, 1);
  b.heroes[0].candles = b.heroes[1].candles = 0; assert.equal(play(b, give(b, 'rook-strike')), false, 'a hero two panes away cannot lend');
});
test('sun and moon make an eclipse through guard', () => {
  const b = battle(), f = foe(b); f.guard = 50; play(b, give(b, 'dior-dawnbolt'), { foe: at(b) }); assert.ok(f.sun); const hp = f.hp;
  play(b, give(b, 'vala-moonshaft'), { foe: at(b) }); assert.equal(hp - f.hp, 8); assert.ok(f.half && !f.sun && !f.moon); assert.equal(b.stats.eclipses, 1);
});
test('a duet needs four bond and spends it', () => {
  const b = battle(); assert.equal(duet(b, 0), false); b.bond['rook+vala'] = 5; assert.ok(duet(b, 0)); assert.equal(b.bond['rook+vala'], 1); assert.equal(b.heroes[0].guard, 8 + 0); assert.equal(b.stats.duets, 1);
});
test('stepping moves who gets hit, once a turn', () => {
  const b = battle(['rook', 'vala', 'dior'], ['giant']); const f = foe(b); f.intent = [{ k: 'hit', n: 10, x: 1, lane: 'own', lanes: [1] }];
  assert.ok(step(b, 0)); assert.equal(step(b, 0), false); endTurn(b); const h = Object.fromEntries(b.heroes.map(x => [x.id, x.hp])); assert.ok(h.rook < 40); assert.equal(h.vala, 32);
});
test('a fallen hero leaves free memories, and wakes with a chain', () => {
  const r = newRun({ party: ['rook', 'vala', 'dior'], seed: 3 }), n = { k: 'fight', foes: ['hound'] }, b = battleFor(r, n); b.heroes[1].hp = 0; b.heroes.forEach(h => (h.candles = 0));
  const u = give(b, 'vala-volley'); assert.ok(play(b, u)); assert.equal(b.burned, 1); b.over = 'won'; const w = settle(r, b, n); assert.deepEqual(w.fallen, ['vala']); assert.ok(r.deck.includes('chain-link')); assert.ok(r.party.find(h => h.id === 'vala').hp > 0);
});
test('after the bargain, the fallen stay gone', () => {
  const r = newRun({ party: ['rook', 'vala', 'dior'], seed: 3 }); r.deck.push('chain-link'); applyStory(r, [['unchain'], ['mortal']]); assert.ok(!r.deck.includes('chain-link'));
  const n = { k: 'fight', foes: ['hound'] }, b = battleFor(r, n); b.heroes[0].hp = 0; b.over = 'won'; settle(r, b, n); assert.ok(r.party[0].gone);
});
test('Varys rises once, and the Architect becomes the Masterpiece', () => {
  const v = battle(undefined, ['varys']); const i = v.foes.findIndex(f => f?.id === 'varys'); v.foes[i].hp = 1; play(v, give(v, 'vala-strike'), { foe: i }); play(v, give(v, 'dior-dawnbolt'), { foe: i }); assert.ok(v.foes[i].hp > 0); assert.equal(v.over, null);
  const a = battle(undefined, ['architect']); foe(a).hp = 1; play(a, give(a, 'vala-moonshaft'), { foe: at(a) }); assert.equal(foe(a).id, 'masterpiece'); assert.equal(foe(a).x.hands, 8); a.bond['rook+vala'] = 4; duet(a, 0); assert.equal(foe(a).x.hands, 6);
});
test('the Offering waits for an answer', () => {
  const b = battle(undefined, ['architect']); foe(b).hp = 100; endTurn(b); assert.equal(b.pending, 'offering'); assert.equal(endTurn(b), false); assert.ok(offer(b, 0)); assert.equal(b.heroes[0].max, 34); assert.equal(b.pending, null);
});
test('a battle survives being saved and loaded, and replays the same way', () => {
  const b = battle(undefined, ['brute', 'harpy']), c = JSON.parse(JSON.stringify(b)); autoplay(b); autoplay(c); assert.ok(b.over); assert.equal(b.over, c.over); assert.deepEqual(b.heroes, c.heroes);
});
test('full runs finish at every difficulty', () => { for (const lv of [0, 1, 2, 3]) for (let i = 0; i < 5; i++) assert.ok(['won', 'lost'].includes(simRun(lv, 50 + i).done)); });
