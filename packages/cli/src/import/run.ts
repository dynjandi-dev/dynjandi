import { appendFile } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { printable, scrub } from "../setup/api.js";
import { parseApiKey, redact, type Secret } from "../setup/secret.js";
import { DYNJANDI_PROJECT_KEY_ENV, uploadFile } from "./dynjandi.js";
import { DEFAULT_REPORT, IMPORT_HELP, type ImportOptions, parseImportOptions } from "./options.js";
import { appendReport, readImported } from "./report.js";
import {
  downloadOriginal,
  listFiles,
  UPLOADCARE_PUBLIC_KEY_ENV,
  UPLOADCARE_SECRET_KEY_ENV,
  UploadcareError,
  type UploadcareFile,
} from "./uploadcare.js";

/** Not options: what tests replace so no run reaches the network, the real environment or the real clock. */
export interface ImportSettings {
  /** Default: the global `fetch`. */
  fetch?: typeof fetch | undefined;
  /** Default: `process.env`. */
  env?: Record<string, string | undefined> | undefined;
  /** Default: `process.cwd()`. */
  cwd?: string | undefined;
  /** The wait between retries (D6). Default: a timer. */
  sleep?: ((ms: number) => Promise<void>) | undefined;
}

export interface ImportIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

const DYNJANDI_ORIGIN_ENV = "DYNJANDI_ORIGIN";
const DEFAULT_ORIGIN = "https://cdn.dynjandi.dev";

/** The summary object `--json` prints. It holds no credential by construction. */
export interface ImportSummary {
  dryRun: boolean;
  imported: number;
  skippedNotImage: number;
  skippedAlreadyImported: number;
  failed: number;
  /** Bytes uploaded. */
  bytes: number;
  /** In a dry run: the files and bytes that would move, from the listing. */
  wouldImport?: number;
  wouldBytes?: number;
  /** The report as the person named it, or the default; `null` in a dry run, which writes none. */
  report: string | null;
  /** Why the run ended early (D5), or `null`. */
  stopped: string | null;
}

// Why the run ended early, and the exit code it carries: 3 for a refused credential, 1 for the rest (D10).
interface Stop {
  reason: string;
  exit: 1 | 3;
}

/**
 * `dynjandi import uploadcare` (D1) and its exit code (D10): 0 every file imported or skipped, 1 a file failed or the
 * run stopped, 3 a credential is missing or refused, 2 a bad `DYNJANDI_ORIGIN`. A bad option is a thrown `UsageError`,
 * for `main` to report with the command's name. A single file's failure never ends the run; only a stop (D5) does.
 */
export async function runImport(
  args: string[],
  io: ImportIo,
  settings: ImportSettings = {},
): Promise<number> {
  const command = parseImportOptions(args);
  if (command.kind === "help") {
    io.stdout(IMPORT_HELP);
    return 0;
  }
  const { options } = command;
  const env = settings.env ?? process.env;
  const cwd = settings.cwd ?? process.cwd();
  const fetchApi = settings.fetch ?? fetch;
  const sleep = settings.sleep ?? ((ms: number) => delay(ms));
  // Every line that leaves the process passes `redact`, and what a server or a filename said passes `scrub`.
  const say = (line: string) => io.stderr(`${redact(scrub(line))}\n`);

  const credentials = readCredentials(env, options);
  if ("missing" in credentials) {
    say(
      `dynjandi import: ${credentials.missing.join(", ")} ${credentials.missing.length === 1 ? "is" : "are"} not set. Set ${credentials.missing.length === 1 ? "it" : "them"} in the environment, not in an option`,
    );
    return 3;
  }
  const origin = options.dryRun ? undefined : parseOrigin(env[DYNJANDI_ORIGIN_ENV]);
  if (origin !== undefined && typeof origin !== "string") {
    say(`dynjandi import: ${origin.error}`);
    return 2;
  }

  const reportShown = options.report ?? DEFAULT_REPORT;
  const reportPath = resolve(cwd, reportShown);
  // A dry run writes nothing. Otherwise the report must be writable before the first upload: an upload with no line
  // to record it would be uploaded again by the next run.
  if (!options.dryRun) {
    try {
      await appendFile(reportPath, "");
    } catch (error) {
      say(`dynjandi import: cannot write the report ${reportShown}: ${errorCode(error)}`);
      return 1;
    }
  }
  let imported: Set<string>;
  try {
    imported = await readImported(reportPath);
  } catch (error) {
    say(`dynjandi import: cannot read the report ${reportShown}: ${errorCode(error)}`);
    return 1;
  }

  const summary: ImportSummary = {
    dryRun: options.dryRun,
    imported: 0,
    skippedNotImage: 0,
    skippedAlreadyImported: 0,
    failed: 0,
    bytes: 0,
    ...(options.dryRun ? { wouldImport: 0, wouldBytes: 0 } : {}),
    report: options.dryRun ? null : reportShown,
    stopped: null,
  };
  const stop = await runPool({
    options,
    summary,
    imported,
    reportPath,
    say,
    uploadcare: { publicKey: credentials.publicKey, secretKey: credentials.secretKey },
    dynjandi: origin === undefined ? undefined : { origin, projectKey: credentials.projectKey },
    fetch: fetchApi,
    sleep,
  });
  summary.stopped = stop?.reason ?? null;
  if (stop !== undefined) say(`dynjandi import: stopped: ${stop.reason}`);

  io.stdout(`${redact(options.json ? JSON.stringify(summary) : sentence(summary))}\n`);
  if (stop !== undefined) return stop.exit;
  return summary.failed > 0 ? 1 : 0;
}

