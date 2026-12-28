// Enemies and the seven bosses. `acts` are chosen by the engine; boss `hooks` add the rules that make each one its own fight.
// act: { k: hit|guard|st|might|summon|junk|heal|snuff|charge, n, x (times), lane: 'own'|'all'|'weak'|'strong'|'rand', s (status), say }
const h = (n, x = 1, lane = 'own') => ({ k: 'hit', n, x, lane });
const g = (n, all) => ({ k: 'guard', n, all });
const s = (st, n, lane = 'own') => ({ k: 'st', s: st, n, lane });
const m = (n, all) => ({ k: 'might', n, all });
const j = (card, n = 1) => ({ k: 'junk', card, n });

export const FOES = {
  hound: { name: 'Sky Hound', art: 'hound', hp: 17, acts: [[h(6)], [h(3, 2)]] },
  ape: { name: 'Storm Ape', art: 'ape', hp: 30, acts: [[h(9)], [g(7), m(1)], [h(5, 1, 'all')]] },
  raptor: { name: 'Plains Rider', art: 'knight', hp: 24, acts: [[h(7), g(4)], [h(10)]] },
  harpy: { name: 'Gale Harpy', art: 'harpy', hp: 19, acts: [[h(4), s('dim', 2)], [h(7, 1, 'weak')]] },
  stitched: { name: 'Stitched Man', art: 'stitched', hp: 32, acts: [[h(8)], [h(6), s('crack', 1)], [{ k: 'heal', n: 6 }]] },
  soldier: { name: 'Hollow Soldier', art: 'soldier', hp: 26, acts: [[h(8), g(5)], [h(5, 2)]] },
  cable: { name: 'Wired Knight', art: 'knight', hp: 34, acts: [[g(9)], [h(12)], [h(6), j('chain-static')]] },
  brute: { name: 'Gravemarket Brute', art: 'brute', hp: 46, acts: [[h(13)], [m(2), g(6)], [h(8, 1, 'all')]] },
  shade: { name: 'Hush Shade', art: 'shade', hp: 27, acts: [[h(7), { k: 'snuff', n: 1 }], [h(9, 1, 'weak')], [j('chain-sorrow'), g(6)]] },
  giant: { name: 'Shattered Giant', art: 'giant', hp: 72, acts: [[h(16)], [h(9, 1, 'all')], [g(12), m(2)]] },
  sentinel: { name: 'Corpse Sentinel', art: 'sentinel', hp: 40, acts: [[h(11)], [g(8, true)], [h(5, 2), s('crack', 1)]] },
  hollowed: { name: 'Hollowed Hero', art: 'hollowed', hp: 48, acts: [[h(6, 2)], [h(13)], [s('dim', 1, 'all'), g(10)]] },
  roseling: { name: 'Black Roseling', art: 'roseling', hp: 34, acts: [[h(8), { k: 'heal', n: 5 }], [s('burn', 3, 'all')], [h(11)]] },
  vesper: { name: 'Vesper, the Lesser Light', art: 'vesper', hp: 58, acts: [[h(9), s('dim', 1)], [h(6, 1, 'all')], [g(10, true)]] },
  lauds: { name: 'Lauds, the Greater Light', art: 'lauds', hp: 58, acts: [[s('burn', 4)], [h(13)], [h(7, 1, 'all')]] },
  // bosses
  luthar: { name: 'Luthar, Lord of Beasts', art: 'luthar', hp: 120, boss: true, rule: ['Grief', 'When one of Luthar’s beasts dies, Luthar gains 1 Might. Every third turn the sky sends another.'],
    acts: [[h(9)], [h(6, 1, 'all')], [g(8, true), { k: 'summon', id: 'hound' }]], intro: ['Something falls out of the sky. Then a lot of somethings.', 'You took my hearth from me. The sky and I are here to collect.'], outro: ['The beasts lie down one by one. So does Luthar, eventually.', 'Afterwards someone offers him a hand up. He looks at it for a long time, and takes it.'] },
  nexus: { name: 'The Nexus of Minds', art: 'nexus', hp: 180, boss: true, rule: ['Consensus', 'Hundreds of minds predict you. Each turn the Nexus names a hero. The first two cards that hero plays add 1 Might to the Nexus.'],
    acts: [[h(7, 2)], [h(8, 1, 'all')], [j('chain-static', 2), g(10)], [h(15, 1, 'strong')]], intro: ['A hall of glass jars, all of them thinking the same thing.', 'WE HAVE FINISHED THE SUM. THE ANSWER IS THAT YOU SHOULD STOP.'], outro: ['The last jar goes dark still arguing with itself.', 'Theo’s chair is empty. Somebody turns off the light on the way out.'] },
  sable: { name: 'Mother Sable', art: 'sable', hp: 62, sister: true, acts: [[g(8, true)], [h(9), s('crack', 1)], [{ k: 'heal', n: 9, all: true }]] },
  fist: { name: 'The Fist', art: 'fist', hp: 74, sister: true, acts: [[h(12)], [h(7, 1, 'all')], [m(2), h(5)]] },
  oracle: { name: 'The Oracle', art: 'oracle', hp: 100, boss: true, rule: ['Foreseen', 'Each turn the Oracle marks a card in your hand. Playing it costs that hero 3 health. The sisters grow angrier when one of them dies: the others gain 3 Might.'],
    acts: [[h(10)], [s('dim', 2, 'all')], [h(7, 1, 'all')]], with: ['sable', 'fist'], intro: ['Three chairs, three sisters, one pot. The third sister is already looking at you.', 'You will say something brave. Then the big one will hit you. Go on, then.'], outro: ['Nobody foresees a train.', 'The Oracle laughs once, with real delight, and is gone.'] },
  varys: { name: 'Varys, Heir of Ash', art: 'varys', hp: 150, boss: true, rule: ['The Ashen Mark', 'The first time Varys falls, the Mark drags them back at half health and three Chains land in your discard pile. Sentinels keep Varys guarded.'],
    acts: [[h(12)], [h(8, 1, 'all')], [m(2), g(10)], [h(8, 2, 'weak')]], with: [null, 'sentinel'], slot: 0, intro: ['It rains black over the manor. Every window you ever slept behind is broken.', 'Mother asked me to be gentle. I told her I would think about it.'], outro: ['The Mark burns out. What is left is only somebody’s child.', 'The house still stands. Most of it.'] },
  warden: { name: 'The Warden Below', art: 'warden', hp: 290, boss: true, rule: ['The Lantern Wheel', 'After three hits in a turn of the same kind (sun, moon or plain), the wheel turns and that kind deals half until another kind is learned.'],
    acts: [[h(16)], [h(10, 1, 'all')], [{ k: 'snuff', n: 1, lane: 'all' }, g(12)], [h(7, 3)]], intro: ['Five floors under the world, somebody is keeping the ledger.', 'NONE LEAVE. IT IS NOT CRUELTY. IT IS ARITHMETIC.'], outro: ['The wheel stops between two spokes.', 'Behind the last door the Queen is waiting, and Rue already knows what Rue is going to say.'] },
  hermit: { name: 'The Hermit', art: 'hermit', hp: 330, boss: true, rule: ['Breath of the End', 'The Hermit draws one long breath over three turns. Deal {h:60} in those turns to break it, or every hero loses {d:22}.'],
    acts: [[h(13)], [h(9, 1, 'all')], [s('crack', 1, 'all'), g(10)]], intro: ['The old friend at the end of the road stands up. The stars stand up too.', 'I did love you all. That is why I would like to go first.'], outro: ['The breath goes out of the sky slowly, like a held note.', 'For a moment the Hermit looks relieved.'] },
  architect: { name: 'Tovan-El, the Architect', art: 'architect', hp: 220, boss: true, rule: ['The Tablets', 'Each day the Architect proclaims a Law. Break it and be judged for {d:5}. At half health the Architect demands an Offering.'],
    acts: [[h(14)], [h(9, 1, 'all')], [g(14), s('dim', 1, 'all')], [h(8, 2, 'weak')]], intro: ['A cathedral with no ceiling. A record is playing somewhere. The needle keeps catching on the same name.', 'Great art requires great sacrifice. Come and see what yours is for.'], outro: [] },
  masterpiece: { name: 'The Masterpiece', art: 'masterpiece', hp: 230, boss: true, rule: ['The Hands', 'Every soul the Architect ever took is a Hand holding this up. While any Hand remains, damage is halved. A Duet calls two of them home. Each turn the Masterpiece burns one for strength.'],
    acts: [[h(9, 1, 'all')], [h(16, 1, 'strong')], [h(6, 3, 'rand')], [g(15), j('chain-sorrow', 2)]], intro: ['The canvas tears from behind.', 'LOOK AT IT. LOOK AT WHAT YOU ALL BECAME.'], outro: ['Every Hand opens.', 'At the edge of everything, where there has never been a morning, there is a morning.'] },
};

