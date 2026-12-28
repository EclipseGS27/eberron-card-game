// Heroes, cards, duets and relics. Everything here is plain data: rules text is written from `fx`, never by hand.

const hit = (n, to = 'across', x = {}) => ({ op: 'hit', n, to, ...x });
const sun = (n, to = 'across', x = {}) => hit(n, to, { l: 'sun', ...x });
const moon = (n, to = 'across', x = {}) => hit(n, to, { l: 'moon', ...x });
const guard = (n, to = 'self', x = {}) => ({ op: 'guard', n, to, ...x });
const heal = (n, to = 'self') => ({ op: 'heal', n, to });
const draw = n => ({ op: 'draw', n });
const candle = (n, to = 'self') => ({ op: 'candle', n, to });
const st = (k, n, to) => ({ op: 'st', k, n, to });
const bond = n => ({ op: 'bond', n });
const pay = n => ({ op: 'pay', n });
const light = (l, to) => ({ op: 'light', l, to });
const when = (c, ...then) => ({ op: 'when', c, then });
const give = (card, n = 1) => ({ op: 'give', card, n });
const swap = { op: 'swap' }, burnSelf = true;

export const HEROES = {
  rook: { name: 'Rook Moonbreaker', short: 'Rook', role: 'Changeling paladin', hp: 40, passive: 'Stand Close', ptext: 'The first time Rook gains Guard each turn, the heroes beside them gain 3.', line: 'Everyone stay behind me.', start: ['rook-hold'] },
  vala: { name: 'Vala Sarora', short: 'Vala', role: 'Gloom ranger', hp: 32, passive: 'First Arrow', ptext: 'Vala’s first hit each turn deals 3 more.', line: 'I already have the shot.', start: ['vala-moonshaft'] },
  dior: { name: 'Dior Lumaria', short: 'Dior', role: 'Twilight cleric', hp: 30, passive: 'Dusk Between', ptext: 'When an Eclipse happens, the most hurt hero heals 4.', line: 'Breathe. The dark is only half of it.', start: ['dior-candlelight'] },
  aaren: { name: 'Aaren Calder', short: 'Aaren', role: 'War weaver', hp: 30, passive: 'Loose Thread', ptext: 'Lending a candle to or from Aaren adds 1 more Bond.', line: 'Hold still. I am sewing you to the plan.', start: ['aaren-stitch'] },
  argo: { name: 'Argo', short: 'Argo', role: 'Starjelly painter', hp: 28, passive: 'Wet Paint', ptext: 'Every third card you play in a turn draws 1.', line: 'I once painted a whole world. It did not go well.', start: ['argo-splash'] },
  ruehnar: { name: 'Ruehnar Yon’Dalar', short: 'Rue', role: 'Elf bard of the ledger', hp: 28, passive: 'Write It Down', ptext: 'When a Duet plays, draw 2.', line: 'This is going in the journal.', start: ['ruehnar-verse'] },
  nadia: { name: 'Nadia Velarosa', short: 'Nadia', role: 'Hornkin blood sorcerer', hp: 32, passive: 'Red Petals', ptext: 'After Nadia pays health, their next hit deals 4 more.', line: 'It only hurts if you count.', start: ['nadia-thorn'], unlock: 2 },
  khazarath: { name: 'Khazarath', short: 'Khaz', role: 'Gold dragon in borrowed skin', hp: 34, passive: 'Old Fire', ptext: 'Burning you apply is 2 stronger.', line: 'I was being polite until now.', start: ['khazarath-ember'], unlock: 4 },
};

const C = {};
// r: 0 starter, 1 common, 2 rare, 3 mythic
const add = (hero, list) => { for (const [id, name, cost, r, em, fx, x = {}] of list) C[hero + '-' + id] = { id: hero + '-' + id, hero, name, cost, r, em, fx, ...x }; };

