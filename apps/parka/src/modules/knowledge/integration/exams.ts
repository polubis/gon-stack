import type { z } from 'zod';
import type {
  knowledgeExamAttemptsSchema,
  saveKnowledgeExamResultSchema,
} from '@schemas/knowledge-exams';
import { API_ROUTER } from '@/shared/router/routes';

type AttemptsOut = z.infer<
  ReturnType<typeof knowledgeExamAttemptsSchema>
>['out'];
type SaveOut = z.infer<ReturnType<typeof saveKnowledgeExamResultSchema>>['out'];

/** Where an exam sits: the reel (own, or read through a share link) and its place in the reel. */
export type ExamHost = {
  reelId: string;
  /** Address of the share link the reel is read through; none for an own reel. */
  slug?: string;
  /** Password of that link, kept in memory only. */
  password?: string;
};

export type ExamAttempts = {
  attemptsUsed: number;
  maxAttempts: number;
  best: { score: number; total: number } | null;
};

export type ExamResult = {
  score: number;
  total: number;
  durationMs: number;
  timedOut: boolean;
};

export type ExamSaved = {
  attemptsUsed: number;
  maxAttempts: number;
  savedTo: 'account' | 'device';
};

const STORAGE_KEY = 'parka:exam-session';
const SESSION_PATTERN = /^[0-9a-f]{48}$/;

let memorySession: string | null = null;

const makeSession = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

/**
 * Random id of this browser (24 random bytes as hex, no personal data). It
 * ties the anonymous results of one device together. Kept in local storage;
 * when storage is blocked it lives for the page only.
 */
export const deviceSessionId = (): string => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && SESSION_PATTERN.test(stored)) return stored;
    const fresh = makeSession();
    window.localStorage.setItem(STORAGE_KEY, fresh);
    return fresh;
  } catch {
    memorySession ??= makeSession();
    return memorySession;
  }
};

const body = (host: ExamHost, exam: number, extra: object = {}) =>
  JSON.stringify({
    reelId: host.reelId,
    exam,
    session: deviceSessionId(),
    ...(host.slug ? { slug: host.slug } : {}),
    ...(host.password ? { password: host.password } : {}),
    ...extra,
  });

const post = async <T>(url: string, payload: string): Promise<T> => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: payload,
  });
  return (await response.json()) as T;
};

const message = (out: { message?: string }) => out.message ?? 'Request failed';

export const fetchExamAttempts = async (
  host: ExamHost,
  exam: number,
): Promise<ExamAttempts> => {
  const out = await post<AttemptsOut>(
    API_ROUTER.knowledgeExamAttempts(),
    body(host, exam),
  );
  if (out.code !== 200) throw new Error(message(out));
  return out.data;
};

/** Saves one finished attempt; the server counts the attempt and answers where it went. */
export const saveExamResult = async (
  host: ExamHost,
  exam: number,
  result: ExamResult,
): Promise<ExamSaved> => {
  const out = await post<SaveOut>(
    API_ROUTER.knowledgeExamResults(),
    body(host, exam, result),
  );
  if (out.code !== 201) throw new Error(message(out));
  return out.data;
};
