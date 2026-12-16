import {Link, NavLink, Outlet, ScrollRestoration} from 'react-router';
import Enso from './Enso.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import StreakBadge from './StreakBadge.jsx';

const NAV = [
  {to: '/library', label: 'Library'},
  {to: '/settings', label: 'Settings'}
];

export default function Layout() {
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <header className="masthead">
        <Link to="/" className="brand" aria-label="scoregood home">
          <Enso size={30} />
          <span className="wordmark">scoregood</span>
        </Link>
        <nav aria-label="Main">
          <StreakBadge />
          {NAV.map(n => <NavLink key={n.to} to={n.to} className="navlink">{n.label}</NavLink>)}
          <ThemeToggle />
        </nav>
      </header>

      <main id="main" className="page" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="colophon">
        <span>scoregood.net</span>
        <span aria-hidden="true">·</span>
        <span>Study slowly. Remember longer.</span>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