const BASIC = { rook: ['Shield Bash', 'Raise Shield'], vala: ['Loose', 'Take Cover'], dior: ['Censer Swing', 'Dusk Veil'], aaren: ['Bolt Driver', 'Patch Up'], argo: ['Paint Blob', 'Goo Wall'], ruehnar: ['Rapier Wit', 'Side Step'], nadia: ['Blood Dart', 'Petal Shroud'], khazarath: ['Bladesong', 'Gold Scales'] };
for (const h in BASIC) add(h, [
  ['strike', BASIC[h][0], 1, 0, { rook: 'sword', vala: 'arrows', ruehnar: 'swords', khazarath: 'claw', nadia: 'drop', argo: 'blob', aaren: 'gear', dior: 'flame' }[h], [hit(6)]],
  ['ward', BASIC[h][1], 1, 0, { vala: 'door', argo: 'blob', nadia: 'rose', dior: 'moon', aaren: 'thread', ruehnar: 'wing', khazarath: 'dragon' }[h] || 'shield', [guard(5, 'ally')]],
]);

add('rook', [
  ['hold', 'Hold the Line', 1, 0, 'shield', [guard(4, 'near')]],
  ['vow', 'Silver Vow', 1, 1, 'sword', [sun(7), guard(3)]],
  ['faces', 'Borrowed Faces', 0, 1, 'mask', [swap, guard(4)]],
  ['smite', 'Moonbreaker', 2, 1, 'sun', [sun(14), when('eclipsed', candle(1))]],
  ['oath', 'Oath of the Wall', 1, 1, 'hand', [guard(9, 'ally'), st('thorns', 2, 'ally')]],
  ['wormrider', 'Take the Reins', 1, 1, 'train', [hit(5, 'all'), when('lent', hit(5, 'all'))]],
  ['exchange', 'Take Me Instead', 1, 2, 'chain', [guard(12), st('taunt', 1, 'self'), draw(1)]],
  ['weight', 'Weight of the Shield', 1, 2, 'shield', [hit(0, 'across', { per: ['guard', 1] })]],
  ['lay', 'Laying of Hands', 2, 2, 'hands', [heal(9, 'ally'), st('regrow', 2, 'ally')], { burn: burnSelf }],
  ['wedding', 'Two Rings', 2, 3, 'star', [guard(8, 'allies'), bond(2)], { burn: burnSelf }],
]);
add('vala', [
  ['moonshaft', 'Moonlit Shaft', 1, 0, 'moon', [moon(6, 'any')]],
  ['pierce', 'Threaded Shot', 1, 1, 'arrows', [hit(4, 'any', { x: 2 })]],
  ['mark', 'Hunter’s Mark', 0, 1, 'eye', [st('crack', 2, 'any')]],
  ['volley', 'Gloom Volley', 2, 1, 'arrows', [moon(7, 'all')]],
  ['roots', 'Roots Remember', 1, 1, 'door', [guard(6), st('dim', 1, 'across')]],
  ['step', 'Between Trees', 0, 1, 'wing', [swap, draw(1)]],
  ['tied', 'Tied Hands', 1, 2, 'thread', [hit(6, 'any'), bond(1), when('lent', draw(1))]],
  ['patience', 'Held Breath', 1, 2, 'clock', [st('might', 2, 'self'), guard(4)]],
  ['mora', 'Call to Mora', 2, 2, 'star', [moon(9, 'any'), heal(5, 'weak')]],
  ['drop', 'Shot in the Dark', 2, 3, 'bow', [moon(10, 'any'), when('eclipsed', hit(16, 'any'))]],
]);
add('dior', [
  ['candlelight', 'Candle and Shade', 1, 0, 'flame', [heal(4, 'ally'), light('sun', 'across')]],
  ['vigil', 'Long Vigil', 1, 1, 'moon', [moon(4), guard(4, 'weak')]],
  ['dawnbolt', 'Guiding Dawn', 1, 1, 'sun', [sun(8, 'any')]],
  ['seal', 'Close the Rift', 1, 1, 'door', [st('dim', 2, 'any'), guard(4)]],
  ['shadow', 'My Shadow Speaks', 1, 1, 'mask', [light('moon', 'all'), draw(1)]],
  ['temper', 'The Air Heats', 1, 1, 'flame', [st('burn', 4, 'any'), when('hurt', st('burn', 4, 'any'))]],
  ['embrace', 'Embrace the Burning', 1, 2, 'hands', [pay(3), heal(8, 'ally'), st('burn', 3, 'across')]],
  ['twilight', 'Twilight Sanctuary', 2, 2, 'eclipse', [guard(6, 'allies'), st('regrow', 2, 'allies')]],
  ['both', 'Neither Light nor Dark', 2, 2, 'eclipse', [sun(6, 'any'), moon(6, 'any')]],
  ['undying', 'Too Late to Die', 2, 3, 'clock', [heal(6, 'allies'), st('thorns', 3, 'self')], { burn: burnSelf }],
]);
add('aaren', [
  ['stitch', 'Running Stitch', 1, 0, 'thread', [guard(3, 'near'), bond(1)]],
  ['spark', 'Spare Candle', 0, 1, 'flame', [candle(1, 'ally')], { burn: burnSelf }],
  ['cannon', 'Force Cannon', 1, 1, 'gear', [hit(9)]],
  ['tapestry', 'The Tapestry', 1, 1, 'thread', [guard(4, 'allies')]],
  ['kess', 'Kess Takes Over', 1, 1, 'mask', [moon(5, 'any'), st('dim', 1, 'any')]],
  ['trust', 'Trust Fall', 1, 1, 'hand', [draw(2), when('lent', candle(1))]],
  ['forge', 'Field Forge', 1, 2, 'gear', [st('might', 2, 'ally')]],
  ['turret', 'Little Turret', 2, 2, 'gear', [hit(4, 'rand', { x: 4 })]],
  ['recall', 'Pull the Thread', 1, 2, 'thread', [swap, guard(5, 'near'), draw(1)]],
  ['masterwork', 'Masterwork', 2, 3, 'star', [candle(1, 'allies'), draw(2)], { burn: burnSelf }],
]);
add('argo', [
  ['splash', 'Splash of Sun', 1, 0, 'brush', [sun(4, 'all')]],
  ['nightwash', 'Night Wash', 1, 1, 'brush', [moon(4, 'all')]],
  ['doodle', 'Quick Sketch', 0, 1, 'brush', [draw(1), hit(2, 'rand')]],
  ['ooze', 'Slip Through', 1, 1, 'blob', [guard(7), swap]],
  ['bolt', 'Scribble Bolt', 1, 1, 'book', [hit(5, 'any'), when('cards', draw(1))]],
  ['fresco', 'Unfinished Fresco', 1, 1, 'brush', [hit(3, 'any', { per: ['cards', 2] })]],
  ['engulf', 'Engulf', 2, 2, 'blob', [hit(10), st('still', 1, 'across')]],
  ['home', 'What Was Home', 2, 2, 'star', [pay(4), sun(12, 'all')]],
  ['copy', 'Second Draft', 0, 2, 'book', [give('argo-doodle', 2)], { burn: burnSelf }],
  ['world', 'Paint a World', 2, 3, 'eclipse', [light('sun', 'all'), moon(8, 'all')], { burn: burnSelf }],
]);
add('ruehnar', [
  ['verse', 'Opening Verse', 1, 0, 'note', [draw(1), bond(1)]],
  ['chorus', 'Chorus', 1, 1, 'note', [st('might', 1, 'allies')], { burn: burnSelf }],
  ['curse', 'Cutting Remark', 1, 1, 'mask', [st('crack', 1, 'any'), hit(4, 'any')]],
  ['griffon', 'Griffon Dive', 1, 1, 'wing', [hit(8, 'any')]],
  ['ledger', 'Read It Back', 1, 1, 'book', [guard(4, 'weak'), draw(1)]],
  ['hexblade', 'Hexblade', 1, 1, 'swords', [moon(4, 'across', { x: 2 })]],
  ['encore', 'Encore', 1, 2, 'note', [bond(2)]],
  ['ballad', 'Ballad for the Fallen', 1, 2, 'rose', [hit(4, 'any', { per: ['memories', 2] })]],
  ['ring', 'Ring of Ardas', 2, 2, 'star', [heal(6, 'allies')], { burn: burnSelf }],
  ['hymn', 'Hymn of Us', 2, 3, 'heart', [hit(6, 'all', { per: ['bond', 2] })]],
]);
add('nadia', [
  ['thorn', 'Thorn', 1, 0, 'rose', [pay(2), hit(8, 'any')]],
  ['bloom', 'Blood Bloom', 1, 1, 'rose', [pay(3), hit(7, 'all')]],
  ['drain', 'Drink Deep', 1, 1, 'drop', [moon(6), heal(4)]],
  ['crown', 'Crown of Briars', 1, 1, 'rose', [st('thorns', 4, 'self'), guard(5)]],
  ['pulse', 'Quickened Pulse', 0, 1, 'heart', [pay(3), candle(1), draw(1)]],
  ['petals', 'Scatter Petals', 1, 1, 'rose', [hit(3, 'rand', { x: 3 })]],
  ['pact', 'Red Pact', 1, 2, 'hands', [pay(4), st('might', 3, 'self')]],
  ['wound', 'Open Wound', 2, 2, 'drop', [hit(8, 'any', { per: ['missing', 1] })]],
  ['vein', 'Shared Vein', 1, 2, 'heart', [pay(4), heal(7, 'near')]],
  ['queen', 'Queen in Waiting', 2, 3, 'rose', [moon(14, 'any'), heal(7), st('crack', 2, 'any')], { burn: burnSelf }],
]);
add('khazarath', [
  ['ember', 'Ember Breath', 1, 0, 'flame', [st('burn', 2, 'foes')]],
  ['arc', 'Singing Arc', 1, 1, 'swords', [sun(4, 'across', { x: 2 })]],
  ['cinder', 'Cinder Cut', 1, 1, 'claw', [hit(5), st('burn', 3, 'across')]],
  ['wings', 'Beneath the Wings', 1, 1, 'wing', [guard(5, 'near'), guard(3)]],
  ['stoke', 'Stoke', 1, 1, 'flame', [hit(3, 'any', { per: ['burn', 2] })]],
  ['pride', 'Gold Pride', 1, 1, 'dragon', [st('might', 1, 'self'), guard(5)]],
  ['mask', 'Drop the Disguise', 2, 2, 'mask', [st('might', 3, 'self'), st('thorns', 3, 'self')], { burn: burnSelf }],
  ['molten', 'Molten Heart', 1, 2, 'heart', [candle(1), st('burn', 3, 'any')]],
  ['sibling', 'For the Queen’s Brother', 2, 2, 'dragon', [sun(12), guard(8, 'weak')]],
  ['kingfire', 'King’s Fire', 2, 3, 'dragon', [hit(10, 'all'), st('burn', 4, 'foes')]],
]);
// Allies belong to nobody: any hero can pay for them.
add('ally', [
  ['samphire', 'Samphire’s Charge', 1, 1, 'claw', [hit(11, 'any')]],
  ['nulne', 'Nulne Rewinds', 1, 2, 'clock', [draw(3)], { burn: burnSelf }],
  ['anton', 'Anton’s Last Cigarette', 0, 1, 'flame', [hit(5, 'any'), st('dim', 1, 'any')]],
  ['nikita', 'Nikita’s Gadget', 1, 1, 'gear', [guard(6, 'allies')], { burn: burnSelf }],
  ['mora', 'Mora’s Constellation', 1, 1, 'star', [moon(3, 'all'), heal(3, 'allies')]],
  ['boblin', 'Boblin Helps', 0, 1, 'hand', [guard(4, 'weak'), draw(1)], { burn: burnSelf }],
  ['oracle', 'Drop a Train on Her', 2, 3, 'train', [hit(30, 'any')], { burn: burnSelf }],
  ['luthar', 'Luthar, Reconciled', 1, 2, 'wing', [sun(5, 'all'), bond(1)]],
]);
add('chain', [
  ['link', 'Chain', 1, 0, 'chain', [], { burn: burnSelf, junk: 'If held at the end of your turn, the front hero loses 2 health.' }],
  ['sorrow', 'Sorrow', 1, 0, 'drop', [], { burn: burnSelf, junk: 'Pay for it to let it go.' }],
  ['static', 'Static', 0, 0, 'eye', [], { junk: 'It cannot be played. It fades at the end of the turn.', unplayable: true, fades: true }],
]);
export const CARDS = C;

