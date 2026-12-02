// The screenshot scenes behind ?shot=grove|rain|bounty|festival. Each one
// plays the real rules forward for a few days with a simple bot (buy seeds,
// hoe, plant in-season crops, water, harvest, sleep), then stages the exact
// scene through the world's own staging helpers — so the frame is a real
// world state, and the same seed always gives the same frame.

import { CROPS, cropById } from './config.js';
import { buySeed, canPlant } from './market.js';
import { SCREEN_FESTIVAL, SCREEN_PLAY } from './render.js';
import { EVENT_ERROR } from './world.js';

/** One bot day: hoe, plant, water and harvest what the energy allows. */
function botDay(world) {
  const state = world.state;
  // Stock up on this season's seeds.
  for (const crop of CROPS) {
    if (canPlant(state, crop)) {
      for (let i = 0; i < 3; i += 1) buySeed(state, crop.id);
    }
  }
  const tools = ['hoe', 'seeds', 'water'];
  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 0; i < world.activePlots(); i += 1) {
      const plot = state.plots[i];
      if (state.energy <= 0) return;
      if (!plot.tilled) {
        state.tool = 'hoe';
        world.applyToolAt(i);
      } else if (!plot.crop) {
        const seed = CROPS.find((c) => canPlant(state, c) && (state.seeds[c.id] ?? 0) > 0);
        if (!seed) continue;
        state.selectedSeed = seed.id;
        state.tool = 'seeds';
        world.applyToolAt(i);
      } else if (!plot.watered) {
        state.tool = 'water';
        world.applyToolAt(i);
      }
    }
  }
  // Harvest anything ripe before bed.
  for (let i = 0; i < world.activePlots(); i += 1) {
    if (state.energy <= 0) break;
    const plot = state.plots[i];
    if (plot.crop && world.stageOf(plot) === 3) world.applyToolAt(i);
  }
}

/** Play `days` real days from a fresh world. */
function botPlayDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    botDay(world);
    world.sleep();
    if (world.state.over) break;
  }
}

/**
 * Fill plots from a compact spec: [bed, col, cropId, stage, star?].
 * Unlisted plots stay as the bot left them (tilled, growing).
 */
function fillGarden(world, specs) {
  for (const [bed, col, cropId, stage, star] of specs) {
    world.forcePlot(bed * 6 + col, { crop: cropId, stage, star: star ?? false, watered: stage < 3 });
  }
}

function stageGrove(world) {
  botPlayDays(world, 13);
  world.setDay(14);
  world.setWeatherForDay(14, 'sunny');
  world.setCoins(230);
  world.setEnergy(18);
  world.setTool('water');
  world.grantUpgrade('bigcan');
  world.setQuestProgress('sunflowers', 6, true);
  world.setQuestProgress('pumpkins', 3, false);
  world.setQuestProgress('coins', 230, false);
  world.setSeeds({ sunflower: 4, tomato: 6, corn: 3, pea: 5, strawberry: 2, turnip: 3 });
  world.setHarvest({ tomato: { count: 8, stars: 2 }, corn: { count: 5, stars: 0 } });
  world.setGardener(560, 300);
  fillGarden(world, [
    [0, 0, 'turnip', 3], [0, 1, 'turnip', 3], [0, 2, 'turnip', 2], [0, 3, 'pea', 1], [0, 4, 'pea', 0], [0, 5, 'strawberry', 2],
    [1, 0, 'sunflower', 3], [1, 1, 'sunflower', 3], [1, 2, 'sunflower', 3], [1, 3, 'sunflower', 3], [1, 4, 'sunflower', 3], [1, 5, 'sunflower', 3],
    [2, 0, 'tomato', 3], [2, 1, 'tomato', 3], [2, 2, 'tomato', 3], [2, 3, 'tomato', 3], [2, 4, 'tomato', 2], [2, 5, 'tomato', 2],
    [3, 0, 'corn', 2], [3, 1, 'corn', 2], [3, 2, 'corn', 3], [3, 3, 'corn', 3], [3, 4, 'corn', 2], [3, 5, 'strawberry', 3],
    [4, 0, 'pea', 3], [4, 1, 'pea', 3], [4, 2, 'strawberry', 2], [4, 3, 'turnip', 1], [4, 4, 'pea', 2], [4, 5, 'strawberry', 3],
    [5, 0, 'corn', 1], [5, 1, 'sunflower', 2], [5, 2, 'tomato', 1], [5, 3, 'pea', 0], [5, 4, 'turnip', 2], [5, 5, 'corn', 2],
  ]);
  return { screen: SCREEN_PLAY };
}

