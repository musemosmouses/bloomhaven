// Everything the eye sees: the garden, the crops at four stages, the
// gardener with the big watering can, the HUD, the calendar, the inventories,
// the shop, the rain, the festival. All rectangles the mouse can click are
// computed here in layoutRects(), from the same numbers the drawing uses, so
// a button is always where it looks.

import { CROPS, FIELD, FONT, FONT_DISPLAY, LAYOUT, PALETTE, SEASONS, TOOLS, cropById, plotRect } from './config.js';
import { calendarGrid, dayLabel, seasonOf, seasonPalette } from './seasons.js';
import { harvestValue, sellPrice, shopListing } from './market.js';
import { critterPositions } from './critters.js';
import { stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_FESTIVAL = 'festival';

const TOOL_X0 = 900;
const TOOL_W = 89;
const TOOL_GAP = 4;
const PANEL_X = 900;
const PANEL_W = 368;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Every clickable rectangle, from the same numbers the drawing uses. */
export function layoutRects(state, screen) {
  const rects = {
    tools: TOOLS.map((t, i) => ({ id: t.id, x: TOOL_X0 + i * (TOOL_W + TOOL_GAP), y: 60, w: TOOL_W, h: 26 })),
    sleep: { x: 1070, y: 12, w: 75, h: 30 },
    shop: { x: 985, y: 12, w: 75, h: 30 },
    mute: { x: 1155, y: 12, w: 34, h: 30 },
    sellAll: { x: PANEL_X + 8, y: 566, w: PANEL_W - 16, h: 36 },
    seedRows: [],
    shopRows: [],
    closeShop: { x: 950, y: 92, w: 30, h: 30 },
    plantNewYear: screen === SCREEN_FESTIVAL ? { x: 460, y: 648, w: 200, h: 28 } : null,
    plots: [],
  };
  for (let i = 0; i < 12; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    rects.seedRows.push({
      id: CROPS[i].id,
      x: PANEL_X + 8 + col * 180,
      y: 246 + row * 20,
      w: 172,
      h: 20,
    });
  }
  if (state.shopOpen) {
    for (let i = 0; i < 12; i += 1) {
      rects.shopRows.push({ kind: 'seed', id: CROPS[i].id, x: 310, y: 140 + i * 34, w: 310, h: 32 });
    }
    const ups = shopListing(state).upgrades;
    for (let i = 0; i < ups.length; i += 1) {
      rects.shopRows.push({ kind: 'upgrade', id: ups[i].id, x: 650, y: 140 + i * 44, w: 320, h: 42 });
    }
  }
  for (let i = 0; i < state.bedCount * 6; i += 1) {
    const r = plotRect(Math.floor(i / 6), i % 6, state.bedCount);
    rects.plots.push({ index: i, ...r });
  }
  return rects;
}

function inside(rect, x, y) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function hitRects(state, screen) {
  return layoutRects(state, screen);
}

function drawSkyAndGrass(ctx, state) {
  const season = seasonPalette(seasonOf(state.day));
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(0.12, season.sky);
  grad.addColorStop(0.13, season.grass);
  grad.addColorStop(1, season.grassDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Season tint over the whole garden.
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Fence along the top and bottom of the garden.
  ctx.fillStyle = '#a9805a';
  ctx.fillRect(LAYOUT.gardenX, 88, LAYOUT.gardenW, 5);
  ctx.fillStyle = '#8a6b3f';
  for (let x = LAYOUT.gardenX + 6; x < LAYOUT.gardenX + LAYOUT.gardenW; x += 34) {
    ctx.fillRect(x, 82, 6, 12);
  }
}

function drawDecor(ctx, state) {
  // Pond, bottom right of the garden.
  ellipse(ctx, 784, 678, 84, 22, '#7ec8e8');
  ellipse(ctx, 784, 678, 68, 16, '#a8dcf0');
  ellipse(ctx, 760, 674, 12, 5, '#e8f6ff');
  ellipse(ctx, 806, 682, 9, 4, '#e8f6ff');
  // Flower border along the bottom.
  const flowers = ['#ff6b9d', '#ffc93c', '#b48fd6', '#ff8c1a', '#ffffff', '#ff9ecf'];
  for (let x = 20; x < 880; x += 26) {
    const c = flowers[Math.floor(x / 26) % flowers.length];
    circle(ctx, x, 708, 5, c);
    circle(ctx, x, 708, 2, '#f2c94c');
  }
  // Scarecrow, bottom left corner.
  const sx = 26;
  const sy = 640;
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx, sy + 62);
  ctx.moveTo(sx - 18, sy + 14);
  ctx.lineTo(sx + 18, sy + 14);
  ctx.stroke();
  circle(ctx, sx, sy - 4, 10, '#f2c98f');
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(sx - 13, sy - 12, 26, 4);
  ctx.fillStyle = '#4c9a3d';
  ctx.fillRect(sx - 16, sy + 12, 32, 22);
  // Beehive on its own post, bottom left next to the scarecrow, once owned.
  if (state.upgrades.has('beehive')) {
    const bx = 76;
    const by = 648;
    ctx.fillStyle = '#8a6b3f';
    ctx.fillRect(bx - 2, by + 26, 4, 26);
    ctx.fillStyle = '#d9a400';
    rr(ctx, bx - 16, by, 32, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(bx - 16, by + 9, 32, 2);
    ctx.fillRect(bx - 16, by + 18, 32, 2);
    circle(ctx, bx, by + 5, 3, '#5e2a00');
  }
  // Greenhouse arch over the first bed, once owned, glowing softly.
  if (state.upgrades.has('greenhouse')) {
    const r0 = plotRect(0, 0, state.bedCount);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#bfe8ff';
    rr(ctx, r0.x - 8, r0.y - 14, LAYOUT.plotW * 6 + LAYOUT.plotGapX * 5 + 16, r0.h + 26, 30);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r0.x + (LAYOUT.plotW * 6 + LAYOUT.plotGapX * 5) / 2, r0.y + r0.h + 10, 70, Math.PI, 0);
    ctx.stroke();
  }
  // Sprinkler posts at the end of the first bed, once owned.
  if (state.upgrades.has('sprinkler')) {
    const r0 = plotRect(0, 5, state.bedCount);
    const px = r0.x + r0.w + 6;
    const py = r0.y + r0.h / 2;
    ctx.fillStyle = '#5a6b7a';
    ctx.fillRect(px, py - 14, 5, 28);
    circle(ctx, px + 2, py - 16, 5, '#8a97a3');
    ctx.strokeStyle = 'rgba(140, 200, 255, 0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(px - 40 + i * 18, py - 6);
      ctx.quadraticCurveTo(px - 32 + i * 18, py - 26, px - 24 + i * 18, py - 4);
      ctx.stroke();
    }
  }
}

