// All DOM rendering: top bar, title, map, combat arena, hand of cards and
// the between-combat panels. main.js owns state and passes action callbacks.
import { ACT_NAME, GAME_TITLE, PLAYER_NAME, PLAYER_SPRITE } from './config.js';
import { cardDef, cardLabel } from './cards.js';
import { canPlay, intentClass, intentText, POTIONS } from './combat.js';
import { kindIcon, kindLabel } from './mapgen.js';
import { RELICS } from './relics.js';
import { reachableNodes } from './run.js';

const el = (tag, cls, html) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html != null) node.innerHTML = html;
  return node;
};

export function cardElement(card, opts = {}) {
  const def = cardDef(card);
  const node = el('div', `card ${def.type}${def.rarity === 'rare' ? ' rare' : ''}${opts.cls ? ' ' + opts.cls : ''}`);
  if (opts.rotation != null) node.style.transform = `rotate(${opts.rotation}deg) translateY(${Math.abs(opts.rotation) * 1.6}px)`;
  node.innerHTML =
    `<div class="cost">${def.cost}</div>` +
    `<div class="cname">${cardLabel(card)}</div>` +
    `<div class="ctype">${def.type} · ${def.rarity}</div>` +
    `<div class="cart">${def.art}</div>` +
    `<div class="ctext">${def.text}</div>` +
    (opts.keyHint ? `<div class="keyhint">[${opts.keyHint}]</div>` : '');
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  return node;
}

function topBar(state, actions) {
  const run = state.run;
  const bar = el('div'); bar.id = 'topbar';
  bar.append(el('span', 'title', `🔥 ${GAME_TITLE}`));
  if (run) {
    bar.append(el('span', 'stat', `❤️ <b>${Math.max(0, run.hp)}/${run.maxHp}</b>`));
    bar.append(el('span', 'stat', `🪙 <b>${run.gold}</b>`));
    bar.append(el('span', 'stat', `🗺️ Floor <b>${run.floor || '—'}</b>`));
    bar.append(el('span', 'stat', `🃏 Deck <b>${run.deck.length}</b>`));
    const relics = el('div'); relics.id = 'relicbar';
    for (const id of run.relics) {
      const chip = el('div', 'relic-chip', RELICS[id].icon);
      chip.title = `${RELICS[id].name} — ${RELICS[id].text}`;
      relics.append(chip);
    }
    bar.append(relics);
    bar.append(el('span', 'spacer'));
    const deckBtn = el('button', 'barbtn', 'View Deck (D)');
    deckBtn.addEventListener('click', actions.toggleDeck);
    bar.append(deckBtn);
  } else {
    bar.append(el('span', 'spacer'));
  }
  return bar;
}

function embers(app) {
  for (let i = 0; i < 26; i++) {
    const e = el('div', 'ember');
    const size = 3 + Math.random() * 5;
    e.style.cssText = `left:${Math.random() * 100}%;bottom:-10px;width:${size}px;height:${size}px;` +
      `animation-duration:${7 + Math.random() * 9}s;animation-delay:${-Math.random() * 10}s`;
    app.append(e);
  }
}

export function render(app, state, actions) {
  app.innerHTML = '';
  embers(app);
  app.append(topBar(state, actions));
  const toast = el('div'); toast.id = 'toast';
  if (state.toast) { toast.textContent = state.toast; toast.style.opacity = '1'; }
  app.append(toast);
  const screens = { title: titleScreen, map: mapScreen, combat: combatScreen, reward: rewardScreen,
    rest: restScreen, shop: shopScreen, event: eventScreen, end: endScreen, pickCard: pickCardScreen };
  screens[state.screen](app, state, actions);
  if (state.showDeck) deckOverlay(app, state, actions);
}

