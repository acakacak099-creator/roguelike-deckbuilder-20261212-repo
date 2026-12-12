// Keyboard controls: 1-9 select/play hand cards, E ends the turn,
// D toggles the deck view, Esc cancels a target selection.
export function bindKeyboard(actions) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') actions.clickCard(Number(key) - 1);
    else if (key === 'e' || key === ' ') { event.preventDefault(); actions.endTurn(); }
    else if (key === 'd') actions.toggleDeck();
    else if (key === 'escape') actions.cancelSelection();
  });
}
