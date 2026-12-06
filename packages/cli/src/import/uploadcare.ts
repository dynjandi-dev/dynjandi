import { redact, type Secret } from "../setup/secret.js";
import { RetryExhaustedError, withRetry } from "./retry.js";

// The variable names (D3) are the ones Uploadcare's own tools read. Confirmed on 2026-12-06 through Context7 against
// Uploadcare's CLI configuration page (`https://uploadcare.com/docs/cli/configuration/`: `UPLOADCARE_PUBLIC_KEY` "API
// public key", `UPLOADCARE_SECRET_KEY` "API secret key") and its Ruby and Rails integration pages, which export the
// same two names. A key is never read from an option, so it cannot land in the process list.
export const UPLOADCARE_PUBLIC_KEY_ENV = "UPLOADCARE_PUBLIC_KEY";
export const UPLOADCARE_SECRET_KEY_ENV = "UPLOADCARE_SECRET_KEY";

/** The one host the Uploadcare secret is ever sent to. */
export const UPLOADCARE_API_ORIGIN = "https://api.uploadcare.com";

// REST API v0.7 (`https://uploadcare.com/api-refs/rest-api/v0.7`, read 2026-12-06).
const ACCEPT = "application/vnd.uploadcare-v0.7+json";
const PAGE_SIZE = 1000;
const TIMEOUT_MS = 30_000;
// The whole body of one original, after its headers arrived.
const BODY_TIMEOUT_MS = 600_000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_REASON_LENGTH = 200;

/** One file of the listing, read narrowly: the fields the importer uses, validated. */
export interface UploadcareFile {
  uuid: string;
  /** An `https:` URL with no credentials in it. Bytes come from here, with no Authorization header. */
  originalFileUrl: string;
  originalFilename: string;
  mimeType: string;
  size: number;
  isImage: boolean;
}

/**
 * What a listing yields: a file, or `invalid` for an entry that failed its guard. `position` counts entries across
 * the whole listing from 1, so a person can find the row; `reason` names the field and holds no value from the entry.
 */
export type ListEntry =
  | { kind: "file"; file: UploadcareFile }
  | { kind: "invalid"; position: number; reason: string };

/**
 * A call that did not succeed. `kind` is `auth` for a 401 (the keys were refused), `version` for a 406 (the
 * `Accept` header was refused) and `failure` for everything else. `message` is safe to print: it holds no key, URL
 * or response body.
 */
export class UploadcareError extends Error {
  readonly kind: "auth" | "version" | "failure";
  readonly status: number | undefined;

  constructor(
    kind: "auth" | "version" | "failure",
    message: string,
    fields: { status?: number | undefined; cause?: unknown } = {},
  ) {
    super(redact(message), fields.cause === undefined ? undefined : { cause: fields.cause });
    this.name = "UploadcareError";
    this.kind = kind;
    this.status = fields.status;
  }
}

export interface ListFilesOptions {
  publicKey: Secret;
  secretKey: Secret;
  fetch: typeof fetch;
  /** Injected so a test does not wait (D6). */
  sleep: (ms: number) => Promise<void>;
  /** Only a test passes this, to reach a local stub. Every page after the first must be on the same origin. */
  apiOrigin?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// `noPropertyAccessFromIndexSignature` wants brackets and Biome wants dots for a literal key, so the key is a variable.
function field(record: Record<string, unknown>, key: string): unknown {
  return record[key];
}

/** The first field that fails, named; or `undefined` and the file. Uploadcare's answer is untrusted input. */
function parseFile(value: unknown): { file: UploadcareFile } | { reason: string } {
  if (!isRecord(value)) return { reason: "the entry is not an object" };
  const uuid = field(value, "uuid");
  if (typeof uuid !== "string" || !UUID_PATTERN.test(uuid)) return { reason: "uuid is not a UUID" };
  const url = field(value, "original_file_url");
  if (typeof url !== "string" || !isPlainHttpsUrl(url)) {
    return { reason: "original_file_url is not an https URL without credentials" };
  }
  const name = field(value, "original_filename");
  if (typeof name !== "string") return { reason: "original_filename is not a string" };
  const mimeType = field(value, "mime_type");
  if (typeof mimeType !== "string") return { reason: "mime_type is not a string" };
  const size = field(value, "size");
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size < 0) {
    return { reason: "size is not a whole number of bytes" };
  }
  const isImage = field(value, "is_image");
  if (typeof isImage !== "boolean") return { reason: "is_image is not a boolean" };
  return {
    file: {
      uuid: uuid.toLowerCase(),
      originalFileUrl: url,
      originalFilename: name,
      mimeType,
      size,
      isImage,
    },
  };
}