function drawCrop(ctx, crop, stage, cx, baseY, s, star, wilted) {
  const leaf = wilted ? '#8a7a5a' : crop.leaf;
  const fruit = wilted ? '#9a8a7a' : crop.fruit;
  const fruitDark = wilted ? '#7a6a5a' : crop.fruitDark;
  if (stage === 0) {
    // Seeds: three dots on a little mound.
    ellipse(ctx, cx, baseY - 4, 16 * s, 4, '#54371f');
    circle(ctx, cx - 8, baseY - 6, 2.5, '#f2e6c9');
    circle(ctx, cx, baseY - 8, 2.5, '#f2e6c9');
    circle(ctx, cx + 8, baseY - 6, 2.5, '#f2e6c9');
    return;
  }
  if (stage === 1) {
    // Sprout: a short stem with two small leaves.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 14 * s);
    ctx.stroke();
    ellipse(ctx, cx - 7, baseY - 12 * s, 7 * s, 3.5 * s, leaf);
    ellipse(ctx, cx + 7, baseY - 12 * s, 7 * s, 3.5 * s, leaf);
    return;
  }
  const h = stage === 2 ? 0.62 : 1;
  // Shared: stem + leaves, scaled by stage.
  ctx.strokeStyle = leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - 30 * s * h);
  ctx.stroke();
  ellipse(ctx, cx - 11, baseY - 16 * s * h, 11 * s, 5 * s, leaf);
  ellipse(ctx, cx + 11, baseY - 16 * s * h, 11 * s, 5 * s, leaf);
  if (stage === 2) return;
  // Ripe: each crop's own big fruit.
  const fy = baseY - 34 * s;
  if (crop.id === 'sunflower') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 58 * s);
    ctx.stroke();
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * 22 * s, baseY - 62 * s + Math.sin(a) * 22 * s, 9 * s, 5 * s, fruit);
    }
    circle(ctx, cx, baseY - 62 * s, 13 * s, fruitDark);
    circle(ctx, cx, baseY - 62 * s, 8 * s, '#5e3a1a');
  } else if (crop.id === 'pumpkin') {
    circle(ctx, cx, baseY - 16 * s, 27 * s, fruit);
    ctx.strokeStyle = fruitDark;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + i * 10 * s, baseY - 16 * s, 8 * s, 24 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = leaf;
    ctx.fillRect(cx - 2, baseY - 46 * s, 4, 10);
  } else if (crop.id === 'tomato') {
    ellipse(ctx, cx, baseY - 22 * s, 26 * s, 16 * s, leaf);
    circle(ctx, cx - 14, baseY - 26 * s, 8 * s, fruit);
    circle(ctx, cx + 12, baseY - 30 * s, 8 * s, fruit);
    circle(ctx, cx - 2, baseY - 18 * s, 8 * s, fruit);
    circle(ctx, cx + 2, baseY - 36 * s, 7 * s, fruitDark);
  } else if (crop.id === 'corn') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 56 * s);
    ctx.stroke();
    ellipse(ctx, cx - 14, baseY - 30 * s, 12 * s, 5 * s, leaf);
    ellipse(ctx, cx + 14, baseY - 34 * s, 12 * s, 5 * s, leaf);
    rr(ctx, cx - 16, baseY - 44 * s, 10 * s, 20 * s, 4);
    ctx.fillStyle = fruit;
    ctx.fill();
    rr(ctx, cx + 6, baseY - 38 * s, 10 * s, 20 * s, 4);
    ctx.fillStyle = fruit;
    ctx.fill();
  } else if (crop.id === 'strawberry') {
    ellipse(ctx, cx, baseY - 16 * s, 24 * s, 12 * s, leaf);
    circle(ctx, cx - 12, baseY - 20 * s, 6 * s, fruit);
    circle(ctx, cx + 10, baseY - 24 * s, 6 * s, fruit);
    circle(ctx, cx, baseY - 14 * s, 6 * s, fruit);
    circle(ctx, cx - 2, baseY - 28 * s, 5 * s, fruitDark);
  } else if (crop.id === 'grape') {
    ellipse(ctx, cx, baseY - 26 * s, 22 * s, 14 * s, leaf);
    for (const [dx, dy] of [[-10, -14], [10, -12], [0, -6]]) {
      circle(ctx, cx + dx, baseY + dy, 6 * s, fruit);
      circle(ctx, cx + dx - 3, baseY + dy + 8, 5 * s, fruit);
      circle(ctx, cx + dx + 3, baseY + dy + 8, 5 * s, fruitDark);
    }
  } else if (crop.id === 'carrot') {
    ellipse(ctx, cx - 8, baseY - 14 * s, 7 * s, 10 * s, leaf);
    ellipse(ctx, cx + 8, baseY - 14 * s, 7 * s, 10 * s, leaf);
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 12, baseY - 2);
    ctx.lineTo(cx + 12, baseY - 2);
    ctx.lineTo(cx, baseY + 10);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'turnip') {
    ellipse(ctx, cx - 8, baseY - 18 * s, 7 * s, 9 * s, leaf);
    ellipse(ctx, cx + 8, baseY - 18 * s, 7 * s, 9 * s, leaf);
    circle(ctx, cx, baseY - 8 * s, 12 * s, fruit);
    ctx.fillStyle = fruitDark;
    ctx.fillRect(cx - 12, baseY - 14 * s, 24, 5);
  } else if (crop.id === 'pea') {
    ellipse(ctx, cx, baseY - 26 * s, 20 * s, 12 * s, leaf);
    rr(ctx, cx - 16, baseY - 34 * s, 9 * s, 20 * s, 4);
    ctx.fillStyle = fruit;
    ctx.fill();
    rr(ctx, cx + 7, baseY - 30 * s, 9 * s, 20 * s, 4);
    ctx.fillStyle = fruit;
    ctx.fill();
    rr(ctx, cx - 3, baseY - 40 * s, 9 * s, 18 * s, 4);
    ctx.fillStyle = fruitDark;
    ctx.fill();
  } else if (crop.id === 'kale') {
    for (let i = -2; i <= 2; i += 1) {
      ellipse(ctx, cx + i * 9 * s, baseY - (18 + Math.abs(i) * -2) * s, 9 * s, 16 * s, i % 2 === 0 ? leaf : fruit);
    }
  } else if (crop.id === 'frostberry') {
    ellipse(ctx, cx, baseY - 20 * s, 24 * s, 14 * s, leaf);
    circle(ctx, cx - 12, baseY - 24 * s, 6 * s, fruit);
    circle(ctx, cx + 11, baseY - 20 * s, 6 * s, fruit);
    circle(ctx, cx, baseY - 30 * s, 6 * s, fruit);
    circle(ctx, cx - 4, baseY - 14 * s, 5 * s, fruitDark);
    circle(ctx, cx - 12, baseY - 27 * s, 2, '#ffffff');
    circle(ctx, cx + 11, baseY - 23 * s, 2, '#ffffff');
  } else if (crop.id === 'snowpea') {
    ellipse(ctx, cx, baseY - 22 * s, 20 * s, 12 * s, leaf);
    for (const [dx, dy] of [[-12, -30], [10, -34], [0, -26]]) {
      circle(ctx, cx + dx, baseY + dy, 5 * s, fruit);
      circle(ctx, cx + dx, baseY + dy, 2, fruitDark);
    }
  }
  if (star) {
    drawStar(ctx, cx + 26, baseY - 52 * s, 9, '#f2c94c');
  }
}