function titleScreen(app, state, actions) {
  const s = el('div', 'screen');
  s.append(el('h1', 'big', GAME_TITLE));
  s.append(el('div', 'subtitle', 'Climb the Burning Tower. Build your deck. Slay Vexalith, the Pyre Dragon.'));
  const menu = el('div', 'menu');
  const start = el('button', 'bigbtn', '▶ Begin the Descent');
  start.addEventListener('click', actions.startRun);
  menu.append(start);
  s.append(menu);
  s.append(el('div', 'howto',
    `<b>How to play:</b> Choose a path up the map of rooms — battles, elites, rests, shops and mysteries. ` +
    `In combat you have <b>3 Energy</b> and a hand of 5 cards each turn. Enemies show their <b>intent</b> above ` +
    `their heads: plan Block before a big hit lands. Win fights to add cards, relics and gold to your run; ` +
    `rest to heal or upgrade a card. Click a card, then click its target — or use keys <b>1–9</b> and <b>E</b> to end turn. ` +
    `Death ends the run. Every seed is a different tower.`));
  s.append(el('div', 'seedline', `Seed ${state.seed} · ${ACT_NAME} · 13 floors · one dragon`));
  app.append(s);
}

function mapScreen(app, state, actions) {
  const run = state.run;
  const s = el('div', 'screen');
  const wrap = el('div', 'mapwrap');
  wrap.append(el('div', 'maphead', ACT_NAME));
  wrap.append(el('div', 'mapsub', run.currentNode ? 'Choose your next room — the tower burns below you.' : 'Choose where your climb begins.'));
  const rows = run.map;
  const top = 86, bottom = 706;
  const yFor = (floor) => bottom - ((floor - 1) / (rows.length - 1)) * (bottom - top);
  const xFor = (node) => 90 + node.x * 1020;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'maplines');
  const open = new Set(reachableNodes(run).map((n) => n.id));
  for (const row of rows) for (const node of row) {
    for (const nextId of node.next) {
      const target = rows.flat().find((n) => n.id === nextId);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', xFor(node)); line.setAttribute('y1', yFor(node.floor));
      line.setAttribute('x2', xFor(target)); line.setAttribute('y2', yFor(target.floor));
      const hot = run.currentNode?.id === node.id && open.has(nextId);
      line.setAttribute('stroke', hot ? '#ffb347' : '#6e4a5a');
      line.setAttribute('stroke-width', hot ? '4' : '2');
      line.setAttribute('stroke-dasharray', hot ? '' : '5 6');
      svg.append(line);
    }
  }
  wrap.append(svg);
  for (const row of rows) for (const node of row) {
    const cls = ['node', node.kind === 'boss' ? 'boss' : '',
      node.done ? 'done' : '', run.currentNode?.id === node.id ? 'here' : '',
      open.has(node.id) ? 'open' : ''].join(' ');
    const nodeEl = el('div', cls, `${kindIcon(node.kind)}<span class="nlabel">${kindLabel(node.kind)}</span>`);
    nodeEl.style.left = `${xFor(node)}px`;
    nodeEl.style.top = `${yFor(node.floor)}px`;
    if (open.has(node.id)) nodeEl.addEventListener('click', () => actions.enterNode(node));
    wrap.append(nodeEl);
  }
  s.append(wrap);
  app.append(s);
}

function statusChips(fighter, isPlayer) {
  const wrap = el('div', 'statuses');
  const add = (icon, label, value) => { if (value > 0) wrap.append(el('span', 'status', `${icon} ${label} ${value}`)); };
  add('💪', 'Strength', fighter.strength);
  add('☠️', 'Poison', fighter.poison);
  add('💥', 'Vulnerable', fighter.vuln);
  add('🌀', 'Weak', fighter.weak);
  if (isPlayer) { add('🖤', 'Plated', fighter.plated); add('👹', 'Inferno', fighter.demonForm); }
  return wrap;
}

function fighterElement(state, actions, enemy, index) {
  const combat = state.combat;
  const wrap = el('div', 'fighter' + (enemy.hp <= 0 ? ' dead' : ''));
  wrap.style.right = `${70 + index * 245}px`;
  wrap.dataset.enemy = index;
  if (enemy.hp > 0) {
    const intent = el('div', `intent ${intentClass(enemy)}`, intentText(enemy));
    intent.title = 'What this enemy will do on its turn';
    wrap.append(intent);
  }
  wrap.append(el('div', 'sprite', enemy.sprite));
  wrap.append(el('div', 'fname', enemy.name));
  const bar = el('div', 'hpbar');
  const fill = el('div', 'hpfill');
  fill.style.width = `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%`;
  bar.append(fill, el('div', 'hptext', `${Math.max(0, enemy.hp)} / ${enemy.maxHp}`));
  wrap.append(bar);
  if (enemy.block > 0) wrap.append(el('div', 'blockchip', `🛡️ ${enemy.block} Block`));
  wrap.append(statusChips(enemy, false));
  if (state.selectedCard != null && enemy.hp > 0) {
    const def = cardDef(combat.hand[state.selectedCard]);
    if (def.target === 'enemy') {
      wrap.classList.add('targetable');
      wrap.addEventListener('click', () => actions.playSelected(index));
    }
  }
  return wrap;
}

