import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { parseApiError } from '@/lib/api';
import { formatDate } from '@/lib/formatters';
import { mothersService } from '@/services/mothers.service';
import type { FollowUpItem } from '@/types';

type StatusTab = 'all' | 'overdue' | 'due_today' | 'upcoming';

const STATUS_BADGE_MAP: Record<string, { label: string; className: string }> = {
  overdue: {
    label: 'Overdue',
    className: 'bg-error-container text-on-error-container',
  },
  due_today: {
    label: 'Due Today',
    className: 'bg-warning-container text-on-warning-container',
  },
  upcoming: {
    label: 'Upcoming',
    className: 'bg-secondary-container text-on-secondary-container',
  },
};

export function FollowupsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [search, setSearch] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState<FollowUpItem | null>(null);
  const [nextDate, setNextDate] = useState('');
  const [keepFollowUpRequired, setKeepFollowUpRequired] = useState(true);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['aww', 'follow-ups', { statusTab, search }],
    queryFn: () =>
      mothersService.getFollowUps({
        status: statusTab,
        search: search.trim() || undefined,
      }),
  });

  const updateFollowUpMutation = useMutation({
    mutationFn: () => {
      if (!rescheduleTarget) throw new Error('No mother selected');
      return mothersService.updateMother(rescheduleTarget._id, {
        nextCounsellingDate: nextDate
          ? new Date(`${nextDate}T09:00:00`).toISOString()
          : null,
        followUpRequired: keepFollowUpRequired,
      });
    },
    onSuccess: () => {
      showToast('Follow-up schedule updated.', 'success');
      setRescheduleTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['aww', 'follow-ups'] });
      void queryClient.invalidateQueries({ queryKey: ['aww', 'todays-visits'] });
    },
    onError: (err) => {
      showToast(parseApiError(err).message, 'error');
    },
  });

  const followUps = data?.data ?? [];

  const openReschedule = (item: FollowUpItem) => {
    setRescheduleTarget(item);
    setNextDate(
      item.nextCounsellingDate
        ? new Date(item.nextCounsellingDate).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10)
    );
    setKeepFollowUpRequired(item.followUpRequired);
  };

  return (
    <AppShell
      title="Follow-ups Management"
      breadcrumbs={[
        { label: 'AWW Workspace', to: '/aww/dashboard' },
        { label: 'Follow-ups' },
      ]}
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Follow-up status filter">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'overdue', label: 'Overdue' },
                { key: 'due_today', label: 'Due Today' },
                { key: 'upcoming', label: 'Upcoming' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusTab === tab.key}
                onClick={() => setStatusTab(tab.key)}
                className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors duration-state-change ${
                  statusTab === tab.key
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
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
              placeholder="Search mother or village..."
              aria-label="Search follow-ups"
              className="pl-8 pr-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="p-gutter-lg">
          {isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : isError ? (
            <ErrorState message={parseApiError(error).message} onRetry={() => void refetch()} />
          ) : followUps.length === 0 ? (
            <EmptyState
              icon="event_available"
              title="No follow-ups in this category"
              description="No assigned mothers match the selected follow-up status or search."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-md">
                    <th className="py-3 pr-4">Mother</th>
                    <th className="py-3 px-4">Village</th>
                    <th className="py-3 px-4">Risk Level</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Scheduled Date</th>
                    <th className="py-3 px-4">Last Session</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {followUps.map((item) => {
                    const badge = STATUS_BADGE_MAP[item.followUpStatus] || STATUS_BADGE_MAP.upcoming;
                    return (
                      <tr key={item._id} className="hover:bg-surface-container-low/60">
                        <td className="py-3 pr-4">
                          <Link
                            to={`/aww/mothers/${item._id}`}
                            className="font-semibold text-primary hover:underline"
                          >
                            {item.name}
                          </Link>
                          {item.urgency === 'urgent' && (
                            <span className="ml-2 px-1.5 py-0.5 rounded-xs bg-error-container text-on-error-container font-label text-[11px]">
                              Urgent
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">{item.village}</td>
                        <td className="py-3 px-4">
                          <RiskBadge level={item.risklevel} />
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-xs font-label text-label-sm ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4">{formatDate(item.nextCounsellingDate)}</td>
                        <td className="py-3 px-4 text-on-surface-variant">
                          {item.lastSessionDate ? formatDate(item.lastSessionDate) : 'None yet'}
                        </td>
                        <td className="py-3 pl-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openReschedule(item)}
                              className="px-2.5 py-1 rounded-xs border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-low"
                            >
                              Reschedule
                            </button>
                            <Link
                              to={`/aww/counselling?motherId=${item._id}`}
                              className="px-2.5 py-1 rounded-xs bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container"
                            >
                              Start Session
                            </Link>
                          </div>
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

      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg p-gutter-lg space-y-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Update Follow-up — {rescheduleTarget.name}
            </h2>

            <div className="space-y-3">
              <div>
                <label className="block font-label text-label-md text-on-surface mb-1">
                  Next Counselling Date
                </label>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                />
              </div>

              <label className="flex items-center gap-2 font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={keepFollowUpRequired}
                  onChange={(e) => setKeepFollowUpRequired(e.target.checked)}
                />
                Mark follow-up as required
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updateFollowUpMutation.isPending}
                onClick={() => updateFollowUpMutation.mutate()}
                className="px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md disabled:opacity-50"
              >
                {updateFollowUpMutation.isPending ? 'Saving...' : 'Save Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
