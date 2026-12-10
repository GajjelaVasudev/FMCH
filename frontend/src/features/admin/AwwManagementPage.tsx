import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { parseApiError } from '@/lib/api';
import { adminService } from '@/services/admin.service';
import type { AuthUser } from '@/types';

export function AwwManagementPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [editTarget, setEditTarget] = useState<AuthUser | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [assignedVillages, setAssignedVillages] = useState('');
  const [isActive, setIsActive] = useState(true);

  const awwsQuery = useQuery({
    queryKey: ['admin', 'awws'],
    queryFn: () => adminService.getAllAwws(),
  });

  const performanceQuery = useQuery({
    queryKey: ['admin', 'aww-performance'],
    queryFn: () => adminService.getAwwPerformance(),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editTarget) throw new Error('No AWW selected');
      return adminService.updateAww(editTarget._id, {
        phoneNumber,
        assignedVillages,
        isActive,
      });
    },
    onSuccess: () => {
      showToast('AWW account updated.', 'success');
      setEditTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'awws'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'aww-performance'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (err) => {
      showToast(parseApiError(err).message, 'error');
    },
  });

  const perfByEmail = useMemo(() => {
    const map = new Map<string, { total: number; completed: number }>();
    for (const item of performanceQuery.data?.data ?? []) {
      map.set(item.email, {
        total: item.totalSessions,
        completed: item.completedSessions,
      });
    }
    return map;
  }, [performanceQuery.data]);

  const awws = awwsQuery.data?.awws ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return awws;
    return awws.filter(
      (aww) =>
        aww.username.toLowerCase().includes(q) ||
        aww.email.toLowerCase().includes(q) ||
        (aww.assignedVillages || '').toLowerCase().includes(q)
    );
  }, [awws, search]);

  const openEdit = (aww: AuthUser) => {
    setEditTarget(aww);
    setPhoneNumber(aww.phoneNumber || '');
    setAssignedVillages(aww.assignedVillages || '');
    setIsActive(aww.isActive !== false);
  };

  return (
    <AppShell
      title="AWW Management"
      breadcrumbs={[
        { label: 'Admin Portal', to: '/admin/dashboard' },
        { label: 'AWW Management' },
      ]}
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Anganwadi Workers ({filtered.length})
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Manage AWW operational details, assigned mothers, and account status.
            </p>
          </div>

          <div className="relative">
            <Icon
              name="search"
              size={18}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, village..."
              aria-label="Search AWWs"
              className="pl-8 pr-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="p-gutter-lg">
          {awwsQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : awwsQuery.isError ? (
            <ErrorState
              message={parseApiError(awwsQuery.error).message}
              onRetry={() => void awwsQuery.refetch()}
            />
          ) : awws.length === 0 ? (
            <EmptyState
              icon="group"
              title="No AWWs registered"
              description="Registered AWW accounts will appear in this directory."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon="search_off"
              title="No matching AWWs"
              description="Clear your search to see all AWW accounts."
              actionLabel="Clear search"
              onAction={() => setSearch('')}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-md">
                    <th className="py-3 pr-4">Username</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Assigned Villages</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Mothers</th>
                    <th className="py-3 px-4 text-right">Sessions</th>
                    <th className="py-3 pl-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {filtered.map((aww) => {
                    const perf = perfByEmail.get(aww.email);
                    const active = aww.isActive !== false;
                    return (
                      <tr key={aww._id} className="hover:bg-surface-container-low/60">
                        <td className="py-3 pr-4 font-semibold text-on-surface">{aww.username}</td>
                        <td className="py-3 px-4">{aww.email}</td>
                        <td className="py-3 px-4">{aww.phoneNumber || '—'}</td>
                        <td className="py-3 px-4">{aww.assignedVillages || '—'}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-xs font-label text-label-sm ${
                              active
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-error-container text-on-error-container'
                            }`}
                          >
                            {active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {aww.assignedMotherCount ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {perf?.completed ?? 0} / {perf?.total ?? 0}
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <button
                            type="button"
                            onClick={() => openEdit(aww)}
                            className="px-2.5 py-1 rounded-xs border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-low"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg p-gutter-lg space-y-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Manage AWW — {editTarget.username}
            </h2>

            <div className="space-y-3">
              <div>
                <label className="block font-label text-label-md text-on-surface mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                />
              </div>

              <div>
                <label className="block font-label text-label-md text-on-surface mb-1">
                  Assigned Villages
                </label>
                <input
                  type="text"
                  value={assignedVillages}
                  onChange={(e) => setAssignedVillages(e.target.value)}
                  placeholder="e.g. Rampur, Sitapur"
                  className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                />
              </div>

              <label className="flex items-center gap-2 font-body text-body-md text-on-surface pt-1">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Account is active (uncheck to deactivate without deleting historical records)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate()}
                className="px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md disabled:opacity-50"
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
