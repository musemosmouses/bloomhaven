// The game's rules and state, with no drawing and no browser in it: plots,
// growth, weather, pests, the economy, sleep and the festival. step() only
// advances the animation clock; days advance through sleep(), so the world is
// fully deterministic for a given seed and action list.

import { CROPS, DAYS_PER_YEAR, MAX_ENERGY, START_COINS, cropById } from './config.js';
import { createRandom } from './random.js';
import { canPlant, sellPrice } from './market.js';
import { seasonOf } from './seasons.js';
import { createQuests, updateQuests } from './quests.js';

export const MAX_PLOTS = 48;
export const STAR_CHANCE = 0.1;
export const PEST_CHANCE = 0.05;
export const FERTILIZER_DOUBLE_CHANCE = 0.25;

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_ERROR = 8;
export const EVENT_SLEEP = 16;
export const EVENT_FESTIVAL = 32;

function emptyPlot() {
  return { tilled: false, crop: null, growth: 0, watered: false, dryDays: 0, pest: false, wilted: false, star: false };
}

/** Growth stage 0-3 for a plot: seed, sprout, growing, ripe. -1 when empty. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (!crop) return -1;
  if (plot.growth <= 0) return 0;
  if (plot.growth < crop.grow * 0.34) return 1;
  if (plot.growth < crop.grow) return 2;
  return 3;
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    energy: MAX_ENERGY,
    tool: 'water',
    selectedSeed: 'sunflower',
    bedCount: 6,
    plots: [],
    seeds: {},
    harvest: {},
    upgrades: new Set(),
    weather: [],
    priceMul: [],
    totalEarned: 0,
    peakCoins: START_COINS,
    pumpkinsHarvested: 0,
    sunflowersGrown: 0,
    quests: createQuests(),
    gardener: { x: 480, y: 640 },
    hover: null,
    time: 0,
    over: false,
    festivalScore: 0,
    message: '',
    messageT: 0,
    shopOpen: false,
    muted: false,
    random,
  };
  for (let i = 0; i < MAX_PLOTS; i += 1) state.plots.push(emptyPlot());

  function activePlots() {
    return state.bedCount * 6;
  }

  function weatherToday() {
    return state.weather[state.day - 1] ?? 'sunny';
  }

  function priceToday() {
    return state.priceMul[state.day - 1] ?? 1;
  }

  function reset(seed) {
    state.random = createRandom(seed);
    state.day = 1;
    state.coins = START_COINS;
    state.energy = MAX_ENERGY;
    state.tool = 'water';
    state.selectedSeed = 'sunflower';
    state.bedCount = 6;
    for (const plot of state.plots) Object.assign(plot, emptyPlot());
    for (const key of Object.keys(state.seeds)) delete state.seeds[key];
    for (const key of Object.keys(state.harvest)) delete state.harvest[key];
    state.upgrades.clear();
    state.weather = [];
    state.priceMul = [];
    for (let d = 0; d < DAYS_PER_YEAR; d += 1) {
      const roll = state.random();
      state.weather.push(roll < 0.3 ? 'rainy' : roll < 0.55 ? 'cloudy' : 'sunny');
      state.priceMul.push(0.9 + state.random() * 0.2);
    }
    state.totalEarned = 0;
    state.peakCoins = START_COINS;
    state.pumpkinsHarvested = 0;
    state.sunflowersGrown = 0;
    state.quests = createQuests();
    state.gardener = { x: 480, y: 640 };
    state.hover = null;
    state.time = 0;
    state.over = false;
    state.festivalScore = 0;
    state.message = '';
    state.messageT = 0;
    state.shopOpen = false;
    state.seeds.turnip = 2;
    state.seeds.pea = 2;
  }

  function say(text) {
    state.message = text;
    state.messageT = 3;
  }

  function step(dt) {
    state.time += dt;
    if (state.messageT > 0) state.messageT = Math.max(0, state.messageT - dt);
  }

  function neighbours(index) {
    const out = [index];
    const col = index % 6;
    if (state.upgrades.has('bigcan') || state.upgrades.has('widehoe')) {
      if (col > 0) out.push(index - 1);
      if (col < 5) out.push(index + 1);
    }
    return out.filter((i) => i >= 0 && i < activePlots());
  }

  function spendEnergy() {
    if (state.energy <= 0) return false;
    state.energy -= 1;
    return true;
  }

  function harvestPlot(index) {
    const plot = state.plots[index];
    if (!plot.crop || stageOf(plot) !== 3) return 0;
    const crop = cropById(plot.crop);
    let count = 1;
    if (state.upgrades.has('fertilizer') && state.random() < FERTILIZER_DOUBLE_CHANCE) count += 1;
    if (state.upgrades.has('beehive') && crop.regrow) count += 1;
    const starred = state.random() < STAR_CHANCE;
    const entry = state.harvest[crop.id] ?? { count: 0, stars: 0 };
    entry.count += count;
    if (starred) entry.stars += 1;
    state.harvest[crop.id] = entry;
    if (crop.id === 'pumpkin') state.pumpkinsHarvested += count;
    if (crop.id === 'sunflower' && state.day <= 14) state.sunflowersGrown += count;
    if (crop.regrow) {
      plot.growth = Math.max(0, crop.grow - 2);
      plot.watered = false;
      plot.star = false;
    } else {
      plot.crop = null;
      plot.growth = 0;
      plot.watered = false;
      plot.star = false;
    }
    plot.pest = false;
    updateQuests(state);
    return count;
  }

  /** Use the active tool on a plot. Returns an EVENT_* flag. */
  function applyToolAt(index) {
    if (index < 0 || index >= activePlots()) return EVENT_NONE;
    const plot = state.plots[index];
    // A ripe crop is always harvested first, whatever the tool in hand.
    if (plot.crop && stageOf(plot) === 3) {
      if (!spendEnergy()) {
        say('Out of energy — sleep to start a new day!');
        return EVENT_ERROR;
      }
      harvestPlot(index);
      return EVENT_HARVEST;
    }
    if (state.tool === 'hoe') {
      if (plot.tilled) return EVENT_NONE;
      if (!spendEnergy()) {
        say('Out of energy — sleep to start a new day!');
        return EVENT_ERROR;
      }
      for (const i of neighbours(index)) state.plots[i].tilled = true;
      return EVENT_PLANT;
    }
    if (state.tool === 'seeds') {
      const crop = cropById(state.selectedSeed);
      if (!crop) return EVENT_NONE;
      if (!plot.tilled || plot.crop) return EVENT_NONE;
      if (!canPlant(state, crop)) {
        say(`${crop.name} is out of season — try the Greenhouse!`);
        return EVENT_ERROR;
      }
      if ((state.seeds[crop.id] ?? 0) <= 0) {
        say(`No ${crop.name} seeds — buy some in the Shop!`);
        return EVENT_ERROR;
      }
      if (!spendEnergy()) {
        say('Out of energy — sleep to start a new day!');
        return EVENT_ERROR;
      }
      state.seeds[crop.id] -= 1;
      plot.crop = crop.id;
      plot.growth = 0;
      plot.watered = false;
      plot.dryDays = 0;
      plot.pest = false;
      plot.wilted = false;
      return EVENT_PLANT;
    }
    if (state.tool === 'water') {
      if (!plot.tilled) return EVENT_NONE;
      if (!spendEnergy()) {
        say('Out of energy — sleep to start a new day!');
        return EVENT_ERROR;
      }
      for (const i of neighbours(index)) {
        state.plots[i].watered = true;
        state.plots[i].dryDays = 0;
      }
      return EVENT_WATER;
    }
    if (state.tool === 'net') {
      if (!plot.pest) return EVENT_NONE;
      if (!spendEnergy()) {
        say('Out of energy — sleep to start a new day!');
        return EVENT_ERROR;
      }
      plot.pest = false;
      return EVENT_WATER;
    }
    return EVENT_NONE;
  }

  /** End the day: grow crops, roll pests, change the weather. */
  function sleep() {
    if (state.over) return EVENT_NONE;
    if (state.day >= DAYS_PER_YEAR) {
      state.over = true;
      const questsDone = state.quests.filter((q) => q.done).length;
      let harvested = 0;
      for (const entry of Object.values(state.harvest)) harvested += entry.count + entry.stars;
      state.festivalScore = state.coins + harvested * 10 + questsDone * 100;
      updateQuests(state);
      return EVENT_FESTIVAL;
    }
    const rainy = weatherToday() === 'rainy';
    // Sprinklers water the first bed before anything grows.
    if (state.upgrades.has('sprinkler')) {
      for (let i = 0; i < 6; i += 1) state.plots[i].watered = true;
    }
    for (let i = 0; i < activePlots(); i += 1) {
      const plot = state.plots[i];
      if (!plot.crop) continue;
      const crop = cropById(plot.crop);
      const wasRipe = stageOf(plot) === 3;
      if (plot.pest) {
        plot.dryDays += 1;
        continue;
      }
      if (plot.watered || rainy) {
        if (plot.wilted && state.upgrades.has('compost')) {
          plot.wilted = false;
          plot.growth += 1;
        } else {
          plot.wilted = false;
          plot.growth = Math.min(crop.grow, plot.growth + 1);
        }
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) plot.wilted = true;
      }
      plot.watered = false;
      if (!wasRipe && stageOf(plot) === 3 && crop.id === 'sunflower' && state.day <= 14) {
        state.sunflowersGrown += 1;
      }
    }
    // Aphids arrive overnight, seeded.
    for (let i = 0; i < activePlots(); i += 1) {
      const plot = state.plots[i];
      if (plot.crop && !plot.pest && state.random() < PEST_CHANCE) plot.pest = true;
    }
    state.day += 1;
    state.energy = MAX_ENERGY;
    updateQuests(state);
    return EVENT_SLEEP;
  }

  function sellAll() {
    let total = 0;
    for (const crop of CROPS) {
      const entry = state.harvest[crop.id];
      if (!entry) continue;
      total += entry.count * sellPrice(crop, priceToday(), false);
      total += entry.stars * sellPrice(crop, priceToday(), true);
    }
    if (total <= 0) return 0;
    state.coins += total;
    state.totalEarned += total;
    if (state.coins > state.peakCoins) state.peakCoins = state.coins;
    for (const key of Object.keys(state.harvest)) delete state.harvest[key];
    updateQuests(state);
    return total;
  }

  // ---- staging helpers: the screenshot scenes set exact states through these,
  // so a scene is always a real world state, never a painted fake. ----

  function forcePlot(index, spec) {
    const plot = state.plots[index];
    if (!plot) return;
    const crop = cropById(spec.crop);
    if (!crop) {
      Object.assign(plot, emptyPlot());
      return;
    }
    plot.tilled = true;
    plot.crop = crop.id;
    const stage = spec.stage ?? 3;
    plot.growth = stage === 0 ? 0 : stage === 1 ? Math.max(1, Math.ceil(crop.grow * 0.2)) : stage === 2 ? Math.max(1, Math.ceil(crop.grow * 0.7)) : crop.grow;
    plot.watered = spec.watered ?? false;
    plot.dryDays = 0;
    plot.pest = spec.pest ?? false;
    plot.wilted = false;
    plot.star = spec.star ?? false;
  }

  function setDay(day) {
    state.day = Math.min(DAYS_PER_YEAR, Math.max(1, day));
    updateQuests(state);
  }

  function setCoins(coins) {
    state.coins = coins;
    if (coins > state.peakCoins) state.peakCoins = coins;
  }

  function setSeeds(seeds) {
    for (const key of Object.keys(state.seeds)) delete state.seeds[key];
    Object.assign(state.seeds, seeds);
  }

  function setHarvest(harvest) {
    for (const key of Object.keys(state.harvest)) delete state.harvest[key];
    for (const [id, entry] of Object.entries(harvest)) {
      state.harvest[id] = { count: entry.count ?? 0, stars: entry.stars ?? 0 };
    }
  }

  function grantUpgrade(id) {
    state.upgrades.add(id);
    if (id === 'extrabed') state.bedCount = 8;
  }

  function setWeatherForDay(day, weather) {
    state.weather[day - 1] = weather;
  }

  function setQuestProgress(id, progress, done) {
    const quest = state.quests.find((q) => q.id === id);
    if (!quest) return;
    quest.progress = progress;
    quest.done = done;
    if (id === 'sunflowers') state.sunflowersGrown = progress;
    if (id === 'pumpkins') state.pumpkinsHarvested = progress;
    if (id === 'coins') state.peakCoins = Math.max(state.peakCoins, progress);
  }

  function setGardener(x, y) {
    state.gardener.x = x;
    state.gardener.y = y;
  }

  function setEnergy(energy) {
    state.energy = energy;
  }

  function setTool(tool) {
    state.tool = tool;
  }

  /** Per-shot summary for shots-summary.json (read off window.__shotSummary). */
  function summary() {
    const stages = { seed: 0, sprout: 0, growing: 0, ripe: 0, empty: 0 };
    let ripe = 0;
    for (let i = 0; i < activePlots(); i += 1) {
      const stage = stageOf(state.plots[i]);
      if (stage === -1) stages.empty += 1;
      else if (stage === 0) stages.seed += 1;
      else if (stage === 1) stages.sprout += 1;
      else if (stage === 2) stages.growing += 1;
      else {
        stages.ripe += 1;
        ripe += 1;
      }
    }
    let seedTotal = 0;
    for (const n of Object.values(state.seeds)) seedTotal += n;
    let harvestTotal = 0;
    let harvestStars = 0;
    for (const entry of Object.values(state.harvest)) {
      harvestTotal += entry.count;
      harvestStars += entry.stars;
    }
    return {
      stages,
      ripe,
      seedInventory: seedTotal,
      harvestInventory: harvestTotal,
      harvestStars,
      coins: state.coins,
      day: state.day,
      season: seasonOf(state.day),
      weather: weatherToday(),
      upgrades: [...state.upgrades].sort(),
      questsDone: state.quests.filter((q) => q.done).length,
      questsTotal: state.quests.length,
    };
  }

  reset(1);
  return {
    state,
    reset,
    step,
    stageOf,
    activePlots,
    weatherToday,
    priceToday,
    applyToolAt,
    harvestPlot,
    sleep,
    sellAll,
    forcePlot,
    setDay,
    setCoins,
    setSeeds,
    setHarvest,
    grantUpgrade,
    setWeatherForDay,
    setQuestProgress,
    setGardener,
    setEnergy,
    setTool,
    summary,
    say,
  };
}
