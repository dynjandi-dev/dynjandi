import { describe, expect, it, vi } from "vitest";
import { uploadFile } from "../../src/import/dynjandi.js";
import { Secret } from "../../src/setup/secret.js";

// Expected values come from the plan (read 2026-12-06) and the spec, not from the code under test:
// - `POST /upload` is multipart with a `file` part and answers `201 {file, id, url, ...}`; the key goes in
//   `X-Project-Key` (packages/spec/openapi.yaml, lines 110-200);
// - D5: 201 imported; a 400 or 413 about this file is `failed`; 401, 402 and the 413 whose message is
//   `File exceeds project storage quota` are `stop`; 429 and 5xx retry (D6) and, when they outlast the attempts, fail;
//   anything else is `failed`;
// - D6: 5 attempts in all, 1 s doubling between them, `Retry-After` honoured;
// - review of #133: `POST /upload` is not idempotent, so it is tried again only where the service did not take the
//   file: a 429, a 503, or a connection never made (ECONNREFUSED, ENOTFOUND, EAI_AGAIN, an undici connect timeout).
//   Any other 5xx, a timeout or a reset could follow a stored file, and is `failed` at once.

const ORIGIN = "https://cdn.example.test";
const KEY_TEXT = "pk-test-0123456789abcdef";
const FILE_ID = "11111111-2222-4333-8444-555555555555";
const BYTES = new Uint8Array([1, 2, 3, 4, 5]);

/** What undici throws when a connection fails: "fetch failed", with the system error as its cause. */
function networkError(code: string): TypeError {
  return new TypeError("fetch failed", {
    cause: Object.assign(new Error(`connect ${code} 203.0.113.1:443`), { code }),
  });
}

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function created(id = FILE_ID): Response {
  return json(201, { file: id, id, url: `/${id}`, focalX: null, focalY: null });
}

function setup(...answers: Array<Response | Error>) {
  const requests: Array<{ url: string; init: RequestInit }> = [];
  const waits: number[] = [];
  let next = 0;
  const fetchStub = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    requests.push({ url: String(input), init: init ?? {} });
    const answer = answers[next];
    next += 1;
    if (answer === undefined) throw new Error("scripted: no answer left");
    if (answer instanceof Error) throw answer;
    return answer;
  });
  const options = {
    origin: ORIGIN,
    projectKey: new Secret(KEY_TEXT),
    bytes: BYTES,
    name: "holiday photo.jpg",
    fetch: fetchStub as unknown as typeof fetch,
    sleep: async (ms: number) => {
      waits.push(ms);
    },
  };
  return { options, requests, waits, fetchStub };
}

describe("uploadFile: the request", () => {
  it("posts the bytes as the `file` part, named by the original filename, with only X-Project-Key", async () => {
    const { options, requests } = setup(created());
    await uploadFile(options);

    expect(requests).toHaveLength(1);
    const [request] = requests;
    expect(request?.url).toBe("https://cdn.example.test/upload");
    expect(request?.init.method).toBe("POST");
    expect(request?.init.redirect).toBe("error");
    const headers = new Headers(request?.init.headers);
    expect(headers.get("X-Project-Key")).toBe(KEY_TEXT);
    expect(headers.has("Authorization")).toBe(false);

    const form = request?.init.body;
    expect(form).toBeInstanceOf(FormData);
    const part = (form as FormData).get("file");
    expect(part).toBeInstanceOf(File);
    expect((part as File).name).toBe("holiday photo.jpg");
    expect(new Uint8Array(await (part as File).arrayBuffer())).toEqual(BYTES);
    expect([...(form as FormData).keys()]).toEqual(["file"]);
  });

  it("gives the `file` part the media type it was passed, and none when there is none", async () => {
    const partType = async (contentType?: string) => {
      const { options, requests } = setup(created());
      await uploadFile({ ...options, contentType });
      const form = requests[0]?.init.body;
      expect(form).toBeInstanceOf(FormData);
      return ((form as FormData).get("file") as File).type;
    };
    expect(await partType("image/png")).toBe("image/png");
    expect(await partType()).toBe("");
  });

  it("builds the URL from the origin even when it has a trailing slash", async () => {
    const { options, requests } = setup(created());
    await uploadFile({ ...options, origin: `${ORIGIN}/` });
    expect(requests[0]?.url).toBe("https://cdn.example.test/upload");
  });
});