export const DUETS = {
  'rook+vala': ['Shield and String', 'Vala fires from behind Rook’s shield.', [guard(8, 'allies'), hit(12, 'front')]],
  'dior+rook': ['Dawn Watch', 'Two vigils, one long night.', [heal(6, 'allies'), sun(8, 'all')]],
  'aaren+rook': ['Earned Trust', 'It took a worm, a forest and most of a year.', [guard(12, 'allies'), candle(1, 'allies')]],
  'argo+rook': ['Portrait of a Shield', 'Argo paints the shield. The shield agrees.', [guard(10, 'allies'), hit(8, 'all')]],
  'rook+ruehnar': ['Marching Song', 'Nobody walks alone in four-four time.', [st('might', 2, 'allies'), guard(6, 'allies')]],
  'nadia+rook': ['Blood and Silver', 'What Nadia spends, Rook guards.', [hit(20, 'front'), heal(8, 'weak')]],
  'khazarath+rook': ['Oath of Gold', 'A knight and a dragon, on the same side for once.', [sun(14, 'all')]],
  'dior+vala': ['Last Light in the Wood', 'An arrow loosed exactly at dusk.', [light('sun', 'all'), moon(8, 'all')]],
  'aaren+vala': ['Threaded Arrow', 'Every arrow comes back on its string.', [hit(5, 'rand', { x: 5 }), draw(1)]],
  'argo+vala': ['Tied Hands', 'They tied their hands together so neither could fall.', [hit(14, 'front'), guard(8, 'allies'), draw(1)]],
  'ruehnar+vala': ['Campfire Story', 'Vala does not laugh. Vala almost laughs.', [heal(5, 'allies'), draw(3)]],
  'nadia+vala': ['Briar Hunt', 'The forest closes behind the prey.', [st('crack', 2, 'foes'), hit(7, 'all')]],
  'khazarath+vala': ['Fire on the Canopy', 'A hundred arrows, all of them lit.', [st('burn', 5, 'foes'), hit(5, 'all')]],
  'aaren+dior': ['Mended Seam', 'One closes the rift. One sews it shut.', [heal(8, 'allies'), st('dim', 2, 'foes')]],
  'argo+dior': ['Colour of Dusk', 'Argo finally finds the right purple.', [light('moon', 'all'), sun(9, 'all')]],
  'dior+ruehnar': ['Evensong', 'Sung quietly, for whoever is still awake.', [heal(7, 'allies'), st('regrow', 2, 'allies')]],
  'dior+nadia': ['Rose Window', 'Light through red glass.', [sun(10, 'all'), heal(4, 'allies')]],
  'dior+khazarath': ['The Long Goodnight', 'Two people who will outlive everyone, dancing.', [light('moon', 'all'), sun(6, 'all'), st('burn', 3, 'foes')]],
  'aaren+argo': ['Living Diagram', 'The blueprint gets up and walks.', [draw(3), candle(1, 'allies')]],
  'aaren+ruehnar': ['Songline', 'Aaren strings the harp. It holds.', [st('might', 1, 'allies'), draw(2), guard(5, 'allies')]],
  'aaren+nadia': ['Red Stitching', 'It is not that kind of thread. It works anyway.', [hit(16, 'front'), guard(8, 'allies')]],
  'aaren+khazarath': ['Dragonforge', 'No furnace has ever been this smug.', [st('might', 2, 'allies'), st('burn', 4, 'foes')]],
  'argo+ruehnar': ['Illustrated Edition', 'The journal gets pictures.', [draw(4), hit(5, 'all')]],
  'argo+nadia': ['Red on White', 'Nadia lends the colour.', [hit(12, 'all')]],
  'argo+khazarath': ['Gilding', 'Argo asks for one scale. Just one.', [guard(8, 'allies'), st('burn', 4, 'foes'), light('sun', 'all')]],
  'nadia+ruehnar': ['Love Song', 'The one Rue never wrote down.', [hit(18, 'front'), heal(8, 'allies')]],
  'khazarath+ruehnar': ['Saga', 'Khazarath insists on corrections.', [st('might', 2, 'allies'), sun(7, 'all')]],
  'khazarath+nadia': ['Crown and Throne', 'One buries a queen. One becomes one.', [hit(9, 'all'), st('burn', 4, 'foes')]],
};
export const pairKey = (a, b) => [a, b].sort().join('+');

