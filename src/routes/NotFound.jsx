import {Link, isRouteErrorResponse, useRouteError} from 'react-router';
import Enso from '../components/Enso.jsx';

export default function NotFound({what = 'page'}) {
  return (
    <section className="still">
      <Enso size={64} />
      <h1>Nothing here</h1>
      <p className="subtle">That {what} doesn't exist, or it has moved.</p>
      <Link to="/" className="btn btn-ghost">Back home</Link>
    </section>
  );
}

// Route-level error boundary: shows instead of a blank page if a render throws.
export function RouteError() {
  const err = useRouteError();
  if (isRouteErrorResponse(err) && err.status === 404) return <NotFound />;
  console.error(err);
  return (
    <section className="still">
      <Enso size={64} />
      <h1>Something slipped</h1>
      <p className="subtle">An unexpected error stopped this page. Reloading usually helps.</p>
      <Link to="/" className="btn btn-ghost">Back home</Link>
    </section>
  );
}
