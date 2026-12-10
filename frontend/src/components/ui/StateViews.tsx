import { Icon } from './Icon';

export interface LoadingSkeletonProps {
  rows?: number;
}

export function LoadingSkeleton({ rows = 4 }: Readonly<LoadingSkeletonProps>) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg space-y-4 animate-pulse">
      <div className="h-5 w-48 bg-surface-container rounded-xs" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-10 bg-surface-container-low rounded-xs" />
        ))}
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = 'inbox',
  title,
  description,
  actionLabel,
  onAction,
}: Readonly<EmptyStateProps>) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-3">
      <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center">
        <Icon name={icon} size={24} />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="font-headline text-headline-sm text-on-surface">{title}</h3>
        <p className="font-body text-body-md text-on-surface-variant">{description}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-state-change"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: Readonly<ErrorStateProps>) {
  return (
    <div
      role="alert"
      className="bg-error-container/50 border border-error/30 rounded p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <Icon name="error" className="text-error shrink-0 mt-0.5" size={22} />
        <div>
          <h3 className="font-headline text-title-md text-on-error-container">{title}</h3>
          <p className="font-body text-body-md text-on-error-container/90 mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-md hover:bg-surface-container-low"
        >
          <Icon name="refresh" size={18} />
          Retry
        </button>
      )}
    </div>
  );
}

export interface InfoBannerProps {
  title: string;
  description: string;
  variant?: 'info' | 'warning';
}

export function InfoBanner({
  title,
  description,
  variant = 'info',
}: Readonly<InfoBannerProps>) {
  const styles =
    variant === 'warning'
      ? 'bg-warning-container/60 border-warning/30 text-on-warning-container'
      : 'bg-primary-container/60 border-primary/20 text-on-primary-container';

  return (
    <div className={`border rounded p-gutter-md flex items-start gap-3 ${styles}`}>
      <Icon
        name={variant === 'warning' ? 'warning' : 'info'}
        size={20}
        className="shrink-0 mt-0.5"
      />
      <div className="space-y-0.5">
        <p className="font-label text-label-lg">{title}</p>
        <p className="font-body text-body-sm opacity-90">{description}</p>
      </div>
    </div>
  );
}
