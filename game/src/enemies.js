// The tide's menagerie. Moves are weighted; battle.js rolls an intent each turn
// and shows it to the player before it happens (the heart of the genre).

export const ENEMIES = {
  imp: {
    name: 'Brine Imp', hp: [24, 30], scale: 0.92,
    body: '#3fa7a0', belly: '#bfe8dd', accent: '#f2a03d',
    moves: [
      { kind: 'attack', dmg: 6, w: 5, label: 'Claw' },
      { kind: 'attack', dmg: 4, hits: 2, w: 3, label: 'Double claw' },
      { kind: 'defend', block: 7, w: 2, label: 'Curl up' },
    ],
  },
  gull: {
    name: 'Drowned Gull', hp: [20, 26], scale: 0.9,
    body: '#cfd8dc', belly: '#ffffff', accent: '#e4572e',
    moves: [
      { kind: 'attack', dmg: 5, w: 4, label: 'Peck' },
      { kind: 'debuff', weak: 1, w: 2, label: 'Screech' },
      { kind: 'attack', dmg: 9, w: 2, label: 'Dive' },
    ],
  },
  crab: {
    name: 'Shellback Crab', hp: [38, 46], scale: 1.05,
    body: '#c1443c', belly: '#e8a598', accent: '#7f2d26',
    moves: [
      { kind: 'attack', dmg: 8, w: 4, label: 'Snap' },
      { kind: 'defend', block: 12, w: 3, label: 'Shell guard' },
      { kind: 'buff', strength: 2, w: 2, label: 'Sharpen' },
    ],
  },
  kelp: {
    name: 'Kelp Brute', hp: [46, 56], scale: 1.12,
    body: '#386641', belly: '#6a994e', accent: '#a7c957',
    moves: [
      { kind: 'attack', dmg: 11, w: 4, label: 'Slam' },
      { kind: 'attack', dmg: 6, weak: 1, w: 2, label: 'Entangle' },
      { kind: 'defend', block: 10, w: 2, label: 'Root down' },
    ],
  },
  wraith: {
    name: 'Fog Wraith', hp: [30, 38], scale: 1.0,
    body: '#8e9aaf', belly: '#dee2e6', accent: '#4361ee',
    moves: [
      { kind: 'attack', dmg: 7, vuln: 1, w: 3, label: 'Chill touch' },
      { kind: 'debuff', weak: 2, w: 2, label: 'Dread fog' },
      { kind: 'attack', dmg: 12, w: 2, label: 'Wail' },
    ],
  },
  eel: {
    name: 'Lamprey Eel', hp: [34, 42], scale: 1.0,
    body: '#5e548e', belly: '#9f86c0', accent: '#e0aaff',
    moves: [
      { kind: 'attack', dmg: 5, hits: 3, w: 3, label: 'Gnaw x3' },
      { kind: 'attack', dmg: 10, w: 3, label: 'Lunge' },
      { kind: 'buff', strength: 3, w: 1, label: 'Feed' },
    ],
  },
  knight: {
    name: 'Barnacle Knight', hp: [78, 88], scale: 1.22, elite: true,
    body: '#6c757d', belly: '#adb5bd', accent: '#c9a227',
    moves: [
      { kind: 'attack', dmg: 13, w: 4, label: 'Rusty cleave' },
      { kind: 'defend', block: 16, w: 3, label: 'Raise shield' },
      { kind: 'attack', dmg: 7, hits: 2, w: 3, label: 'Twin tide' },
      { kind: 'buff', strength: 2, w: 2, label: 'Oath of rust' },
    ],
  },
  bell: {
    name: 'The Drowned Bell', hp: [128, 128], scale: 1.3, boss: true,
    body: '#8a6d3b', belly: '#c9a227', accent: '#3d348b',
    moves: [
      { kind: 'attack', dmg: 14, w: 4, label: 'Toll of doom' },
      { kind: 'attack', dmg: 8, hits: 2, vuln: 1, w: 3, label: 'Double toll' },
      { kind: 'debuff', weak: 2, w: 2, label: 'Muffled dread' },
      { kind: 'defend', block: 20, w: 2, label: 'Bronze shell' },
      { kind: 'buff', strength: 3, w: 2, label: 'Rising tide' },
    ],
  },
};

// Encounter tables by map row band. Each entry is a list of enemy ids.
export const ENCOUNTERS = {
  early: [['imp'], ['gull', 'imp'], ['imp', 'imp'], ['gull']],
  mid: [['crab'], ['kelp'], ['gull', 'gull', 'imp'], ['wraith'], ['eel', 'imp']],
  late: [['crab', 'gull'], ['kelp', 'imp'], ['wraith', 'eel'], ['eel', 'eel'], ['crab', 'wraith']],
  elite: [['knight'], ['knight', 'imp']],
  boss: [['bell']],
};

export function pickEncounter(rng, row, kind) {
  if (kind === 'boss') return [...ENCOUNTERS.boss[0]];
  if (kind === 'elite') return [...ENCOUNTERS.elite[Math.floor(rng() * ENCOUNTERS.elite.length)]];
  const band = row <= 1 ? ENCOUNTERS.early : row <= 4 ? ENCOUNTERS.mid : ENCOUNTERS.late;
  return [...band[Math.floor(rng() * band.length)]];
}