type Credentials =
  | { publicKey: Secret; secretKey: Secret; projectKey: Secret | undefined }
  | { missing: string[] };

// D3: the environment only. The Dynjandi key is not needed by a dry run, which uploads nothing.
function readCredentials(
  env: Record<string, string | undefined>,
  options: ImportOptions,
): Credentials {
  const publicKey = parseApiKey(env[UPLOADCARE_PUBLIC_KEY_ENV]);
  const secretKey = parseApiKey(env[UPLOADCARE_SECRET_KEY_ENV]);
  const projectKey = parseApiKey(env[DYNJANDI_PROJECT_KEY_ENV]);
  const missing = [
    ...(publicKey === undefined ? [UPLOADCARE_PUBLIC_KEY_ENV] : []),
    ...(secretKey === undefined ? [UPLOADCARE_SECRET_KEY_ENV] : []),
    ...(projectKey === undefined && !options.dryRun ? [DYNJANDI_PROJECT_KEY_ENV] : []),
  ];
  if (publicKey === undefined || secretKey === undefined || missing.length > 0) return { missing };
  return { publicKey, secretKey, projectKey };
}

// The project key goes to this origin, so plain http is accepted only for the machine itself, where `dynjandi dev`
// listens, and never for a host the key would cross a network to reach.
function parseOrigin(raw: string | undefined): string | { error: string } {
  const text = raw === undefined || raw === "" ? DEFAULT_ORIGIN : raw;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { error: `${DYNJANDI_ORIGIN_ENV} is not a URL` };
  }
  const loopback =
    url.hostname === "localhost" ||
    url.hostname === "[::1]" ||
    /^127(\.\d{1,3}){3}$/.test(url.hostname);
  if (url.username !== "" || url.password !== "") {
    return { error: `${DYNJANDI_ORIGIN_ENV} must not hold a user name or password` };
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) {
    return {
      error: `${DYNJANDI_ORIGIN_ENV} must be an https URL (http is accepted only for localhost), because the project key is sent to it`,
    };
  }
  return url.origin;
}

function errorCode(error: unknown): string {
  const code = typeof error === "object" && error !== null ? Reflect.get(error, "code") : undefined;
  return typeof code === "string" ? code : "unreadable";
}

function errorText(error: unknown): string {
  return printable(error instanceof Error ? error.message : String(error));
}

interface PoolInput {
  options: ImportOptions;
  summary: ImportSummary;
  imported: Set<string>;
  reportPath: string;
  say: (line: string) => void;
  uploadcare: { publicKey: Secret; secretKey: Secret };
  dynjandi: { origin: string; projectKey: Secret | undefined } | undefined;
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}