export const RELICS = {
  journal: ['Malachi’s Journal', 'book', 'Draw 2 more cards on the first turn of each battle.'],
  flask: ['Moon Rock', 'moon', 'The first enemy you see each battle starts moonlit.'],
  lantern: ['Manor Lantern', 'flame', 'The front hero has 1 more candle on the first turn.'],
  thread: ['Red Thread', 'thread', 'Every pair starts battle with 1 Bond.'],
  brooch: ['Griffon Feather', 'wing', 'Your first Step each turn also gives that hero 3 Guard.'],
  helm: ['Dented Helm', 'shield', 'Each hero starts battle with 5 Guard.'],
  mirror: ['Changeling Mirror', 'mask', 'You can Step twice each turn.'],
  lens: ['Eclipse Lens', 'eclipse', 'Eclipse deals 4 more damage.'],
  bell: ['Prison Bell', 'clock', 'On every third turn, draw 2 more cards.'],
  root: ['Heartwood Root', 'heart', 'After each battle, every standing hero heals 3.'],
  ember: ['Bottled Ember', 'flame', 'All enemies start battle Burning 3.'],
  coin: ['Omar’s Lucky Coin', 'star', 'Earn half again as many shards.'],
  train: ['Toy Train', 'train', 'At the end of your turn, a random enemy takes 4.'],
  pigment: ['Lost Pigment', 'brush', 'Cards you burn give the most hurt hero 3 Guard.'],
  tuning: ['Tuning Fork', 'note', 'Duets need 1 less Bond.'],
  tooth: ['Worm Tooth', 'claw', 'Heroes start battle with 1 Might.'],
};

