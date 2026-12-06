import { mkdirSync, rmSync } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { main } from "../../src/cli.js";
import { runImport } from "../../src/import/run.js";
import { uploadcareFile } from "../support/uploadcare-stub.js";

// Expected values come from the plan (read 2026-12-06), not from the code under test:
// - D3: the four environment variables; a missing credential is exit 3 naming the variable, before any request;
// - D5: 401 stops the run (exit 3), 402 and the quota 413 stop it (exit 1), any other refusal of this file is `failed`
//   and the run goes on; D10: exit 0 all imported or skipped, 1 a failure or a stop, 2 usage, 3 a credential;
// - D7: never more than --concurrency files in flight; default 4;
// - D8: the report is JSON Lines, `{uuid, status, id?, bytes?, name?, reason?}`, appended as each file finishes, and a
//   re-run skips every `imported` uuid; D9: --dry-run lists only, --limit stops after n attempted, --json is one object;
// - section 4: one progress line per file on stderr (`imported <uuid> -> <id>`, `failed <uuid>: <reason>`), the
//   summary on stdout; a not-an-image file is skipped and not downloaded;
// - section 2: each secret goes to its own host only, and none is in any output or in the report.
// Every stub id is a function of the uploaded file's name, so the report's ids are written here by hand.

const PUBLIC_KEY = "ucpub_seeded_0123456789";
const SECRET_KEY = "ucsec_seeded_abcdefghij";
const PROJECT_KEY = "dynkey_seeded_zyxwvutsrq";
const SECRETS = [PUBLIC_KEY, SECRET_KEY, PROJECT_KEY];
const ENV = {
  UPLOADCARE_PUBLIC_KEY: PUBLIC_KEY,
  UPLOADCARE_SECRET_KEY: SECRET_KEY,
  DYNJANDI_PROJECT_KEY: PROJECT_KEY,
};

function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function image(n: number, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return uploadcareFile({
    uuid: uuid(n),
    original_filename: `photo-${n}.jpg`,
    original_file_url: `https://ucarecdn.com/${uuid(n)}/photo-${n}.jpg`,
    size: 100 + n,
    ...overrides,
  });
}

interface Seen {
  method: string;
  url: string;
  headers: Headers;
  name?: string;
  type?: string;
}

type UploadAnswer = (call: number, name: string) => Response | undefined;

interface World {
  pages: unknown[][];
  /** Answers a download by uuid; default 200 with the uuid's bytes. */
  download?: (uuidText: string) => Response | undefined;
  upload?: UploadAnswer;
  /** Wait inside each download and upload, so several are in flight together. */
  delayMs?: number;
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function setupWorld(world: World) {
  const requests: Seen[] = [];
  const sleeps: number[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  let uploads = 0;
  const pause = () => new Promise((resolve) => setTimeout(resolve, world.delayMs ?? 1));

  const fetchStub = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const headers = new Headers(init?.headers);
    const request: Seen = { method: init?.method ?? "GET", url: url.href, headers };
    requests.push(request);

    if (url.host === "api.uploadcare.com") {
      const page = Number(url.searchParams.get("page") ?? "1");
      const results = world.pages[page - 1] ?? [];
      const next =
        page < world.pages.length
          ? `https://api.uploadcare.com/files/?${new URLSearchParams({ page: String(page + 1) })}`
          : null;
      return json(200, { next, previous: null, total: 0, per_page: results.length, results });
    }
    if (url.host === "ucarecdn.com") {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await pause();
      const id = url.pathname.split("/")[1] ?? "";
      const scripted = world.download?.(id);
      if (scripted !== undefined) {
        inFlight -= 1;
        return scripted;
      }
      return new Response(new Uint8Array([1, 2, 3, 4, 5, 6, 7]), {
        status: 200,
        headers: { "Content-Type": "image/jpeg" },
      });
    }
    if (url.host === "cdn.dynjandi.test" || url.host === "cdn.dynjandi.dev") {
      await pause();
      inFlight -= 1;
      uploads += 1;
      const form = init?.body as FormData;
      const name = (form.get("file") as File).name;
      request.name = name;
      request.type = (form.get("file") as File).type;
      const scripted = world.upload?.(uploads, name);
      if (scripted !== undefined) return scripted;
      return json(201, { file: `new-${name}`, id: `new-${name}`, url: `/new-${name}` });
    }
    throw new Error(`unexpected request to ${url.href}`);
  }) as typeof fetch;

