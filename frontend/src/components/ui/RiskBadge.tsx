import type { RiskLevel } from '@/types';

export interface RiskBadgeProps {
  level?: RiskLevel | string | null;
}

const RISK_STYLES: Record<string, string> = {
  high: 'bg-error-container text-on-error-container border-error/20',
  medium: 'bg-warning-container text-on-warning-container border-warning/20',
  low: 'bg-success-container text-on-success-container border-success/20',
};

const RISK_LABELS: Record<string, string> = {
  high: 'High Risk',
  medium: 'Medium Risk',
  low: 'Low Risk',
};

export function RiskBadge({ level }: Readonly<RiskBadgeProps>) {
  const normalized = typeof level === 'string' ? level.toLowerCase() : 'low';
  const style = RISK_STYLES[normalized] || 'bg-surface-container text-on-surface-variant border-outline-variant';
  const label = RISK_LABELS[normalized] || 'Unknown';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-label text-label-md ${style}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          normalized === 'high'
            ? 'bg-error'
            : normalized === 'medium'
              ? 'bg-warning'
              : 'bg-success'
        }`}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
