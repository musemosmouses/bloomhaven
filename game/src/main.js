// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between three screens: title, play and the Day 28 harvest festival.
//
// ?seed=N fixes the weather, prices and pests. ?shot=grove|rain|bounty|festival
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady plus window.__shotSummary for a screenshot.
import { FIELD, STEP, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ERROR, EVENT_FESTIVAL, EVENT_HARVEST, EVENT_PLANT, EVENT_SLEEP, EVENT_WATER } from './world.js';
import { ACTION_CLOSE, ACTION_CONFIRM, ACTION_MUTE, ACTION_SLEEP, ACTION_USE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_FESTIVAL, SCREEN_PLAY, SCREEN_TITLE, layoutRects } from './render.js';
import { createCritters } from './critters.js';
import { stageShot } from './shots.js';
import { buySeed, buyUpgrade, sellAll } from './market.js';

const MAX_FRAME = 0.25;
const GARDENER_SPEED = 280;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const critters = createCritters(createRandom((seed ^ 0x9e3779b9) >>> 0));
const renderer = createRenderer(canvas, critters);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__shotSummary = { shot: name, ...world.summary() };
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  // The title screen shows the lush grove scene behind the title.
  stageShot('grove', world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset(seed);
    screen = SCREEN_PLAY;
    announce('Playing. Hoe the soil, plant seeds, water every day.');
  }

  function newYear() {
    world.reset(seed);
    screen = SCREEN_PLAY;
    announce('A new year begins. Day 1 of 28.');
  }

  function doSleep() {
    const events = world.sleep();
    if (events & EVENT_FESTIVAL) {
      screen = SCREEN_FESTIVAL;
      audio.fanfare();
      announce(`Harvest Festival! Festival score ${world.state.festivalScore}.`);
    } else if (events & EVENT_SLEEP) {
      audio.sleep();
      announce(`Day ${world.state.day} of 28.`);
    }
  }

  function useToolAtPlot(index) {
    const events = world.applyToolAt(index);
    if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_ERROR) audio.error();
  }

  /** The plot nearest the gardener's feet, for the Space key. */
  function gardenerPlot() {
    const g = world.state.gardener;
    let best = -1;
    let bestDist = Infinity;
    const rects = layoutRects(world.state, screen);
    for (const r of rects.plots) {
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const d = (g.x - cx) ** 2 + (g.y - cy) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = r.index;
      }
    }
    return best;
  }

  function inside(rect, x, y) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function handleClick(x, y) {
    const state = world.state;
    const rects = layoutRects(state, screen);
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_FESTIVAL) {
      if (inside(rects.plantNewYear, x, y)) newYear();
      return;
    }
    // Shop overlay first: it covers everything else.
    if (state.shopOpen) {
      if (inside(rects.closeShop, x, y)) {
        state.shopOpen = false;
        return;
      }
      for (const row of rects.shopRows) {
        if (inside(row, x, y)) {
          if (row.kind === 'seed') {
            const result = buySeed(state, row.id);
            if (result === 'ok') {
              audio.coin();
              state.selectedSeed = row.id;
              state.tool = 'seeds';
            } else audio.error();
          } else {
            const result = buyUpgrade(state, row.id);
            if (result === 'ok') audio.coin();
            else audio.error();
          }
          return;
        }
      }
      return;
    }
    if (inside(rects.mute, x, y)) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      return;
    }
    if (inside(rects.shop, x, y)) {
      state.shopOpen = true;
      return;
    }
    if (inside(rects.sleep, x, y)) {
      doSleep();
      return;
    }
    for (const tool of rects.tools) {
      if (inside(tool, x, y)) {
        state.tool = tool.id;
        return;
      }
    }
    for (const row of rects.seedRows) {
      if (inside(row, x, y)) {
        state.selectedSeed = row.id;
        state.tool = 'seeds';
        return;
      }
    }
    if (inside(rects.sellAll, x, y)) {
      const value = sellAll(state);
      if (value > 0) {
        audio.coin();
        world.say(`Sold the harvest for ${value} coins!`);
      } else {
        audio.error();
        world.say('Nothing to sell yet — harvest a ripe crop!');
      }
      return;
    }
    for (const r of rects.plots) {
      if (inside(r, x, y)) {
        useToolAtPlot(r.index);
        return;
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const pick = input.takeToolPick();
    if (pick >= 1 && pick <= 4) world.state.tool = TOOLS[pick - 1].id;
    if (actions & ACTION_MUTE) {
      world.state.muted = !world.state.muted;
      audio.setMuted(world.state.muted);
    }
    if (actions & ACTION_CLOSE) world.state.shopOpen = false;
    if (screen === SCREEN_TITLE) {
      if (actions & (ACTION_CONFIRM | ACTION_USE)) startGame();
      return;
    }
    if (screen === SCREEN_FESTIVAL) {
      if (actions & ACTION_CONFIRM) newYear();
      return;
    }
    if (actions & ACTION_SLEEP) doSleep();
    else if (actions & ACTION_USE) useToolAtPlot(gardenerPlot());
  }

  function step(dt) {
    const dir = input.direction();
    const g = world.state.gardener;
    g.x = Math.min(880, Math.max(40, g.x + dir.dx * GARDENER_SPEED * dt));
    g.y = Math.min(690, Math.max(120, g.y + dir.dy * GARDENER_SPEED * dt));
    world.step(dt);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    for (const click of input.takeClicks()) handleClick(click.x, click.y);
    world.state.hover = input.hover();
    handleActions();
    if (screen !== SCREEN_TITLE) {
      while (accumulator >= STEP) {
        step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      world.step(STEP);
    }
    renderer.draw(world.state, screen);
  }

  announce('BLOOMHAVEN. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
