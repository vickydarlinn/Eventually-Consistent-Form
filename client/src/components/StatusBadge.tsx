import type { SubmissionStatus } from '../types/submission';

const STATUS_CONFIG: Record<
  SubmissionStatus,
  { label: string; className: string }
> = {
  idle: { label: 'Idle', className: 'badge-idle' },
  pending: { label: 'Pending', className: 'badge-pending' },
  retrying: { label: 'Retrying', className: 'badge-retrying' },
  success: { label: 'Success', className: 'badge-success' },
  failed: { label: 'Failed', className: 'badge-failed' },
};

interface Props {
  status: SubmissionStatus;
  retryCount?: number;
}

export function StatusBadge({ status, retryCount }: Props) {
  const config = STATUS_CONFIG[status];
  const label =
    status === 'retrying' && retryCount
      ? `Retrying (${retryCount}/${3})`
      : config.label;

  return <span className={`badge ${config.className}`}>{label}</span>;
}
