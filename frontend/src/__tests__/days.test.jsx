import { countStreak, lastSevenDays, toDayKey } from '../utils/days';

// Turns "how many days ago" into the list that the server sends
const weekWith = (...daysAgo) =>
  daysAgo.map((count) => ({ day: toDayKey(lastSevenDays()[6 - count]), count: 1 }));

describe('days', () => {
  // A fixed clock, so the tests also pass at midnight
  beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 24, 12) }));
  afterEach(() => jest.useRealTimers());

  test('lastSevenDays ends with today', () => {
    const days = lastSevenDays();
    expect(days).toHaveLength(7);
    expect(toDayKey(days[6])).toBe(toDayKey(new Date()));
  });

  test('toDayKey uses the local date', () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  test('countStreak counts the days in a row up to today', () => {
    expect(countStreak(weekWith(0, 1, 2, 4))).toBe(3);
    expect(countStreak(weekWith(0, 1, 2, 3, 4, 5, 6))).toBe(7);
  });

  test('countStreak does not break while today is still empty', () => {
    expect(countStreak(weekWith(1, 2))).toBe(2);
    expect(countStreak(weekWith(2, 3))).toBe(0);
    expect(countStreak([])).toBe(0);
  });
});