function combatScreen(app, state, actions) {
  const run = state.run, combat = state.combat;
  const arena = el('div'); arena.id = 'arena';
  arena.append(el('div', 'floorline'));
  const banner = el('div'); banner.id = 'banner';
  if (state.banner) { banner.textContent = state.banner; banner.style.opacity = '1'; }
  arena.append(banner);
  // Player on the left.
  const player = el('div', 'fighter');
  player.style.left = '90px';
  player.dataset.player = '1';
  player.append(el('div', 'intent calm', `Turn ${combat.turn}`));
  player.append(el('div', 'sprite', PLAYER_SPRITE));
  player.append(el('div', 'fname', PLAYER_NAME));
  const bar = el('div', 'hpbar');
  const fill = el('div', 'hpfill');
  fill.style.width = `${Math.max(0, (run.hp / run.maxHp) * 100)}%`;
  bar.append(fill, el('div', 'hptext', `${Math.max(0, run.hp)} / ${run.maxHp}`));
  player.append(bar);
  if (combat.playerBlock > 0) player.append(el('div', 'blockchip', `🛡️ ${combat.playerBlock} Block`));
  player.append(statusChips(combat, true));
  arena.append(player);
  combat.enemies.forEach((enemy, i) => arena.append(fighterElement(state, actions, enemy, i)));
  app.append(arena);

  const zone = el('div'); zone.id = 'handzone';
  const energy = el('div'); energy.id = 'energy';
  energy.innerHTML = `<div><div class="enum">${combat.energy}</div><div class="elabel">ENERGY</div></div>`;
  zone.append(energy);
  // Potions beside the energy orb.
  run.potions.forEach((potion, i) => {
    const btn = el('button', 'barbtn', `${POTIONS[potion].icon} ${POTIONS[potion].name}`);
    btn.title = POTIONS[potion].text;
    btn.style.cssText = `position:absolute;left:30px;bottom:${196 + i * 46}px;z-index:23;font-size:15px`;
    btn.addEventListener('click', () => actions.usePotion(i));
    zone.append(btn);
  });
  const endBtn = el('button', '', 'End Turn ⏭ (E)');
  endBtn.id = 'endturn';
  endBtn.disabled = combat.over || state.busy;
  endBtn.addEventListener('click', actions.endTurn);
  zone.append(endBtn);
  const piles = el('div'); piles.id = 'piles';
  piles.append(el('div', 'pile', `<div>Draw<b>${combat.drawPile.length}</b></div>`));
  piles.append(el('div', 'pile', `<div>Discard<b>${combat.discardPile.length}</b></div>`));
  zone.append(piles);
  const hand = el('div'); hand.id = 'hand';
  const mid = (combat.hand.length - 1) / 2;
  combat.hand.forEach((card, i) => {
    const playable = canPlay(combat, card) && !state.busy;
    const node = cardElement(card, {
      rotation: (i - mid) * 3.2, keyHint: i + 1,
      cls: `${playable ? '' : 'unplayable'}${state.selectedCard === i ? ' selected' : ''}`,
      onClick: () => actions.clickCard(i),
    });
    hand.append(node);
  });
  zone.append(hand);
  app.append(zone);
}

