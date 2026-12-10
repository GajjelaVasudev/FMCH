import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Icon } from '@/components/ui/Icon';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState, ErrorState, InfoBanner, LoadingSkeleton } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastProvider';
import { parseApiError } from '@/lib/api';
import { capitalize, formatDate, formatDateTime, getQuestionLabel, parseRecommendations } from '@/lib/formatters';
import { mothersService } from '@/services/mothers.service';
import { questionsService } from '@/services/questions.service';
import type { AIResult, CounsellingSession, Mother } from '@/types';

type WorkflowStep = 'entry' | 'questionnaire' | 'review' | 'result';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function CounsellingWorkflowPage() {
  const [searchParams] = useSearchParams();
  const initialMotherId = searchParams.get('motherId') || '';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [step, setStep] = useState<WorkflowStep>('entry');
  const [selectedMotherId, setSelectedMotherId] = useState(initialMotherId);
  const [counsellingDate, setCounsellingDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [session, setSession] = useState<CounsellingSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [completionResult, setCompletionResult] = useState<{
    session: CounsellingSession;
    aiResult: AIResult;
  } | null>(null);

  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [existingActiveSession, setExistingActiveSession] = useState<CounsellingSession | null>(null);
  const [activeSessionLookupError, setActiveSessionLookupError] = useState<string | null>(null);
  const [isCheckingActiveSession, setIsCheckingActiveSession] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);

  useEffect(() => {
    if (initialMotherId) {
      setSelectedMotherId(initialMotherId);
    }
  }, [initialMotherId]);

  const visitsQuery = useQuery({
    queryKey: ['aww', 'mothers', 'counselling-select'],
    queryFn: () => mothersService.getAssignedMothers({ limit: 100 }),
  });

  const specificMotherQuery = useQuery({
    queryKey: ['mother', selectedMotherId],
    queryFn: () => mothersService.getMotherById(selectedMotherId),
    enabled: Boolean(selectedMotherId),
  });

  const questionsQuery = useQuery({
    queryKey: ['questions'],
    queryFn: () => questionsService.getAllQuestions(),
    enabled: step === 'questionnaire' || step === 'review',
  });

  const availableMothers: Mother[] = useMemo(() => {
    const list = visitsQuery.data?.data ?? [];
    const specific = specificMotherQuery.data?.mother;
    if (specific && !list.some((m) => m._id === specific._id)) {
      return [specific, ...list];
    }
    return list;
  }, [visitsQuery.data, specificMotherQuery.data]);

  const selectedMother = useMemo(
    () => availableMothers.find((m) => m._id === selectedMotherId) || specificMotherQuery.data?.mother,
    [availableMothers, selectedMotherId, specificMotherQuery.data]
  );

  const createSessionMutation = useMutation({
    mutationFn: () =>
      mothersService.createSession({
        motherId: selectedMotherId,
        counsellingDate: new Date(`${counsellingDate}T09:00:00`).toISOString(),
      }),
    onSuccess: (res) => {
      setExistingActiveSession(null);
      setActiveSessionLookupError(null);
      setSession(res.session);
      setStep('questionnaire');
      showToast('Counselling session created.', 'success');
    },
    onError: async (err) => {
      const parsed = parseApiError(err);
      if (
        parsed.status === 400 &&
        parsed.message.toLowerCase().includes('active counselling session already exists')
      ) {
        setIsCheckingActiveSession(true);
        setActiveSessionLookupError(null);
        try {
          const activeRes = await mothersService.getActiveSession(selectedMotherId);
          setExistingActiveSession(activeRes.session);
        } catch (lookupErr) {
          setActiveSessionLookupError(parseApiError(lookupErr).message);
        } finally {
          setIsCheckingActiveSession(false);
        }
        return;
      }
      showToast(parsed.message, 'error');
    },
  });

  const completeSessionMutation = useMutation({
    mutationFn: () => {
      if (!session) throw new Error('No active session.');
      const questions = questionsQuery.data ?? [];
      const responses = questions.map((q) => ({
        questionId: q._id,
        answer: (answers[q._id] ?? '').trim(),
      }));
      return mothersService.completeSession(session._id, {
        responses,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: (res) => {
      setSubmitConfirmOpen(false);
      setCompletionResult({ session: res.session, aiResult: res.aiResult });
      setSession(res.session);
      setStep('result');
      void queryClient.invalidateQueries({ queryKey: ['aww', 'todays-visits'] });
      if (selectedMotherId) {
        void queryClient.invalidateQueries({ queryKey: ['mother', selectedMotherId] });
      }
      showToast('Counselling session completed with AI assessment.', 'success');
    },
    onError: (err) => {
      setSubmitConfirmOpen(false);
      showToast(parseApiError(err).message, 'error');
    },
  });

  const uploadImagesMutation = useMutation({
    mutationFn: () => {
      if (!session) throw new Error('No active session.');
      return mothersService.uploadSessionImages(session._id, selectedFiles);
    },
    onSuccess: (res) => {
      setUploadedUrls((prev) => [...prev, ...res.images]);
      setSelectedFiles([]);
      showToast('Images uploaded successfully.', 'success');
    },
    onError: (err) => {
      showToast(parseApiError(err).message, 'error');
    },
  });

  const handleProceedToReview = () => {
    const questions = questionsQuery.data ?? [];
    if (questions.length === 0) {
      setValidationError('No active questions are available to submit.');
      return;
    }

    const missing = questions.filter((q) => !(answers[q._id] ?? '').trim());
    if (missing.length > 0) {
      setValidationError(
        `Please answer all ${questions.length} questions before reviewing (${missing.length} remaining).`
      );
      return;
    }

    setValidationError(null);
    setStep('review');
  };

  const handleFileChange = (filesList: FileList | null) => {
    setFileError(null);
    if (!filesList || filesList.length === 0) {
      setSelectedFiles([]);
      return;
    }
    const files = Array.from(filesList);
    if (files.length > MAX_FILES) {
      setFileError(`You can upload up to ${MAX_FILES} images at a time.`);
      return;
    }
    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setFileError('Only JPEG, PNG, and WEBP image files are allowed.');
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setFileError('Each image must be 5 MB or smaller.');
        return;
      }
    }
    setSelectedFiles(files);
  };

  const hasUnsavedAnswers = Object.values(answers).some((v) => v.trim().length > 0) || notes.trim().length > 0;

  const handleCancelClick = () => {
    if (hasUnsavedAnswers) {
      setDiscardConfirmOpen(true);
    } else {
      navigate('/aww/dashboard');
    }
  };

  const stepsMeta: { key: WorkflowStep; label: string }[] = [
    { key: 'entry', label: '1. Select Mother' },
    { key: 'questionnaire', label: '2. Questionnaire' },
    { key: 'review', label: '3. Review & Submit' },
    { key: 'result', label: '4. AI Assessment' },
  ];

  return (
    <AppShell
      title="Counselling Session"
      breadcrumbs={[
        { label: 'AWW Workspace', to: '/aww/dashboard' },
        { label: 'Counselling' },
      ]}
    >
      {/* Stepper */}
      <nav
        aria-label="Counselling workflow steps"
        className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex flex-wrap items-center gap-2"
      >
        {stepsMeta.map((item) => {
          const isCurrent = step === item.key;
          return (
            <span
              key={item.key}
              className={`px-3 py-1.5 rounded-sm font-label text-label-md ${
                isCurrent
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {item.label}
            </span>
          );
        })}
      </nav>

      {/* STEP 1: ENTRY & SESSION CREATION */}
      {step === 'entry' && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-6">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Start Counselling Session
            </h2>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              Select a mother and confirm the counselling date to begin a new session.
            </p>
          </div>

          {visitsQuery.isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : visitsQuery.isError ? (
            <ErrorState
              message={parseApiError(visitsQuery.error).message}
              onRetry={() => void visitsQuery.refetch()}
            />
          ) : availableMothers.length === 0 ? (
            <EmptyState
              icon="pregnant_woman"
              title="No mothers available from today's visits"
              description="There are no scheduled visits today. You can also open a Mother Profile directly by ID to start counselling."
              actionLabel="Back to Dashboard"
              onAction={() => navigate('/aww/dashboard')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="mother-select" className="font-label text-label-md text-on-surface">
                    Select Mother
                  </label>
                  <select
                    id="mother-select"
                    value={selectedMotherId}
                    onChange={(e) => {
                      setSelectedMotherId(e.target.value);
                      setExistingActiveSession(null);
                      setActiveSessionLookupError(null);
                    }}
                    className="px-3 py-2.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="">-- Choose a mother --</option>
                    {availableMothers.map((mother) => (
                      <option key={mother._id} value={mother._id}>
                        {mother.name} ({mother.village}, {mother.age} yrs)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="counselling-date"
                    className="font-label text-label-md text-on-surface"
                  >
                    Counselling Date
                  </label>
                  <input
                    id="counselling-date"
                    type="date"
                    value={counsellingDate}
                    onChange={(e) => setCounsellingDate(e.target.value)}
                    className="px-3 py-2.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                {createSessionMutation.isError && !existingActiveSession && (
                  <ErrorState
                    title="Could not create session"
                    message={
                      activeSessionLookupError ||
                      parseApiError(createSessionMutation.error).message
                    }
                  />
                )}

                {existingActiveSession && (
                  <div className="bg-warning-container/60 border border-warning/30 rounded p-gutter-md space-y-3">
                    <div className="flex items-start gap-2.5">
                      <Icon name="pending_actions" size={20} className="text-warning shrink-0 mt-0.5" />
                      <div>
                        <p className="font-label text-label-lg text-on-warning-container">
                          Active Counselling Session Exists
                        </p>
                        <p className="font-body text-body-sm text-on-warning-container/90 mt-0.5">
                          Session <span className="font-mono">{existingActiveSession._id}</span>{' '}
                          (started {formatDate(existingActiveSession.startedAt || existingActiveSession.counsellingDate)}) is already in progress for this mother.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSession(existingActiveSession);
                        setStep('questionnaire');
                        showToast('Resumed existing counselling session.', 'info');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container"
                    >
                      <Icon name="play_circle" size={18} />
                      Resume Existing Session
                    </button>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={
                      !selectedMotherId ||
                      !counsellingDate ||
                      createSessionMutation.isPending ||
                      isCheckingActiveSession
                    }
                    onClick={() => createSessionMutation.mutate()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container disabled:opacity-50"
                  >
                    {createSessionMutation.isPending || isCheckingActiveSession ? (
                      <>
                        <Icon name="progress_activity" size={18} className="animate-spin" />
                        {isCheckingActiveSession ? 'Checking Active Session...' : 'Creating Session...'}
                      </>
                    ) : (
                      <>
                        <Icon name="play_arrow" size={18} />
                        Create &amp; Start Session
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Selected Mother Preview */}
              <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-lg">
                <h3 className="font-headline text-headline-sm text-on-surface mb-3">
                  Selected Mother Summary
                </h3>
                {selectedMother ? (
                  <dl className="space-y-2.5 font-body text-body-md">
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">Name</dt>
                      <dd className="font-semibold text-on-surface">{selectedMother.name}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">Age / Village</dt>
                      <dd className="text-on-surface">
                        {selectedMother.age} yrs · {selectedMother.village}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">Pregnancy / Trimester</dt>
                      <dd className="text-on-surface">
                        {capitalize(selectedMother.pregnancyStatus)} ·{' '}
                        {capitalize(selectedMother.trimester)}
                      </dd>
                    </div>
                    <div className="flex justify-between items-center">
                      <dt className="text-on-surface-variant">Current Risk</dt>
                      <dd>
                        <RiskBadge level={selectedMother.risklevel} />
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="font-body text-body-md text-on-surface-variant">
                    Choose a mother from the dropdown to inspect her details before creating a
                    counselling session.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* STEP 2: QUESTIONNAIRE & NOTES */}
      {step === 'questionnaire' && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant pb-4">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Counselling Questionnaire
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Session ID: <span className="font-mono">{session?._id}</span> · Mother:{' '}
                {selectedMother?.name}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCancelClick}
              className="self-start px-3 py-1.5 rounded-sm border border-outline-variant text-error font-label text-label-md hover:bg-error-container/30"
            >
              Cancel Counselling
            </button>
          </div>

          {questionsQuery.isLoading ? (
            <LoadingSkeleton rows={6} />
          ) : questionsQuery.isError ? (
            <ErrorState
              message={parseApiError(questionsQuery.error).message}
              onRetry={() => void questionsQuery.refetch()}
            />
          ) : (questionsQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon="quiz"
              title="No active questions configured"
              description="Ask an administrator to configure active counselling questions in MongoDB."
            />
          ) : (
            <div className="space-y-5">
              {(questionsQuery.data ?? []).map((question, idx) => {
                const value = answers[question._id] ?? '';
                const questionLabel = getQuestionLabel(question);
                return (
                  <div
                    key={question._id}
                    className="p-gutter-md rounded border border-outline-variant bg-surface-container-low/40 space-y-2.5"
                  >
                    <label
                      htmlFor={`q-${question._id}`}
                      className="block font-label text-label-lg text-on-surface"
                    >
                      {idx + 1}. {questionLabel}
                    </label>

                    {question.type === 'boolean' ? (
                      <div className="flex gap-2" role="radiogroup" aria-label={questionLabel}>
                        {['Yes', 'No'].map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [question._id]: option }))
                            }
                            aria-pressed={value === option}
                            className={`px-4 py-2 rounded-sm border font-label text-label-md transition-colors duration-state-change ${
                              value === option
                                ? 'bg-primary text-on-primary border-primary'
                                : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low'
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    ) : question.type === 'number' ? (
                      <input
                        id={`q-${question._id}`}
                        type="number"
                        value={value}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [question._id]: e.target.value }))
                        }
                        placeholder="Enter numeric value"
                        className="w-full sm:max-w-xs px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                      />
                    ) : (
                      <textarea
                        id={`q-${question._id}`}
                        rows={2}
                        value={value}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [question._id]: e.target.value }))
                        }
                        placeholder="Enter observations or response"
                        className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                      />
                    )}
                  </div>
                );
              })}

              <div className="space-y-1.5 pt-2">
                <label htmlFor="counselling-notes" className="font-label text-label-lg text-on-surface">
                  Counselling Notes (Optional)
                </label>
                <textarea
                  id="counselling-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add additional clinical observations, nutrition advice, or context..."
                  className="w-full px-3 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              {validationError && <ErrorState title="Incomplete responses" message={validationError} />}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleProceedToReview}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container"
                >
                  Review Answers
                  <Icon name="arrow_forward" size={18} />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* STEP 3: REVIEW & SUBMIT */}
      {step === 'review' && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-6">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Review &amp; Submit Counselling
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Confirm the responses below before generating the AI risk assessment.
            </p>
          </div>

          <div className="divide-y divide-outline-variant border border-outline-variant rounded">
            {(questionsQuery.data ?? []).map((q, idx) => (
              <div key={q._id} className="p-3.5 flex flex-col sm:flex-row sm:justify-between gap-2">
                <span className="font-body text-body-md text-on-surface-variant">
                  {idx + 1}. {getQuestionLabel(q)}
                </span>
                <span className="font-label text-label-lg text-on-surface shrink-0">
                  {answers[q._id]}
                </span>
              </div>
            ))}
          </div>

          {notes.trim() && (
            <div className="p-gutter-md bg-surface-container-low rounded border border-outline-variant">
              <p className="font-label text-label-md text-on-surface-variant">Counselling Notes</p>
              <p className="font-body text-body-md text-on-surface mt-1">{notes}</p>
            </div>
          )}

          {completeSessionMutation.isError && (
            <ErrorState
              title="Assessment submission failed"
              message={parseApiError(completeSessionMutation.error).message}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={completeSessionMutation.isPending}
              onClick={() => setStep('questionnaire')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-outline-variant text-on-surface font-label text-label-lg hover:bg-surface-container-low disabled:opacity-50"
            >
              <Icon name="arrow_back" size={18} />
              Back to Edit
            </button>

            <button
              type="button"
              disabled={completeSessionMutation.isPending}
              onClick={() => setSubmitConfirmOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-secondary text-on-secondary font-label text-label-lg hover:opacity-95 disabled:opacity-50"
            >
              {completeSessionMutation.isPending ? (
                <>
                  <Icon name="progress_activity" size={18} className="animate-spin" />
                  Generating Assessment...
                </>
              ) : (
                <>
                  <Icon name="check_circle" size={18} />
                  Complete &amp; Assess Session
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: AI ASSESSMENT RESULTS & IMAGE UPLOAD */}
      {step === 'result' && completionResult && (
        <div className="flex flex-col gap-gutter-lg">
          <InfoBanner
            title="AI-Generated Clinical Support Suggestions"
            description="These recommendations are generated by Gemini as decision-support suggestions for frontline workers and do not constitute a medical diagnosis."
            variant="warning"
          />

          <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-4">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  AI Assessment &amp; Session Summary
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Completed {formatDateTime(completionResult.session.completedAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={completionResult.session.status} />
                <RiskBadge level={completionResult.aiResult.riskLevel} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
                <p className="font-label text-label-md text-on-surface-variant">Assessed Risk</p>
                <div className="mt-2">
                  <RiskBadge level={completionResult.aiResult.riskLevel} />
                </div>
              </div>
              <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
                <p className="font-label text-label-md text-on-surface-variant">
                  Follow-up Interval
                </p>
                <p className="font-headline text-headline-md text-on-surface mt-1">
                  {completionResult.aiResult.followUpDays} days
                </p>
              </div>
              <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
                <p className="font-label text-label-md text-on-surface-variant">
                  Next Counselling Date
                </p>
                <p className="font-headline text-headline-md text-on-surface mt-1">
                  {formatDate(
                    new Date(
                      Date.now() + completionResult.aiResult.followUpDays * 86400000
                    ).toISOString()
                  )}
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-headline text-headline-sm text-on-surface mb-3">
                Suggested Actions &amp; Recommendations
              </h3>
              <ul className="space-y-2">
                {(completionResult.aiResult.recommendations.length > 0
                  ? completionResult.aiResult.recommendations
                  : parseRecommendations(completionResult.session.recommendations)
                ).map((rec, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 p-3 rounded-sm bg-surface-container-low/60 border border-outline-variant font-body text-body-md text-on-surface"
                  >
                    <Icon name="check_circle" size={18} className="text-secondary shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>

            {completionResult.session.notes && (
              <div>
                <h3 className="font-headline text-headline-sm text-on-surface mb-1.5">
                  Recorded Counselling Notes
                </h3>
                <p className="font-body text-body-md text-on-surface-variant bg-surface-container-low p-3 rounded-sm border border-outline-variant">
                  {completionResult.session.notes}
                </p>
              </div>
            )}
          </section>

          {/* Optional Image Upload */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-4">
            <div>
              <h3 className="font-headline text-headline-sm text-on-surface">
                Upload Supporting Images (Optional)
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Upload up to 5 JPEG, PNG, or WEBP images (max 5 MB each) for this counselling
                session.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileChange(e.target.files)}
                aria-label="Select session images"
                className="font-body text-body-md text-on-surface file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border file:border-outline-variant file:bg-surface-container-low file:font-label file:text-label-md"
              />
              <button
                type="button"
                disabled={selectedFiles.length === 0 || uploadImagesMutation.isPending}
                onClick={() => uploadImagesMutation.mutate()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container disabled:opacity-50"
              >
                <Icon
                  name={uploadImagesMutation.isPending ? 'progress_activity' : 'cloud_upload'}
                  size={18}
                  className={uploadImagesMutation.isPending ? 'animate-spin' : ''}
                />
                {uploadImagesMutation.isPending ? 'Uploading...' : 'Upload Images'}
              </button>
            </div>

            {fileError && <ErrorState title="Invalid file selection" message={fileError} />}
            {uploadImagesMutation.isError && (
              <ErrorState
                title="Image upload failed"
                message={parseApiError(uploadImagesMutation.error).message}
              />
            )}

            {uploadedUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
                {uploadedUrls.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block border border-outline-variant rounded overflow-hidden hover:opacity-90"
                  >
                    <img
                      src={url}
                      alt="Uploaded session attachment"
                      className="w-full h-24 object-cover"
                    />
                  </a>
                ))}
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <Link
                to="/aww/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low"
              >
                Return to AWW Dashboard
              </Link>
            </div>
          </section>
        </div>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={submitConfirmOpen}
        title="Submit Counselling Assessment?"
        description="Once submitted, responses will be evaluated by Gemini AI and the session will be marked as completed."
        confirmLabel="Submit & Complete"
        cancelLabel="Go Back"
        isLoading={completeSessionMutation.isPending}
        onConfirm={() => completeSessionMutation.mutate()}
        onCancel={() => setSubmitConfirmOpen(false)}
      />

      <ConfirmDialog
        open={discardConfirmOpen}
        title="Discard unsaved answers?"
        description="You have entered responses or notes for this session. Leaving now will discard your unsaved form values."
        confirmLabel="Discard & Exit"
        cancelLabel="Continue Working"
        variant="danger"
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          navigate('/aww/dashboard');
        }}
        onCancel={() => setDiscardConfirmOpen(false)}
      />
    </AppShell>
  );
}
