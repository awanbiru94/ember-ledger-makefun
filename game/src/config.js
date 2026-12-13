// Ember Ledger — shared tuning: view, run rules, room kinds.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const START_HP = 80;
export const START_GOLD = 120;
export const ENERGY_PER_TURN = 3;
export const HAND_SIZE = 5;
export const MAP_ROWS = 8;

export const ROOM_KINDS = {
  battle: { icon: '⚔️', label: 'Battle', color: '#e07b2a' },
  elite: { icon: '💀', label: 'Elite', color: '#c0392b' },
  rest: { icon: '🔥', label: 'Rest', color: '#57b06a' },
  shop: { icon: '🪙', label: 'Shop', color: '#d4a017' },
  treasure: { icon: '🎁', label: 'Treasure', color: '#8e6cc8' },
  boss: { icon: '👁️', label: 'THE ARCHIVIST', color: '#7d1f3d' },
};

export const TYPE_COLORS = {
  attack: '#b83a2e',
  skill: '#2e6db8',
  power: '#7d4bb8',
};
