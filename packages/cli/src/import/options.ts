import { parseArgs } from "node:util";
import { UsageError } from "../errors.js";

export interface ImportOptions {
  source: "uploadcare";
  /** `--concurrency`, 1 to 16 (D7). */
  concurrency: number;
  /** `--limit`: stop after this many files have been attempted (D9). */
  limit: number | undefined;
  /** `--report`, as given: relative to the working directory. `undefined` is `dynjandi-import.jsonl` (D8). */
  report: string | undefined;
  dryRun: boolean;
  json: boolean;
}

export type ImportCommand = { kind: "help" } | { kind: "run"; options: ImportOptions };

export const DEFAULT_REPORT = "dynjandi-import.jsonl";
const DEFAULT_CONCURRENCY = 4;
const MAX_CONCURRENCY = 16;
const SOURCES = ["uploadcare"];

export const IMPORT_HELP = `Usage: dynjandi import uploadcare [options]

Copy the stored files of an Uploadcare project into your Dynjandi project: list them, download each original and
upload it. Run it once with --dry-run first. Nothing is deleted or changed in Uploadcare.

The credentials come from the environment, never from an option, because an option lands in the process list and the
shell history:
  UPLOADCARE_PUBLIC_KEY   your Uploadcare project's public key
  UPLOADCARE_SECRET_KEY   its secret key (sent to api.uploadcare.com only)
  DYNJANDI_PROJECT_KEY    the Dynjandi project key (sent to the Dynjandi origin only); "dynjandi setup" writes it
  DYNJANDI_ORIGIN         the Dynjandi origin; default https://cdn.dynjandi.dev

The files get new Dynjandi ids. Each result is appended to a report as one JSON line, {uuid, status, id, bytes,
name, reason}, as the file finishes; it maps every Uploadcare UUID to its new id. Run the command again after an
interruption: files the report says were imported are skipped. Files that are not images are skipped and not
downloaded.

Options:
  --concurrency <n>   files in flight at once, 1 to 16 (default 4); each is held in memory
  --limit <n>         stop after n files have been attempted, for a trial run
  --report <path>     where to write the report (default dynjandi-import.jsonl, in the working directory)
  --dry-run           list, then say how many files and bytes would move; download, upload and write nothing
  --json              print the summary as one JSON object; progress lines go to stderr either way
  --help              print this help

Exit codes: 0 every file imported or skipped, 1 a file failed or the run stopped (a full storage quota, a failed
listing), 2 usage error, 3 a credential is missing or refused (Uploadcare or Dynjandi).

Examples:
  dynjandi import uploadcare --dry-run     see what would move
  dynjandi import uploadcare --limit 2     a trial run of two files
  dynjandi import uploadcare               the whole project
`;

// An option that would put a credential in the process list is named, not just rejected as unknown (D3). The value
// the person gave is never in the message.
const KEY_OPTIONS: ReadonlyArray<readonly [string, string]> = [
  ["--public-key", "UPLOADCARE_PUBLIC_KEY"],
  ["--secret-key", "UPLOADCARE_SECRET_KEY"],
  ["--project-key", "DYNJANDI_PROJECT_KEY"],
];
const OTHER_KEY_OPTIONS = ["--api-key", "--key", "--token", "--secret"];

function refuseKeyOptions(args: string[]): void {
  const named = (arg: string, option: string) => arg === option || arg.startsWith(`${option}=`);
  for (const [option, variable] of KEY_OPTIONS) {
    if (args.some((arg) => named(arg, option))) {
      throw new UsageError(
        `there is no ${option} option: set the ${variable} environment variable instead`,
      );
    }
  }
  for (const option of OTHER_KEY_OPTIONS) {
    if (args.some((arg) => named(arg, option))) {
      throw new UsageError(
        `there is no ${option} option: set UPLOADCARE_PUBLIC_KEY, UPLOADCARE_SECRET_KEY and DYNJANDI_PROJECT_KEY in the environment instead`,
      );
    }
  }
}

function wholeNumber(text: string): number | undefined {
  return /^\d{1,9}$/.test(text) ? Number(text) : undefined;
}

/** Throws `UsageError` for anything `dynjandi import` does not accept. */
export function parseImportOptions(args: string[]): ImportCommand {
  refuseKeyOptions(args);
  let parsed: ReturnType<typeof readArgs>;
  try {
    parsed = readArgs(args);
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
  const { values, positionals } = parsed;
  if (values.help === true) return { kind: "help" };

  const [source, ...extra] = positionals;
  if (source === undefined) {
    throw new UsageError(`say which source to import from: ${SOURCES.join(", ")}`);
  }
  if (!SOURCES.includes(source)) {
    throw new UsageError(`unknown source "${source}": the only source is ${SOURCES.join(", ")}`);
  }
  if (extra.length > 0) {
    throw new UsageError(`unexpected argument "${extra[0]}": give the source once`);
  }

  let concurrency = DEFAULT_CONCURRENCY;
  if (values.concurrency !== undefined) {
    const n = wholeNumber(values.concurrency);
    if (n === undefined || n < 1 || n > MAX_CONCURRENCY) {
      throw new UsageError(`--concurrency must be a whole number from 1 to ${MAX_CONCURRENCY}`);
    }
    concurrency = n;
  }
  let limit: number | undefined;
  if (values.limit !== undefined) {
    limit = wholeNumber(values.limit);
    if (limit === undefined || limit < 1) {
      throw new UsageError("--limit must be a whole number of at least 1");
    }
  }
  if (values.report === "") throw new UsageError("--report must not be empty");

  return {
    kind: "run",
    options: {
      source: "uploadcare",
      concurrency,
      limit,
      report: values.report,
      dryRun: values["dry-run"] === true,
      json: values.json === true,
    },
  };
}

function readArgs(args: string[]) {
  return parseArgs({
    args,
    strict: true,
    allowPositionals: true,
    options: {
      concurrency: { type: "string" },
      limit: { type: "string" },
      report: { type: "string" },
      "dry-run": { type: "boolean" },
      json: { type: "boolean" },
      help: { type: "boolean" },
    },
  });
}
