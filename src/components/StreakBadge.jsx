import {useStore} from '../engine/store.js';
import {practicedToday, streakNow} from '../engine/streak.js';

export default function StreakBadge() {
  const g = useStore(s => s.g);
  const n = streakNow(g);
  if (!n) return null;
  const today = practicedToday(g);
  return (
    <span className={`streak ${today ? 'fed' : ''}`} title={today ? `${n}-day streak` : `${n}-day streak. Answer a question today to keep it.`}>
      {n} day{n === 1 ? '' : 's'}
    </span>
  );
}
