// Ambient garden life: bees that visit ripe regrow crops and butterflies
// drifting over the beds. Positions are pure functions of the clock, so a
// screenshot at a fixed time is always the same picture.

import { LAYOUT, plotRect } from './config.js';
import { stageOf } from './world.js';

const BEE_COLORS = ['#f2c94c', '#f2c94c', '#ffd94a', '#f2c94c', '#ffe066'];
const BUTTERFLY_COLORS = ['#ff9ecf', '#b48fd6', '#ffb347', '#7ec8e8'];

/** Homes and phases, drawn once from the seeded generator. */
export function createCritters(random) {
  const bees = [];
  for (let i = 0; i < 5; i += 1) {
    bees.push({
      homeX: 120 + random() * 700,
      homeY: 160 + random() * 420,
      phase: random() * Math.PI * 2,
      speed: 0.5 + random() * 0.5,
      color: BEE_COLORS[i % BEE_COLORS.length],
    });
  }
  const butterflies = [];
  for (let i = 0; i < 4; i += 1) {
    butterflies.push({
      homeX: 100 + random() * 720,
      homeY: 140 + random() * 460,
      phase: random() * Math.PI * 2,
      speed: 0.3 + random() * 0.3,
      color: BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length],
    });
  }
  return { bees, butterflies };
}

/** Where every critter is at clock time `t` (seconds). */
export function critterPositions(critters, t, state) {
  const bees = critters.bees.map((bee, i) => {
    // A bee parks over a ripe regrow crop when one exists, else wanders home.
    let tx = bee.homeX;
    let ty = bee.homeY;
    for (let p = 0; p < state.bedCount * 6; p += 1) {
      const plot = state.plots[p];
      if (plot.crop && stageOf(plot) === 3) {
        const crop = plot.crop;
        if (crop === 'tomato' || crop === 'strawberry' || crop === 'grape' || crop === 'frostberry' || crop === 'pea') {
          const r = plotRect(Math.floor(p / 6), p % 6, state.bedCount);
          tx = r.x + r.w / 2 + (i - 2) * 26;
          ty = r.y + 18;
          break;
        }
      }
    }
    const wobble = Math.sin(t * bee.speed * 2 + bee.phase);
    const x = tx + Math.sin(t * bee.speed + bee.phase) * 26;
    const y = ty + wobble * 12;
    return { x, y, color: bee.color };
  });
  const butterflies = critters.butterflies.map((fly) => {
    const x = fly.homeX + Math.sin(t * fly.speed + fly.phase) * 70;
    const y = fly.homeY + Math.cos(t * fly.speed * 0.8 + fly.phase) * 34;
    const flap = Math.sin(t * 9 + fly.phase);
    return { x, y, color: fly.color, flap };
  });
  return { bees, butterflies };
}

/** The garden's fixed decor spots, so the renderer and shots agree. */
export function decorSpots() {
  return {
    pond: { x: 700, y: 656, w: 168, h: 44 },
    scarecrow: { x: 18, y: 632 },
    beehive: { x: 896 - 0, y: 0 },
    flowerRowY: 700,
  };
}

export { LAYOUT };
