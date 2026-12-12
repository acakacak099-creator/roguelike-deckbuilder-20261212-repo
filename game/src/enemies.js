// Enemy roster: HP ranges and move sets. combat.js rolls an intent each turn
// from `moves` (weighted); the intent is shown before the enemy acts.
// move kinds: attack (dmg x hits), defend (block), buff (strength), debuff (weak/vuln on player), poisonSelf-free tricks.
export const ENEMIES = {
  soot_bat: { name: 'Soot Bat', sprite: '🦇', hp: [14, 18], tier: 1, moves: [
    { w: 3, kind: 'attack', dmg: 5, label: 'Bite' },
    { w: 1, kind: 'attack', dmg: 3, hits: 2, label: 'Flurry' } ] },
  cinder_wolf: { name: 'Cinder Wolf', sprite: '🐺', hp: [22, 27], tier: 1, moves: [
    { w: 3, kind: 'attack', dmg: 7, label: 'Lunge' },
    { w: 1, kind: 'buff', strength: 2, label: 'Howl' } ] },
  ash_spider: { name: 'Ash Spider', sprite: '🕷️', hp: [18, 23], tier: 1, moves: [
    { w: 2, kind: 'attack', dmg: 6, label: 'Fang' },
    { w: 2, kind: 'debuff', weak: 2, label: 'Web' } ] },
  coal_golem: { name: 'Coal Golem', sprite: '🗿', hp: [34, 40], tier: 1, moves: [
    { w: 2, kind: 'attack', dmg: 9, label: 'Slam' },
    { w: 2, kind: 'defend', block: 10, label: 'Harden' } ] },
  ember_imp: { name: 'Ember Imp', sprite: '👺', hp: [20, 25], tier: 2, moves: [
    { w: 2, kind: 'attack', dmg: 8, label: 'Fireball' },
    { w: 1, kind: 'attack', dmg: 4, hits: 3, label: 'Cackle' },
    { w: 1, kind: 'debuff', vuln: 2, label: 'Hex' } ] },
  grave_owl: { name: 'Grave Owl', sprite: '🦉', hp: [26, 31], tier: 2, moves: [
    { w: 3, kind: 'attack', dmg: 10, label: 'Talon' },
    { w: 1, kind: 'defend', block: 8, strength: 1, label: 'Perch' } ] },
  rust_knight: { name: 'Rust Knight', sprite: '♞', hp: [42, 48], tier: 2, moves: [
    { w: 2, kind: 'attack', dmg: 12, label: 'Cleave' },
    { w: 1, kind: 'defend', block: 12, label: 'Shieldwall' },
    { w: 1, kind: 'buff', strength: 3, label: 'Oath' } ] },
  plague_scorpion: { name: 'Plague Scorpion', sprite: '🦂', hp: [30, 36], tier: 2, moves: [
    { w: 2, kind: 'attack', dmg: 7, poisonPlayer: 2, label: 'Sting' },
    { w: 1, kind: 'attack', dmg: 11, label: 'Crush' } ] },
  // Elites
  furnace_brute: { name: 'Furnace Brute', sprite: '👹', hp: [70, 78], tier: 3, elite: true, moves: [
    { w: 3, kind: 'attack', dmg: 14, label: 'Smash' },
    { w: 1, kind: 'attack', dmg: 6, hits: 3, label: 'Rampage' },
    { w: 1, kind: 'buff', strength: 3, label: 'Stoke' } ] },
  widow_queen: { name: 'Widow Queen', sprite: '🕸️', hp: [62, 70], tier: 3, elite: true, moves: [
    { w: 2, kind: 'attack', dmg: 9, poisonPlayer: 3, label: 'Royal Sting' },
    { w: 1, kind: 'debuff', weak: 2, vuln: 1, label: 'Silk Shroud' },
    { w: 1, kind: 'defend', block: 14, label: 'Cocoon' } ] },
  // Boss
  pyre_dragon: { name: 'Vexalith, the Pyre Dragon', sprite: '🐉', hp: [138, 138], tier: 4, boss: true, moves: [
    { w: 3, kind: 'attack', dmg: 13, label: 'Flame Breath' },
    { w: 2, kind: 'attack', dmg: 7, hits: 3, label: 'Wing Buffet' },
    { w: 1, kind: 'buff', strength: 2, block: 10, label: 'Hoard Guard' },
    { w: 1, kind: 'debuff', weak: 2, label: 'Ashen Roar' } ] },
};

export function encounterFor(rng, floor, kind) {
  const tier = floor <= 4 ? 1 : 2;
  const pool = Object.keys(ENEMIES).filter((id) => ENEMIES[id].tier === tier);
  if (kind === 'boss') return ['pyre_dragon'];
  if (kind === 'elite') return [rng.pick(['furnace_brute', 'widow_queen'])];
  const count = floor <= 2 ? rng.int(1, 2) : rng.weighted([[3, 1], [5, 2], [2, 3]]);
  const group = [];
  for (let i = 0; i < count; i++) group.push(rng.pick(pool));
  return group;
}

export function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const scale = def.boss ? 0 : Math.max(0, floor - 4);
  const hp = rng.int(def.hp[0], def.hp[1]) + scale;
  return {
    id, name: def.name, sprite: def.sprite, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0, poison: 0, vuln: 0, weak: 0,
    intent: null, lastMove: null,
  };
}
