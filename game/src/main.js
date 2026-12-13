// Tidebound Lantern — a roguelike deckbuilder.
// You are the keeper of the last lighthouse. Each night the tide sends its
// monsters up the reef; build a deck of light and salt, climb the chart of
// rooms, and silence the Drowned Bell before it tolls your light out.
//
// Controls: mouse (click a card, then click a target) or keyboard
// (1-9 select/play a card, E end turn, Esc cancel, R restart).

import { CARDS, STARTING_DECK, rewardPool } from './cards.js';
import { pickEncounter } from './enemies.js';
import { generateMap } from './map.js';
import {
  bindState, startBattle, playCard, canPlay, battleWon,
  enemyPhaseQueue, executeIntent, endRound, shuffle, burst,
} from './battle.js';
import {
  W, H, drawBackdrop, drawKeeper, drawEnemy, drawCard, handLayout,
  drawTopBar, drawButton, drawPile, drawEnergy, drawMap, mapNodePos,
  drawFx, drawText, wrapText, rr,
} from './render.js';
import { enemyPos } from './battle.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const state = {
  screen: 'title',
  rng: mulberry32(7),
  player: { hp: 72, maxHp: 72, block: 0, energy: 3, maxEnergy: 3, strength: 0, weak: 0, vuln: 0 },
  deck: [...STARTING_DECK],
  pearls: 0,
  map: null, available: [], currentNode: null,
  enemies: [], hand: [], drawPile: [], discardPile: [], exhaustPile: [],
  turn: 1, phase: 'player', selected: -1, busy: false,
  rewardChoices: [], rewardTitle: '', rewardNote: '',
  floaters: [], particles: [], log: '',
  hoverCard: -1, hoverNode: null, hoverBtn: null, mouse: { x: 0, y: 0 },
  stats: { fights: 0, cardsPlayed: 0 },
};
bindState(state);

const END_TURN = { x: 1082, y: 536, w: 168, h: 56 };
const START_BTN = { x: 490, y: 546, w: 300, h: 60 };
const SKIP_BTN = { x: 565, y: 592, w: 150, h: 50 };
const RESTART_BTN = { x: 490, y: 500, w: 300, h: 64 };
const REST_BTNS = [
  { x: 300, y: 330, w: 300, h: 150 },
  { x: 680, y: 330, w: 300, h: 150 },
];

function setStatus(msg) { statusEl.textContent = msg; }

function newRun(seed) {
  state.rng = mulberry32(seed);
  state.player = { hp: 72, maxHp: 72, block: 0, energy: 3, maxEnergy: 3, strength: 0, weak: 0, vuln: 0 };
  state.deck = [...STARTING_DECK];
  state.pearls = 0;
  state.map = generateMap(state.rng);
  state.available = state.map.rows[0].map((n) => n.id);
  state.currentNode = null;
  state.enemies = []; state.hand = [];
  state.floaters = []; state.particles = [];
  state.stats = { fights: 0, cardsPlayed: 0 };
  state.screen = 'map';
  setStatus('Chart of the reef. Choose your first room.');
}

function rollRewards(boost = 0) {
  const pool = shuffle(state.rng, rewardPool(boost));
  const choices = [];
  for (const id of pool) {
    if (!choices.includes(id)) choices.push(id);
    if (choices.length === 3) break;
  }
  return choices;
}

function enterNode(node) {
  state.currentNode = node;
  if (node.type === 'rest') {
    state.screen = 'rest';
    setStatus('A sheltered cove. Rest, or temper the lamp.');
    return;
  }
  if (node.type === 'treasure') {
    const found = 55 + Math.floor(state.rng() * 30);
    state.pearls += found;
    node.done = true;
    state.available = node.next;
    state.rewardChoices = rollRewards(1);
    state.rewardTitle = 'Sunken Chest';
    state.rewardNote = `You pry it open: +${found} pearls, and one card to keep.`;
    state.screen = 'reward';
    return;
  }
  const ids = pickEncounter(state.rng, node.row, node.type);
  startBattle(state, ids, node.row);
  state.screen = 'battle';
  state.stats.fights++;
  state.log = node.type === 'boss' ? 'The Drowned Bell tolls for your light!'
    : node.type === 'elite' ? 'The Barnacle Knight blocks the reef!'
    : 'The tide sends its monsters!';
  setStatus(state.log);
}

function afterNode() {
  const node = state.currentNode;
  if (node.type === 'boss') { state.screen = 'victory'; return; }
  node.done = true;
  state.available = node.next;
  state.screen = 'map';
  setStatus('Choose your next room on the chart.');
}

