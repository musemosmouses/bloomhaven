// The three festival quests that run across the whole 28-day year. Each one
// reads the world's counters, so progress is always honest.

export const QUEST_DEFS = [
  { id: 'sunflowers', text: 'Grow 6 Sunflowers before Day 14', target: 6 },
  { id: 'pumpkins', text: 'Harvest 10 Pumpkins', target: 10 },
  { id: 'coins', text: 'Collect 500 coins', target: 500 },
];

export function createQuests() {
  return QUEST_DEFS.map((q) => ({ id: q.id, text: q.text, target: q.target, progress: 0, done: false }));
}

/** Recompute every quest's progress from the world's counters. */
export function updateQuests(state) {
  for (const quest of state.quests) {
    if (quest.id === 'sunflowers') quest.progress = Math.min(quest.target, state.sunflowersGrown);
    else if (quest.id === 'pumpkins') quest.progress = Math.min(quest.target, state.pumpkinsHarvested);
    else if (quest.id === 'coins') quest.progress = Math.min(quest.target, state.peakCoins);
    quest.done = quest.progress >= quest.target;
  }
}
