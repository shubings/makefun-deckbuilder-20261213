// All drawing for Tidebound Lantern: a moonlit reef, a lighthouse keeper,
// and the tide's monsters, painted with plain canvas shapes (no assets).

import { CARDS } from './cards.js';
import { enemyPos, intentText } from './battle.js';
import { NODE_LABELS } from './map.js';

export const W = 1280;
export const H = 720;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '700', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color));
  return lines.length;
}

// ---------------------------------------------------------------- scenery
export function drawBackdrop(ctx, t, dim = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.55, '#14264a');
  sky.addColorStop(0.78, '#1d4e5e');
  sky.addColorStop(1, '#0e2a38');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // stars (fixed pseudo-random field)
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 110; i++) {
    const sx = (i * 137.5) % W;
    const sy = (i * 89.3) % 380;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;

  // moon + halo
  const halo = ctx.createRadialGradient(1120, 92, 10, 1120, 92, 130);
  halo.addColorStop(0, 'rgba(255,243,196,0.5)');
  halo.addColorStop(1, 'rgba(255,243,196,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(960, 0, 320, 260);
  ctx.fillStyle = '#fdf6d8';
  ctx.beginPath(); ctx.arc(1120, 92, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(210,200,160,0.55)';
  ctx.beginPath(); ctx.arc(1106, 80, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1134, 106, 5, 0, Math.PI * 2); ctx.fill();

  // lighthouse on the left rocks, beam sweeping the sea
  const beamAngle = Math.sin(t * 0.25) * 0.16 + 0.12;
  ctx.save();
  ctx.translate(118, 150);
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, 900, 0);
  beam.addColorStop(0, 'rgba(255,224,130,0.34)');
  beam.addColorStop(1, 'rgba(255,224,130,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(900, -95); ctx.lineTo(900, 95); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#1a2233';
  ctx.beginPath(); // rock
  ctx.moveTo(0, 470); ctx.lineTo(60, 408); ctx.lineTo(150, 396); ctx.lineTo(230, 448); ctx.lineTo(260, 470);
  ctx.lineTo(260, 560); ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
  // tower with stripes
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#c1443c' : '#e8e3d5';
    const y0 = 190 + i * 44;
    const wTop = 52 + i * 5;
    ctx.beginPath();
    ctx.moveTo(118 - wTop / 2, y0); ctx.lineTo(118 + wTop / 2, y0);
    ctx.lineTo(118 + (wTop + 5) / 2, y0 + 44); ctx.lineTo(118 - (wTop + 5) / 2, y0 + 44);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#232a3d';
  ctx.fillRect(88, 158, 60, 34); // lamp room
  const lampGlow = ctx.createRadialGradient(118, 175, 2, 118, 175, 46);
  lampGlow.addColorStop(0, 'rgba(255,230,150,0.95)');
  lampGlow.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(66, 124, 104, 104);
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.arc(118, 175, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141a2a';
  ctx.beginPath(); ctx.moveTo(80, 158); ctx.lineTo(118, 126); ctx.lineTo(156, 158); ctx.closePath(); ctx.fill();

  // sea + animated wave crests
  const sea = ctx.createLinearGradient(0, 452, 0, H);
  sea.addColorStop(0, '#175263');
  sea.addColorStop(1, '#0a2436');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 452, W, H - 452);
  ctx.strokeStyle = 'rgba(168,218,220,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 472 + row * 48 + Math.sin(x * 0.018 + t * 1.6 + row * 1.7) * 5;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.globalAlpha = 0.5 - row * 0.07;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // moon glitter path
  ctx.fillStyle = 'rgba(253,246,216,0.16)';
  for (let i = 0; i < 30; i++) {
    const gy = 460 + i * 8.5;
    const gw = 14 + ((i * 37) % 46) + Math.sin(t * 3 + i * 2.1) * 7;
    const gx = 1120 + Math.sin(i * 12.9898) * (18 + i * 1.6);
    ctx.fillRect(gx - gw / 2, gy, gw, 2.2);
  }
  if (dim > 0) { ctx.fillStyle = `rgba(4,8,20,${dim})`; ctx.fillRect(0, 0, W, H); }
}

// ---------------------------------------------------------------- keeper
export function drawKeeper(ctx, x, y, t, player, showBar = true) {
  const bob = Math.sin(t * 2) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  // shadow rock
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 96 - bob, 78, 15, 0, 0, Math.PI * 2); ctx.fill();
  // coat
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.moveTo(-30, 92); ctx.quadraticCurveTo(-38, 10, -20, -28);
  ctx.lineTo(20, -28); ctx.quadraticCurveTo(38, 10, 32, 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-4, -28, 8, 120);
  // scarf
  ctx.fillStyle = '#c1443c';
  rr(ctx, -22, -42, 46, 15, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, -30); ctx.lineTo(30, 14 + Math.sin(t * 3) * 3); ctx.lineTo(16, 16); ctx.closePath(); ctx.fill();
  // head + sou'wester hat
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -58, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#264653';
  ctx.beginPath(); ctx.ellipse(0, -72, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -74, 19, Math.PI, 0); ctx.fill();
  // beard + eyes
  ctx.fillStyle = '#e8e3d5';
  ctx.beginPath(); ctx.arc(0, -44, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill();
  ctx.fillStyle = '#1d3557';
  ctx.beginPath(); ctx.arc(-7, -60, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -60, 2.6, 0, Math.PI * 2); ctx.fill();
  // arm holding lantern out toward the tide
  ctx.strokeStyle = '#e9c46a';
  ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -8); ctx.lineTo(64, 16); ctx.stroke();
  const sway = Math.sin(t * 2.4) * 0.12;
  ctx.save();
  ctx.translate(68, 18); ctx.rotate(sway);
  const glow = ctx.createRadialGradient(0, 26, 2, 0, 26, 74);
  glow.addColorStop(0, 'rgba(255,214,110,0.75)');
  glow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-76, -50, 152, 152);
  ctx.strokeStyle = '#3a2e1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 10); ctx.stroke();
  ctx.fillStyle = '#3a2e1e';
  rr(ctx, -13, 10, 26, 34, 4); ctx.fill();
  ctx.fillStyle = '#ffd60a';
  rr(ctx, -9, 15, 18, 24, 3); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(0, 27, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
  if (showBar) drawHealthBar(ctx, x, y + 118, 150, player.hp, player.maxHp, player.block);
  const tags = [];
  if (player.strength) tags.push(`Str ${player.strength}`);
  if (player.weak) tags.push(`Weak ${player.weak}`);
  if (player.vuln) tags.push(`Vuln ${player.vuln}`);
  if (tags.length) text(ctx, tags.join('   '), x, y + 142, 15, '#ffd166');
}

export function drawHealthBar(ctx, x, y, w, hp, maxHp, block = 0) {
  ctx.fillStyle = 'rgba(8,12,24,0.78)';
  rr(ctx, x - w / 2 - 3, y - 11, w + 6, 22, 11); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = frac > 0.45 ? '#d1495b' : '#ff5964';
  if (frac > 0) { rr(ctx, x - w / 2, y - 8, Math.max(14, w * frac), 16, 8); ctx.fill(); }
  text(ctx, `${Math.max(0, hp)} / ${maxHp}`, x, y + 0.5, 14, '#ffffff');
  if (block > 0) {
    ctx.fillStyle = '#457b9d';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 16, y - 14); ctx.lineTo(x - w / 2 - 2, y - 19);
    ctx.lineTo(x - w / 2 + 12, y - 14); ctx.lineTo(x - w / 2 + 12, y + 2);
    ctx.quadraticCurveTo(x - w / 2 - 2, y + 14, x - w / 2 - 16, y + 2);
    ctx.closePath(); ctx.fill();
    text(ctx, `${block}`, x - w / 2 - 2, y - 2, 15, '#ffffff');
  }
}

