// Turn-based battle rules. Rendering and input live elsewhere; this module
// mutates the shared state and queues floating text / particles for render.js.

import { CARDS } from './cards.js';
import { ENEMIES } from './enemies.js';

export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function makeEnemy(rng, id, row) {
  const def = ENEMIES[id];
  const hp = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1)) + (def.boss || def.elite ? 0 : row * 2);
  return {
    id, name: def.name, def,
    hp, maxHp: hp, block: 0, strength: 0,
    vuln: 0, weak: 0, saltburn: 0,
    intent: null, lastMove: null, flash: 0, lunge: 0, dead: false,
  };
}

export function rollIntent(state, enemy) {
  const moves = enemy.def.moves;
  let total = 0;
  for (const m of moves) total += m.w;
  let roll = state.rng() * total;
  let picked = moves[0];
  for (const m of moves) { roll -= m.w; if (roll <= 0) { picked = m; break; } }
  // Avoid defending three turns running; re-roll once into an attack.
  if (picked.kind === 'defend' && enemy.lastMove?.kind === 'defend' && state.rng() < 0.7) {
    picked = moves.find((m) => m.kind === 'attack') ?? picked;
  }
  enemy.intent = picked;
  enemy.lastMove = picked;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const per = previewDamage(enemy, m.dmg, state0.player);
    return m.hits ? `${per} x${m.hits}` : `${per}`;
  }
  if (m.kind === 'defend') return `Block ${m.block}`;
  if (m.kind === 'buff') return `+${m.strength} Str`;
  return 'Debuff';
}

// main.js registers the live state here so intent previews can read the player.
let state0 = { player: { vuln: 0 } };
export function bindState(state) { state0 = state; }

export function previewDamage(attacker, base, defender) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function dealDamage(state, attacker, defender, base, targetKind, index) {
  const dmg = previewDamage(attacker, base, defender);
  const blocked = Math.min(defender.block, dmg);
  defender.block -= blocked;
  const hpLoss = dmg - blocked;
  defender.hp -= hpLoss;
  defender.flash = 1;
  const where = targetKind === 'player' ? { x: 215, y: 300 } : enemyPos(state, index);
  state.floaters.push({
    x: where.x + (state.rng() - 0.5) * 50, y: where.y - 90,
    text: hpLoss > 0 ? `-${hpLoss}` : 'Blocked',
    color: hpLoss > 0 ? '#ffd166' : '#a8dadc', t: 0, big: hpLoss >= 12,
  });
  burst(state, where.x, where.y - 40, hpLoss > 0 ? '#f4a261' : '#a8dadc', 10);
  if (defender.hp <= 0) defender.dead = true;
  return hpLoss;
}

export function enemyPos(state, index) {
  const alive = state.enemies;
  const n = alive.length;
  const spacing = n === 1 ? 0 : n === 2 ? 250 : 205;
  const startX = 905 - (spacing * (n - 1)) / 2;
  return { x: startX + index * spacing, y: 336 };
}

export function burst(state, x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 40 + state.rng() * 160;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.5 + state.rng() * 0.5, t: 0, color, r: 2 + state.rng() * 3.5,
    });
  }
}

export function startBattle(state, enemyIds, row) {
  state.enemies = enemyIds.map((id) => makeEnemy(state.rng, id, row));
  state.drawPile = shuffle(state.rng, [...state.deck]);
  state.hand = [];
  state.discardPile = [];
  state.exhaustPile = [];
  state.turn = 1;
  state.selected = -1;
  state.busy = false;
  state.player.block = 0;
  state.player.strength = 0;
  state.player.vuln = 0;
  state.player.weak = 0;
  for (const e of state.enemies) rollIntent(state, e);
  beginPlayerTurn(state, true);
}

export function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.hand.length >= 10) return;
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) return;
      state.drawPile = shuffle(state.rng, state.discardPile);
      state.discardPile = [];
    }
    state.hand.push(state.drawPile.pop());
  }
}

function beginPlayerTurn(state, first = false) {
  if (!first) state.turn++;
  state.player.block = 0;
  state.player.energy = state.player.maxEnergy;
  drawCards(state, 5);
  state.phase = 'player';
}

export function canPlay(state, handIndex) {
  const id = state.hand[handIndex];
  return id && state.phase === 'player' && !state.busy &&
    CARDS[id].cost <= state.player.energy;
}

