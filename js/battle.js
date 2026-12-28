// The battle engine. State is plain JSON, so it can be saved, cloned and simulated. It never touches the screen:
// everything the screen should show is pushed onto `b.ev`.
import { HEROES, getCard, DUETS, pairKey } from './cards.js';
import { FOES, LAWS } from './foes.js';

export const LEVELS = [
  { name: '17th Ascension', hp: 0.8, dmg: 0.8, note: 'Gentle. For meeting everyone.' },
  { name: '18th Ascension', hp: 1, dmg: 1.12, note: 'The way it is meant to feel.' },
  { name: '19th Ascension', hp: 1.12, dmg: 1.27, note: 'They remember you.' },
  { name: '20th Ascension', hp: 1.22, dmg: 1.4, note: 'No one was supposed to win this.' },
];
export function rand(o) { let t = (o.seed = (o.seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const pick = (o, a) => a[Math.floor(rand(o) * a.length)];
export function shuffle(o, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(o) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const ev = (b, t, x = {}) => b.ev.push({ t, ...x });
const alive = u => u && u.hp > 0;
export const heroIdx = (b, id) => b.heroes.findIndex(h => h.id === id);
const sum = b => Object.values(b.bond).reduce((a, n) => a + n, 0);
const has = (b, r) => b.relics.includes(r);
export const bondNeed = b => (has(b, 'tuning') ? 3 : 4);

function makeFoe(b, id) {
  const d = FOES[id], hp = Math.round(d.hp * b.lv.hp * (d.boss || d.sister ? 1 : b.scale));
  return { uid: ++b.uid, id, hp, max: hp, guard: 0, st: {}, sun: false, moon: false, half: false, step: Math.floor(rand(b) * d.acts.length), intent: null, x: {} };
}

/* ---------- start ---------- */
export function startBattle({ heroes, deck, foes, relics = [], level = 1, day = 0, seed = 1 }) {
  const b = { seed, uid: 0, ev: [], turn: 0, phase: 'player', lv: { hp: LEVELS[level].hp, dmg: LEVELS[level].dmg }, scale: 1 + day * 0.17, day, relics,
    heroes: heroes.map(h => ({ id: h.id, hp: h.hp, max: h.max, guard: 0, candles: 0, st: {}, f: {} })), foes: [null, null, null],
    draw: [], hand: [], discard: [], burned: 0, bond: {}, steps: 0, played: 0, lastHero: null, duets: 0, pending: null, over: null, law: null, foreseen: null, named: null, stats: { dmg: 0, eclipses: 0, duets: 0, lends: 0, best: 0 } };
  b.draw = shuffle(b, deck.map(c => ({ uid: ++b.uid, c })));
  const boss = foes.length === 1 && FOES[foes[0]].boss ? FOES[foes[0]] : null;
  if (boss) {
    const slot = boss.slot ?? 1; b.foes[slot] = makeFoe(b, foes[0]); b.foes[slot].step = 0; b.boss = foes[0];
    const w = boss.with || [], free = [0, 1, 2].filter(i => i !== slot); w.forEach((id, k) => { if (id) b.foes[free[k]] = makeFoe(b, id); });
    if (b.boss === 'luthar') b.foes[0] = makeFoe(b, 'hound');
  } else (foes.length === 1 ? [1] : foes.length === 2 ? [0, 2] : [0, 1, 2]).forEach((i, k) => { b.foes[i] = makeFoe(b, foes[k]); });
  if (has(b, 'helm')) for (const x of b.heroes) x.keep = 5;
  if (has(b, 'tooth')) for (const x of b.heroes) x.st.might = 1;
  if (has(b, 'thread')) for (let i = 0; i < b.heroes.length; i++) for (let k = i + 1; k < b.heroes.length; k++) b.bond[pairKey(b.heroes[i].id, b.heroes[k].id)] = 1;
  if (has(b, 'flask')) { const f = b.foes.find(alive); f.moon = true; }
  if (has(b, 'ember')) for (const f of b.foes) if (f) f.st.burn = 3;
  plan(b); beginTurn(b); return b;
}

/* ---------- turns ---------- */
function beginTurn(b) {
  if (b.over) return;
  b.turn++; b.phase = 'player'; b.steps = 0; b.played = 0; b.lastHero = null; b.duets = 0; ev(b, 'turn', { n: b.turn });
  b.heroes.forEach((h, i) => {
    h.guard = h.keep || 0; h.keep = 0; h.f = {}; h.st.taunt = 0; if (!alive(h)) { h.candles = 0; return; }
    tick(b, 'hero', i); h.candles = Math.max(0, 2 - (h.st.still ? 1 : 0) - (h.snuff || 0) + (b.turn === 1 && i === 0 && has(b, 'lantern') ? 1 : 0)); h.snuff = 0;
  });
  for (const f of b.foes) if (f) f.x.kinds = {};
  let n = 5; if (b.turn === 1 && has(b, 'journal')) n += 2; if (b.turn % 3 === 0 && has(b, 'bell')) n += 2;
  drawCards(b, n); bossTurn(b); check(b);
}
function tick(b, side, i) {
  const u = side === 'hero' ? b.heroes[i] : b.foes[i];
  if (u.st.burn > 0) { lose(b, side, i, u.st.burn, 'burn'); u.st.burn--; }
  if (alive(u) && u.st.regrow > 0) { heal(b, side, i, u.st.regrow); u.st.regrow--; }
}
function fade(u) { for (const k of ['crack', 'dim', 'still']) if (u.st[k] > 0) u.st[k]--; }
function bossTurn(b) {
  const f = b.foes.find(x => alive(x) && x.id === b.boss); b.foreseen = null; b.named = null;
  if (!f) return;
  const live = b.heroes.filter(alive);
  if (b.boss === 'nexus') { b.named = { id: pick(b, live).id, left: 2 }; ev(b, 'rule', { text: `The Nexus names ${HEROES[b.named.id].short}.` }); }
  if (b.boss === 'oracle' && b.hand.length) { b.foreseen = pick(b, b.hand).uid; ev(b, 'rule', { text: 'The Oracle has already seen one of these cards.' }); }
  if (b.boss === 'architect') { const l = pick(b, LAWS.filter(x => x.id !== b.law)); b.law = l.id; ev(b, 'rule', { text: `Law: ${l.name}.` }); }
}
export function drawCards(b, n) {
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= 10) return;
    if (!b.draw.length) { if (!b.discard.length) return; b.draw = shuffle(b, b.discard); b.discard = []; ev(b, 'shuffle'); }
    b.hand.push(b.draw.pop()); ev(b, 'draw');
  }
}
export function endTurn(b) {
  if (b.phase !== 'player' || b.over || b.pending) return false;
  const chains = b.hand.filter(x => x.c === 'chain-link').length, front = b.heroes.findIndex(alive);
  if (chains) lose(b, 'hero', front, 2 * chains, 'chain');
  if (has(b, 'train')) { const L = liveFoes(b); if (L.length) strike(b, null, pick(b, L), 4, null); }
  for (const c of b.hand) if (!getCard(c.c).fades) b.discard.push(c);
  b.hand = []; b.heroes.forEach(fade); check(b); if (b.over) return true;
  b.phase = 'foe'; ev(b, 'foeturn'); foeTurn(b); if (!b.over) { check(b); if (!b.over) { plan(b); beginTurn(b); } } return true;
}

/* ---------- playing cards ---------- */
const mem = (b, c) => c.hero in HEROES && !alive(b.heroes[heroIdx(b, c.hero)]);
export function owner(b, c, i) { // whose hand plays it: allies and memories use the chosen or first hero that can pay
  if (c.hero in HEROES && !mem(b, c)) return heroIdx(b, c.hero);
  if (i != null && alive(b.heroes[i])) return i;
  const L = b.heroes.map((h, k) => k).filter(k => alive(b.heroes[k])); return L.sort((x, y) => b.heroes[y].candles - b.heroes[x].candles)[0];
}
export const costOf = (b, c) => (mem(b, c) ? 0 : c.cost);
// Who pays: the hero first, then the neighbour with more to spare. Returns null when it cannot be paid.
export function payment(b, card, i) {
  const c = getCard(card.c), me = owner(b, c, i); if (me == null) return null;
  let need = costOf(b, c); const own = Math.min(need, b.heroes[me].candles); need -= own; const lend = [];
  for (const k of [me - 1, me + 1].filter(k => alive(b.heroes[k])).sort((x, y) => b.heroes[y].candles - b.heroes[x].candles)) { const t = Math.min(need, b.heroes[k].candles); if (t) { lend.push([k, t]); need -= t; } }
  return need ? null : { me, own, lend };
}
export function canPlay(b, card) { return b.phase === 'player' && !b.over && !b.pending && !getCard(card.c).unplayable && !!payment(b, card); }

export function play(b, uid, { foe = null, hero = null } = {}) {
  const at = b.hand.findIndex(c => c.uid === uid); if (at < 0) return false;
  const card = b.hand[at], c = getCard(card.c); if (!canPlay(b, card)) return false;
  const p = payment(b, card), me = p.me, H = b.heroes[me], wasMem = mem(b, c);
  H.candles -= p.own; b.hand.splice(at, 1); ev(b, 'play', { card: c.id, hero: me, uid });
  for (const [k, n] of p.lend) { b.heroes[k].candles -= n; b.stats.lends++; ev(b, 'lend', { from: k, to: me, n }); addBond(b, k, me, n + (H.id === 'aaren' || b.heroes[k].id === 'aaren' ? 1 : 0)); }
  const who = c.hero in HEROES ? c.hero : null;
  if (who && b.lastHero && b.lastHero !== who) { const o = heroIdx(b, b.lastHero); if (Math.abs(o - me) === 1 && !wasMem) addBond(b, o, me, 1); }
  const ctx = { me, foe, hero, lent: p.lend.length > 0, eclipsed: false, card: c };
  if (b.foreseen === uid) { lose(b, 'hero', me, 3, 'foreseen'); ev(b, 'rule', { text: 'Foreseen.' }); }
  if (b.named && b.named.id === who && b.named.left) { b.named.left--; const n = b.foes.findIndex(x => alive(x) && x.id === 'nexus'); if (n >= 0) addSt(b, 'foe', n, 'might', 1); }
  run(b, c.fx, ctx);
  if (b.law && !b.over) judge(b, c, ctx, who);
  b.played++; if (who) b.lastHero = who;
  if (c.burn || wasMem) burnCard(b); else if (!c.fades) b.discard.push(card);
  if (b.played % 3 === 0 && b.heroes.some(h => h.id === 'argo' && alive(h))) drawCards(b, 1);
  check(b); return true;
}
function burnCard(b) { b.burned++; ev(b, 'burn'); if (has(b, 'pigment')) { const w = weak(b); if (w >= 0) gainGuard(b, w, 3); } }
function judge(b, c, ctx, who) {
  if (!b.foes.some(f => alive(f) && f.id === 'architect')) return;
  const fx = c.fx.flatMap(f => (f.op === 'when' ? f.then : [f]));
  const broke = { voice: who && who === b.lastHero, five: b.played >= 4, sun: fx.some(f => f.l === 'sun'), moon: fx.some(f => f.l === 'moon'), lend: ctx.lent }[b.law];
  if (broke) { ev(b, 'judge', { hero: ctx.me }); lose(b, 'hero', ctx.me, Math.round(5 * b.lv.dmg), 'judged'); }
}
export function step(b, i) { // swap heroes i and i+1
  if (b.phase !== 'player' || b.over || b.pending || b.steps >= (has(b, 'mirror') ? 2 : 1) || i < 0 || i > 1) return false;
  b.steps++; swapAt(b, i); if (has(b, 'brooch') && b.steps === 1) { if (alive(b.heroes[i])) gainGuard(b, i, 3); if (alive(b.heroes[i + 1])) gainGuard(b, i + 1, 3); } return true;
}
function swapAt(b, i) { [b.heroes[i], b.heroes[i + 1]] = [b.heroes[i + 1], b.heroes[i]]; ev(b, 'step', { i }); }
export function pairs(b) {
  return [0, 1].map(i => { const [x, y] = [b.heroes[i], b.heroes[i + 1]], key = pairKey(x.id, y.id); return { i, key, n: b.bond[key] || 0, ok: alive(x) && alive(y), duet: DUETS[key] }; });
}
export function duet(b, i) {
  const p = pairs(b)[i]; if (b.phase !== 'player' || b.over || b.pending || !p.ok || p.n < bondNeed(b)) return false;
  b.bond[p.key] = p.n - bondNeed(b); b.duets++; b.stats.duets++; ev(b, 'duet', { i, key: p.key });
  run(b, p.duet[2], { me: i, lent: false, card: { hero: null } });
  if (b.heroes.some(h => h.id === 'ruehnar' && alive(h))) drawCards(b, 2);
  const m = b.foes.find(f => alive(f) && f.id === 'masterpiece'); if (m && m.x.hands > 0) { m.x.hands = Math.max(0, m.x.hands - 2); ev(b, 'hands', { n: m.x.hands }); }
  check(b); return true;
}
function addBond(b, i, k, n) {
  if (!alive(b.heroes[i]) || !alive(b.heroes[k])) return;
  const key = pairKey(b.heroes[i].id, b.heroes[k].id), was = b.bond[key] || 0; b.bond[key] = Math.min(8, was + n); ev(b, 'bond', { i: Math.min(i, k), n: b.bond[key], full: was < bondNeed(b) && b.bond[key] >= bondNeed(b) });
}

/* ---------- effects ---------- */
const liveFoes = b => [0, 1, 2].filter(i => alive(b.foes[i]));
export function across(b, lane) { const L = liveFoes(b); return L.length ? L.sort((x, y) => Math.abs(x - lane) - Math.abs(y - lane) || b.foes[x].hp - b.foes[y].hp)[0] : -1; }
const weak = b => { let w = -1; b.heroes.forEach((h, i) => { if (alive(h) && (w < 0 || h.hp / h.max < b.heroes[w].hp / b.heroes[w].max)) w = i; }); return w; };
function foesFor(b, to, ctx) {
  const L = liveFoes(b); if (!L.length) return [];
  if (to === 'all' || to === 'foes') return L; if (to === 'rand') return [pick(b, L)];
  if (to === 'front') return [L.sort((x, y) => b.foes[y].hp - b.foes[x].hp)[0]];
  if (to === 'any') return [alive(b.foes[ctx.foe]) ? ctx.foe : across(b, ctx.me)]; return [across(b, ctx.me)];
}
function heroesFor(b, to, ctx) {
  const L = [0, 1, 2].filter(i => alive(b.heroes[i]));
  if (to === 'allies') return L; if (to === 'near') return L.filter(i => Math.abs(i - ctx.me) === 1); if (to === 'weak') return [weak(b)].filter(i => i >= 0);
  if (to === 'ally') return [alive(b.heroes[ctx.hero]) ? ctx.hero : ctx.me]; return [ctx.me];
}
const FOETO = ['across', 'any', 'all', 'foes', 'rand', 'front'];
function perCount(b, k, ctx, t) {
  const H = b.heroes[ctx.me];
  return { guard: H.guard, cards: b.played, memories: b.burned, missing: Math.floor((H.max - H.hp) / 3), bond: sum(b), burn: t >= 0 ? b.foes[t].st.burn || 0 : 0 }[k];
}
function run(b, fx, ctx) {
  for (const f of fx) {
    if (b.over) return;
    switch (f.op) {
      case 'hit': for (let k = 0; k < (f.x || 1); k++) for (const t of foesFor(b, f.to, ctx)) strike(b, ctx, t, f.n + (f.per ? f.per[1] * perCount(b, f.per[0], ctx, t) : 0), f.l); break;
      case 'light': for (const t of foesFor(b, f.to, ctx)) shine(b, t, f.l, ctx); break;
      case 'guard': for (const i of heroesFor(b, f.to, ctx)) gainGuard(b, i, f.n); break;
      case 'heal': for (const i of heroesFor(b, f.to, ctx)) heal(b, 'hero', i, f.n); break;
      case 'candle': for (const i of heroesFor(b, f.to, ctx)) { b.heroes[i].candles += f.n; ev(b, 'candle', { i }); } break;
      case 'draw': drawCards(b, f.n); break;
      case 'give': for (let k = 0; k < f.n && b.hand.length < 10; k++) { b.hand.push({ uid: ++b.uid, c: f.card, temp: true }); ev(b, 'draw'); } break;
      case 'bond': for (const k of [ctx.me - 1, ctx.me + 1]) if (b.heroes[k]) addBond(b, ctx.me, k, f.n); break;
      case 'pay': lose(b, 'hero', ctx.me, f.n, 'paid'); if (b.heroes[ctx.me].id === 'nadia') b.heroes[ctx.me].f.petal = 4; break;
      case 'swap': { const i = ctx.me < 2 ? ctx.me : 1; swapAt(b, i); ctx.me = ctx.me < 2 ? ctx.me + 1 : 1; break; }
      case 'st': if (FOETO.includes(f.to)) for (const t of foesFor(b, f.to, ctx)) addSt(b, 'foe', t, f.k, f.n + (f.k === 'burn' && ctx.card.hero === 'khazarath' ? 2 : 0)); else for (const i of heroesFor(b, f.to, ctx)) addSt(b, 'hero', i, f.k, f.n); break;
      case 'when': { const H = b.heroes[ctx.me]; if ({ eclipsed: ctx.eclipsed, lent: ctx.lent, cards: b.played >= 2, hurt: H.hp * 2 < H.max }[f.c]) run(b, f.then, ctx); break; }
    }
  }
}
function addSt(b, side, i, k, n) { const u = side === 'hero' ? b.heroes[i] : b.foes[i]; if (!alive(u)) return; u.st[k] = (u.st[k] || 0) + n; ev(b, 'st', { side, i, k, n }); }
function gainGuard(b, i, n, nested) {
  const h = b.heroes[i]; if (!alive(h)) return; h.guard += n; ev(b, 'guard', { side: 'hero', i, n });
  if (h.id === 'rook' && !h.f.close && !nested && b.phase === 'player') { h.f.close = true; for (const k of [i - 1, i + 1]) if (alive(b.heroes[k])) gainGuard(b, k, 3, true); }
}
function heal(b, side, i, n) { const u = side === 'hero' ? b.heroes[i] : b.foes[i]; if (!alive(u)) return; const v = Math.min(n, u.max - u.hp); u.hp += v; if (v) ev(b, 'heal', { side, i, n: v }); }
function shine(b, t, l, ctx) {
  const f = b.foes[t]; if (!l || !alive(f)) return;
  f[l] = true; ev(b, 'light', { i: t, l });
  if (f.sun && f.moon) {
    f.sun = f.moon = false; f.half = true; b.stats.eclipses++; if (ctx) ctx.eclipsed = true; ev(b, 'eclipse', { i: t });
    damageFoe(b, t, 8 + (has(b, 'lens') ? 4 : 0), true, null);
    if (b.heroes.some(h => h.id === 'dior' && alive(h))) { const w = weak(b); if (w >= 0) heal(b, 'hero', w, 4); }
  }
}
export function hitValue(b, me, t, n) { // damage before Guard, for previews and for real
  const H = me == null ? null : b.heroes[me], f = b.foes[t]; let d = n;
  if (H) { d += (H.st.might || 0) + (H.id === 'vala' && !H.f.first ? 3 : 0) + (H.f.petal || 0); if (H.st.dim > 0) d *= 0.75; }
  if (f && f.st.crack > 0) d *= 1.5; return Math.max(0, Math.floor(d));
}
function strike(b, ctx, t, n, l) {
  const f = b.foes[t]; if (!alive(f)) return; const me = ctx ? ctx.me : null, d = hitValue(b, me, t, n), H = me == null ? null : b.heroes[me];
  if (H) { H.f.first = true; H.f.petal = 0; }
  damageFoe(b, t, d, false, l || 'plain'); if (f.st.thorns > 0 && H) lose(b, 'hero', me, f.st.thorns, 'thorns');
  shine(b, t, l, ctx);
}
function damageFoe(b, t, d, pierce, kind) {
  const f = b.foes[t]; if (!alive(f)) return;
  if (f.id === 'warden' && kind) { if (f.x.wheel === kind) d = Math.floor(d / 2); f.x.kinds = f.x.kinds || {}; f.x.kinds[kind] = (f.x.kinds[kind] || 0) + 1; if (f.x.kinds[kind] === 3 && f.x.wheel !== kind) { f.x.wheel = kind; ev(b, 'rule', { text: `The wheel turns. ${kind === 'plain' ? 'Plain hits' : kind === 'sun' ? 'Sunlight' : 'Moonlight'} will do half.` }); } }
  if (f.id === 'masterpiece' && f.x.hands > 0) d = Math.ceil(d / 2);
  const g = pierce ? 0 : Math.min(f.guard, d); f.guard -= g; const n = d - g; f.hp -= n; b.stats.dmg += n; b.stats.best = Math.max(b.stats.best, n); ev(b, 'hit', { side: 'foe', i: t, n, g, kind });
  if (f.x.breath) f.x.breath.need -= n;
  if (f.hp <= 0) foeFalls(b, t);
}
function foeFalls(b, t) {
  const f = b.foes[t]; f.hp = 0;
  if (f.id === 'varys' && !f.x.back) { f.x.back = true; f.hp = Math.ceil(f.max / 2); f.st = { might: 2 }; f.guard = 0; ev(b, 'rule', { text: 'The Ashen Mark drags Varys back.' }); ev(b, 'revive', { i: t }); for (let k = 0; k < 3; k++) b.discard.push({ uid: ++b.uid, c: 'chain-link', temp: true }); return; }
  if (f.id === 'architect') { b.law = null; b.boss = 'masterpiece'; const m = makeFoe(b, 'masterpiece'); m.step = 0; m.x.hands = 8; b.foes[t] = m; m.intent = intentFor(b, m, t); ev(b, 'phase', { i: t }); return; }
  ev(b, 'die', { i: t, id: f.id });
  if (b.boss === 'luthar' && f.id !== 'luthar') b.foes.forEach((x, i) => { if (alive(x) && x.id === 'luthar') addSt(b, 'foe', i, 'might', 1); });
  if (b.boss === 'oracle') b.foes.forEach((x, i) => { if (alive(x)) addSt(b, 'foe', i, 'might', 3); });
  b.foes[t] = null;
}
function lose(b, side, i, n, why) {
  const u = side === 'hero' ? b.heroes[i] : b.foes[i]; if (!alive(u)) return; ev(b, 'hit', { side, i, n, g: 0, why });
  u.hp -= n; if (side === 'foe') { b.stats.dmg += n; if (u.hp <= 0) foeFalls(b, i); } else if (u.hp <= 0) fall(b, i);
}
function fall(b, i) { const h = b.heroes[i]; h.hp = 0; h.guard = 0; h.st = {}; h.candles = 0; ev(b, 'fall', { i }); check(b); }

/* ---------- the other side ---------- */
function plan(b) { b.foes.forEach((f, i) => { if (alive(f)) f.intent = intentFor(b, f, i); }); }
function intentFor(b, f, i) {
  const d = FOES[f.id], acts = d.acts[f.step % d.acts.length]; f.step++;
  if (f.id === 'hermit') { if (f.x.breath) f.x.breath.left--; else if (f.step % 4 === 3) { f.x.breath = { left: 3, need: Math.round(60 * b.lv.hp) }; ev(b, 'rule', { text: 'The Hermit begins to breathe in.' }); } }
  return acts.map(a => ({ ...a, lanes: a.lane ? aim(b, a.lane, i) : undefined }));
}
function aim(b, lane, i) {
  const L = [0, 1, 2].filter(k => alive(b.heroes[k])); if (lane === 'all') return [0, 1, 2]; if (!L.length) return [i];
  if (lane === 'weak') return [weak(b)]; if (lane === 'strong') return [L.sort((x, y) => b.heroes[y].hp - b.heroes[x].hp)[0]]; if (lane === 'rand') return [pick(b, L)]; return [i];
}
export function foeDamage(b, f, a, i) {
  let d = a.n * b.lv.dmg * (FOES[f.id].boss || FOES[f.id].sister ? 1 : 1 + b.day * 0.09) + (f.st.might || 0); if (f.st.dim > 0) d *= 0.75; if (f.half) d *= 0.5; const h = b.heroes[i]; if (h && h.st.crack > 0) d *= 1.5; return Math.max(0, Math.round(d));
}
export function landing(b, lanes) { // where an attack truly lands: marked hero first, then the lane, then the nearest standing
  const L = [0, 1, 2].filter(k => alive(b.heroes[k])); if (!L.length) return []; if (lanes.length === 3) return L;
  const t = L.find(k => b.heroes[k].st.taunt > 0); if (t != null) return [t]; return [L.sort((x, y) => Math.abs(x - lanes[0]) - Math.abs(y - lanes[0]))[0]];
}
function foeTurn(b) {
  for (let i = 0; i < 3; i++) {
    const f = b.foes[i]; if (!alive(f)) continue; f.guard = 0; tick(b, 'foe', i); if (b.foes[i] !== f || !alive(f) || b.over) continue;
    if (f.x.breath && f.x.breath.need <= 0) { f.x.breath = null; ev(b, 'rule', { text: 'The breath breaks.' }); addSt(b, 'foe', i, 'crack', 2); }
    else if (f.x.breath && f.x.breath.left <= 1) { f.x.breath = null; ev(b, 'breath'); for (let k = 0; k < 3; k++) if (alive(b.heroes[k])) lose(b, 'hero', k, Math.round(22 * b.lv.dmg), 'breath'); }
    if (f.id === 'masterpiece') { if (f.x.hands > 0) { f.x.hands--; ev(b, 'hands', { n: f.x.hands }); } addSt(b, 'foe', i, 'might', 1); }
    if (b.over) return;
    if (f.st.still > 0) { ev(b, 'stilled', { i }); } else { ev(b, 'act', { i }); for (const a of f.intent || []) { act(b, f, i, a); if (b.over || !alive(f)) break; } }
    f.half = false; fade(f);
    if (f.id === 'architect' && !f.x.asked && f.hp * 2 <= f.max && !b.over) { f.x.asked = true; b.pending = 'offering'; ev(b, 'offering'); }
  }
}
function act(b, f, i, a) {
  switch (a.k) {
    case 'hit': for (let k = 0; k < a.x; k++) { for (const t of landing(b, a.lane === 'rand' ? [pick(b, [0, 1, 2])] : a.lanes)) hurt(b, f, i, t, foeDamage(b, f, a, t)); if (b.over || !alive(f)) return; } break;
    case 'guard': b.foes.forEach((x, k) => { if (alive(x) && (a.all || k === i)) { x.guard += a.n; ev(b, 'guard', { side: 'foe', i: k, n: a.n }); } }); break;
    case 'might': addSt(b, 'foe', i, 'might', a.n); break;
    case 'heal': b.foes.forEach((x, k) => { if (alive(x) && (a.all || k === i)) heal(b, 'foe', k, a.n); }); break;
    case 'st': for (const t of landing(b, a.lanes)) addSt(b, 'hero', t, a.s, a.n + (a.s === 'crack' ? 1 : 0)); break;
    case 'junk': for (let k = 0; k < a.n; k++) b.discard.push({ uid: ++b.uid, c: a.card, temp: true }); ev(b, 'junk', { i, n: a.n }); break;
    case 'snuff': for (const t of landing(b, a.lanes || [i])) { b.heroes[t].snuff = (b.heroes[t].snuff || 0) + a.n; ev(b, 'snuff', { i: t }); } break;
    case 'summon': { const s = b.foes.findIndex(x => !alive(x)); if (s >= 0) { b.foes[s] = makeFoe(b, a.id); ev(b, 'summon', { i: s }); } } break;
  }
}
function hurt(b, f, i, t, d) {
  const h = b.heroes[t], g = Math.min(h.guard, d); h.guard -= g; h.hp -= d - g; ev(b, 'hit', { side: 'hero', i: t, n: d - g, g, from: i });
  if (h.st.thorns > 0) lose(b, 'foe', i, h.st.thorns, 'thorns'); if (h.hp <= 0) fall(b, t);
}
// The Architect's Offering: 0 = life, 1 = cards, 2 = the bonds.
export function offer(b, k) {
  if (b.pending !== 'offering') return false; b.pending = null;
  if (k === 0) for (const h of b.heroes) { h.max -= 6; if (h.hp > h.max) h.hp = h.max; } else if (k === 1) { const all = shuffle(b, [...b.draw, ...b.discard]); const cut = Math.floor(all.length / 3); b.burned += cut; b.draw = all.slice(cut); b.discard = []; } else { b.bond = {}; b.foes.forEach((f, i) => alive(f) && addSt(b, 'foe', i, 'might', 2)); }
  ev(b, 'offered', { k }); return true;
}
function check(b) {
  if (b.over) return;
  if (!b.heroes.some(alive)) { b.over = 'lost'; ev(b, 'lost'); } else if (!b.foes.some(alive)) { b.over = 'won'; if (has(b, 'root')) b.heroes.forEach((h, i) => heal(b, 'hero', i, 3)); ev(b, 'won'); }
}
export const ruleText = (b, id) => FOES[id].rule[1].replace(/\{([hd]):(\d+)\}/g, (_, k, n) => Math.round(n * (k === 'h' ? b.lv.hp : b.lv.dmg)));
