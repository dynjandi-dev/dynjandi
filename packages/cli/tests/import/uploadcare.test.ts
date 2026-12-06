import { afterEach, describe, expect, it, vi } from "vitest";
import {
  downloadOriginal,
  type ListEntry,
  listFiles,
  UPLOADCARE_PUBLIC_KEY_ENV,
  UPLOADCARE_SECRET_KEY_ENV,
  UploadcareError,
} from "../../src/import/uploadcare.js";
import { Secret } from "../../src/setup/secret.js";
import {
  FIXTURE_UUIDS,
  STUB_PUBLIC_KEY,
  STUB_SECRET_KEY,
  startUploadcareStub,
  type UploadcareStub,
  uploadcareFile,
  uploadcareFixturePages,
} from "../support/uploadcare-stub.js";

// Expected values come from Uploadcare's REST reference v0.7 (`https://uploadcare.com/api-refs/rest-api/v0.7`, read
// through Context7 on 2026-12-06) and from the plan's D3, D4 and D6 and the Phase 1 "Done when" list, never from the
// code under test:
// - `GET /files/` with `Accept: application/vnd.uploadcare-v0.7+json` and `Authorization: Uploadcare.Simple
//   <public>:<secret>`; D4's query is `stored=true`, `removed=false`, `ordering=datetime_uploaded`, `limit=1000`,
//   and the list follows `next` until it is null;
// - 401 is "authorization errors", 406 "invalid version header `Accept`", 400 "simple authentication over HTTP is
//   forbidden", 429 "request was throttled";
// - the fixture is the reference's own example file, so every field below is read off the fixture's literals;
// - the Constraints: the secret goes only to the API host, never to the download URL a response names.
const stubs: UploadcareStub[] = [];

afterEach(async () => {
  await Promise.all(stubs.splice(0).map((stub) => stub.close()));
});

async function start(
  pages: unknown[][] = uploadcareFixturePages(),
  downloads: Parameters<typeof startUploadcareStub>[0]["downloads"] = {},
): Promise<UploadcareStub> {
  const stub = await startUploadcareStub({ pages, downloads });
  stubs.push(stub);
  return stub;
}

function readerOptions(stub: UploadcareStub, fetchImpl: typeof fetch = fetch) {
  return {
    publicKey: new Secret(STUB_PUBLIC_KEY),
    secretKey: new Secret(STUB_SECRET_KEY),
    fetch: fetchImpl,
    sleep: vi.fn(async () => undefined),
    apiOrigin: stub.origin,
  };
}

async function collect(entries: AsyncIterable<ListEntry>): Promise<ListEntry[]> {
  const all: ListEntry[] = [];
  for await (const entry of entries) all.push(entry);
  return all;
}

describe("the Uploadcare environment variable names (D3)", () => {
  // Confirmed against Uploadcare's SDK and CLI docs through Context7 on 2026-12-06:
  // `https://uploadcare.com/docs/cli/configuration/` and `https://uploadcare.com/docs/integrations/ruby/`.
  it("are the ones Uploadcare's own tools read", () => {
    expect(UPLOADCARE_PUBLIC_KEY_ENV).toBe("UPLOADCARE_PUBLIC_KEY");
    expect(UPLOADCARE_SECRET_KEY_ENV).toBe("UPLOADCARE_SECRET_KEY");
  });
});