function winBattle() {
  const node = state.currentNode;
  if (node.type === 'boss') {
    state.screen = 'victory';
    setStatus('The Bell is silent. Dawn breaks over a calm sea.');
    return;
  }
  const pearls = node.type === 'elite' ? 60 : 16 + node.row * 5 + Math.floor(state.rng() * 8);
  state.pearls += pearls;
  state.rewardChoices = rollRewards(node.type === 'elite' ? 2 : 0);
  state.rewardTitle = node.type === 'elite' ? 'Elite Defeated!' : 'The Tide Retreats';
  state.rewardNote = `+${pearls} pearls. Add one card to your deck, or skip.`;
  state.screen = 'reward';
  setStatus(state.rewardNote);
}

function tryPlay(handIndex, targetIndex = -1) {
  if (!canPlay(state, handIndex)) return;
  const card = CARDS[state.hand[handIndex]];
  if (card.target === 'enemy' && targetIndex < 0) {
    state.selected = state.selected === handIndex ? -1 : handIndex;
    setStatus(`${card.name} selected — click an enemy.`);
    return;
  }
  if (playCard(state, handIndex, targetIndex)) {
    state.stats.cardsPlayed++;
    setStatus(state.log);
    if (battleWon(state)) {
      state.busy = true;
      for (const [i] of state.enemies.entries()) {
        const pos = enemyPos(state, i);
        burst(state, pos.x, pos.y, '#ffd60a', 26);
      }
      setTimeout(() => { state.busy = false; winBattle(); }, 850);
    }
  }
}

function endTurn() {
  if (state.screen !== 'battle' || state.phase !== 'player' || state.busy) return;
  state.selected = -1;
  state.discardPile.push(...state.hand);
  state.hand = [];
  state.phase = 'enemy';
  state.busy = true;
  const queue = enemyPhaseQueue(state);
  let i = 0;
  const step = () => {
    if (state.player.hp <= 0) {
      state.busy = false;
      state.screen = 'defeat';
      setStatus('The light goes out...');
      return;
    }
    if (battleWon(state)) { state.busy = false; winBattle(); return; }
    if (i >= queue.length) {
      endRound(state);
      state.busy = false;
      setStatus(`Turn ${state.turn}. Your move, keeper.`);
      return;
    }
    const { enemy, idx } = queue[i++];
    executeIntent(state, enemy, idx);
    setTimeout(step, 680);
  };
  setTimeout(step, 420);
}

// ------------------------------------------------------------------ input
function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('mousemove', (ev) => {
  const p = toGame(ev);
  state.mouse = p;
  state.hoverCard = -1;
  state.hoverNode = null;
  state.hoverBtn = null;
  if (state.screen === 'battle') {
    const layout = handLayout(state.hand.length);
    for (let i = layout.length - 1; i >= 0; i--) {
      const c = layout[i];
      if (Math.abs(p.x - c.x) <= c.w / 2 && Math.abs(p.y - c.y) <= c.h / 2) {
        state.hoverCard = i; break;
      }
    }
    if (inRect(p, END_TURN)) state.hoverBtn = 'end';
  } else if (state.screen === 'map') {
    for (const row of state.map.rows) for (const node of row) {
      const pos = mapNodePos(node);
      if (Math.hypot(p.x - pos.x, p.y - pos.y) <= 42) state.hoverNode = node.id;
    }
  } else if (state.screen === 'title' && inRect(p, START_BTN)) state.hoverBtn = 'start';
  else if (state.screen === 'reward' && inRect(p, SKIP_BTN)) state.hoverBtn = 'skip';
  else if ((state.screen === 'victory' || state.screen === 'defeat') && inRect(p, RESTART_BTN)) state.hoverBtn = 'restart';
});

