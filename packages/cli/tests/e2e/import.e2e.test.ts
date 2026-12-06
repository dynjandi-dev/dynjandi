import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Client, createClient } from "@dynjandi/sdk";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildPng } from "../support/images.js";
import {
  STUB_PUBLIC_KEY,
  STUB_SECRET_KEY,
  startUploadcareStub,
  type UploadcareStub,
  uploadcareFile,
} from "../support/uploadcare-stub.js";

// End-to-end test of the built `dynjandi import uploadcare` against the built `dynjandi dev --no-renderer` and the
// Uploadcare stub, all as real processes or real local listeners. NOT part of `pnpm test` (see `test:e2e` in
// package.json); `pnpm build` must have run first. It needs no Docker.
//
// The CLI knows one Uploadcare host and has no option to point elsewhere (the secret goes to that host only), so the
// child preloads a module that sends a `fetch` for `api.uploadcare.com` or `ucarecdn.com` to the stub, as
// setup.e2e.test.ts preloads one to stop requests. Nothing in `src/` was changed to allow it. Any other URL, the Dynjandi
// origin included, goes through unchanged.
//
// Expected values come from the plan (D8 the report, D9 `--dry-run` and `--json`, D10 the exit codes) and from the
// fixture: three images (one over the dev server's `--max-file-size`) and one PDF, so two import, one is skipped as
// not an image and one fails.

const CLI = fileURLToPath(new URL("../../dist/cli.js", import.meta.url));
const PROJECT_KEY = "dynjandi-local"; // the default key of `dynjandi dev`
const READY = /^Dynjandi dev server ready at (http:\/\/127\.0\.0\.1:\d+) \(/m;
const REDIRECT = `data:text/javascript,${encodeURIComponent(`
const real = globalThis.fetch;
const stub = new URL(process.env.E2E_UPLOADCARE_STUB);
globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.hostname !== "api.uploadcare.com" && url.hostname !== "ucarecdn.com") return real(input, init);
  url.protocol = stub.protocol;
  url.host = stub.host;
  return real(url, init);
};
`)}`;
const START_TIMEOUT_MS = 30_000;
const TEST_TIMEOUT_MS = 60_000;
// Between the two sizes below, so the large image is refused with a 413 about itself and the small ones are not.
const MAX_FILE_SIZE = 2_000;

const small = buildPng(8, 8);
const otherSmall = buildPng(16, 8);
// A gradient compresses well, so the large image is a bigger picture of the same kind, grown until it is over the limit.
const large = (() => {
  for (let side = 64; ; side *= 2) {
    const png = buildPng(side, side);
    if (png.length > MAX_FILE_SIZE) return png;
  }
})();

const UUIDS = {
  first: "11111111-1111-4111-8111-111111111111",
  pdf: "22222222-2222-4222-8222-222222222222",
  second: "33333333-3333-4333-8333-333333333333",
  large: "44444444-4444-4444-8444-444444444444",
};

function listed(uuid: string, name: string, mime: string, size: number, isImage: boolean) {
  return uploadcareFile({
    uuid,
    is_image: isImage,
    mime_type: mime,
    original_filename: name,
    original_file_url: `https://ucarecdn.com/${uuid}/${name}`,
    size,
  });
}

let workDir: string;
let dev: ChildProcess;
let devExit: Promise<number | null>;
let devOrigin: string;
let stub: UploadcareStub;
let client: Client;

