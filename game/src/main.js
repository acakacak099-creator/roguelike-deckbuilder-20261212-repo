// Emberfall Descent — boot and screen glue. Owns the mutable game state,
// wires render.js actions to combat.js / run.js, and paces enemy turns.
import { cardDef } from './cards.js';
import { canPlay, endTurn as combatEndTurn, playCard, startCombat, usePotion } from './combat.js';
import { bindKeyboard } from './input.js';
import { floatEvents, render } from './render.js';
import { makeRng, seedFromQuery } from './rng.js';
import { EVENTS, applyRewards, combatRewards, newRun, shopStock } from './run.js';
import { setupShot } from './shots.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const query = new URLSearchParams(location.search);
const seed = seedFromQuery();

const state = {
  seed, run: null, screen: 'title', combat: null, selectedCard: null,
  rewards: null, shop: null, event: null, eventResult: null,
  showDeck: false, busy: false, toast: null, banner: null, won: false,
  pickTitle: '', pickSub: '', pickFilter: null, pickCancellable: false, pickReturn: 'map', pickMode: null,
};

function draw() { render(app, state, actions); }

function toast(text) {
  state.toast = text;
  draw();
  setTimeout(() => { if (state.toast === text) { state.toast = null; draw(); } }, 2400);
}

function banner(text) {
  state.banner = text;
  draw();
  setTimeout(() => { if (state.banner === text) { state.banner = null; draw(); } }, 1500);
}

function afterCombat() {
  const run = state.run, combat = state.combat;
  run.stats.turns += combat.turn;
  if (!combat.won) {
    state.won = false;
    state.screen = 'end';
    sfx.lose();
    draw();
    return;
  }
  run.stats.kills += combat.enemies.length;
  run.stats.combats++;
  if (combat.kind === 'boss') {
    state.won = true;
    state.screen = 'end';
    sfx.win();
    draw();
    return;
  }
  state.rewards = combatRewards(run, combat.kind);
  state.screen = 'reward';
  sfx.win();
  draw();
}