function rewardScreen(app, state, actions) {
  const s = el('div', 'screen');
  const panel = el('div', 'panel');
  const r = state.rewards;
  panel.append(el('h2', '', 'Victory!'));
  const bits = [`🪙 +${r.gold} gold`];
  if (r.relic) bits.push(`${RELICS[r.relic].icon} Relic: ${RELICS[r.relic].name}`);
  if (r.potion) bits.push(`${POTIONS[r.potion].icon} ${POTIONS[r.potion].name}`);
  panel.append(el('div', 'psub', bits.join(' · ') + ' — choose a card to add to your deck:'));
  const choices = el('div', 'choices');
  r.cards.forEach((card) => choices.append(cardElement(card, { onClick: () => actions.takeReward(card) })));
  panel.append(choices);
  const skip = el('button', 'skipbtn', 'Skip — keep the deck lean');
  skip.addEventListener('click', () => actions.takeReward(null));
  panel.append(skip);
  s.append(panel);
  app.append(s);
}

function restScreen(app, state, actions) {
  const s = el('div', 'screen');
  const panel = el('div', 'panel');
  panel.append(el('h2', '', '🔥 Rest Site'));
  panel.append(el('div', 'psub', 'A pocket of calm in the burning tower. The dragon waits above.'));
  const choices = el('div', 'choices');
  const heal = Math.floor(state.run.maxHp * 0.3);
  const restBtn = el('button', 'choicebtn', `<span class="cicon">🛏️</span>Rest<small>Heal ${heal} HP (30% of max).</small>`);
  restBtn.addEventListener('click', actions.restHeal);
  const smithBtn = el('button', 'choicebtn', '<span class="cicon">⚒️</span>Smith<small>Upgrade a card in your deck.</small>');
  smithBtn.addEventListener('click', actions.restSmith);
  choices.append(restBtn, smithBtn);
  panel.append(choices);
  s.append(panel);
  app.append(s);
}

function shopScreen(app, state, actions) {
  const s = el('div', 'screen');
  const panel = el('div', 'panel');
  panel.append(el('h2', '', '🛒 The Ash Merchant'));
  panel.append(el('div', 'psub', `"Everything must burn, darling. You have 🪙 ${state.run.gold}."`));
  const row = el('div', 'shoprow');
  state.shop.forEach((item, i) => {
    const wrap = el('div', 'shopitem' + (item.sold ? ' sold' : ''));
    if (item.kind === 'card') {
      wrap.append(cardElement(item.card, { onClick: () => actions.buyItem(i) }));
    } else if (item.kind === 'relic') {
      const btn = el('button', 'choicebtn', `<span class="cicon">${RELICS[item.relic].icon}</span>${RELICS[item.relic].name}<small>${RELICS[item.relic].text}</small>`);
      btn.style.width = '230px';
      btn.addEventListener('click', () => actions.buyItem(i));
      wrap.append(btn);
    } else if (item.kind === 'potion') {
      const btn = el('button', 'choicebtn', `<span class="cicon">${POTIONS[item.potion].icon}</span>${POTIONS[item.potion].name}<small>${POTIONS[item.potion].text}</small>`);
      btn.style.width = '230px';
      btn.addEventListener('click', () => actions.buyItem(i));
      wrap.append(btn);
    } else {
      const btn = el('button', 'choicebtn', '<span class="cicon">✂️</span>Card Removal<small>Remove a card from your deck.</small>');
      btn.style.width = '230px';
      btn.addEventListener('click', () => actions.buyItem(i));
      wrap.append(btn);
    }
    wrap.append(el('div', 'price', item.sold ? 'SOLD' : `🪙 ${item.price}`));
    row.append(wrap);
  });
  panel.append(row);
  const leave = el('button', 'skipbtn', 'Leave the shop →');
  leave.addEventListener('click', actions.leaveRoom);
  panel.append(leave);
  s.append(panel);
  app.append(s);
}

function eventScreen(app, state, actions) {
  const s = el('div', 'screen');
  const panel = el('div', 'panel');
  const ev = state.event;
  panel.append(el('h2', '', `${ev.icon} ${ev.title}`));
  panel.append(el('div', 'psub', state.eventResult || ev.text));
  if (state.eventResult) {
    const go = el('button', 'bigbtn', 'Continue →');
    go.addEventListener('click', actions.leaveRoom);
    panel.append(go);
  } else {
    const choices = el('div', 'choices');
    ev.choices.forEach((choice, i) => {
      const btn = el('button', 'choicebtn', `${choice.label}<small>${choice.detail}</small>`);
      if (!choice.can(state.run)) { btn.disabled = true; btn.style.opacity = '.4'; }
      btn.addEventListener('click', () => actions.eventChoice(i));
      choices.append(btn);
    });
    panel.append(choices);
  }
  s.append(panel);
  app.append(s);
}