beforeAll(async () => {
  expect(small.length).toBeLessThan(MAX_FILE_SIZE);
  expect(otherSmall.length).toBeLessThan(MAX_FILE_SIZE);
  workDir = await mkdtemp(join(tmpdir(), "dynjandi-import-e2e-"));
  stub = await startUploadcareStub({
    pages: [
      [
        listed(UUIDS.first, "one.png", "image/png", small.length, true),
        listed(UUIDS.pdf, "menu.pdf", "application/pdf", 20_480, false),
        listed(UUIDS.second, "two.png", "image/png", otherSmall.length, true),
        listed(UUIDS.large, "large.png", "image/png", large.length, true),
      ],
    ],
    downloads: {
      [`/${UUIDS.first}/one.png`]: { body: small, contentType: "image/png" },
      [`/${UUIDS.second}/two.png`]: { body: otherSmall, contentType: "image/png" },
      [`/${UUIDS.large}/large.png`]: { body: large, contentType: "image/png" },
    },
  });

  dev = spawn(
    process.execPath,
    [
      CLI,
      "dev",
      "--no-renderer",
      "--port",
      "0",
      "--data-dir",
      join(workDir, "data"),
      "--max-file-size",
      String(MAX_FILE_SIZE),
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  devExit = new Promise((resolve) => dev.once("close", (code) => resolve(code)));
  let devStderr = "";
  dev.stderr?.setEncoding("utf8").on("data", (text: string) => {
    devStderr += text;
  });
  devOrigin = await new Promise<string>((resolve, reject) => {
    let stdout = "";
    dev.stdout?.setEncoding("utf8").on("data", (text: string) => {
      stdout += text;
      const found = READY.exec(stdout)?.[1];
      if (found !== undefined) resolve(found);
    });
    void devExit.then((code) =>
      reject(new Error(`dynjandi dev exited ${code} before it was ready:\n${devStderr}`)),
    );
  });
  client = createClient({ projectKey: PROJECT_KEY, origin: devOrigin });
}, START_TIMEOUT_MS);

afterAll(async () => {
  if (dev !== undefined && dev.exitCode === null && dev.signalCode === null) dev.kill("SIGTERM");
  if (devExit !== undefined) await devExit;
  if (stub !== undefined) await stub.close();
  if (workDir !== undefined) await rm(workDir, { recursive: true, force: true });
});

interface Result {
  status: number | null;
  stdout: string;
  stderr: string;
}

function environment(extra: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const name of Object.keys(env)) {
    if (name.startsWith("DYNJANDI_") || name.startsWith("UPLOADCARE_") || name === "CI") {
      delete env[name];
    }
  }
  return {
    ...env,
    UPLOADCARE_PUBLIC_KEY: STUB_PUBLIC_KEY,
    UPLOADCARE_SECRET_KEY: STUB_SECRET_KEY,
    DYNJANDI_PROJECT_KEY: PROJECT_KEY,
    DYNJANDI_ORIGIN: devOrigin,
    E2E_UPLOADCARE_STUB: stub.origin,
    ...extra,
  };
}

// Asynchronous: the dev server and the stub live in this process, so a synchronous child would block them.
function runImport(args: string[], extraEnv: Record<string, string> = {}): Promise<Result> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ["--import", REDIRECT, CLI, "import", "uploadcare", ...args],
      { cwd: workDir, env: environment(extraEnv), stdio: ["ignore", "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (text: string) => {
      stdout += text;
    });
    child.stderr.setEncoding("utf8").on("data", (text: string) => {
      stderr += text;
    });
    child.once("error", reject);
    child.once("close", (status) => resolve({ status, stdout, stderr }));
  });
}

interface ReportLine {
  uuid: string;
  status: string;
  id?: string;
  bytes?: number;
  name?: string;
  reason?: string;
}

async function readReport(name: string): Promise<ReportLine[]> {
  const text = await readFile(join(workDir, name), "utf8");
  return text
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as ReportLine);
}

function summaryOf(result: Result): Record<string, unknown> {
  return JSON.parse(result.stdout) as Record<string, unknown>;
}

