// The library's debtors: each enemy telegraphs its next move as an intent,
// so every turn is a decision, not a dice roll. Intents cycle a pattern.
export const ENEMIES = {
  inkImp: { name: 'Ink Imp', icon: '👺', hp: [24, 30], color: '#5b4a8a',
    pattern: [{ kind: 'attack', value: 6 }, { kind: 'attack', value: 5 }, { kind: 'debuff', value: 1 }] },
  paperGolem: { name: 'Paper Golem', icon: '🗿', hp: [42, 50], color: '#8a7a5b',
    pattern: [{ kind: 'defend', value: 8 }, { kind: 'attack', value: 9 }, { kind: 'attack', value: 8 }] },
  auditWraith: { name: 'Audit Wraith', icon: '👻', hp: [34, 40], color: '#3d6e8a',
    pattern: [{ kind: 'attack', value: 9 }, { kind: 'buff', value: 2 }, { kind: 'attack', value: 10 }] },
  marginSpider: { name: 'Margin Spider', icon: '🕷️', hp: [26, 32], color: '#6e3d5b',
    pattern: [{ kind: 'attack', value: 4, hits: 2 }, { kind: 'debuff', value: 1 }, { kind: 'attack', value: 8 }] },
  overdueKnight: { name: 'Overdue Knight', icon: '♞', hp: [48, 55], color: '#7d3d2e',
    pattern: [{ kind: 'attack', value: 9 }, { kind: 'defend', value: 12 }, { kind: 'attack', value: 9, hits: 2 }] },
  archivist: { name: 'THE ARCHIVIST', icon: '👁️', hp: [115, 115], color: '#7d1f3d',
    pattern: [{ kind: 'attack', value: 10 }, { kind: 'buff', value: 2 },
      { kind: 'attack', value: 7, hits: 3 }, { kind: 'defend', value: 14 }] },
};

export function spawnEnemy(id, rng, row) {
  const def = ENEMIES[id];
  const hp = Math.round(def.hp[0] + rng() * (def.hp[1] - def.hp[0]) + row * 0.8);
  return {
    id, name: def.name, icon: def.icon, color: def.color,
    hp, maxHp: hp, block: 0, strength: 0, poison: 0, weak: 0, vulnerable: 0,
    pattern: def.pattern, intentIndex: Math.floor(rng() * def.pattern.length),
    flash: 0,
  };
}

export function currentIntent(enemy) {
  return enemy.pattern[enemy.intentIndex % enemy.pattern.length];
}

export function intentLabel(enemy) {
  const intent = currentIntent(enemy);
  if (intent.kind === 'attack') {
    const per = Math.max(0, intent.value + enemy.strength);
    const weakened = enemy.weak > 0 ? Math.floor(per * 0.75) : per;
    return `⚔️ ${weakened}${intent.hits ? `×${intent.hits}` : ''}`;
  }
  if (intent.kind === 'defend') return `🛡️ ${intent.value}`;
  if (intent.kind === 'buff') return `💪 +${intent.value} Str`;
  return '💫 Weakens you';
}

export function encounterFor(kind, rng, row) {
  if (kind === 'boss') return [spawnEnemy('archivist', rng, row)];
  if (kind === 'elite') return [spawnEnemy('overdueKnight', rng, row), spawnEnemy('inkImp', rng, row)];
  const pool = row < 2
    ? [['inkImp'], ['inkImp', 'inkImp'], ['marginSpider']]
    : [['inkImp', 'marginSpider'], ['paperGolem'], ['auditWraith'],
       ['inkImp', 'inkImp', 'marginSpider'], ['paperGolem', 'inkImp']];
  const group = pool[Math.floor(rng() * pool.length)];
  return group.map((id) => spawnEnemy(id, rng, row));
}
