import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { AdminAccess } from '@/components/AdminAccess';

const state = vi.hoisted(() => ({ path: '/', user: null as null | { id: string }, roles: [] as { role: string }[], permissions: [] as { permission: string }[], queryError: false }));
vi.mock('@tanstack/react-router', () => ({ useRouterState: ({ select }: { select: (s: unknown) => string }) => select({ location: { pathname: state.path } }) }));
vi.mock('@/integrations/mariadb/client', () => ({ supabase: {
  auth: {
    getUser: async () => ({ data: { user: state.user }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: vi.fn(async () => ({ error: null })),
  },
  from: (table: string) => ({ select: () => ({ eq: async () => ({ data: table === 'user_roles' ? state.roles : state.permissions, error: state.queryError ? new Error('unavailable') : null }) }) }),
} }));

describe('admin access', () => {
  beforeEach(() => { state.path = '/'; state.user = null; state.roles = []; state.permissions = []; state.queryError = false; });
  afterEach(cleanup);
  it('shows login and hides content when there is no session', async () => {
    render(<AdminAccess><div>private content</div></AdminAccess>);
    expect(await screen.findByText('سجّل الدخول بحساب إداري موجود.')).toBeTruthy();
    expect(screen.queryByText('private content')).toBeNull();
  });
  it('denies an authenticated user with no staff role', async () => {
    state.user = { id: 'user' };
    render(<AdminAccess><div>private content</div></AdminAccess>);
    expect(await screen.findByText(/لا يملك دوراً إدارياً/)).toBeTruthy();
    expect(screen.queryByText('private content')).toBeNull();
  });
  it('denies a staff member without the bank permission', async () => {
    state.path = '/banks'; state.user = { id: 'staff' }; state.roles = [{ role: 'staff' }];
    render(<AdminAccess><div>bank content</div></AdminAccess>);
    expect(await screen.findByText('لا تملك صلاحية هذه الصفحة')).toBeTruthy();
    expect(screen.queryByText('bank content')).toBeNull();
  });
  it('allows staff with the bank permission', async () => {
    state.path = '/banks'; state.user = { id: 'staff' }; state.roles = [{ role: 'staff' }]; state.permissions = [{ permission: 'banks' }];
    render(<AdminAccess><div>bank content</div></AdminAccess>);
    expect(await screen.findByText('bank content')).toBeTruthy();
  });
  it('keeps nested product editing restricted to authorized staff', async () => {
    state.path = '/products/new'; state.user = { id: 'staff' }; state.roles = [{ role:'staff' }]; state.permissions=[{permission:'orders'}];
    render(<AdminAccess><div>editor</div></AdminAccess>);
    expect(await screen.findByText('لا تملك صلاحية هذه الصفحة')).toBeTruthy();
    expect(screen.queryByText('editor')).toBeNull();
  });
  it('fails closed if roles cannot be loaded', async () => {
    state.path = '/banks'; state.user = { id: 'staff' }; state.queryError = true;
    render(<AdminAccess><div>bank content</div></AdminAccess>);
    expect(await screen.findByText(/تعذر التحقق من الصلاحيات/)).toBeTruthy();
    expect(screen.queryByText('bank content')).toBeNull();
  });
});
