# Notes

Non-blocking observations from the phase reviews of `uploadcare-import` (#129). Branch-local; `/feature-close` deletes this file.

- **Phase 1:** `redirect: "error"` on the Uploadcare listing has no test (a 302 to a second stub would pin it); a refused redirect is a `TypeError`, so `withRetry` retries it five times before failing.
- **Phase 1:** the 120 s cap on `Retry-After` (`retry.ts`) is chosen, not derived, and has no §8 row; HTTP-date `Retry-After` falls back to the backoff, as §8 says.
- **Phase 1:** `downloadOriginal` lets `RetryExhaustedError` propagate where `listFiles` wraps it; Phase 3 must catch it per file, or one bad CDN file ends the run.
- **Phase 1:** `listFiles` takes a test-only `apiOrigin`. If Phase 3/4 expose a way to point the CLI at another Uploadcare origin (the e2e needs one), that decides where the Uploadcare secret goes and should be a recorded decision.
- **Phase 1:** `downloadOriginal` reads the body with no byte cap; §2's memory bound assumes files stay under the project maximum. Phase 3 could skip files whose listed `size` is over the limit, or the reader could take a `maxBytes`.
- **Phase 1:** tests use `(failure as UploadcareError)` where `toMatchObject` would avoid the assertion; `MAX_REASON_LENGTH` in `uploadcare.ts` only trims fixed strings; an unparseable `next` is untested.
- **Phase 1:** `downloadOriginal`'s 600 s per-attempt body timeout is chosen, not derived, and has no §8 row; a server that stalls after its headers can hold a worker ~50 minutes silently. An idle timeout may serve D6 better.
- **Phase 1:** no test pins the 30 s headers timeout or the 600 s body timeout (fake timers or injected timeouts would).
- **Phase 1:** a 204/205 download is retried five times and ends as `RetryExhaustedError`, because the rebuilt `Response` cannot carry a body for those statuses.
- **Phase 1:** `downloadOriginal` rebuilds a `Response` over the bytes and reads them again, briefly holding two to three copies of each file against §2's memory bound.
- **Phase 2:** failed reasons are the service's untrusted `error` text, redacted but not stripped of control characters; Phase 3 should scrub on print (setup's `printable`/`scrub`). The 402 and quota stop reasons give no next step.
- **Phase 2:** `uploadFile` copies the bytes once into an `ArrayBuffer` for `BlobPart` typing, so each upload holds two copies; typing `bytes` as `Uint8Array<ArrayBuffer>` would avoid it.
- **Phase 2:** the 600 s upload timeout per attempt is chosen, not derived, and untested (`init.signal` is not asserted); a 201 with `id: ""` being `failed` is untested.
- **Phase 2:** tests pin the code's own `"<status>: <message>"` reason format and Phase 1's `"gave up after 5 attempts"` wording rather than only the sourced part.
- **Phase 2:** a 201 whose body fails validation is `failed` though the service kept the file, so a re-run uploads it again; the reason could say the file may exist.
- **Phase 2:** `isRecord`/`field` are duplicated across `dynjandi.ts`, `report.ts` and `uploadcare.ts`.
- **Phase 2:** a refused connection to a `localhost` origin is an `AggregateError` with an empty message, so `describeCause` falls back to the generic reason; it could use `code` or the first of `errors`.
- **Phase 3:** untested rules: the control-character scrub on stderr (`run.ts` `say`), a report append failing mid-run (stops, exit 1), and `DYNJANDI_ORIGIN` as `[::1]`, `localhost` or with a user name.
- **Phase 3:** the `--json` field names, exit 2 for a bad origin, and the uuid as a fallback filename are decided only by the code; Phase 4's docs make the JSON shape a contract.
- **Phase 3:** a set-but-unusable key is reported as "not set" (setup tells the two apart); report errors print only the error code ("unreadable" when none); a weak `toContain("3")` assertion in `run.test.ts`.
- **Phase 3:** the `main` docstring in `cli.ts` still ties exit 3 to `setup`; `say`/`halted`/`stopRun` are const arrows; an unreachable silent return in the worker; not-an-image files get a new `skipped` line on every re-run.
- **Phase 3:** `stack.md`'s Layout line says `tests/import/` uses a stubbed `fetch`, but `uploadcare.test.ts` starts a real local HTTP stub.
- **Phase 3:** §7 assigns `stack.md`'s Documentation entry for `packages/cli/README.md` to Phase 3, but it can only be true once Phase 4 writes the README section; Phase 4 carries it.
- **Phase 4:** doc slips: "exit 0 ... or a dry run" (CLI README, `import.md`) is too broad, since a dry run with a malformed entry exits 1 and a refused listing 3; "one sentence on standard output" is 2-4 lines; a dry run reads but does not require `DYNJANDI_PROJECT_KEY`; `import.md`'s example says "a real run's values" but `bytes: 806` matches none; the CLI README line "The other commands, `dynjandi import uploadcare` (see below) and:" reads poorly.
- **Phase 4:** `import.md` asks consent only before the full run, though the `--limit 2` trial also uploads; the root README gives `npx @dynjandi/cli import uploadcare` without the CLI README's "run it from a checkout until a release" sentence.
- **Phase 4:** e2e titles promise more than they check ("no output holds it" searches only the second run; the dry run does not check the dev server saw no upload); `stopped` is matched on the code's own wording; `as` assertions on report lines; the e2e cannot cover paging, since a stub `next` is refused by the same-origin rule under the preload.
- **Phase 4 (loopback fix to Phase 2's sink):** the `image/*` type filter in `run.ts` also passes `image/svg+xml`; narrowing it to the six types the service accepts would close that. New tests use `as FormData`/`as File`.
- **Machine, not this feature:** `packages/cli/tests/containers.test.ts` and `docker.test.ts` fail 31 tests on this Mac at `fa9a850`, identically on the clean main checkout; CI's `check` jobs pass. The tests expect `tests/support/fake-docker.mjs` first on PATH but output shows the real `docker` pulling the renderer image.
