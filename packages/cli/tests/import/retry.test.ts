import { describe, expect, it, vi } from "vitest";
import { RetryExhaustedError, withRetry } from "../../src/import/retry.js";

// Expected values come from the plan's D6 (read 2026-12-06), not from the code under test:
// - at most 5 attempts in all, so four waits between them;
// - backoff is 1 s doubling, capped at 30 s: 1, 2, 4, 8, 16, 30, 30 ... seconds;
// - a 429, a 5xx and a thrown network error are retried; a `Retry-After` in seconds is honoured when present;
// - a 4xx other than 429 is the caller's answer and is returned at once.

function respond(status: number, headers: Record<string, string> = {}): Response {
  return new Response(status === 204 ? null : "body", { status, headers });
}

/** A `fn` that answers from a script, one entry per attempt; a thrown entry is a network failure. */
function scripted(...answers: Array<Response | Error>) {
  const calls = { count: 0 };
  const fn = vi.fn(async () => {
    const answer = answers[calls.count];
    calls.count += 1;
    if (answer === undefined) throw new Error("scripted: no answer left");
    if (answer instanceof Error) throw answer;
    return answer;
  });
  return fn;
}

function recordingSleep() {
  const waits: number[] = [];
  return {
    waits,
    sleep: async (ms: number) => {
      waits.push(ms);
    },
  };
}

describe("withRetry", () => {
  it("returns a successful answer without waiting", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(respond(200));
    const response = await withRetry(fn, { sleep });
    expect(response.status).toBe(200);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(waits).toEqual([]);
  });

  it("sleeps for the Retry-After seconds once on a 429, then succeeds", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(respond(429, { "Retry-After": "2" }), respond(200));
    const response = await withRetry(fn, { sleep });
    expect(response.status).toBe(200);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(waits).toEqual([2000]);
  });

  it("gives up after five 503s, with four backoff waits of 1, 2, 4 and 8 seconds", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(...Array.from({ length: 6 }, () => respond(503)));
    const failure = await withRetry(fn, { sleep }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(RetryExhaustedError);
    expect((failure as RetryExhaustedError).status).toBe(503);
    expect((failure as RetryExhaustedError).message).toContain("5 attempts");
    expect(fn).toHaveBeenCalledTimes(5);
    expect(waits).toEqual([1000, 2000, 4000, 8000]);
  });

  it("caps the backoff at 30 seconds", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(...Array.from({ length: 8 }, () => respond(500)));
    await expect(withRetry(fn, { attempts: 8, sleep })).rejects.toBeInstanceOf(RetryExhaustedError);
    expect(waits).toEqual([1000, 2000, 4000, 8000, 16_000, 30_000, 30_000]);
  });

  it("retries a thrown network error and succeeds when the next attempt answers", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(new TypeError("fetch failed"), respond(200));
    const response = await withRetry(fn, { sleep });
    expect(response.status).toBe(200);
    expect(waits).toEqual([1000]);
  });

  it("keeps the network error as the cause when every attempt throws", async () => {
    const { sleep } = recordingSleep();
    const cause = new TypeError("fetch failed");
    const fn = scripted(cause, cause, cause);
    const failure = await withRetry(fn, { attempts: 3, sleep }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(RetryExhaustedError);
    expect((failure as RetryExhaustedError).status).toBeUndefined();
    expect((failure as RetryExhaustedError).cause).toBe(cause);
  });

  it("returns a 404 at once: only 429 and 5xx are retried", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(respond(404));
    const response = await withRetry(fn, { sleep });
    expect(response.status).toBe(404);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(waits).toEqual([]);
  });

  it("ignores a Retry-After that is not a number of seconds and backs off instead", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(
      respond(503, { "Retry-After": "Wed, 21 Oct 2026 07:28:00 GMT" }),
      respond(200),
    );
    await withRetry(fn, { sleep });
    expect(waits).toEqual([1000]);
  });

  it("does not let a huge Retry-After stall a run for longer than two minutes", async () => {
    const { waits, sleep } = recordingSleep();
    const fn = scripted(respond(429, { "Retry-After": "86400" }), respond(200));
    await withRetry(fn, { sleep });
    expect(waits).toEqual([120_000]);
  });

  it("retries only the statuses retryStatus accepts, and returns any other at once", async () => {
    const { waits, sleep } = recordingSleep();
    const only429 = { sleep, retryStatus: (status: number) => status === 429 };
    const fn = scripted(respond(429), respond(502), respond(200));
    const response = await withRetry(fn, only429);
    expect(response.status).toBe(502);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(waits).toEqual([1000]);
  });

  it("rethrows at once, as thrown, an error retryError refuses", async () => {
    const { waits, sleep } = recordingSleep();
    const refused = new TypeError("fetch failed");
    const fn = scripted(new Error("retry me"), refused, respond(200));
    const retryError = (error: unknown) => error instanceof Error && error.message === "retry me";
    await expect(withRetry(fn, { sleep, retryError })).rejects.toBe(refused);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(waits).toEqual([1000]);
  });

  it("refuses an attempts count below one", async () => {
    const { sleep } = recordingSleep();
    await expect(withRetry(scripted(respond(200)), { attempts: 0, sleep })).rejects.toBeInstanceOf(
      RangeError,
    );
  });
});