function drawStar(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawBeds(ctx, state, rects) {
  const season = seasonPalette(seasonOf(state.day));
  for (let bed = 0; bed < state.bedCount; bed += 1) {
    const r0 = plotRect(bed, 0, state.bedCount);
    // Mulch strip behind the bed.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    rr(ctx, r0.x - 10, r0.y - 5, LAYOUT.plotW * 6 + LAYOUT.plotGapX * 5 + 20, r0.h + 10, 10);
    ctx.fill();
    for (let col = 0; col < 6; col += 1) {
      const i = bed * 6 + col;
      const plot = state.plots[i];
      const r = rects.plots[i];
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 8;
      if (!plot.tilled) {
        // Untilled grass plot.
        ctx.fillStyle = season.grass;
        rr(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.setLineDash([4, 4]);
        rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = season.grassDark;
        ctx.lineWidth = 2;
        for (const gx of [-30, 0, 30]) {
          ctx.beginPath();
          ctx.moveTo(cx + gx, baseY);
          ctx.lineTo(cx + gx - 3, baseY - 10);
          ctx.moveTo(cx + gx, baseY);
          ctx.lineTo(cx + gx + 3, baseY - 10);
          ctx.stroke();
        }
      } else {
        // Tilled soil, darker when watered.
        ctx.fillStyle = plot.watered ? season.soilDark : season.soil;
        rr(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.lineWidth = 2;
        for (let fx = 0; fx < 3; fx += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 14, r.y + 16 + fx * 22);
          ctx.lineTo(r.x + r.w - 14, r.y + 16 + fx * 22);
          ctx.stroke();
        }
        if (plot.watered) {
          circle(ctx, r.x + 18, r.y + 12, 3, '#7ec8e8');
          circle(ctx, r.x + r.w - 20, r.y + 14, 3, '#7ec8e8');
          circle(ctx, r.x + r.w / 2, r.y + 10, 3, '#7ec8e8');
        }
      }
      if (plot.crop) {
        const crop = cropById(plot.crop);
        const stage = stageOf(plot);
        // Soft gold glow behind ripe crops so they pop.
        if (stage === 3) {
          const glow = ctx.createRadialGradient(cx, baseY - 24, 4, cx, baseY - 24, 52);
          glow.addColorStop(0, 'rgba(242, 201, 76, 0.5)');
          glow.addColorStop(1, 'rgba(242, 201, 76, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(cx - 52, baseY - 76, 104, 84);
        }
        drawCrop(ctx, crop, stage, cx, baseY, 1, plot.star, plot.wilted);
        if (stage === 3) {
          ctx.fillStyle = '#f2c94c';
          rr(ctx, r.x + r.w - 62, r.y + 5, 56, 16, 8);
          ctx.fill();
          text(ctx, 'READY', r.x + r.w - 34, r.y + 17, 'bold 10px ' + FONT, '#5e3a00', 'center');
        }
        if (plot.pest) {
          circle(ctx, cx - 18, baseY - 44, 3, '#2b2b2b');
          circle(ctx, cx - 12, baseY - 48, 3, '#2b2b2b');
          circle(ctx, cx - 15, baseY - 40, 3, '#2b2b2b');
          ctx.fillStyle = '#c0392b';
          circle(ctx, cx + 30, baseY - 52, 9, '#c0392b');
          text(ctx, '!', cx + 30, baseY - 48, 'bold 12px ' + FONT, '#ffffff', 'center');
        }
        if (plot.wilted) {
          text(ctx, 'wilted — water me!', cx, r.y + r.h - 2, '11px ' + FONT, '#f2e6c9', 'center');
        }
      }
      if (state.hover && inside(r, state.hover.x, state.hover.y)) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8);
        ctx.stroke();
      }
    }
  }
}

function drawCritters(ctx, critters, state) {
  const pos = critterPositions(critters, state.time, state);
  for (const bee of pos.bees) {
    ellipse(ctx, bee.x - 5, bee.y - 4, 5, 3, 'rgba(255, 255, 255, 0.7)');
    ellipse(ctx, bee.x + 5, bee.y - 4, 5, 3, 'rgba(255, 255, 255, 0.7)');
    ellipse(ctx, bee.x, bee.y, 7, 5, bee.color);
    ctx.strokeStyle = '#5e3a00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bee.x - 2, bee.y - 4);
    ctx.lineTo(bee.x - 2, bee.y + 4);
    ctx.moveTo(bee.x + 2, bee.y - 4);
    ctx.lineTo(bee.x + 2, bee.y + 4);
    ctx.stroke();
  }
  for (const fly of pos.butterflies) {
    const flap = 0.4 + fly.flap * 0.4;
    ellipse(ctx, fly.x - 6 * flap, fly.y, 7, 5, fly.color);
    ellipse(ctx, fly.x + 6 * flap, fly.y, 7, 5, fly.color);
    circle(ctx, fly.x, fly.y, 2.5, '#3a2c17');
  }
}

function drawGardener(ctx, state) {
  const g = state.gardener;
  const t = state.time;
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(1.25, 1.25);
  // Shadow.
  ellipse(ctx, 0, 2, 26, 6, 'rgba(0, 0, 0, 0.25)');
  // Legs (overalls).
  ctx.fillStyle = '#3a6ea5';
  ctx.fillRect(-12, -26, 10, 26);
  ctx.fillRect(2, -26, 10, 26);
  ctx.fillStyle = '#5e3a1a';
  ctx.fillRect(-13, -2, 12, 5);
  ctx.fillRect(1, -2, 12, 5);
  // Body: shirt + overalls.
  ctx.fillStyle = '#c0392b';
  rr(ctx, -16, -52, 32, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#3a6ea5';
  rr(ctx, -14, -40, 28, 16, 6);
  ctx.fill();
  // Arms.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-14, -46);
  ctx.lineTo(-26, -30);
  ctx.moveTo(14, -46);
  ctx.lineTo(24, -34);
  ctx.stroke();
  // Head + straw hat.
  circle(ctx, 0, -60, 12, '#f2c98f');
  ctx.fillStyle = '#e8c15a';
  ellipse(ctx, 0, -68, 20, 6, '#e8c15a');
  ctx.fillStyle = '#d9a400';
  ctx.beginPath();
  ctx.arc(0, -68, 10, Math.PI, 0);
  ctx.fill();
  // Tool in hand.
  const hx = 26;
  const hy = -32;
  if (state.tool === 'hoe') {
    ctx.strokeStyle = '#8a6b3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy - 22);
    ctx.lineTo(hx + 8, hy + 14);
    ctx.stroke();
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy - 22);
    ctx.lineTo(hx - 16, hy - 30);
    ctx.lineTo(hx - 4, hy - 34);
    ctx.closePath();
    ctx.fill();
  } else if (state.tool === 'seeds') {
    ctx.fillStyle = '#a9805a';
    rr(ctx, hx - 8, hy - 12, 18, 16, 4);
    ctx.fill();
    circle(ctx, hx + 1, hy - 16, 3, '#f2e6c9');
    circle(ctx, hx + 6, hy - 14, 3, '#f2e6c9');
  } else if (state.tool === 'water') {
    // The BIG watering can, held high while watering.
    ctx.fillStyle = '#4a90d9';
    rr(ctx, hx - 8, hy - 20, 40, 30, 7);
    ctx.fill();
    ctx.fillStyle = '#3570b0';
    ctx.fillRect(hx - 8, hy - 20, 40, 7);
    ctx.strokeStyle = '#3570b0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx + 32, hy - 12);
    ctx.lineTo(hx + 52, hy + 2);
    ctx.stroke();
    circle(ctx, hx + 54, hy + 4, 5, '#3570b0');
    ctx.strokeStyle = '#3570b0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx + 4, hy - 20, 11, Math.PI, 0);
    ctx.stroke();
    // Droplets arcing out of the spout, animated by the clock.
    for (let i = 0; i < 6; i += 1) {
      const fall = (t * 90 + i * 16) % 44;
      const dx = hx + 54 + i * 3 + Math.sin(t * 3 + i) * 3;
      const dy = hy + 8 + fall;
      circle(ctx, dx, dy, 2.5, 'rgba(140, 200, 255, 0.9)');
    }
  } else if (state.tool === 'net') {
    ctx.strokeStyle = '#8a6b3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - 10, hy + 16);
    ctx.lineTo(hx + 6, hy - 18);
    ctx.stroke();
    ctx.strokeStyle = '#7a6a4f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx + 10, hy - 24, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx - 1, hy - 24);
    ctx.lineTo(hx + 21, hy - 24);
    ctx.moveTo(hx + 10, hy - 35);
    ctx.lineTo(hx + 10, hy - 13);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHUD(ctx, state, rects) {
  ctx.fillStyle = '#2e4d26';
  ctx.fillRect(0, 0, FIELD.width, 54);
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(0, 51, FIELD.width, 3);
  text(ctx, 'BLOOMHAVEN', 16, 35, 'bold 26px ' + FONT_DISPLAY, '#ffe9a8');
  // Coins.
  circle(ctx, 258, 27, 11, '#f2c94c');
  circle(ctx, 258, 27, 7, '#d9a400');
  text(ctx, String(state.coins), 274, 33, 'bold 20px ' + FONT, '#ffffff');
  // Day + season.
  text(ctx, dayLabel(state.day), 340, 33, '16px ' + FONT, '#e8f0d8');
  // Weather.
  const w = state.weather[state.day - 1] ?? 'sunny';
  const wx = 660;
  if (w === 'sunny') {
    circle(ctx, wx, 27, 10, '#ffd94a');
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(a) * 13, 27 + Math.sin(a) * 13);
      ctx.lineTo(wx + Math.cos(a) * 17, 27 + Math.sin(a) * 17);
      ctx.stroke();
    }
  } else if (w === 'rainy') {
    ellipse(ctx, wx, 27, 13, 8, '#dfe8f0');
    ctx.strokeStyle = '#7ec8e8';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(wx + i * 7, 36);
      ctx.lineTo(wx + i * 7 - 2, 42);
      ctx.stroke();
    }
  } else {
    ellipse(ctx, wx - 4, 27, 11, 7, '#e8e8e8');
    ellipse(ctx, wx + 6, 27, 9, 6, '#d5d5d5');
  }
  text(ctx, w === 'sunny' ? 'Sunny' : w === 'rainy' ? 'Rainy' : 'Cloudy', wx + 20, 33, '15px ' + FONT, '#e8f0d8');
  // Energy bar.
  text(ctx, 'Energy', 770, 33, '15px ' + FONT, '#e8f0d8');
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  rr(ctx, 830, 19, 100, 15, 7);
  ctx.fill();
  ctx.fillStyle = state.energy > 6 ? '#7ed957' : '#e5534b';
  const ew = Math.max(0, (state.energy / 24) * 100);
  if (ew > 0) {
    rr(ctx, 830, 19, ew, 15, 7);
    ctx.fill();
  }
  text(ctx, `${state.energy}/24`, 978, 32, '13px ' + FONT, '#e8f0d8', 'right');
  // Shop / Sleep / mute buttons.
  for (const [rect, label] of [[rects.shop, 'Shop'], [rects.sleep, 'Sleep'], [rects.mute, state.muted ? 'M✕' : 'M♪']]) {
    ctx.fillStyle = '#fff8e7';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    text(ctx, label, rect.x + rect.w / 2, rect.y + 20, 'bold 14px ' + FONT, '#3a2c17', 'center');
  }
}

