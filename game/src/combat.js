// Combat engine: turns, energy, piles, statuses, intents and card effects.
// Pure state transitions — render.js draws, input.js calls in. Every action
// returns a list of events ({kind, target, amount}) for floating numbers.
import { BASE_ENERGY, HAND_SIZE } from './config.js';
import { cardDef } from './cards.js';
import { ENEMIES, encounterFor, spawnEnemy } from './enemies.js';

export function startCombat(run, kind) {
  const rng = run.rng;
  const node = run.currentNode;
  const ids = encounterFor(rng, node.floor, kind);
  const combat = {
    kind, turn: 0, energy: 0, energyNext: 0,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    enemies: ids.map((id) => spawnEnemy(rng, id, node.floor)),
    playerBlock: 0, strength: 0, weak: 0, vuln: 0, poison: 0,
    plated: 0, demonForm: 0, attackBlock: 0, firstAttackBonus: run.relics.includes('whetstone') ? 4 : 0,
    over: false, won: false, log: [],
  };
  if (run.relics.includes('iron_rosary')) combat.playerBlock += 6;
  if (run.relics.includes('ash_cloak')) combat.enemies.forEach((e) => { e.weak += 1; });
  combat.enemies.forEach((e) => rollIntent(run, e));
  beginPlayerTurn(run, combat, true);
  return combat;
}

function rollIntent(run, enemy) {
  const moves = ENEMIES[enemy.id].moves;
  let move = run.rng.weighted(moves.map((m) => [m.w, m]));
  if (move === enemy.lastMove && moves.length > 1 && run.rng.chance(0.7)) {
    move = run.rng.weighted(moves.filter((m) => m !== move).map((m) => [m.w, m]));
  }
  enemy.intent = move;
  enemy.lastMove = move;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const dmg = Math.max(0, m.dmg + enemy.strength);
    const shown = enemy.weak > 0 ? Math.floor(dmg * 0.75) : dmg;
    return `⚔️ ${shown}${m.hits > 1 ? `×${m.hits}` : ''} ${m.label}`;
  }
  if (m.kind === 'defend') return `🛡️ ${m.label}`;
  if (m.kind === 'buff') return `⬆️ ${m.label}`;
  return `🌀 ${m.label}`;
}

export function intentClass(enemy) {
  const k = enemy.intent?.kind;
  return k === 'attack' ? '' : k === 'defend' ? 'calm' : 'buff';
}

function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(run, combat, first = false) {
  combat.turn++;
  combat.playerBlock = first ? combat.playerBlock : 0;
  combat.energy = BASE_ENERGY + combat.energyNext;
  combat.energyNext = 0;
  if (first && run.relics.includes('ember_amulet')) combat.energy += 1;
  if (combat.demonForm) combat.strength += combat.demonForm;
  if (combat.plated) combat.playerBlock += combat.plated;
  let draw = HAND_SIZE;
  if (first && run.relics.includes('war_drum')) draw += 1;
  drawCards(run, combat, draw);
}

function damageEnemy(run, combat, enemy, raw, events) {
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  events.push({ kind: 'dmg', target: combat.enemies.indexOf(enemy), amount: dmg, blocked });
  if (enemy.hp <= 0) events.push({ kind: 'kill', target: combat.enemies.indexOf(enemy) });
}

function damagePlayer(run, combat, raw, events, source = null) {
  const blocked = Math.min(combat.playerBlock, raw);
  combat.playerBlock -= blocked;
  const dmg = raw - blocked;
  run.hp -= dmg;
  events.push({ kind: 'pdmg', amount: dmg, blocked });
  if (source && dmg > 0 && run.relics.includes('thorn_crown') && source.hp > 0) {
    damageEnemy(run, combat, source, 3, events);
  }
}

export function canPlay(combat, card) {
  return !combat.over && cardDef(card).cost <= combat.energy;
}

