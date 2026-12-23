import { countStreak } from './days';

const CHEERS = ['One down. Nice.', 'Look at you go.', 'That felt good, right?', 'Tick. Next one?'];

// What the companion says after a to-do is ticked
export const cheerFor = (todosLeft) =>
  todosLeft ? CHEERS[todosLeft % CHEERS.length] : 'All done! You have earned a chai.';

// What it says about the day when nothing else is going on
export function dayMessage(stats, todosLeft) {
  const streak = countStreak(stats.week);
  if (!stats.total) return 'Hi! Click me when you do not know what to write.';
  if (todosLeft > 3) return `${todosLeft} to-dos left. Start with the smallest one.`;
  if (todosLeft)
    return `Only ${todosLeft} to-do${todosLeft === 1 ? '' : 's'} left. You can do this.`;
  if (streak > 1) return `${streak} days in a row. Shall we keep it going?`;
  return 'All caught up. Click me if you want something to write about.';
}
