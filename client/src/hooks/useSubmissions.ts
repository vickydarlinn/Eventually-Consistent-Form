import { useState, useCallback, useRef } from 'react';
import type { Submission, SubmissionStatus } from '../types/submission';

const API_URL = 'http://localhost:3000/submissions';
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

interface PendingEntry {
  idempotencyKey: string;
  email: string;
  amount: number;
  status: SubmissionStatus;
  retryCount: number;
  error?: string;
}

export function useSubmissions() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [pending, setPending] = useState<Map<string, PendingEntry>>(new Map());
  const activeKeys = useRef(new Set<string>());

  const updatePending = useCallback(
    (key: string, update: Partial<PendingEntry>) => {
      setPending((prev) => {
        const next = new Map(prev);
        const entry = next.get(key);
        if (entry) {
          next.set(key, { ...entry, ...update });
        }
        return next;
      });
    },
    [],
  );

  const removePending = useCallback((key: string) => {
    setPending((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
    activeKeys.current.delete(key);
  }, []);

  const sendRequest = useCallback(
    async (
      email: string,
      amount: number,
      idempotencyKey: string,
      attempt: number,
    ): Promise<Submission> => {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        body: JSON.stringify({ email, amount }),
      });

      if (res.status === 503) {
        if (attempt < MAX_RETRIES) {
          const delay = BASE_DELAY_MS * Math.pow(2, attempt);
          updatePending(idempotencyKey, {
            status: 'retrying',
            retryCount: attempt + 1,
          });
          await new Promise((r) => setTimeout(r, delay));
          return sendRequest(email, amount, idempotencyKey, attempt + 1);
        }
        throw new Error(
          `Service unavailable after ${MAX_RETRIES} retries`,
        );
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body.message || `Request failed with status ${res.status}`,
        );
      }

      return res.json();
    },
    [updatePending],
  );

  const submit = useCallback(
    async (email: string, amount: number) => {
      const idempotencyKey = crypto.randomUUID();

      // Prevent duplicate in-flight submissions
      if (activeKeys.current.has(idempotencyKey)) return;
      activeKeys.current.add(idempotencyKey);

      const entry: PendingEntry = {
        idempotencyKey,
        email,
        amount,
        status: 'pending',
        retryCount: 0,
      };
      setPending((prev) => new Map(prev).set(idempotencyKey, entry));

      try {
        const result = await sendRequest(email, amount, idempotencyKey, 0);
        removePending(idempotencyKey);
        setSubmissions((prev) => [
          { ...result, status: 'success' },
          ...prev,
        ]);
      } catch (err) {
        activeKeys.current.delete(idempotencyKey);
        updatePending(idempotencyKey, {
          status: 'failed',
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    },
    [sendRequest, removePending, updatePending],
  );

  const dismissFailed = useCallback(
    (key: string) => {
      removePending(key);
    },
    [removePending],
  );

  const retryFailed = useCallback(
    async (key: string) => {
      const entry = pending.get(key);
      if (!entry) return;

      // Prevent concurrent retries for the same key
      if (activeKeys.current.has(key)) return;
      activeKeys.current.add(key);

      updatePending(key, { status: 'pending', retryCount: 0, error: undefined });

      try {
        const result = await sendRequest(
          entry.email,
          entry.amount,
          entry.idempotencyKey,
          0,
        );
        removePending(key);
        setSubmissions((prev) => [
          { ...result, status: 'success' },
          ...prev,
        ]);
      } catch (err) {
        activeKeys.current.delete(key);
        updatePending(key, {
          status: 'failed',
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    },
    [pending, sendRequest, removePending, updatePending],
  );

  const isSubmitting = Array.from(pending.values()).some(
    (e) => e.status === 'pending' || e.status === 'retrying',
  );

  return {
    submissions,
    pending: Array.from(pending.values()),
    isSubmitting,
    submit,
    dismissFailed,
    retryFailed,
  };
}