describe("listFiles", () => {
  it("asks GET /files/ with the v0.7 Accept header, simple auth and D4's filters", async () => {
    const stub = await start();
    await collect(listFiles(readerOptions(stub)));

    const first = stub.requests[0];
    expect(first?.method).toBe("GET");
    const url = new URL(first?.url ?? "", stub.origin);
    expect(url.pathname).toBe("/files/");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      stored: "true",
      removed: "false",
      ordering: "datetime_uploaded",
      limit: "1000",
    });
    expect(first?.headers.accept).toBe("application/vnd.uploadcare-v0.7+json");
    expect(first?.headers.authorization).toBe(
      `Uploadcare.Simple ${STUB_PUBLIC_KEY}:${STUB_SECRET_KEY}`,
    );
  });

  it("reads two pages by following next, and yields every file in order", async () => {
    const stub = await start();
    const entries = await collect(listFiles(readerOptions(stub)));

    expect(stub.requests).toHaveLength(2);
    expect(new URL(stub.requests[1]?.url ?? "", stub.origin).searchParams.get("page")).toBe("2");
    // The second request is authorised too: the secret goes to every page of the API host.
    expect(stub.requests[1]?.headers.authorization).toBeDefined();
    expect(entries).toEqual([
      {
        kind: "file",
        file: {
          uuid: FIXTURE_UUIDS[0],
          originalFileUrl: `https://ucarecdn.com/${FIXTURE_UUIDS[0]}/pineapple.jpg`,
          originalFilename: "pineapple.jpg",
          mimeType: "image/jpeg",
          size: 642,
          isImage: true,
        },
      },
      {
        kind: "file",
        file: {
          uuid: FIXTURE_UUIDS[1],
          originalFileUrl: `https://ucarecdn.com/${FIXTURE_UUIDS[1]}/menu.pdf`,
          originalFilename: "menu.pdf",
          mimeType: "application/pdf",
          size: 20_480,
          isImage: false,
        },
      },
      {
        kind: "file",
        file: {
          uuid: FIXTURE_UUIDS[2],
          originalFileUrl: `https://ucarecdn.com/${FIXTURE_UUIDS[2]}/logo.png`,
          originalFilename: "logo.png",
          mimeType: "image/png",
          size: 1024,
          isImage: true,
        },
      },
    ]);
  });

  it("yields a UUID in lower case, as D11 will need it, whatever case Uploadcare wrote", async () => {
    const stub = await start([[uploadcareFile({ uuid: FIXTURE_UUIDS[0].toUpperCase() })]]);
    const entries = await collect(listFiles(readerOptions(stub)));
    expect(entries[0]).toMatchObject({ kind: "file", file: { uuid: FIXTURE_UUIDS[0] } });
  });

  it("yields an empty listing as nothing", async () => {
    const stub = await start([[]]);
    expect(await collect(listFiles(readerOptions(stub)))).toEqual([]);
  });

  it("yields a bad entry as an error entry naming its position and goes on to the next", async () => {
    const stub = await start([
      [uploadcareFile(), uploadcareFile({ uuid: "not-a-uuid" })],
      [
        uploadcareFile({ original_file_url: `http://ucarecdn.com/${FIXTURE_UUIDS[1]}/x.jpg` }),
        uploadcareFile({ uuid: FIXTURE_UUIDS[2] }),
      ],
    ]);
    const entries = await collect(listFiles(readerOptions(stub)));

    // Positions count entries across the whole listing from 1: the bad ones are the 2nd and the 3rd.
    expect(entries.map((entry) => entry.kind)).toEqual(["file", "invalid", "invalid", "file"]);
    expect(entries[1]).toMatchObject({ kind: "invalid", position: 2 });
    expect(entries[2]).toMatchObject({ kind: "invalid", position: 3 });
    expect((entries[1] as { reason: string }).reason).toContain("uuid");
    expect((entries[2] as { reason: string }).reason).toContain("original_file_url");
  });

  it.each([
    ["a null entry", null],
    ["a string entry", "pineapple"],
    ["a missing original_filename", uploadcareFile({ original_filename: undefined })],
    ["a size that is not a number", uploadcareFile({ size: "642" })],
    ["a negative size", uploadcareFile({ size: -1 })],
    ["an is_image that is not a boolean", uploadcareFile({ is_image: "yes" })],
    ["a missing mime_type", uploadcareFile({ mime_type: undefined })],
    ["a URL that does not parse", uploadcareFile({ original_file_url: "ucarecdn.com/x" })],
    [
      "a URL with credentials in it",
      uploadcareFile({ original_file_url: "https://user:pw@ucarecdn.com/x.jpg" }),
    ],
    ["a javascript: URL", uploadcareFile({ original_file_url: "javascript:alert(1)" })],
  ])("yields %s as an error entry and not a thrown error", async (_name, entry) => {
    const stub = await start([[entry]]);
    const entries = await collect(listFiles(readerOptions(stub)));
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ kind: "invalid", position: 1 });
  });

  it("throws a distinct auth error for a 401, with no key in its message", async () => {
    const stub = await start();
    stub.answerNext("/files/", {
      status: 401,
      body: '{"detail":"Incorrect authentication credentials."}',
    });
    const failure = await collect(listFiles(readerOptions(stub))).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(UploadcareError);
    expect((failure as UploadcareError).kind).toBe("auth");
    expect((failure as UploadcareError).status).toBe(401);
    expect((failure as UploadcareError).message).not.toContain(STUB_SECRET_KEY);
    expect((failure as UploadcareError).message).not.toContain(STUB_PUBLIC_KEY);
  });

  it("throws a different, version error for a 406", async () => {
    const stub = await start();
    stub.answerNext("/files/", { status: 406 });
    const failure = await collect(listFiles(readerOptions(stub))).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(UploadcareError);
    expect((failure as UploadcareError).kind).toBe("version");
    expect((failure as UploadcareError).status).toBe(406);
  });

  it("throws a failure for a 400, which Uploadcare gives for simple auth over HTTP", async () => {
    const stub = await start();
    stub.answerNext("/files/", { status: 400 });
    const failure = await collect(listFiles(readerOptions(stub))).catch((error: unknown) => error);

    expect((failure as UploadcareError).kind).toBe("failure");
    expect((failure as UploadcareError).status).toBe(400);
  });

  it("waits Retry-After seconds on a 429 and then reads the page (D6)", async () => {
    const stub = await start();
    stub.answerNext("/files/", { status: 429, headers: { "Retry-After": "2" } });
    const options = readerOptions(stub);
    const entries = await collect(listFiles(options));

    expect(entries).toHaveLength(3);
    expect(options.sleep).toHaveBeenCalledTimes(1);
    expect(options.sleep).toHaveBeenCalledWith(2000);
  });

  it("throws a failure when five answers in a row are 503", async () => {
    const stub = await start();
    for (let index = 0; index < 5; index += 1) stub.answerNext("/files/", { status: 503 });
    const failure = await collect(listFiles(readerOptions(stub))).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(UploadcareError);
    expect((failure as UploadcareError).kind).toBe("failure");
    expect((failure as UploadcareError).status).toBe(503);
    expect(stub.requests).toHaveLength(5);
  });

  it.each([
    ["not JSON", "<html>"],
    ["JSON without results", '{"next":null}'],
    ["results that is not an array", '{"next":null,"results":{}}'],
    ["a next that is neither a string nor null", '{"next":7,"results":[]}'],
  ])("throws a failure for an answer that is %s", async (_name, body) => {
    const stub = await start();
    stub.answerNext("/files/", { status: 200, body });
    const failure = await collect(listFiles(readerOptions(stub))).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(UploadcareError);
    expect((failure as UploadcareError).kind).toBe("failure");
  });

  it("never sends the secret to a next URL on another host", async () => {
    const stub = await start();
    stub.answerNext("/files/", {
      status: 200,
      body: JSON.stringify({ next: "https://evil.example/files/?page=2", results: [] }),
    });
    const urls: string[] = [];
    const recordingFetch: typeof fetch = async (input, init) => {
      urls.push(String(input));
      return fetch(input, init);
    };
    const failure = await collect(listFiles(readerOptions(stub, recordingFetch))).catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(UploadcareError);
    expect(urls).toHaveLength(1);
    expect(urls[0]?.startsWith(stub.origin)).toBe(true);
    expect((failure as UploadcareError).message).not.toContain(STUB_SECRET_KEY);
  });
});