function stageRain(world) {
  botPlayDays(world, 18);
  world.setDay(19);
  world.setWeatherForDay(19, 'rainy');
  world.setCoins(300);
  world.setEnergy(16);
  world.setTool('water');
  world.grantUpgrade('bigcan');
  world.grantUpgrade('sprinkler');
  world.setQuestProgress('sunflowers', 6, true);
  world.setQuestProgress('pumpkins', 5, false);
  world.setQuestProgress('coins', 300, false);
  world.setSeeds({ carrot: 5, pumpkin: 2, grape: 4, kale: 3 });
  world.setHarvest({ carrot: { count: 6, stars: 1 }, pumpkin: { count: 3, stars: 1 } });
  world.setGardener(480, 420);
  fillGarden(world, [
    [0, 0, 'carrot', 3], [0, 1, 'carrot', 3], [0, 2, 'carrot', 3], [0, 3, 'carrot', 3], [0, 4, 'carrot', 2], [0, 5, 'carrot', 2],
    [1, 0, 'pumpkin', 3], [1, 1, 'pumpkin', 3], [1, 2, 'pumpkin', 3], [1, 3, 'pumpkin', 3], [1, 4, 'pumpkin', 2], [1, 5, 'pumpkin', 2],
    [2, 0, 'grape', 3], [2, 1, 'grape', 3], [2, 2, 'grape', 2], [2, 3, 'grape', 2], [2, 4, 'grape', 1], [2, 5, 'grape', 1],
    [3, 0, 'kale', 2], [3, 1, 'kale', 2], [3, 2, 'kale', 2], [3, 3, 'carrot', 1], [3, 4, 'carrot', 1], [3, 5, 'kale', 1],
    [4, 0, 'pumpkin', 2], [4, 1, 'pumpkin', 2], [4, 2, 'carrot', 3], [4, 3, 'carrot', 3], [4, 4, 'grape', 2], [4, 5, 'grape', 2],
    [5, 0, 'carrot', 0], [5, 1, 'carrot', 0], [5, 2, 'kale', 1], [5, 3, 'kale', 1], [5, 4, 'pumpkin', 1], [5, 5, 'pumpkin', 1],
  ]);
  return { screen: SCREEN_PLAY };
}

function stageBounty(world) {
  botPlayDays(world, 23);
  world.setDay(24);
  world.setWeatherForDay(24, 'cloudy');
  world.setCoins(450);
  world.setEnergy(20);
  world.setTool('water');
  world.grantUpgrade('bigcan');
  world.grantUpgrade('greenhouse');
  world.grantUpgrade('beehive');
  world.grantUpgrade('fertilizer');
  world.setQuestProgress('sunflowers', 6, true);
  world.setQuestProgress('pumpkins', 10, true);
  world.setQuestProgress('coins', 450, false);
  world.setSeeds({ frostberry: 4, kale: 3, snowpea: 5, turnip: 2 });
  world.setHarvest({
    frostberry: { count: 5, stars: 3 },
    kale: { count: 4, stars: 0 },
    snowpea: { count: 3, stars: 0 },
    carrot: { count: 2, stars: 0 },
  });
  world.setGardener(600, 380);
  fillGarden(world, [
    [0, 0, 'frostberry', 3, true], [0, 1, 'frostberry', 3, true], [0, 2, 'frostberry', 3], [0, 3, 'frostberry', 3], [0, 4, 'frostberry', 2], [0, 5, 'frostberry', 2],
    [1, 0, 'kale', 3], [1, 1, 'kale', 3], [1, 2, 'kale', 3], [1, 3, 'kale', 3], [1, 4, 'kale', 2], [1, 5, 'kale', 2],
    [2, 0, 'snowpea', 3], [2, 1, 'snowpea', 3], [2, 2, 'snowpea', 3], [2, 3, 'snowpea', 2], [2, 4, 'snowpea', 2], [2, 5, 'snowpea', 2],
    [3, 0, 'frostberry', 2], [3, 1, 'frostberry', 2], [3, 2, 'frostberry', 2], [3, 3, 'kale', 1], [3, 4, 'kale', 1], [3, 5, 'snowpea', 1],
    [4, 0, 'carrot', 3], [4, 1, 'carrot', 3], [4, 2, 'turnip', 2], [4, 3, 'turnip', 2], [4, 4, 'frostberry', 3, true], [4, 5, 'frostberry', 3],
    [5, 0, 'snowpea', 1], [5, 1, 'snowpea', 1], [5, 2, 'kale', 0], [5, 3, 'kale', 0], [5, 4, 'frostberry', 1], [5, 5, 'frostberry', 1],
  ]);
  return { screen: SCREEN_PLAY };
}

