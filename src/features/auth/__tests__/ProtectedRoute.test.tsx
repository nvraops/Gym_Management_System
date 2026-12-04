import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import * as AuthModule from '@/app/providers/AuthProvider';

function mockAuthState(overrides: Partial<AuthModule.AuthContextValue>) {
  vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
    session: null,
    user: null,
    profile: null,
    loading: false,
    isAdmin: false,
    inactiveNotice: null,
    clearInactiveNotice: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    ...overrides,
  });
}

function renderRoutes(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<div>Dashboard Page</div>} />
        </Route>
        <Route element={<ProtectedRoute requiredRole="admin" />}>
          <Route path="/settings" element={<div>Admin Settings Page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated visitors to /login', () => {
    mockAuthState({ user: null, profile: null });
    renderRoutes('/');
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects inactive accounts to /login', () => {
    mockAuthState({
      user: { id: 'u1' } as User,
      profile: {
        id: 'u1',
        full_name: 'Staff User',
        email: 'staff@gym.in',
        role: 'staff',
        is_active: false,
        created_at: '',
        updated_at: '',
      },
    });
    renderRoutes('/');
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('blocks active staff from admin-only routes', () => {
    mockAuthState({
      user: { id: 'u1' } as User,
      profile: {
        id: 'u1',
        full_name: 'Front Desk',
        email: 'staff@gym.in',
        role: 'staff',
        is_active: true,
        created_at: '',
        updated_at: '',
      },
      isAdmin: false,
    });
    renderRoutes('/settings');
    expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
  });

  it('allows active admin on admin-only routes', () => {
    mockAuthState({
      user: { id: 'u2' } as User,
      profile: {
        id: 'u2',
        full_name: 'Gym Owner',
        email: 'admin@gym.in',
        role: 'admin',
        is_active: true,
        created_at: '',
        updated_at: '',
      },
      isAdmin: true,
    });
    renderRoutes('/settings');
    expect(screen.getByText('Admin Settings Page')).toBeInTheDocument();
  });
});
