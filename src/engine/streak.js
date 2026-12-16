// Classic daily streak: practice on consecutive days and it grows; miss a day and it starts over.
// Days are local calendar days ("2026-12-16"), so the streak follows the learner's own midnight.

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Noon avoids daylight-saving days being 23 or 25 hours long and rounding the wrong way.
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);

// Call once per answered question.
export function markPracticed(g, today = dayKey()) {
  if (g.today.day !== today) g.today = {day: today, n: 0};
  g.today.n++;
  const s = g.streak;
  if (s.day === today) return;
  s.count = s.day && daysBetween(s.day, today) === 1 ? s.count + 1 : 1;
  s.day = today;
  s.best = Math.max(s.best || 0, s.count);
}

// What to show right now. A streak last fed yesterday is still alive (today isn't over yet);
// anything older has already broken, even though it's only reset on the next answer.
export function streakNow(g, today = dayKey()) {
  const s = g.streak;
  if (!s.day) return 0;
  return daysBetween(s.day, today) <= 1 ? s.count : 0;
}

export const practicedToday = (g, today = dayKey()) => g.streak.day === today;
