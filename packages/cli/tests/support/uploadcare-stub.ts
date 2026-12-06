import { createServer, type IncomingHttpHeaders, type Server } from "node:http";

/** What the stub was sent. `headers` is exactly what arrived, so a test can prove a header was or was not sent. */
export interface RecordedUploadcareRequest {
  method: string;
  /** Path and query, as received. */
  url: string;
  headers: IncomingHttpHeaders;
}

/** One scripted answer for the next request to a path; it replaces what the stub would have served. */
export interface UploadcareAnswer {
  status: number;
  headers?: Record<string, string>;
  body?: string;
  /** Promises more bytes than it sends, then drops the connection: a reset in the middle of a body. */
  resetMidBody?: boolean;
}

export interface UploadcareDownload {
  body: Uint8Array;
  contentType: string;
}

export interface UploadcareStub {
  /** `http://127.0.0.1:<port>`: pass it as the reader's API base. */
  origin: string;
  requests: RecordedUploadcareRequest[];
  /** Queues an answer for the next request whose path is `pathname` (`/files/` or a `/cdn/...` path). */
  answerNext: (pathname: string, answer: UploadcareAnswer) => void;
  close: () => Promise<void>;
}

export interface UploadcareStubOptions {
  /** The raw `results` of each page of `GET /files/`; the stub adds `next`, `total` and `per_page`. */
  pages: unknown[][];
  /** Files served at `GET <pathname>`, keyed by pathname. */
  downloads?: Record<string, UploadcareDownload>;
}

/** The two keys the fixture was made for, invented for these tests and belonging to nothing. */
export const STUB_PUBLIC_KEY = "stub_public_0a1b2c3d";
export const STUB_SECRET_KEY = "stub_secret_9f8e7d6c5b4a";

const FIRST_UUID = "22240276-2f06-41f8-9411-755c8ce926ed";
const SECOND_UUID = "0f1d4c8e-5b6a-4c3d-9e2f-1a2b3c4d5e6f";
const THIRD_UUID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

/**
 * A file object as `GET /files/` answers it in version 0.7, copied from Uploadcare's REST reference
 * (`https://uploadcare.com/api-refs/rest-api/v0.7`, read through Context7 on 2026-12-06): the first
 * `results` entry of its "list of files" example, with the field set the importer reads and the fields it ignores.
 */
export function uploadcareFile(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    datetime_removed: null,
    datetime_stored: "2018-11-26T12:49:10.477888Z",
    datetime_uploaded: "2018-11-26T12:49:09.945335Z",
    variations: null,
    is_image: true,
    is_ready: true,
    mime_type: "image/jpeg",
    original_file_url: `https://ucarecdn.com/${FIRST_UUID}/pineapple.jpg`,
    original_filename: "pineapple.jpg",
    size: 642,
    url: `https://api.uploadcare.com/files/${FIRST_UUID}/`,
    uuid: FIRST_UUID,
    content_info: { mime: { mime: "image/jpeg", type: "image", subtype: "jpeg" } },
    metadata: { subsystem: "uploader" },
    ...overrides,
  };
}

/** Three valid files over two pages: a JPEG and a PDF on the first, a PNG on the second. */
export function uploadcareFixturePages(): unknown[][] {
  return [
    [
      uploadcareFile(),
      uploadcareFile({
        uuid: SECOND_UUID,
        is_image: false,
        mime_type: "application/pdf",
        original_filename: "menu.pdf",
        original_file_url: `https://ucarecdn.com/${SECOND_UUID}/menu.pdf`,
        size: 20_480,
      }),
    ],
    [
      uploadcareFile({
        uuid: THIRD_UUID,
        mime_type: "image/png",
        original_filename: "logo.png",
        original_file_url: `https://ucarecdn.com/${THIRD_UUID}/logo.png`,
        size: 1024,
      }),
    ],
  ];
}

export const FIXTURE_UUIDS = [FIRST_UUID, SECOND_UUID, THIRD_UUID] as const;

/**
 * A stand-in for `https://api.uploadcare.com/files/` (REST API v0.7) and for the CDN that serves the originals, on a
 * real local port of `127.0.0.1`. It records every request's headers and answers as told; it checks nothing itself.
 * A page is chosen by the `page` query parameter (default 1), and `next` is an absolute URL on this origin, as
 * Uploadcare's is.
 */
export async function startUploadcareStub(options: UploadcareStubOptions): Promise<UploadcareStub> {
  const requests: RecordedUploadcareRequest[] = [];
  const queued = new Map<string, UploadcareAnswer[]>();
  const total = options.pages.reduce((sum, page) => sum + page.length, 0);

  let origin = "";
  const server: Server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://stub.invalid");
    requests.push({
      method: request.method ?? "GET",
      url: `${url.pathname}${url.search}`,
      headers: request.headers,
    });

    const scripted = queued.get(url.pathname)?.shift();
    if (scripted !== undefined) {
      if (scripted.resetMidBody === true) {
        response.writeHead(scripted.status, { "Content-Length": "1000", ...scripted.headers });
        response.write("partial");
        setTimeout(() => response.destroy(), 20);
        return;
      }
      response.writeHead(scripted.status, scripted.headers ?? {});
      response.end(scripted.body ?? "");
      return;
    }

    if (url.pathname === "/files/") {
      const number = Number(url.searchParams.get("page") ?? "1");
      const results = options.pages[number - 1];
      if (results === undefined) {
        response.writeHead(404).end();
        return;
      }
      const nextQuery = new URLSearchParams(url.searchParams);
      nextQuery.set("page", String(number + 1));
      const next = number < options.pages.length ? `${origin}/files/?${nextQuery}` : null;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({ next, previous: null, total, per_page: results.length, results }),
      );
      return;
    }

    const download = options.downloads?.[url.pathname];
    if (download !== undefined) {
      response.writeHead(200, { "Content-Type": download.contentType });
      response.end(download.body);
      return;
    }
    response.writeHead(404).end();
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("stub: no TCP address");
  origin = `http://127.0.0.1:${address.port}`;

  return {
    origin,
    requests,
    answerNext(pathname, answer) {
      queued.set(pathname, [...(queued.get(pathname) ?? []), answer]);
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error === undefined ? resolve() : reject(error)));
      }),
  };
}
