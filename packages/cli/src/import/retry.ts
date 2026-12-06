/** How many times in all `withRetry` tries (D6). */
export const DEFAULT_ATTEMPTS = 5;

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30_000;
// A server's `Retry-After` is honoured, but a day-long one must not look like a hang.
const MAX_RETRY_AFTER_MS = 120_000;

export interface RetryOptions {
  /** Attempts in all, the first included. Default 5 (D6). */
  attempts?: number;
  /** Injected so a test does not wait; the real one is `setTimeout`. */
  sleep: (ms: number) => Promise<void>;
  /** Which statuses are tried again. Default: 429 and every 5xx. Any other status is returned to the caller. */
  retryStatus?: (status: number) => boolean;
  /** Which thrown errors are tried again. Default: every one. Any other is rethrown at once, as it was thrown. */
  retryError?: (error: unknown) => boolean;
}

/**
 * Every attempt failed: with a 429 or 5xx (`status`) or with a thrown network error (`cause`). `status` is the last
 * attempt's. The message holds no URL, header or body, so it is safe to print.
 */
export class RetryExhaustedError extends Error {
  readonly status: number | undefined;
  readonly attempts: number;

  constructor(attempts: number, status: number | undefined, cause: unknown) {
    const what = status === undefined ? "no response" : `status ${status}`;
    super(`gave up after ${attempts} attempts (last: ${what})`, { cause });
    this.name = "RetryExhaustedError";
    this.status = status;
    this.attempts = attempts;
  }
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

/** `Retry-After` as a whole number of seconds; an HTTP date is not honoured and falls back to the backoff. */
function retryAfterMs(response: Response): number | undefined {
  const header = response.headers.get("Retry-After");
  if (header === null || !/^\d{1,9}$/.test(header)) return undefined;
  return Math.min(Number(header) * 1000, MAX_RETRY_AFTER_MS);
}

/**
 * Calls `fn` until it answers with something other than a 429 or a 5xx, and returns that response. A thrown error
 * (the network) is retried too. `retryStatus` and `retryError` narrow both, for a request that is not safe to repeat. Waits 1 s doubling to 30 s between attempts, or `Retry-After` seconds when the
 * server sent them. After the last attempt it throws `RetryExhaustedError` (D6: bounded, so a stuck run fails
 * and does not look like a hang).
 */
export async function withRetry(
  fn: () => Promise<Response>,
  options: RetryOptions,
): Promise<Response> {
  const attempts = options.attempts ?? DEFAULT_ATTEMPTS;
  const retryStatus = options.retryStatus ?? isRetryableStatus;
  const retryError = options.retryError ?? (() => true);
  if (!Number.isInteger(attempts) || attempts < 1) {
    throw new RangeError("attempts must be a whole number of at least 1");
  }

  for (let attempt = 1; ; attempt += 1) {
    let status: number | undefined;
    let cause: unknown;
    let waitMs = Math.min(BASE_DELAY_MS * 2 ** (attempt - 1), MAX_DELAY_MS);
    try {
      const response = await fn();
      if (!retryStatus(response.status)) return response;
      status = response.status;
      waitMs = retryAfterMs(response) ?? waitMs;
      // The body of an answer being retried is never read; release its connection. A failure to cancel changes nothing.
      await response.body?.cancel().catch(() => undefined);
    } catch (error) {
      if (!retryError(error)) throw error;
      cause = error;
    }
    if (attempt >= attempts) throw new RetryExhaustedError(attempts, status, cause);
    await options.sleep(waitMs);
  }
}
