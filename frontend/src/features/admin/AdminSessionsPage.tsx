import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { parseApiError } from '@/lib/api';
import { formatDate, formatDateTime, parseRecommendations } from '@/lib/formatters';
import { adminService } from '@/services/admin.service';
import type { RiskLevel, SessionStatus } from '@/types';

export function AdminSessionsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | SessionStatus>('');
  const [riskFilter, setRiskFilter] = useState<'' | RiskLevel>('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'sessions', { search, statusFilter, riskFilter, page }],
    queryFn: () =>
      adminService.getSessions({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        risklevel: riskFilter || undefined,
        page,
        limit: 15,
      }),
  });

  const sessions = data?.data ?? [];
  const total = data?.total ?? sessions.length;
  const totalPages = data?.totalPages ?? 1;

  return (
    <AppShell
      title="Counselling Sessions"
      breadcrumbs={[
        { label: 'Admin Portal', to: '/admin/dashboard' },
        { label: 'Counselling Sessions' },
      ]}
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              All Counselling Sessions ({total})
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Audit session status, dates, mother risk level, and AI recommendations.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Icon
                name="search"
                size={18}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search mother, village, AWW..."
                aria-label="Search counselling sessions"
                className="pl-8 pr-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as '' | SessionStatus);
                setPage(1);
              }}
              aria-label="Filter by session status"
              className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="in_progress">In Progress</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value as '' | RiskLevel);
                setPage(1);
              }}
              aria-label="Filter by risk level"
              className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">All Risks</option>
              <option value="high">High Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="low">Low Risk</option>
            </select>
          </div>
        </div>

        <div className="p-gutter-lg space-y-4">
          {isLoading ? (
            <LoadingSkeleton rows={5} />
          ) : isError ? (
            <ErrorState message={parseApiError(error).message} onRetry={() => void refetch()} />
          ) : sessions.length === 0 ? (
            <EmptyState
              icon="clinical_notes"
              title="No matching counselling sessions"
              description="Adjust your search or filters to view recorded sessions."
              actionLabel={search || statusFilter || riskFilter ? 'Reset filters' : undefined}
              onAction={() => {
                setSearch('');
                setStatusFilter('');
                setRiskFilter('');
                setPage(1);
              }}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-md">
                      <th className="py-3 pr-4">Mother</th>
                      <th className="py-3 px-4">Village</th>
                      <th className="py-3 px-4">AWW</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Risk</th>
                      <th className="py-3 px-4">Counselling Date</th>
                      <th className="py-3 pl-4">Recommendations / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body text-body-md">
                    {sessions.map((session) => {
                      const mother = typeof session.motherId === 'object' ? session.motherId : null;
                      const aww = typeof session.awwId === 'object' ? session.awwId : null;
                      const recs = parseRecommendations(session.recommendations);
                      return (
                        <tr key={session._id} className="align-top hover:bg-surface-container-low/60">
                          <td className="py-3 pr-4 font-semibold text-on-surface">
                            {mother?.name || 'Unknown'}
                          </td>
                          <td className="py-3 px-4">{mother?.village || '—'}</td>
                          <td className="py-3 px-4">{aww?.username || aww?.email || '—'}</td>
                          <td className="py-3 px-4">
                            <StatusBadge status={session.status} />
                          </td>
                          <td className="py-3 px-4">
                            <RiskBadge level={mother?.risklevel} />
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div>{formatDate(session.counsellingDate)}</div>
                            {session.completedAt && (
                              <div className="text-body-sm text-on-surface-variant">
                                Done: {formatDateTime(session.completedAt)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pl-4 max-w-xs">
                            {recs.length > 0 ? (
                              <p className="text-body-sm text-on-surface line-clamp-2">
                                {recs.join(' · ')}
                              </p>
                            ) : (
                              <span className="text-body-sm text-on-surface-variant">
                                {session.notes || '—'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      className="px-3 py-1 rounded-xs border border-outline-variant font-label text-label-sm disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-3 py-1 rounded-xs border border-outline-variant font-label text-label-sm disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </AppShell>
  );
}
