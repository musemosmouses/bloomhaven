// Seasons and the calendar: which season a day falls in, how many days are
// left in it, and the colours the renderer tints the garden with.

import { DAYS_PER_SEASON, SEASONS } from './config.js';

/** Season index 0-3 for a 1-based day. */
export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Days left in the current season, counting today. */
export function daysLeftInSeason(day) {
  return DAYS_PER_SEASON - ((day - 1) % DAYS_PER_SEASON);
}

/** The palette for a season index. */
export function seasonPalette(season) {
  return SEASONS[season] ?? SEASONS[0];
}

/** The 4x7 calendar: one row per season, one cell per day, today marked. */
export function calendarGrid(day) {
  const rows = [];
  for (let s = 0; s < 4; s += 1) {
    const cells = [];
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const n = s * DAYS_PER_SEASON + d + 1;
      cells.push({ day: n, season: s, today: n === day, past: n < day });
    }
    rows.push({ season: s, name: SEASONS[s].name, cells });
  }
  return rows;
}

/** Short label for the HUD, e.g. "Day 14/28 · Summer · 1 day left". */
export function dayLabel(day) {
  const season = SEASONS[seasonOf(day)];
  const left = daysLeftInSeason(day);
  return `Day ${day}/28 · ${season.name} · ${left} day${left === 1 ? '' : 's'} left`;
}
