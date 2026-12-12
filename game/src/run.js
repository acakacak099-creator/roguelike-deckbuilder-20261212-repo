// Run state and everything between combats: rewards, shop, rest, events.
import { CARD_REWARD_COUNT, POTION_SLOTS, START_GOLD, START_HP } from './config.js';
import { CARDS, STARTER_DECK, makeCard, rewardPool } from './cards.js';
import { generateMap } from './mapgen.js';
import { randomRelic } from './relics.js';
import { POTIONS } from './combat.js';

export function newRun(rng, seed) {
  return {
    rng, seed,
    hp: START_HP, maxHp: START_HP, gold: START_GOLD,
    deck: STARTER_DECK.map(makeCard),
    relics: [], potions: ['fire'], featherUsed: false,
    map: generateMap(rng), currentNode: null, floor: 0,
    stats: { kills: 0, combats: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 },
  };
}

export function reachableNodes(run) {
  if (!run.currentNode) return run.map[0];
  const ids = run.currentNode.next;
  return run.map.flat().filter((n) => ids.includes(n.id));
}

export function rollCardRewards(run) {
  const pool = rewardPool();
  const picks = [];
  while (picks.length < CARD_REWARD_COUNT) {
    const rarity = run.rng.weighted([[62, 'common'], [30, 'uncommon'], [8, 'rare']]);
    const ofRarity = pool.filter((id) => CARDS[id].rarity === rarity && !picks.includes(id));
    picks.push(run.rng.pick(ofRarity.length ? ofRarity : pool));
  }
  return picks.map(makeCard);
}

export function combatRewards(run, kind) {
  const base = kind === 'elite' ? run.rng.int(45, 65) : kind === 'boss' ? 0 : run.rng.int(18, 32);
  const gold = Math.round(base * (run.relics.includes('lucky_coin') ? 1.25 : 1));
  const rewards = { gold, cards: rollCardRewards(run), relic: null, potion: null };
  if (kind === 'elite') rewards.relic = randomRelic(run.rng, run.relics);
  if (run.rng.chance(0.35) && run.potions.length < POTION_SLOTS) {
    rewards.potion = run.rng.pick(Object.keys(POTIONS));
  }
  return rewards;
}

export function applyRewards(run, rewards, chosenCard) {
  run.gold += rewards.gold;
  run.stats.goldEarned += rewards.gold;
  if (chosenCard) run.deck.push(chosenCard);
  if (rewards.relic) run.relics.push(rewards.relic);
  if (rewards.potion && run.potions.length < POTION_SLOTS) run.potions.push(rewards.potion);
  if (run.relics.includes('blood_vial')) run.hp = Math.min(run.maxHp, run.hp + 2);
}

export function shopStock(run) {
  const discount = run.relics.includes('merchant_seal') ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  const cards = rollCardRewards(run).map((card) => ({
    kind: 'card', card, price: price({ common: 50, uncommon: 75, rare: 150 }[CARDS[card.id].rarity]),
  }));
  const relicId = randomRelic(run.rng, run.relics);
  const items = [...cards];
  if (relicId) items.push({ kind: 'relic', relic: relicId, price: price(160) });
  items.push({ kind: 'potion', potion: run.rng.pick(Object.keys(POTIONS)), price: price(45) });
  items.push({ kind: 'remove', price: price(75) });
  return items;
}

export const EVENTS = [
  { id: 'shrine', icon: '⛩️', title: 'Ashen Shrine',
    text: 'A shrine of fused bone and ember still smoulders. An offering bowl waits.',
    choices: [
      { label: 'Offer 40 gold', detail: 'Gain a random relic.', can: (r) => r.gold >= 40,
        apply: (r) => { r.gold -= 40; const id = randomRelic(r.rng, r.relics); if (id) r.relics.push(id); return id ? 'The shrine accepts. A relic warms in your hand.' : 'The shrine is silent.'; } },
      { label: 'Pray', detail: 'Heal 14 HP.', can: () => true,
        apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 14); return 'Warmth spreads through your scars.'; } },
      { label: 'Leave', detail: 'Nothing happens.', can: () => true, apply: () => 'You walk on, unburned.' },
    ] },
  { id: 'gambler', icon: '🎲', title: 'The Cinder Gambler',
    text: 'A grinning imp shakes a cup of molten dice. "Double or nothing, witch?"',
    choices: [
      { label: 'Bet 50 gold', detail: '50% chance to win 120 gold.', can: (r) => r.gold >= 50,
        apply: (r) => { r.gold -= 50; if (r.rng.chance(0.5)) { r.gold += 120; return 'The dice land on suns. The imp pays, scowling.'; } return 'Moons. The imp cackles and vanishes with your gold.'; } },
      { label: 'Refuse', detail: 'Gain a potion instead.', can: () => true,
        apply: (r) => { if (r.potions.length < POTION_SLOTS) r.potions.push(r.rng.pick(Object.keys(POTIONS))); return 'The imp shrugs and tosses you a bottle.'; } },
    ] },
  { id: 'forge', icon: '⚒️', title: 'Abandoned Forge',
    text: 'The bellows still breathe on their own. Your deck hums near the anvil.',
    choices: [
      { label: 'Temper a card', detail: 'Upgrade a random card.', can: (r) => r.deck.some((c) => !c.upgraded),
        apply: (r) => { const pool = r.deck.filter((c) => !c.upgraded); const c = r.rng.pick(pool); c.upgraded = true; return 'Sparks fly. One card comes back sharper.'; } },
      { label: 'Melt scrap', detail: 'Gain 60 gold.', can: () => true,
        apply: (r) => { r.gold += 60; return 'You pry loose a purse of old coin.'; } },
    ] },
  { id: 'mirror', icon: '🪞', title: 'Mirror of Embers',
    text: 'Your reflection is older, scarred, and holding a card you do not own.',
    choices: [
      { label: 'Reach through', detail: 'Lose 8 HP, gain a rare card.', can: (r) => r.hp > 8,
        apply: (r) => { r.hp -= 8; const rares = rewardPool().filter((id) => CARDS[id].rarity === 'rare'); r.deck.push(makeCard(r.rng.pick(rares))); return 'Glass bites. The card is real.'; } },
      { label: 'Look away', detail: 'Heal 6 HP.', can: () => true,
        apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 6); return 'Some futures are better unmet.'; } },
    ] },
];