function drawRibbon(ctx, state, rects) {
  for (let i = 0; i < state.quests.length; i += 1) {
    const q = state.quests[i];
    const x = 12 + i * 288;
    ctx.fillStyle = q.done ? '#d9f2c9' : '#fff8e7';
    rr(ctx, x, 58, 280, 28, 9);
    ctx.fill();
    ctx.strokeStyle = q.done ? '#4c9a3d' : '#d9c9a3';
    ctx.lineWidth = 1.5;
    rr(ctx, x, 58, 280, 28, 9);
    ctx.stroke();
    if (q.done) {
      ctx.fillStyle = '#4c9a3d';
      circle(ctx, x + 14, 72, 8, '#4c9a3d');
      text(ctx, '✓', x + 14, 76, 'bold 11px ' + FONT, '#ffffff', 'center');
    } else {
      // Progress as a gold pill, wide enough for two- and three-digit counts.
      const label = String(q.progress);
      const bw = Math.max(20, 10 + label.length * 7);
      ctx.fillStyle = '#f2c94c';
      rr(ctx, x + 5, 64, bw, 16, 8);
      ctx.fill();
      text(ctx, label, x + 5 + bw / 2, 76, 'bold 11px ' + FONT, '#5e3a00', 'center');
    }
    text(ctx, q.text, x + 28, 77, '13px ' + FONT, '#3a2c17');
  }
  // Tool buttons, top right.
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const rect = rects.tools[i];
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#f2c94c' : '#fff8e7';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#8a5a00' : '#d9c9a3';
    ctx.lineWidth = 1.5;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.stroke();
    text(ctx, `${tool.key} ${tool.name}`, rect.x + rect.w / 2, rect.y + 18, 'bold 11px ' + FONT, '#3a2c17', 'center');
  }
}