describe("uploadFile: the outcome by status (D5)", () => {
  it("201 is imported, with the id taken from the body", async () => {
    const { options } = setup(created());
    expect(await uploadFile(options)).toEqual({ kind: "imported", id: FILE_ID });
  });

  it("a 201 whose id is not a string is failed", async () => {
    const { options } = setup(json(201, { file: FILE_ID, id: 7, url: `/${FILE_ID}` }));
    const outcome = await uploadFile(options);
    expect(outcome.kind).toBe("failed");
  });

  it("a 201 whose url does not start with / is failed", async () => {
    const { options } = setup(json(201, { id: FILE_ID, url: "elsewhere" }));
    expect((await uploadFile(options)).kind).toBe("failed");
  });

  it("a 201 that is not JSON is failed", async () => {
    const { options } = setup(new Response("<html>", { status: 201 }));
    expect((await uploadFile(options)).kind).toBe("failed");
  });

  it.each([
    [400, "File is not a supported image (JPEG, PNG, GIF, WebP, AVIF or TIFF)"],
    [400, "No file provided"],
    [413, "File exceeds maximum allowed size"],
  ])(
    "a %i about this file (%s) is failed, and the message is the reason",
    async (status, error) => {
      const { options } = setup(json(status, { error }));
      expect(await uploadFile(options)).toEqual({
        kind: "failed",
        status,
        reason: `${status}: ${error}`,
      });
    },
  );

  it("a 413 with no readable message is failed, not a stop", async () => {
    const { options } = setup(new Response("nope", { status: 413 }));
    const outcome = await uploadFile(options);
    expect(outcome).toMatchObject({ kind: "failed", status: 413 });
  });

  it("the 413 `File exceeds project storage quota` stops the run", async () => {
    const { options } = setup(json(413, { error: "File exceeds project storage quota" }));
    const outcome = await uploadFile(options);
    expect(outcome).toMatchObject({ kind: "stop", status: 413 });
  });

  it("402 (plan storage cap) stops the run", async () => {
    const { options } = setup(json(402, { error: "Plan storage cap reached" }));
    expect(await uploadFile(options)).toMatchObject({ kind: "stop", status: 402 });
  });

  it("401 (the project key) stops the run, naming the variable to check", async () => {
    const { options } = setup(json(401, { error: "Invalid project key" }));
    const outcome = await uploadFile(options);
    expect(outcome).toMatchObject({ kind: "stop", status: 401 });
    expect(outcome.kind === "stop" && outcome.reason).toContain("DYNJANDI_PROJECT_KEY");
  });

  it.each([404, 409, 418])("any other status (%i) is failed", async (status) => {
    const { options } = setup(json(status, { error: "something" }));
    expect(await uploadFile(options)).toMatchObject({ kind: "failed", status });
  });
});

describe("uploadFile: retry (D6)", () => {
  it("retries a 429 after its Retry-After, then imports", async () => {
    const { options, waits, fetchStub } = setup(
      json(429, { error: "slow down" }, { "Retry-After": "3" }),
      created(),
    );
    expect(await uploadFile(options)).toEqual({ kind: "imported", id: FILE_ID });
    expect(fetchStub).toHaveBeenCalledTimes(2);
    expect(waits).toEqual([3000]);
  });

  it("a persistent 503 is tried 5 times in all and ends as failed", async () => {
    const { options, waits, fetchStub } = setup(
      ...Array.from({ length: 5 }, () => json(503, { error: "unavailable" })),
    );
    const outcome = await uploadFile(options);
    expect(fetchStub).toHaveBeenCalledTimes(5);
    expect(waits).toEqual([1000, 2000, 4000, 8000]);
    expect(outcome).toMatchObject({ kind: "failed", status: 503 });
    expect(outcome.kind === "failed" && outcome.reason).toContain("gave up after 5 attempts");
  });

  it("a connection refused every time is tried 5 times in all and is failed with no status", async () => {
    const { options, fetchStub } = setup(
      ...Array.from({ length: 5 }, () => networkError("ECONNREFUSED")),
    );
    const outcome = await uploadFile(options);
    expect(fetchStub).toHaveBeenCalledTimes(5);
    expect(outcome).toMatchObject({ kind: "failed", status: undefined });
    expect(outcome.kind === "failed" && outcome.reason).toContain("ECONNREFUSED");
  });

  it.each(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT"])(
    "retries a connection never made (%s), then imports",
    async (code) => {
      const { options, fetchStub } = setup(networkError(code), created());
      expect(await uploadFile(options)).toEqual({ kind: "imported", id: FILE_ID });
      expect(fetchStub).toHaveBeenCalledTimes(2);
    },
  );
});

