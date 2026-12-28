// Moments from the campaign, retold as choices. Two belong to each day.
// effect ops: shards, heal (share of max), hurt, max, relic, card (rarity or id), upgrade, remove, chain, bond (starting Bond next battle is not kept, so: none)
export const STORIES = [
  { id: 'heist', day: 0, art: 'book', title: 'The Book Nobody Should Steal', text: 'It is supposed to be a book of the dead. It turns out to be a journal, and the handwriting is somebody’s father’s.', options: [
    ['Take the book', 'Gain Malachi’s Journal. Everyone loses 3.', [['relic', 'journal'], ['hurt', 3]]], ['Copy one page and go', 'Choose a card.', [['card', 2]]], ['Sell it to Omar', 'Gain 70 shards.', [['shards', 70]]]] },
  { id: 'worm', day: 0, art: 'train', title: 'Somebody Has to Drive the Worm', text: 'It is the size of a street and it is going your way. Rook has the reins. Rook has never held reins.', options: [
    ['Trust Rook', 'Gain Worm Tooth. Everyone loses 5.', [['relic', 'tooth'], ['hurt', 5]]], ['Hold on and pray', 'Everyone heals a quarter.', [['heal', 0.25]]], ['Jump off at the market', 'Gain 60 shards.', [['shards', 60]]]] },
  { id: 'tests', day: 1, art: 'thread', title: 'The Forest Asks', text: 'Two of you tie your hands together. One of you falls backwards with eyes shut. One of you hugs something that is on fire. The forest watches how long each of you hesitates.', options: [
    ['Do not hesitate', 'Gain Red Thread.', [['relic', 'thread'], ['hurt', 4]]], ['Hesitate, then do it', 'Improve two cards.', [['upgrade', 2]]], ['Walk around', 'Remove a card.', [['remove', 1]]]] },
  { id: 'gala', day: 1, art: 'mask', title: 'The Last Waltz', text: 'The gala was lovely for eleven minutes. You can still save some of the guests, or you can save what they were wearing.', options: [
    ['Hold the doors', 'Everyone loses 6. Gain a rare card.', [['hurt', 6], ['card', 2]]], ['Get out with the silver', 'Gain 110 shards and a Sorrow.', [['shards', 110], ['junk', 'chain-sorrow']]]] },
  { id: 'prison', day: 2, art: 'chain', title: 'A Prison Called Safety', text: 'The king is in the last cell. The warden will trade. Rook is already taking off the armour.', options: [
    ['Let Rook go', 'The front hero loses 10. Gain Prison Bell.', [['hurtfront', 10], ['relic', 'bell']]], ['Pick the lock instead', 'Improve a card.', [['upgrade', 1]]], ['Take his place yourself', 'Everyone gains 3 max health. Gain a Chain.', [['max', 3], ['chain', 1]]]] },
  { id: 'race', day: 2, art: 'flame', title: 'Second Place Gets Eaten', text: 'Gravemarket holds a race through a small, private hell. The prize is real. So is the hell.', options: [
    ['Drive dirty', 'Gain 90 shards. Everyone loses 6.', [['shards', 90], ['hurt', 6]]], ['Drive clean', 'Gain Toy Train.', [['relic', 'train'], ['hurt', 9]]], ['Bet on someone else', 'Gain 35 shards.', [['shards', 35]]]] },
  { id: 'hug', day: 3, art: 'hands', title: 'Avsi, Still Shouting', text: 'Avsi has been angry for so long that the anger has furniture. There is a sword between you. There does not have to be.', options: [
    ['Put yours down', 'Everyone heals half.', [['heal', 0.5]]], ['Just listen', 'Remove two cards.', [['remove', 2]]], ['Finish the fight', 'Choose a mythic card. Everyone loses 6.', [['card', 3], ['hurt', 6]]]] },
  { id: 'undone', day: 3, art: 'clock', title: 'The Ones Who Came Back', text: 'All over the world the resurrected look at their hands and are not there. You know some of the names. You learn the rest.', options: [
    ['Say every name', 'Break all your Chains. Everyone gains 2 max health.', [['unchain'], ['max', 2]]], ['Write them down', 'Improve two cards. Gain a Sorrow.', [['upgrade', 2], ['junk', 'chain-sorrow']]]] },
  { id: 'queen', day: 4, art: 'rose', title: 'The Queen’s Bargain', text: 'Isaveth Vael chained the dead because it was the only fair thing she could think of. She asks what you would do instead. She truly wants to know.', options: [
    ['Break every chain', 'Lose all Chains. No one can be brought back again.', [['unchain'], ['mortal'], ['max', 5]]], ['Keep the door open', 'Gain a Chain and Heartwood Root.', [['chain', 1], ['relic', 'root']]]] },
  { id: 'painting', day: 4, art: 'brush', title: 'The World Argo Finished', text: 'There is a painting down here of a blue place with two suns. Argo does not come any closer to it.', options: [
    ['Stand with Argo', 'Gain Lost Pigment. Everyone heals a little.', [['relic', 'pigment'], ['heal', 0.15]]], ['Ask about it', 'Improve three cards. Gain a Sorrow.', [['upgrade', 3], ['junk', 'chain-sorrow']]], ['Look away', 'Remove a card.', [['remove', 1]]]] },
  { id: 'samphire', day: 5, art: 'claw', title: 'An Empty Chair', text: 'Samphire always took the chair by the fire. Nobody has moved it.', options: [
    ['Sit in it', 'Gain Samphire’s Charge, improved. Everyone gains 2 max health.', [['give', 'ally-samphire+'], ['max', 2]]], ['Leave it', 'Everyone heals a third.', [['heal', 0.34]]]] },
  { id: 'boat', day: 5, art: 'star', title: 'Everyone You Ever Helped', text: 'The horizon is full of sails, wings and one very smug train. They were never going to let you go alone.', options: [
    ['Ask them to fight', 'Gain two ally cards.', [['give', 'ally-luthar'], ['give', 'ally-nikita']]], ['Ask them to sing', 'Gain Tuning Fork.', [['relic', 'tuning'], ['shards', -40]]], ['Ask them for supplies', 'Gain 120 shards.', [['shards', 120]]]] },
  { id: 'iyla', day: 6, art: 'note', title: 'The Record Player', text: 'It plays one song. The label says Iyla in handwriting that used to be human.', options: [
    ['Let it finish', 'Improve three cards.', [['upgrade', 3]]], ['Lift the needle', 'Gain Eclipse Lens. Everyone loses 5.', [['relic', 'lens'], ['hurt', 5]]]] },
  { id: 'dance', day: 6, art: 'heart', title: 'The Night Before', text: 'Someone finds a fiddle. Someone finds a bottle. Rook practises a speech for a wedding that has to happen, so tomorrow has to go well.', options: [
    ['Dance', 'Everyone heals fully.', [['heal', 1]]], ['Sharpen everything', 'Choose a mythic card and improve one.', [['card', 3], ['upgrade', 1]]]] },
];