function drawPanel(ctx, state, rects) {
  // Calendar.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, PANEL_X, 92, PANEL_W, 116, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, PANEL_X, 92, PANEL_W, 116, 10);
  ctx.stroke();
  text(ctx, 'Season Calendar', PANEL_X + 12, 112, 'bold 15px ' + FONT, PALETTE.ink);
  const grid = calendarGrid(state.day);
  for (let s = 0; s < 4; s += 1) {
    const y = 122 + s * 21;
    text(ctx, SEASONS[s].name.slice(0, 3), PANEL_X + 12, y + 13, '12px ' + FONT, PALETTE.muted);
    for (let d = 0; d < 7; d += 1) {
      const cell = grid[s].cells[d];
      const cx = PANEL_X + 74 + d * 42;
      ctx.fillStyle = cell.today ? '#f2c94c' : cell.past ? '#e8dcc0' : '#ffffff';
      rr(ctx, cx, y, 40, 19, 4);
      ctx.fill();
      ctx.strokeStyle = '#d9c9a3';
      ctx.lineWidth = 1;
      rr(ctx, cx, y, 40, 19, 4);
      ctx.stroke();
      text(ctx, String(cell.day), cx + 20, y + 14, 'bold 11px ' + FONT, cell.today ? '#5e3a00' : PALETTE.ink, 'center');
    }
  }
  // Seed pouch.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, PANEL_X, 218, PANEL_W, 150, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  rr(ctx, PANEL_X, 218, PANEL_W, 150, 10);
  ctx.stroke();
  text(ctx, 'Seed Pouch — click to plant', PANEL_X + 12, 238, 'bold 15px ' + FONT, PALETTE.ink);
  for (let i = 0; i < 12; i += 1) {
    const crop = CROPS[i];
    const rect = rects.seedRows[i];
    const owned = state.seeds[crop.id] ?? 0;
    if (state.selectedSeed === crop.id) {
      ctx.fillStyle = '#fdf0c0';
      rr(ctx, rect.x - 2, rect.y - 1, rect.w + 4, rect.h + 2, 5);
      ctx.fill();
    }
    circle(ctx, rect.x + 8, rect.y + 10, 6, crop.fruit);
    text(ctx, crop.name, rect.x + 20, rect.y + 14, '13px ' + FONT, owned > 0 ? PALETTE.ink : '#b0a488');
    text(ctx, `x${owned}`, rect.x + rect.w - 6, rect.y + 14, 'bold 13px ' + FONT, owned > 0 ? PALETTE.ink : '#b0a488', 'right');
  }
  // Harvest basket.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, PANEL_X, 378, PANEL_W, 178, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  rr(ctx, PANEL_X, 378, PANEL_W, 178, 10);
  ctx.stroke();
  text(ctx, 'Harvest Basket', PANEL_X + 12, 398, 'bold 15px ' + FONT, PALETTE.ink);
  const entries = CROPS.filter((c) => state.harvest[c.id] && (state.harvest[c.id].count > 0 || state.harvest[c.id].stars > 0));
  if (entries.length === 0) {
    text(ctx, 'Nothing yet — harvest a ripe crop!', PANEL_X + 12, 428, '13px ' + FONT, PALETTE.muted);
  } else {
    let y = 412;
    const mul = state.priceMul[state.day - 1] ?? 1;
    for (const crop of entries.slice(0, 7)) {
      const entry = state.harvest[crop.id];
      circle(ctx, PANEL_X + 20, y, 6, crop.fruit);
      text(ctx, crop.name, PANEL_X + 32, y + 4, '13px ' + FONT, PALETTE.ink);
      const starPart = entry.stars > 0 ? `  ★${entry.stars}` : '';
      text(ctx, `x${entry.count}${starPart}`, PANEL_X + 190, y + 4, 'bold 13px ' + FONT, PALETTE.ink);
      const rowValue = entry.count * sellPrice(crop, mul, false) + entry.stars * sellPrice(crop, mul, true);
      text(ctx, `${rowValue}c`, PANEL_X + PANEL_W - 12, y + 4, '13px ' + FONT, PALETTE.muted, 'right');
      y += 20;
    }
    text(ctx, `Total value: ${harvestValue(state)}c  (★ = double price)`, PANEL_X + 12, 548, '12px ' + FONT, PALETTE.muted);
  }
  // Sell All.
  const value = harvestValue(state);
  ctx.fillStyle = value > 0 ? '#f2c94c' : '#d9c9a3';
  rr(ctx, rects.sellAll.x, rects.sellAll.y, rects.sellAll.w, rects.sellAll.h, 9);
  ctx.fill();
  text(ctx, value > 0 ? `Sell All — ${value} coins` : 'Sell All — nothing to sell', rects.sellAll.x + rects.sellAll.w / 2, rects.sellAll.y + 23, 'bold 15px ' + FONT, '#3a2c17', 'center');
  // Festival countdown + tips.
  const daysLeft = 28 - state.day;
  text(ctx, daysLeft > 0 ? `${daysLeft} days to the Harvest Festival` : 'The Harvest Festival is here!', PANEL_X + 12, 632, 'bold 14px ' + FONT, PALETTE.ink);
  const barW = PANEL_W - 24;
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, PANEL_X + 12, 640, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#4c9a3d';
  rr(ctx, PANEL_X + 12, 640, Math.max(10, (state.day / 28) * barW), 10, 5);
  ctx.fill();
  text(ctx, 'WASD move · Space use tool · 1-4 tools · S sleep · M mute', PANEL_X + 12, 672, '12px ' + FONT, PALETTE.muted);
}

