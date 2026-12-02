// The market: seed prices, the daily price swing, selling the harvest, and
// buying upgrades. All money moves go through here so the economy stays in
// one place.

import { CROPS, UPGRADES, cropById, upgradeById } from './config.js';

/** What one seed of a crop costs. */
export function seedPrice(crop) {
  return crop.seed;
}

/** What one harvested crop sells for today: base price, daily swing, x2 if starred. */
export function sellPrice(crop, priceMul, starred) {
  const base = Math.round(crop.sell * priceMul);
  return starred ? base * 2 : base;
}

/** Total value of everything in the harvest basket right now. */
export function harvestValue(state) {
  let total = 0;
  const mul = state.priceMul[state.day - 1] ?? 1;
  for (const crop of CROPS) {
    const entry = state.harvest[crop.id];
    if (!entry) continue;
    total += entry.count * sellPrice(crop, mul, false);
    total += entry.stars * sellPrice(crop, mul, true);
  }
  return total;
}

/** Can this crop be planted today (in season, or the greenhouse is owned)? */
export function canPlant(state, crop) {
  if (state.upgrades.has('greenhouse')) return true;
  const season = Math.min(3, Math.floor((state.day - 1) / 7));
  return crop.season === season;
}

/** Buy one seed. Returns 'ok', 'poor' or 'nospace' (never more than 99). */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return 'unknown';
  if (state.coins < crop.seed) return 'poor';
  if ((state.seeds[cropId] ?? 0) >= 99) return 'full';
  state.coins -= crop.seed;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return 'ok';
}

/** Buy an upgrade once. Returns 'ok', 'poor', 'owned' or 'unknown'. */
export function buyUpgrade(state, upgradeId) {
  const upgrade = upgradeById(upgradeId);
  if (!upgrade) return 'unknown';
  if (state.upgrades.has(upgradeId)) return 'owned';
  if (state.coins < upgrade.cost) return 'poor';
  state.coins -= upgrade.cost;
  state.upgrades.add(upgradeId);
  if (upgradeId === 'extrabed') state.bedCount = 8;
  return 'ok';
}

/** Sell the whole harvest basket. Returns the coins earned. */
export function sellAll(state) {
  const value = harvestValue(state);
  if (value <= 0) return 0;
  state.coins += value;
  state.totalEarned += value;
  if (state.coins > state.peakCoins) state.peakCoins = state.coins;
  for (const key of Object.keys(state.harvest)) delete state.harvest[key];
  return value;
}

/** The shop's full listing: every seed and every upgrade, with live prices. */
export function shopListing(state) {
  return {
    seeds: CROPS.map((crop) => ({
      id: crop.id,
      name: crop.name,
      price: crop.seed,
      sell: crop.sell,
      season: crop.season,
      owned: state.seeds[crop.id] ?? 0,
      plantable: canPlant(state, crop),
    })),
    upgrades: UPGRADES.map((u) => ({
      id: u.id,
      name: u.name,
      cost: u.cost,
      desc: u.desc,
      owned: state.upgrades.has(u.id),
    })),
  };
}