// ---------------------------------------------------------------- enemies
function eyes(ctx, x, y, gap, r, angry = true) {
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath(); ctx.arc(x + s * gap, y, r * 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14213d';
    ctx.beginPath(); ctx.arc(x + s * gap - 2, y + 1, r, 0, Math.PI * 2); ctx.fill();
    if (angry) {
      ctx.strokeStyle = '#14213d'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + s * gap - s * r * 1.8, y - r * 2.6);
      ctx.lineTo(x + s * gap + s * r * 1.4, y - r * 1.5);
      ctx.stroke();
    }
  }
}

const ENEMY_ART = {
  imp(ctx, e, t) {
    const b = e.def;
    ctx.fillStyle = b.body;
    ctx.beginPath(); ctx.ellipse(0, 6, 52, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.belly;
    ctx.beginPath(); ctx.ellipse(0, 26, 32, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.accent; // horns + fin
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 30, -42); ctx.lineTo(s * 52, -78); ctx.lineTo(s * 12, -52); ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(10, -84); ctx.lineTo(-12, -80); ctx.closePath(); ctx.fill();
    eyes(ctx, 0, -22, 19, 5);
    ctx.fillStyle = '#fff'; // fangs
    for (const fx of [-16, 0, 16]) {
      ctx.beginPath(); ctx.moveTo(fx - 5, 2); ctx.lineTo(fx + 5, 2); ctx.lineTo(fx, 14); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = b.body; ctx.lineWidth = 13; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 46, 8);
      ctx.quadraticCurveTo(s * 74, 22 + Math.sin(t * 4 + s) * 6, s * 70, 48); ctx.stroke();
    }
  },
  gull(ctx, e, t) {
    const b = e.def;
    const flap = Math.sin(t * 6) * 14;
    ctx.fillStyle = '#aebfc7';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 18, -6);
      ctx.quadraticCurveTo(s * 86, -52 - flap, s * 104, -6 - flap);
      ctx.quadraticCurveTo(s * 60, 14, s * 20, 18);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = b.body;
    ctx.beginPath(); ctx.ellipse(0, 8, 44, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.belly;
    ctx.beginPath(); ctx.ellipse(0, 24, 28, 34, 0, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, 0, -26, 16, 4.6);
    ctx.fillStyle = b.accent; // beak
    ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = b.accent; ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 14, 56); ctx.lineTo(s * 14, 74); ctx.stroke();
    }
  },
  crab(ctx, e, t) {
    const b = e.def;
    ctx.strokeStyle = b.accent; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(s * 48, 26 + i * 6);
      ctx.quadraticCurveTo(s * 84, 34 + i * 14, s * 88, 66 + i * 4); ctx.stroke();
    }
    ctx.fillStyle = b.body;
    ctx.beginPath(); ctx.ellipse(0, 8, 66, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.belly;
    ctx.beginPath(); ctx.ellipse(0, 22, 44, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = b.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 4, 40, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    for (const s of [-1, 1]) { // claws
      const lift = Math.sin(t * 3 + s * 2) * 5;
      ctx.fillStyle = b.body;
      ctx.beginPath(); ctx.arc(s * 72, -26 + lift, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0e2a38';
      ctx.beginPath();
      ctx.moveTo(s * 72, -26 + lift); ctx.lineTo(s * 98, -44 + lift); ctx.lineTo(s * 94, -14 + lift);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = b.accent; ctx.lineWidth = 5;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 16, -34); ctx.lineTo(s * 20, -58); ctx.stroke();
    }
    eyes(ctx, 0, -62, 20, 5);
  },
  kelp(ctx, e, t) {
    const b = e.def;
    ctx.strokeStyle = b.body; ctx.lineWidth = 15; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 22, 30);
      ctx.quadraticCurveTo(i * 30 + Math.sin(t * 2.4 + i) * 12, 62, i * 26, 84); ctx.stroke();
    }
    ctx.fillStyle = b.body;
    ctx.beginPath(); ctx.ellipse(0, -4, 54, 66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.belly;
    ctx.beginPath(); ctx.ellipse(0, 22, 34, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.accent; // kelp fronds on head
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 16, -62);
      ctx.quadraticCurveTo(i * 22 + Math.sin(t * 3 + i * 1.4) * 9, -96, i * 13, -116);
      ctx.quadraticCurveTo(i * 8, -92, i * 10, -60);
      ctx.closePath(); ctx.fill();
    }
    eyes(ctx, 0, -34, 20, 5.4);
    ctx.fillStyle = '#1b4332';
    ctx.beginPath(); ctx.ellipse(0, -2, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (const fx of [-10, 10]) {
      ctx.beginPath(); ctx.moveTo(fx - 4, -10); ctx.lineTo(fx + 4, -10); ctx.lineTo(fx, 2); ctx.closePath(); ctx.fill();
    }
  },
  wraith(ctx, e, t) {
    const b = e.def;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = b.body;
    ctx.beginPath();
    ctx.moveTo(-46, 66);
    ctx.quadraticCurveTo(-56, -30, 0, -70);
    ctx.quadraticCurveTo(56, -30, 46, 66);
    for (let i = 0; i < 4; i++) {
      const x = 46 - (i + 0.5) * 23;
      ctx.quadraticCurveTo(x, 44 + Math.sin(t * 4 + i * 1.6) * 9, x - 11.5, 66);
    }
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#10182e';
    ctx.beginPath(); ctx.ellipse(0, -30, 30, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#90e0ef'; // glowing eyes
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.arc(s * 13, -36, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(0, -8, 7, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = b.body; ctx.lineWidth = 12; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 42, 0);
      ctx.quadraticCurveTo(s * 72, 16 + Math.sin(t * 3.4 + s) * 8, s * 66, 42); ctx.stroke();
    }
  },
  eel(ctx, e, t) {
    const b = e.def;
    ctx.strokeStyle = b.body; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(58, 74);
    ctx.bezierCurveTo(-30, 78, -58, 22, -16, -2);
    ctx.bezierCurveTo(22, -24, 8, -52, -6, -66);
    ctx.stroke();
    ctx.strokeStyle = b.accent; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(50, 62);
    ctx.bezierCurveTo(-24, 64, -44, 20, -10, 2);
    ctx.stroke();
    ctx.fillStyle = b.body;
    ctx.beginPath(); ctx.ellipse(-8, -66, 30, 26, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0aaff'; // lamprey mouth ring
    ctx.beginPath(); ctx.arc(-26, -52, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3c096c';
    ctx.beginPath(); ctx.arc(-26, -52, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(-26 + Math.cos(a) * 10.5, -52 + Math.sin(a) * 10.5, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    eyes(ctx, 2, -80, 13, 4.2);
  },
  knight(ctx, e, t) {
    const b = e.def;
    ctx.fillStyle = '#495057'; // legs
    ctx.fillRect(-34, 44, 22, 44); ctx.fillRect(14, 44, 22, 44);
    ctx.fillStyle = b.body; // cuirass
    rr(ctx, -46, -34, 92, 86, 20); ctx.fill();
    ctx.fillStyle = b.belly;
    rr(ctx, -34, -24, 68, 62, 16); ctx.fill();
    ctx.fillStyle = '#e9e4d8'; // barnacles
    for (const [bx, by, br] of [[-26, 18, 9], [22, 30, 7], [4, -12, 6], [-8, 36, 5]]) {
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8d8577';
      ctx.beginPath(); ctx.arc(bx, by, br * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e9e4d8';
    }
    // helm
    ctx.fillStyle = b.body;
    ctx.beginPath(); ctx.arc(0, -56, 32, Math.PI, 0); ctx.fill();
    ctx.fillRect(-32, -56, 64, 26);
    ctx.fillStyle = '#10182e';
    ctx.fillRect(-24, -52, 48, 9);
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath(); ctx.arc(-11, -47.5, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -47.5, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#386641'; // seaweed plume
    ctx.beginPath();
    ctx.moveTo(-4, -86); ctx.quadraticCurveTo(16 + Math.sin(t * 3) * 6, -104, 30, -88);
    ctx.quadraticCurveTo(12, -80, 2, -76); ctx.closePath(); ctx.fill();
    // shield + rusty sword
    ctx.fillStyle = '#5a6b7a';
    ctx.beginPath();
    ctx.moveTo(-84, -34); ctx.lineTo(-48, -44); ctx.lineTo(-48, 26);
    ctx.quadraticCurveTo(-66, 52, -84, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = b.accent; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(52, 6); ctx.lineTo(92, -52); ctx.stroke();
    ctx.strokeStyle = b.accent; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(42, -4); ctx.lineTo(62, 14); ctx.stroke();
  },
  bell(ctx, e, t) {
    const b = e.def;
    ctx.strokeStyle = '#3d348b'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { // tentacles
      ctx.beginPath(); ctx.moveTo(i * 30, 44);
      ctx.quadraticCurveTo(i * 44 + Math.sin(t * 2.6 + i * 1.5) * 16, 84, i * 36, 106); ctx.stroke();
    }
    const grad = ctx.createLinearGradient(-80, -110, 80, 60);
    grad.addColorStop(0, '#d9b45b'); grad.addColorStop(0.55, b.body); grad.addColorStop(1, '#5e4a22');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-34, -104);
    ctx.quadraticCurveTo(-72, -60, -78, 30);
    ctx.quadraticCurveTo(-80, 52, -58, 54);
    ctx.lineTo(58, 54);
    ctx.quadraticCurveTo(80, 52, 78, 30);
    ctx.quadraticCurveTo(72, -60, 34, -104);
    ctx.quadraticCurveTo(0, -122, -34, -104);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(61,52,139,0.65)'; ctx.lineWidth = 4;
    for (const yy of [-58, -6, 36]) {
      ctx.beginPath(); ctx.moveTo(-72, yy); ctx.quadraticCurveTo(0, yy + 16, 72, yy); ctx.stroke();
    }
    ctx.fillStyle = '#386641'; // seaweed drape
    ctx.beginPath();
    ctx.moveTo(-70, -40); ctx.quadraticCurveTo(-40, 6, -52, 48);
    ctx.quadraticCurveTo(-66, 10, -78, 30); ctx.closePath(); ctx.fill();
    // clapper face
    ctx.fillStyle = '#241d4d';
    ctx.beginPath(); ctx.ellipse(0, 2, 34, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.arc(s * 14, -12, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 22, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#5e4a22';
    ctx.beginPath(); ctx.arc(0, -116, 13, 0, Math.PI * 2); ctx.fill();
  },
};

export function drawEnemy(ctx, state, enemy, index, t, targeted) {
  const pos = enemyPos(state, index);
  const lungeX = enemy.lunge > 0 ? -Math.sin(enemy.lunge * Math.PI) * 46 : 0;
  const bob = Math.sin(t * 2.2 + index * 1.9) * 5;
  const x = pos.x + lungeX;
  const y = pos.y + bob;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 104, 82 * enemy.def.scale, 15, 0, 0, Math.PI * 2); ctx.fill();
  if (targeted) {
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3.5;
    ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.ellipse(x, y, 104 * enemy.def.scale, 122 * enemy.def.scale, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(enemy.def.scale, enemy.def.scale);
  if (enemy.flash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(enemy.flash * 18));
  ENEMY_ART[enemy.id](ctx, enemy, t);
  ctx.restore();

  text(ctx, enemy.name, pos.x, pos.y + 128, 19, '#f1faee');
  drawHealthBar(ctx, pos.x, pos.y + 152, 150, enemy.hp, enemy.maxHp, enemy.block);
  const tags = [];
  if (enemy.strength) tags.push(`Str ${enemy.strength}`);
  if (enemy.vuln) tags.push(`Vuln ${enemy.vuln}`);
  if (enemy.weak) tags.push(`Weak ${enemy.weak}`);
  if (enemy.saltburn) tags.push(`Saltburn ${enemy.saltburn}`);
  if (tags.length) text(ctx, tags.join('   '), pos.x, pos.y + 176, 15, '#ffd166');

  // intent bubble
  if (enemy.intent && state.phase === 'player') {
    const iy = pos.y - 148 * enemy.def.scale;
    const kind = enemy.intent.kind;
    const label = intentText(enemy);
    ctx.fillStyle = 'rgba(10,16,34,0.88)';
    const wBubble = Math.max(86, label.length * 11 + 52);
    rr(ctx, pos.x - wBubble / 2, iy - 21, wBubble, 42, 21); ctx.fill();
    ctx.strokeStyle = kind === 'attack' ? '#e4572e' : kind === 'defend' ? '#457b9d' : '#c77dff';
    ctx.lineWidth = 2.5; ctx.stroke();
    drawIntentIcon(ctx, kind, pos.x - wBubble / 2 + 26, iy);
    text(ctx, label, pos.x + 14, iy + 1, 19, '#ffffff');
  }
}

function drawIntentIcon(ctx, kind, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (kind === 'attack') { // crossed claw slash
    ctx.strokeStyle = '#ff8c5a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const off of [-7, 0, 7]) {
      ctx.beginPath(); ctx.moveTo(off - 6, -11); ctx.lineTo(off + 6, 11); ctx.stroke();
    }
  } else if (kind === 'defend') {
    ctx.fillStyle = '#7fb3c8';
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(11, -8); ctx.lineTo(11, 3);
    ctx.quadraticCurveTo(0, 15, -11, 3); ctx.lineTo(-11, -8);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'buff') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(11, 2); ctx.lineTo(4, 2); ctx.lineTo(4, 13);
    ctx.lineTo(-4, 13); ctx.lineTo(-4, 2); ctx.lineTo(-11, 2);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0.4, Math.PI * 1.75); ctx.stroke();
    ctx.fillStyle = '#c77dff';
    ctx.beginPath(); ctx.arc(10, -4, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- cards
const ICONS = {
  slash(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-20, 22); ctx.lineTo(20, -22); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, 26); ctx.lineTo(26, -10); ctx.stroke(); },
  shield(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(0, -26); ctx.lineTo(22, -16); ctx.lineTo(22, 6);
    ctx.quadraticCurveTo(0, 30, -22, 6); ctx.lineTo(-22, -16); ctx.closePath(); ctx.fill(); },
  flame(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(0, -28); ctx.quadraticCurveTo(22, -2, 15, 16);
    ctx.quadraticCurveTo(8, 30, 0, 30); ctx.quadraticCurveTo(-16, 28, -15, 8);
    ctx.quadraticCurveTo(-13, -8, 0, -28); ctx.fill(); },
  drop(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(0, -28); ctx.quadraticCurveTo(20, 4, 16, 16);
    ctx.quadraticCurveTo(10, 30, 0, 30); ctx.quadraticCurveTo(-18, 28, -16, 10);
    ctx.quadraticCurveTo(-12, -6, 0, -28); ctx.fill(); },
  chain(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-12, 12, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(12, -12, 13, 0, Math.PI * 2); ctx.stroke(); },
  ward(ctx) { ICONS.shield(ctx); ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); },
  fog(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const yy of [-16, 0, 16]) { ctx.beginPath();
      ctx.moveTo(-24, yy); ctx.quadraticCurveTo(0, yy - 10, 24, yy); ctx.stroke(); } },
  chart(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(-24, 20); ctx.quadraticCurveTo(-4, -18, 14, 4); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(18, -14, 6, 0, Math.PI * 2); ctx.fill(); },
  bolt(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(6, -30); ctx.lineTo(-16, 4); ctx.lineTo(-2, 4);
    ctx.lineTo(-8, 30); ctx.lineTo(18, -6); ctx.lineTo(3, -6); ctx.closePath(); ctx.fill(); },
  beam(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(26, -16); ctx.lineTo(26, 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-26, 0, 7, 0, Math.PI * 2); ctx.fill(); },
  anchor(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -20, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, 8); ctx.quadraticCurveTo(-22, 28, 0, 28);
    ctx.quadraticCurveTo(22, 28, 24, 8); ctx.stroke(); },
  twin(ctx) { for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 15, 0);
    ctx.fillStyle = '#fff'; rr(ctx, -9, -16, 18, 34, 4); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(0, 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); } },
  wave(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, 12);
    ctx.quadraticCurveTo(-13, -14, 2, 4); ctx.quadraticCurveTo(14, 18, 26, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, 26); ctx.quadraticCurveTo(0, 12, 26, 24); ctx.stroke(); },
  heart(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(0, 26); ctx.bezierCurveTo(-34, 2, -22, -26, 0, -12);
    ctx.bezierCurveTo(22, -26, 34, 2, 0, 26); ctx.fill(); },
  net(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 12, -24); ctx.lineTo(i * 12, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-24, i * 12); ctx.lineTo(24, i * 12); ctx.stroke();
    } },
  bell(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(-8, -24); ctx.quadraticCurveTo(-22, -4, -24, 16);
    ctx.lineTo(24, 16); ctx.quadraticCurveTo(22, -4, 8, -24);
    ctx.quadraticCurveTo(0, -30, -8, -24); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 24, 6, 0, Math.PI * 2); ctx.fill(); },
  sun(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
      ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29); ctx.stroke(); } },
  storm(ctx) { ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.arc(-10, -6, 15, 0, Math.PI * 2); ctx.arc(10, -10, 17, 0, Math.PI * 2);
    ctx.arc(2, 4, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath();
    ctx.moveTo(2, 8); ctx.lineTo(-8, 28); ctx.lineTo(0, 28); ctx.lineTo(-3, 40);
    ctx.lineTo(12, 16); ctx.lineTo(4, 16); ctx.closePath(); ctx.fill(); },
  pierce(ctx) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const yy of [-16, 0, 16]) { ctx.beginPath();
      ctx.moveTo(-26, yy); ctx.lineTo(16, yy); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath();
      ctx.moveTo(14, yy - 7); ctx.lineTo(28, yy); ctx.lineTo(14, yy + 7); ctx.closePath(); ctx.fill(); } },
  breakwater(ctx) { ctx.fillStyle = '#fff';
    for (const [bx, by, bw] of [[-24, 8, 20], [-4, -6, 22], [16, 8, 20], [-13, 20, 20], [8, 20, 20]]) {
      rr(ctx, bx, by, bw, 13, 5); ctx.fill(); } },
};

