import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { parseApiError } from '@/lib/api';
import { capitalize, formatDate } from '@/lib/formatters';
import { mothersService } from '@/services/mothers.service';
import type { RiskLevel, Trimester } from '@/types';

const createMotherSchema = z.object({
  name: z.string().trim().min(1, 'Mother name is required'),
  age: z.coerce
    .number({ invalid_type_error: 'Age must be a number' })
    .min(12, 'Age must be at least 12')
    .max(65, 'Age must be 65 or less'),
  village: z.string().trim().min(1, 'Village is required'),
  phoneNumber: z.string().trim().optional(),
  pregnancyStatus: z.enum(['pregnant', 'postpartum', 'not-pregnant']),
  trimester: z.enum(['first', 'second', 'third']),
  nextCounsellingDate: z.string().optional(),
  followUpRequired: z.boolean().optional(),
});

type CreateMotherForm = z.infer<typeof createMotherSchema>;

export function MothersListPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'' | RiskLevel>('');
  const [trimesterFilter, setTrimesterFilter] = useState<'' | Trimester>('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['aww', 'mothers', { search, riskFilter, trimesterFilter, page }],
    queryFn: () =>
      mothersService.getAssignedMothers({
        search: search.trim() || undefined,
        risklevel: riskFilter || undefined,
        trimester: trimesterFilter || undefined,
        page,
        limit: 15,
      }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateMotherForm>({
    resolver: zodResolver(createMotherSchema),
    defaultValues: {
      name: '',
      age: 24,
      village: '',
      phoneNumber: '',
      pregnancyStatus: 'pregnant',
      trimester: 'first',
      nextCounsellingDate: '',
      followUpRequired: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateMotherForm) =>
      mothersService.createMother({
        ...values,
        nextCounsellingDate: values.nextCounsellingDate
          ? new Date(`${values.nextCounsellingDate}T09:00:00`).toISOString()
          : null,
      }),
    onSuccess: () => {
      showToast('Mother registered successfully.', 'success');
      setCreateOpen(false);
      reset();
      void queryClient.invalidateQueries({ queryKey: ['aww', 'mothers'] });
      void queryClient.invalidateQueries({ queryKey: ['aww', 'todays-visits'] });
      void queryClient.invalidateQueries({ queryKey: ['aww', 'mothers-count'] });
    },
    onError: (err) => {
      showToast(parseApiError(err).message, 'error');
    },
  });

  const mothers = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <AppShell
      title="Assigned Mothers"
      breadcrumbs={[
        { label: 'AWW Workspace', to: '/aww/dashboard' },
        { label: 'Mothers' },
      ]}
      actions={
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
        >
          <Icon name="person_add" size={18} />
          Register Mother
        </button>
      }
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
        <div className="p-gutter-lg border-b border-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Assigned Mothers Directory ({total})
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              All mothers assigned to your Anganwadi account.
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
                aria-label="Search assigned mothers"
                className="pl-8 pr-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <select
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value as '' | RiskLevel);
                setPage(1);
              }}
              aria-label="Filter by risk"
              className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">All Risks</option>
              <option value="high">High Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="low">Low Risk</option>
            </select>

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
          ) : mothers.length === 0 ? (
            <EmptyState
              icon="pregnant_woman"
              title="No assigned mothers found"
              description={
                search || riskFilter || trimesterFilter
                  ? 'No mothers match your current search or filters.'
                  : 'Register your first assigned mother using the button above.'
              }
              actionLabel={
                search || riskFilter || trimesterFilter ? 'Clear filters' : 'Register Mother'
              }
              onAction={() => {
                if (search || riskFilter || trimesterFilter) {
                  setSearch('');
                  setRiskFilter('');
                  setTrimesterFilter('');
                  setPage(1);
                } else {
                  setCreateOpen(true);
                }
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
                      <th className="py-3 px-4">Risk Level</th>
                      <th className="py-3 px-4">Next Counselling</th>
                      <th className="py-3 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body text-body-md">
                    {mothers.map((mother) => (
                      <tr key={mother._id} className="hover:bg-surface-container-low/60">
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-on-surface">{mother.name}</p>
                          {mother.phoneNumber && (
                            <p className="text-body-sm text-on-surface-variant">
                              {mother.phoneNumber}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 tabular-nums">{mother.age}</td>
                        <td className="py-3 px-4">{mother.village}</td>
                        <td className="py-3 px-4">{capitalize(mother.pregnancyStatus)}</td>
                        <td className="py-3 px-4">{capitalize(mother.trimester)}</td>
                        <td className="py-3 px-4">
                          <RiskBadge level={mother.risklevel} />
                        </td>
                        <td className="py-3 px-4">{formatDate(mother.nextCounsellingDate)}</td>
                        <td className="py-3 pl-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/aww/mothers/${mother._id}`}
                              className="px-2.5 py-1 rounded-xs border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-low"
                            >
                              Profile
                            </Link>
                            <Link
                              to={`/aww/counselling?motherId=${mother._id}`}
                              className="px-2.5 py-1 rounded-xs bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container"
                            >
                              Start Session
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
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

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="register-mother-title"
        >
          <div className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg p-gutter-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 id="register-mother-title" className="font-headline text-headline-sm text-on-surface">
                Register New Mother
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="p-1 text-on-surface-variant hover:text-on-surface"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit((values) => createMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    {...register('name')}
                    className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                  />
                  {errors.name && (
                    <p className="text-body-sm text-error mt-1">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Age *
                  </label>
                  <input
                    type="number"
                    {...register('age')}
                    className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                  />
                  {errors.age && (
                    <p className="text-body-sm text-error mt-1">{errors.age.message}</p>
                  )}
                </div>

                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Village *
                  </label>
                  <input
                    type="text"
                    {...register('village')}
                    className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                  />
                  {errors.village && (
                    <p className="text-body-sm text-error mt-1">{errors.village.message}</p>
                  )}
                </div>

                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    {...register('phoneNumber')}
                    className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                  />
                </div>

                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Pregnancy Status
                  </label>
                  <select
                    {...register('pregnancyStatus')}
                    className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                  >
                    <option value="pregnant">Pregnant</option>
                    <option value="postpartum">Postpartum</option>
                    <option value="not-pregnant">Not Pregnant</option>
                  </select>
                </div>

                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Trimester
                  </label>
                  <select
                    {...register('trimester')}
                    className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                  >
                    <option value="first">First</option>
                    <option value="second">Second</option>
                    <option value="third">Third</option>
                  </select>
                </div>

                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Next Counselling Date
                  </label>
                  <input
                    type="date"
                    {...register('nextCounsellingDate')}
                    className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input id="followUpReq" type="checkbox" {...register('followUpRequired')} />
                  <label htmlFor="followUpReq" className="font-label text-label-md text-on-surface">
                    Follow-up required
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Registering...' : 'Register Mother'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
