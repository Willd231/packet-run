import {useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router';
import {loadGoogle, setGuest, signInWithCredential, useAuth} from '../lib/auth.js';
import {useTheme} from '../lib/theme.js';
import Enso from '../components/Enso.jsx';

export default function SignIn() {
  const auth = useAuth();
  const {theme} = useTheme();
  const navigate = useNavigate();
  const slot = useRef(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => { if (auth.user) navigate('/', {replace: true}); }, [auth.user, navigate]);

  // Google draws its own button into the slot. Redraw when the theme or the nonce changes.
  useEffect(() => {
    if (!auth.enabled || !auth.clientId || auth.user) return;
    let live = true;
    loadGoogle().then(gid => {
      if (!live || !slot.current) return;
      gid.initialize({client_id: auth.clientId, nonce: auth.nonce, ux_mode: 'popup', auto_select: false, context: 'signin',
        callback: resp => signInWithCredential(resp.credential)});
      slot.current.replaceChildren();
      gid.renderButton(slot.current, {theme: theme === 'stone' ? 'filled_black' : 'outline', size: 'large', shape: 'rectangular', text: 'signin_with', width: 260});
    }).catch(() => live && setBlocked(true));
    return () => { live = false; };
  }, [auth.enabled, auth.clientId, auth.nonce, auth.user, theme]);

  const guest = () => { setGuest(true); navigate('/'); };

  return (
    <main className="signin">
      <div className="signin-box">
        <Enso size={44} className="signin-mark" />
        <h1>scoregood</h1>
        <p className="subtle">Practice questions for IT certifications and military aptitude tests.</p>

        <div className="signin-google">
          {auth.status === 'loading' ? null
            : auth.enabled ? <div ref={slot} className="gbtn" />
            : <p className="small subtle">Google sign-in isn't set up on this server.</p>}
          {blocked && <p className="small down" role="alert">Couldn't load Google sign-in. An ad blocker may be stopping it.</p>}
          {auth.error && <p className="small down" role="alert">{auth.error}</p>}
        </div>

        <button type="button" className="linkbtn" onClick={guest}>Continue without an account</button>
        <p className="small subtle">Without an account, progress is kept in this browser only.</p>
      </div>
    </main>
  );
}
