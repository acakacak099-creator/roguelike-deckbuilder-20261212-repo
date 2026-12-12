// Relics: passive run-long bonuses, shown in the top bar.
export const RELICS = {
  ember_amulet: { name: 'Ember Amulet', icon: '🔶', text: 'Start each combat with 1 extra Energy on turn 1.' },
  iron_rosary: { name: 'Iron Rosary', icon: '📿', text: 'Gain 6 Block at the start of each combat.' },
  blood_vial: { name: 'Blood Vial', icon: '🧪', text: 'Heal 2 HP after every combat.' },
  whetstone: { name: 'Whetstone', icon: '🪨', text: 'Your first Attack each combat deals +4 damage.' },
  lucky_coin: { name: 'Lucky Coin', icon: '🪙', text: 'Gain 25% more gold from combats.' },
  ash_cloak: { name: 'Ash Cloak', icon: '🧥', text: 'Enemies start combat with 1 Weak.' },
  phoenix_feather: { name: 'Phoenix Feather', icon: '🪶', text: 'Once per run, survive death at 10 HP.' },
  war_drum: { name: 'War Drum', icon: '🥁', text: 'Draw 1 extra card on turn 1 of each combat.' },
  thorn_crown: { name: 'Thorn Crown', icon: '👑', text: 'When an enemy hits you, it takes 3 damage.' },
  merchant_seal: { name: 'Merchant Seal', icon: '🔖', text: 'Shop prices are 25% lower.' },
};

export function randomRelic(rng, owned) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  return pool.length ? rng.pick(pool) : null;
}