export const DAYS = [
  { id: 'luthar', day: 'First Day', name: 'Beasts from the Sky', place: 'Hearthmoot, on the Sunward Plains', boss: 'luthar', hue: '#c0562a', groups: [['hound', 'hound'], ['raptor', 'hound'], ['harpy', 'harpy'], ['hound', 'harpy', 'hound']], elite: [['ape', 'harpy'], ['ape', 'hound', 'hound']] },
  { id: 'nexus', day: 'Second Day', name: 'The Sum of All Minds', place: 'Korvane, under the Varnhold snow', boss: 'nexus', hue: '#2f8f86', groups: [['stitched', 'hound'], ['soldier', 'soldier'], ['stitched', 'harpy']], elite: [['cable', 'soldier'], ['cable', 'stitched']] },
  { id: 'oracle', day: 'Third Day', name: 'Three Sisters of the Crag', place: 'Gravemarket, in the Howling March', boss: 'oracle', hue: '#7d9a3a', groups: [['harpy', 'ape'], ['harpy', 'harpy', 'harpy'], ['soldier', 'harpy', 'soldier']], elite: [['brute', 'harpy'], ['brute', 'ape']] },
  { id: 'varys', day: 'Fourth Day', name: 'Black Rain on the Manor', place: 'Home', boss: 'varys', hue: '#4a4270', groups: [['stitched', 'soldier', 'stitched'], ['shade', 'stitched'], ['roseling', 'soldier']], elite: [['sentinel', 'roseling'], ['sentinel', 'shade']] },
  { id: 'warden', day: 'Fifth Day', name: 'Five Floors Down', place: 'The Hush, beneath the world', boss: 'warden', hue: '#8fa8ff', groups: [['shade', 'shade'], ['shade', 'roseling', 'shade'], ['sentinel', 'shade']], elite: [['giant', 'shade'], ['hollowed', 'sentinel']] },
  { id: 'hermit', day: 'Sixth Day', name: 'The Last Old Friend', place: 'The Shattered South', boss: 'hermit', hue: '#2f4fc0', groups: [['roseling', 'roseling'], ['hollowed', 'shade'], ['sentinel', 'roseling', 'shade']], elite: [['giant', 'sentinel'], ['vesper', 'lauds']] },
  { id: 'architect', day: 'Seventh Day', name: 'Great Art', place: 'The Cathedral at the Edge', boss: 'architect', hue: '#d8a531', groups: [['hollowed', 'hollowed'], ['hollowed', 'roseling', 'shade']], elite: [['vesper', 'lauds'], ['giant', 'hollowed']] },
];
// Laws the Architect may proclaim. `broke` reads what was just played.
export const LAWS = [
  { id: 'voice', name: 'No voice twice', text: 'Do not play two cards from one hero in a row.' },
  { id: 'five', name: 'Four works and no more', text: 'Do not play a fifth card this turn.' },
  { id: 'sun', name: 'The sun is mine', text: 'Do not strike with sunlight.' },
  { id: 'moon', name: 'The moon is mine', text: 'Do not strike with moonlight.' },
  { id: 'lend', name: 'Owe nothing', text: 'Do not lend a candle.' },
];
