import { useQuery } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { parseApiError } from '@/lib/api';
import { adminService } from '@/services/admin.service';

export function AwwPerformancePage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'aww-performance'],
    queryFn: () => adminService.getAwwPerformance(),
  });

  const rows = data?.data ?? [];

  return (
    <AppShell
      title="AWW Performance Analytics"
      breadcrumbs={[
        { label: 'Admin Portal', to: '/admin/dashboard' },
        { label: 'AWW Performance' },
      ]}
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Session Completion by AWW
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Aggregated counselling metrics ordered by total sessions.
          </p>
        </div>

        <div className="p-gutter-lg">
          {isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : isError ? (
            <ErrorState message={parseApiError(error).message} onRetry={() => void refetch()} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon="bar_chart"
              title="No performance data yet"
              description="Metrics will appear once AWWs create and complete counselling sessions."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-md">
                    <th className="py-3 pr-4">AWW Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Completed</th>
                    <th className="py-3 px-4 text-right">In Progress</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 pl-4 w-48">Completion Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {rows.map((item) => {
                    const rate =
                      item.totalSessions > 0
                        ? Math.round((item.completedSessions / item.totalSessions) * 100)
                        : 0;
                    return (
                      <tr key={item.email} className="hover:bg-surface-container-low/60">
                        <td className="py-3 pr-4 font-semibold text-on-surface">{item.name}</td>
                        <td className="py-3 px-4 text-on-surface-variant">{item.email}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{item.totalSessions}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-success font-semibold">
                          {item.completedSessions}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {item.inProgressSessions}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {item.pendingSessions}
                        </td>
                        <td className="py-3 pl-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2.5 bg-surface-container-low rounded-xs overflow-hidden">
                              <div
                                className="h-full bg-secondary"
                                style={{ width: `${rate}%` }}
                              />
                            </div>
                            <span className="font-mono text-mono-sm tabular-nums w-10 text-right">
                              {rate}%
                            </span>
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
    </AppShell>
  );
}
