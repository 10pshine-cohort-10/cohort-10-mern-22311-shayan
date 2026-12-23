import { motion } from 'motion/react';
import { Flame } from 'lucide-react';
import { countStreak, lastSevenDays, toDayKey } from '../utils/days';

export default function WeekCard({ stats }) {
  const countByDay = new Map(stats.week.map((item) => [item.day, item.count]));
  const days = lastSevenDays().map((date) => ({
    key: toDayKey(date),
    name: date.toLocaleDateString('en-GB', { weekday: 'long' }),
    count: countByDay.get(toDayKey(date)) || 0,
  }));
  const most = Math.max(...days.map((day) => day.count), 1);
  const streak = countStreak(stats.week);
  const weekTotal = days.reduce((sum, day) => sum + day.count, 0);

  return (
    <section className="week-card" aria-labelledby="week-title">
      <h2 id="week-title">
        <strong>{weekTotal}</strong> {weekTotal === 1 ? 'note' : 'notes'} started this week
      </h2>
      {streak > 1 && (
        <p className="streak">
          <Flame /> {streak} days in a row
        </p>
      )}
      <ol>
        {days.map((day) => (
          <li key={day.key} title={`${day.name}: ${day.count}`}>
            <span className="visually-hidden">
              {day.name}: {day.count}
            </span>
            <motion.span
              className={day.count ? 'bar' : 'bar zero'}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              style={{ height: `${Math.max((day.count / most) * 100, 7)}%`, originY: 1 }}
            />
            <span aria-hidden="true">{day.name.slice(0, 2)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