canvas.addEventListener('click', (ev) => {
  const p = toGame(ev);
  if (state.screen === 'title') {
    if (inRect(p, START_BTN)) newRun(seedFromParams());
    return;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    if (inRect(p, RESTART_BTN)) newRun(seedFromParams(true));
    return;
  }
  if (state.screen === 'map') {
    for (const id of state.available) {
      const node = state.map.byId[id];
      const pos = mapNodePos(node);
      if (Math.hypot(p.x - pos.x, p.y - pos.y) <= 44) { enterNode(node); return; }
    }
    return;
  }
  if (state.screen === 'rest') {
    if (inRect(p, REST_BTNS[0])) {
      const heal = Math.round(state.player.maxHp * 0.3);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
      afterNode();
    } else if (inRect(p, REST_BTNS[1])) {
      state.player.maxHp += 8;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 8);
      afterNode();
    }
    return;
  }
  if (state.screen === 'reward') {
    const spots = rewardSpots();
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      if (Math.abs(p.x - s.x) <= s.w / 2 && Math.abs(p.y - s.y) <= s.h / 2) {
        state.deck.push(state.rewardChoices[i]);
        setStatus(`${CARDS[state.rewardChoices[i]].name} added to your deck (${state.deck.length} cards).`);
        afterNode();
        return;
      }
    }
    if (inRect(p, SKIP_BTN)) afterNode();
    return;
  }
  if (state.screen === 'battle') {
    if (inRect(p, END_TURN)) { endTurn(); return; }
    // enemy target?
    if (state.selected >= 0) {
      for (let i = 0; i < state.enemies.length; i++) {
        const enemy = state.enemies[i];
        if (enemy.dead) continue;
        const pos = enemyPos(state, i);
        if (Math.abs(p.x - pos.x) <= 105 && Math.abs(p.y - pos.y) <= 130) {
          tryPlay(state.selected, i);
          return;
        }
      }
    }
    const layout = handLayout(state.hand.length);
    for (let i = layout.length - 1; i >= 0; i--) {
      const c = layout[i];
      if (Math.abs(p.x - c.x) <= c.w / 2 && Math.abs(p.y - c.y) <= c.h / 2) {
        tryPlay(i);
        return;
      }
    }
    state.selected = -1;
  }
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) { newRun(seedFromParams()); return; }
  if ((state.screen === 'victory' || state.screen === 'defeat') && (key === 'r' || key === 'enter')) {
    newRun(seedFromParams(true)); return;
  }
  if (key === 'escape') { state.selected = -1; return; }
  if (state.screen === 'battle') {
    if (key === 'e' || key === 'enter') { endTurn(); return; }
    const n = parseInt(key, 10);
    if (n >= 1 && n <= state.hand.length) {
      const card = CARDS[state.hand[n - 1]];
      if (card.target === 'enemy' && state.selected === n - 1) {
        const first = state.enemies.findIndex((e) => !e.dead);
        tryPlay(n - 1, first);
      } else tryPlay(n - 1);
    }
  } else if (state.screen === 'map') {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= state.available.length) enterNode(state.map.byId[state.available[n - 1]]);
  } else if (state.screen === 'reward') {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= state.rewardChoices.length) {
      state.deck.push(state.rewardChoices[n - 1]);
      afterNode();
    } else if (key === 's') afterNode();
  }
});

function seedFromParams(fresh = false) {
  const s = params.get('seed');
  if (s && !fresh) return parseInt(s, 10) || 7;
  return (Date.now() % 1000000000) + (fresh ? 1 : 0);
}

function rewardSpots() {
  return [340, 640, 940].map((x) => ({ x, y: 368, w: 196, h: 274 }));
}

// ------------------------------------------------------------------ draw
function drawBattle(t) {
  drawBackdrop(ctx, t);
  drawKeeper(ctx, 215, 336, t, state.player);
  state.enemies.forEach((enemy, i) => {
    if (!enemy.dead) drawEnemy(ctx, state, enemy, i, t, state.selected >= 0);
  });
  drawTopBar(ctx, state);
  if (state.log) drawText(ctx, state.log, W / 2, 82, 19, 'rgba(241,250,238,0.92)');
  if (state.selected >= 0) {
    drawText(ctx, 'Choose a target', W / 2, 116, 20, '#ffd60a');
  }
  drawEnergy(ctx, state);
  drawPile(ctx, 196, H - 96, state.drawPile.length, 'Draw pile', '#264653');
  drawPile(ctx, 1166, H - 70, state.discardPile.length, 'Discard', '#5a4a3a');
  drawButton(ctx, END_TURN, state.phase === 'player' ? 'End Turn (E)' : 'Tide moves...', {
    primary: state.phase === 'player', hover: state.hoverBtn === 'end',
    disabled: state.phase !== 'player' || state.busy, size: 19,
  });
  const layout = handLayout(state.hand.length);
  layout.forEach((spot, i) => {
    const lift = i === state.hoverCard || i === state.selected ? 34 : 0;
    drawCard(ctx, state.hand[i], spot.x, spot.y - lift, spot.w, spot.h, {
      angle: lift ? 0 : spot.angle,
      affordable: CARDS[state.hand[i]].cost <= state.player.energy,
      selected: i === state.selected,
      hover: i === state.hoverCard,
      keyHint: `${i + 1}`,
    });
  });
  drawFx(ctx, state);
}

