// The contract deck: every card is a clause you enforce. Effects are data,
// resolved by battle.js: dmg/hits, block, draw, energy, strength, poison,
// weak, vulnerable, heal, aoe, exhaust.
export const CARDS = {
  strike: { name: 'Strike', cost: 1, type: 'attack', icon: '🗡️', rarity: 'starter',
    text: 'Deal 6 damage.', fx: { dmg: 6 } },
  guard: { name: 'Guard', cost: 1, type: 'skill', icon: '🛡️', rarity: 'starter',
    text: 'Gain 6 Block.', fx: { block: 6 } },
  heavyLedger: { name: 'Heavy Ledger', cost: 2, type: 'attack', icon: '📕', rarity: 'common',
    text: 'Deal 14 damage.', fx: { dmg: 14 } },
  quickClause: { name: 'Quick Clause', cost: 0, type: 'attack', icon: '✒️', rarity: 'common',
    text: 'Deal 3 damage. Draw 1 card.', fx: { dmg: 3, draw: 1 } },
  emberJab: { name: 'Ember Jab', cost: 1, type: 'attack', icon: '🔥', rarity: 'common',
    text: 'Deal 5 damage. Apply 2 Poison.', fx: { dmg: 5, poison: 2 } },
  ironTerms: { name: 'Iron Terms', cost: 1, type: 'skill', icon: '⛓️', rarity: 'common',
    text: 'Gain 8 Block.', fx: { block: 8 } },
  poisonPen: { name: 'Poison Pen', cost: 1, type: 'skill', icon: '🖋️', rarity: 'common',
    text: 'Apply 5 Poison.', fx: { poison: 5 } },
  stagger: { name: 'Stagger', cost: 1, type: 'skill', icon: '💫', rarity: 'common',
    text: 'Apply 2 Weak and 2 Vulnerable.', fx: { weak: 2, vulnerable: 2 } },
  secondWind: { name: 'Second Wind', cost: 1, type: 'skill', icon: '🌬️', rarity: 'common',
    text: 'Heal 4 HP. Draw 1 card.', fx: { heal: 4, draw: 1 } },
  drawContract: { name: 'Draw Contract', cost: 1, type: 'skill', icon: '📜', rarity: 'common',
    text: 'Draw 2 cards.', fx: { draw: 2 } },
  compound: { name: 'Compound Interest', cost: 1, type: 'attack', icon: '📈', rarity: 'uncommon',
    text: 'Deal 4 damage 3 times.', fx: { dmg: 4, hits: 3 } },
  burnNotice: { name: 'Burn Notice', cost: 2, type: 'attack', icon: '🧨', rarity: 'uncommon',
    text: 'Deal 9 damage to ALL enemies.', fx: { dmg: 9, aoe: true } },
  vault: { name: 'Vault', cost: 2, type: 'skill', icon: '🏦', rarity: 'uncommon',
    text: 'Gain 12 Block. Draw 1 card.', fx: { block: 12, draw: 1 } },
  bloodInk: { name: 'Blood Ink', cost: 0, type: 'skill', icon: '🩸', rarity: 'uncommon',
    text: 'Lose 3 HP. Gain 2 Energy. Exhaust.', fx: { selfHarm: 3, energy: 2, exhaust: true } },
  kindle: { name: 'Kindle', cost: 1, type: 'power', icon: '🕯️', rarity: 'uncommon',
    text: 'Gain 2 Strength for this battle.', fx: { strength: 2 } },
  auditTrail: { name: 'Audit Trail', cost: 1, type: 'skill', icon: '🔎', rarity: 'uncommon',
    text: 'Gain 6 Block. Apply 2 Vulnerable to ALL.', fx: { block: 6, vulnerable: 2, aoe: true } },
  finalAudit: { name: 'FINAL AUDIT', cost: 3, type: 'attack', icon: '⚖️', rarity: 'rare',
    text: 'Deal 28 damage. Exhaust.', fx: { dmg: 28, exhaust: true } },
  phoenixClause: { name: 'Phoenix Clause', cost: 2, type: 'power', icon: '🐦‍🔥', rarity: 'rare',
    text: 'Gain 3 Strength. Heal 6 HP.', fx: { strength: 3, heal: 6 } },
  goldenParachute: { name: 'Golden Parachute', cost: 1, type: 'skill', icon: '🪂', rarity: 'rare',
    text: 'Gain 10 Block and 25 gold.', fx: { block: 10, gold: 25 } },
};

export function startingDeck() {
  return ['strike', 'strike', 'strike', 'strike', 'strike',
    'guard', 'guard', 'guard', 'guard', 'emberJab', 'ironTerms'];
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}

export function cardPrice(id) {
  const rarity = CARDS[id].rarity;
  return rarity === 'rare' ? 120 : rarity === 'uncommon' ? 75 : 45;
}
