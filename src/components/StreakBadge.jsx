import {useStore} from '../engine/store.js';
import {practicedToday, streakNow} from '../engine/streak.js';

export default function StreakBadge() {
  const g = useStore(s => s.g);
  const n = streakNow(g);
  if (!n) return null;
  const today = practicedToday(g);
  const label = `${n}-day streak${today ? '' : '. Practice today to keep it.'}`;
  return (
    <span className={`streak ${today ? 'fed' : 'hungry'}`} title={label} aria-label={label}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.6 2.3C6.4 1.6 2.8 3.8 2.3 7.4c-.5 3.6 2.2 6.4 5.6 6.4 3.3 0 5.8-2.5 5.8-5.6 0-1.7-.7-3.1-1.8-4.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
      {n}
    </span>
  );
}