  return {
    fetch: fetchStub,
    requests,
    sleeps,
    sleep: async (ms: number) => {
      sleeps.push(ms);
    },
    maxInFlight: () => maxInFlight,
    downloads: () => requests.filter((r) => r.url.startsWith("https://ucarecdn.com/")),
    uploads: () => requests.filter((r) => r.method === "POST"),
    listings: () => requests.filter((r) => r.url.startsWith("https://api.uploadcare.com/")),
  };
}

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "dynjandi-import-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

interface Result {
  code: number;
  stdout: string;
  stderr: string;
  report: string | undefined;
  world: ReturnType<typeof setupWorld>;
}

async function run(
  args: string[],
  world: World,
  env: Record<string, string | undefined> = { ...ENV },
  reuse?: ReturnType<typeof setupWorld>,
): Promise<Result> {
  const wired = reuse ?? setupWorld(world);
  const out: string[] = [];
  const err: string[] = [];
  const code = await runImport(
    ["uploadcare", ...args],
    { stdout: (t) => out.push(t), stderr: (t) => err.push(t) },
    {
      fetch: wired.fetch,
      env: { DYNJANDI_ORIGIN: "https://cdn.dynjandi.test", ...env },
      cwd: dir,
      sleep: wired.sleep,
    },
  );
  const reportPath = join(
    dir,
    args.includes("--report") ? "custom.jsonl" : "dynjandi-import.jsonl",
  );
  const report = await readFile(reportPath, "utf8").catch(() => undefined);
  return { code, stdout: out.join(""), stderr: err.join(""), report, world: wired };
}

interface ReportLine {
  uuid: string;
  status: string;
  id?: string;
  bytes?: number;
  name?: string;
  reason?: string;
}

function reportLines(result: Result): ReportLine[] {
  return (result.report ?? "")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as ReportLine);
}

function everything(result: Result): string {
  return `${result.stdout}\n${result.stderr}\n${result.report ?? ""}`;
}

describe("runImport: credentials", () => {
  it("exits 3 naming UPLOADCARE_SECRET_KEY when it is missing, with no request and no report", async () => {
    const result = await run(
      [],
      { pages: [[image(1)]] },
      { ...ENV, UPLOADCARE_SECRET_KEY: undefined },
    );
    expect(result.code).toBe(3);
    expect(result.stderr).toContain("UPLOADCARE_SECRET_KEY");
    expect(result.world.requests).toHaveLength(0);
    expect(result.report).toBeUndefined();
    expect(everything(result)).not.toContain(PROJECT_KEY);
  });

  it("names every missing variable, and never a value", async () => {
    const result = await run(
      [],
      { pages: [] },
      {
        UPLOADCARE_PUBLIC_KEY: undefined,
        UPLOADCARE_SECRET_KEY: "",
        DYNJANDI_PROJECT_KEY: undefined,
      },
    );
    expect(result.code).toBe(3);
    for (const name of ["UPLOADCARE_PUBLIC_KEY", "UPLOADCARE_SECRET_KEY", "DYNJANDI_PROJECT_KEY"]) {
      expect(result.stderr).toContain(name);
    }
    expect(result.world.requests).toHaveLength(0);
  });

  it("does not need the Dynjandi key for --dry-run, which uploads nothing", async () => {
    const result = await run(
      ["--dry-run"],
      { pages: [[image(1)]] },
      { ...ENV, DYNJANDI_PROJECT_KEY: undefined },
    );
    expect(result.code).toBe(0);
  });

  it("refuses a Dynjandi origin that would send the key over plain http to a remote host", async () => {
    const result = await run(
      [],
      { pages: [[image(1)]] },
      { ...ENV, DYNJANDI_ORIGIN: "http://cdn.example.com" },
    );
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("DYNJANDI_ORIGIN");
    expect(result.world.requests).toHaveLength(0);
  });

  it("accepts plain http to the loopback, where dynjandi dev listens", async () => {
    const result = await run(
      [],
      { pages: [[]] },
      { ...ENV, DYNJANDI_ORIGIN: "http://127.0.0.1:8787" },
    );
    expect(result.code).toBe(0);
  });

  it("exits 3 when Uploadcare refuses the keys", async () => {
    const world = setupWorld({ pages: [] });
    const refusing = (async () =>
      json(401, { detail: "Incorrect authentication credentials." })) as unknown as typeof fetch;
    const out: string[] = [];
    const err: string[] = [];
    const code = await runImport(
      ["uploadcare"],
      { stdout: (t) => out.push(t), stderr: (t) => err.push(t) },
      {
        fetch: refusing,
        env: ENV,
        cwd: dir,
        sleep: world.sleep,
      },
    );
    expect(code).toBe(3);
    expect(err.join("")).toContain("Uploadcare");
  });
});