describe("dynjandi import uploadcare, built, against dynjandi dev and an Uploadcare stub", () => {
  test(
    "--help exits 0 and names the command",
    () => {
      const child = spawnSync(process.execPath, [CLI, "import", "uploadcare", "--help"], {
        encoding: "utf8",
      });
      expect(child.status).toBe(0);
      expect(child.stdout).toContain("Usage: dynjandi import uploadcare");
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "--dry-run counts what would move (D9), exits 0 and downloads, uploads and writes nothing",
    async () => {
      const result = await runImport(["--dry-run", "--json"]);

      expect(result.status).toBe(0);
      // The three images are what would move; the PDF is skipped. The bytes are the listed sizes.
      expect(summaryOf(result)).toMatchObject({
        dryRun: true,
        wouldImport: 3,
        wouldBytes: small.length + otherSmall.length + large.length,
        skippedNotImage: 1,
        failed: 0,
        report: null,
        stopped: null,
      });
      expect(existsSync(join(workDir, "dynjandi-import.jsonl"))).toBe(false);
      expect(stub.requests.every((request) => request.url.startsWith("/files/"))).toBe(true);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "a run imports two, skips the PDF and fails the oversize image: exit 1 (D10), a report line each (D8)",
    async () => {
      stub.requests.length = 0;
      const result = await runImport(["--json", "--concurrency", "2"]);

      expect(result.status).toBe(1);
      expect(summaryOf(result)).toMatchObject({
        dryRun: false,
        imported: 2,
        skippedNotImage: 1,
        skippedAlreadyImported: 0,
        failed: 1,
        bytes: small.length + otherSmall.length,
        report: "dynjandi-import.jsonl",
        stopped: null,
      });

      const report = await readReport("dynjandi-import.jsonl");
      const byUuid = new Map(report.map((line) => [line.uuid, line]));
      expect(report).toHaveLength(4);
      expect(byUuid.get(UUIDS.pdf)).toMatchObject({
        status: "skipped",
        name: "menu.pdf",
        reason: "not an image",
      });
      expect(byUuid.get(UUIDS.large)).toMatchObject({ status: "failed", name: "large.png" });
      expect(byUuid.get(UUIDS.large)?.reason).toContain("File exceeds maximum allowed size");

      // Each imported file reads back through GET /files/{id}, with the bytes sent and the fixture's media type. The id is new (D11: it is not
      // the Uploadcare UUID until the id change ships), and the report is what maps one to the other.
      for (const [uuid, name, bytes] of [
        [UUIDS.first, "one.png", small],
        [UUIDS.second, "two.png", otherSmall],
      ] as const) {
        const line = byUuid.get(uuid);
        expect(line).toMatchObject({ status: "imported", name, bytes: bytes.length });
        const id = line?.id ?? "";
        expect(id).not.toBe("");
        expect(id).not.toBe(uuid);
        expect(await client.getFile(id)).toMatchObject({
          id,
          contentType: "image/png",
          bytes: bytes.length,
          originalFilename: name,
        });
        const original = await fetch(`${devOrigin}/${id}`);
        expect(new Uint8Array(await original.arrayBuffer())).toEqual(bytes);
      }
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "the Uploadcare secret goes to the API only, the download carries no Authorization, and no output holds it",
    async () => {
      // The requests recorded by the run above.
      const listing = stub.requests.filter((request) => request.url.startsWith("/files/"));
      const downloads = stub.requests.filter((request) => !request.url.startsWith("/files/"));
      expect(listing.length).toBeGreaterThan(0);
      for (const request of listing) {
        expect(request.headers.authorization).toBe(
          `Uploadcare.Simple ${STUB_PUBLIC_KEY}:${STUB_SECRET_KEY}`,
        );
      }
      expect(downloads).toHaveLength(3);
      for (const request of downloads) expect(request.headers.authorization).toBeUndefined();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "a second run skips what the first imported and retries only what failed (D8)",
    async () => {
      const result = await runImport(["--json"]);

      expect(result.status).toBe(1);
      expect(summaryOf(result)).toMatchObject({
        imported: 0,
        skippedAlreadyImported: 2,
        skippedNotImage: 1,
        failed: 1,
      });
      expect(`${result.stdout}${result.stderr}`).not.toContain(STUB_SECRET_KEY);
      const report = await readReport("dynjandi-import.jsonl");
      // Appended to, never rewritten: the first run's four lines and this run's skipped and failed one.
      expect(report.filter((line) => line.status === "imported")).toHaveLength(2);
      expect(report).toHaveLength(6);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "--limit 1 attempts one file and exits 0 when it imports",
    async () => {
      const result = await runImport(["--json", "--limit", "1", "--report", "limit.jsonl"]);

      expect(result.status).toBe(0);
      expect(summaryOf(result)).toMatchObject({ imported: 1, failed: 0, report: "limit.jsonl" });
      expect((await readReport("limit.jsonl")).filter((l) => l.status === "imported")).toHaveLength(
        1,
      );
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "a refused project key stops the run with exit 3 and no key in the output",
    async () => {
      const result = await runImport(
        ["--json", "--concurrency", "1", "--report", "refused.jsonl"],
        {
          DYNJANDI_PROJECT_KEY: "not-the-project-key",
        },
      );

      expect(result.status).toBe(3);
      expect(summaryOf(result)).toMatchObject({
        imported: 0,
        failed: 1,
        stopped: expect.stringContaining("refused the project key"),
      });
      expect(`${result.stdout}${result.stderr}`).not.toContain("not-the-project-key");
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "a missing Uploadcare secret exits 3 naming the variable, without a request",
    async () => {
      stub.requests.length = 0;
      const result = await runImport(["--dry-run"], { UPLOADCARE_SECRET_KEY: "" });

      expect(result.status).toBe(3);
      expect(result.stderr).toContain("UPLOADCARE_SECRET_KEY");
      expect(stub.requests).toHaveLength(0);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "an unknown source is a usage error: exit 2",
    () => {
      const child = spawnSync(process.execPath, [CLI, "import", "cloudinary"], {
        encoding: "utf8",
      });
      expect(child.status).toBe(2);
      expect(child.stderr).toContain("unknown source");
    },
    TEST_TIMEOUT_MS,
  );
});
