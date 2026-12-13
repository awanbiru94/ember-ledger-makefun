// Canvas rendering: the burning library, telegraphed enemies, a fanned hand
// of contract cards, and the branching map of rooms that ends the run.
import { VIEW_W, VIEW_H, ROOM_KINDS, TYPE_COLORS, MAP_ROWS } from './config.js';
import { CARDS } from './cards.js';
import { intentLabel } from './enemies.js';
import { availableRooms, deckSummary } from './state.js';
import { clamp } from './random.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawCard(ctx, cardId, x, y, w, h, opts = {}) {
  const card = CARDS[cardId];
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(opts.rotate || 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.lift ? 22 : 10;
  ctx.shadowOffsetY = opts.lift ? 10 : 4;
  ctx.fillStyle = opts.dim ? '#8a7f72' : '#f3e5c8';
  roundRect(ctx, 0, 0, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffd166' : '#5b3a1e';
  ctx.lineWidth = opts.selected ? 5 : 2.5;
  roundRect(ctx, 0, 0, w, h, 12); ctx.stroke();
  ctx.fillStyle = TYPE_COLORS[card.type];
  roundRect(ctx, 6, 6, w - 12, 34, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${w > 140 ? 17 : 15}px system-ui`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(card.name, w / 2 + 12, 24, w - 58);
  // Cost orb.
  ctx.fillStyle = '#1d6fb8';
  ctx.beginPath(); ctx.arc(20, 20, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 19px system-ui';
  ctx.fillText(String(card.cost), 20, 21);
  // Art window.
  const art = ctx.createLinearGradient(0, 46, 0, 46 + h * 0.38);
  art.addColorStop(0, '#3a2418'); art.addColorStop(1, '#7d3d2e');
  ctx.fillStyle = art;
  roundRect(ctx, 10, 46, w - 20, h * 0.38, 8); ctx.fill();
  ctx.font = `${h * 0.24}px system-ui`;
  ctx.fillText(card.icon, w / 2, 46 + h * 0.2);
  ctx.fillStyle = TYPE_COLORS[card.type];
  ctx.font = '800 11px system-ui';
  ctx.fillText(`${card.type.toUpperCase()} · ${card.rarity.toUpperCase()}`, w / 2, 58 + h * 0.38);
  ctx.fillStyle = '#33241a';
  ctx.font = `600 ${w > 140 ? 15 : 13.5}px system-ui`;
  wrapText(ctx, card.text, w / 2, 82 + h * 0.38, w - 24, 19);
  ctx.restore();
}

function drawBackground(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#241016');
  grad.addColorStop(0.55, '#3a1a14');
  grad.addColorStop(1, '#1c0f0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Bookshelves: rows of glowing book spines.
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = 84 + shelf * 118;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y + 86, VIEW_W, 10);
    for (let x = 8, i = 0; x < VIEW_W - 20; x += 26, i++) {
      const h = 62 + ((i * 37 + shelf * 53) % 24);
      const hues = ['#6e3d2e', '#5b4a8a', '#2e5a5e', '#8a6d2e', '#7d1f3d', '#3d5a2e'];
      ctx.fillStyle = hues[(i + shelf * 2) % hues.length];
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x, y + 86 - h, 20, h);
      ctx.globalAlpha = 1;
    }
  }
  // Embers rising.
  ctx.fillStyle = '#ffb347';
  for (let i = 0; i < 42; i++) {
    const x = (i * 173 + Math.sin(t * 0.7 + i) * 24) % VIEW_W;
    const y = VIEW_H - ((t * 26 + i * 97) % VIEW_H);
    ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 2 + i * 1.7));
    ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(10,4,4,0.45)';
  ctx.fillRect(0, 430, VIEW_W, VIEW_H - 430);
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(16,7,7,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.fillStyle = '#e07b2a';
  ctx.fillRect(0, 53, VIEW_W, 3);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe3b3'; ctx.font = '900 25px system-ui';
  ctx.fillText('🔥 EMBER LEDGER', 18, 28);
  ctx.font = '800 18px system-ui';
  ctx.fillStyle = '#ff8fa3';
  ctx.fillText(`❤️ ${state.hp}/${state.maxHp}`, 330, 28);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`🪙 ${state.gold} gold`, 470, 28);
  ctx.fillStyle = '#d7ece9';
  ctx.fillText(`🃏 Deck ${state.deck.length}`, 620, 28);
  ctx.fillText(`🚪 Rooms ${state.roomsCleared}/${MAP_ROWS}`, 760, 28);
  ctx.fillStyle = '#c9a7eb'; ctx.font = '700 14px system-ui';
  ctx.fillText(`Relics: ${state.relics.join(' · ')}`, 920, 28, 340);
}

function drawLog(ctx, state, x, y, w) {
  ctx.fillStyle = 'rgba(10,5,5,0.72)';
  roundRect(ctx, x, y, w, 118, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.4)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 118, 10); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347'; ctx.font = '900 13px system-ui';
  ctx.fillText('📖 BATTLE LEDGER', x + 12, y + 18);
  ctx.font = '600 13.5px system-ui';
  state.log.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(240,220,200,0.72)';
    ctx.fillText(entry, x + 12, y + 42 + i * 17, w - 24);
  });
}

function drawPlayer(ctx, state, t) {
  const b = state.battle;
  const x = 205, y = 300 + Math.sin(t * 2) * 4;
  ctx.save(); ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 120);
  glow.addColorStop(0, 'rgba(255,170,60,0.4)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
  ctx.font = '118px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('🧙', 0, 34);
  ctx.font = '44px system-ui';
  ctx.fillText('📕', 58, 52);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe3b3'; ctx.font = '900 19px system-ui';
  ctx.fillText('THE COLLECTOR', x, y + 92);
  ctx.fillStyle = '#ff8fa3'; ctx.font = '900 20px system-ui';
  ctx.fillText(`❤️ ${state.hp}/${state.maxHp}`, x, y + 118);
  if (b) {
    const badges = [];
    if (b.block) badges.push(`🛡️ Block ${b.block}`);
    if (b.strength) badges.push(`💪 Str ${b.strength}`);
    if (b.weak) badges.push(`💫 Weak ${b.weak}`);
    ctx.fillStyle = '#bfe3ff'; ctx.font = '800 16px system-ui';
    ctx.fillText(badges.join('   ') || 'No block — the next hit lands!', x, y + 144);
  }
}

function drawEnemies(ctx, state, t) {
  const b = state.battle;
  const alive = b.enemies;
  alive.forEach((enemy, i) => {
    const spread = alive.length === 1 ? 0 : (i - (alive.length - 1) / 2) * 250;
    const x = 860 + spread, y = 292 + Math.sin(t * 2.2 + i * 2) * 5;
    enemy._x = x; enemy._y = y;
    ctx.save(); ctx.translate(x, y);
    if (enemy.hp <= 0) ctx.globalAlpha = 0.25;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 115);
    glow.addColorStop(0, enemy.flash > 0 ? 'rgba(255,80,60,0.65)' : 'rgba(150,90,200,0.32)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 115, 0, Math.PI * 2); ctx.fill();
    ctx.font = enemy.id === 'archivist' ? '150px system-ui' : '112px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(enemy.hp <= 0 ? '💀' : enemy.icon, 0, 40);
    ctx.restore();
    ctx.textAlign = 'center';
    // Intent bubble: the telegraphed next move.
    if (enemy.hp > 0) {
      ctx.fillStyle = '#fff3d6';
      roundRect(ctx, x - 72, y - 128, 144, 38, 12); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
      roundRect(ctx, x - 72, y - 128, 144, 38, 12); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 90); ctx.lineTo(x + 10, y - 90); ctx.lineTo(x, y - 74);
      ctx.closePath(); ctx.fillStyle = '#fff3d6'; ctx.fill();
      ctx.fillStyle = '#7d1f3d'; ctx.font = '900 19px system-ui';
      ctx.fillText(intentLabel(enemy), x, y - 108);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '700 11px system-ui';
      ctx.fillText('INTENT', x, y - 140);
    }
    ctx.fillStyle = '#ffe3b3'; ctx.font = '900 20px system-ui';
    ctx.fillText(enemy.name, x, y + 92);
    // HP bar.
    const w = 190;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    roundRect(ctx, x - w / 2, y + 104, w, 20, 8); ctx.fill();
    ctx.fillStyle = enemy.hp / enemy.maxHp > 0.4 ? '#c0392b' : '#e07b2a';
    roundRect(ctx, x - w / 2 + 2, y + 106, (w - 4) * clamp(enemy.hp / enemy.maxHp, 0, 1), 16, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 14px system-ui';
    ctx.fillText(`${Math.max(0, enemy.hp)} / ${enemy.maxHp}`, x, y + 115);
    const badges = [];
    if (enemy.block) badges.push(`🛡️ ${enemy.block}`);
    if (enemy.strength) badges.push(`💪 ${enemy.strength}`);
    if (enemy.poison) badges.push(`☠️ ${enemy.poison}`);
    if (enemy.weak) badges.push(`💫 ${enemy.weak}`);
    if (enemy.vulnerable) badges.push(`🎯 ${enemy.vulnerable}`);
    ctx.fillStyle = '#ffd6a5'; ctx.font = '800 15px system-ui';
    ctx.fillText(badges.join('   '), x, y + 140);
    state._hits.push({ x: x - 95, y: y - 80, w: 190, h: 210, action: 'enemy', index: i });
  });
}

function drawBattle(ctx, state, t) {
  const b = state.battle;
  drawPlayer(ctx, state, t);
  drawEnemies(ctx, state, t);
  drawLog(ctx, state, 18, 66, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe3b3'; ctx.font = '900 21px system-ui';
  ctx.fillText(`⚔️ TURN ${b.turn}`, 640, 84);
  ctx.fillStyle = '#d7c9b8'; ctx.font = '600 14.5px system-ui';
  ctx.fillText(state.selectedCard >= 0
    ? 'Now click an enemy to enforce the clause (or click the card again to cancel).'
    : 'Click a card, then an enemy. Keys 1–5 select, E ends the turn.', 640, 108);
  // Piles + energy.
  const pile = (x, label, count, icon) => {
    ctx.fillStyle = 'rgba(20,10,10,0.85)';
    roundRect(ctx, x, 560, 86, 118, 10); ctx.fill();
    ctx.strokeStyle = '#8a6d4b'; ctx.lineWidth = 2;
    roundRect(ctx, x, 560, 86, 118, 10); ctx.stroke();
    ctx.font = '40px system-ui'; ctx.fillStyle = '#fff';
    ctx.fillText(icon, x + 43, 606);
    ctx.font = '900 22px system-ui';
    ctx.fillText(String(count), x + 43, 640);
    ctx.font = '800 12px system-ui'; ctx.fillStyle = '#d7c9b8';
    ctx.fillText(label, x + 43, 662);
  };
  pile(18, 'DECK', b.drawPile.length, '🃏');
  pile(VIEW_W - 104, 'DISCARD', b.discardPile.length, '🗑️');
  ctx.fillStyle = '#1d6fb8';
  ctx.beginPath(); ctx.arc(150, 620, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 30px system-ui';
  ctx.fillText(`${b.energy}/3`, 150, 622);
  ctx.font = '800 12px system-ui';
  ctx.fillText('ENERGY', 150, 680);
  if (b.exhaustPile.length) {
    ctx.fillStyle = '#c9a7eb'; ctx.font = '700 13px system-ui';
    ctx.fillText(`Exhausted: ${b.exhaustPile.length}`, VIEW_W - 61, 700);
  }
  // End turn button.
  ctx.fillStyle = '#b83a2e';
  roundRect(ctx, VIEW_W - 250, 452, 220, 56, 14); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  roundRect(ctx, VIEW_W - 250, 452, 220, 56, 14); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 23px system-ui';
  ctx.fillText('END TURN ⏭️', VIEW_W - 140, 481);
  state._hits.push({ x: VIEW_W - 250, y: 452, w: 220, h: 56, action: 'endTurn' });
  // The hand, fanned.
  const hand = b.hand;
  const cardW = 158, cardH = 218;
  const totalW = hand.length ? cardW + (hand.length - 1) * 134 : 0;
  const startX = VIEW_W / 2 - totalW / 2;
  hand.forEach((cardId, i) => {
    const lift = state.selectedCard === i ? -34 : state.hoverCard === i ? -16 : 0;
    const x = startX + i * 134;
    const y = VIEW_H - cardH + 14 + lift;
    drawCard(ctx, cardId, x, y, cardW, cardH, {
      rotate: (i - (hand.length - 1) / 2) * 0.035,
      selected: state.selectedCard === i,
      lift: lift < 0,
      dim: CARDS[cardId].cost > b.energy,
    });
    ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui';
    ctx.fillText(String(i + 1), x + cardW - 16, y + 18);
    state._hits.push({ x, y, w: cardW, h: cardH, action: 'card', index: i });
  });
}

function drawMap(ctx, state, t) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe3b3'; ctx.font = '900 36px system-ui';
  ctx.fillText('🗺️  THE BURNING LIBRARY', 470, 92);
  ctx.fillStyle = '#d7c9b8'; ctx.font = '600 17px system-ui';
  ctx.fillText('Choose a glowing room. Every route ends at the Archivist.', 470, 120);
  const reachable = availableRooms(state);
  const pos = (node) => {
    const rowNodes = state.map[node.row];
    const x = rowNodes.length === 1 ? 470 : 470 + (node.col - (rowNodes.length - 1) / 2) * 150;
    const y = 672 - node.row * 68;
    return { x, y };
  };
  ctx.lineWidth = 3;
  for (const row of state.map) {
    for (const node of row) {
      const a = pos(node);
      for (const next of node.next) {
        const b = pos(next);
        ctx.strokeStyle = node.visited && next.visited ? '#ffd166' : 'rgba(255,220,180,0.35)';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }
  for (const row of state.map) {
    for (const node of row) {
      const { x, y } = pos(node);
      const kind = ROOM_KINDS[node.kind];
      const isReachable = reachable.includes(node);
      const isCurrent = state.currentNode === node;
      const r = node.kind === 'boss' ? 34 : 26;
      if (isReachable) {
        ctx.fillStyle = `rgba(255,209,102,${0.3 + 0.2 * Math.sin(t * 4)})`;
        ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = node.visited ? '#5b4a3a' : kind.color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isCurrent ? '#ffffff' : isReachable ? '#ffd166' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = isCurrent || isReachable ? 4 : 2;
      ctx.stroke();
      ctx.font = `${node.kind === 'boss' ? 34 : 26}px system-ui`;
      ctx.fillText(node.visited && !isCurrent ? '✓' : kind.icon, x, y + 2);
      ctx.fillStyle = '#ffe3b3'; ctx.font = '800 12.5px system-ui';
      ctx.fillText(kind.label, x, y + r + 14);
      if (isReachable) state._hits.push({ x: x - r, y: y - r, w: r * 2, h: r * 2, action: 'room', node });
    }
  }
  // Deck panel on the right.
  const px = 930;
  ctx.fillStyle = 'rgba(16,7,7,0.88)';
  roundRect(ctx, px, 76, 332, 560, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.45)'; ctx.lineWidth = 2;
  roundRect(ctx, px, 76, 332, 560, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe3b3'; ctx.font = '900 20px system-ui';
  ctx.fillText(`🃏 YOUR DECK (${state.deck.length})`, px + 18, 106);
  ctx.fillStyle = '#e8dcc8'; ctx.font = '600 15px system-ui';
  wrapText(ctx, deckSummary(state), px + 18, 140, 296, 24);
  ctx.fillStyle = '#ffb347'; ctx.font = '900 16px system-ui';
  ctx.fillText('HOW A RUN ENDS', px + 18, 470);
  ctx.fillStyle = '#d7c9b8'; ctx.font = '600 14.5px system-ui';
  wrapText(ctx, 'Climb 8 rows of rooms, draft a card after every battle, rest or shop before the top — then burn THE ARCHIVIST and his 115 HP before he writes you off.',
    px + 18, 498, 296, 21);
}

function drawChoiceCards(ctx, state, title, subtitle, choices, action) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe3b3'; ctx.font = '900 40px system-ui';
  ctx.fillText(title, VIEW_W / 2, 118);
  ctx.fillStyle = '#d7c9b8'; ctx.font = '600 18px system-ui';
  ctx.fillText(subtitle, VIEW_W / 2, 152);
  choices.forEach((choice, i) => {
    const x = VIEW_W / 2 - 300 + i * 215 - 20;
    drawCard(ctx, choice.id, x, 196, 190, 268, { lift: true });
    if (choice.label) {
      ctx.fillStyle = choice.disabled ? '#8a7f72' : '#ffd166';
      ctx.font = '900 20px system-ui';
      ctx.fillText(choice.label, x + 95, 496);
    }
    if (!choice.disabled) state._hits.push({ x, y: 196, w: 190, h: 300, action, index: i });
  });
}

function drawPanelChoice(ctx, state, title, body, buttons) {
  ctx.fillStyle = 'rgba(8,3,3,0.72)';
  ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
  ctx.fillStyle = 'rgba(30,14,12,0.97)';
  roundRect(ctx, VIEW_W / 2 - 360, 150, 720, 400, 18); ctx.fill();
  ctx.strokeStyle = '#e07b2a'; ctx.lineWidth = 3;
  roundRect(ctx, VIEW_W / 2 - 360, 150, 720, 400, 18); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe3b3'; ctx.font = '900 40px system-ui';
  ctx.fillText(title, VIEW_W / 2, 218);
  ctx.fillStyle = '#e8dcc8'; ctx.font = '600 19px system-ui';
  wrapText(ctx, body, VIEW_W / 2, 268, 640, 27);
  buttons.forEach((button, i) => {
    const y = 372 + i * 72;
    ctx.fillStyle = '#7d3d2e';
    roundRect(ctx, VIEW_W / 2 - 270, y, 540, 56, 14); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    roundRect(ctx, VIEW_W / 2 - 270, y, 540, 56, 14); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 21px system-ui';
    ctx.fillText(button.label, VIEW_W / 2, y + 29);
    state._hits.push({ x: VIEW_W / 2 - 270, y, w: 540, h: 56, action: button.action, index: i });
  });
}

export function render(ctx, state, t) {
  state._hits = [];
  drawBackground(ctx, t);
  drawHud(ctx, state);
  if (state.phase === 'battle') drawBattle(ctx, state, t);
  else if (state.phase === 'map') drawMap(ctx, state, t);
  else if (state.phase === 'reward' && state.reward) {
    drawChoiceCards(ctx, state, '🏆 VICTORY — DRAFT A CARD',
      `+${state.reward.gold} gold${state.reward.relic ? ` · Relic: ${state.reward.relic}` : ''} · Pick 1 of 3 for your deck, or skip to stay lean.`,
      state.reward.choices.map((id) => ({ id })), 'reward');
    ctx.fillStyle = '#5b4a3a';
    roundRect(ctx, VIEW_W / 2 - 110, 540, 220, 52, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('SKIP CARD', VIEW_W / 2, 567);
    state._hits.push({ x: VIEW_W / 2 - 110, y: 540, w: 220, h: 52, action: 'reward', index: -1 });
  } else if (state.phase === 'shop' && state.shop) {
    drawChoiceCards(ctx, state, '🪙 THE QUARTERMASTER OF ASHES',
      `You have ${state.gold} gold. Bought cards go straight into your deck.`,
      state.shop.map((item) => ({ id: item.id, disabled: item.sold || state.gold < item.price,
        label: item.sold ? 'SOLD' : `🪙 ${item.price} gold` })), 'buy');
    ctx.fillStyle = '#5b4a3a';
    roundRect(ctx, VIEW_W / 2 - 110, 540, 220, 52, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('LEAVE SHOP', VIEW_W / 2, 567);
    state._hits.push({ x: VIEW_W / 2 - 110, y: 540, w: 220, h: 52, action: 'leave' });
  } else if (state.phase === 'rest') {
    drawMap(ctx, state, t);
    drawPanelChoice(ctx, state, '🔥 REST ALCOVE',
      'For once, the fire is friendly. Mend your pages, or bind them tighter before the climb.',
      [{ label: '❤️  REST — heal 30% of max HP', action: 'restHeal' },
       { label: '📚  BIND — +8 max HP (and heal 8)', action: 'restBind' }]);
  } else if (state.phase === 'treasure' && state.message) {
    drawMap(ctx, state, t);
    drawPanelChoice(ctx, state, state.message.title, state.message.body,
      [{ label: '▶  BACK TO THE MAP', action: 'leave' }]);
  } else if (state.phase === 'title') {
    drawMap(ctx, state, t);
    drawPanelChoice(ctx, state, '🔥 EMBER LEDGER',
      'The great library is burning, and every debtor in it would rather burn than pay. You are the Collector: draft a deck of contract cards, read each enemy’s intent, spend your 3 energy wisely, and climb 8 rows of rooms to burn THE ARCHIVIST’s ledger.',
      [{ label: '▶  ENTER THE BURNING LIBRARY', action: 'start' }]);
  } else if (state.phase === 'victory') {
    drawPanelChoice(ctx, state, '🏆 THE LEDGER BURNS',
      `THE ARCHIVIST is ash. You climbed ${state.roomsCleared} rooms with a ${state.deck.length}-card deck, ${state.hp} HP and ${state.gold} gold to spare. Every debt in the library is settled — in fire.`,
      [{ label: '▶  NEW RUN (new seed)', action: 'restart' }]);
  } else if (state.phase === 'defeat') {
    drawPanelChoice(ctx, state, '🌑 YOUR PAGE BURNS',
      `The debt stands. You cleared ${state.roomsCleared} rooms and built a ${state.deck.length}-card deck before the library took you. Draft leaner, block the big intents, and rest before the top.`,
      [{ label: '▶  NEW RUN (new seed)', action: 'restart' }]);
  }
}
