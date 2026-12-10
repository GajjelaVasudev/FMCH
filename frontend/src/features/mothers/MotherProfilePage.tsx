import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { z } from 'zod';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { parseApiError } from '@/lib/api';
import { capitalize, formatDate, formatDateTime, parseRecommendations } from '@/lib/formatters';
import { mothersService } from '@/services/mothers.service';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const editMotherSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  age: z.coerce.number().min(12).max(65),
  village: z.string().trim().min(1, 'Village is required'),
  phoneNumber: z.string().trim().optional(),
  pregnancyStatus: z.enum(['pregnant', 'postpartum', 'not-pregnant']),
  trimester: z.enum(['first', 'second', 'third']),
  nextCounsellingDate: z.string().optional(),
  followUpRequired: z.boolean(),
});

type EditMotherForm = z.infer<typeof editMotherSchema>;

export function MotherProfilePage() {
  const { id } = useParams<{ id: string }>();
  const isValidId = Boolean(id && OBJECT_ID_REGEX.test(id));
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [editOpen, setEditOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['mother', id],
    queryFn: () => mothersService.getMotherById(id!),
    enabled: isValidId,
  });

  const sessionsQuery = useQuery({
    queryKey: ['mother', id, 'sessions'],
    queryFn: () => mothersService.getMotherSessions(id!, { limit: 20 }),
    enabled: isValidId,
  });

  const mother = data?.mother;
  const assignedAww =
    mother && typeof mother.assignedAWW === 'object' && mother.assignedAWW !== null
      ? mother.assignedAWW
      : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditMotherForm>({
    resolver: zodResolver(editMotherSchema),
  });

  useEffect(() => {
    if (mother && editOpen) {
      reset({
        name: mother.name,
        age: mother.age,
        village: mother.village,
        phoneNumber: mother.phoneNumber || '',
        pregnancyStatus: mother.pregnancyStatus,
        trimester: mother.trimester,
        nextCounsellingDate: mother.nextCounsellingDate
          ? new Date(mother.nextCounsellingDate).toISOString().slice(0, 10)
          : '',
        followUpRequired: mother.followUpRequired,
      });
    }
  }, [mother, editOpen, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: EditMotherForm) =>
      mothersService.updateMother(id!, {
        ...values,
        nextCounsellingDate: values.nextCounsellingDate
          ? new Date(`${values.nextCounsellingDate}T09:00:00`).toISOString()
          : null,
      }),
    onSuccess: () => {
      showToast('Mother details updated.', 'success');
      setEditOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['mother', id] });
      void queryClient.invalidateQueries({ queryKey: ['aww', 'mothers'] });
      void queryClient.invalidateQueries({ queryKey: ['aww', 'todays-visits'] });
    },
    onError: (err) => {
      showToast(parseApiError(err).message, 'error');
    },
  });

  const sessions = sessionsQuery.data?.data ?? [];

  return (
    <AppShell
      title={mother ? mother.name : 'Mother Profile'}
      breadcrumbs={[
        { label: 'AWW Workspace', to: '/aww/dashboard' },
        { label: 'Mothers', to: '/aww/mothers' },
        { label: mother ? mother.name : 'Profile' },
      ]}
      actions={
        mother && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-md hover:bg-surface-container-low"
            >
              <Icon name="edit" size={18} />
              Edit
            </button>
            <Link
              to={`/aww/counselling?motherId=${mother._id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
            >
              <Icon name="clinical_notes" size={18} />
              Start Counselling
            </Link>
          </div>
        )
      }
    >
      {!isValidId ? (
        <ErrorState
          title="Invalid Mother ID"
          message="The requested mother identifier is not a valid record ID."
        />
      ) : isLoading ? (
        <LoadingSkeleton rows={6} />
      ) : isError ? (
        <ErrorState
          title="Failed to load mother profile"
          message={parseApiError(error).message}
          onRetry={() => void refetch()}
        />
      ) : !mother ? (
        <ErrorState title="Mother not found" message="No mother record exists for this ID." />
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
                <Icon name="pregnant_woman" size={26} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-headline text-headline-md text-on-surface">{mother.name}</h2>
                  <RiskBadge level={mother.risklevel} />
                </div>
                <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                  {mother.age} years · Village: {mother.village}
                </p>
              </div>
            </div>

            <span
              className={`self-start md:self-auto px-3 py-1 rounded-xs font-label text-label-md ${
                mother.followUpRequired
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-success-container text-on-success-container'
              }`}
            >
              {mother.followUpRequired ? 'Follow-up Required' : 'Routine Follow-up'}
            </span>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
            <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-4">
              <h3 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-2">
                Maternal Details
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-body-md">
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">Phone Number</dt>
                  <dd className="text-on-surface mt-0.5">{mother.phoneNumber || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">
                    Pregnancy Status
                  </dt>
                  <dd className="text-on-surface mt-0.5">{capitalize(mother.pregnancyStatus)}</dd>
                </div>
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">Trimester</dt>
                  <dd className="text-on-surface mt-0.5">{capitalize(mother.trimester)}</dd>
                </div>
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">
                    Next Counselling Date
                  </dt>
                  <dd className="text-on-surface mt-0.5">{formatDate(mother.nextCounsellingDate)}</dd>
                </div>
              </dl>
            </section>

            <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-4">
              <h3 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-2">
                Assigned AWW
              </h3>
              {assignedAww ? (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-body-md">
                  <div>
                    <dt className="font-label text-label-md text-on-surface-variant">Name</dt>
                    <dd className="text-on-surface mt-0.5">
                      {assignedAww.username || assignedAww.name || 'Assigned'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-md text-on-surface-variant">Email</dt>
                    <dd className="text-on-surface mt-0.5">{assignedAww.email || 'Not provided'}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-md text-on-surface-variant">Phone</dt>
                    <dd className="text-on-surface mt-0.5">
                      {assignedAww.phoneNumber || 'Not provided'}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="font-body text-body-md text-on-surface-variant">
                  {typeof mother.assignedAWW === 'string'
                    ? `Assigned AWW ID: ${mother.assignedAWW}`
                    : 'No AWW assigned.'}
                </p>
              )}
            </section>
          </div>

          <section className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden">
            <div className="p-gutter-lg border-b border-outline-variant">
              <h3 className="font-headline text-headline-sm text-on-surface">
                Counselling History ({sessionsQuery.data?.total ?? sessions.length})
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Previous and in-progress counselling sessions for {mother.name}.
              </p>
            </div>

            <div className="p-gutter-lg">
              {sessionsQuery.isLoading ? (
                <LoadingSkeleton rows={3} />
              ) : sessionsQuery.isError ? (
                <ErrorState
                  message={parseApiError(sessionsQuery.error).message}
                  onRetry={() => void sessionsQuery.refetch()}
                />
              ) : sessions.length === 0 ? (
                <EmptyState
                  icon="clinical_notes"
                  title="No counselling sessions yet"
                  description="Start a counselling session to record clinical responses and Gemini suggestions."
                />
              ) : (
                <div className="space-y-4">
                  {sessions.map((session) => {
                    const recs = parseRecommendations(session.recommendations);
                    return (
                      <article
                        key={session._id}
                        className="p-gutter-md rounded border border-outline-variant bg-surface-container-low/40 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <StatusBadge status={session.status} />
                            <span className="font-label text-label-md text-on-surface">
                              {formatDate(session.counsellingDate)}
                            </span>
                          </div>
                          {session.completedAt && (
                            <span className="font-body text-body-sm text-on-surface-variant">
                              Completed {formatDateTime(session.completedAt)}
                            </span>
                          )}
                        </div>

                        {recs.length > 0 && (
                          <div>
                            <p className="font-label text-label-sm text-on-surface-variant mb-1">
                              AI Recommendations (Suggestions)
                            </p>
                            <ul className="list-disc pl-5 space-y-1 font-body text-body-sm text-on-surface">
                              {recs.map((rec, i) => (
                                <li key={i}>{rec}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {session.notes && (
                          <p className="font-body text-body-sm text-on-surface-variant">
                            <span className="font-semibold text-on-surface">Notes:</span>{' '}
                            {session.notes}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {editOpen && mother && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-mother-title"
        >
          <div className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg p-gutter-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 id="edit-mother-title" className="font-headline text-headline-sm text-on-surface">
                Edit Mother Details
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close modal"
                className="p-1 text-on-surface-variant hover:text-on-surface"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Full Name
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
                  <label className="block font-label text-label-md text-on-surface mb-1">Age</label>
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
                    Village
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
                  <input id="editFollowUp" type="checkbox" {...register('followUpRequired')} />
                  <label htmlFor="editFollowUp" className="font-label text-label-md text-on-surface">
                    Follow-up required
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md disabled:opacity-50"
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