// `--concurrency` workers pull from one listing. A stop ends the pool: no worker pulls another file, and the ones in
// flight finish and are recorded (section 4). The first stop wins.
async function runPool(input: PoolInput): Promise<Stop | undefined> {
  const { options, summary, imported, say } = input;
  let stop: Stop | undefined;
  let limitReached = false;
  let attempted = 0;
  const halted = () => stop !== undefined || limitReached;
  const stopRun = (next: Stop) => {
    stop ??= next;
  };

  const listing = listFiles({
    publicKey: input.uploadcare.publicKey,
    secretKey: input.uploadcare.secretKey,
    fetch: input.fetch,
    sleep: input.sleep,
  });

  async function record(entry: Parameters<typeof appendReport>[1]): Promise<void> {
    await appendReport(input.reportPath, entry);
  }

  async function handle(file: UploadcareFile): Promise<void> {
    if (imported.has(file.uuid)) {
      summary.skippedAlreadyImported += 1;
      return;
    }
    if (!file.isImage) {
      summary.skippedNotImage += 1;
      say(`skipped ${file.uuid}: not an image`);
      if (!options.dryRun) {
        await record({
          uuid: file.uuid,
          status: "skipped",
          name: file.originalFilename,
          reason: "not an image",
        });
      }
      return;
    }
    if (options.limit !== undefined && attempted >= options.limit) {
      limitReached = true;
      return;
    }
    attempted += 1;
    if (options.dryRun) {
      summary.wouldImport = (summary.wouldImport ?? 0) + 1;
      summary.wouldBytes = (summary.wouldBytes ?? 0) + file.size;
      return;
    }
    await transfer(file);
  }

  async function fail(file: UploadcareFile, reason: string): Promise<void> {
    summary.failed += 1;
    say(`failed ${file.uuid}: ${reason}`);
    await record({
      uuid: file.uuid,
      status: "failed",
      name: file.originalFilename,
      reason: printable(reason),
    });
  }

  async function transfer(file: UploadcareFile): Promise<void> {
    const sink = input.dynjandi;
    if (sink === undefined || sink.projectKey === undefined) return;
    let bytes: Uint8Array;
    let downloadType: string | undefined;
    try {
      const download = await downloadOriginal(file.originalFileUrl, {
        fetch: input.fetch,
        sleep: input.sleep,
      });
      if (!download.ok) return await fail(file, `download answered ${download.status}`);
      bytes = download.bytes;
      downloadType = download.contentType;
    } catch (error) {
      return await fail(file, `download: ${errorText(error)}`);
    }
    let outcome: Awaited<ReturnType<typeof uploadFile>>;
    try {
      outcome = await uploadFile({
        origin: sink.origin,
        projectKey: sink.projectKey,
        bytes,
        name: file.originalFilename === "" ? file.uuid : file.originalFilename,
        contentType: imageType(file.mimeType) ?? imageType(downloadType),
        fetch: input.fetch,
        sleep: input.sleep,
      });
    } catch (error) {
      return await fail(file, `upload: ${errorText(error)}`);
    }
    if (outcome.kind === "imported") {
      summary.imported += 1;
      summary.bytes += bytes.length;
      say(`imported ${file.uuid} -> ${outcome.id}`);
      await record({
        uuid: file.uuid,
        status: "imported",
        // The id is the service's text; appendReport redacts reason and name, not this.
        id: redact(outcome.id),
        bytes: bytes.length,
        name: file.originalFilename,
      });
      return;
    }
    if (outcome.kind === "stop") {
      // Before the report write, which awaits: no worker may start a new file meanwhile, and a write that fails
      // must not replace this stop's exit. 401 is a refused credential (exit 3); a full quota or plan cap is not (D5, D10).
      stopRun({ reason: outcome.reason, exit: outcome.status === 401 ? 3 : 1 });
    }
    await fail(file, outcome.reason);
  }

  async function worker(): Promise<void> {
    while (!halted()) {
      let next: IteratorResult<Awaited<ReturnType<typeof listing.next>>["value"]>;
      try {
        next = await listing.next();
      } catch (error) {
        stopRun({
          reason: errorText(error),
          exit: error instanceof UploadcareError && error.kind === "auth" ? 3 : 1,
        });
        return;
      }
      if (next.done === true) return;
      // Pulled while another worker stopped the run: it is not started.
      if (halted()) return;
      const entry = next.value;
      try {
        if (entry.kind === "invalid") {
          summary.failed += 1;
          say(`failed entry ${entry.position}: ${entry.reason}`);
        } else {
          await handle(entry.file);
        }
      } catch (error) {
        // Only the report can throw here, and without it a restart would upload this file again.
        stopRun({ reason: `cannot write the report: ${errorCode(error)}`, exit: 1 });
      }
    }
  }

  await Promise.all(Array.from({ length: options.concurrency }, () => worker()));
  await listing.return(undefined);
  return stop;
}

// Only an image type is passed on: both values are Uploadcare's words, and a listing must not get `text/html` stored.
const IMAGE_TYPE = /^image\/[a-z0-9.+-]+$/i;
function imageType(type: string | undefined): string | undefined {
  return type !== undefined && IMAGE_TYPE.test(type) ? type : undefined;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function sentence(summary: ImportSummary): string {
  const skipped = summary.skippedNotImage + summary.skippedAlreadyImported;
  const tail = `skipped ${skipped} (${summary.skippedNotImage} not an image, ${summary.skippedAlreadyImported} already imported), ${summary.failed} failed.`;
  const lines = summary.dryRun
    ? [
        `Dry run: ${plural(summary.wouldImport ?? 0, "file")} (${summary.wouldBytes ?? 0} bytes) would be imported, ${tail}`,
        "Nothing was downloaded, uploaded or written.",
      ]
    : [
        `Imported ${plural(summary.imported, "file")} (${summary.bytes} bytes), ${tail}`,
        `Report: ${summary.report}`,
        "The files have new ids, not their Uploadcare ones: the report maps each Uploadcare UUID to its new id.",
      ];
  if (summary.stopped !== null) lines.push(`The run stopped: ${summary.stopped}.`);
  return lines.join("\n");
}
