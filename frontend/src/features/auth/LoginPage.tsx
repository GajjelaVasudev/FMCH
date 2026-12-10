import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/features/auth/AuthContext';
import { parseApiError } from '@/lib/api';
import { authService } from '@/services/auth.service';

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Username or email is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { isAuthenticated, user, sessionExpiredNotice, setAuthenticatedUser, clearSessionExpiredNotice } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isNetworkError, setIsNetworkError] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/aww/dashboard'} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setIsNetworkError(false);
    clearSessionExpiredNotice();

    try {
      const response = await authService.login(values);
      setAuthenticatedUser(response.user);
      showToast(`Welcome back, ${response.user.username}`, 'success');
      navigate(response.user.role === 'admin' ? '/admin/dashboard' : '/aww/dashboard', {
        replace: true,
      });
    } catch (err) {
      const parsed = parseApiError(err);
      setServerError(parsed.message);
      setIsNetworkError(parsed.isNetworkError);
    }
  };

  return (
    <div className="bg-surface text-on-surface font-body min-h-screen flex flex-col">
      <main className="flex-1 flex items-center justify-center p-gutter-lg">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-11 h-11 rounded bg-primary text-on-primary flex items-center justify-center">
              <Icon name="health_and_safety" size={24} />
            </div>
            <div>
              <h1 className="font-headline text-headline-lg text-on-surface">FMCH</h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Frontline Maternal Care Hub
              </p>
            </div>
          </div>

          {/* Auth Card */}
          <section
            className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-lg"
            aria-labelledby="login-heading"
          >
            <div>
              <h2 id="login-heading" className="font-headline text-headline-md text-on-surface">
                Sign in to your account
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-1">
                Enter your assigned AWW or Administrator credentials.
              </p>
            </div>

            {sessionExpiredNotice && !serverError && (
              <div
                role="alert"
                className="bg-warning-container/70 border border-warning/30 rounded-sm p-3 flex items-start gap-2.5 text-on-warning-container"
              >
                <Icon name="schedule" size={20} className="shrink-0 mt-0.5 text-warning" />
                <div className="text-body-sm">
                  <p className="font-semibold">Session expired</p>
                  <p>Your authentication session is no longer valid. Please sign in again.</p>
                </div>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="bg-error-container/70 border border-error/30 rounded-sm p-3 flex items-start gap-2.5 text-on-error-container"
              >
                <Icon
                  name={isNetworkError ? 'wifi_off' : 'error'}
                  size={20}
                  className="shrink-0 mt-0.5 text-error"
                />
                <div className="text-body-sm">
                  <p className="font-semibold">
                    {isNetworkError ? 'Connection error' : 'Sign in failed'}
                  </p>
                  <p>{serverError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="identifier" className="font-label text-label-md text-on-surface">
                  Username or Email
                </label>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. anganwadi_worker or aww@fmch.org"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.identifier)}
                  className={`w-full px-3 py-2.5 rounded-sm border bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                    errors.identifier
                      ? 'border-error focus:border-error'
                      : 'border-outline-variant focus:border-primary'
                  }`}
                  {...register('identifier')}
                />
                {errors.identifier && (
                  <p className="font-body text-body-sm text-error">{errors.identifier.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="font-label text-label-md text-on-surface">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.password)}
                    className={`w-full pl-3 pr-10 py-2.5 rounded-sm border bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                      errors.password
                        ? 'border-error focus:border-error'
                        : 'border-outline-variant focus:border-primary'
                    }`}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={20} />
                  </button>
                </div>
                {errors.password && (
                  <p className="font-body text-body-sm text-error">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 w-full inline-flex items-center justify-center gap-2 px-gutter-md py-2.5 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors duration-state-change disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Icon name="progress_activity" size={18} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <Icon name="login" size={18} />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-gutter-sm border-t border-outline-variant text-center">
              <p className="font-body text-body-sm text-on-surface-variant">
                Accounts are provisioned by your district administrator. Uses secure HTTP-only cookie
                authentication.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
