// Card pool for Emberfall Descent. fx is applied generically by combat.js;
// `up` overrides fields when the card is upgraded at a rest site.
// target: 'enemy' (pick one), 'all', 'self' (no pick needed).
export const CARDS = {
  ember_strike: { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', art: '🔥',
    text: 'Deal 6 damage.', fx: { dmg: 6 }, up: { text: 'Deal 9 damage.', fx: { dmg: 9 } } },
  ash_guard: { name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', art: '🛡️',
    text: 'Gain 5 Block.', fx: { block: 5 }, up: { text: 'Gain 8 Block.', fx: { block: 8 } } },
  cinder_bolt: { name: 'Cinder Bolt', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', art: '✨',
    text: 'Deal 4 damage. Draw 1 card.', fx: { dmg: 4, draw: 1 }, up: { text: 'Deal 6 damage. Draw 1 card.', fx: { dmg: 6, draw: 1 } } },
  twin_sparks: { name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: '⚡',
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, up: { text: 'Deal 5 damage twice.', fx: { dmg: 5, hits: 2 } } },
  smoke_veil: { name: 'Smoke Veil', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: '🌫️',
    text: 'Gain 7 Block. Apply 1 Weak to ALL enemies.', fx: { block: 7, weakAll: 1 },
    up: { text: 'Gain 10 Block. Apply 1 Weak to ALL enemies.', fx: { block: 10, weakAll: 1 } } },
  venom_dart: { name: 'Venom Dart', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: '🐍',
    text: 'Deal 3 damage. Apply 4 Poison.', fx: { dmg: 3, poison: 4 },
    up: { text: 'Deal 3 damage. Apply 6 Poison.', fx: { dmg: 3, poison: 6 } } },
  kindle: { name: 'Kindle', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: '🕯️',
    text: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaust: true },
    up: { cost: 0, text: 'Gain 2 Energy. Exhaust.', fx: { energy: 2, exhaust: true } } },
  sweeping_flame: { name: 'Sweeping Flame', cost: 1, type: 'attack', rarity: 'common', target: 'all', art: '🌊',
    text: 'Deal 5 damage to ALL enemies.', fx: { dmg: 5 }, up: { text: 'Deal 8 damage to ALL enemies.', fx: { dmg: 8 } } },
  second_wind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: '🍃',
    text: 'Draw 2 cards.', fx: { draw: 2 }, up: { text: 'Draw 3 cards.', fx: { draw: 3 } } },
  iron_bark: { name: 'Ironbark', cost: 2, type: 'skill', rarity: 'common', target: 'self', art: '🌳',
    text: 'Gain 14 Block.', fx: { block: 14 }, up: { text: 'Gain 19 Block.', fx: { block: 19 } } },
  expose: { name: 'Expose', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', art: '🎯',
    text: 'Apply 2 Vulnerable.', fx: { vuln: 2 }, up: { text: 'Apply 3 Vulnerable.', fx: { vuln: 3 } } },
  heavy_ember: { name: 'Heavy Ember', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', art: '☄️',
    text: 'Deal 14 damage.', fx: { dmg: 14 }, up: { text: 'Deal 19 damage.', fx: { dmg: 19 } } },
  blood_pact: { name: 'Blood Pact', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', art: '🩸',
    text: 'Lose 3 HP. Draw 3 cards. Exhaust.', fx: { selfDmg: 3, draw: 3, exhaust: true },
    up: { text: 'Lose 2 HP. Draw 3 cards. Exhaust.', fx: { selfDmg: 2, draw: 3, exhaust: true } } },
  flame_dance: { name: 'Flame Dance', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: '💃',
    text: 'Deal 3 damage 4 times.', fx: { dmg: 3, hits: 4 }, up: { text: 'Deal 4 damage 4 times.', fx: { dmg: 4, hits: 4 } } },
  ember_heart: { name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: '❤️‍🔥',
    text: 'Gain 2 Strength.', fx: { strength: 2 }, up: { text: 'Gain 3 Strength.', fx: { strength: 3 } } },
  soot_armor: { name: 'Soot Armor', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: '🖤',
    text: 'At the start of your turn, gain 3 Block.', fx: { plated: 3 },
    up: { text: 'At the start of your turn, gain 5 Block.', fx: { plated: 5 } } },
  wildfire: { name: 'Wildfire', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: '🔥',
    text: 'Deal 8 damage to ALL enemies. Apply 1 Vulnerable to ALL.', fx: { dmg: 8, vulnAll: 1 },
    up: { text: 'Deal 11 damage to ALL enemies. Apply 1 Vulnerable to ALL.', fx: { dmg: 11, vulnAll: 1 } } },
  mirror_step: { name: 'Mirror Step', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: '🪞',
    text: 'Gain 6 Block. Draw 1 card. Gain 1 Energy next turn.', fx: { block: 6, draw: 1, energyNext: 1 },
    up: { text: 'Gain 9 Block. Draw 1 card. Gain 1 Energy next turn.', fx: { block: 9, draw: 1, energyNext: 1 } } },
  toxin_cloud: { name: 'Toxin Cloud', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', art: '☁️',
    text: 'Apply 3 Poison to ALL enemies.', fx: { poisonAll: 3 },
    up: { text: 'Apply 5 Poison to ALL enemies.', fx: { poisonAll: 5 } } },
  executioner: { name: 'Executioner', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: '🪓',
    text: 'Deal 10 damage. Double damage if the enemy is below half HP.', fx: { dmg: 10, execute: true },
    up: { text: 'Deal 13 damage. Double damage if the enemy is below half HP.', fx: { dmg: 13, execute: true } } },
  phoenix_down: { name: 'Phoenix Down', cost: 2, type: 'skill', rarity: 'rare', target: 'self', art: '🪶',
    text: 'Heal 12 HP. Exhaust.', fx: { heal: 12, exhaust: true },
    up: { text: 'Heal 17 HP. Exhaust.', fx: { heal: 17, exhaust: true } } },
  meteor: { name: 'Meteor Call', cost: 3, type: 'attack', rarity: 'rare', target: 'all', art: '🌠',
    text: 'Deal 21 damage to ALL enemies.', fx: { dmg: 21 }, up: { text: 'Deal 28 damage to ALL enemies.', fx: { dmg: 28 } } },
  inferno_form: { name: 'Inferno Form', cost: 3, type: 'power', rarity: 'rare', target: 'self', art: '👹',
    text: 'At the start of your turn, gain 2 Strength.', fx: { demonForm: 2 },
    up: { cost: 2, text: 'At the start of your turn, gain 2 Strength.', fx: { demonForm: 2 } } },
  ash_storm: { name: 'Ash Storm', cost: 1, type: 'attack', rarity: 'rare', target: 'enemy', art: '🌪️',
    text: 'Deal 2 damage for each card in your discard pile.', fx: { dmgPerDiscard: 2 },
    up: { text: 'Deal 3 damage for each card in your discard pile.', fx: { dmgPerDiscard: 3 } } },
  overcharge: { name: 'Overcharge', cost: 0, type: 'skill', rarity: 'rare', target: 'self', art: '🔋',
    text: 'Gain 2 Energy. Take 2 damage. Exhaust.', fx: { energy: 2, selfDmg: 2, exhaust: true },
    up: { text: 'Gain 3 Energy. Take 2 damage. Exhaust.', fx: { energy: 3, selfDmg: 2, exhaust: true } } },
  guardian_oath: { name: "Guardian's Oath", cost: 2, type: 'power', rarity: 'rare', target: 'self', art: '⚜️',
    text: 'Gain 4 Block whenever you play an Attack.', fx: { attackBlock: 4 },
    up: { text: 'Gain 6 Block whenever you play an Attack.', fx: { attackBlock: 6 } } },
};

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard', 'cinder_bolt',
];

export function makeCard(id) { return { id, upgraded: false }; }

export function cardDef(card) {
  const base = CARDS[card.id];
  if (!card.upgraded || !base.up) return { ...base, id: card.id, upgraded: false };
  return { ...base, ...base.up, fx: { ...base.fx, ...(base.up.fx || {}) }, id: card.id, upgraded: true };
}

export function cardLabel(card) {
  const d = cardDef(card);
  return d.name + (d.upgraded ? '+' : '');
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}
