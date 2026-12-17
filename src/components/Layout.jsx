import {Link, NavLink, Outlet, ScrollRestoration} from 'react-router';
import Enso from './Enso.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import StreakBadge from './StreakBadge.jsx';
import {useAuth} from '../lib/auth.js';

export default function Layout({children}) {
  const {user, enabled} = useAuth();
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <header className="masthead">
        <Link to="/" className="brand" aria-label="scoregood home">
          <Enso size={26} />
          <span className="wordmark">scoregood</span>
        </Link>
        <nav aria-label="Main">
          <StreakBadge />
          <NavLink to="/library" className="navlink">Library</NavLink>
          <NavLink to="/settings" className="navlink">Settings</NavLink>
          {user ? (
            <Link to="/settings" className="avatar" title={user.email}>
              {user.picture
                ? <img src={user.picture} alt={`Signed in as ${user.name || user.email}`} referrerPolicy="no-referrer" width="28" height="28" />
                : <span aria-label={`Signed in as ${user.email}`}>{(user.name || user.email)[0].toUpperCase()}</span>}
            </Link>
          ) : enabled ? (
            <NavLink to="/signin" className="navlink">Sign in</NavLink>
          ) : null}
          <ThemeToggle />
        </nav>
      </header>

      <main id="main" className="page" tabIndex={-1}>
        {children ?? <Outlet />}
      </main>

      <footer className="colophon">scoregood.net</footer>
      <ScrollRestoration />
    </div>
  );
}