export function drawCard(ctx, cardId, x, y, w, h, opts = {}) {
  const card = CARDS[cardId];
  const { affordable = true, selected = false, hover = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  ctx.shadowColor = selected ? 'rgba(255,214,10,0.85)' : 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = selected ? 26 : 14;
  ctx.shadowOffsetY = 6;
  const frame = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  frame.addColorStop(0, '#fdf6e3');
  frame.addColorStop(1, '#e8dcc0');
  ctx.fillStyle = frame;
  rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = selected ? '#ffd60a' : hover ? '#f4a261' : '#8a6d3b';
  ctx.lineWidth = selected || hover ? 4 : 2.5;
  rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.stroke();

  // art window
  const art = ctx.createLinearGradient(0, -h / 2 + 34, 0, -h / 2 + 34 + h * 0.34);
  art.addColorStop(0, card.hue);
  art.addColorStop(1, '#14264a');
  ctx.fillStyle = art;
  rr(ctx, -w / 2 + 9, -h / 2 + 36, w - 18, h * 0.34, 9); ctx.fill();
  ctx.save();
  ctx.translate(0, -h / 2 + 36 + h * 0.17);
  ctx.scale(w / 150, w / 150);
  (ICONS[card.icon] || ICONS.slash)(ctx);
  ctx.restore();

  text(ctx, card.name, 0, -h / 2 + 19, Math.min(19, w * 0.125, (w - 30) / (card.name.length * 0.5)), '#2b2118');
  text(ctx, card.type.toUpperCase(), 0, -h / 2 + 44 + h * 0.34, 12.5, '#8a6d3b', 'center', '700', 'Verdana, sans-serif');
  wrapText(ctx, card.text, 0, -h / 2 + 68 + h * 0.34, w - 24, 19, Math.min(16.5, w * 0.108), '#3a2e1e');

  // cost orb
  ctx.fillStyle = affordable ? '#f4a261' : '#9a8f7d';
  ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7f4f24'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, `${card.cost}`, -w / 2 + 4, -h / 2 + 5, 21, '#2b2118');
  if (opts.keyHint) text(ctx, opts.keyHint, w / 2 - 14, h / 2 - 13, 13, '#8a6d3b', 'center', '700', 'Verdana, sans-serif');
  if (!affordable) { ctx.fillStyle = 'rgba(20,24,40,0.42)'; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill(); }
  ctx.restore();
}

// Hand layout shared by render + input.
export function handLayout(count) {
  const w = 152, h = 212;
  const gap = count <= 5 ? 158 : Math.min(158, 880 / count);
  const startX = W / 2 - (gap * (count - 1)) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * gap,
    y: H - 102 + Math.abs(i - (count - 1) / 2) * 7,
    w, h,
    angle: (i - (count - 1) / 2) * 0.045,
  }));
}