function drawTitle(t) {
  drawBackdrop(ctx, t, 0.12);
  drawKeeper(ctx, 215, 372, t, state.player, false);
  drawText(ctx, 'TIDEBOUND', W / 2 + 90, 148, 84, '#fdf6e3', 'center', '800');
  drawText(ctx, 'LANTERN', W / 2 + 90, 232, 84, '#ffb703', 'center', '800');
  drawText(ctx, 'A roguelike deckbuilder of light against the tide', W / 2 + 90, 292, 23, '#a8dadc');
  wrapText(ctx,
    'Climb the reef chart, fight the tide\u2019s monsters, draft new cards — ' +
    'and silence the Drowned Bell at the top.',
    W / 2 + 90, 320, 680, 26, 19, '#f1faee');
  const preview = ['beam', 'tidewall', 'sunburst'];
  preview.forEach((id, i) => {
    drawCard(ctx, id, 560 + i * 168, 452, 126, 176, { angle: (i - 1) * 0.07 });
  });
  drawButton(ctx, START_BTN, 'Light the Lamp — Start', { primary: true, hover: state.hoverBtn === 'start', size: 23 });
  drawText(ctx, 'Mouse: click a card, then a target  ·  Keys 1-9 play cards, E ends turn', W / 2, 640, 17, 'rgba(241,250,238,0.85)');
  drawText(ctx, 'Watch enemy intents above their heads. Block resets each turn. Vulnerable = +50% damage taken.', W / 2, 668, 16, 'rgba(168,218,220,0.85)');
}

function drawReward(t) {
  drawBackdrop(ctx, t, 0.42);
  drawTopBar(ctx, state);
  drawText(ctx, state.rewardTitle, W / 2, 118, 44, '#ffd166', 'center', '800');
  drawText(ctx, state.rewardNote, W / 2, 164, 21, '#f1faee');
  rewardSpots().forEach((spot, i) => {
    const hover = Math.abs(state.mouse.x - spot.x) <= spot.w / 2 &&
      Math.abs(state.mouse.y - spot.y) <= spot.h / 2;
    drawCard(ctx, state.rewardChoices[i], spot.x, spot.y - (hover ? 12 : 0), spot.w, spot.h, { hover, keyHint: `${i + 1}` });
  });
  drawButton(ctx, SKIP_BTN, 'Skip (S)', { hover: state.hoverBtn === 'skip', size: 19 });
}

function drawRest(t) {
  drawBackdrop(ctx, t, 0.3);
  drawTopBar(ctx, state);
  drawText(ctx, 'Sheltered Cove', W / 2, 150, 48, '#95d5b2', 'center', '800');
  drawText(ctx, 'The water is calm here. The lamp burns low and steady.', W / 2, 202, 21, '#f1faee');
  const heal = Math.round(state.player.maxHp * 0.3);
  const options = [
    { title: 'Rest by the fire', body: `Heal ${heal} HP\n(${state.player.hp} → ${Math.min(state.player.maxHp, state.player.hp + heal)})` },
    { title: 'Temper the lamp', body: `+8 Max HP and heal 8\n(${state.player.maxHp} → ${state.player.maxHp + 8} max)` },
  ];
  options.forEach((opt, i) => {
    const r = REST_BTNS[i];
    const hover = inRect(state.mouse, r);
    ctx.fillStyle = hover ? 'rgba(42,157,143,0.9)' : 'rgba(20,38,64,0.92)';
    rr(ctx, r.x, r.y, r.w, r.h, 18); ctx.fill();
    ctx.strokeStyle = '#95d5b2'; ctx.lineWidth = 2.5; ctx.stroke();
    drawText(ctx, opt.title, r.x + r.w / 2, r.y + 42, 26, '#fdf6e3');
    opt.body.split('\n').forEach((line, j) =>
      drawText(ctx, line, r.x + r.w / 2, r.y + 86 + j * 30, 20, '#d8f3dc'));
  });
}

