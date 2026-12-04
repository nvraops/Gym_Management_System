import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { LazyPage } from '@/components/ui/LazyPage';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage'));
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const MembersPage = lazy(() => import('@/features/members/pages/MembersPage'));
const MemberDetailPage = lazy(() => import('@/features/members/pages/MemberDetailPage'));
const PlansPage = lazy(() => import('@/features/plans/pages/PlansPage'));
const AttendancePage = lazy(() => import('@/features/attendance/pages/AttendancePage'));
const PaymentsPage = lazy(() => import('@/features/payments/pages/PaymentsPage'));
const ReportsPage = lazy(() => import('@/features/reports/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'));

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <LazyPage>
        <LoginPage />
      </LazyPage>
    ),
  },
  {
    path: '/reset-password',
    element: (
      <LazyPage>
        <ResetPasswordPage />
      </LazyPage>
    ),
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: '/',
            element: (
              <LazyPage>
                <DashboardPage />
              </LazyPage>
            ),
          },
          {
            path: '/members',
            element: (
              <LazyPage>
                <MembersPage />
              </LazyPage>
            ),
          },
          {
            path: '/members/:id',
            element: (
              <LazyPage>
                <MemberDetailPage />
              </LazyPage>
            ),
          },
          {
            path: '/plans',
            element: (
              <LazyPage>
                <PlansPage />
              </LazyPage>
            ),
          },
          {
            path: '/attendance',
            element: (
              <LazyPage>
                <AttendancePage />
              </LazyPage>
            ),
          },
          {
            path: '/payments',
            element: (
              <LazyPage>
                <PaymentsPage />
              </LazyPage>
            ),
          },
          {
            path: '/reports',
            element: (
              <LazyPage>
                <ReportsPage />
              </LazyPage>
            ),
          },
          {
            element: <ProtectedRoute requiredRole="admin" />,
            children: [
              {
                path: '/settings',
                element: (
                  <LazyPage>
                    <SettingsPage />
                  </LazyPage>
                ),
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