// ---------------------------------------------------------------- HUD bits
export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,26,0.72)';
  ctx.fillRect(0, 0, W, 52);
  ctx.strokeStyle = 'rgba(244,162,97,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(W, 52); ctx.stroke();
  // heart
  ctx.save(); ctx.translate(34, 26); ctx.scale(0.62, 0.62); ICONS.heart(ctx); ctx.restore();
  ctx.fillStyle = '#ff8fa3';
  text(ctx, `${Math.max(0, state.player.hp)} / ${state.player.maxHp}`, 58, 27, 20, '#ffffff', 'left');
  // pearls
  ctx.fillStyle = '#f1faee';
  ctx.beginPath(); ctx.arc(196, 26, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(168,218,220,0.8)';
  ctx.beginPath(); ctx.arc(193, 23, 3.4, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${state.pearls} pearls`, 212, 27, 18, '#f1faee', 'left');
  text(ctx, `Deck: ${state.deck.length} cards`, 352, 27, 18, '#a8dadc', 'left');
  const where = state.screen === 'battle' ? `Turn ${state.turn}` : 'The Reef Chart';
  text(ctx, where, W - 28, 27, 18, '#ffd166', 'right');
  text(ctx, 'TIDEBOUND LANTERN', W / 2, 27, 19, '#f4a261', 'center', '800', 'Georgia, serif');
}

export function drawButton(ctx, rect, label, opts = {}) {
  const { primary = false, hover = false, disabled = false } = opts;
  ctx.fillStyle = disabled ? 'rgba(90,100,120,0.75)'
    : primary ? (hover ? '#ffb703' : '#f4a261')
    : hover ? 'rgba(38,70,83,0.95)' : 'rgba(20,38,64,0.92)';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill();
  ctx.strokeStyle = primary ? '#7f4f24' : '#f4a261';
  ctx.lineWidth = 2.2; ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, opts.size || 20,
    primary && !disabled ? '#2b2118' : '#f1faee');
}

export function drawPile(ctx, x, y, count, label, color) {
  ctx.save(); ctx.translate(x, y);
  for (let i = 2; i >= 0; i--) {
    ctx.fillStyle = i === 0 ? color : 'rgba(20,38,64,0.9)';
    rr(ctx, -30 + i * 3, -42 - i * 3, 60, 84, 8); ctx.fill();
    ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,214,110,0.9)';
  ctx.beginPath(); ctx.arc(0, -6, 12, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${count}`, 0, -5, 17, '#2b2118');
  text(ctx, label, 0, 58, 14, '#f1faee');
  ctx.restore();
}