function drawRain(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(120, 150, 190, 0.12)';
  ctx.fillRect(LAYOUT.gardenX, LAYOUT.gardenY, LAYOUT.gardenW, 620);
  ctx.strokeStyle = 'rgba(190, 215, 245, 0.65)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 70; i += 1) {
    const x = LAYOUT.gardenX + ((i * 173) % LAYOUT.gardenW);
    const y = LAYOUT.gardenY + ((i * 97 + Math.floor(state.time * 260)) % 600);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8, y + 18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShop(ctx, state, rects) {
  ctx.fillStyle = 'rgba(20, 30, 15, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 290, 80, 700, 580, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, 290, 80, 700, 580, 14);
  ctx.stroke();
  text(ctx, 'SHOP', 310, 118, 'bold 24px ' + FONT_DISPLAY, PALETTE.ink);
  text(ctx, `Coins: ${state.coins}`, 900, 116, 'bold 16px ' + FONT, PALETTE.ink, 'right');
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, rects.closeShop.x, rects.closeShop.y, rects.closeShop.w, rects.closeShop.h, 6);
  ctx.fill();
  text(ctx, '✕', rects.closeShop.x + 15, rects.closeShop.y + 21, 'bold 15px ' + FONT, PALETTE.ink, 'center');
  text(ctx, 'Seeds', 310, 140, 'bold 15px ' + FONT, PALETTE.ink);
  const listing = shopListing(state);
  for (let i = 0; i < listing.seeds.length; i += 1) {
    const seed = listing.seeds[i];
    const rect = rects.shopRows[i];
    ctx.fillStyle = i % 2 === 0 ? '#fdf6e0' : '#fff8e7';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    circle(ctx, rect.x + 12, rect.y + 16, 7, CROPS[i].fruit);
    text(ctx, seed.name, rect.x + 26, rect.y + 21, '14px ' + FONT, seed.plantable ? PALETTE.ink : '#b0a488');
    text(ctx, `sells ${seed.sell}c`, rect.x + 150, rect.y + 21, '12px ' + FONT, PALETTE.muted);
    text(ctx, `own x${seed.owned}`, rect.x + 220, rect.y + 21, '12px ' + FONT, PALETTE.muted);
    text(ctx, `${seed.price}c`, rect.x + rect.w - 10, rect.y + 21, 'bold 14px ' + FONT, state.coins >= seed.price ? '#2e7d32' : '#c0392b', 'right');
  }
  text(ctx, 'Upgrades', 650, 140, 'bold 15px ' + FONT, PALETTE.ink);
  for (let i = 0; i < listing.upgrades.length; i += 1) {
    const up = listing.upgrades[i];
    const rect = rects.shopRows[12 + i];
    ctx.fillStyle = up.owned ? '#d9f2c9' : i % 2 === 0 ? '#fdf6e0' : '#fff8e7';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    text(ctx, up.name, rect.x + 10, rect.y + 18, 'bold 14px ' + FONT, PALETTE.ink);
    text(ctx, up.desc, rect.x + 10, rect.y + 35, '12px ' + FONT, PALETTE.muted);
    text(ctx, up.owned ? 'OWNED ✓' : `${up.cost}c`, rect.x + rect.w - 10, rect.y + 25, 'bold 14px ' + FONT, up.owned ? '#2e7d32' : state.coins >= up.cost ? '#2e7d32' : '#c0392b', 'right');
  }
}

