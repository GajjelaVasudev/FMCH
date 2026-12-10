import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/features/auth/AuthContext';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      showToast('Signed out successfully.', 'success');
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  return (
    <AppShell
      title="Profile & Account"
      breadcrumbs={[
        {
          label: user?.role === 'admin' ? 'Admin Portal' : 'AWW Workspace',
          to: user?.role === 'admin' ? '/admin/dashboard' : '/aww/dashboard',
        },
        { label: 'Profile' },
      ]}
    >
      <section className="max-w-2xl bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl space-y-6">
        <div className="flex items-center gap-4 border-b border-outline-variant pb-5">
          <div className="w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center">
            <Icon name="person" size={28} />
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              {user?.username || 'Authenticated User'}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">{user?.email}</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-body-md">
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">Username</dt>
            <dd className="text-on-surface mt-0.5">{user?.username || '—'}</dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">Email</dt>
            <dd className="text-on-surface mt-0.5">{user?.email || '—'}</dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">Role</dt>
            <dd className="mt-0.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-xs bg-primary-container text-on-primary-container font-label text-label-md uppercase">
                {user?.role || '—'}
              </span>
            </dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">Session Security</dt>
            <dd className="text-on-surface mt-0.5">HTTP-only JWT cookie</dd>
          </div>
        </dl>

        <div className="pt-4 border-t border-outline-variant flex justify-end">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-error text-on-error font-label text-label-lg hover:opacity-95"
          >
            <Icon name="logout" size={18} />
            Sign Out
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={logoutOpen}
        title="Sign out of FMCH?"
        description="Your HTTP-only authentication cookie will be cleared."
        confirmLabel="Sign out"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isLoggingOut}
        onConfirm={handleLogout}
        onCancel={() => setLogoutOpen(false)}
      />
    </AppShell>
  );
}
