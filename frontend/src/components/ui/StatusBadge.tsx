import type { SessionStatus } from '@/types';

export interface StatusBadgeProps {
  status: SessionStatus | string;
}

const STATUS_STYLES: Record<string, string> = {
  completed: 'bg-success-container text-on-success-container',
  in_progress: 'bg-primary-container text-on-primary-container',
  pending: 'bg-warning-container text-on-warning-container',
};

const STATUS_LABELS: Record<string, string> = {
  completed: 'Completed',
  in_progress: 'In Progress',
  pending: 'Pending',
};

export function StatusBadge({ status }: Readonly<StatusBadgeProps>) {
  const style = STATUS_STYLES[status] || 'bg-surface-container text-on-surface-variant';
  const label = STATUS_LABELS[status] || status;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-xs font-label text-label-md ${style}`}>
      {label}
    </span>
  );
}