/* ---------- upgrades and text ---------- */
export function getCard(ref) { // 'id' or 'id+'
  const up = ref.endsWith('+'), base = C[up ? ref.slice(0, -1) : ref];
  if (!up) return base;
  const c = structuredClone(base); c.id = ref; c.name += ' +'; c.up = true;
  const main = c.fx.find(f => ['hit', 'guard', 'heal', 'st'].includes(f.op) && f.op) || c.fx.find(f => f.n && f.op !== 'pay');
  if (c.cost === 2 && !main) c.cost = 1;
  else if (main) main.n += main.op === 'st' ? (main.k === 'burn' ? 2 : 1) : main.op === 'hit' ? (main.x ? 1 : main.to === 'all' ? 2 : main.per && !main.n ? 5 : 3) : main.op === 'guard' ? (['ally', 'self', 'weak'].includes(main.to) ? 3 : 2) : 2 - (main.op === 'draw' || main.op === 'candle' || main.op === 'bond' || main.op === 'give' ? 1 : 0);
  return c;
}
const FOE = { across: 'the enemy across', any: 'any enemy', all: 'all enemies', foes: 'all enemies', rand: 'a random enemy', front: 'the enemy with the most health' };
const PAL = { self: '', ally: 'any hero', near: 'both neighbours', allies: 'all heroes', weak: 'the most hurt hero' };
export const STATUS = {
  might: ['Might', 'Each hit deals this much more.'], crack: ['Cracked', 'Takes half again as much damage from hits. Fades by 1 each turn.'], dim: ['Dimmed', 'Deals a quarter less damage. Fades by 1 each turn.'],
  burn: ['Burning', 'Loses this much health at the start of its turn, then burns 1 less. Ignores Guard.'], thorns: ['Thorns', 'Whoever hits this loses this much health.'], regrow: ['Regrowth', 'Heals this much at the start of its turn, then 1 less.'],
  still: ['Stilled', 'An enemy skips its next action. A hero has 1 less candle.'], taunt: ['Marked', 'Enemies aim at this hero until your next turn.'],
};
export const WORDS = {
  Guard: 'Stops that much damage. It fades when your next turn starts.', Bond: 'Grows between two neighbours when one lends a candle or their cards are played back to back. At 4, their Duet is ready.', Duet: 'A free joint move named for a moment the two shared. Costs 4 Bond.',
  Sunlit: 'Hit by sunlight. Add moonlight to make an Eclipse.', Moonlit: 'Hit by moonlight. Add sunlight to make an Eclipse.', Eclipse: 'Sun and moon on one enemy: it loses 8 health through Guard and its next attack is halved.',
  Lend: 'A hero short of candles can borrow from a neighbour, which adds 1 Bond.', Step: 'Once a turn, swap two neighbouring heroes for free.', Burn: 'Removed until the battle ends.', Memory: 'The cards of a fallen hero. They cost nothing and burn when played.', Chain: 'The price of bringing someone back. It clogs your hand.',
};
const COND = { eclipsed: 'If this made an Eclipse', lent: 'If a candle was lent for this', cards: 'If this is your third card or later this turn', hurt: 'If below half health' };
const PER = { guard: 'your Guard', cards: 'each card played before it this turn', memories: 'each burned card', missing: 'every 3 health you are missing', bond: 'each Bond the party holds', burn: 'each Burning on it' };
function line(f) {
  const L = f.l ? ` with ${f.l}light` : '';
  const who = to => PAL[to], times = x => ({ 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times' }[x] || `${x} times`), cand = n => `${n} candle${n > 1 ? 's' : ''}`;
  switch (f.op) {
    case 'hit': {
      const per = f.per ? (f.per[0] === 'guard' ? (f.n ? `${f.n} plus ` : '') + 'your Guard' : `${f.n}, plus ${f.per[1]} for ${PER[f.per[0]]}`) : `${f.n}`;
      return `Hit ${FOE[f.to]}${L} for ${per}${f.x ? `, ${times(f.x)}` : ''}.`;
    }
    case 'guard': return f.to === 'self' ? `Gain ${f.n} Guard.` : `Give ${who(f.to)} ${f.n} Guard.`;
    case 'heal': return f.to === 'self' ? `Heal ${f.n}.` : `Heal ${who(f.to)} ${f.n}.`;
    case 'draw': return `Draw ${f.n}.`;
    case 'candle': return f.to === 'self' ? `Gain ${cand(f.n)}.` : `Give ${who(f.to)} ${cand(f.n)}.`;
    case 'bond': return `Add ${f.n} Bond with each neighbour.`;
    case 'pay': return `Lose ${f.n} health.`;
    case 'light': return `Shine ${f.l}light on ${FOE[f.to]}.`;
    case 'swap': return 'Step for free.';
    case 'give': return `Add ${f.n} copies of ${C[f.card].name} to your hand.`;
    case 'st': return FOE[f.to] ? `Inflict ${f.n} ${STATUS[f.k][0]} on ${FOE[f.to]}.` : f.k === 'taunt' ? 'Become Marked.' : f.to === 'self' ? `Gain ${f.n} ${STATUS[f.k][0]}.` : `Give ${who(f.to)} ${f.n} ${STATUS[f.k][0]}.`;
    case 'when': { const t = f.then.map(g => line(g)).join(' '); return `${COND[f.c]}, ${t[0].toLowerCase() + t.slice(1)}`; }
  }
  return '';
}
// The second mention of a chosen target points back at the first.
function tidy(t) {
  for (const [a, b] of [['any enemy', 'that enemy'], ['any hero', 'that hero'], ['the enemy across', 'that enemy']]) { const i = t.indexOf(a); if (i >= 0) t = t.slice(0, i + a.length) + t.slice(i + a.length).replaceAll(a, b); }
  return t;
}
export const fxText = fx => tidy(fx.map(line).join(' '));
export const cardText = c => c.junk || fxText(c.fx) + (c.burn ? ' Burn.' : '');
export const needsTarget = c => { const all = c.fx.flatMap(f => (f.op === 'when' ? f.then : [f])); return { foe: all.some(f => f.to === 'any'), hero: all.some(f => f.to === 'ally') }; };
export const poolFor = (party, maxR = 3) => Object.values(C).filter(c => c.r && c.r <= maxR && (party.includes(c.hero) || c.hero === 'ally'));