describe("downloadOriginal", () => {
  const BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  const PATH = `/cdn/${FIXTURE_UUIDS[0]}/pineapple.jpg`;

  it("returns the bytes and content type, and sends no Authorization header to the download host", async () => {
    const stub = await start(uploadcareFixturePages(), {
      [PATH]: { body: BYTES, contentType: "image/jpeg" },
    });
    // The listing and the download use one stub on purpose: it records headers per request, so the two are compared.
    await collect(listFiles(readerOptions(stub)));
    const download = await downloadOriginal(`${stub.origin}${PATH}`, {
      fetch,
      sleep: async () => undefined,
    });

    expect(download).toEqual({ ok: true, status: 200, bytes: BYTES, contentType: "image/jpeg" });
    const apiRequests = stub.requests.filter((request) => request.url.startsWith("/files/"));
    const cdnRequests = stub.requests.filter((request) => request.url.startsWith("/cdn/"));
    expect(apiRequests.length).toBeGreaterThan(0);
    for (const request of apiRequests) expect(request.headers.authorization).toBeDefined();
    expect(cdnRequests).toHaveLength(1);
    expect(cdnRequests[0]?.headers.authorization).toBeUndefined();
    expect(JSON.stringify(cdnRequests[0]?.headers)).not.toContain(STUB_SECRET_KEY);
  });

  it("returns the status on a 404 and does not retry it", async () => {
    const stub = await start();
    const sleep = vi.fn(async () => undefined);
    const download = await downloadOriginal(`${stub.origin}/cdn/missing.jpg`, { fetch, sleep });

    expect(download).toEqual({ ok: false, status: 404 });
    expect(sleep).not.toHaveBeenCalled();
    expect(stub.requests).toHaveLength(1);
  });

  it("retries a 503 and returns the bytes of the answer that follows (D6)", async () => {
    const stub = await start(uploadcareFixturePages(), {
      [PATH]: { body: BYTES, contentType: "image/jpeg" },
    });
    stub.answerNext(PATH, { status: 503 });
    const sleep = vi.fn(async () => undefined);
    const download = await downloadOriginal(`${stub.origin}${PATH}`, { fetch, sleep });

    expect(download).toMatchObject({ ok: true, bytes: BYTES });
    expect(sleep).toHaveBeenCalledWith(1000);
  });

  it("retries a connection reset in the middle of the body and returns the bytes of the next answer (D6)", async () => {
    const stub = await start(uploadcareFixturePages(), {
      [PATH]: { body: BYTES, contentType: "image/jpeg" },
    });
    stub.answerNext(PATH, { status: 200, resetMidBody: true });
    const sleep = vi.fn(async () => undefined);
    const download = await downloadOriginal(`${stub.origin}${PATH}`, { fetch, sleep });

    expect(download).toMatchObject({ ok: true, bytes: BYTES, contentType: "image/jpeg" });
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(1000);
    expect(stub.requests).toHaveLength(2);
  });

  it("throws when a network failure outlasts the retries", async () => {
    const failing: typeof fetch = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(
      downloadOriginal("https://ucarecdn.com/x/y.jpg", {
        fetch: failing,
        sleep: async () => undefined,
      }),
    ).rejects.toMatchObject({ name: "RetryExhaustedError" });
  });
});