function drawFestival(ctx, state, rects) {
  // Bunting across the top of the garden, above the first bed.
  const colors = ['#ff6b9d', '#ffc93c', '#7ed957', '#7ec8e8', '#b48fd6'];
  ctx.strokeStyle = '#5e3a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(LAYOUT.gardenX, 90);
  ctx.quadraticCurveTo(450, 104, LAYOUT.gardenX + LAYOUT.gardenW, 90);
  ctx.stroke();
  for (let i = 0; i < 22; i += 1) {
    const x = LAYOUT.gardenX + 20 + i * 39;
    const y = 90 + Math.sin((i / 21) * Math.PI) * 10 + 3;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 16, y);
    ctx.lineTo(x + 8, y + 13);
    ctx.closePath();
    ctx.fill();
  }
  // Confetti, seeded positions drifting with the clock.
  for (let i = 0; i < 90; i += 1) {
    const x = LAYOUT.gardenX + ((i * 97 + 31) % LAYOUT.gardenW);
    const y = 100 + ((i * 53 + Math.floor(state.time * 24)) % 480);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, 5, 3);
  }
  // Compact score banner at the bottom of the garden — the garden stays
  // visible above it, and the right panel stays clear of it.
  ctx.fillStyle = 'rgba(46, 77, 38, 0.96)';
  rr(ctx, 240, 596, 640, 88, 12);
  ctx.fill();
  ctx.strokeStyle = '#f2c94c';
  ctx.lineWidth = 2;
  rr(ctx, 240, 596, 640, 88, 12);
  ctx.stroke();
  text(ctx, 'HARVEST FESTIVAL!', 560, 626, 'bold 26px ' + FONT_DISPLAY, '#ffe9a8', 'center');
  let harvested = 0;
  for (const entry of Object.values(state.harvest)) harvested += entry.count + entry.stars;
  const questsDone = state.quests.filter((q) => q.done).length;
  text(ctx, `Coins ${state.coins}   ·   Harvest ${harvested}   ·   Quests ${questsDone}/3   ·   Festival Score ${state.festivalScore}`, 560, 650, '15px ' + FONT, '#ffffff', 'center');
  ctx.fillStyle = '#f2c94c';
  rr(ctx, rects.plantNewYear.x, rects.plantNewYear.y, rects.plantNewYear.w, rects.plantNewYear.h, 8);
  ctx.fill();
  text(ctx, 'Plant a New Year', rects.plantNewYear.x + 100, rects.plantNewYear.y + 19, 'bold 14px ' + FONT, '#3a2c17', 'center');
}