function isPlainHttpsUrl(text: string): boolean {
  try {
    const url = new URL(text);
    return url.protocol === "https:" && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}

function failure(status: number | undefined, what: string, cause?: unknown): UploadcareError {
  return new UploadcareError("failure", `Uploadcare ${what}`, { status, cause });
}

interface Page {
  next: string | null;
  results: unknown[];
}

function parsePage(text: string, status: number): Page {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (cause) {
    throw failure(status, "answered with something that is not JSON", cause);
  }
  if (!isRecord(json)) throw failure(status, "answered with an unexpected shape");
  const next = field(json, "next");
  const results = field(json, "results");
  if (!Array.isArray(results) || (next !== null && typeof next !== "string")) {
    throw failure(status, "answered with an unexpected shape");
  }
  return { next, results };
}

async function fetchPage(url: URL, options: ListFilesOptions): Promise<Page> {
  const authorization = `Uploadcare.Simple ${options.publicKey.reveal()}:${options.secretKey.reveal()}`;
  let response: Response;
  try {
    response = await withRetry(
      () =>
        options.fetch(url, {
          method: "GET",
          headers: { Accept: ACCEPT, Authorization: authorization },
          // A redirect would send the secret to wherever it points.
          redirect: "error",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
      { sleep: options.sleep },
    );
  } catch (error) {
    if (error instanceof RetryExhaustedError) throw failure(error.status, error.message, error);
    throw error;
  }

  const { status } = response;
  if (status === 401) {
    throw new UploadcareError(
      "auth",
      `Uploadcare refused the keys (401): check ${UPLOADCARE_PUBLIC_KEY_ENV} and ${UPLOADCARE_SECRET_KEY_ENV}`,
      { status },
    );
  }
  if (status === 406) {
    throw new UploadcareError(
      "version",
      "Uploadcare refused the API version this command asks for (406: Accept application/vnd.uploadcare-v0.7+json)",
      { status },
    );
  }
  if (status === 400) {
    throw failure(
      status,
      "refused the request (400): simple authentication over HTTP is forbidden, use HTTPS",
    );
  }
  if (status < 200 || status >= 300)
    throw failure(status, `answered with an unexpected status (${status})`);
  return parsePage(await response.text(), status);
}

/**
 * The stored, not removed, files of a project, oldest upload first (D4): `GET /files/` at 1000 a page, following
 * `next` until it is null. A page is validated entry by entry; a bad entry is yielded as `invalid` and the listing
 * goes on. A refused request throws `UploadcareError`. The secret goes to the API origin only: a `next` that names
 * another origin ends the listing with a failure before any request is made to it.
 */
export async function* listFiles(options: ListFilesOptions): AsyncGenerator<ListEntry> {
  const origin = new URL(options.apiOrigin ?? UPLOADCARE_API_ORIGIN).origin;
  let url: URL | undefined = new URL("/files/", origin);
  url.search = new URLSearchParams({
    stored: "true",
    removed: "false",
    ordering: "datetime_uploaded",
    limit: String(PAGE_SIZE),
  }).toString();

  let position = 0;
  while (url !== undefined) {
    const page = await fetchPage(url, options);
    for (const entry of page.results) {
      position += 1;
      const parsed = parseFile(entry);
      yield "file" in parsed
        ? { kind: "file", file: parsed.file }
        : { kind: "invalid", position, reason: parsed.reason.slice(0, MAX_REASON_LENGTH) };
    }
    url = page.next === null ? undefined : sameOriginUrl(page.next, origin);
  }
}

function sameOriginUrl(text: string, origin: string): URL {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw failure(undefined, "answered with a next page that is not a URL");
  }
  if (url.origin !== origin) {
    throw failure(undefined, "answered with a next page on another host, which was not followed");
  }
  return url;
}

export interface DownloadOptions {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}

/** The original's bytes, or the status that refused them (a 404 is the file's, not a reason to stop). */
export type Download =
  | { ok: true; status: number; bytes: Uint8Array; contentType: string | undefined }
  | { ok: false; status: number };

/**
 * Fetches a listed `original_file_url` with **no** `Authorization` header: the URL comes from Uploadcare's answer, and
 * the secret goes to the API host only. 429, 5xx and a network failure are retried (D6); when they outlast the
 * attempts it throws `RetryExhaustedError`. Any other non-2xx answer comes back as `{ ok: false, status }`. The bytes
 * stay in memory; nothing here touches the disk.
 */
export async function downloadOriginal(url: string, options: DownloadOptions): Promise<Download> {
  // The body is read inside the retried call, so a connection reset mid-body is an attempt like any other (D6). What
  // comes back is a Response over the bytes already in memory, which is what `withRetry` and the code below handle.
  const response = await withRetry(
    async () => {
      const controller = new AbortController();
      // 30 s to get the headers; then a transfer may take up to BODY_TIMEOUT_MS, so a large original on a slow link
      // is not cut off at 30 s.
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const answer = await options.fetch(url, { method: "GET", signal: controller.signal });
        if (!answer.ok) return answer;
        clearTimeout(timer);
        const bodyTimer = setTimeout(() => controller.abort(), BODY_TIMEOUT_MS);
        try {
          const bytes = await answer.arrayBuffer();
          return new Response(bytes, { status: answer.status, headers: answer.headers });
        } finally {
          clearTimeout(bodyTimer);
        }
      } finally {
        clearTimeout(timer);
      }
    },
    { sleep: options.sleep },
  );
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    return { ok: false, status: response.status };
  }
  return {
    ok: true,
    status: response.status,
    bytes: new Uint8Array(await response.arrayBuffer()),
    contentType: response.headers.get("Content-Type") ?? undefined,
  };
}
