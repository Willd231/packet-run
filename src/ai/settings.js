// Bring-your-own AI key. The key is stored in this browser only and is sent straight from the
// browser to the provider you picked. scoregood's server never sees it.
//
// "Remember on this device" decides where it lives:
//   on  -> localStorage   (survives closing the browser)
//   off -> sessionStorage (gone when the tab closes)
//
//   {provider: 'anthropic'|'openai'|'gemini'|'compat', key, model, baseUrl}
import {useSyncExternalStore} from 'react';

const KEY = 'sg-ai';
const listeners = new Set();
let cache = read();

function read() {
  for (const store of [localStorage, sessionStorage]) {
    try {
      const raw = store.getItem(KEY);
      if (raw) return {...JSON.parse(raw), remember: store === localStorage};
    } catch {}
  }
  return null;
}

export function saveAi(cfg) {
  const {remember, ...rest} = cfg;
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(rest));
  } catch {}
  cache = {...rest, remember: !!remember};
  listeners.forEach(l => l());
}

export function forgetAi() {
  try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch {}
  cache = null;
  listeners.forEach(l => l());
}

// Another tab saved or forgot a key.
window.addEventListener('storage', e => { if (e.key === KEY) { cache = read(); listeners.forEach(l => l()); } });

export const getAi = () => cache;
// Local OpenAI-compatible servers (Ollama, LM Studio) often need no key, only a base URL.
export const aiReady = cfg => !!(cfg?.model && (cfg.provider === 'compat' ? cfg.baseUrl : cfg.key));
export const useAi = () => useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => cache);
