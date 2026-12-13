// Run and battle rules: build a deck room by room, spend energy against
// telegraphed intents, and burn the Archivist's ledger at the top.
import { CARDS, startingDeck, rewardPool, cardPrice } from './cards.js';
import { encounterFor, currentIntent } from './enemies.js';
import { generateMap, reachableNodes } from './mapgen.js';
import { START_HP, START_GOLD, ENERGY_PER_TURN, HAND_SIZE } from './config.js';
import { makeRng, shuffle, clamp, pick } from './random.js';
import { sfx } from './audio.js';

export function newRun(seed) {
  const rng = makeRng(seed);
  const state = {
    phase: 'title', seed, rng,
    hp: START_HP, maxHp: START_HP, gold: START_GOLD,
    deck: startingDeck(), relics: ['Ember Bookmark'],
    map: generateMap(rng), currentNode: null, roomsCleared: 0,
    battle: null, reward: null, shop: null, message: null,
    log: ['The library is burning. Collect what it owes you.'],
    frozen: false, selectedCard: -1, hoverCard: -1,
  };
  return state;
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 5);
}

export function availableRooms(state) {
  return reachableNodes(state.map, state.currentNode);
}

export function enterRoom(state, node) {
  if (!availableRooms(state).includes(node)) return false;
  node.visited = true;
  state.currentNode = node;
  state.roomsCleared++;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startBattle(state, node);
  } else if (node.kind === 'rest') {
    state.phase = 'rest';
    log(state, 'A quiet alcove. The fire is, for once, friendly.');
  } else if (node.kind === 'shop') {
    state.phase = 'shop';
    state.shop = shuffle(state.rng, [...rewardPool()]).slice(0, 3)
      .map((id) => ({ id, price: cardPrice(id), sold: false }));
    log(state, 'The Quartermaster of Ashes opens her ledger.');
  } else if (node.kind === 'treasure') {
    state.phase = 'treasure';
    const gold = 45 + Math.floor(state.rng() * 40);
    state.gold += gold;
    state.message = { title: '🎁 TREASURE', body: `A strongbox of unburned coin: +${gold} gold.` };
    sfx.coin();
    log(state, `Treasure: +${gold} gold.`);
  }
  return true;
}

function startBattle(state, node) {
  const enemies = encounterFor(node.kind, state.rng, node.row);
  state.battle = {
    kind: node.kind, enemies, turn: 1,
    drawPile: shuffle(state.rng, [...state.deck]),
    hand: [], discardPile: [], exhaustPile: [],
    energy: ENERGY_PER_TURN, block: 0, strength: 0, weak: 0,
  };
  state.phase = 'battle';
  state.selectedCard = -1;
  drawCards(state, HAND_SIZE);
  log(state, `${enemies.map((e) => e.name).join(' + ')} blocks the shelf!`);
}

export function drawCards(state, count) {
  const b = state.battle;
  for (let i = 0; i < count; i++) {
    if (!b.drawPile.length) {
      if (!b.discardPile.length) return;
      b.drawPile = shuffle(state.rng, b.discardPile);
      b.discardPile = [];
      log(state, 'Discard reshuffled into the deck.');
    }
    if (b.hand.length < 10) b.hand.push(b.drawPile.pop());
  }
}

