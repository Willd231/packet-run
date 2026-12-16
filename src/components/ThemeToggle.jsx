// Header switch between paper and stone. Picking one here pins it; Settings can set it back to
// "follow my system".
import {useTheme} from '../lib/theme.js';

export default function ThemeToggle() {
  const {theme, setPref} = useTheme();
  const next = theme === 'stone' ? 'paper' : 'stone';
  return (
    <button type="button" className="icon-btn" onClick={() => setPref(next)}
      aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      {theme === 'stone' ? (
        // sun over paper
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
      ) : (
        // crescent over stone
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg>
      )}
    </button>
  );
}
