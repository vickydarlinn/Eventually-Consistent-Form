export enum SubmissionStatus {
  PENDING = 'pending',
  SUCCESS = 'success',
  FAILED = 'failed',
}

export interface Submission {
  id: string;
  email: string;
  amount: number;
  status: SubmissionStatus;
  idempotencyKey: string;
  createdAt: Date;
}
