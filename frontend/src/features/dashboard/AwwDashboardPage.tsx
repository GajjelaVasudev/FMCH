import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useAuth } from '@/features/auth/AuthContext';
import { parseApiError } from '@/lib/api';
import { capitalize, formatDate } from '@/lib/formatters';
import { mothersService } from '@/services/mothers.service';

export function AwwDashboardPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['aww', 'todays-visits'],
    queryFn: () => mothersService.getTodaysVisits(),
  });

  const assignedMothersQuery = useQuery({
    queryKey: ['aww', 'mothers-count'],
    queryFn: () => mothersService.getAssignedMothers({ limit: 1 }),
  });

  const visits = data?.data ?? [];

  const stats = useMemo(() => {
    const highRisk = visits.filter((m) => m.risklevel === 'high').length;
    const mediumRisk = visits.filter((m) => m.risklevel === 'medium').length;
    const followUpCount = visits.filter((m) => m.followUpRequired).length;
    return {
      totalToday: visits.length,
      highRisk,
      mediumRisk,
      followUpCount,
    };
  }, [visits]);

  const filteredVisits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visits.filter((mother) => {
      const matchesRisk = riskFilter === 'all' || mother.risklevel === riskFilter;
      const matchesSearch =
        !q ||
        mother.name.toLowerCase().includes(q) ||
        mother.village.toLowerCase().includes(q);
      return matchesRisk && matchesSearch;
    });
  }, [visits, search, riskFilter]);

  return (
    <AppShell
      title="AWW Dashboard"
      breadcrumbs={[{ label: 'AWW Workspace' }, { label: 'Dashboard' }]}
      actions={
        <Link
          to="/aww/counselling"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors duration-state-change"
        >
          <Icon name="clinical_notes" size={18} />
          <span className="hidden sm:inline">Start Counselling</span>
        </Link>
      }
    >
      {/* Welcome Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-lg text-on-surface">
            Welcome, {user?.username || 'AWW'}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Today&apos;s scheduled maternal care visits and follow-up indicators.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-md hover:bg-surface-container-low disabled:opacity-50"
        >
          <Icon name="refresh" size={16} className={isFetching ? 'animate-spin' : ''} />
          Refresh
        </button>
      </section>

      {/* Summary KPI Cards (backed by today's visits) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Today&apos;s Visits
            </span>
            <span className="w-8 h-8 rounded-sm bg-primary-container text-on-primary-container flex items-center justify-center">
              <Icon name="today" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-on-surface tabular-nums">
            {isLoading ? '—' : stats.totalToday}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            {assignedMothersQuery.data
              ? `Out of ${assignedMothersQuery.data.total} assigned mothers`
              : 'Mothers scheduled for today'}
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              High-Risk Today
            </span>
            <span className="w-8 h-8 rounded-sm bg-error-container text-on-error-container flex items-center justify-center">
              <Icon name="warning" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-error tabular-nums">
            {isLoading ? '—' : stats.highRisk}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            Priority clinical attention
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Medium-Risk Today
            </span>
            <span className="w-8 h-8 rounded-sm bg-warning-container text-on-warning-container flex items-center justify-center">
              <Icon name="monitor_heart" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-warning tabular-nums">
            {isLoading ? '—' : stats.mediumRisk}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            Requires close monitoring
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Follow-Up Required
            </span>
            <span className="w-8 h-8 rounded-sm bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <Icon name="event_repeat" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-secondary tabular-nums">
            {isLoading ? '—' : stats.followUpCount}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            Flagged in today&apos;s visits
          </p>
        </article>
      </section>

      {/* Today's Visits Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-sm text-on-surface">
              Today&apos;s Scheduled Visits
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Mothers assigned to you with counselling scheduled today.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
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
                placeholder="Search name or village..."
                aria-label="Search today's visits"
                className="pl-8 pr-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <select
              value={riskFilter}
              onChange={(e) =>
                setRiskFilter(e.target.value as 'all' | 'high' | 'medium' | 'low')
              }
              aria-label="Filter by risk level"
              className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="all">All Risk Levels</option>
              <option value="high">High Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="low">Low Risk</option>
            </select>
          </div>
        </div>

        <div className="p-gutter-lg">
          {isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : isError ? (
            <ErrorState message={parseApiError(error).message} onRetry={() => void refetch()} />
          ) : visits.length === 0 ? (
            <EmptyState
              icon="event_available"
              title="No visits scheduled for today"
              description="There are no mothers assigned to you with a next counselling date falling today."
            />
          ) : filteredVisits.length === 0 ? (
            <EmptyState
              icon="filter_alt_off"
              title="No matching visits"
              description="Try clearing your search text or changing the risk level filter."
              actionLabel="Reset filters"
              onAction={() => {
                setSearch('');
                setRiskFilter('all');
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-md">
                    <th className="py-3 pr-4">Mother Name</th>
                    <th className="py-3 px-4">Village</th>
                    <th className="py-3 px-4">Age</th>
                    <th className="py-3 px-4">Trimester</th>
                    <th className="py-3 px-4">Risk Level</th>
                    <th className="py-3 px-4">Follow-up</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {filteredVisits.map((mother) => (
                    <tr key={mother._id} className="hover:bg-surface-container-low/60">
                      <td className="py-3 pr-4 font-semibold text-on-surface">{mother.name}</td>
                      <td className="py-3 px-4 text-on-surface-variant">{mother.village}</td>
                      <td className="py-3 px-4 tabular-nums">{mother.age} yrs</td>
                      <td className="py-3 px-4">{capitalize(mother.trimester)}</td>
                      <td className="py-3 px-4">
                        <RiskBadge level={mother.risklevel} />
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-xs font-label text-label-sm ${
                            mother.followUpRequired
                              ? 'bg-warning-container text-on-warning-container'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {mother.followUpRequired
                            ? `Required (${formatDate(mother.nextCounsellingDate)})`
                            : 'Routine'}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/aww/mothers/${mother._id}`}
                            className="px-2.5 py-1 rounded-xs border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-low"
                          >
                            View
                          </Link>
                          <Link
                            to={`/aww/counselling?motherId=${mother._id}`}
                            className="px-2.5 py-1 rounded-xs bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container"
                          >
                            Counsel
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