function drawEnd(t, won) {
  drawBackdrop(ctx, t, won ? 0.05 : 0.55);
  drawKeeper(ctx, 215, 372, t, state.player, false);
  drawText(ctx, won ? 'DAWN BREAKS' : 'THE LIGHT GOES OUT', W / 2 + 80, 190, 62,
    won ? '#ffd166' : '#ff8fa3', 'center', '800');
  wrapText(ctx, won
    ? 'The Drowned Bell sinks silent beneath a calm sea. Ships will find the harbour tonight, keeper — because your light held.'
    : 'The tide takes the reef, and the harbour goes dark. But every keeper lights the lamp again.',
    W / 2 + 80, 262, 660, 30, 21, '#f1faee');
  drawText(ctx,
    `Fights: ${state.stats.fights}   ·   Cards played: ${state.stats.cardsPlayed}   ·   Deck: ${state.deck.length} cards   ·   Pearls: ${state.pearls}`,
    W / 2 + 80, 380, 20, '#a8dadc');
  drawButton(ctx, RESTART_BTN, won ? 'Next Night (R)' : 'Light It Again (R)',
    { primary: true, hover: state.hoverBtn === 'restart', size: 22 });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < 1.25);
  for (const p of state.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const e of state.enemies) {
    e.flash = Math.max(0, e.flash - dt * 2.2);
    e.lunge = Math.max(0, e.lunge - dt * 2.4);
  }
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'title') drawTitle(t);
  else if (state.screen === 'map') { drawMap(ctx, state, t, state.hoverNode); drawTopBar(ctx, state); }
  else if (state.screen === 'battle') drawBattle(t);
  else if (state.screen === 'reward') drawReward(t);
  else if (state.screen === 'rest') drawRest(t);
  else if (state.screen === 'victory') drawEnd(t, true);
  else if (state.screen === 'defeat') drawEnd(t, false);
  requestAnimationFrame(frame);
}

// ------------------------------------------------- screenshot / demo hooks
function setupShot(kind) {
  const seed = parseInt(params.get('seed') || '42', 10);
  newRun(seed);
  if (kind === 'map') {
    // Mid-climb: three rooms cleared, next row lit.
    state.deck.push('beam', 'saltward', 'oil');
    state.player.hp = 51;
    state.pearls = 64;
    let node = state.map.rows[0][1];
    for (let r = 0; r < 3; r++) {
      node.done = true;
      const nextId = node.next[Math.min(1, node.next.length - 1)];
      state.available = node.next;
      node = state.map.byId[nextId];
    }
    state.screen = 'map';
  } else if (kind === 'battle') {
    state.deck.push('beam', 'saltward', 'oil', 'twinlamp', 'chart', 'fogveil');
    state.pearls = 87;
    state.currentNode = state.map.rows[3][1];
    startBattle(state, ['crab', 'gull'], 3);
    state.screen = 'battle';
    state.turn = 3;
    state.player.hp = 54;
    state.player.block = 8;
    state.player.energy = 2;
    state.hand = ['beam', 'saltward', 'oil', 'twinlamp', 'chart'];
    state.drawPile = ['slash', 'brace', 'flare', 'slash', 'brace', 'fogveil'];
    state.discardPile = ['slash', 'brace', 'flare', 'slash'];
    state.enemies[0].hp = 31;
    state.enemies[0].vuln = 2;
    state.enemies[0].intent = state.enemies[0].def.moves[0]; // Snap 8
    state.enemies[1].hp = 19;
    state.enemies[1].intent = state.enemies[1].def.moves[2]; // Dive 9
    state.log = 'Turn 3 — the crab is Vulnerable. Strike now!';
  } else if (kind === 'reward') {
    state.deck.push('beam', 'saltward', 'oil');
    state.player.hp = 58;
    state.pearls = 112;
    state.currentNode = state.map.rows[2][1];
    state.rewardChoices = ['sunburst', 'tidewall', 'echobell'];
    state.rewardTitle = 'The Tide Retreats';
    state.rewardNote = '+31 pearls. Add one card to your deck, or skip.';
    state.screen = 'reward';
  } else if (kind === 'boss') {
    state.deck.push('beam', 'sunburst', 'tidewall', 'echobell', 'pierce', 'stormglass');
    state.pearls = 203;
    state.currentNode = state.map.rows[7][0];
    startBattle(state, ['bell'], 7);
    state.screen = 'battle';
    state.turn = 2;
    state.player.hp = 63;
    state.player.block = 14;
    state.player.strength = 2;
    state.hand = ['pierce', 'tidewall', 'flare', 'slash', 'kindle'];
    state.drawPile = ['slash', 'brace', 'beam', 'oil', 'chart', 'brace', 'slash'];
    state.discardPile = ['brace', 'slash', 'flare'];
    state.enemies[0].hp = 121;
    state.enemies[0].intent = state.enemies[0].def.moves[1];
    state.log = 'The Drowned Bell tolls for your light!';
  } else {
    state.screen = 'title';
  }
}

const shot = params.get('shot');
if (shot) setupShot(shot);
window.__tidebound = state; // handy for local debugging / screenshots
requestAnimationFrame(frame);
