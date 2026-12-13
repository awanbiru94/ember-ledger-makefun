// Deterministic staged poses for screenshots (?shot=battle|map|reward|boss):
// real states of the game's own rules, frozen for the camera.
import { enterRoom, availableRooms } from './state.js';

function enterKind(state, kind) {
  for (const row of state.map) {
    for (const node of row) {
      if (node.kind === kind) {
        state.currentNode = null;
        // Make the node reachable by standing on a parent, or directly.
        const parent = state.map.flat().find((n) => n.next.includes(node));
        if (parent) { parent.visited = true; state.currentNode = parent; }
        return enterRoom(state, node);
      }
    }
  }
  return false;
}

export function poseShot(state, name) {
  state.frozen = true;
  state.deck.push('compound', 'kindle', 'burnNotice', 'vault');
  state.gold = 164;
  state.hp = 58;
  if (name === 'map') {
    state.phase = 'map';
    // Walk a plausible route so the map shows progress + choices.
    let node = availableRooms(state)[1] || availableRooms(state)[0];
    for (let i = 0; i < 3 && node; i++) {
      node.visited = true;
      state.currentNode = node;
      state.roomsCleared++;
      node = node.next[0];
    }
    state.log = ['Compound Interest added to your deck (15 cards).',
      'Victory! +31 gold. Choose a card for your deck.',
      'Audit Wraith is written off. ☠️', '— Turn 4: energy refilled, hand drawn. —'];
    return;
  }
  if (name === 'reward') {
    state.phase = 'reward';
    state.reward = { gold: 31, choices: ['compound', 'phoenixClause', 'burnNotice'], relic: null };
    state.log = ['Victory! +31 gold. Choose a card for your deck.',
      'Audit Wraith is written off. ☠️', '☠️ Poison deals 3 to Audit Wraith.'];
    return;
  }
  if (name === 'boss') {
    enterKind(state, 'boss');
    state.battle.turn = 3;
    state.battle.enemies[0].maxHp = 115;
    state.battle.enemies[0].hp = 94;
    state.battle.enemies[0].poison = 4;
    state.battle.enemies[0].vulnerable = 2;
    state.battle.block = 11;
    state.battle.strength = 2;
    state.battle.hand = ['finalAudit', 'compound', 'vault', 'emberJab', 'quickClause'];
    state.log = ['THE ARCHIVIST blocks the shelf!', 'Strength +2 (now 2).',
      '☠️ Poison deals 4 to THE ARCHIVIST.', 'Vault: gain 12 Block, draw 1.'];
    return;
  }
  // Default 'battle': mid-fight, two intents showing, a drafted hand.
  state.map[2][0].kind = 'battle';
  state.currentNode = state.map[1][0];
  state.currentNode.visited = true;
  enterRoom(state, state.map[2].find((n) => state.currentNode.next.includes(n)) || state.map[2][0]);
  if (!state.battle || state.battle.enemies.length < 2) {
    // Force a two-enemy shelf for the cover shot.
    state.currentNode = null;
    state.phase = 'map';
    enterKind(state, 'elite');
  }
  state.battle.turn = 3;
  state.battle.block = 8;
  state.battle.strength = 2;
  state.battle.enemies[0].hp = Math.max(9, state.battle.enemies[0].hp - 17);
  state.battle.enemies[0].poison = 3;
  if (state.battle.enemies[1]) state.battle.enemies[1].vulnerable = 2;
  state.battle.hand = ['compound', 'emberJab', 'ironTerms', 'quickClause', 'kindle'];
  state.battle.discardPile = ['strike', 'guard', 'strike'];
  state.selectedCard = 0;
  state.log = ['Compound Interest: 4×3 into the warden.', '☠️ Poison deals 3 at end of turn.',
    'Kindle: Strength +2 (now 2).', '— Turn 3: energy refilled, hand drawn. —'];
}
