// Ember Ledger entry point: mouse-first card play with keyboard shortcuts,
// the render loop, and phase changes across map, battle and rewards.
import { VIEW_W, VIEW_H } from './config.js';
import { CARDS } from './cards.js';
import { newRun, enterRoom, playCard, endTurn, takeReward, restChoice, buyCard, leaveRoom, cardNeedsTarget } from './state.js';
import { render } from './render.js';
import { poseShot } from './shots.js';
import { setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
let state = newRun(seed);
const shot = params.get('shot');
if (shot) poseShot(state, shot);

function firstAliveEnemy() {
  return state.battle.enemies.findIndex((e) => e.hp > 0);
}

function chooseCard(index) {
  const cardId = state.battle?.hand[index];
  if (!cardId) return;
  if (CARDS[cardId].cost > state.battle.energy) {
    state.selectedCard = index;
    return;
  }
  if (cardNeedsTarget(cardId) && state.battle.enemies.filter((e) => e.hp > 0).length > 1) {
    state.selectedCard = state.selectedCard === index ? -1 : index;
  } else {
    playCard(state, index, Math.max(0, firstAliveEnemy()));
  }
}

function handleHit(hit) {
  if (!hit) return;
  if (hit.action === 'start') state.phase = 'map';
  else if (hit.action === 'restart') { state = newRun(seed + Math.floor(Math.random() * 99999)); state.phase = 'map'; }
  else if (hit.action === 'room') enterRoom(state, hit.node);
  else if (hit.action === 'card') chooseCard(hit.index);
  else if (hit.action === 'enemy') {
    if (state.selectedCard >= 0) playCard(state, state.selectedCard, hit.index);
  } else if (hit.action === 'endTurn') endTurn(state);
  else if (hit.action === 'reward') takeReward(state, hit.index);
  else if (hit.action === 'buy') buyCard(state, hit.index);
  else if (hit.action === 'leave') leaveRoom(state);
  else if (hit.action === 'restHeal') restChoice(state, 'heal');
  else if (hit.action === 'restBind') restChoice(state, 'bind');
}

function hitAt(px, py) {
  const hits = state._hits || [];
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h;
  }
  return null;
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (VIEW_W / rect.width);
  const py = (event.clientY - rect.top) * (VIEW_H / rect.height);
  handleHit(hitAt(px, py));
});

canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (VIEW_W / rect.width);
  const py = (event.clientY - rect.top) * (VIEW_H / rect.height);
  const hit = hitAt(px, py);
  state.hoverCard = hit?.action === 'card' ? hit.index : -1;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'enter' || key === ' ') {
    if (state.phase === 'title') state.phase = 'map';
    else if (state.phase === 'victory' || state.phase === 'defeat') {
      state = newRun(seed + Math.floor(Math.random() * 99999));
      state.phase = 'map';
    }
    return;
  }
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (state.phase !== 'battle') return;
  if (key === 'e') { endTurn(state); return; }
  const index = Number(key) - 1;
  if (index >= 0 && index < state.battle.hand.length) chooseCard(index);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.battle) {
    for (const enemy of state.battle.enemies) {
      if (enemy.flash > 0) enemy.flash -= dt;
    }
  }
  render(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