function stageFestival(world) {
  botPlayDays(world, 27);
  world.setDay(28);
  world.setWeatherForDay(28, 'sunny');
  world.setCoins(620);
  world.setEnergy(24);
  world.setTool('water');
  world.grantUpgrade('bigcan');
  world.grantUpgrade('sprinkler');
  world.grantUpgrade('greenhouse');
  world.grantUpgrade('beehive');
  world.grantUpgrade('fertilizer');
  world.grantUpgrade('compost');
  world.setQuestProgress('sunflowers', 6, true);
  world.setQuestProgress('pumpkins', 10, true);
  world.setQuestProgress('coins', 500, true);
  world.setSeeds({ pumpkin: 2, sunflower: 3, tomato: 4, frostberry: 2 });
  world.setHarvest({
    pumpkin: { count: 6, stars: 2 },
    tomato: { count: 5, stars: 0 },
    frostberry: { count: 4, stars: 2 },
    grape: { count: 3, stars: 0 },
  });
  world.setGardener(560, 560);
  fillGarden(world, [
    [0, 0, 'pumpkin', 3], [0, 1, 'pumpkin', 3], [0, 2, 'pumpkin', 3], [0, 3, 'pumpkin', 3], [0, 4, 'pumpkin', 2], [0, 5, 'pumpkin', 2],
    [1, 0, 'sunflower', 3], [1, 1, 'sunflower', 3], [1, 2, 'sunflower', 3], [1, 3, 'sunflower', 3], [1, 4, 'tomato', 3], [1, 5, 'tomato', 3],
    [2, 0, 'frostberry', 3, true], [2, 1, 'frostberry', 3, true], [2, 2, 'frostberry', 3], [2, 3, 'frostberry', 3], [2, 4, 'kale', 3], [2, 5, 'kale', 3],
    [3, 0, 'grape', 3], [3, 1, 'grape', 3], [3, 2, 'grape', 3], [3, 3, 'corn', 3], [3, 4, 'corn', 3], [3, 5, 'corn', 3],
    [4, 0, 'strawberry', 3], [4, 1, 'strawberry', 3], [4, 2, 'strawberry', 3], [4, 3, 'carrot', 3], [4, 4, 'carrot', 3], [4, 5, 'carrot', 3],
    [5, 0, 'snowpea', 2], [5, 1, 'snowpea', 2], [5, 2, 'snowpea', 2], [5, 3, 'turnip', 3], [5, 4, 'turnip', 3], [5, 5, 'pea', 2],
  ]);
  // The festival score, as sleep() would compute it on Day 28.
  let harvested = 0;
  for (const entry of Object.values(world.state.harvest)) harvested += entry.count + entry.stars;
  world.state.over = true;
  world.state.festivalScore = world.state.coins + harvested * 10 + 3 * 100;
  return { screen: SCREEN_FESTIVAL };
}

/**
 * Set `world` to the named scene (grove, rain, bounty or festival; any other
 * name is grove) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset(1);
  let scene;
  if (name === 'rain') scene = stageRain(world);
  else if (name === 'bounty') scene = stageBounty(world);
  else if (name === 'festival') scene = stageFestival(world);
  else scene = stageGrove(world);
  // Freeze the animation clock so droplets, rain and confetti never move
  // between the two paint passes or between runs.
  world.state.time = 1.7;
  world.state.shopOpen = false;
  world.state.message = '';
  world.state.messageT = 0;
  return scene;
}

export { EVENT_ERROR };
export { cropById };