export function drawEnergy(ctx, state) {
  const x = 84, y = H - 96;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 62);
  glow.addColorStop(0, 'rgba(255,183,3,0.55)');
  glow.addColorStop(1, 'rgba(255,183,3,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 64, y - 64, 128, 128);
  ctx.fillStyle = '#ffb703';
  ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7f4f24'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(127,79,36,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 31, 0, Math.PI * 2); ctx.stroke();
  text(ctx, `${state.player.energy}/${state.player.maxEnergy}`, x, y + 1, 25, '#2b2118');
  text(ctx, 'ENERGY', x, y + 56, 13, '#ffd166', 'center', '700', 'Verdana, sans-serif');
}

// ---------------------------------------------------------------- map
export function mapNodePos(node) {
  return { x: 240 + node.x * 800, y: 592 - node.y * 438 };
}

const NODE_ART = {
  battle(ctx) { ICONS.slash(ctx); },
  elite(ctx) { // skull
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, -6, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-11, 6, 22, 14);
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.arc(-7, -8, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -8, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.6, 10, 3.2, 8); ctx.fillRect(-8, 10, 3, 8); ctx.fillRect(5, 10, 3, 8);
  },
  rest(ctx) { ctx.save(); ctx.scale(0.85, 0.85); ICONS.heart(ctx); ctx.restore(); },
  treasure(ctx) { // chest
    ctx.fillStyle = '#fff';
    rr(ctx, -24, -8, 48, 30, 5); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -8, 24, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-24, -10, 48, 5); ctx.fillRect(-4, -12, 8, 16);
  },
  boss(ctx) { ICONS.bell(ctx); },
};
const NODE_COLORS = { battle: '#e4572e', elite: '#9d0208', rest: '#2a9d8f', treasure: '#c9a227', boss: '#3d348b' };