describe("runImport: the happy path", () => {
  it("imports every image, writes the report line by line, and sends each secret to its own host", async () => {
    const result = await run([], {
      pages: [[image(1), image(2)], [image(3)]],
    });
    expect(result.code).toBe(0);
    // Lines are written as files finish, so their order is not the listing's.
    expect(reportLines(result)).toHaveLength(3);
    for (const n of [1, 2, 3]) {
      expect(reportLines(result)).toContainEqual({
        uuid: uuid(n),
        status: "imported",
        id: `new-photo-${n}.jpg`,
        bytes: 7,
        name: `photo-${n}.jpg`,
      });
    }
    for (const n of [1, 2, 3]) {
      expect(result.stderr).toContain(`imported ${uuid(n)} -> new-photo-${n}.jpg`);
    }
    // 3 files of 7 bytes
    expect(result.stdout).toContain("3");
    expect(result.stdout).toContain("21 bytes");
    expect(result.stdout).toContain("dynjandi-import.jsonl");
    expect(result.stdout).toMatch(/new ids/i);

    // Uploadcare's secret reaches api.uploadcare.com only; the project key reaches the Dynjandi origin only.
    for (const request of result.world.requests) {
      const host = new URL(request.url).host;
      const auth = request.headers.get("Authorization");
      const key = request.headers.get("X-Project-Key");
      if (host === "api.uploadcare.com") {
        expect(auth).toBe(`Uploadcare.Simple ${PUBLIC_KEY}:${SECRET_KEY}`);
        expect(key).toBeNull();
      } else if (host === "ucarecdn.com") {
        expect(auth).toBeNull();
        expect(key).toBeNull();
      } else {
        expect(host).toBe("cdn.dynjandi.test");
        expect(key).toBe(PROJECT_KEY);
        expect(auth).toBeNull();
      }
    }
  });

  it("defaults the origin to https://cdn.dynjandi.dev", async () => {
    const result = await run([], { pages: [[image(1)]] }, { ...ENV, DYNJANDI_ORIGIN: undefined });
    expect(result.code).toBe(0);
    expect(result.world.uploads().map((r) => r.url)).toEqual(["https://cdn.dynjandi.dev/upload"]);
  });

  it("uploads each file with an image media type only: the listing's, else the download's, else none", async () => {
    const download = (type: string) => () =>
      new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "Content-Type": type } });
    // A new uuid each time: the report of the run before would skip a repeated one.
    let n = 0;
    const typeOf = async (listed: string, served: string) => {
      n += 1;
      const result = await run([], {
        pages: [[image(n, { mime_type: listed })]],
        download: download(served),
      });
      return result.world.uploads()[0]?.type;
    };
    expect(await typeOf("image/png", "image/jpeg")).toBe("image/png");
    expect(await typeOf("text/html", "image/jpeg")).toBe("image/jpeg");
    expect(await typeOf("text/html", "text/html")).toBe("");
  });

  it("skips a file that is not an image without downloading it, and says so in the report", async () => {
    const result = await run([], {
      pages: [
        [
          image(1),
          image(2, {
            is_image: false,
            mime_type: "application/pdf",
            original_filename: "menu.pdf",
          }),
        ],
      ],
    });
    expect(result.code).toBe(0);
    expect(result.world.downloads()).toHaveLength(1);
    expect(reportLines(result)).toContainEqual({
      uuid: uuid(2),
      status: "skipped",
      name: "menu.pdf",
      reason: "not an image",
    });
    expect(result.stdout).toContain("1 not an image");
  });

  it("names the file's uuid when it has no original filename", async () => {
    const result = await run([], { pages: [[image(1, { original_filename: "" })]] });
    expect(result.world.uploads()[0]?.name).toBe(uuid(1));
  });

  it("writes the report where --report says, relative to the working directory", async () => {
    const result = await run(["--report", "custom.jsonl"], { pages: [[image(1)]] });
    expect(result.report).toContain(uuid(1));
    expect(result.stdout).toContain("custom.jsonl");
  });

  it("prints the summary as one JSON object with --json, and progress on stderr", async () => {
    const result = await run(["--json"], { pages: [[image(1), image(2, { is_image: false })]] });
    expect(result.code).toBe(0);
    const summary = JSON.parse(result.stdout) as Record<string, unknown>;
    expect(summary).toMatchObject({
      dryRun: false,
      imported: 1,
      skippedNotImage: 1,
      skippedAlreadyImported: 0,
      failed: 0,
      bytes: 7,
      report: "dynjandi-import.jsonl",
      stopped: null,
    });
    expect(result.stderr).toContain(`imported ${uuid(1)}`);
  });
});

