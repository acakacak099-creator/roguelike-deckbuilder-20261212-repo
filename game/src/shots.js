// Deterministic screenshot setups (?shot=combat|map|reward|boss&seed=N):
// real game states built through the same run/combat code a player uses,
// arranged mid-run so each frame shows the game at its most complete.
import { makeCard } from './cards.js';
import { startCombat } from './combat.js';
import { combatRewards } from './run.js';

function midRunDeck(run) {
  run.deck.push(
    makeCard('flame_dance'), makeCard('ember_heart'), makeCard('wildfire'),
    { id: 'heavy_ember', upgraded: true }, makeCard('toxin_cloud'),
    makeCard('mirror_step'), { id: 'ash_guard', upgraded: true },
  );
  run.relics.push('ember_amulet', 'iron_rosary', 'whetstone', 'ash_cloak');
  run.hp = 54; run.gold = 187;
}

function markProgress(run, upToFloor) {
  let node = run.map[0][0];
  node.done = true;
  while (node.floor < upToFloor) {
    const nextId = node.next[0];
    node = run.map.flat().find((n) => n.id === nextId);
    node.done = true;
  }
  run.currentNode = node;
  run.floor = node.floor;
  return node;
}

export function setupShot(state, shot) {
  const run = state.run;
  if (shot === 'map') {
    midRunDeck(run);
    markProgress(run, 6);
    state.screen = 'map';
  } else if (shot === 'combat') {
    midRunDeck(run);
    const node = markProgress(run, 7);
    node.kind = 'battle';
    state.combat = startCombat(run, 'battle');
    // Arrange a rich, readable board: poison ticking, block up, intent showing.
    state.combat.enemies.forEach((e, i) => { e.poison = i === 0 ? 4 : 0; e.vuln = i === 0 ? 2 : 0; });
    state.combat.playerBlock = 9;
    state.combat.strength = 2;
    state.banner = 'Floor 7 — Battle';
    state.screen = 'combat';
  } else if (shot === 'reward') {
    midRunDeck(run);
    markProgress(run, 8);
    state.rewards = combatRewards(run, 'elite');
    state.screen = 'reward';
  } else if (shot === 'boss') {
    midRunDeck(run);
    run.deck.push(makeCard('meteor'), { id: 'inferno_form', upgraded: true }, makeCard('phoenix_down'));
    run.relics.push('phoenix_feather', 'thorn_crown');
    run.hp = 63;
    const node = markProgress(run, 13);
    node.kind = 'boss';
    state.combat = startCombat(run, 'boss');
    state.combat.enemies[0].hp = 118;
    state.combat.enemies[0].poison = 6;
    state.combat.playerBlock = 14;
    state.combat.strength = 4;
    state.banner = 'Vexalith, the Pyre Dragon';
    state.screen = 'combat';
  }
  return state;
}
