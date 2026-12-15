import { createBrowserRouter, Navigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { HomePage } from '../features/home/HomePage';
import { CreateGroupPage } from '../features/groups/CreateGroupPage';
import { JoinGroupPage } from '../features/participants/JoinGroupPage';
import { AdminDashboardPage } from '../features/groups/AdminDashboardPage';
import { WishesPage } from '../features/wishes/WishesPage';
import { MyResultPage } from '../features/results/MyResultPage';
import { GroupStatusPage } from '../features/groups/GroupStatusPage';

function wrap(element: React.ReactNode) {
  return <MainLayout>{element}</MainLayout>;
}

export const router = createBrowserRouter([
  { path: '/', element: wrap(<HomePage />) },
  { path: '/create', element: wrap(<CreateGroupPage />) },
  { path: '/join/:inviteToken', element: wrap(<JoinGroupPage />) },
  { path: '/admin', element: wrap(<AdminDashboardPage />) },
  { path: '/my-wishes', element: wrap(<WishesPage />) },
  { path: '/my-result', element: wrap(<MyResultPage />) },
  { path: '/group-status', element: wrap(<GroupStatusPage />) },
  { path: '*', element: <Navigate to="/" replace /> },
]);