describe("runImport: resuming", () => {
  it("skips what a first run imported, with no download or upload", async () => {
    const world = setupWorld({ pages: [[image(1), image(2)]] });
    const first = await run([], { pages: [] }, ENV, world);
    expect(first.code).toBe(0);
    const before = world.requests.length;
    const uploadsBefore = world.uploads().length;
    expect(uploadsBefore).toBe(2);

    const second = await run([], { pages: [] }, ENV, world);
    expect(second.code).toBe(0);
    expect(world.uploads()).toHaveLength(uploadsBefore);
    expect(world.downloads()).toHaveLength(2);
    // only the listing was requested again
    expect(world.requests.length - before).toBe(1);
    expect(reportLines(second)).toHaveLength(2);
    expect(second.stdout).toContain("2 already imported");
  });

  it("retries a file the report holds as failed", async () => {
    await writeFile(
      join(dir, "dynjandi-import.jsonl"),
      `${JSON.stringify({ uuid: uuid(1), status: "failed", reason: "503" })}\n`,
    );
    const result = await run([], { pages: [[image(1)]] });
    expect(result.world.uploads()).toHaveLength(1);
    expect(result.code).toBe(0);
  });

  it("carries on after a torn last line in the report", async () => {
    await writeFile(
      join(dir, "dynjandi-import.jsonl"),
      `${JSON.stringify({ uuid: uuid(1), status: "imported", id: "x" })}\n{"uuid":"${uuid(2)}","sta`,
    );
    const result = await run([], { pages: [[image(1), image(2)]] });
    expect(result.world.uploads().map((r) => r.name)).toEqual(["photo-2.jpg"]);
    expect(result.code).toBe(0);
  });
});

