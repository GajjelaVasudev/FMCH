import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/features/auth/AuthContext';

export function UnauthorizedPage() {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();

  const code = searchParams.get('code') === '403' || isAuthenticated ? '403' : '401';
  const is403 = code === '403';
  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/aww/dashboard';

  return (
    <div className="bg-surface text-on-surface font-body min-h-screen flex flex-col">
      <main className="flex-1 flex items-center justify-center p-gutter-lg">
        <section className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center ${
              is403
                ? 'bg-error-container text-on-error-container'
                : 'bg-warning-container text-on-warning-container'
            }`}
          >
            <Icon name={is403 ? 'gpp_bad' : 'lock'} size={26} />
          </div>

          <span className="font-mono text-mono-sm px-2.5 py-0.5 rounded-xs bg-surface-container-low text-on-surface-variant border border-outline-variant">
            {is403 ? 'HTTP 403 · ACCESS DENIED' : 'HTTP 401 · UNAUTHORIZED'}
          </span>

          <h1 className="font-headline text-headline-lg text-on-surface">
            {is403 ? 'Access denied for your role' : 'Authentication required'}
          </h1>

          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            {is403
              ? `Your account (${user?.role?.toUpperCase() || 'USER'}) does not have permission to view this workspace.`
              : 'You are not currently signed in or your session token is no longer valid. Sign in with your FMCH account to continue.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-sm">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-sm bg-primary text-on-primary hover:bg-on-primary-container transition-colors duration-state-change font-label text-label-lg"
              >
                Go to {user?.role === 'admin' ? 'Admin' : 'AWW'} Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-sm bg-primary text-on-primary hover:bg-on-primary-container transition-colors duration-state-change font-label text-label-lg"
              >
                Sign In to Continue
              </Link>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
