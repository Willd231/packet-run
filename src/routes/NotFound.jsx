import {Link, isRouteErrorResponse, useRouteError} from 'react-router';

export default function NotFound() {
  return (
    <section className="still">
      <h1>Page not found</h1>
      <Link to="/" className="quiet-link">Go to the home page</Link>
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
      <h1>Something went wrong</h1>
      <p className="subtle">Reload the page to try again.</p>
      <Link to="/" className="quiet-link">Go to the home page</Link>
    </section>
  );
}
