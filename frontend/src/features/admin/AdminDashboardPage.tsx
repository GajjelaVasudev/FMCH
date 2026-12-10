import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { parseApiError } from '@/lib/api';
import { capitalize, formatDate } from '@/lib/formatters';
import { adminService } from '@/services/admin.service';

export function AdminDashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => adminService.getDashboardData(),
  });

  const awwsQuery = useQuery({
    queryKey: ['admin', 'awws'],
    queryFn: () => adminService.getAllAwws(),
  });

  const highRiskQuery = useQuery({
    queryKey: ['admin', 'high-risk-mothers'],
    queryFn: () => adminService.getHighRiskMothers(),
  });

  const stats = dashboardQuery.data?.data;
  const totalMothers = stats?.totalMothers ?? 0;

  const pct = (count: number) => {
    if (!totalMothers) return '0.0';
    return ((count / totalMothers) * 100).toFixed(1);
  };

  return (
    <AppShell
      title="Admin Dashboard"
      breadcrumbs={[{ label: 'Admin Portal' }, { label: 'Dashboard' }]}
    >
      {dashboardQuery.isError && (
        <ErrorState
          title="Failed to load dashboard metrics"
          message={parseApiError(dashboardQuery.error).message}
          onRetry={() => void dashboardQuery.refetch()}
        />
      )}

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">Total Mothers</span>
            <span className="w-8 h-8 rounded-sm bg-primary-container text-on-primary-container flex items-center justify-center">
              <Icon name="pregnant_woman" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-on-surface tabular-nums">
            {dashboardQuery.isLoading ? '—' : (stats?.totalMothers ?? 0)}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">Registered in system</p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              High-Risk Mothers
            </span>
            <span className="w-8 h-8 rounded-sm bg-error-container text-on-error-container flex items-center justify-center">
              <Icon name="warning" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-error tabular-nums">
            {dashboardQuery.isLoading ? '—' : (stats?.highRiskMothers ?? 0)}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            {pct(stats?.highRiskMothers ?? 0)}% of total mothers
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Completed Today
            </span>
            <span className="w-8 h-8 rounded-sm bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <Icon name="task_alt" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-on-surface tabular-nums">
            {dashboardQuery.isLoading ? '—' : (stats?.completedSessions ?? 0)}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            Out of {stats?.sessionsToday ?? 0} sessions today
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">Total AWWs</span>
            <span className="w-8 h-8 rounded-sm bg-primary-container text-on-primary-container flex items-center justify-center">
              <Icon name="group" size={18} />
            </span>
          </header>
          <p className="font-display text-display-sm text-on-surface tabular-nums">
            {awwsQuery.isLoading ? '—' : (awwsQuery.data?.count ?? 0)}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">Active AWW accounts</p>
        </article>
      </section>

      {/* Distribution & Today's Session Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
        <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Risk-Level Distribution
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Maternal risk breakdown across {totalMothers} registered mothers
            </p>
          </div>
          {dashboardQuery.isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : (
            <div className="flex flex-col gap-gutter-md">
              <div>
                <div className="flex justify-between text-body-sm mb-1">
                  <span className="font-semibold text-on-surface">Low Risk</span>
                  <span className="font-mono text-mono-sm tabular-nums">
                    {stats?.lowRiskMothers ?? 0} ({pct(stats?.lowRiskMothers ?? 0)}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-surface-container-low rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-success"
                    style={{ width: `${pct(stats?.lowRiskMothers ?? 0)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-body-sm mb-1">
                  <span className="font-semibold text-on-surface">Medium Risk</span>
                  <span className="font-mono text-mono-sm tabular-nums">
                    {stats?.mediumRiskMothers ?? 0} ({pct(stats?.mediumRiskMothers ?? 0)}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-surface-container-low rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-warning"
                    style={{ width: `${pct(stats?.mediumRiskMothers ?? 0)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-body-sm mb-1">
                  <span className="font-semibold text-on-surface">High Risk</span>
                  <span className="font-mono text-mono-sm tabular-nums">
                    {stats?.highRiskMothers ?? 0} ({pct(stats?.highRiskMothers ?? 0)}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-surface-container-low rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-error"
                    style={{ width: `${pct(stats?.highRiskMothers ?? 0)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Today&apos;s Counselling Activity
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Session counts for today across all AWWs
            </p>
          </div>
          {dashboardQuery.isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
                <p className="font-label text-label-md text-on-surface-variant">Sessions Today</p>
                <p className="font-display text-display-sm text-on-surface tabular-nums mt-1">
                  {stats?.sessionsToday ?? 0}
                </p>
              </div>
              <div className="p-gutter-md rounded bg-success-container/50 border border-success/20">
                <p className="font-label text-label-md text-on-success-container">Completed</p>
                <p className="font-display text-display-sm text-success tabular-nums mt-1">
                  {stats?.completedSessions ?? 0}
                </p>
              </div>
              <div className="p-gutter-md rounded bg-warning-container/50 border border-warning/20">
                <p className="font-label text-label-md text-on-warning-container">
                  Pending / Active
                </p>
                <p className="font-display text-display-sm text-warning tabular-nums mt-1">
                  {stats?.pendingSessions ?? 0}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* High-Risk Mothers Preview */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant flex items-center justify-between">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">High-Risk Mothers</h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Mothers currently flagged as high risk
            </p>
          </div>
          <Link
            to="/admin/high-risk-mothers"
            className="font-label text-label-md text-primary hover:underline"
          >
            View all →
          </Link>
        </div>

        <div className="p-gutter-lg">
          {highRiskQuery.isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : highRiskQuery.isError ? (
            <ErrorState
              message={parseApiError(highRiskQuery.error).message}
              onRetry={() => void highRiskQuery.refetch()}
            />
          ) : (highRiskQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              icon="verified"
              title="No high-risk mothers"
              description="There are currently no mothers flagged as high risk."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-md">
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 px-4">Village</th>
                    <th className="py-3 px-4">Trimester</th>
                    <th className="py-3 px-4">Risk Level</th>
                    <th className="py-3 pl-4">Next Counselling</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {(highRiskQuery.data?.data ?? []).slice(0, 5).map((mother) => (
                    <tr key={mother._id}>
                      <td className="py-3 pr-4 font-semibold text-on-surface">{mother.name}</td>
                      <td className="py-3 px-4">{mother.village}</td>
                      <td className="py-3 px-4">{capitalize(mother.trimester)}</td>
                      <td className="py-3 px-4">
                        <RiskBadge level={mother.risklevel} />
                      </td>
                      <td className="py-3 pl-4">{formatDate(mother.nextCounsellingDate)}</td>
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