function pickCardScreen(app, state, actions) {
  const s = el('div', 'screen');
  const panel = el('div', 'panel');
  panel.append(el('h2', '', state.pickTitle));
  panel.append(el('div', 'psub', state.pickSub));
  const grid = el('div', 'deckgrid');
  state.run.deck.forEach((card, i) => {
    if (state.pickFilter && !state.pickFilter(card)) return;
    grid.append(cardElement(card, { onClick: () => actions.pickCard(i) }));
  });
  panel.append(grid);
  if (state.pickCancellable) {
    const cancel = el('button', 'skipbtn', 'Cancel');
    cancel.addEventListener('click', actions.cancelPick);
    panel.append(cancel);
  }
  s.append(panel);
  app.append(s);
}

function endScreen(app, state, actions) {
  const run = state.run;
  const s = el('div', 'screen');
  const panel = el('div', 'panel');
  panel.append(el('h1', 'big', state.won ? '🏆 The Tower Falls Silent' : '💀 The Embers Claim You'));
  panel.append(el('div', 'subtitle', state.won
    ? 'Vexalith is ash. Sera descends through cooling stone, deck in hand.'
    : `The climb ends on floor ${run.floor}. The tower keeps your deck — this time.`));
  const grid = el('div', 'statgrid');
  const stat = (label, value) => grid.append(el('div', 'statbox', `<b>${value}</b>${label}`));
  stat('Floor reached', run.floor);
  stat('Enemies slain', run.stats.kills);
  stat('Cards in deck', run.deck.length);
  stat('Relics held', run.relics.length);
  stat('Gold earned', run.stats.goldEarned);
  stat('Seed', run.seed);
  panel.append(grid);
  const again = el('button', 'bigbtn', '↻ New Run (new seed)');
  again.addEventListener('click', actions.newRun);
  panel.append(again);
  s.append(panel);
  app.append(s);
}

function deckOverlay(app, state, actions) {
  const overlay = el('div'); overlay.id = 'overlay';
  overlay.append(el('h2', '', `Your Deck — ${state.run.deck.length} cards`));
  const grid = el('div', 'deckgrid');
  const sorted = [...state.run.deck].sort((a, b) => cardLabel(a).localeCompare(cardLabel(b)));
  sorted.forEach((card) => grid.append(cardElement(card)));
  overlay.append(grid);
  const close = el('button', 'skipbtn', 'Close (D)');
  close.style.display = 'block';
  close.style.margin = '26px auto';
  close.addEventListener('click', actions.toggleDeck);
  overlay.append(close);
  app.append(overlay);
}

export function floatEvents(app, events) {
  for (const ev of events) {
    let anchor = null;
    if (ev.target != null) anchor = app.querySelector(`[data-enemy="${ev.target}"]`);
    else if (ev.kind === 'pdmg' || ev.kind === 'heal') anchor = app.querySelector('[data-player="1"]');
    if (!anchor || ev.kind === 'kill') continue;
    const rect = anchor.getBoundingClientRect();
    const appRect = app.getBoundingClientRect();
    const node = el('div', 'floatnum');
    node.style.left = `${rect.left - appRect.left + rect.width / 2 - 20 + (Math.random() * 40 - 20)}px`;
    node.style.top = `${rect.top - appRect.top + 30}px`;
    if (ev.kind === 'heal') { node.textContent = `+${ev.amount}`; node.style.color = '#8fe88f'; }
    else if (ev.kind === 'poison') { node.textContent = `☠️${ev.amount}`; node.style.color = '#b6e86a'; }
    else if (ev.amount === 0) { node.textContent = 'Blocked'; node.style.color = '#9fc8e8'; node.style.fontSize = '26px'; }
    else { node.textContent = `-${ev.amount}`; node.style.color = ev.kind === 'pdmg' ? '#ff8a7a' : '#ffd98a'; }
    app.append(node);
    setTimeout(() => node.remove(), 1050);
    anchor.classList.add('hit');
    setTimeout(() => anchor.classList.remove('hit'), 340);
  }
}
