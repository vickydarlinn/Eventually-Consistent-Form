import type { Submission, SubmissionStatus } from '../types/submission';
import { StatusBadge } from './StatusBadge';

interface PendingEntry {
  idempotencyKey: string;
  email: string;
  amount: number;
  status: SubmissionStatus;
  retryCount: number;
  error?: string;
}

interface Props {
  submissions: Submission[];
  pending: PendingEntry[];
  onDismiss: (key: string) => void;
  onRetry: (key: string) => void;
}

export function SubmissionList({
  submissions,
  pending,
  onDismiss,
  onRetry,
}: Props) {
  if (submissions.length === 0 && pending.length === 0) {
    return <p className="empty-state">No submissions yet.</p>;
  }

  return (
    <div className="submission-list">
      {pending.map((entry) => (
        <div key={entry.idempotencyKey} className="submission-card pending-card">
          <div className="submission-info">
            <span className="submission-email">{entry.email}</span>
            <span className="submission-amount">
              ${entry.amount.toFixed(2)}
            </span>
          </div>
          <div className="submission-meta">
            <StatusBadge status={entry.status} retryCount={entry.retryCount} />
            {entry.status === 'failed' && (
              <div className="failed-actions">
                <span className="error-text">{entry.error}</span>
                <button
                  className="btn-retry"
                  onClick={() => onRetry(entry.idempotencyKey)}
                >
                  Retry
                </button>
                <button
                  className="btn-dismiss"
                  onClick={() => onDismiss(entry.idempotencyKey)}
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        </div>
      ))}

      {submissions.map((sub) => (
        <div key={sub.id} className="submission-card success-card">
          <div className="submission-info">
            <span className="submission-email">{sub.email}</span>
            <span className="submission-amount">
              ${sub.amount.toFixed(2)}
            </span>
          </div>
          <div className="submission-meta">
            <StatusBadge status="success" />
            <span className="submission-time">
              {new Date(sub.createdAt).toLocaleTimeString()}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
