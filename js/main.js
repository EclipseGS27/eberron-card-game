import { HEROES, CARDS, DUETS, RELICS, STATUS, WORDS, getCard, cardText, fxText, needsTarget, pairKey } from './cards.js';
import { FOES, DAYS, LAWS } from './foes.js';
import { STORIES } from './story.js';
import { LEVELS, play, duet, step, endTurn, offer, canPlay, payment, pairs, bondNeed, landing, foeDamage, ruleText, costOf, owner, across, startBattle } from './battle.js';
import { newRun, battleFor, settle, advance, applyStory, offerCards, stock, canImprove, living, STOPS } from './run.js';
import { best } from './bot.js';
import { portrait, cardArt, roseWindow, palette } from './art.js';
import { wake, sfx, setSound, setMood } from './audio.js';
import * as fx from './fx.js';

/* ---------- small tools ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], app = $('#app');
const TEST = new URLSearchParams(location.search).get('test'), wait = ms => new Promise(r => setTimeout(r, TEST === 'fast' ? 0 : S.fast ? ms * 0.45 : ms)), say = t => { $('#live').textContent = t; };
const KEY = 'hymn-of-the-unmade', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const S = Object.assign({ sound: true, fast: false, panes: 0, wins: 0, runs: 0, level: 1, taught: false, party: ['rook', 'vala', 'dior'], run: null, battle: null }, load());
const save = () => { try { if (B) { const e = B.ev; B.ev = []; S.battle = JSON.parse(JSON.stringify(B)); B.ev = e; } localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window: play on without saving */ } };
let B = null, node = null, sel = null, busy = false, teach = null; // battle, current stop, selected card, animating, lesson step
const I = { // little leaded icons
  sword: 'M3 21l3-3m-2-3 5 5M8 16 20 4V2h-2L6 14z', shield: 'M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z', up: 'M12 3l8 9h-5v9H9v-9H4z', heart: 'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z', chain: 'M9 12a4 4 0 0 1 4-4h4a4 4 0 0 1 0 8h-2M15 12a4 4 0 0 1-4 4H7a4 4 0 0 1 0-8h2',
  wind: 'M2 9h12a3 3 0 1 0-3-3M2 14h16a3 3 0 1 1-3 3', drop: 'M12 2c5 7 7 10 7 13a7 7 0 0 1-14 0c0-3 2-6 7-13z', swap: 'M4 8h14l-4-4M20 16H6l4 4', flame: 'M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-10z', plus: 'M12 4v16M4 12h16', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  deck: 'M5 5h11v15H5zM8 2h11v15', note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l5 6m0-6l-5 6', sound: 'M3 9h4l5-5v16l-5-5H3zM16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14', help: 'M8 9a4 4 0 1 1 5 4c-1 .5-1 1-1 2m0 4v.1', gem: 'M12 2l8 8-8 12L4 10z', menu: 'M4 6h16M4 12h16M4 18h16', hint: 'M12 3a6 6 0 0 1 3 11v3H9v-3a6 6 0 0 1 3-11zM10 21h4',
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const tip = t => `data-tip="${t.replace(/"/g, '&quot;')}"`;
const H = id => HEROES[id], hue = id => palette(id)[1];
const on = (sel_, ev, f, r = app) => $$(sel_, r).forEach(e => e.addEventListener(ev, f));
const click = (sel_, f, r = app) => on(sel_, 'click', e => { wake(); sfx('tap'); f(e.currentTarget, e); }, r);
function screen(cls, html, mood = 0) { hideTip(); app.className = cls; app.innerHTML = html; setMood(mood); scrollTo(0, 0); }

/* ---------- tooltips: hover, focus, or press and hold ---------- */
const T = $('#tip'); let hold = 0;
function showTip(el) { const t = el.dataset.tip; if (!t) return; T.textContent = ''; for (const l of t.split('\n')) { const p = document.createElement('p'), [a, ...b] = l.split(': '); if (b.length) { const s = document.createElement('b'); s.textContent = a + ' '; p.append(s, b.join(': ')); } else p.textContent = l; T.append(p); } T.hidden = false; const r = el.getBoundingClientRect(), w = T.offsetWidth, h = T.offsetHeight; let x = r.left + r.width / 2 - w / 2, y = r.top - h - 10; if (el.classList.contains('card')) { x = r.right + 12; y = r.top; if (x + w > innerWidth - 8) x = r.left - w - 12; if (x < 8) { x = 8; y = r.top - h - 10; } } if (y < 8) y = r.bottom + 10; if (y + h > innerHeight - 8) y = innerHeight - h - 8; T.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, x))}px,${Math.max(8, y)}px)`; }
function hideTip() { T.hidden = true; clearTimeout(hold); }
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = e.target.closest('[data-tip]'); hideTip(); if (t) hold = setTimeout(() => t.isConnected && showTip(t), 320); });
document.addEventListener('focusin', e => { const t = e.target.closest('[data-tip]'); if (t && t.matches(':focus-visible')) showTip(t); }); document.addEventListener('focusout', hideTip);
document.addEventListener('pointerdown', e => { hideTip(); if (e.pointerType === 'mouse') return; const t = e.target.closest('[data-tip]'); if (t) hold = setTimeout(() => showTip(t), 380); }); document.addEventListener('pointerup', () => clearTimeout(hold));

/* ---------- cards ---------- */
const wordsIn = c => { const t = cardText(c) + (c.fx.some(f => f.l) ? ' Eclipse' : ''), out = []; for (const [k, v] of Object.values(STATUS)) if (t.includes(k)) out.push(`${k}: ${v}`); for (const k of ['Guard', 'Bond', 'Eclipse']) if (t.includes(k)) out.push(`${k}: ${WORDS[k]}`); if (/Burn\./.test(t)) out.push(`Burn: ${WORDS.Burn}`); if (/Step for free/.test(t)) out.push('Step: Swap this hero with a neighbour.'); if (c.hero === 'ally') out.push('Ally: Any hero can pay for this.'); return out.join('\n'); };
function cardHTML(ref, { cost, cls = '', attrs = '', tag = 'button' } = {}) {
  const c = getCard(ref), p = palette(c.hero), n = cost ?? c.cost, w = wordsIn(c), light = c.fx.flatMap(f => f.then || [f]).map(f => f.l).filter(Boolean);
  return `<${tag} ${tag === 'button' ? 'type="button"' : ''} class="card r${c.r} ${c.up ? 'up' : ''} ${cardText(c).length + c.name.length > 92 ? 'long' : ''} ${cls}" style="--c0:${p[0]};--c1:${p[1]};--c2:${p[2]};--c3:${p[3]}" ${w ? tip(w) : ''} ${attrs} aria-label="${c.name}, ${c.unplayable ? 'cannot be played' : 'cost ' + n}. ${cardText(c)}">
    <span class="cost" aria-hidden="true">${c.unplayable ? '<i class="none"></i>' : n ? '<i></i>'.repeat(n) : '<i class="free"></i>'}</span>${light.length ? `<span class="lt">${light.includes('sun') ? '<i class="sun"></i>' : ''}${light.includes('moon') ? '<i class="moon"></i>' : ''}</span>` : ''}
    <img src="${cardArt(c.id.replace('+', ''), c.hero, c.em)}" alt="" draggable="false"><b class="nm">${c.name}</b><span class="tx">${cardText(c)}</span><em class="who">${c.hero in HEROES ? H(c.hero).short : c.hero === 'ally' ? 'Any hero' : 'Burden'}</em></${tag}>`;
}
const pane = (id, x = '') => `<span class="pane ${x}"><img src="${portrait(id)}" alt="" draggable="false"></span>`;

/* ---------- dialog ---------- */
function modal(html, cls = '') { const d = document.createElement('dialog'); d.className = cls; d.innerHTML = html; document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d && !d.dataset.stay) d.close(); }); d.addEventListener('cancel', e => { if (d.dataset.stay) e.preventDefault(); }); $$('[data-x]', d).forEach(b => b.addEventListener('click', () => { sfx('tap'); d.close(); })); d.showModal(); hideTip(); d.append(T); d.addEventListener('close', () => document.body.append(T)); return d; }
function deckModal(title, list, note = '') { modal(`<header><h2>${title}</h2><button data-x class="btn small">Close</button></header>${note ? `<p>${note}</p>` : ''}<div class="grid">${list.slice().sort().map(c => cardHTML(c, { tag: 'div' })).join('') || '<p>Nothing here yet.</p>'}</div>`, 'wide'); }
function pickCards(title, list, n, ok, { skip = true, preview = false } = {}) { // resolves to chosen indexes
  return new Promise(res => {
    const got = new Set(), d = modal(`<header><h2>${title}</h2></header><div class="grid">${list.map((c, i) => (ok(c) ? cardHTML(preview ? c + '+' : c, { attrs: `data-i="${i}"` }) : '')).join('')}</div><footer>${skip ? '<button class="btn small" data-no>Skip</button>' : ''}<button class="btn gold" data-ok disabled>Confirm</button></footer>`, 'wide'); d.dataset.stay = 1; const max = Math.min(n, $$('.card', d).length);
    if (!max) { d.close(); return res([]); } let out = [];
    $$('.card', d).forEach(e => e.addEventListener('click', () => { sfx('tap'); const i = +e.dataset.i; got.has(i) ? got.delete(i) : got.size < max ? got.add(i) : max === 1 && (got.clear(), $$('.picked', d).forEach(x => x.classList.remove('picked')), got.add(i)); $$('.card', d).forEach(x => x.classList.toggle('picked', got.has(+x.dataset.i))); $('[data-ok]', d).disabled = got.size !== max; }));
    $('[data-ok]', d).addEventListener('click', () => { out = [...got]; d.close(); }); $('[data-no]', d)?.addEventListener('click', () => d.close()); d.addEventListener('close', () => res(out));
  });
}
function helpModal() {
  modal(`<header><h2>How the Hymn goes</h2><button data-x class="btn small">Close</button></header>
  <ol class="how"><li><b>Three heroes, three panes.</b> Each hero has two candles a turn, and their cards burn their own candles.</li><li><b>Lend a candle.</b> A hero who runs short borrows from the hero beside them. That adds Bond between the two.</li><li><b>Play side by side.</b> Two neighbours’ cards played back to back add Bond too. At ${B ? bondNeed(B) : 4} Bond, the knot between them lights up: press it to play their Duet for free.</li><li><b>Sun and moon.</b> Put both on one enemy to cause an Eclipse: 8 damage through Guard, and its next attack is halved.</li><li><b>Step.</b> Once a turn, swap two neighbours. Enemies aim at panes, not people.</li><li><b>Nobody has to die for good.</b> A fallen hero’s cards become Memories, free to play once. They wake after the battle, and a Chain joins your deck as the price.</li></ol>
  <h3>Words</h3><dl class="words">${[...Object.entries(WORDS), ...Object.values(STATUS)].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  <h3>Keys</h3><p>1 to 9 and 0 choose a card. Q, W and E aim at a pane. Z and X step. C and V play a Duet. H asks the party. Space ends the turn. Escape lets go of a card.</p>`, 'wide');
}
const tools = () => `<nav class="tools"><button class="tool" data-a="help" aria-label="How to play" ${tip('How to play')}>${ic('help')}</button><button class="tool" data-a="fast" aria-pressed="${S.fast}" aria-label="Quick animations" ${tip('Quick animations')}>${ic('wind')}</button><button class="tool" data-a="sound" aria-pressed="${S.sound}" aria-label="Sound" ${tip('Sound')}>${ic(S.sound ? 'sound' : 'mute')}</button></nav>`;
function wireTools() { click('[data-a=help]', helpModal); click('[data-a=sound]', b => { S.sound = !S.sound; setSound(S.sound); save(); b.innerHTML = ic(S.sound ? 'sound' : 'mute'); b.setAttribute('aria-pressed', S.sound); }); click('[data-a=fast]', b => { S.fast = !S.fast; save(); b.setAttribute('aria-pressed', S.fast); }); }

/* ---------- title and party ---------- */
function title() {
  B = null; const r = S.run;
  document.body.style.setProperty('--day', '#7d5a2a');
  screen('title', `${tools()}<div class="rose"><img src="${roseWindow(S.panes)}" alt="A rose window with ${S.panes} of 7 panes restored"></div><div class="front"><h1><small>Hymn of the</small>Unmade</h1><p class="lede">Seven days. Three heroes who will not leave each other. One Architect who thinks people are paint.</p>
   <div class="stack">${r ? `<button class="btn gold big" data-a="go">Continue: ${DAYS[r.day].day}</button><button class="btn" data-a="new">Begin again</button>` : '<button class="btn gold big" data-a="new">Begin</button>'}<button class="btn" data-a="cast">The company</button></div><p class="fine">${S.panes ? `${S.panes} of 7 panes restored` : 'The window is broken. Each boss you defeat restores a pane.'}${S.wins ? `. Dawns seen: ${S.wins}` : ''}</p></div>`);
  wireTools(); click('[data-a=go]', resume); click('[data-a=cast]', company);
  click('[data-a=new]', () => { if (!r) return party(); const d = modal('<h2>Begin again?</h2><p>This leaves your current journey behind. Restored panes stay.</p><footer><button class="btn small" data-x>Keep going</button><button class="btn gold" data-y>Begin again</button></footer>'); $('[data-y]', d).addEventListener('click', () => { d.close(); S.run = S.battle = null; save(); party(); }); });
}
function company() {
  const keys = Object.keys(DUETS);
  modal(`<header><h2>The company</h2><button data-x class="btn small">Close</button></header><h3>Duets</h3><div class="duets">${keys.map(k => { const [a, b] = k.split('+'), d = DUETS[k]; return `<article><span class="two">${pane(a, 'mini')}${pane(b, 'mini')}</span><div><b>${d[0]}</b><em>${d[1]}</em><p>${fxText(d[2])}</p></div></article>`; }).join('')}</div><h3>Keepsakes</h3><dl class="words">${Object.values(RELICS).map(x => `<div><dt>${x[0]}</dt><dd>${x[2]}</dd></div>`).join('')}</dl>`, 'wide');
}
const locked = id => (H(id).unlock || 0) > S.panes;
function party() {
  let P = S.party.filter(id => !locked(id)), look = P[0] || 'rook'; if (P.length !== 3) P = ['rook', 'vala', 'dior'];
  const draw = () => {
    const h = H(look), i = P.indexOf(look);
    screen('party', `${tools()}<h2 class="head">Who walks in?</h2><p class="sub">Choose three. Where they stand matters: neighbours can lend candles and play Duets.</p>
    <div class="roster">${Object.keys(HEROES).map(id => `<button class="pickhero ${P.includes(id) ? 'in' : ''} ${look === id ? 'look' : ''}" data-h="${id}" ${locked(id) ? 'data-lock="1"' : ''} aria-pressed="${P.includes(id)}" style="--c1:${hue(id)}">${pane(id, locked(id) ? 'dark' : '')}<b>${locked(id) ? '???' : H(id).short}</b>${P.includes(id) ? `<i>${P.indexOf(id) + 1}</i>` : ''}</button>`).join('')}</div>
    <section class="about" style="--c1:${hue(look)}">${locked(look) ? `<div><h3>Not yet</h3><p>Restore ${h.unlock} panes of the window to meet this hero.</p></div>` : `<div><h3>${h.name}</h3><p class="role">${h.role}, ${h.hp} health</p><blockquote>“${h.line}”</blockquote><p><b>${h.passive}.</b> ${h.ptext}</p></div><div class="row">${[...h.start, ...Object.values(CARDS).filter(c => c.hero === look && c.r === 3).map(c => c.id)].map(c => cardHTML(c, { tag: 'div' })).join('')}</div>`}</section>
    <div class="line">${[0, 1].map(k => { const a = P[k], b = P[k + 1]; return a && b ? `<span ${tip(`${DUETS[pairKey(a, b)][0]}: ${fxText(DUETS[pairKey(a, b)][2])}`)}><b>${H(a).short} and ${H(b).short}:</b> ${DUETS[pairKey(a, b)][0]}</span>` : ''; }).join('')}</div>
    <div class="levels" role="radiogroup" aria-label="Difficulty">${LEVELS.map((l, k) => `<button role="radio" aria-checked="${S.level === k}" data-l="${k}"><b>${l.name}</b><small>${l.note}</small></button>`).join('')}</div>
    <footer class="bar"><button class="btn" data-a="back">Back</button><button class="btn gold big" data-a="start" ${P.length === 3 ? '' : 'disabled'}>${P.length === 3 ? 'Light the candles' : `Choose ${3 - P.length} more`}</button></footer>`);
    wireTools(); click('.pickhero', b => { const id = b.dataset.h; look = id; if (!b.dataset.lock) { if (P.includes(id)) P = P.filter(x => x !== id); else if (P.length < 3) P.push(id); else P[2] = id; } draw(); });
    click('[data-l]', b => { S.level = +b.dataset.l; draw(); }); click('[data-a=back]', title); click('[data-a=start]', () => { S.party = P; S.run = newRun({ party: P, level: S.level }); S.runs++; save(); dayCard(); });
  }; draw();
}

/* ---------- the road ---------- */
const NODE = { fight: ['Battle', 'swords', 'Shards and a card'], elite: ['Hard battle', 'claw', 'A keepsake, a better card'], boss: ['The day’s end', 'eye', 'Restores a pane'], rest: ['The Manor', 'flame', 'Heal, or improve a card'], shop: ['Omar’s stall', 'star', 'Cards, keepsakes, and parting with cards'], story: ['A moment', 'book', 'Something that happened'] };
function resume() { if (S.battle && S.run.node) { B = S.battle; B.ev = []; node = S.run.node; board(); return; } road(); }
function dayCard() { const d = DAYS[S.run.day]; document.body.style.setProperty('--day', d.hue); setMood(0); screen('daycard', `<div class="arch">${pane(d.boss)}<small>${d.day}</small><h2>${d.name}</h2><p>${d.place}</p><button class="btn gold" data-a="go">Walk on</button></div>`); sfx('bell'); click('[data-a=go]', road); }
const partyBar = r => `<div class="pbar">${r.party.map(h => `<span class="${h.gone ? 'gone' : ''}" ${tip(`${H(h.id).name}: ${H(h.id).passive}. ${H(h.id).ptext}`)}>${pane(h.id, 'mini')}<b>${H(h.id).short}</b><i class="hp"><u style="width:${(h.hp / h.max) * 100}%"></u></i><small>${h.hp}/${h.max}</small></span>`).join('')}</div>`;
const purse = (r, x = '') => `<div class="purse"><span ${tip('Shards: Spend them at Omar’s stall.')}>${ic('gem')}${r.shards}</span><button class="btn small" data-a="deck">${ic('deck')} Deck ${r.deck.length}</button>${r.relics.map(k => `<img class="relic" src="${cardArt('relic-' + k, 'ally', RELICS[k][1])}" alt="${RELICS[k][0]}" tabindex="0" ${tip(`${RELICS[k][0]}: ${RELICS[k][2]}`)}>`).join('')}${x}</div>`;
function road() {
  const r = S.run, d = DAYS[r.day]; S.battle = null; B = null; r.node = null; save(); document.body.style.setProperty('--day', d.hue);
  screen('road', `${tools()}<header class="day"><small>${d.day}</small><h2>${d.name}</h2><ol class="steps" aria-label="Stop ${r.step + 1} of ${STOPS}">${Array.from({ length: STOPS }, (_, i) => `<li class="${i < r.step ? 'done' : i === r.step ? 'now' : ''} ${i === STOPS - 1 ? 'last' : ''}"></li>`).join('')}</ol></header>
   <div class="doors n${r.options.length}">${r.options.map((o, i) => { const n = NODE[o.k], boss = o.k === 'boss'; return `<button class="door ${o.k}" data-i="${i}">${boss ? pane(d.boss) : o.foes ? `<span class="trio">${o.foes.map(f => pane(f, 'mini')).join('')}</span>` : `<img class="art" src="${cardArt('node-' + o.k, o.k === 'rest' ? 'dior' : 'ally', n[1])}" alt="">`}<b>${boss ? FOES[d.boss].name : n[0]}</b><small>${o.foes && !boss ? o.foes.map(f => FOES[f].name).join(', ') : ''}</small><em>${n[2]}</em></button>`; }).join('')}</div>${partyBar(r)}${purse(r, '<button class="btn small home" data-a="home">Leave for now</button>')}`);
  wireTools(); click('[data-a=home]', title); click('[data-a=deck]', () => deckModal('Your deck', r.deck)); click('.door', b => enter(r.options[+b.dataset.i]));
}
function next() { const r = S.run, day = r.day; advance(r); save(); if (r.done) return ending(); r.day !== day ? dayCard() : road(); }
function enter(o) {
  const r = S.run; node = r.node = o; if (o.k === 'rest') return rest(); if (o.k === 'shop') return shop(); if (o.k === 'story') return story(o);
  const go = () => { B = battleFor(r, o); save(); board(true); };
  if (o.k === 'boss') { const f = FOES[o.foes[0]]; speak(f.art, f.name, f.intro, go); } else go();
}
function speak(art, name, lines, done, btn = 'Stand together') { setMood(2); screen('speak', `${pane(art, 'huge')}<div><h2>${name}</h2>${lines.map((l, i) => `<p class="l${i}">${l}</p>`).join('')}<button class="btn gold big" data-a="go">${btn}</button></div>`); sfx('bell'); click('[data-a=go]', done); }
const shell = (r, art, ttl, text, body) => `${tools()}<section class="scene"><img class="art" src="${art}" alt=""><h2>${ttl}</h2><p class="lede">${text}</p>${body}</section>${partyBar(r)}${purse(r)}`;
const wireDeck = r => { wireTools(); click('[data-a=deck]', () => deckModal('Your deck', r.deck)); };
async function improve(r, n) { const got = await pickCards(n > 1 ? `Improve ${n} cards` : 'Improve a card', r.deck, n, canImprove, { preview: true }); for (const i of got) if (canImprove(r.deck[i])) r.deck[i] += '+'; return got.length; }
async function removeCards(r, n) { const got = await pickCards(n > 1 ? `Part with ${n} cards` : 'Part with a card', r.deck, n, () => true); r.deck = r.deck.filter((_, i) => !got.includes(i)); return got.length; }
function rest() {
  const r = S.run, L = living(r); screen('event', shell(r, cardArt('node-rest', 'dior', 'flame'), 'The Manor', 'Somebody has kept the lamps lit. The kettle is nearly too loud. For one night nothing is asking you to be brave.', `<div class="choices"><button class="btn" data-k="heal"><b>Sleep</b><small>Everyone heals ${Math.round(35)}% of their health</small></button><button class="btn" data-k="up"><b>Work by lamplight</b><small>Improve a card</small></button>${r.deck.includes('chain-link') ? '<button class="btn" data-k="chain"><b>Talk about it</b><small>Break one Chain</small></button>' : ''}</div>`));
  let working = false; wireDeck(r); click('[data-k]', async b => { if (working) return; working = true; const k = b.dataset.k; if (k === 'heal') { for (const h of L) h.hp = Math.min(h.max, h.hp + Math.ceil(h.max * 0.35)); sfx('heal'); } else if (k === 'chain') { r.deck.splice(r.deck.indexOf('chain-link'), 1); sfx('shatter'); } else if (!(await improve(r, 1))) { working = false; return; } next(); });
}
function shop(st = stock(S.run)) {
  const r = S.run;
  const draw = () => {
    screen('event shop', shell(r, cardArt('node-shop', 'ally', 'star'), 'Omar’s Stall', '“Everything here is one of a kind. Except the ones that are not. Those are cheaper.”', `<div class="goods">${st.cards.map((c, i) => `<div class="good ${c.sold ? 'sold' : ''}">${cardHTML(c.id, { attrs: `data-c="${i}" ${c.sold || c.price > r.shards ? 'disabled' : ''}` })}<span>${ic('gem')}${c.sold ? 'Sold' : c.price}</span></div>`).join('')}</div><div class="choices">${st.relics.map((x, i) => `<button class="btn rel" data-r="${i}" ${x.sold || x.price > r.shards ? 'disabled' : ''}><img class="relic" src="${cardArt('relic-' + x.id, 'ally', RELICS[x.id][1])}" alt=""><b>${RELICS[x.id][0]}</b><small>${RELICS[x.id][2]}</small><span>${ic('gem')}${x.sold ? 'Sold' : x.price}</span></button>`).join('')}<button class="btn rel" data-cut ${st.cut || st.remove > r.shards ? 'disabled' : ''}><b>Part with a card</b><small>Take it out of your deck for good</small><span>${ic('gem')}${st.cut ? 'Done' : st.remove}</span></button></div><button class="btn gold" data-a="out">Move on</button>`));
    wireDeck(r); click('[data-c]', b => { const c = st.cards[+b.dataset.c]; r.shards -= c.price; c.sold = true; r.deck.push(c.id); sfx('glass'); draw(); }); click('[data-r]', b => { const c = st.relics[+b.dataset.r]; r.shards -= c.price; c.sold = true; r.relics.push(c.id); sfx('bond'); draw(); });
    click('[data-cut]', async () => { if (await removeCards(r, 1)) { r.shards -= st.remove; r.cuts = (r.cuts || 0) + 1; st.cut = true; } draw(); }); click('[data-a=out]', next);
  }; draw();
}
function story(o) {
  const r = S.run, s = STORIES.find(x => x.id === o.id); screen('event', shell(r, cardArt('story-' + s.id, r.party[r.day % 3].id, s.art), s.title, s.text, `<div class="choices">${s.options.map((c, i) => `<button class="btn" data-i="${i}"><b>${c[0]}</b><small>${c[1]}</small></button>`).join('')}</div>`));
  wireDeck(r); click('[data-i]', async b => {
    r.seen.push(s.id); $$('[data-i]').forEach(x => (x.disabled = true)); const relics = r.relics.length, ask = applyStory(r, s.options[+b.dataset.i][2]);
    for (const q of ask) { if (q.k === 'upgrade') await improve(r, q.n); if (q.k === 'remove') await removeCards(r, q.n); if (q.k === 'card') { const L = offerCards(r, q.n), got = await pickCards('Choose a card', L, 1, () => true); if (got.length) r.deck.push(L[got[0]]); } }
    if (r.relics.length > relics) sfx('bond'); next();
  });
}
function ending() {
  const r = S.run, won = r.done === 'won', s = r.stats; if (won) { S.wins++; S.panes = 7; } S.run = S.battle = null; B = null; save(); setMood(0);
  const three = r.party.map(h => h.id);
  screen('end ' + (won ? 'won' : 'lost'), `<div class="rose"><img src="${roseWindow(S.panes)}" alt=""></div><div class="front"><h1><small>${won ? 'And then' : 'For now'}</small>${won ? 'Morning' : 'The Hush'}</h1>
   <p class="lede">${won ? `Every Hand opens. ${H(three[0]).short}, ${H(three[1]).short} and ${H(three[2]).short} stand at the edge of everything and watch a thing nobody has ever seen, which is the sun coming up here. There is a new Queen among the dead, one who knows them all by name. There is a wedding to get to. Rook has lost the speech.` : `The song stops on ${DAYS[r.day].day.toLowerCase()}, in the middle of a line. But somebody in the party was writing it down, and it can be sung again.`}</p>
   <dl class="tally"><div><dt>Battles</dt><dd>${s.battles}</dd></div><div><dt>Damage</dt><dd>${s.dmg}</dd></div><div><dt>Eclipses</dt><dd>${s.eclipses}</dd></div><div><dt>Duets</dt><dd>${s.duets}</dd></div><div><dt>Hardest hit</dt><dd>${s.best}</dd></div></dl><div class="stack"><button class="btn gold big" data-a="again">Sing it again</button><button class="btn" data-a="home">Home</button></div></div>`);
  sfx(won ? 'win' : 'fall'); click('[data-a=again]', party); click('[data-a=home]', title);
}

/* ---------- battle ---------- */
const LESSON = [
  { t: 'These are your three heroes. The small flames under each are candles: two a turn, and every card burns its own hero’s candles.', at: '.hero .candles', go: 'Go on' },
  { t: 'The enemy tells you what is coming. This says how hard it hits and who it is aimed at.', at: '.foe .intent', go: 'Go on' },
  { t: 'Choose a card, then a target. You can also drag it there. Hover an enemy first to see what the card would do.', at: '.hand', until: b => b.played > 0 },
  { t: 'Good. Now play a card from a hero standing next to the last one. Back to back like that, neighbours build Bond.', at: '.knot', until: b => Object.values(b.bond).some(n => n > 0) },
  { t: 'That is Bond. At 4, the knot becomes a Duet you can play for free. If a hero is out of candles, a neighbour lends one, and that adds Bond too.', at: '.knot', go: 'Go on' },
  { t: 'Cards marked with a sun or a moon leave that light on an enemy. Both on one enemy make an Eclipse, the strongest thing you can do early.', at: '.hand', go: 'Go on' },
  { t: 'When you are finished, end the turn. The arrows between heroes swap their places once a turn, for free.', at: '.bell', until: b => b.turn > 1 },
];
const uid = (s, i) => $(`.${s}[data-i="${i}"]`);
let V = null; // what the screen currently shows, so numbers can move one event at a time
const snap = b => ({ foe: b.foes.map(f => f && { id: f.id, hp: f.hp, max: f.max, guard: f.guard }), hero: b.heroes.map(h => ({ id: h.id, hp: h.hp, max: h.max, guard: h.guard })) });

function statusHTML(u) { return Object.entries(u.st).filter(([, n]) => n > 0).map(([k, n]) => `<span class="st ${k}" ${tip(`${STATUS[k][0]} ${n}: ${STATUS[k][1]}`)}>${STATUS[k][0]}<b>${n}</b></span>`).join(''); }
function intentHTML(b, f, i) {
  if (f.st.still > 0) return '<span class="act">Stilled</span>';
  return (f.intent || []).map(a => {
    if (a.k === 'hit') { const T_ = a.lane === 'rand' ? [] : landing(b, a.lanes), d = foeDamage(b, f, a, T_[0] ?? i), who = a.lane === 'rand' ? 'anyone' : T_.length > 1 ? 'everyone' : T_.length ? H(b.heroes[T_[0]].id).short : ''; return `<span class="act hit" ${tip(`Attack: Hits ${who} for ${d}${a.x > 1 ? `, ${a.x} times` : ''}.${f.half ? ' Halved by an Eclipse.' : ''}`)}>${ic('sword')}<b>${d}${a.x > 1 ? `×${a.x}` : ''}</b><small>${who}</small></span>`; }
    if (a.k === 'st') { const w = a.lanes.length > 1 ? 'everyone' : H(b.heroes[landing(b, a.lanes)[0]]?.id || b.heroes[0].id).short; return `<span class="act bad" ${tip(`${STATUS[a.s][0]} ${a.n} on ${w}: ${STATUS[a.s][1]}`)}>${ic('drop')}<b>${STATUS[a.s][0]} ${a.n}</b></span>`; }
    const m = { guard: ['shield', `${a.n}`, `Guard: ${a.all ? 'All enemies gain' : 'Gains'} ${a.n} Guard.`], might: ['up', `+${a.n}`, `Might: Its hits get ${a.n} stronger.`], heal: ['heart', `+${a.n}`, `Heal: ${a.all ? 'All enemies heal' : 'Heals'} ${a.n}.`], junk: ['chain', `${a.n}`, `Burden: Adds ${a.n} ${CARDS[a.card]?.name} to your discard pile.`], snuff: ['wind', 'Snuff', `Snuff: ${a.lane === 'all' ? 'Every hero has' : 'The hero across has'} 1 less candle next turn.`], summon: ['plus', 'Call', 'Call: Another beast arrives if there is room.'] }[a.k]; return `<span class="act" ${tip(m[2])}>${ic(m[0])}<b>${m[1]}</b></span>`;
  }).join('');
}
function incoming(b, i) { let n = 0; for (const f of b.foes) if (f && f.hp > 0 && !(f.st.still > 0)) for (const a of f.intent || []) if (a.k === 'hit' && a.lane !== 'rand' && landing(b, a.lanes).includes(i)) n += foeDamage(b, f, a, i) * a.x; return n; }
function ruleHTML(b) {
  const f = b.foes.find(x => x && x.hp > 0 && FOES[x.id].rule); if (!f) return ''; const d = FOES[f.id]; let x = '';
  if (b.law && f.id === 'architect') { const l = LAWS.find(y => y.id === b.law); x = `<b class="law">${l.name}.</b> ${l.text}`; } if (b.named) x = `<b class="law">Named: ${H(b.named.id).short}.</b> ${b.named.left} predicted`; if (f.x.breath) x = `<b class="law">Breathing in.</b> ${Math.max(0, f.x.breath.need)} more damage in ${f.x.breath.left} ${f.x.breath.left === 1 ? 'turn' : 'turns'}`; if (f.x.wheel) x = `<b class="law">Learned: ${{ plain: 'plain hits', sun: 'sunlight', moon: 'moonlight' }[f.x.wheel]}</b>`; if (f.x.hands != null) x = `<b class="law">Hands left: ${f.x.hands}</b>`;
  return `<div class="rule" tabindex="0" ${tip(`${d.rule[0]}: ${ruleText(b, f.id)}`)}><b>${d.rule[0]}</b><span>${x || ruleText(b, f.id)}</span></div>`;
}
const barHTML = (u, inc = 0) => { const net = Math.max(0, inc - u.guard); return `<span class="life"><i style="width:${(Math.max(0, u.hp) / u.max) * 100}%"></i>${net ? `<i class="risk" style="left:${(Math.max(0, u.hp - net) / u.max) * 100}%;width:${(Math.min(net, u.hp) / u.max) * 100}%"></i>` : ''}<b>${Math.max(0, u.hp)}<small>/${u.max}</small></b></span>`; };
function board(first) {
  document.body.style.setProperty('--day', DAYS[S.run.day].hue); V = snap(B);
  screen('battle', `<header class="top"><span class="where"><b>${DAYS[S.run.day].day}</b> <span id="turn"></span></span><span id="relics">${S.run.relics.map(k => `<img class="relic" src="${cardArt('relic-' + k, 'ally', RELICS[k][1])}" alt="${RELICS[k][0]}" tabindex="0" ${tip(`${RELICS[k][0]}: ${RELICS[k][2]}`)}>`).join('')}</span>${tools()}</header>
   <div id="rule"></div><section class="foes" id="foes" aria-label="Enemies"></section><section class="heroes" id="heroes" aria-label="Your party"></section>
   <section class="deckside"><button class="pile" data-p="draw" ${tip('Draw pile')}>${ic('deck')}<b></b></button><button class="pile" data-p="discard" ${tip('Discard pile')}>${ic('swap')}<b></b></button><button class="pile" data-a="hint" ${tip('Ask the party: Shows a strong move.')} aria-label="Ask the party for a move">${ic('hint')}</button></section><section class="hand" id="hand" aria-label="Your hand"></section><button class="bell" id="bell"><b>End turn</b><small></small></button><div id="banner" aria-hidden="true"></div>`, node.k === 'boss' ? 2 : 1);
  wireTools(); click('.pile[data-p]', b => deckModal(b.dataset.p === 'draw' ? 'Draw pile' : 'Discard pile', B[b.dataset.p].map(c => c.c), b.dataset.p === 'draw' ? 'Shown in name order, not in the order you will draw.' : '')); click('[data-a=hint]', hint); $('#bell').addEventListener('click', () => { wake(); finish(); });
  app.addEventListener('contextmenu', e => { if (sel) { e.preventDefault(); drop(); } });
  paint(); if (!S.taught && S.run.day === 0 && first) { teach = 0; lesson(); } if (first) { banner(node.k === 'boss' ? FOES[node.foes[0]].name : node.k === 'elite' ? 'Hard battle' : 'Battle'); sfx('bell'); drain(); }
}
function unitHTML(b, side, i) {
  if (side === 'foe') { const f = b.foes[i]; if (!f || f.hp <= 0) return `<div class="foe empty" data-i="${i}"></div>`; const d = FOES[f.id]; return `<button type="button" class="unit foe ${d.boss ? 'boss' : ''} ${f.sun ? 'sunlit' : ''} ${f.moon ? 'moonlit' : ''} ${f.half ? 'half' : ''}" data-i="${i}" aria-label="${d.name}, ${f.hp} of ${f.max} health, ${f.guard} guard"><span class="intent">${intentHTML(b, f, i)}</span><span class="halo"></span>${pane(d.art)}<span class="lights">${f.sun ? `<i class="sun" ${tip('Sunlit: ' + WORDS.Sunlit)}></i>` : ''}${f.moon ? `<i class="moon" ${tip('Moonlit: ' + WORDS.Moonlit)}></i>` : ''}</span><span class="plate"><b class="name">${d.name}</b>${barHTML(f)}<span class="sts">${statusHTML(f)}</span></span>${f.guard ? `<span class="gd" ${tip('Guard: ' + WORDS.Guard)}>${f.guard}</span>` : ''}</button>`; }
  const h = b.heroes[i], d = H(h.id), dead = h.hp <= 0, inc = b.phase === 'player' && !dead ? incoming(b, i) : 0;
  return `<button type="button" class="unit hero ${dead ? 'dead' : ''} ${b.lastHero === h.id ? 'lastplayed' : ''}" data-i="${i}" data-id="${h.id}" style="--c1:${hue(h.id)}" aria-label="${d.name}, ${h.hp} of ${h.max} health, ${h.candles} candles" ${tip(dead ? `${d.short} has fallen: ${WORDS.Memory}` : `${d.passive}: ${d.ptext}`)}><span class="halo"></span>${pane(h.id)}<span class="candles">${'<i></i>'.repeat(h.candles)}${h.candles < 2 && !dead ? '<i class="out"></i>'.repeat(2 - h.candles) : ''}</span><span class="plate"><b class="name">${d.short}</b>${barHTML(h, inc)}<span class="sts">${statusHTML(h)}</span></span>${h.guard ? `<span class="gd" ${tip('Guard: ' + WORDS.Guard)}>${h.guard}</span>` : ''}</button>`;
}
function knotHTML(b, p) { const n = bondNeed(b), full = p.ok && p.n >= n, used = b.steps >= (b.relics.includes('mirror') ? 2 : 1); return `<div class="knot ${full ? 'full' : ''} ${p.ok ? '' : 'cut'}"><button type="button" class="duet" data-k="${p.i}" ${full ? '' : 'aria-disabled="true"'} ${tip(`${p.duet[0]}: ${fxText(p.duet[2])}\n${p.n} of ${n} Bond`)} aria-label="Duet ${p.duet[0]}, ${p.n} of ${n} bond">${full ? `${ic('note')}<b>${p.duet[0]}</b>` : `<span class="gems">${Array.from({ length: n }, (_, k) => `<i class="${k < p.n ? 'on' : ''}"></i>`).join('')}</span>`}</button><button type="button" class="step" data-s="${p.i}" ${used ? 'disabled' : ''} aria-label="Swap these two heroes" ${tip('Step: ' + WORDS.Step)}>${ic('swap')}</button></div>`; }
function paint() {
  const b = B; if (!$('#foes')) return; V = snap(b);
  $('#turn').textContent = `Turn ${b.turn}`; $('#rule').innerHTML = ruleHTML(b); $('#foes').innerHTML = [0, 1, 2].map(i => unitHTML(b, 'foe', i)).join('');
  const K = pairs(b); $('#heroes').innerHTML = [0, 1, 2].map(i => unitHTML(b, 'hero', i) + (i < 2 ? knotHTML(b, K[i]) : '')).join('');
  $('[data-p=draw] b').textContent = b.draw.length; $('[data-p=discard] b').textContent = b.discard.length;
  const n = b.hand.length, had = new Set($$('#hand .card').map(e => +e.dataset.u)); $('#hand').style.setProperty('--g', Math.max(1, n - 1));
  $('#hand').innerHTML = b.hand.map((c, i) => { const cc = getCard(c.c), p = payment(b, c), can = canPlay(b, c), mem = cc.hero in HEROES && b.heroes.find(h => h.id === cc.hero)?.hp <= 0; return cardHTML(c.c, { cost: costOf(b, cc), cls: `${can ? 'can' : 'cant'} ${p?.lend.length ? 'lend' : ''} ${mem ? 'memory' : ''} ${b.foreseen === c.uid ? 'foreseen' : ''} ${had.has(c.uid) ? '' : 'new'}`, attrs: `data-u="${c.uid}" style2 ` }).replace('style="', `style="--i:${i - (n - 1) / 2};--k:${i};`).replace('style2', ''); }).join('');
  const left = b.hand.some(c => canPlay(b, c) && !c.c.startsWith('chain')); $('#bell').classList.toggle('ready', !left); $('#bell small').textContent = left ? 'Cards left to play' : 'Nothing left to play'; $('#bell').disabled = busy || b.phase !== 'player' || !!b.over;
  on('.unit', 'click', e => tap(e.currentTarget)); on('.unit', 'pointerenter', e => sel && preview(e.currentTarget)); on('.unit', 'pointerleave', clearPreview); on('.unit', 'focus', e => sel && preview(e.currentTarget));
  on('.duet', 'click', e => { wake(); const k = +e.currentTarget.dataset.k; act(() => duet(B, k)); }); on('.step', 'click', e => { wake(); const k = +e.currentTarget.dataset.s; act(() => step(B, k)); });
  $$('#hand .card').forEach(grab); if (sel != null) { b.hand.some(c => c.uid === sel) ? choose(sel) : (sel = null); } if (b.pending === 'offering' && !busy) offering();
}
/* choosing and aiming */
const cardOf = u => B.hand.find(c => c.uid === u), nope = el => { if (!el) return; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); };
function choose(u) {
  const c = cardOf(u), el = $(`[data-u="${u}"]`); if (!c) return;
  if (!canPlay(B, c)) { nope(el); const cc = getCard(c.c); say(cc.unplayable ? 'This card cannot be played.' : 'Not enough candles.'); note(cc.unplayable ? 'This one cannot be played' : `${cc.hero in HEROES ? H(cc.hero).short : 'Nobody'} is out of candles, and so ${cc.hero in HEROES ? 'are the neighbours' : 'is the party'}`); sel = null; app.classList.remove('aim', 'aimhero', 'aimfoe'); $$('.card.sel').forEach(x => x.classList.remove('sel')); return; }
  sel = u; $$('#hand .card').forEach(x => x.classList.toggle('sel', +x.dataset.u === u)); const t = needsTarget(getCard(c.c)), cc = getCard(c.c), ally = cc.hero === 'ally'; app.classList.add('aim'); app.classList.toggle('aimfoe', t.foe); app.classList.toggle('aimhero', !t.foe && (t.hero || ally));
  const p = payment(B, c); $$('.hero').forEach(x => x.classList.toggle('payer', p && +x.dataset.i === p.me)); $$('.hero').forEach(x => x.classList.toggle('lender', !!p?.lend.some(l => l[0] === +x.dataset.i)));
}
function drop() { sel = null; app.classList.remove('aim', 'aimfoe', 'aimhero'); $$('.sel,.payer,.lender').forEach(x => x.classList.remove('sel', 'payer', 'lender')); clearPreview(); }
let queued = null; // one more move may be made while the last is still playing out
function use(target) {
  const c = cardOf(sel); if (!c) return; const cc = getCard(c.c), t = needsTarget(cc), isFoe = target?.classList.contains('foe') && !target.classList.contains('empty'), i = target ? +target.dataset.i : null, isHero = target?.classList.contains('hero') && !target.classList.contains('dead');
  if (t.foe && !isFoe) { const L = B.foes.filter(f => f?.hp > 0); if (L.length > 1) { nope($(`[data-u="${sel}"]`)); note('Choose an enemy'); return; } }
  if (!t.foe && t.hero && !isHero) { note('Choose a hero'); return; }
  const u = sel, arg = { foe: isFoe ? i : null, hero: isHero ? i : null }; drop(); act(() => play(B, u, arg));
}
function tap(el) { wake(); if (sel == null) return; use(el); }
function preview(el) { // play it on a copy and show what would change
  clearPreview(); const c = cardOf(sel); if (!c) return; const isFoe = el.classList.contains('foe'), i = +el.dataset.i, t = needsTarget(getCard(c.c)); if (t.foe && !isFoe) return; if (!t.foe && t.hero && isFoe) return;
  const e = B.ev; B.ev = []; const x = JSON.parse(JSON.stringify(B)); B.ev = e; if (!play(x, sel, { foe: isFoe ? i : null, hero: isFoe ? null : i })) return;
  const rnd = getCard(c.c).fx.some(f => f.to === 'rand'); B.foes.forEach((f, k) => { if (!f || f.hp <= 0) return; const a = x.foes[k], gone = !a || a.uid !== f.uid, d = f.hp - (gone ? 0 : a.hp), dg = f.guard - (gone ? 0 : a.guard); if (d > 0 || dg > 0) ghost('foe', k, rnd ? '?' : gone ? 'Falls' : `−${d}`, gone && !rnd ? 'kill' : ''); });
  B.heroes.forEach((h, k) => { const a = x.heroes.find(y => y.id === h.id), d = a.hp - h.hp, g = a.guard - h.guard; if (d || g > 0) ghost('hero', k, [g > 0 ? `+${g} guard` : '', d ? (d > 0 ? `+${d}` : `−${-d}`) : ''].filter(Boolean).join(' '), d < 0 ? 'kill' : 'good'); });
}
const ghost = (s, i, t, c) => { const e = document.createElement('span'); e.className = `ghost ${c}`; e.textContent = t; uid(s, i)?.append(e); }, clearPreview = () => $$('.ghost').forEach(e => e.remove());
function grab(el) { // click to choose, or drag to a target
  el.addEventListener('pointerdown', e => {
    if (e.button || !cardOf(+el.dataset.u)) return; wake(); const u = +el.dataset.u, x0 = e.clientX, y0 = e.clientY; let drag = false, over = null; const was = sel === u;
    const mv = m => { if (!drag && Math.hypot(m.clientX - x0, m.clientY - y0) > 10) { hideTip(); if (!canPlay(B, cardOf(u))) { up(); choose(u); return; } drag = true; choose(u); el.classList.add('drag'); } if (!drag) return; el.style.setProperty('--dx', m.clientX - x0 + 'px'); el.style.setProperty('--dy', m.clientY - y0 + 'px'); const t = document.elementsFromPoint(m.clientX, m.clientY).find(q => q.closest?.('.unit'))?.closest('.unit'); if (t !== over) { over = t; $$('.over').forEach(q => q.classList.remove('over')); clearPreview(); if (t) { t.classList.add('over'); preview(t); } } };
    const up = m => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.classList.remove('drag'); el.style.removeProperty('--dx'); el.style.removeProperty('--dy'); $$('.over').forEach(q => q.classList.remove('over')); if (!m) return;
      if (drag) { el.dataset.dragged = 1; setTimeout(() => delete el.dataset.dragged, 50); if (m.type === 'pointerup' && m.clientY < $('#hand').getBoundingClientRect().top + 20) { const t = needsTarget(getCard(cardOf(u).c)); if (over || !(t.foe || t.hero)) return use(over); } drop(); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.dataset.was = was ? 1 : '';
  });
  el.addEventListener('click', () => { wake(); if (el.dataset.dragged || !cardOf(+el.dataset.u)) return; const u = +el.dataset.u; if (sel === u) { const t = needsTarget(getCard(cardOf(u).c)); if (!t.foe && !t.hero) use(null); else if (t.foe && B.foes.filter(f => f?.hp > 0).length === 1) use(null); else drop(); return; } sfx('tap'); choose(u); });
}
function note(t) { const e = document.createElement('p'); e.className = 'note'; e.textContent = t; $$('.note').forEach(x => x.remove()); app.append(e); setTimeout(() => e.remove(), 1700); }
function banner(t, c = '') { const b = $('#banner'); if (!b) return; b.className = ''; b.textContent = t; void b.offsetWidth; b.className = 'show ' + c; say(t); }
function hint() { if (busy || B.over) return; const m = best(B); if (!m) { nope($('#bell')); note('The party is ready to end the turn'); return; } if (m.k === 'play') { choose(m.uid); const t = m.foe != null ? uid('foe', m.foe) : m.hero != null ? uid('hero', m.hero) : null; if (t) { t.classList.add('over'); preview(t); setTimeout(() => t.classList.remove('over'), 1800); } note(`Try ${getCard(cardOf(m.uid).c).name}`); } else if (m.k === 'duet') { nope($(`[data-k="${m.i}"]`)); note('The Duet is ready'); } else { nope($(`[data-s="${m.i}"]`)); note(`Swap ${H(B.heroes[m.i].id).short} and ${H(B.heroes[m.i + 1].id).short}`); } }
async function act(f) { if (!B || B.over) return; if (busy) { queued = () => act(f); return; } drop(); hideTip(); if (!f()) return; await drain(); }
async function finish() { if (!B || B.over || B.pending || B.phase !== 'player') return; if (busy) { queued = finish; return; } drop(); busy = true; $('#bell').disabled = true; sfx('bell'); $('#hand').classList.add('away'); if (!endTurn(B)) { busy = false; paint(); return; } busy = false; await drain(); $('#hand')?.classList.remove('away'); }

/* ---------- playing events back ---------- */
function num(side, i, t, c) { const e = document.createElement('span'); e.className = `num ${c}`; e.textContent = t; e.style.setProperty('--x', (Math.random() * 40 - 20).toFixed(0) + 'px'); uid(side, i)?.append(e); setTimeout(() => e.remove(), 1000); }
function bar(side, i) { const u = V[side][i], el = uid(side, i); if (!u || !el) return; const l = $('.life', el); if (l) { $('i', l).style.width = (Math.max(0, u.hp) / u.max) * 100 + '%'; $('.risk', l)?.remove(); $('b', l).firstChild.textContent = Math.max(0, u.hp); } let g = $('.gd', el); if (u.guard > 0) { if (!g) { g = document.createElement('span'); g.className = 'gd'; el.append(g); } g.textContent = u.guard; } else g?.remove(); }
const kick = (el, c, ms = 380) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), ms); };
const colors = (s, i) => (s === 'hero' ? palette(V.hero[i]?.id) : ['#b9433a', '#d8a531', '#4a4270', '#e8e0cc', '#2f8f86']);
async function drain() {
  if (!B) return; busy = true; save(); const E = B.ev.splice(0); let from = null;
  for (const e of E) {
    if (!B || !$('#foes')) return; const el = e.i != null ? uid(e.side || (['fall', 'candle', 'snuff'].includes(e.t) ? 'hero' : 'foe'), e.i) : null;
    switch (e.t) {
      case 'play': { sfx('card'); $(`#hand [data-u="${e.uid}"]`)?.remove(); from = uid('hero', e.hero); kick(from, 'lunge'); await wait(90); break; }
      case 'lend': fx.beam(uid('hero', e.from), uid('hero', e.to), '#ffcf5a', 12); sfx('bond'); await wait(170); break;
      case 'hit': { const u = V[e.side][e.i]; if (!u) break; if (e.side === 'foe' && from && e.kind !== 'plain') (e.kind === 'sun' || e.kind === 'moon') && fx.sky(el, e.kind === 'sun' ? '#ffcf5a' : '#8fa8ff'); u.hp -= e.n; u.guard = Math.max(0, u.guard - e.g); bar(e.side, e.i); kick(el, e.n ? 'struck' : 'held'); num(e.side, e.i, e.n || 'Held', e.n ? (e.why || '') : 'soft'); sfx(e.n ? 'hit' : 'guard'); if (e.n) fx.shards(el, colors(e.side, e.i), Math.min(26, 5 + e.n), 160 + e.n * 8); if (e.n >= 15) kick(app, 'quake', 300); await wait(e.side === 'hero' ? 230 : 130); break; }
      case 'guard': { const u = V[e.side][e.i]; if (!u) break; u.guard += e.n; bar(e.side, e.i); num(e.side, e.i, `+${e.n}`, 'gd2'); kick(el, 'held'); sfx('guard'); await wait(70); break; }
      case 'heal': { const u = V[e.side][e.i]; if (!u) break; u.hp += e.n; bar(e.side, e.i); num(e.side, e.i, `+${e.n}`, 'good'); fx.embers(el, '#9fe6a0'); sfx('heal'); await wait(110); break; }
      case 'light': fx.sky(el, e.l === 'sun' ? '#ffcf5a' : '#8fa8ff'); el?.classList.add(e.l + 'lit'); sfx(e.l); await wait(120); break;
      case 'eclipse': el?.classList.remove('sunlit', 'moonlit'); kick(app, 'dusk', 700); fx.ring(el, '#ffe9a0', 230); fx.ring(el, '#8fa8ff', 150); num('foe', e.i, 'Eclipse', 'big'); sfx('eclipse'); await wait(430); break;
      case 'st': num(e.side, e.i, STATUS[e.k][0], ['crack', 'dim', 'burn', 'still'].includes(e.k) ? 'badst' : 'gd2'); if (e.k === 'burn') fx.embers(el, '#ff8a2a'); await wait(80); break;
      case 'duet': { const p = DUETS[e.key], [a, b] = [uid('hero', e.i), uid('hero', e.i + 1)]; banner(p[0], 'duo'); sfx('duet'); fx.beam(a, b, '#ffe9a0', 34); fx.beam(b, a, '#ff9ab0', 34); kick(a, 'lunge'); kick(b, 'lunge'); from = a; await wait(620); break; }
      case 'bond': if (e.full) { sfx('bond'); kick($$('.knot')[e.i], 'glow', 600); } $$('.gems', app)[e.i] && $$('i', $$('.knot')[e.i]).forEach((g, k) => g.classList.toggle('on', k < e.n)); break;
      case 'step': sfx('card'); [V.hero[e.i], V.hero[e.i + 1]] = [V.hero[e.i + 1], V.hero[e.i]]; { const a = uid('hero', e.i), b = uid('hero', e.i + 1), d = b.getBoundingClientRect().left - a.getBoundingClientRect().left; a.style.transform = `translateX(${d}px)`; b.style.transform = `translateX(${-d}px)`; await wait(210); a.style.transition = b.style.transition = 'none'; a.style.transform = b.style.transform = ''; const mark = document.createComment(''); a.replaceWith(mark); b.replaceWith(a); mark.replaceWith(b); a.dataset.i = e.i + 1; b.dataset.i = e.i; void a.offsetWidth; a.style.transition = b.style.transition = ''; } break;
      case 'die': kick(el, 'gone', 900); fx.shards(el, colors('foe', e.i), 60, 460); sfx('shatter'); await wait(360); if (el) el.style.visibility = 'hidden'; V.foe[e.i] = null; break;
      case 'fall': el?.classList.add('dead'); fx.shards(el, colors('hero', e.i), 50, 380); sfx('shatter'); sfx('fall'); banner(`${H(V.hero[e.i].id).short} falls`, 'dark'); await wait(700); break;
      case 'summon': case 'revive': case 'phase': if (e.t === 'phase') { fx.shards(el, colors('foe', e.i), 90, 620); sfx('shatter'); banner('The canvas tears', 'dark'); await wait(900); } { const f = B.foes[e.i]; if (f) { V.foe[e.i] = { id: f.id, hp: f.hp, max: f.max, guard: 0 }; const x = document.createElement('div'); x.innerHTML = unitHTML(B, 'foe', e.i); uid('foe', e.i)?.replaceWith(x.firstChild); kick(uid('foe', e.i), 'arrive', 600); } } await wait(300); break;
      case 'foeturn': banner('Their turn', 'dark'); await wait(520); for (const h of V.foe) if (h) h.guard = 0; break;
      case 'act': kick(el, 'strike', 420); from = null; await wait(210); break;
      case 'stilled': num('foe', e.i, 'Stilled', 'soft'); await wait(250); break;
      case 'turn': if (e.n > 1) { paintSoft(); banner(`Turn ${e.n}`); await wait(300); } break;
      case 'rule': note(e.text); say(e.text); await wait(350); break;
      case 'judge': banner('Judged', 'dark'); sfx('judge'); fx.sky(uid('hero', e.hero), '#fff3c8', 60); await wait(350); break;
      case 'breath': banner('The end of the breath', 'dark'); kick(app, 'quake', 700); sfx('eclipse'); await wait(500); break;
      case 'hands': fx.embers(uid('foe', B.foes.findIndex(f => f?.id === 'masterpiece')), '#ffe9a0', 30); await wait(150); break;
      case 'snuff': num('hero', e.i, 'Candle out', 'badst'); await wait(140); break;
      case 'junk': num('foe', e.i, 'Burden', 'badst'); await wait(140); break;
    }
  }
  busy = false; if (!B) return; if (B.over) { queued = null; await wait(450); return over(); } paint(); lesson(); save(); if (queued) { const f = queued; queued = null; f(); }
}
const paintSoft = () => { V.hero.forEach((u, i) => { u.guard = 0; bar('hero', i); }); };
function offering() {
  const d = modal(`<h2>The Offering</h2><p>“Great art requires great sacrifice,” says the Architect, kindly. “I will let you choose which.”</p><div class="choices"><button class="btn" data-o="0"><b>Our years</b><small>Every hero loses 6 max health</small></button><button class="btn" data-o="1"><b>Our memories</b><small>Burn a third of your cards for this battle</small></button><button class="btn" data-o="2"><b>What we are to each other</b><small>Lose all Bond. The Architect gains 2 Might</small></button></div>`, 'offer'); d.dataset.stay = 1; sfx('judge');
  $$('[data-o]', d).forEach(b => b.addEventListener('click', () => { d.close(); offer(B, +b.dataset.o); drain(); }));
}
function lesson() {
  $('.lesson')?.remove(); if (teach == null || !B || S.taught) return; while (LESSON[teach]?.until?.(B)) teach++; const l = LESSON[teach]; if (!l) { S.taught = true; teach = null; save(); return; } const at = $(l.at); if (!at) return;
  const e = document.createElement('aside'); e.className = 'lesson'; e.innerHTML = `<p>${l.t}</p><footer><button class="btn small" data-q>Skip lesson</button>${l.go ? `<button class="btn small gold" data-n>${l.go}</button>` : ''}</footer>`; app.append(e); const r = at.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight; let y = r.top - h - 14; if (y < 60) y = Math.min(r.bottom + 14, innerHeight - h - 12); e.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px'; e.style.top = y + 'px';
  $('[data-n]', e)?.addEventListener('click', () => { sfx('tap'); teach++; lesson(); }); $('[data-q]', e).addEventListener('click', () => { S.taught = true; teach = null; save(); e.remove(); });
}
function over() {
  const r = S.run, b = B, k = node, w = settle(r, b, k); if (teach != null) { S.taught = true; teach = null; } B = null; S.battle = null;
  if (!w) { save(); return ending(); }
  if (k.k === 'boss') S.panes = Math.max(S.panes, r.day + 1); if (w.relic) r.relics.push(w.relic);
  const claim = () => reward(w, k); r.node = null; sfx('win');
  if (k.k === 'boss') { const id = b.boss, f = FOES[id]; save(); speak(f.art, f.name, f.outro, r.day === DAYS.length - 1 ? next : claim, 'Go on'); } else { save(); claim(); }
}
function reward(w, k) {
  const r = S.run, boss = k.k === 'boss';
  screen('event reward', `${tools()}<section class="scene"><h2>${boss ? 'A pane comes back' : 'Still standing'}</h2>${boss ? `<img class="mini-rose" src="${roseWindow(S.panes)}" alt="">` : ''}<p class="lede">You find ${w.shards} shards.${w.fallen.length ? ` ${w.fallen.map(x => H(x).short).join(' and ')} ${r.mortal ? 'will not wake. That was the bargain.' : `${w.fallen.length > 1 ? 'wake' : 'wakes'} again, and the price is a Chain in your deck.`}` : ''}${boss ? ' Everyone heals half.' : ''}</p>${w.relic ? `<div class="found"><img class="relic big" src="${cardArt('relic-' + w.relic, 'ally', RELICS[w.relic][1])}" alt=""><p><b>${RELICS[w.relic][0]}</b><br>${RELICS[w.relic][2]}</p></div>` : ''}<h3>Learn one</h3><div class="row pickone">${w.cards.map(c => cardHTML(c, { attrs: `data-c="${c}"` })).join('')}</div><button class="btn" data-a="skip">Learn nothing</button></section>${partyBar(r)}${purse(r)}`);
  wireDeck(r); click('[data-c]', b => { r.deck.push(b.dataset.c); sfx('glass'); fx.shards(b, palette(getCard(b.dataset.c).hero), 20); next(); }); click('[data-a=skip]', next);
}