function drawTitleOverlay(ctx) {
  ctx.fillStyle = 'rgba(20, 30, 15, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'BLOOMHAVEN', 640, 250, 'bold 72px ' + FONT_DISPLAY, '#ffe9a8', 'center');
  text(ctx, 'A 28-day gardening year  ·  12 crops  ·  4 seasons  ·  8 upgrades', 640, 300, '20px ' + FONT, '#ffffff', 'center');
  text(ctx, 'Hoe the soil, plant seeds, water every day, harvest the ripe crops,', 640, 340, '17px ' + FONT, '#e8f0d8', 'center');
  text(ctx, 'and throw the biggest Harvest Festival on Day 28.', 640, 366, '17px ' + FONT, '#e8f0d8', 'center');
  ctx.fillStyle = '#f2c94c';
  rr(ctx, 490, 400, 300, 44, 10);
  ctx.fill();
  text(ctx, 'Click or press Space to start', 640, 429, 'bold 17px ' + FONT, '#3a2c17', 'center');
  text(ctx, 'WASD move · Space use tool · 1-4 tools · S sleep · M mute', 640, 480, '14px ' + FONT, '#ffffff', 'center');
}

function drawToast(ctx, state) {
  if (state.messageT <= 0 || !state.message) return;
  ctx.font = 'bold 15px ' + FONT;
  const w = ctx.measureText(state.message).width + 32;
  ctx.fillStyle = 'rgba(46, 77, 38, 0.95)';
  rr(ctx, (FIELD.width - w) / 2, 688, w, 26, 13);
  ctx.fill();
  text(ctx, state.message, FIELD.width / 2, 706, 'bold 15px ' + FONT, '#ffffff', 'center');
}

/**
 * Paint the whole game. `screen` is title, play or festival; the garden is
 * drawn for all three, so the title and the festival both show the real game.
 */
export function createRenderer(canvas, critters) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function draw(state, screen) {
    const rects = layoutRects(state, screen);
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSkyAndGrass(ctx, state);
    drawDecor(ctx, state);
    drawBeds(ctx, state, rects);
    drawCritters(ctx, critters, state);
    drawGardener(ctx, state);
    drawHUD(ctx, state, rects);
    drawRibbon(ctx, state, rects);
    drawPanel(ctx, state, rects);
    if ((state.weather[state.day - 1] ?? 'sunny') === 'rainy') drawRain(ctx, state);
    if (screen === SCREEN_FESTIVAL) drawFestival(ctx, state, rects);
    if (state.shopOpen) drawShop(ctx, state, rects);
    if (screen === SCREEN_TITLE) drawTitleOverlay(ctx);
    drawToast(ctx, state);
  }

  return { draw, layoutRects };
}