function damageEnemy(state, enemy, amount) {
  let dmg = amount;
  if (enemy.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  enemy.flash = 0.35;
  if (dmg > 0) log(state, `${enemy.name} takes ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (enemy.hp <= 0) log(state, `${enemy.name} is written off. ☠️`);
  return dmg;
}

function damagePlayer(state, amount) {
  const b = state.battle;
  const blocked = Math.min(b.block, amount);
  b.block -= blocked;
  const dmg = amount - blocked;
  state.hp -= dmg;
  if (dmg > 0) { sfx.hurt(); log(state, `You take ${dmg} damage${blocked ? ` (${blocked} blocked)` : ''}.`); }
  else if (amount > 0) { sfx.block(); log(state, `Blocked all ${amount}.`); }
  if (state.hp <= 0) {
    state.hp = 0;
    state.phase = 'defeat';
    sfx.defeat();
    log(state, 'Your page burns. The debt stands.');
  }
}

export function cardNeedsTarget(cardId) {
  const fx = CARDS[cardId].fx;
  return Boolean((fx.dmg || fx.poison || fx.weak || fx.vulnerable) && !fx.aoe);
}

export function playCard(state, handIndex, targetIndex = 0) {
  const b = state.battle;
  if (!b || state.phase !== 'battle') return false;
  const cardId = b.hand[handIndex];
  if (!cardId) return false;
  const card = CARDS[cardId];
  if (card.cost > b.energy) { log(state, `Not enough energy for ${card.name}.`); return false; }
  const alive = b.enemies.filter((e) => e.hp > 0);
  if (!alive.length) return false;
  const target = b.enemies[targetIndex]?.hp > 0 ? b.enemies[targetIndex] : alive[0];
  b.energy -= card.cost;
  b.hand.splice(handIndex, 1);
  state.selectedCard = -1;
  sfx.card();
  const fx = card.fx;
  const targets = fx.aoe ? alive : [target];
  if (fx.dmg) {
    for (const enemy of targets) {
      for (let hit = 0; hit < (fx.hits || 1); hit++) {
        let dmg = fx.dmg + b.strength;
        if (b.weak > 0) dmg = Math.floor(dmg * 0.75);
        damageEnemy(state, enemy, Math.max(0, dmg));
      }
    }
    sfx.hit();
  }
  for (const enemy of targets) {
    if (fx.poison) { enemy.poison += fx.poison; sfx.poison(); log(state, `${enemy.name} poisoned (${enemy.poison}).`); }
    if (fx.weak) enemy.weak += fx.weak;
    if (fx.vulnerable) enemy.vulnerable += fx.vulnerable;
  }
  if (fx.block) { b.block += fx.block; sfx.block(); }
  if (fx.strength) { b.strength += fx.strength; log(state, `Strength +${fx.strength} (now ${b.strength}).`); }
  if (fx.heal) state.hp = clamp(state.hp + fx.heal, 0, state.maxHp);
  if (fx.gold) { state.gold += fx.gold; sfx.coin(); }
  if (fx.selfHarm) state.hp = Math.max(1, state.hp - fx.selfHarm);
  if (fx.energy) b.energy += fx.energy;
  if (fx.draw) drawCards(state, fx.draw);
  if (fx.exhaust) b.exhaustPile.push(cardId);
  else b.discardPile.push(cardId);
  checkBattleEnd(state);
  return true;
}

function checkBattleEnd(state) {
  const b = state.battle;
  if (!b || state.phase !== 'battle') return;
  if (b.enemies.every((e) => e.hp <= 0)) {
    if (b.kind === 'boss') {
      state.phase = 'victory';
      sfx.victory();
      log(state, 'THE ARCHIVIST burns. Every debt is ash. 🏆');
      return;
    }
    state.hp = clamp(state.hp + 3, 0, state.maxHp); // Ember Bookmark mends 3 HP
    const gold = b.kind === 'elite' ? 55 + Math.floor(state.rng() * 30)
      : 18 + Math.floor(state.rng() * 20);
    state.gold += gold;
    state.reward = {
      gold,
      choices: shuffle(state.rng, [...rewardPool()]).slice(0, 3),
      relic: b.kind === 'elite' ? pick(state.rng, ['Ashen Quill (+1 card draw on turn 1)',
        'Iron Bookmark', 'Coin of the First Fire']) : null,
    };
    if (state.reward.relic) state.relics.push(state.reward.relic);
    state.phase = 'reward';
    sfx.reward();
    log(state, `Victory! +${gold} gold. Choose a card for your deck.`);
  }
}

export function endTurn(state) {
  const b = state.battle;
  if (!b || state.phase !== 'battle') return;
  b.discardPile.push(...b.hand);
  b.hand = [];
  state.selectedCard = -1;
  for (const enemy of b.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      log(state, `☠️ Poison deals ${enemy.poison} to ${enemy.name}.`);
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { log(state, `${enemy.name} dissolves in ink.`); continue; }
    }
    const intent = currentIntent(enemy);
    enemy.block = 0;
    if (intent.kind === 'attack') {
      for (let hit = 0; hit < (intent.hits || 1); hit++) {
        let dmg = intent.value + enemy.strength;
        if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
        log(state, `${enemy.name} attacks for ${Math.max(0, dmg)}.`);
        damagePlayer(state, Math.max(0, dmg));
        if (state.phase === 'defeat') return;
      }
    } else if (intent.kind === 'defend') {
      enemy.block += intent.value;
      log(state, `${enemy.name} gains ${intent.value} Block.`);
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.value;
      log(state, `${enemy.name} gains ${intent.value} Strength!`);
    } else {
      b.weak += intent.value;
      log(state, `${enemy.name} weakens you (${b.weak}).`);
    }
    enemy.intentIndex++;
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vulnerable > 0) enemy.vulnerable--;
  }
  checkBattleEnd(state);
  if (state.phase !== 'battle') return;
  b.turn++;
  b.block = 0;
  b.energy = ENERGY_PER_TURN;
  if (b.weak > 0) b.weak--;
  drawCards(state, HAND_SIZE);
  log(state, `— Turn ${b.turn}: energy refilled, hand drawn. —`);
}

export function takeReward(state, choiceIndex) {
  if (state.phase !== 'reward' || !state.reward) return;
  if (choiceIndex >= 0 && state.reward.choices[choiceIndex]) {
    const id = state.reward.choices[choiceIndex];
    state.deck.push(id);
    log(state, `${CARDS[id].name} added to your deck (${state.deck.length} cards).`);
  } else {
    log(state, 'You skip the card. A lean deck is a fast deck.');
  }
  state.reward = null;
  state.battle = null;
  state.phase = 'map';
}

export function restChoice(state, choice) {
  if (state.phase !== 'rest') return;
  if (choice === 'heal') {
    const healed = Math.min(state.maxHp - state.hp, Math.ceil(state.maxHp * 0.3));
    state.hp += healed;
    log(state, `You rest by the friendly fire. +${healed} HP.`);
  } else {
    state.maxHp += 8;
    state.hp += 8;
    log(state, 'You bind your pages tighter. +8 max HP.');
  }
  state.phase = 'map';
}

export function buyCard(state, shopIndex) {
  if (state.phase !== 'shop' || !state.shop?.[shopIndex]) return false;
  const item = state.shop[shopIndex];
  if (item.sold || state.gold < item.price) return false;
  state.gold -= item.price;
  item.sold = true;
  state.deck.push(item.id);
  sfx.coin();
  log(state, `Bought ${CARDS[item.id].name} for ${item.price} gold.`);
  return true;
}

export function leaveRoom(state) {
  if (['shop', 'treasure'].includes(state.phase)) {
    state.shop = null;
    state.message = null;
    state.phase = 'map';
  }
}

export function deckSummary(state) {
  const counts = {};
  for (const id of state.deck) counts[id] = (counts[id] || 0) + 1;
  return Object.entries(counts)
    .map(([id, n]) => `${CARDS[id].icon} ${CARDS[id].name} ×${n}`)
    .join(' · ');
}
