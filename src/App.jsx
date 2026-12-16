import {createBrowserRouter, RouterProvider} from 'react-router';
import Layout from './components/Layout.jsx';
import Home from './routes/Home.jsx';
import Library from './routes/Library.jsx';
import Topic from './routes/Topic.jsx';
import Settings from './routes/Settings.jsx';
import Study from './routes/Study.jsx';
import NotFound, {RouteError} from './routes/NotFound.jsx';

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      {path: '/', element: <Home />},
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
