import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { appendReport, readImported } from "../../src/import/report.js";
import { Secret } from "../../src/setup/secret.js";

// Expected values come from D8 (read 2026-12-06): one JSON object per line, `{uuid, status, id?, bytes?, name?,
// reason?}`, `status` one of imported, skipped, failed; written as each file finishes; a re-run skips every
// `imported` uuid; an interruption leaves a valid file, so a torn last line and a line that cannot be parsed are
// ignored. The phase scope adds: the file holds no credential.

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

let dir: string;
let path: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "dynjandi-report-"));
  path = join(dir, "report.jsonl");
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("readImported", () => {
  it("is empty when there is no report yet", async () => {
    expect(await readImported(path)).toEqual(new Set());
  });

  it("holds the uuid of every imported line, and only those", async () => {
    const lines = [
      JSON.stringify({ uuid: A, status: "imported", id: "x", bytes: 3, name: "a.jpg" }),
      JSON.stringify({ uuid: B, status: "failed", reason: "400: No file provided" }),
      JSON.stringify({ uuid: C, status: "skipped", reason: "not an image" }),
    ];
    await writeFile(path, `${lines.join("\n")}\n`);
    expect(await readImported(path)).toEqual(new Set([A]));
  });

  it("still yields the earlier ids when the last line is torn by a crash", async () => {
    const whole = JSON.stringify({ uuid: A, status: "imported", id: "x" });
    const torn = JSON.stringify({ uuid: B, status: "imported", id: "y" }).slice(0, 25);
    await writeFile(path, `${whole}\n${torn}`);
    expect(await readImported(path)).toEqual(new Set([A]));
  });

  it("ignores a line it cannot parse or that is not a report entry, and goes on", async () => {
    await writeFile(
      path,
      [
        "not json",
        "",
        "[1,2]",
        "null",
        JSON.stringify({ uuid: 5, status: "imported" }),
        JSON.stringify({ uuid: "not-a-uuid", status: "imported" }),
        JSON.stringify({ status: "imported" }),
        JSON.stringify({ uuid: C, status: "imported", id: "z" }),
      ].join("\n"),
    );
    expect(await readImported(path)).toEqual(new Set([C]));
  });

  it("compares uuids in lowercase", async () => {
    await writeFile(
      path,
      `${JSON.stringify({ uuid: A.toUpperCase(), status: "imported", id: "x" })}\n`,
    );
    expect(await readImported(path)).toEqual(new Set([A]));
  });

  it("throws for a failure that is not a missing file", async () => {
    await expect(readImported(dir)).rejects.toThrow();
  });
});

describe("appendReport", () => {
  it("writes one JSON line per entry, in order, and creates the file", async () => {
    await appendReport(path, { uuid: A, status: "imported", id: "x", bytes: 3, name: "a.jpg" });
    await appendReport(path, {
      uuid: B,
      status: "failed",
      reason: "413: File exceeds maximum allowed size",
    });
    const lines = (await readFile(path, "utf8")).split("\n");
    expect(lines.at(-1)).toBe("");
    expect(lines.slice(0, -1).map((line) => JSON.parse(line))).toEqual([
      { uuid: A, status: "imported", id: "x", bytes: 3, name: "a.jpg" },
      { uuid: B, status: "failed", reason: "413: File exceeds maximum allowed size" },
    ]);
  });

  it("what it appended is what readImported reads back", async () => {
    await appendReport(path, { uuid: A, status: "imported", id: "x" });
    await appendReport(path, { uuid: B, status: "skipped", reason: "not an image" });
    expect(await readImported(path)).toEqual(new Set([A]));
  });

  it("keeps every line whole when many appends are in flight at once", async () => {
    const uuids = Array.from(
      { length: 50 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    );
    await Promise.all(
      uuids.map((uuid) => appendReport(path, { uuid, status: "imported", id: uuid })),
    );
    expect(await readImported(path)).toEqual(new Set(uuids));
  });

  it("starts a new line after a torn one instead of gluing onto it", async () => {
    const torn = JSON.stringify({ uuid: A, status: "imported", id: "x" }).slice(0, 20);
    await writeFile(path, torn);
    await appendReport(path, { uuid: B, status: "imported", id: "y" });
    expect(await readImported(path)).toEqual(new Set([B]));
  });

  it("never writes a credential, even one a reason or a name carries", async () => {
    const key = new Secret("pk-report-0123456789");
    await appendReport(path, {
      uuid: A,
      status: "failed",
      reason: `refused ${key.reveal()}`,
      name: `${key.reveal()}.jpg`,
    });
    const text = await readFile(path, "utf8");
    expect(text).not.toContain(key.reveal());
    expect(text).toContain("[redacted]");
  });
});
