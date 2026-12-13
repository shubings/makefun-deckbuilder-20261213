// Card catalogue for Tidebound Lantern.
// Effects are plain data; battle.js interprets them, so balancing lives here only.

export const CARDS = {
  // ---- starting deck ----
  slash: {
    name: 'Lantern Slash', cost: 1, type: 'Attack', target: 'enemy', rarity: 'starter',
    icon: 'slash', hue: '#e4572e', text: 'Deal 6 damage.',
    fx: { dmg: 6 },
  },
  brace: {
    name: 'Brace the Door', cost: 1, type: 'Skill', target: 'self', rarity: 'starter',
    icon: 'shield', hue: '#3e7cb1', text: 'Gain 5 Block.',
    fx: { block: 5 },
  },
  flare: {
    name: 'Signal Flare', cost: 1, type: 'Attack', target: 'enemy', rarity: 'starter',
    icon: 'flame', hue: '#f2a03d', text: 'Deal 4 damage. Apply 1 Vulnerable.',
    fx: { dmg: 4, vuln: 1 },
  },
  // ---- common rewards ----
  oil: {
    name: 'Oil Splash', cost: 1, type: 'Skill', target: 'enemy', rarity: 'common',
    icon: 'drop', hue: '#8a6d3b', text: 'Apply 2 Vulnerable and 3 Saltburn.',
    fx: { vuln: 2, saltburn: 3 },
  },
  harpoon: {
    name: 'Chain Harpoon', cost: 1, type: 'Attack', target: 'enemy', rarity: 'common',
    icon: 'chain', hue: '#5b8e7d', text: 'Deal 5 damage. Apply 1 Weak.',
    fx: { dmg: 5, weak: 1 },
  },
  saltward: {
    name: 'Salt Ward', cost: 1, type: 'Skill', target: 'self', rarity: 'common',
    icon: 'ward', hue: '#7fb3c8', text: 'Gain 8 Block.',
    fx: { block: 8 },
  },
  fogveil: {
    name: 'Fog Veil', cost: 1, type: 'Skill', target: 'all', rarity: 'common',
    icon: 'fog', hue: '#9aa5b1', text: 'Apply 1 Weak to ALL enemies.',
    fx: { weak: 1 },
  },
  chart: {
    name: 'Read the Chart', cost: 0, type: 'Skill', target: 'self', rarity: 'common',
    icon: 'chart', hue: '#c9a227', text: 'Draw 2 cards.',
    fx: { draw: 2 },
  },
  kindle: {
    name: 'Kindle', cost: 0, type: 'Skill', target: 'self', rarity: 'common',
    icon: 'bolt', hue: '#e8c547', text: 'Gain 1 Energy. Exhaust.',
    fx: { energy: 1, exhaust: true },
  },
  beam: {
    name: 'Bright Beam', cost: 2, type: 'Attack', target: 'enemy', rarity: 'common',
    icon: 'beam', hue: '#f4d35e', text: 'Deal 13 damage.',
    fx: { dmg: 13 },
  },
  // ---- uncommon ----
  anchor: {
    name: 'Heavy Anchor', cost: 2, type: 'Attack', target: 'enemy', rarity: 'uncommon',
    icon: 'anchor', hue: '#546e7a', text: 'Deal 10 damage. Gain 6 Block.',
    fx: { dmg: 10, block: 6 },
  },
  twinlamp: {
    name: 'Twin Lamps', cost: 1, type: 'Attack', target: 'enemy', rarity: 'uncommon',
    icon: 'twin', hue: '#ee964b', text: 'Deal 4 damage twice.',
    fx: { dmg: 4, hits: 2 },
  },
  tidewall: {
    name: 'Tidewall', cost: 2, type: 'Skill', target: 'self', rarity: 'uncommon',
    icon: 'wave', hue: '#2a9d8f', text: 'Gain 14 Block. Draw 1 card.',
    fx: { block: 14, draw: 1 },
  },
  mend: {
    name: 'Mend the Lamp', cost: 1, type: 'Skill', target: 'self', rarity: 'uncommon',
    icon: 'heart', hue: '#d1495b', text: 'Heal 6 HP. Exhaust.',
    fx: { heal: 6, exhaust: true },
  },
  net: {
    name: 'Tide Net', cost: 1, type: 'Skill', target: 'all', rarity: 'uncommon',
    icon: 'net', hue: '#6a994e', text: 'Apply 2 Weak and 2 Saltburn to ALL enemies.',
    fx: { weak: 2, saltburn: 2 },
  },
  echobell: {
    name: 'Echo Bell', cost: 1, type: 'Power', target: 'self', rarity: 'uncommon',
    icon: 'bell', hue: '#b56576', text: 'Gain 2 Strength. Exhaust.',
    fx: { strength: 2, exhaust: true },
  },
  // ---- rare ----
  sunburst: {
    name: 'Sunburst Lens', cost: 3, type: 'Attack', target: 'all', rarity: 'rare',
    icon: 'sun', hue: '#fa9500', text: 'Deal 16 damage to ALL enemies.',
    fx: { dmg: 16 },
  },
  stormglass: {
    name: 'Storm Glass', cost: 2, type: 'Skill', target: 'self', rarity: 'rare',
    icon: 'storm', hue: '#4361ee', text: 'Gain 10 Block, 1 Energy and draw 2 cards.',
    fx: { block: 10, energy: 1, draw: 2 },
  },
  pierce: {
    name: 'Piercing Light', cost: 2, type: 'Attack', target: 'enemy', rarity: 'rare',
    icon: 'pierce', hue: '#ffd60a', text: 'Deal 9 damage 3 times.',
    fx: { dmg: 9, hits: 3 },
  },
  barricade: {
    name: 'Breakwater', cost: 2, type: 'Power', target: 'self', rarity: 'rare',
    icon: 'breakwater', hue: '#277da1', text: 'Gain 18 Block and 1 Strength. Exhaust.',
    fx: { block: 18, strength: 1, exhaust: true },
  },
};

export const STARTING_DECK = [
  'slash', 'slash', 'slash', 'slash',
  'brace', 'brace', 'brace', 'brace',
  'flare', 'flare',
];

export function rewardPool(rarityBoost = 0) {
  // Weighted pool: commons are frequent, rares are a treat (elites boost them).
  const pool = [];
  for (const [id, card] of Object.entries(CARDS)) {
    if (card.rarity === 'starter') continue;
    const copies = card.rarity === 'common' ? 6
      : card.rarity === 'uncommon' ? 4
      : 2 + rarityBoost * 3;
    for (let i = 0; i < copies; i++) pool.push(id);
  }
  return pool;
}