/* ---------- keys ---------- */
document.addEventListener('keydown', e => {
  if (!B || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || !$('#hand')) return; const k = e.key.toLowerCase();
  if (/^\d$/.test(k)) { const c = B.hand[(+k + 9) % 10]; if (c) { wake(); if (sel === c.uid) $(`[data-u="${c.uid}"]`)?.click(); else choose(c.uid); } } else if ('qwe'.includes(k) && sel != null) { const t = needsTarget(getCard(cardOf(sel).c)); use(uid(!t.foe && (t.hero || getCard(cardOf(sel).c).hero === 'ally') ? 'hero' : 'foe', 'qwe'.indexOf(k))); } else if (k === 'z' || k === 'x') act(() => step(B, k === 'z' ? 0 : 1)); else if (k === 'c' || k === 'v') act(() => duet(B, k === 'c' ? 0 : 1)); else if (k === 'h') hint(); else if (k === 'escape') drop(); else if (k === ' ' && !e.target.closest('button')) { e.preventDefault(); finish(); }
});
addEventListener('resize', () => { if (teach != null) lesson(); });
addEventListener('pagehide', save); setSound(S.sound);
$('#sky').innerHTML = '<i></i><i></i><i></i>';
title();
if (TEST !== null) window.hymn = { S, get B() { return B; }, get busy() { return busy; }, set B(v) { B = v; }, go: { road, board, dayCard, ending, party, title }, startBattle, drain, setNode: n => { node = n; S.run.node = n; } };
