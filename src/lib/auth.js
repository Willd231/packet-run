// Google sign-in, talking to api/auth.js (the same endpoint the old app used).
// The browser never holds the session: the server checks Google's ID token and sets an HttpOnly cookie.
//
//   status: 'loading' | 'ready'
//   enabled: is sign-in configured on this server (false under `vite` dev, which has no /api)
//   user: {email, name, picture} | null
//   guest: chose "Continue without an account" on this browser
import {useSyncExternalStore} from 'react';

const GUEST_KEY = 'sg-guest';
let state = {status: 'loading', enabled: false, clientId: null, nonce: null, user: null, guest: readGuest(), error: ''};
const listeners = new Set();
const set = patch => { state = {...state, ...patch}; listeners.forEach(l => l()); };

function readGuest() { try { return localStorage.getItem(GUEST_KEY) === '1'; } catch { return false; } }

export const useAuth = () => useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => state);
export const getAuth = () => state;

// GET also hands out a one-time nonce (in a cookie and in the reply) that Google must echo back,
// so a token captured elsewhere can't be replayed here.
export async function refreshAuth() {
  try {
    const r = await fetch('/api/auth', {headers: {accept: 'application/json'}, credentials: 'same-origin'});
    const json = r.ok && (r.headers.get('content-type') || '').includes('json') ? await r.json() : {enabled: false};
    set({status: 'ready', enabled: !!json.enabled, clientId: json.clientId || null, nonce: json.nonce || null, user: json.user || null});
  } catch {
    set({status: 'ready', enabled: false});
  }
}

export async function signInWithCredential(credential) {
  set({error: ''});
  try {
    const r = await fetch('/api/auth', {method: 'POST', headers: {'content-type': 'application/json'}, credentials: 'same-origin', body: JSON.stringify({credential})});
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(json.error || `HTTP ${r.status}`);
    set({user: json.user});
    return true;
  } catch (err) {
    set({error: "Sign-in didn't go through. Try again."});
    console.error(err);
    await refreshAuth();   // the nonce was used up; fetch a fresh one for the retry
    return false;
  }
}

export async function signOut() {
  try { await fetch('/api/auth', {method: 'DELETE', credentials: 'same-origin'}); } catch {}
  set({user: null});
  refreshAuth();
}

export function setGuest(on) {
  try { on ? localStorage.setItem(GUEST_KEY, '1') : localStorage.removeItem(GUEST_KEY); } catch {}
  set({guest: on});
}

let gsi = null;
export function loadGoogle() {
  gsi ||= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const s = Object.assign(document.createElement('script'), {src: 'https://accounts.google.com/gsi/client', async: true});
    s.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('no gsi')));
    s.onerror = () => { gsi = null; reject(new Error('gsi blocked')); };
    document.head.append(s);
  });
  return gsi;
}

refreshAuth();
