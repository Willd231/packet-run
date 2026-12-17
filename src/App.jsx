import {createBrowserRouter, RouterProvider} from 'react-router';
import Layout from './components/Layout.jsx';
import Home from './routes/Home.jsx';
import Library from './routes/Library.jsx';
import Topic from './routes/Topic.jsx';
import Settings from './routes/Settings.jsx';
import Study from './routes/Study.jsx';
import SignIn from './routes/SignIn.jsx';
import NotFound, {RouteError} from './routes/NotFound.jsx';
import {useAuth} from './lib/auth.js';

// "/" is the sign-in page until you either sign in or choose to continue without an account.
function Landing() {
  const {status, user, guest} = useAuth();
  if (user || guest) return <Layout><Home /></Layout>;
  if (status === 'loading') return null;
  return <SignIn />;
}

const router = createBrowserRouter([
  {path: '/', element: <Landing />, errorElement: <RouteError />},
  {path: '/signin', element: <SignIn />, errorElement: <RouteError />},
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      {path: '/library', element: <Library />},
      {path: '/topic/:id', element: <Topic />},
      {path: '/topic/:id/study', element: <Study />},
      {path: '/settings', element: <Settings />},
      {path: '*', element: <NotFound />}
    ]
  }
]);

export default function App() {
  return <RouterProvider router={router} />;
}
