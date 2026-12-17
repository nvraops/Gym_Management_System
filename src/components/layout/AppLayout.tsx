import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { BrandMark } from '@/components/ui/BrandMark';
import { StatusBadge } from '@/components/ui/Badge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { MemberAvatar } from '@/features/members/components/MemberAvatar';
import { formatDate, formatTime, getISTTodayISO } from '@/lib/formatters';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type MemberSearchHit = Pick<
  Database['public']['Views']['v_members']['Row'],
  'id' | 'full_name' | 'member_code' | 'phone' | 'membership_status' | 'photo_path'
>;

const SIDEBAR_STORAGE_KEY = 'gym_sidebar_collapsed';

export function AppLayout() {
  const { profile, user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<MemberSearchHit[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleSlashShortcut = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleSlashShortcut);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleSlashShortcut);
    };
  }, []);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      const safe = trimmed.replace(/[%_,()]/g, '');
      const { data } = await supabase
        .from('v_members')
        .select('id, full_name, member_code, phone, membership_status, photo_path')
        .is('archived_at', null)
        .or(`full_name.ilike.%${safe}%,phone.ilike.%${safe}%,member_code.ilike.%${safe}%`)
        .limit(6);

      setSearchResults(data ?? []);
      setSearchOpen(true);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const deskItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/members', label: 'Members', icon: Users },
    { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/payments', label: 'Payments', icon: CreditCard },
  ];

  const managementItems = [
    { to: '/plans', label: 'Plans', icon: Tag },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    ...(isAdmin ? [{ to: '/settings', label: 'Staff & Access', icon: Settings }] : []),
  ];

  const handleSearchSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    void navigate(`/members?q=${encodeURIComponent(trimmed)}`);
  };

  const renderNavLink = (item: {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
  }) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => setMobileOpen(false)}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          `group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
            isActive
              ? 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(24,23,21,0.04)]'
              : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          } ${collapsed ? 'lg:justify-center lg:px-2' : ''}`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && !collapsed && (
              <span
                className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-r bg-[var(--accent)]"
                aria-hidden="true"
              />
            )}
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
              }`}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className="no-print flex min-h-screen text-[var(--text-primary)]">
      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className={`no-print fixed inset-y-0 left-0 z-50 flex h-screen shrink-0 flex-col overflow-hidden border-r border-[var(--border-hairline)] bg-[var(--bg-rail)] backdrop-blur-md transition-all duration-200 lg:sticky lg:top-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-16' : 'w-60'}`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-3.5">
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <BrandMark className="h-8 w-8 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-wider text-[var(--text-primary)]">
                  ULTRON GYM
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">Gym Desk Ledger</p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-hidden px-2.5 py-4">
          <div>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
                Front Desk
              </p>
            )}
            <div className="space-y-0.5">{deskItems.map(renderNavLink)}</div>
          </div>

          <div>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
                Management
              </p>
            )}
            <div className="space-y-0.5">{managementItems.map(renderNavLink)}</div>
          </div>
        </nav>

        {!collapsed && profile && (
          <div className="border-t border-[var(--border-hairline)] p-3">
            <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <UserAvatar fullName={profile.full_name} role={profile.role} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {profile.full_name}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">{user?.email}</p>
                </div>
              </div>
              <StatusBadge status={profile.role} />
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[#022026]/85 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div ref={searchBoxRef} className="relative w-full max-w-md">
              <form onSubmit={handleSearchSubmit} role="search">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                  placeholder="Find member by name, phone, or GYM-code..."
                  aria-label="Global member search"
                  className="h-8 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] pr-8 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--border-strong)] focus:bg-[var(--bg-surface)] focus:outline-2 focus:outline-[var(--accent)]/20"
                />
                {!searchTerm && (
                  <kbd
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono-code text-[10px] text-[var(--text-muted)] sm:inline-block"
                  >
                    /
                  </kbd>
                )}
              </form>

              {searchOpen && (
                <div className="animate-scale-in absolute right-0 left-0 z-40 mt-1.5 overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[#032429] shadow-xl">
                  {searchResults.length === 0 ? (
                    <p className="px-3.5 py-3 text-xs text-[var(--text-muted)]">
                      No matching active members found.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)]">
                      {searchResults.map((hit) => (
                        <li key={hit.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchTerm('');
                              void navigate(`/members/${hit.id}`);
                            }}
                            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-[var(--bg-hover)]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <MemberAvatar
                                fullName={hit.full_name}
                                photoPath={hit.photo_path}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                                  {hit.full_name}
                                </p>
                                <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                                  {hit.member_code} · {hit.phone}
                                </p>
                              </div>
                            </div>
                            <StatusBadge status={hit.membership_status} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 border-r border-[var(--border-hairline)] pr-3 text-xs text-[var(--text-muted)] md:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                Live
              </span>
              <span className="font-mono-code tabular-nums">
                {formatDate(getISTTodayISO())} · {formatTime(now)} IST
              </span>
            </div>

            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <UserAvatar
                  fullName={profile?.full_name || 'User'}
                  role={profile?.role}
                  size="xs"
                />
                <span className="hidden max-w-28 truncate sm:inline">{profile?.full_name}</span>
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="animate-scale-in absolute right-0 z-40 mt-1.5 w-60 rounded-lg border border-[var(--border-strong)] bg-[#032429] p-1.5 shadow-xl"
                >
                  <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] px-2.5 py-2">
                    <UserAvatar
                      fullName={profile?.full_name || 'User'}
                      role={profile?.role}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {profile?.full_name}
                        </p>
                        {profile && <StatusBadge status={profile.role} />}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {user?.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void signOut()}
                    className="mt-1 flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-[#B42318] hover:bg-[#FEF3F2] dark:text-[#FDA29B] dark:hover:bg-[#450A0A]/50"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-3.5 sm:p-5 lg:p-6">
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