export function playCard(run, combat, handIndex, targetIndex = null) {
  const card = combat.hand[handIndex];
  if (!card || !canPlay(combat, card)) return [];
  const def = cardDef(card);
  const fx = def.fx;
  const events = [];
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const target = targetIndex != null ? combat.enemies[targetIndex] : alive[0];

  if (fx.dmg || fx.dmgPerDiscard) {
    let base = fx.dmgPerDiscard ? fx.dmgPerDiscard * combat.discardPile.length : fx.dmg;
    base += combat.strength;
    if (combat.weak > 0) base = Math.floor(base * 0.75);
    if (combat.firstAttackBonus && def.type === 'attack') { base += combat.firstAttackBonus; combat.firstAttackBonus = 0; }
    const hits = fx.hits || 1;
    const targets = def.target === 'all' ? alive : [target].filter(Boolean);
    for (const t of targets) {
      for (let h = 0; h < hits && t.hp > 0; h++) {
        let dmg = base;
        if (fx.execute && t.hp < t.maxHp / 2) dmg *= 2;
        damageEnemy(run, combat, t, dmg, events);
      }
    }
  }
  const applyTo = (fn) => (def.target === 'all' ? alive : [target].filter(Boolean)).forEach(fn);
  if (fx.poison) applyTo((e) => { e.poison += fx.poison; });
  if (fx.poisonAll) alive.forEach((e) => { e.poison += fx.poisonAll; });
  if (fx.vuln) applyTo((e) => { e.vuln += fx.vuln; });
  if (fx.vulnAll) alive.forEach((e) => { e.vuln += fx.vulnAll; });
  if (fx.weakAll) alive.forEach((e) => { e.weak += fx.weakAll; });
  if (fx.block) combat.playerBlock += fx.block;
  if (fx.strength) combat.strength += fx.strength;
  if (fx.plated) combat.plated += fx.plated;
  if (fx.demonForm) combat.demonForm += fx.demonForm;
  if (fx.attackBlock) combat.attackBlock += fx.attackBlock;
  if (def.type === 'attack' && combat.attackBlock) combat.playerBlock += combat.attackBlock;
  if (fx.energy) combat.energy += fx.energy;
  if (fx.energyNext) combat.energyNext += fx.energyNext;
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); events.push({ kind: 'heal', amount: fx.heal }); }
  if (fx.selfDmg) damagePlayer(run, combat, fx.selfDmg, events);
  if (fx.draw) drawCards(run, combat, fx.draw);

  if (def.type === 'power' || fx.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  checkCombatEnd(run, combat);
  return events;
}

export function usePotion(run, combat, potionIndex, targetIndex = null) {
  const potion = run.potions[potionIndex];
  if (!potion || combat.over) return [];
  run.potions.splice(potionIndex, 1);
  const events = [];
  const alive = combat.enemies.filter((e) => e.hp > 0);
  if (potion === 'fire') {
    const t = targetIndex != null ? combat.enemies[targetIndex] : alive[0];
    if (t) damageEnemy(run, combat, t, 20, events);
  } else if (potion === 'block') combat.playerBlock += 12;
  else if (potion === 'energy') combat.energy += 2;
  else if (potion === 'heal') { run.hp = Math.min(run.maxHp, run.hp + 15); events.push({ kind: 'heal', amount: 15 }); }
  checkCombatEnd(run, combat);
  return events;
}

export const POTIONS = {
  fire: { name: 'Fire Potion', icon: '🧨', text: 'Deal 20 damage to an enemy.' },
  block: { name: 'Stone Potion', icon: '🪨', text: 'Gain 12 Block.' },
  energy: { name: 'Spark Potion', icon: '⚡', text: 'Gain 2 Energy.' },
  heal: { name: 'Mending Draught', icon: '💚', text: 'Heal 15 HP.' },
};

function checkCombatEnd(run, combat) {
  if (combat.enemies.every((e) => e.hp <= 0)) { combat.over = true; combat.won = true; }
  if (run.hp <= 0) {
    if (run.relics.includes('phoenix_feather') && !run.featherUsed) {
      run.featherUsed = true; run.hp = 10;
      combat.log.push('The Phoenix Feather burns — you rise at 10 HP!');
    } else { combat.over = true; combat.won = false; }
  }
}

export function endTurn(run, combat) {
  if (combat.over) return [];
  const events = [];
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  // Poison ticks on enemies, then they act on their shown intent.
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      events.push({ kind: 'poison', target: combat.enemies.indexOf(enemy), amount: enemy.poison });
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { events.push({ kind: 'kill', target: combat.enemies.indexOf(enemy) }); continue; }
    }
    enemy.block = 0;
    const m = enemy.intent;
    if (m.kind === 'attack') {
      let dmg = Math.max(0, m.dmg + enemy.strength);
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
      for (let h = 0; h < (m.hits || 1); h++) damagePlayer(run, combat, dmg, events, enemy);
      if (m.poisonPlayer) combat.poison += m.poisonPlayer;
    } else if (m.kind === 'defend') {
      enemy.block += m.block || 0;
      if (m.strength) enemy.strength += m.strength;
    } else if (m.kind === 'buff') {
      enemy.strength += m.strength || 0;
      enemy.block += m.block || 0;
    } else if (m.kind === 'debuff') {
      combat.weak += m.weak || 0;
      combat.vuln += m.vuln || 0;
    }
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.weak > 0) enemy.weak--;
    rollIntent(run, enemy);
    checkCombatEnd(run, combat);
    if (combat.over) return events;
  }
  // Player poison, then a fresh turn.
  if (combat.poison > 0) {
    run.hp -= combat.poison;
    events.push({ kind: 'pdmg', amount: combat.poison, blocked: 0 });
    combat.poison = Math.max(0, combat.poison - 1);
    checkCombatEnd(run, combat);
    if (combat.over) return events;
  }
  if (combat.weak > 0) combat.weak--;
  if (combat.vuln > 0) combat.vuln--;
  beginPlayerTurn(run, combat);
  return events;
}