const actions = {
  startRun() {
    sfx.click();
    state.run = newRun(makeRng(seed), seed);
    state.screen = 'map';
    draw();
  },
  newRun() {
    const nextSeed = Math.floor(Math.random() * 900000) + 100000;
    location.search = `?seed=${nextSeed}`;
  },
  toggleDeck() {
    if (!state.run) return;
    state.showDeck = !state.showDeck;
    draw();
  },
  cancelSelection() {
    state.selectedCard = null;
    if (state.showDeck) state.showDeck = false;
    draw();
  },
  enterNode(node) {
    const run = state.run;
    sfx.click();
    run.currentNode = node;
    run.floor = node.floor;
    node.done = true;
    state.selectedCard = null;
    if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
      state.combat = startCombat(run, node.kind);
      state.screen = 'combat';
      draw();
      banner(node.kind === 'boss' ? 'Vexalith, the Pyre Dragon'
        : node.kind === 'elite' ? `Floor ${node.floor} — Elite!` : `Floor ${node.floor} — Battle`);
    } else if (node.kind === 'rest') { state.screen = 'rest'; draw(); }
    else if (node.kind === 'shop') { state.shop = shopStock(run); state.screen = 'shop'; draw(); }
    else if (node.kind === 'treasure') {
      state.rewards = combatRewards(run, 'elite');
      state.screen = 'reward';
      draw();
      toast('🎁 A cache of the tower\'s old plunder!');
    } else { // event
      state.event = run.rng.pick(EVENTS);
      state.eventResult = null;
      state.screen = 'event';
      draw();
    }
  },
  leaveRoom() {
    state.screen = 'map';
    state.eventResult = null;
    draw();
  },
  clickCard(index) {
    if (state.screen !== 'combat' || state.busy || state.showDeck) return;
    const combat = state.combat;
    const card = combat.hand[index];
    if (!card) return;
    if (!canPlay(combat, card)) { toast('Not enough Energy!'); return; }
    const def = cardDef(card);
    if (def.target === 'enemy' && combat.enemies.filter((e) => e.hp > 0).length > 1) {
      state.selectedCard = state.selectedCard === index ? null : index;
      draw();
      if (state.selectedCard != null) toast('Choose a target 🎯');
      return;
    }
    actions.playSelected(null, index);
  },
  playSelected(targetIndex, handIndex = state.selectedCard) {
    if (handIndex == null || state.busy) return;
    const run = state.run, combat = state.combat;
    const def = cardDef(combat.hand[handIndex]);
    state.selectedCard = null;
    const events = playCard(run, combat, handIndex, targetIndex);
    run.stats.cardsPlayed++;
    sfx.card();
    if (events.some((e) => e.kind === 'dmg' && e.amount > 0)) setTimeout(sfx.hit, 60);
    if (events.some((e) => e.kind === 'heal')) sfx.heal();
    draw();
    floatEvents(app, events);
    if (combat.over) { state.busy = true; setTimeout(() => { state.busy = false; afterCombat(); }, 900); }
    void def;
  },
  usePotion(index) {
    if (state.screen !== 'combat' || state.busy) return;
    const events = usePotion(state.run, state.combat, index, null);
    sfx.coin();
    draw();
    floatEvents(app, events);
    if (state.combat.over) { state.busy = true; setTimeout(() => { state.busy = false; afterCombat(); }, 900); }
  },
  endTurn() {
    if (state.screen !== 'combat' || state.busy || state.combat.over) return;
    state.selectedCard = null;
    state.busy = true;
    const events = combatEndTurn(state.run, state.combat);
    draw();
    floatEvents(app, events);
    if (events.some((e) => e.kind === 'pdmg' && e.amount > 0)) sfx.hurt();
    setTimeout(() => {
      state.busy = false;
      if (state.combat.over) afterCombat();
      else draw();
    }, 750);
  },
  takeReward(card) {
    applyRewards(state.run, state.rewards, card);
    sfx.coin();
    state.rewards = null;
    state.screen = 'map';
    draw();
  },
  restHeal() {
    const run = state.run;
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    sfx.heal();
    state.screen = 'map';
    draw();
    toast('You rest by the embers. HP restored.');
  },
  restSmith() {
    state.pickTitle = '⚒️ Smith — Upgrade a Card';
    state.pickSub = 'Choose a card to upgrade for the rest of the run.';
    state.pickFilter = (card) => !card.upgraded;
    state.pickCancellable = true;
    state.pickReturn = 'rest';
    state.pickMode = 'upgrade';
    state.screen = 'pickCard';
    draw();
  },
  buyItem(index) {
    const run = state.run;
    const item = state.shop[index];
    if (!item || item.sold) return;
    if (run.gold < item.price) { toast('Not enough gold!'); return; }
    if (item.kind === 'remove') {
      state.pickTitle = '✂️ Card Removal';
      state.pickSub = `Choose a card to remove (${item.price} gold).`;
      state.pickFilter = null;
      state.pickCancellable = true;
      state.pickReturn = 'shop';
      state.pickMode = 'remove';
      state.pendingRemove = item;
      state.screen = 'pickCard';
      draw();
      return;
    }
    run.gold -= item.price;
    item.sold = true;
    if (item.kind === 'card') run.deck.push(item.card);
    else if (item.kind === 'relic') run.relics.push(item.relic);
    else if (item.kind === 'potion') run.potions.push(item.potion);
    sfx.coin();
    draw();
  },
  pickCard(deckIndex) {
    const run = state.run;
    if (state.pickMode === 'upgrade') {
      run.deck[deckIndex].upgraded = true;
      sfx.coin();
      state.screen = 'map';
      draw();
      toast('Card upgraded! It shines with ember-light.');
    } else if (state.pickMode === 'remove') {
      run.gold -= state.pendingRemove.price;
      state.pendingRemove.sold = true;
      run.deck.splice(deckIndex, 1);
      sfx.coin();
      state.screen = 'shop';
      draw();
    }
  },
  cancelPick() {
    state.screen = state.pickReturn;
    draw();
  },
  eventChoice(index) {
    const choice = state.event.choices[index];
    if (!choice.can(state.run)) return;
    state.eventResult = choice.apply(state.run);
    sfx.coin();
    draw();
  },
};

bindKeyboard(actions);

const shot = query.get('shot');
if (shot) {
  state.run = newRun(makeRng(seed), seed);
  setupShot(state, shot);
}
draw();
