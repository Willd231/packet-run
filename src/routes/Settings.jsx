import {useRef, useState} from 'react';
import {Link} from 'react-router';
import {useTheme} from '../lib/theme.js';
import {setGuest, signOut, useAuth} from '../lib/auth.js';
import {getState, replaceAll, update, useStore} from '../engine/store.js';
import {chime} from '../engine/sound.js';
import {dayKey} from '../engine/streak.js';
import AiSettings from '../ai/AiSettings.jsx';

const THEMES = [
  {value: 'system', label: 'System'},
  {value: 'paper', label: 'Light'},
  {value: 'stone', label: 'Dark'}
];

export default function Settings() {
  const {pref, setPref} = useTheme();
  const auth = useAuth();
  const sound = useStore(s => s.g.sound);
  const file = useRef(null);
  const [msg, setMsg] = useState('');

  const setSound = on => { update(s => { s.g.sound = on; }); if (on) chime('ok'); };

  const download = () => {
    const blob = new Blob([JSON.stringify(getState(), null, 1)], {type: 'application/json'});
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `scoregood-progress-${dayKey()}.json`});
    document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  const restore = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      if (raw?.v !== 1 || typeof raw.t !== 'object') throw new Error('shape');
      setMsg(replaceAll(raw) ? 'Progress restored.' : "Couldn't save that file in this browser.");
    } catch { setMsg("That file isn't a scoregood backup."); }
  };

  return (
    <>
      <header className="page-head">
        <h1>Settings</h1>
      </header>

      <section className="panel" aria-labelledby="acct-h">
        <h2 id="acct-h">Account</h2>
        {auth.user ? (
          <>
            <div className="who">
              {auth.user.picture && <img src={auth.user.picture} alt="" referrerPolicy="no-referrer" width="36" height="36" />}
              <div><strong>{auth.user.name || auth.user.email}</strong><span className="subtle small">{auth.user.email}</span></div>
            </div>
            <p className="subtle small">Progress is still saved in this browser. Syncing it to your account is the next update.</p>
            <div><button type="button" className="btn" onClick={signOut}>Sign out</button></div>
          </>
        ) : (
          <>
            <p className="subtle">Not signed in. Progress is saved in this browser.</p>
            {auth.enabled && <div><Link to="/signin" className="btn" onClick={() => setGuest(false)}>Sign in</Link></div>}
          </>
        )}
      </section>

      <section className="panel" aria-labelledby="ai-h">
        <h2 id="ai-h">AI helper</h2>
        <AiSettings />
      </section>

      <section className="panel" aria-labelledby="look-h">
        <h2 id="look-h">Theme</h2>
        <div className="tabs" role="group" aria-label="Theme">
          {THEMES.map(t => (
            <button key={t.value} type="button" className="tab" aria-pressed={pref === t.value} onClick={() => setPref(t.value)}>{t.label}</button>
          ))}
        </div>
      </section>

      <section className="panel" aria-labelledby="sound-h">
        <h2 id="sound-h">Sound</h2>
        <label className="check">
          <input type="checkbox" checked={sound} onChange={e => setSound(e.target.checked)} />
          Play a tone after each answer
        </label>
      </section>

      <section className="panel" aria-labelledby="data-h">
        <h2 id="data-h">Backup</h2>
        <div className="row-actions">
          <button type="button" className="linkbtn" onClick={download}>Download progress</button>
          <button type="button" className="linkbtn" onClick={() => file.current.click()}>Restore from file</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={restore} />
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
      </section>
    </>
  );
}
