// BLOOMHAVEN tuning: every number, crop, season, upgrade and colour in one
// place. The garden is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A 28-day year: 4 seasons of 7 days each. Day 28 ends in the festival. */
export const DAYS_PER_YEAR = 28;
export const DAYS_PER_SEASON = 7;
export const START_COINS = 40;
export const MAX_ENERGY = 24;
export const ENERGY_PER_ACTION = 1;

export const SEASONS = [
  { name: 'Spring', sky: '#bfe3f0', grass: '#7ec850', grassDark: '#68ad42', tint: 'rgba(255, 240, 180, 0.10)', soil: '#6b4a2f', soilDark: '#54371f' },
  { name: 'Summer', sky: '#9fd8f2', grass: '#5fbf3f', grassDark: '#4da334', tint: 'rgba(255, 220, 90, 0.08)', soil: '#7a5233', soilDark: '#5f3d22' },
  { name: 'Autumn', sky: '#f2c98f', grass: '#a8a03c', grassDark: '#8a8430', tint: 'rgba(255, 150, 60, 0.12)', soil: '#6e4a2c', soilDark: '#553720' },
  { name: 'Winter', sky: '#cdd9e8', grass: '#9db98a', grassDark: '#86a377', tint: 'rgba(180, 210, 255, 0.14)', soil: '#5d4630', soilDark: '#483521' },
];

/** 12 crops, 3 per season. grow = days to ripe; regrow crops fruit again. */
export const CROPS = [
  { id: 'turnip', name: 'Turnip', season: 0, grow: 2, sell: 12, seed: 5, regrow: false, leaf: '#5da24a', fruit: '#e9dff5', fruitDark: '#b48fd6' },
  { id: 'pea', name: 'Pea', season: 0, grow: 3, sell: 18, seed: 8, regrow: true, leaf: '#4c9a3d', fruit: '#7ed957', fruitDark: '#3f7d33' },
  { id: 'strawberry', name: 'Strawberry', season: 0, grow: 4, sell: 26, seed: 12, regrow: true, leaf: '#3f8f37', fruit: '#e8384f', fruitDark: '#b01e33' },
  { id: 'sunflower', name: 'Sunflower', season: 1, grow: 3, sell: 20, seed: 9, regrow: false, leaf: '#4c9a3d', fruit: '#ffc93c', fruitDark: '#8a5a2b' },
  { id: 'tomato', name: 'Tomato', season: 1, grow: 4, sell: 30, seed: 13, regrow: true, leaf: '#3f8f37', fruit: '#e23b2e', fruitDark: '#a92418' },
  { id: 'corn', name: 'Corn', season: 1, grow: 5, sell: 34, seed: 15, regrow: false, leaf: '#5da24a', fruit: '#ffd94a', fruitDark: '#d9a400' },
  { id: 'carrot', name: 'Carrot', season: 2, grow: 3, sell: 22, seed: 10, regrow: false, leaf: '#4c9a3d', fruit: '#ff7f2a', fruitDark: '#d95f0e' },
  { id: 'pumpkin', name: 'Pumpkin', season: 2, grow: 6, sell: 80, seed: 30, regrow: false, leaf: '#4c7a35', fruit: '#ff8c1a', fruitDark: '#d96a00' },
  { id: 'grape', name: 'Grape', season: 2, grow: 5, sell: 44, seed: 20, regrow: true, leaf: '#5a7d3a', fruit: '#8e44ad', fruitDark: '#5e2a7a' },
  { id: 'kale', name: 'Kale', season: 3, grow: 4, sell: 28, seed: 12, regrow: false, leaf: '#2f7d4f', fruit: '#3fae6a', fruitDark: '#227a44' },
  { id: 'frostberry', name: 'Frostberry', season: 3, grow: 5, sell: 38, seed: 17, regrow: true, leaf: '#4a7d8f', fruit: '#6fc3e8', fruitDark: '#2f7fb0' },
  { id: 'snowpea', name: 'Snowpea', season: 3, grow: 3, sell: 24, seed: 11, regrow: false, leaf: '#5da24a', fruit: '#f2f7e9', fruitDark: '#b9c9a3' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** Shop upgrades: one clear job each, bought once. */
export const UPGRADES = [
  { id: 'bigcan', name: 'Big Watering Can', cost: 60, desc: 'Water 3 plots with one click' },
  { id: 'widehoe', name: 'Wide Hoe', cost: 50, desc: 'Till 3 plots with one click' },
  { id: 'sprinkler', name: 'Sprinkler', cost: 120, desc: 'Waters one whole bed each morning' },
  { id: 'extrabed', name: 'Extra Bed', cost: 150, desc: '+2 beds, 48 plots in all' },
  { id: 'fertilizer', name: 'Fertilizer Bag', cost: 90, desc: '25% chance of a double harvest' },
  { id: 'greenhouse', name: 'Greenhouse', cost: 200, desc: 'Grow any crop in any season' },
  { id: 'beehive', name: 'Beehive', cost: 110, desc: 'Bees add +1 to every regrow harvest' },
  { id: 'compost', name: 'Compost Bin', cost: 70, desc: 'Wilted plants turn into +1 growth' },
];

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) ?? null;
}

/** The four tools, in keyboard order 1-4. */
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1' },
  { id: 'seeds', name: 'Seeds', key: '2' },
  { id: 'water', name: 'Watering Can', key: '3' },
  { id: 'net', name: 'Bug Net', key: '4' },
];

/** Garden geometry, shared by the renderer and the click handling. */
export const LAYOUT = {
  hudH: 54,
  ribbonY: 58,
  ribbonH: 28,
  gardenX: 12,
  gardenY: 92,
  gardenW: 876,
  panelX: 900,
  panelW: 368,
  plotW: 128,
  plotH: 78,
  plotGapX: 14,
  bedGapY: 10,
  bedsPerRow: 6,
};

/** Plot rectangle for bed `bed` (0-based) and column `col` (0-based). */
export function plotRect(bed, col, bedCount) {
  const eight = bedCount > 6;
  const bedH = eight ? 64 : 82;
  const stepY = eight ? 70 : 92;
  const yOff = eight ? 8 : 12;
  const x = LAYOUT.gardenX + 28 + col * (LAYOUT.plotW + LAYOUT.plotGapX);
  const y = LAYOUT.gardenY + yOff + bed * stepY;
  return { x, y, w: LAYOUT.plotW, h: bedH };
}

export const PALETTE = {
  panel: '#fff8e7',
  panelEdge: '#8a6b3f',
  ink: '#3a2c17',
  muted: '#7a6a4f',
  gold: '#f2c94c',
  green: '#4c9a3d',
  red: '#c0392b',
  sky: '#9fd8f2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
