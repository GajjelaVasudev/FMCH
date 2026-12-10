import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/features/auth/AuthContext';

export interface NavItem {
  label: string;
  to: string;
  icon: string;
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface AppShellProps {
  title: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  children: ReactNode;
}

const AWW_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/aww/dashboard', icon: 'dashboard' },
  { label: 'Mothers', to: '/aww/mothers', icon: 'pregnant_woman' },
  { label: 'Counselling', to: '/aww/counselling', icon: 'clinical_notes' },
  { label: 'Follow-ups', to: '/aww/followups', icon: 'event_repeat' },
  { label: 'Profile', to: '/profile', icon: 'person' },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: 'dashboard' },
  { label: 'Mothers', to: '/admin/mothers', icon: 'pregnant_woman' },
  { label: 'High-Risk Mothers', to: '/admin/high-risk-mothers', icon: 'warning' },
  { label: 'Counselling Sessions', to: '/admin/sessions', icon: 'clinical_notes' },
  { label: 'AWW Management', to: '/admin/awws', icon: 'group' },
  { label: 'AWW Performance', to: '/admin/aww-performance', icon: 'bar_chart' },
  { label: 'Profile', to: '/profile', icon: 'person' },
];

export function AppShell({ title, breadcrumbs, actions, children }: Readonly<AppShellProps>) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : AWW_NAV;
  const homePath = isAdmin ? '/admin/dashboard' : '/aww/dashboard';
  const workspaceLabel = isAdmin ? 'Admin Portal' : 'AWW Workspace';
  const initials = (user?.username || 'FM')
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      showToast('Signed out successfully.', 'success');
      navigate('/login', { replace: true });
    } catch {
      showToast('Signed out locally.', 'info');
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
      setLogoutDialogOpen(false);
    }
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label={`${workspaceLabel} primary navigation`} className="flex flex-col gap-1">
      {navItems.map((item) => {
        const isActive =
          location.pathname === item.to ||
          (item.to !== '/profile' &&
            item.to !== homePath &&
            location.pathname.startsWith(`${item.to}/`));

        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            aria-current={isActive ? 'page' : undefined}
            className={`flex items-center gap-gutter-sm px-gutter-sm py-2 rounded-sm font-label text-label-lg transition-colors duration-state-change ${
              isActive
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
            }`}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="bg-surface text-on-surface font-body min-h-screen flex">
      {/* Persistent Desktop Sidebar */}
      <aside className="w-64 bg-surface-container-lowest border-r border-outline-variant min-h-screen flex-shrink-0 hidden lg:flex flex-col justify-between">
        <div className="p-gutter-md flex flex-col gap-gutter-lg">
          <Link to={homePath} className="flex items-center gap-gutter-sm px-gutter-sm py-1">
            <div className="w-9 h-9 rounded-sm bg-primary text-on-primary flex items-center justify-center shrink-0">
              <Icon name="health_and_safety" size={20} />
            </div>
            <div>
              <span className="font-headline text-headline-sm text-on-surface block leading-tight">
                FMCH
              </span>
              <span className="font-label text-label-sm text-on-surface-variant block">
                {workspaceLabel}
              </span>
            </div>
          </Link>
          {renderNavLinks()}
        </div>

        <div className="p-gutter-md border-t border-outline-variant">
          <button
            type="button"
            onClick={() => setLogoutDialogOpen(true)}
            className="w-full flex items-center gap-gutter-sm px-gutter-sm py-2 rounded-sm text-error hover:bg-error-container/40 font-label text-label-lg transition-colors duration-state-change"
          >
            <Icon name="logout" size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-on-surface/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-surface-container-lowest border-r border-outline-variant min-h-screen flex flex-col justify-between p-gutter-md">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between">
                <Link
                  to={homePath}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-gutter-sm"
                >
                  <div className="w-9 h-9 rounded-sm bg-primary text-on-primary flex items-center justify-center shrink-0">
                    <Icon name="health_and_safety" size={20} />
                  </div>
                  <div>
                    <span className="font-headline text-headline-sm text-on-surface block leading-tight">
                      FMCH
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant block">
                      {workspaceLabel}
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-sm text-on-surface-variant hover:bg-surface-container-low"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>
              {renderNavLinks(() => setMobileOpen(false))}
            </div>
            <div className="pt-gutter-md border-t border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setLogoutDialogOpen(true);
                }}
                className="w-full flex items-center gap-gutter-sm px-gutter-sm py-2 rounded-sm text-error hover:bg-error-container/40 font-label text-label-lg"
              >
                <Icon name="logout" size={20} />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-surface-container-lowest border-b border-outline-variant px-gutter-md sm:px-gutter-lg flex items-center justify-between gap-gutter-md sticky top-0 z-20">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-sm text-on-surface-variant hover:bg-surface-container-low"
            >
              <Icon name="menu" size={22} />
            </button>
            <div className="min-w-0">
              {breadcrumbs && breadcrumbs.length > 0 && (
                <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1 text-body-sm text-on-surface-variant">
                  {breadcrumbs.map((crumb, idx) => (
                    <span key={crumb.label} className="inline-flex items-center gap-1">
                      {idx > 0 && <Icon name="chevron_right" size={14} />}
                      {crumb.to ? (
                        <Link to={crumb.to} className="hover:text-primary hover:underline">
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="text-on-surface">{crumb.label}</span>
                      )}
                    </span>
                  ))}
                </nav>
              )}
              <h1 className="font-headline text-headline-md text-on-surface truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            {actions}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 px-2 py-1.5 rounded-sm hover:bg-surface-container-low transition-colors duration-state-change"
              >
                <span className="w-8 h-8 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-label text-label-md">
                  {initials}
                </span>
                <span className="hidden sm:block text-left">
                  <span className="block font-label text-label-md text-on-surface leading-tight">
                    {user?.username || 'User'}
                  </span>
                  <span className="block font-body text-body-sm text-on-surface-variant uppercase leading-tight">
                    {user?.role || 'aww'}
                  </span>
                </span>
                <Icon name="expand_more" size={18} className="text-on-surface-variant" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setProfileMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className="absolute right-0 mt-1.5 w-52 bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg py-1 z-30"
                  >
                    <div className="px-3 py-2 border-b border-outline-variant">
                      <p className="font-label text-label-md text-on-surface truncate">
                        {user?.username}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant truncate">
                        {user?.email}
                      </p>
                    </div>
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 font-body text-body-md text-on-surface hover:bg-surface-container-low"
                    >
                      <Icon name="person" size={18} />
                      Profile &amp; Account
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setLogoutDialogOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 font-body text-body-md text-error hover:bg-error-container/40"
                    >
                      <Icon name="logout" size={18} />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-lg">
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign out of FMCH?"
        description="You will need to sign in again with your credentials to access patient records."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        variant="danger"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}
