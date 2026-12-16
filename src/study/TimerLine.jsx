import {useEffect, useRef, useState} from 'react';

// Timed mode's clock: a thin line that quietly shrinks. The shrinking is a CSS animation, so the
// page doesn't re-render ten times a second. Hiding the tab pauses it; onResume shifts the start
// time by however long the tab was away, so nobody loses time to a phone call.
export default function TimerLine({started, limit, onTimeUp, onResume}) {
  const [paused, setPaused] = useState(document.hidden);
  const timeUp = useRef(onTimeUp), resume = useRef(onResume);
  timeUp.current = onTimeUp;
  resume.current = onResume;

  useEffect(() => {
    let timer = 0, hiddenAt = document.hidden ? Date.now() : 0;   // opened in a background tab: start paused
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => timeUp.current(), Math.max(0, started + limit * 1000 - Date.now()));
    };
    const onVis = () => {
      if (document.hidden) { hiddenAt = Date.now(); clearTimeout(timer); setPaused(true); }
      else if (hiddenAt) { const away = Date.now() - hiddenAt; hiddenAt = 0; setPaused(false); resume.current(away); }
    };
    if (!document.hidden) arm();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); };
  }, [started, limit]);

  const elapsed = Math.max(0, (Date.now() - started) / 1000);
  return (
    <div className="timerline" role="timer" aria-label={`${limit} seconds for this question`}>
      <i key={started} style={{animationDuration: `${limit}s`, animationDelay: `-${elapsed}s`, animationPlayState: paused ? 'paused' : 'running'}} />
    </div>
  );
}
