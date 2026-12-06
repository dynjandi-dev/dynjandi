import { redact, type Secret } from "../setup/secret.js";
import { RetryExhaustedError, withRetry } from "./retry.js";

// D2: the CLI makes its own `POST /upload` with `fetch` and `FormData` and does not import `@dynjandi/sdk`.

/** The variable the project key is read from (D3); named in the message a 401 stops the run with. */
export const DYNJANDI_PROJECT_KEY_ENV = "DYNJANDI_PROJECT_KEY";

// The spec's 413 message for a full quota (packages/spec/openapi.yaml, `POST /upload`). The other 413 message,
// `File exceeds maximum allowed size`, is about this file alone.
const QUOTA_MESSAGE = "File exceeds project storage quota";
// One file may be large and the link slow; the whole call, headers and body, gets this long.
const TIMEOUT_MS = 600_000;
const MAX_REASON_LENGTH = 200;

export interface UploadOptions {
  /** The Dynjandi origin, with or without a trailing slash. The key goes to this host and nowhere else. */
  origin: string;
  projectKey: Secret;
  bytes: Uint8Array;
  /** The `file` part's filename: the original's. */
  name: string;
  /** The `file` part's media type; the dev server and the service record what the part says. Omitted: no type. */
  contentType?: string | undefined;
  fetch: typeof fetch;
  /** Injected so a test does not wait (D6). */
  sleep: (ms: number) => Promise<void>;
}

/**
 * What one upload came to (D5). `failed` is this file's alone and the run goes on; `stop` is every later file's too
 * (401, 402, the quota 413), so no new file should start. `status` is the HTTP status, absent when no answer came.
 * `reason` is safe to print: it holds no key.
 */
export type UploadOutcome =
  | { kind: "imported"; id: string }
  | { kind: "failed"; status: number | undefined; reason: string }
  | { kind: "stop"; status: number; reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// `noPropertyAccessFromIndexSignature` wants brackets and Biome wants dots for a literal key, so the key is a variable.
function field(record: Record<string, unknown>, key: string): unknown {
  return record[key];
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return JSON.parse(await response.text());
  } catch {
    return undefined;
  }
}

/** The service's `{error}` message, or `undefined` when the body is not that. It is untrusted text. */
function errorMessage(json: unknown): string | undefined {
  if (!isRecord(json)) return undefined;
  const message = field(json, "error");
  return typeof message === "string" && message !== "" ? message : undefined;
}

/** A reason is the service's words, so it is cut short and passed through `redact` before it leaves. */
function cleanReason(text: string): string {
  return redact(text).slice(0, MAX_REASON_LENGTH);
}

/**
 * Why no answer came: "no answer within 600 s" for a timeout, otherwise the innermost `cause`'s message (fetch's own
 * message is the generic "fetch failed"; the cause holds `ENOTFOUND`, `ECONNREFUSED`, `unexpected redirect`).
 */
function describeCause(cause: unknown): string | undefined {
  let innermost: unknown;
  for (let current = cause, depth = 0; current instanceof Error && depth < 8; depth += 1) {
    if (current.name === "TimeoutError") return `no answer within ${TIMEOUT_MS / 1000} s`;
    innermost = current;
    current = current.cause;
  }
  return innermost instanceof Error && innermost.message !== "" ? innermost.message : undefined;
}

/** The id of a 201 body (`id` a string, `url` starting `/`), or `undefined` for anything else. */
function parseCreated(json: unknown): string | undefined {
  if (!isRecord(json)) return undefined;
  const id = field(json, "id");
  const url = field(json, "url");
  if (typeof id !== "string" || id === "") return undefined;
  if (typeof url !== "string" || !url.startsWith("/")) return undefined;
  return id;
}

/**
 * Posts one file to `<origin>/upload` and classifies the answer by status, never by message text, except for the one
 * 413 the spec tells apart by its message (D5). 429, 5xx and network failures are retried (D6) and, when they outlast
 * the attempts, come back as `failed`. The project key goes in `X-Project-Key` only, and no redirect is followed.
 */
export async function uploadFile(options: UploadOptions): Promise<UploadOutcome> {
  const url = new URL("/upload", options.origin);
  // One copy, ArrayBuffer-backed, shared by every attempt: a `Uint8Array` over a `SharedArrayBuffer` is not a `BlobPart`.
  const blob = new Blob([new Uint8Array(options.bytes)], { type: options.contentType ?? "" });
  let response: Response;
  try {
    response = await withRetry(
      () => {
        const form = new FormData();
        form.set("file", blob, options.name);
        return options.fetch(url, {
          method: "POST",
          headers: { "X-Project-Key": options.projectKey.reveal() },
          body: form,
          // A redirect would send the key to wherever it points.
          redirect: "error",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      },
      { sleep: options.sleep },
    );
  } catch (error) {
    if (error instanceof RetryExhaustedError) {
      const why = error.status === undefined ? describeCause(error.cause) : undefined;
      const reason = why === undefined ? error.message : `${error.message}: ${why}`;
      return { kind: "failed", status: error.status, reason: cleanReason(reason) };
    }
    throw error;
  }

  const { status } = response;
  if (status === 201) {
    const id = parseCreated(await readJson(response));
    if (id !== undefined) return { kind: "imported", id };
    return { kind: "failed", status, reason: "201: the answer has no usable id and url" };
  }

  const message = errorMessage(await readJson(response));
  if (status === 401) {
    return {
      kind: "stop",
      status,
      reason: `Dynjandi refused the project key (401): check ${DYNJANDI_PROJECT_KEY_ENV}`,
    };
  }
  if (status === 402) {
    return { kind: "stop", status, reason: "the plan's storage cap is reached (402)" };
  }
  if (status === 413 && message === QUOTA_MESSAGE) {
    return { kind: "stop", status, reason: "the project's storage quota is full (413)" };
  }
  return {
    kind: "failed",
    status,
    reason: cleanReason(message === undefined ? `${status}` : `${status}: ${message}`),
  };
}