describe("runImport: --dry-run and --limit", () => {
  it("lists only: no download, no upload, no report; counts files and bytes", async () => {
    const result = await run(["--dry-run"], {
      pages: [[image(1), image(2), image(3, { is_image: false })]],
    });
    expect(result.code).toBe(0);
    expect(result.world.downloads()).toHaveLength(0);
    expect(result.world.uploads()).toHaveLength(0);
    expect(result.world.listings()).toHaveLength(1);
    expect(result.report).toBeUndefined();
    await expect(stat(join(dir, "dynjandi-import.jsonl"))).rejects.toThrow();
    // sizes 101 + 102, from the listing
    expect(result.stdout).toContain("2 files");
    expect(result.stdout).toContain("203 bytes");
    expect(result.stdout).toContain("1 not an image");
  });

  it("reports the dry run in --json, and does not count what an earlier run imported", async () => {
    await writeFile(
      join(dir, "dynjandi-import.jsonl"),
      `${JSON.stringify({ uuid: uuid(1), status: "imported", id: "x" })}\n`,
    );
    const result = await run(["--dry-run", "--json"], { pages: [[image(1), image(2)]] });
    expect(JSON.parse(result.stdout)).toMatchObject({
      dryRun: true,
      wouldImport: 1,
      wouldBytes: 102,
      skippedAlreadyImported: 1,
      imported: 0,
      report: null,
    });
  });

  it("--limit 2 attempts two files", async () => {
    const result = await run(["--limit", "2"], {
      pages: [[image(1), image(2), image(3), image(4), image(5)]],
    });
    expect(result.code).toBe(0);
    expect(result.world.downloads()).toHaveLength(2);
    expect(result.world.uploads()).toHaveLength(2);
    expect(reportLines(result)).toHaveLength(2);
  });

  it("does not count a skipped file against --limit", async () => {
    const result = await run(["--limit", "1"], {
      pages: [[image(1, { is_image: false }), image(2), image(3)]],
    });
    expect(result.world.uploads().map((r) => r.name)).toEqual(["photo-2.jpg"]);
  });
});

describe("runImport: concurrency (D7)", () => {
  it("never has more than --concurrency files in flight, and does reach it", async () => {
    const pages = [Array.from({ length: 9 }, (_, i) => image(i + 1))];
    const result = await run(["--concurrency", "3"], { pages, delayMs: 5 });
    expect(result.code).toBe(0);
    expect(result.world.uploads()).toHaveLength(9);
    expect(result.world.maxInFlight()).toBe(3);
  });

  it("defaults to 4", async () => {
    const pages = [Array.from({ length: 12 }, (_, i) => image(i + 1))];
    const result = await run([], { pages, delayMs: 5 });
    expect(result.world.maxInFlight()).toBe(4);
  });

  it("is one at a time with --concurrency 1", async () => {
    const pages = [Array.from({ length: 4 }, (_, i) => image(i + 1))];
    const result = await run(["--concurrency", "1"], { pages, delayMs: 2 });
    expect(result.world.maxInFlight()).toBe(1);
  });
});

