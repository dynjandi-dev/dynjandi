import { appendFile, open, readFile } from "node:fs/promises";
import { redact } from "../setup/secret.js";

// D8: the report is JSON Lines, one object per file, written as the file finishes. An interruption leaves a valid
// file; a re-run reads it and skips every `imported` uuid. It is also the mapping from an Uploadcare UUID to the new
// id, and it holds filenames and ids, never a credential.

export type ReportStatus = "imported" | "skipped" | "failed";

export interface ReportEntry {
  /** The Uploadcare UUID. */
  uuid: string;
  status: ReportStatus;
  /** The Dynjandi id, for `imported`. */
  id?: string;
  bytes?: number;
  name?: string;
  reason?: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// `noPropertyAccessFromIndexSignature` wants brackets and Biome wants dots for a literal key, so the key is a variable.
function field(record: Record<string, unknown>, key: string): unknown {
  return record[key];
}

/**
 * The uuids the report says were imported, lowercased. A missing file is an empty set (a first run). A line that
 * does not parse, and so the torn last line a crash leaves, is ignored; so is a line that is not an `imported`
 * entry with a UUID. Any other read failure throws: guessing "nothing imported" would upload everything twice.
 */
export async function readImported(path: string): Promise<Set<string>> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (isRecord(error) && field(error, "code") === "ENOENT") return new Set();
    throw error;
  }
  const imported = new Set<string>();
  for (const line of text.split("\n")) {
    let entry: unknown;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    if (!isRecord(entry) || field(entry, "status") !== "imported") continue;
    const uuid = field(entry, "uuid");
    if (typeof uuid === "string" && UUID_PATTERN.test(uuid)) imported.add(uuid.toLowerCase());
  }
  return imported;
}

// Appends from the pool run one after another, so two lines never interleave and the torn-line check below is
// never racing a write.
let queue: Promise<unknown> = Promise.resolve();

async function write(path: string, line: string): Promise<void> {
  const handle = await open(path, "a+");
  try {
    // A crash can leave a last line with no newline; this entry must start on a line of its own.
    const { size } = await handle.stat();
    let prefix = "";
    if (size > 0) {
      const last = Buffer.alloc(1);
      await handle.read(last, 0, 1, size - 1);
      if (last[0] !== 0x0a) prefix = "\n";
    }
    await appendFile(handle, `${prefix}${line}\n`);
    // Flushed, so a crash right after this returns still leaves the line on disk.
    await handle.sync();
  } finally {
    await handle.close();
  }
}

/**
 * Appends one entry as one line and flushes it. `reason` and `name` pass through `redact`, so no credential reaches
 * the file even if a message carried one.
 */
export function appendReport(path: string, entry: ReportEntry): Promise<void> {
  const safe: ReportEntry = { ...entry };
  if (safe.reason !== undefined) safe.reason = redact(safe.reason);
  if (safe.name !== undefined) safe.name = redact(safe.name);
  const done = queue.then(() => write(path, JSON.stringify(safe)));
  queue = done.catch(() => undefined);
  return done;
}
