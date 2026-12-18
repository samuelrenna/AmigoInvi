import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { RequireAuth } from '../lib/auth';
import { HomePage } from '../features/home/HomePage';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { DashboardPage } from '../features/groups/DashboardPage';
import { CreateGroupPage } from '../features/groups/CreateGroupPage';
import { GroupPage } from '../features/groups/GroupPage';
import { GroupStatusPage } from '../features/groups/GroupStatusPage';
import { JoinGroupPage } from '../features/participants/JoinGroupPage';

function page(element: ReactNode, { auth = false } = {}) {
  return <MainLayout>{auth ? <RequireAuth>{element}</RequireAuth> : element}</MainLayout>;
}

export const router = createBrowserRouter([
  { path: '/', element: page(<HomePage />) },
  { path: '/login', element: page(<LoginPage />) },
  { path: '/register', element: page(<RegisterPage />) },
  { path: '/join/:inviteToken', element: page(<JoinGroupPage />) },
  { path: '/group-status', element: page(<GroupStatusPage />) },
  { path: '/dashboard', element: page(<DashboardPage />, { auth: true }) },
  { path: '/create', element: page(<CreateGroupPage />, { auth: true }) },
  { path: '/groups/:groupId', element: page(<GroupPage />, { auth: true }) },
  // Rutas de la versión sin cuentas
  { path: '/admin', element: <Navigate to="/dashboard" replace /> },
  { path: '/my-wishes', element: <Navigate to="/dashboard" replace /> },
  { path: '/my-result', element: <Navigate to="/dashboard" replace /> },
  { path: '*', element: <Navigate to="/" replace /> },
]);