// Play hand[handIndex]; targetIndex is required for single-target cards.
export function playCard(state, handIndex, targetIndex = -1) {
  if (!canPlay(state, handIndex)) return false;
  const id = state.hand[handIndex];
  const card = CARDS[id];
  const fx = card.fx;
  state.player.energy -= card.cost;
  state.hand.splice(handIndex, 1);
  state.selected = -1;

  const targets = card.target === 'all'
    ? state.enemies.map((e, i) => [e, i]).filter(([e]) => !e.dead)
    : card.target === 'enemy' ? [[state.enemies[targetIndex], targetIndex]] : [];

  for (const [enemy, idx] of targets) {
    if (!enemy || enemy.dead) continue;
    if (fx.dmg) for (let h = 0; h < (fx.hits || 1); h++) {
      dealDamage(state, state.player, enemy, fx.dmg, 'enemy', idx);
      if (enemy.dead) break;
    }
    if (fx.vuln) enemy.vuln += fx.vuln;
    if (fx.weak) enemy.weak += fx.weak;
    if (fx.saltburn) enemy.saltburn += fx.saltburn;
  }
  if (fx.block) {
    state.player.block += fx.block;
    state.floaters.push({ x: 215, y: 215, text: `+${fx.block} Block`, color: '#a8dadc', t: 0 });
  }
  if (fx.heal) {
    const healed = Math.min(fx.heal, state.player.maxHp - state.player.hp);
    state.player.hp += healed;
    state.floaters.push({ x: 215, y: 215, text: `+${healed} HP`, color: '#95d5b2', t: 0 });
  }
  if (fx.strength) state.player.strength += fx.strength;
  if (fx.energy) state.player.energy += fx.energy;
  if (fx.draw) drawCards(state, fx.draw);

  (fx.exhaust ? state.exhaustPile : state.discardPile).push(id);
  state.log = `Played ${card.name}.`;
  return true;
}

export function battleWon(state) {
  return state.enemies.length > 0 && state.enemies.every((e) => e.dead);
}

// Enemy phase, animated: main.js steps this queue with timers.
export function enemyPhaseQueue(state) {
  const steps = [];
  state.enemies.forEach((enemy, idx) => {
    if (!enemy.dead) steps.push({ enemy, idx });
  });
  return steps;
}

export function executeIntent(state, enemy, idx) {
  if (enemy.dead) return;
  // Saltburn ticks before the enemy acts, ignoring Block.
  if (enemy.saltburn > 0) {
    enemy.hp -= enemy.saltburn;
    enemy.flash = 1;
    const pos = enemyPos(state, idx);
    state.floaters.push({ x: pos.x, y: pos.y - 110, text: `Saltburn -${enemy.saltburn}`, color: '#e0aaff', t: 0 });
    enemy.saltburn = Math.max(0, enemy.saltburn - 1);
    if (enemy.hp <= 0) { enemy.dead = true; return; }
  }
  enemy.block = 0;
  const m = enemy.intent;
  if (!m) return;
  if (m.kind === 'attack') {
    enemy.lunge = 1;
    for (let h = 0; h < (m.hits || 1); h++) {
      dealDamage(state, enemy, state.player, m.dmg, 'player', -1);
    }
    if (m.weak) state.player.weak += m.weak;
    if (m.vuln) state.player.vuln += m.vuln;
  } else if (m.kind === 'defend') {
    enemy.block += m.block;
    const pos = enemyPos(state, idx);
    state.floaters.push({ x: pos.x, y: pos.y - 110, text: `+${m.block} Block`, color: '#a8dadc', t: 0 });
  } else if (m.kind === 'buff') {
    enemy.strength += m.strength;
    const pos = enemyPos(state, idx);
    state.floaters.push({ x: pos.x, y: pos.y - 110, text: `+${m.strength} Strength`, color: '#ffb703', t: 0 });
  } else if (m.kind === 'debuff') {
    if (m.weak) state.player.weak += m.weak;
    if (m.vuln) state.player.vuln += m.vuln;
    state.floaters.push({ x: 215, y: 215, text: 'Weakened!', color: '#c77dff', t: 0 });
  }
}

export function endRound(state) {
  for (const e of state.enemies) {
    e.vuln = Math.max(0, e.vuln - 1);
    e.weak = Math.max(0, e.weak - 1);
    if (!e.dead) rollIntent(state, e);
  }
  state.player.vuln = Math.max(0, state.player.vuln - 1);
  state.player.weak = Math.max(0, state.player.weak - 1);
  beginPlayerTurn(state);
}