describe("uploadFile: no retry where the file may already be stored", () => {
  it.each([500, 502, 504])(
    "a %i is failed after one attempt, saying it may be stored",
    async (status) => {
      const { options, fetchStub, waits } = setup(json(status, { error: "upstream" }), created());
      const outcome = await uploadFile(options);
      expect(fetchStub).toHaveBeenCalledTimes(1);
      expect(waits).toEqual([]);
      expect(outcome).toMatchObject({ kind: "failed", status });
      expect(outcome.kind === "failed" && outcome.reason).toBe(
        `${status}: upstream; not retried, as Dynjandi may have stored the file`,
      );
    },
  );

  it("a timeout is failed after one attempt", async () => {
    const timeout = new DOMException("signal timed out", "TimeoutError");
    const { options, fetchStub } = setup(timeout, created());
    const outcome = await uploadFile(options);
    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(outcome).toEqual({
      kind: "failed",
      status: undefined,
      reason: "no answer within 600 s; not retried, as Dynjandi may have stored the file",
    });
  });

  it("a connection reset is failed after one attempt", async () => {
    const { options, fetchStub } = setup(networkError("ECONNRESET"), created());
    const outcome = await uploadFile(options);
    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(outcome).toMatchObject({ kind: "failed", status: undefined });
    expect(outcome.kind === "failed" && outcome.reason).toContain("ECONNRESET");
  });

  it("an error with no code is failed after one attempt", async () => {
    const { options, fetchStub } = setup(new TypeError("fetch failed"), created());
    expect(await uploadFile(options)).toMatchObject({ kind: "failed", status: undefined });
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });
});

describe("uploadFile: the cause of a failure with no answer", () => {
  it("names the innermost cause in the reason", async () => {
    const failure = new TypeError("fetch failed", { cause: new Error("unexpected redirect") });
    const { options } = setup(failure);
    const outcome = await uploadFile(options);
    expect(outcome.kind === "failed" && outcome.reason).toBe(
      "unexpected redirect; not retried, as Dynjandi may have stored the file",
    );
  });

  it("names the innermost cause after the retries run out", async () => {
    const { options } = setup(...Array.from({ length: 5 }, () => networkError("ENOTFOUND")));
    const outcome = await uploadFile(options);
    expect(outcome.kind === "failed" && outcome.reason).toBe(
      "gave up after 5 attempts (last: no response): connect ENOTFOUND 203.0.113.1:443",
    );
  });
});

describe("uploadFile: the project key never leaves in a result", () => {
  it("is redacted from a reason built from the service's message", async () => {
    const { options } = setup(json(400, { error: `bad key ${KEY_TEXT} given` }));
    const outcome = await uploadFile(options);
    expect(outcome.kind).toBe("failed");
    expect(JSON.stringify(outcome)).not.toContain(KEY_TEXT);
    expect(outcome.kind === "failed" && outcome.reason).toContain("[redacted]");
  });

  it("is redacted from a stop reason", async () => {
    const { options } = setup(json(402, { error: `cap for ${KEY_TEXT}` }));
    expect(JSON.stringify(await uploadFile(options))).not.toContain(KEY_TEXT);
  });

  it("is absent from the result when the network error names it", async () => {
    const { options } = setup(
      ...Array.from({ length: 5 }, () => new Error(`connect failed with ${KEY_TEXT}`)),
    );
    expect(JSON.stringify(await uploadFile(options))).not.toContain(KEY_TEXT);
  });
});