export function drawMap(ctx, state, t, hoverId) {
  drawBackdrop(ctx, t, 0.35);
  // parchment chart panel
  ctx.fillStyle = 'rgba(20,32,56,0.82)';
  rr(ctx, 196, 66, 888, 612, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(244,162,97,0.75)'; ctx.lineWidth = 2.5;
  rr(ctx, 196, 66, 888, 612, 22); ctx.stroke();
  text(ctx, 'Chart of the Reef — pick your next room', W / 2, 92, 22, '#ffd166');

  const { rows, byId } = state.map;
  // paths
  for (const row of rows) for (const node of row) {
    const from = mapNodePos(node);
    for (const nextId of node.next) {
      const to = mapNodePos(byId[nextId]);
      const lit = node.done && state.available.includes(nextId);
      ctx.strokeStyle = lit ? '#ffd60a' : 'rgba(168,218,220,0.42)';
      ctx.lineWidth = lit ? 3.5 : 2.2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const row of rows) for (const node of row) {
    const pos = mapNodePos(node);
    const available = state.available.includes(node.id);
    const isBoss = node.type === 'boss';
    const r = isBoss ? 40 : 30;
    if (available) {
      const pulse = 1 + Math.sin(t * 4) * 0.09;
      ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r * pulse + 6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = node.done ? '#3a4a63' : NODE_COLORS[node.type];
    ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hoverId === node.id && available ? '#ffffff' : 'rgba(253,246,227,0.85)';
    ctx.lineWidth = hoverId === node.id && available ? 4 : 2.4;
    ctx.stroke();
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(isBoss ? 1.05 : 0.82, isBoss ? 1.05 : 0.82);
    ctx.globalAlpha = node.done ? 0.45 : 1;
    NODE_ART[node.type](ctx);
    ctx.restore();
    if (node.done) text(ctx, '✓', pos.x + r - 4, pos.y - r + 4, 22, '#95d5b2');
    if (isBoss) text(ctx, 'THE DROWNED BELL', pos.x + 150, pos.y, 17, '#e0aaff', 'left');
  }
  // legend
  const legend = [['battle', 'Fight'], ['elite', 'Elite'], ['rest', 'Rest'], ['treasure', 'Chest'], ['boss', 'Boss']];
  legend.forEach(([type, label], i) => {
    const lx = 300 + i * 168;
    ctx.fillStyle = NODE_COLORS[type];
    ctx.beginPath(); ctx.arc(lx, 652, 13, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(lx, 652); ctx.scale(0.42, 0.42); NODE_ART[type](ctx); ctx.restore();
    text(ctx, label, lx + 20, 653, 16, '#f1faee', 'left');
  });
  if (hoverId && state.available.includes(hoverId)) {
    text(ctx, NODE_LABELS[byId[hoverId].type], W / 2, 122, 18, '#ffffff');
  }
}

// ---------------------------------------------------------------- fx
export function drawFx(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.25);
    ctx.font = `800 ${f.big ? 34 : 24}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(8,12,26,0.85)'; ctx.lineWidth = 5;
    const y = f.y - f.t * 52;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
}

export { text as drawText };