describe("runImport: a stop (D5)", () => {
  it("stops on a 401 from Dynjandi: exit 3, later files untouched, the key's variable named", async () => {
    const result = await run(["--concurrency", "1"], {
      pages: [[image(1), image(2), image(3), image(4)]],
      upload: () => json(401, { error: "Invalid project key" }),
    });
    expect(result.code).toBe(3);
    expect(result.world.downloads()).toHaveLength(1);
    expect(result.world.uploads()).toHaveLength(1);
    expect(result.stderr).toContain("DYNJANDI_PROJECT_KEY");
    expect(result.stdout).toContain("stopped");
  });

  it("lets files already in flight finish and records them, but starts no new one", async () => {
    const result = await run(["--concurrency", "2"], {
      pages: [[image(1), image(2), image(3), image(4), image(5)]],
      upload: (call) => (call === 1 ? json(401, { error: "Invalid project key" }) : undefined),
    });
    expect(result.code).toBe(3);
    expect(result.world.downloads()).toHaveLength(2);
    expect(result.world.uploads()).toHaveLength(2);
    const lines = reportLines(result);
    expect(lines.filter((l) => l.status === "imported")).toHaveLength(1);
    expect(lines.filter((l) => l.status === "failed")).toHaveLength(1);
  });

  it("keeps a 401's exit 3 when the report cannot record the refused file", async () => {
    const reportPath = () => join(dir, "dynjandi-import.jsonl");
    const result = await run(["--concurrency", "2"], {
      pages: [[image(1), image(2), image(3), image(4)]],
      upload: (call) => {
        if (call !== 1) return undefined;
        // The report becomes unwritable as the 401 arrives, so recording the failure throws.
        rmSync(reportPath(), { force: true });
        mkdirSync(reportPath());
        return json(401, { error: "Invalid project key" });
      },
    });
    expect(result.code).toBe(3);
    expect(result.stderr).toContain("DYNJANDI_PROJECT_KEY");
    // Only the two files in flight when the key was refused were started.
    expect(result.world.uploads()).toHaveLength(2);
  });

  it.each([
    ["402", () => json(402, { error: "Plan cap reached" })],
    ["the quota 413", () => json(413, { error: "File exceeds project storage quota" })],
  ])("stops on %s with exit 1", async (_name, answer) => {
    const result = await run(["--concurrency", "1"], {
      pages: [[image(1), image(2), image(3)]],
      upload: answer,
    });
    expect(result.code).toBe(1);
    expect(result.world.uploads()).toHaveLength(1);
    expect(result.stdout).toContain("stopped");
  });

  it("stops on Uploadcare's 401 while listing: exit 3", async () => {
    const world = setupWorld({ pages: [[image(1)]] });
    const failing = (async (input: string | URL | Request, init?: RequestInit) =>
      new URL(String(input)).host === "api.uploadcare.com"
        ? json(401, { detail: "no" })
        : world.fetch(input, init)) as typeof fetch;
    const out: string[] = [];
    const code = await runImport(
      ["uploadcare"],
      { stdout: (t) => out.push(t), stderr: () => {} },
      {
        fetch: failing,
        env: ENV,
        cwd: dir,
        sleep: world.sleep,
      },
    );
    expect(code).toBe(3);
    expect(world.requests).toHaveLength(0);
  });

  it("stops with exit 1 when the listing fails part-way, after the files already listed", async () => {
    const world = setupWorld({ pages: [[image(1)], [image(2)]] });
    const flaky = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.host === "api.uploadcare.com" && url.searchParams.get("page") === "2") {
        return json(400, { detail: "bad" });
      }
      return world.fetch(input, init);
    }) as typeof fetch;
    const out: string[] = [];
    const err: string[] = [];
    const code = await runImport(
      ["uploadcare"],
      { stdout: (t) => out.push(t), stderr: (t) => err.push(t) },
      {
        fetch: flaky,
        env: ENV,
        cwd: dir,
        sleep: world.sleep,
      },
    );
    expect(code).toBe(1);
    expect(world.uploads()).toHaveLength(1);
    expect(err.join("")).toContain("Uploadcare");
  });
});

describe("runImport: one file's failure does not end the run (D5)", () => {
  it("records a 400 and a 413 about this file as failed and imports the rest, exit 1", async () => {
    const result = await run(["--concurrency", "1"], {
      pages: [[image(1), image(2), image(3)]],
      upload: (call) =>
        call === 1
          ? json(400, { error: "Not a supported image" })
          : call === 2
            ? json(413, { error: "File exceeds maximum allowed size" })
            : undefined,
    });
    expect(result.code).toBe(1);
    expect(result.world.uploads()).toHaveLength(3);
    const lines = reportLines(result);
    expect(lines.map((l) => l.status)).toEqual(["failed", "failed", "imported"]);
    expect(lines[0]?.reason).toContain("Not a supported image");
    expect(result.stderr).toContain(`failed ${uuid(1)}: 400: Not a supported image`);
  });

  it("records a download that Uploadcare refuses (404) as failed, naming the status, and goes on", async () => {
    const result = await run(["--concurrency", "1"], {
      pages: [[image(1), image(2)]],
      download: (id) => (id === uuid(1) ? new Response("no", { status: 404 }) : undefined),
    });
    expect(result.code).toBe(1);
    expect(result.world.uploads()).toHaveLength(1);
    expect(reportLines(result)[0]).toMatchObject({ uuid: uuid(1), status: "failed" });
    expect(reportLines(result)[0]?.reason).toContain("404");
  });

  it("records a download that keeps failing with a 503 as failed (retries exhausted) and goes on", async () => {
    const result = await run(["--concurrency", "1"], {
      pages: [[image(1), image(2)]],
      download: (id) => (id === uuid(1) ? new Response("down", { status: 503 }) : undefined),
    });
    expect(result.code).toBe(1);
    expect(result.world.uploads()).toHaveLength(1);
    expect(reportLines(result)[0]?.reason).toContain("gave up after 5 attempts");
    // 4 waits between 5 attempts: 1 s doubling (D6), through the injected sleep
    expect(result.world.sleeps).toEqual([1000, 2000, 4000, 8000]);
  });

  it("reports a listing entry that fails its guard and goes on", async () => {
    const result = await run([], {
      pages: [[image(1), { uuid: "not-a-uuid" }, image(3)]],
    });
    expect(result.code).toBe(1);
    expect(result.world.uploads()).toHaveLength(2);
    expect(result.stderr).toContain("entry 2");
    expect(result.stdout).toContain("1 failed");
  });

  it("fails a file whose upload never answers, as retried by D6", async () => {
    const result = await run(["--concurrency", "1"], {
      pages: [[image(1)]],
      upload: () => json(503, { error: "down" }),
    });
    expect(result.code).toBe(1);
    expect(reportLines(result)[0]?.reason).toContain("gave up after 5 attempts");
  });
});

