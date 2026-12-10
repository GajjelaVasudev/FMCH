import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { parseApiError } from '@/lib/api';
import { capitalize, formatDate } from '@/lib/formatters';
import { adminService } from '@/services/admin.service';
import type { RiskLevel, Trimester } from '@/types';

export function AdminMothersPage() {
  const location = useLocation();
  const isHighRiskRoute = location.pathname.includes('high-risk');

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'' | RiskLevel>('');
  const [trimesterFilter, setTrimesterFilter] = useState<'' | Trimester>('');
  const [awwFilter, setAwwFilter] = useState('');
  const [page, setPage] = useState(1);

  const awwsQuery = useQuery({
    queryKey: ['admin', 'awws'],
    queryFn: () => adminService.getAllAwws(),
    enabled: !isHighRiskRoute,
  });

  const allMothersQuery = useQuery({
    queryKey: [
      'admin',
      'mothers',
      { search, riskFilter, trimesterFilter, awwFilter, page },
    ],
    queryFn: () =>
      adminService.getAllMothers({
        search: search.trim() || undefined,
        risklevel: riskFilter || undefined,
        trimester: trimesterFilter || undefined,
        awwId: awwFilter || undefined,
        page,
        limit: 15,
      }),
    enabled: !isHighRiskRoute,
  });

  const highRiskQuery = useQuery({
    queryKey: ['admin', 'high-risk-mothers'],
    queryFn: () => adminService.getHighRiskMothers(),
    enabled: isHighRiskRoute,
  });

  const isLoading = isHighRiskRoute ? highRiskQuery.isLoading : allMothersQuery.isLoading;
  const isError = isHighRiskRoute ? highRiskQuery.isError : allMothersQuery.isError;
  const error = isHighRiskRoute ? highRiskQuery.error : allMothersQuery.error;
  const refetch = isHighRiskRoute ? highRiskQuery.refetch : allMothersQuery.refetch;

  const rawMothers = isHighRiskRoute
    ? (highRiskQuery.data?.data ?? []).filter((m) => {
        const q = search.trim().toLowerCase();
        const matchesTri = !trimesterFilter || m.trimester === trimesterFilter;
        const matchesSearch =
          !q || m.name.toLowerCase().includes(q) || m.village.toLowerCase().includes(q);
        return matchesTri && matchesSearch;
      })
    : (allMothersQuery.data?.data ?? []);

  const total = isHighRiskRoute ? rawMothers.length : (allMothersQuery.data?.total ?? 0);
  const totalPages = isHighRiskRoute ? 1 : (allMothersQuery.data?.totalPages ?? 1);

  return (
    <AppShell
      title={isHighRiskRoute ? 'High-Risk Mothers' : 'All Mothers Directory'}
      breadcrumbs={[
        { label: 'Admin Portal', to: '/admin/dashboard' },
        { label: isHighRiskRoute ? 'High-Risk Mothers' : 'Mothers' },
      ]}
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              {isHighRiskRoute ? 'High-Risk Mothers' : 'Registered Mothers'} ({total})
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {isHighRiskRoute
                ? 'Mothers requiring priority clinical review and follow-up.'
                : 'Complete directory across all risk levels, trimesters, and AWWs.'}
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
                placeholder="Search name or village..."
                aria-label="Search mothers"
                className="pl-8 pr-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            {!isHighRiskRoute && (
              <>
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

                <select
                  value={awwFilter}
                  onChange={(e) => {
                    setAwwFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by AWW"
                  className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="">All AWWs</option>
                  {(awwsQuery.data?.awws ?? []).map((aww) => (
                    <option key={aww._id} value={aww._id}>
                      {aww.username}
                    </option>
                  ))}
                </select>
              </>
            )}

            <select
              value={trimesterFilter}
              onChange={(e) => {
                setTrimesterFilter(e.target.value as '' | Trimester);
                setPage(1);
              }}
              aria-label="Filter by trimester"
              className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">All Trimesters</option>
              <option value="first">First Trimester</option>
              <option value="second">Second Trimester</option>
              <option value="third">Third Trimester</option>
            </select>
          </div>
        </div>

        <div className="p-gutter-lg space-y-4">
          {isLoading ? (
            <LoadingSkeleton rows={5} />
          ) : isError ? (
            <ErrorState message={parseApiError(error).message} onRetry={() => void refetch()} />
          ) : rawMothers.length === 0 ? (
            <EmptyState
              icon="search_off"
              title="No matching mothers found"
              description="Try clearing your search or filter selections."
              actionLabel="Reset filters"
              onAction={() => {
                setSearch('');
                setRiskFilter('');
                setTrimesterFilter('');
                setAwwFilter('');
                setPage(1);
              }}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-md">
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 px-4">Age</th>
                      <th className="py-3 px-4">Village</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Trimester</th>
                      <th className="py-3 px-4">Assigned AWW</th>
                      <th className="py-3 px-4">Risk Level</th>
                      <th className="py-3 pl-4">Next Counselling</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body text-body-md">
                    {rawMothers.map((mother) => {
                      const aww =
                        typeof mother.assignedAWW === 'object' && mother.assignedAWW !== null
                          ? mother.assignedAWW
                          : null;
                      return (
                        <tr key={mother._id} className="hover:bg-surface-container-low/60">
                          <td className="py-3 pr-4 font-semibold text-on-surface">{mother.name}</td>
                          <td className="py-3 px-4 tabular-nums">{mother.age}</td>
                          <td className="py-3 px-4">{mother.village}</td>
                          <td className="py-3 px-4">{capitalize(mother.pregnancyStatus)}</td>
                          <td className="py-3 px-4">{capitalize(mother.trimester)}</td>
                          <td className="py-3 px-4">
                            {aww ? aww.username || aww.name || aww.email : 'Unassigned'}
                          </td>
                          <td className="py-3 px-4">
                            <RiskBadge level={mother.risklevel} />
                          </td>
                          <td className="py-3 pl-4">{formatDate(mother.nextCounsellingDate)}</td>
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
