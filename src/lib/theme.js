// Theme preference: 'system' | 'paper' | 'stone'. The resolved theme lives on <html data-theme>,
// which the CSS tokens key off. index.html runs the same resolve step before first paint.
import {useCallback, useEffect, useState} from 'react';

const KEY = 'sg-theme';
const PREFS = ['system', 'paper', 'stone'];
const dark = () => matchMedia('(prefers-color-scheme: dark)');

function readPref() {
  try { const p = localStorage.getItem(KEY); return PREFS.includes(p) ? p : 'system'; } catch { return 'system'; }
}
const resolve = pref => (pref === 'system' ? (dark().matches ? 'stone' : 'paper') : pref);
const apply = pref => { document.documentElement.dataset.theme = resolve(pref); };

export function useTheme() {
  const [pref, setPrefState] = useState(readPref);

  // Follow the OS while on 'system', including when it flips at sunset.
  useEffect(() => {
    apply(pref);
    if (pref !== 'system') return;
    const mq = dark();
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [pref]);

  const setPref = useCallback(p => {
    if (!PREFS.includes(p)) return;
    try { localStorage.setItem(KEY, p); } catch {}
    setPrefState(p);
  }, []);

  return {pref, theme: resolve(pref), setPref};
}