describe("runImport: the report must be writable", () => {
  it("exits 1 before any download when the report's directory does not exist", async () => {
    const result = await run(["--report", "nope/out.jsonl"], { pages: [[image(1)]] });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("nope/out.jsonl");
    expect(result.world.downloads()).toHaveLength(0);
    expect(result.world.uploads()).toHaveLength(0);
  });
});

describe("runImport: no secret leaves the process", () => {
  it("keeps all three seeded secrets out of stdout, stderr and the report, even when the service echoes them", async () => {
    const echo = `${PROJECT_KEY} and ${SECRET_KEY} and ${PUBLIC_KEY}`;
    const result = await run(["--concurrency", "1"], {
      pages: [
        [
          image(1, { original_filename: `${SECRET_KEY}.jpg` }),
          image(2),
          image(3),
          { uuid: SECRET_KEY },
        ],
      ],
      upload: (call) => (call === 2 ? json(400, { error: `bad key ${echo}` }) : undefined),
    });
    expect(result.code).toBe(1);
    const text = everything(result);
    for (const secret of SECRETS) expect(text).not.toContain(secret);
    expect(text).toContain("[redacted]");
    // the same through --json
    const json2 = await run(["--json", "--report", "custom.jsonl"], {
      pages: [[image(9, { original_filename: `${PROJECT_KEY}.jpg` })]],
      upload: () => json(400, { error: echo }),
    });
    for (const secret of SECRETS) expect(everything(json2)).not.toContain(secret);
  });

  it("keeps secrets out of a fetch failure's message", async () => {
    const out: string[] = [];
    const err: string[] = [];
    const world = setupWorld({ pages: [[image(1)]] });
    const exploding = (async (input: string | URL | Request, init?: RequestInit) => {
      if (new URL(String(input)).host === "cdn.dynjandi.test") {
        throw new TypeError(`connect ECONNREFUSED ${PROJECT_KEY}`);
      }
      return world.fetch(input, init);
    }) as typeof fetch;
    const code = await runImport(
      ["uploadcare"],
      { stdout: (t) => out.push(t), stderr: (t) => err.push(t) },
      {
        fetch: exploding,
        env: { ...ENV, DYNJANDI_ORIGIN: "https://cdn.dynjandi.test" },
        cwd: dir,
        sleep: world.sleep,
      },
    );
    expect(code).toBe(1);
    const report = await readFile(join(dir, "dynjandi-import.jsonl"), "utf8");
    for (const secret of SECRETS) {
      expect(`${out.join("")}${err.join("")}${report}`).not.toContain(secret);
    }
  });
});

describe("dynjandi import through main", () => {
  it("prints the help and exits 0", async () => {
    const out: string[] = [];
    const code = await main(["import", "uploadcare", "--help"], {
      stdout: (t) => out.push(t),
      stderr: () => {},
    });
    expect(code).toBe(0);
    expect(out.join("")).toContain("Usage: dynjandi import uploadcare");
  });

  it("exits 2 on a usage error, naming the command", async () => {
    const err: string[] = [];
    const code = await main(["import", "uploadcare", "--secret-key", "x"], {
      stdout: () => {},
      stderr: (t) => err.push(t),
    });
    expect(code).toBe(2);
    expect(err.join("")).toContain("dynjandi import:");
    expect(err.join("")).toContain("UPLOADCARE_SECRET_KEY");
  });
});
