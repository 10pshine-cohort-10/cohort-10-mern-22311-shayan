const pad = (number) => String(number).padStart(2, '0');

// toISOString would give the UTC day, which can differ from the user's day
export const toDayKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function lastSevenDays() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + index);
    return date;
  });
}

// Days in a row with a new note, up to 7. Today may still be empty without breaking it.
export function countStreak(week) {
  const daysWithNotes = new Set(week.map((item) => item.day));
  const keys = lastSevenDays().map(toDayKey).reverse(); // today first
  if (!daysWithNotes.has(keys[0])) keys.shift();
  const firstGap = keys.findIndex((key) => !daysWithNotes.has(key));
  return firstGap === -1 ? keys.length : firstGap;
}
