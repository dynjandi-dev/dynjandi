# Release

What a change here announces, and to whom. **Every command that lands code reads this file before it closes
out** — the exact parallel to [`verify.md`](verify.md) for commands, [`executors.md`](executors.md) for
dispatch, [`git.md`](git.md) for git etiquette and [`tracking.md`](tracking.md) for workflow state, and for
the same reason: what deserves a note differs per repository, and a skill that assumes one project's answer
ships one project's habits everywhere.

**This file holds an answer, not a procedure.** Which paths announce, what records a note, and how often —
those are this project's choices. *When* a note is written relative to the gates, and which command writes
it, are not choices; they live in the skills, so a defect in one can be fixed by an update.

**An answer here has to be true.** [`verify.md`](verify.md) can say *no lint step* and be accurate — a
project without a linter chose that. This file cannot: *a change is announced by writing a note* is **false**
in a repository where nothing records one, and a false answer here is the same defect as a `done` row whose
**Files:** do not exist. Run `/onboard` to set it — that command either writes the true answer or makes it
true, and it refuses to write a mechanism that is not on disk.

**A note is not a release, and a merge is not a deploy.** Nothing in this workflow bumps a version, tags,
publishes, releases or deploys **on its own initiative** — only `/release`, or `/feature-close --release`,
in the turn somebody types it, and each of those runs what this file names rather than anything it knows.
What ships the change — and the **one event** that fires it, for a published package and a deployed app
alike — is the last answer in this file: *What a release ships, and on what event*. That answer also records
what the event **leaves behind**, which is a tag and a release for every path it ships.

What each section takes, and the alternative answers written out, are in
[`release.notes.md`](release.notes.md). `/onboard` reads that file when it fills this one.

## What announces a change, and to whom

Set by `/onboard` on 2026-10-01, after `release-init` put changesets in place.

| Path | Announces to | Deserves a note when | A bump means |
|---|---|---|---|
| `packages/sdk` | people installing `@dynjandi/sdk` from npm | its public API, runtime behaviour, dependencies or supported runtimes change — **not** tests, internal refactors, README wording or CI | while `0.x`: **minor is a breaking change**, patch is everything else (additions and fixes); ordinary semver from `1.0` |
| `packages/focal-picker` | people installing `@dynjandi/focal-picker` from npm — **nobody can yet**: it is not published, and nothing publishes it (`publish.yml` publishes the SDK only) | its public API, runtime behaviour, dependencies or supported runtimes change, **once it is published** — until then its changes announce nothing. Notes are written like the SDK's, and are then collected from `.changeset/` | while `0.x`: **minor is a breaking change**, patch is everything else (additions and fixes); ordinary semver from `1.0`, the same rule as the SDK's |
| `packages/cli` | people installing `@dynjandi/cli` from npm — on npm since `0.1.0`, published by hand on 2026-11-20 (*The CLI's first publish*); `publish-cli.yml` publishes every one after | its public API (commands, options, output, exit codes), runtime behaviour, dependencies or supported runtimes change — **notes are owed for every such change**. Notes are written like the SDK's, and are then collected from `.changeset/` | while `0.x`: **minor is a breaking change**, patch is everything else (additions and fixes); ordinary semver from `1.0`, the same rule as the SDK's |
| `packages/spec` | integrators reading the spec at its raw GitHub URL | **never on its own.** A contract change regenerates the SDK's types (`pnpm check:generated` fails until it does), so it is announced by the SDK's note | nothing changesets moves: the spec's version is `info.version` in `openapi.yaml`, bumped by hand by the rule in `packages/spec/README.md` |
| everything else — `context/`, `.github/`, `.changeset/`, root config | nobody | never | — |

**A path with no row is not the same as a path whose row says nothing.** A change touching a path this table
does not cover is **named in the report, given no note, and left alone** — this file is missing an answer,
which is `/onboard`'s work and not something to guess at mid-change. Never invent a row, and never refuse
ordinary work over a gap in a configuration file.

**One change can touch two paths with different answers.** The unit is the path, not the change: a change
touching two of the paths above owes whatever each of their rows says, which may be two notes, one, or
none.

## What records a note

**A note file per change, collected by changesets** (`@changesets/cli` 3.x, set up by `release-init`
0.23.0 on 2026-10-01; configuration in `.changeset/config.json`).

- **Where and what:** one file per note in `.changeset/`, named at random so two branches never collide.
  YAML front matter names the package and its level, then one or two sentences for whoever reads the
  release — `.changeset/README.md` shows the format. An agent writes the file by hand; `changeset:add` is
  the interactive way to make one.
- **Scripts:** `changeset:add` writes a note, `changeset:status` reports whether changed packages carry one
  (against `origin/main`), and `changeset:prepare-release` consumes the notes — the Bump wire below.
- **Settings:** private packages are neither versioned nor tagged (`privatePackages: { version: false, tag:
  false }`). That is right here: the private packages are `packages/spec`, which is not deployed and whose version
  is not a `package.json` field (table above), and `packages/checker`, whose page is deployed by `pages.yml`
  but never versioned or tagged. **No dependent can be dragged into a release**: the SDK
  depends on no workspace package. `access: "restricted"` only governs `changeset publish`, which nothing
  here runs — `publish.yml` publishes with `npm publish --access public`.
- **The changelog is generated** by `changeset:prepare-release`, into the `CHANGELOG.md` of each package whose
  notes it consumes: `packages/sdk/CHANGELOG.md`, and `packages/cli/CHANGELOG.md`, which its first release creates
  (*The CLI's first publish*, step 1). It is an output, not a documentation surface, so `stack.md` does not index
  it.

**`packages/focal-picker` is public and unpublished.** Its `package.json` is not private, so changesets
would version and tag it, but `publish.yml` reads `packages/sdk/package.json` only and publishes the SDK
only: **nothing publishes `@dynjandi/focal-picker`**, and its first publish needs a person and a decision of
its own (the plan for issue #4 leaves it out). `pnpm check:package` packs it and runs `npm publish
--dry-run` over it all the same, which is how it is kept publishable; `npm view` finds no such package, so
the dry run is always run.

**`packages/cli` is public and on npm.** Its first version, `0.1.0`, was published by hand (*The CLI's first
publish*), and `publish-cli.yml` publishes every one after. `pnpm check:package` packs it, requires the `dynjandi` bin in the
tarball, and runs `npm publish --dry-run` over it.

**Nothing asks for a note on a change — a gap.** No CI job runs `changeset:status`, and no pull request is
asked whether it carries one. If a check is added, it must **exempt a commit where `packages/sdk`'s or
`packages/cli`'s `version` moved** — the commit where the notes were consumed has none pending and owes
nothing, and those are the conditions `publish.yml` and `publish-cli.yml` key on. **Never silence such a check
with an empty note** on a release commit.

## At what granularity

**Once per feature.** The note is written by `/feature-close`, before the commit that retires the feature,
so it rides whatever that command hands over. No phase writes one.

**This is one answer for the project, not a column in the table above.** The table asks *does this path
deserve a note*; this section asks *what leaves this repository as a unit*, and that is a property of the
repository rather than of the path a change happened to touch.

**Granularity governs the plan flow, and `/orchestrate` has neither value.** That command has no entry, no
plan and no ledger, so *per phase* and *once per feature* are both unreadable there: **the change is the
unit.** It still consults the table above, so a docs typo gets no note because column three says so.

**The bump level is confirmed where the note leaves this machine, not where it is written**, as often as
the next answer says. A note is a tracked file that publishes nothing until a version moves, so the level is cheap to correct right up to the
release. `/feature-close` shows the notes a feature carries and confirms their levels — writing them under
*once per feature*, reading what the phases wrote under *per phase* — and [`git.md`](git.md)'s
*Push and pull request* answer decides whether that is the last moment before a push or before a handover.

**`/release` is where that gap finally closes, and it says so while asking.** It lists every note it is
about to consume — including ones written for work somebody else has already merged — and after it has run
there is no note left to correct. A level is cheap right up to that confirmation and not past it.

## When a note's level is confirmed

Set by `/onboard` on 2026-12-14, with the update to 0.34.0.

**Breaking levels only: `major`, and `minor` on a `0.x` path.** A note is written at the level the command
recommends and the work carries on, **except** a note proposed at a breaking level, which is confirmed with
the user first. This is the shipped *Major only* answer **extended**, and a command that routes on that
answer must take the extension with it: **a proposed `minor` on `@dynjandi/sdk`, `@dynjandi/cli` or
`@dynjandi/focal-picker` is asked**, exactly as a `major` is.

**Why the extension.** The table above makes a breaking change on a `0.x` path a `minor`, never a `major`,
and all three of those packages are `0.x`, so a plain *Major only* would never ask about a breaking change
here. A `patch` (additions and fixes) is not asked. From `1.0` a path's breaking level is `major` and it
follows plain *Major only*.

**A file without this section reads as *always*.** An install from before the answer existed keeps asking
until `/onboard` writes it. Where a level is not confirmed, the report and the pull request body name it
with its one-line reason, so it is reviewed there; `/release` still shows every level before it is final.

## What a release ships, and on what event

**One event ships anything: the merge to `main` of the pull request where `changeset:prepare-release` ran,
moving `packages/sdk/package.json`'s or `packages/cli/package.json`'s `version` to one npm does not hold.**
What fires on it is [`publish.yml`](../.github/workflows/publish.yml) for the SDK and
[`publish-cli.yml`](../.github/workflows/publish-cli.yml) for the CLI, not this workflow's skills: the one of them that bumps
does so only when typed, and none tags or publishes. A merge that does not move the version ships nothing,
and landing a change is still not shipping it.

As of 2026-10-19, one line each. The bump is shared; the tag, release and publish below are the SDK's, and the
CLI's are the same wires in `publish-cli.yml` (*How the CLI is published*).

- **Bump** — `changeset:prepare-release`: it consumes the pending notes into the `CHANGELOG.md` of each
  package they name and moves that package's `version`, and it cannot be run twice over the same notes.
  **Run by `/release`**, typed by a person on an up-to-date `main` once notes have accumulated there: it makes `release/<name>` with the
  release form in [`executors.md`](executors.md)'s *Branch and worktree*, runs the script once, and ends at
  a pull request. `/feature-close --release` runs the same script on a feature's branch instead, for a
  release fused into that feature's merge. Nothing in CI runs it. First run on 2026-10-01, on the
  `sdk-ecosystem` branch, where it cut `0.1.0`; most recently by `/release` on 2026-11-19 (pull request #89), which cut
  `@dynjandi/sdk` `0.2.1` and `@dynjandi/cli` `0.1.0`.
- **Tag** — `publish.yml`, after a successful publish: `sdk-v<version>` on the commit the run is for. The
  name has no `/` so it is safe inside a `raw.githubusercontent.com` URL. It has run for every version CI
  published: `sdk-v0.1.1`, `sdk-v0.2.0` and `sdk-v0.2.1` exist. `0.1.0` was never tagged (*The first publish*,
  step 6).
- **Release** — `publish.yml`, in the same job as the tag. It is idempotent: a tag or release that already
  exists for the version is a notice, not a failure. There is a GitHub release for each of those three tags.
  **Gap:** its text is fixed (an npm link and the spec URL); it does not carry the version's
  `CHANGELOG.md` entry, so the note never reaches the page written for its reader.
- **Publish** — `publish.yml`, on a push to `main` when the version is not on npm, after the live smoke
  test passes. `0.1.0` was published by hand (*The first publish*); `0.1.1`, `0.2.0` and `0.2.1` were published by this
  workflow through the trusted publisher, each with provenance (`npm view @dynjandi/sdk@<version>
  dist.attestations`), the last on 2026-11-19. `@dynjandi/sdk` goes to npm; **the spec is not
  published by anything**: its stable URL is the raw GitHub one on `main`, and a release makes
  `sdk-v<version>` addressable as a snapshot of it (below).
- **Deploy** — `pages.yml` deploys `packages/checker`'s page to GitHub Pages on a push to `main` that touches
  `packages/checker/**`, `pnpm-lock.yaml` or the workflow, once a person has enabled Pages. That is not a
  release: no note, no tag, no bump. Nothing else is deployed from this repository. **But the spec's stable URL serves
  `main`**, so a change to `openapi.yaml` is live at that URL on every merge, released or not; only the
  `sdk-v<version>` snapshot waits for a release. Acceptable while the spec describes the live service,
  which ships from another repository — and written down so nobody reads the stable URL as released.

**A feature's merge lands a note and ships nothing.** It ships only when it is the merge where
`changeset:prepare-release` moved the version.

| Path | On the release merge | Leaves behind |
|---|---|---|
| `packages/sdk` | published to npm by `publish.yml` | `sdk-v<version>` tag + GitHub release, by `publish.yml` |
| `packages/cli` | published to npm by `publish-cli.yml` (its publish job has not yet published a version; `0.1.0` was by hand) | `cli-v<version>` tag + GitHub release, by `publish-cli.yml` (written, never run) |
| `packages/spec` | nothing — it is already live on `main`; the release's tag makes a snapshot of it addressable | the SDK's tag |

### How the SDK is published

| Question | Answer |
|---|---|
| Event | a **push to `main` that touches `packages/sdk/**`, `pnpm-lock.yaml`, `LICENSE` or `publish.yml`**. That only starts the run; whether anything publishes is the next row. There is no `workflow_dispatch`, so nothing can start it by hand |
| Gate | **the registry.** `check` reads `version` from `packages/sdk/package.json` and runs `npm view "@dynjandi/sdk@<version>" version`. On npm already: a notice and a green stop (so a re-run, an unbumped change and a run after a half-failed publish all stop green). Not on npm: smoke, build, publish, release. `publish` asks again, in case the registry moved |
| Precondition | the live smoke test, `smoke.yml` called with the Actions secret `DYNJANDI_SMOKE_PROJECT_KEY`, **only when there is a version to publish**. It runs two suites, both of which must pass: the SDK's smoke test (`packages/sdk/tests/live/`), then the CLI's contract suite (`packages/cli/tests/live/contract.test.ts`, the spec's statuses, error messages, record shape and cache headers checked against the service). A failure of either (drift between the spec and the service, or an outage) blocks the publish, even when the case that failed is one the SDK does not read; fix the cause and re-run the failed workflow, or push again |
| Jobs | `check` (`contents: read`) → `smoke` → `build` (`contents: read`: install, build, `pnpm --filter @dynjandi/sdk run test` (the SDK's tests; the picker's browser tests run in `ci.yml`, and this job installs no Chromium), `pnpm check:package`, `pnpm pack`, upload the tarball) → `publish` (`id-token: write`, **no checkout, no install, no cache**: downloads the tarball, `npm publish`) → `release` (`contents: write`, runs only `gh`). So no dependency's code runs in a job that can request an npm OIDC token, and the job that can write the repository runs no dependency code either. Every job refuses any ref but `refs/heads/main`, because npm trusts any run of this file; that stops accidental runs, not someone with push access, since it is only as strong as the copy of the file being run |
| Authentication | npm **trusted publishing** (OIDC). **No npm token exists**, in the repository, in secrets or anywhere. It needs npm >= 11.5.1 and Node >= 22.14.0; the job uses Node 24 and fails if `npm --version` is older |
| Provenance | **yes, for every version the workflow publishes.** npm generates it automatically for a trusted publish from a public repository of a public package ([docs.npmjs.com/trusted-publishers](https://docs.npmjs.com/trusted-publishers), "Automatic provenance generation"); the workflow also passes `--provenance`, so a publish that could not produce it fails. `repository.url` in `package.json` must match this repository. **`0.1.0` has none**: it is published from a person's machine |
| Pack and publish | `pnpm pack` from `packages/sdk` (its `prepack` rebuilds `dist/` and copies the root `LICENSE` in; the SDK has no `workspace:` dependency, so nothing is rewritten), then `npm publish <tarball> --access public --provenance` |
| Dry run | `pnpm check:package` in [`verify.md`](verify.md) and `ci.yml`: asserts the tarball's contents and runs `npm publish --dry-run`, which npm refuses over a version it already holds, so it is skipped then and the real dry run is seen on the change that bumps the version |

### The first publish is by hand, and the trusted publisher names `publish.yml`

**Done, except steps 6 and 7's tag half.** `0.1.0` is on npm and
`README.md` and `packages/sdk/README.md` no longer say otherwise. **No `sdk-v0.1.0` tag or GitHub release
exists**, so step 6 is still open, and is a person's to run; the spec has versioned URLs from `sdk-v0.1.1` on. Step 4's trusted publisher is
configured: CI has published every version since `0.1.1`. The steps below
stay as the record of how it was done.

A trusted publisher can only be configured on npmjs.com **for a package that already exists**, so CI cannot
publish `0.1.0`. **`0.1.0` is cut by changesets first**: `packages/sdk` stays `0.0.0` on the feature branch
until its first note is consumed by `changeset:prepare-release`, which moves it to `0.1.0` and writes the
first `CHANGELOG.md` entry. That runs on the branch before `/feature-close`, because npm needs the first
publish before the merge — the one release cut ahead of the feature's close. Publish only after it. **The first publish of `@dynjandi/sdk` is a person's, and it is permanent**: a published
version can be neither changed nor reused. Do it before the change that adds `publish.yml` merges to `main`,
from the commit that will merge. If the merge comes first, the run finds `0.1.0` absent, runs the smoke
test and then fails at `npm publish`, because no publisher is configured yet (nothing is published, and the
tag and release are not created). To recover, do steps 1–4 below from `main`. The failed run can be left
alone; no run follows on its own. Re-running all jobs stops green at `check`. Re-running only the failed
job lets `publish` find `0.1.0` and exit 0, and `release` then tags `sdk-v0.1.0` on the merge commit.

1. `pnpm install --frozen-lockfile`, then `pnpm build && pnpm --filter @dynjandi/sdk run test && pnpm check:package`.
2. From `packages/sdk`: `pnpm pack --pack-destination "$(mktemp -d)"` (note the directory it prints), which
   runs `prepack`. A bare `npm publish` from the package directory would also run `prepack`, but publish the
   tarball so that it is the one that was inspected.
3. `npm login` (the account must belong to the `@dynjandi` organisation; 2FA applies), then
   `npm publish <dir>/dynjandi-sdk-0.1.0.tgz --access public`, then `npm view @dynjandi/sdk version`.
4. On npmjs.com, **the package's Settings, Trusted publishing, GitHub Actions**: Organization or user
   **`dynjandi-dev`**, Repository **`dynjandi`**, Workflow filename **`publish.yml`**, Environment **empty**.
   **Allowed actions: tick `npm publish`** (a publisher created now allows only `npm stage publish` by
   default, which would refuse the workflow's `npm publish`). Each field is
   case-sensitive and cannot be edited afterwards, only deleted and re-created, which is why publishing lives
   in its own file: **renaming or moving `publish.yml` breaks publishing**, and so does moving the job into
   `ci.yml`.
5. Optionally, the package's **Publishing access**: "Require two-factor authentication and disallow tokens".
   Trusted publishing keeps working; it only closes the token route.
6. Merge. The run finds `0.1.0` held and stops green, so **no tag or release exists for `0.1.0`**. To give it
   one, by hand, once: `gh release create sdk-v0.1.0 --target <the commit on main the merge produced> --title
   "@dynjandi/sdk 0.1.0" --notes "..."` (with a squash merge, the commit `0.1.0` was packed from is not on
   `main`; the merged commit holds the same tree). Without it, the spec has no versioned URL until `0.1.1`.

7. Once `npm view` returns it, delete the "not on npm until" / "until the first version has been published"
   wording in `README.md` and `packages/sdk/README.md`, which is true today and stops being true then; and if
   step 6's tag was made, the "No such tag exists yet" sentence in `packages/spec/README.md`.

The Actions secret `DYNJANDI_SMOKE_PROJECT_KEY` must exist for the smoke test to pass (phase 5 set it).

### How the CLI is published

The SDK's flow ([`publish.yml`](../.github/workflows/publish.yml)) for a second package, in its own file,
[`publish-cli.yml`](../.github/workflows/publish-cli.yml). **Its publish job has not yet published a version.** The run on the `0.1.0` release merge (2026-11-19) passed
every precondition and failed at `npm publish` with `E404`, because the package did not exist yet and so had no
trusted publisher: the release pull request merged before the hand publish below. `0.1.0` was then published by
hand on 2026-11-20 and the trusted publisher configured, so the next version is the first CI publishes.

| Question | Answer |
|---|---|
| Event | a **push to `main` that touches `packages/cli/**`, `pnpm-lock.yaml`, `LICENSE` or `publish-cli.yml`**. That only starts the run; whether anything publishes is the next row. There is no `workflow_dispatch` |
| Gate | **the registry**, as for the SDK: `check` reads `version` from `packages/cli/package.json` (plain `x.y.z` only; **`0.0.0`, the unreleased placeholder, is never published**: it is a notice and a green stop, so a run before the first version cannot publish it, even once the trusted publisher exists) and runs `npm view "@dynjandi/cli@<version>" version`. On npm already: a notice and a green stop. Not on npm: the preconditions, build, publish, release. `publish` asks again, in case the registry moved |
| Preconditions | two, both only **when there is a version to publish**, and both must pass: `smoke.yml` (called with `DYNJANDI_SMOKE_PROJECT_KEY` passed by name, the way `publish.yml` calls it; its `workflow_call` declares that secret as required; it runs the SDK's smoke test and the CLI's contract suite against the live service) and `management-api.yml` (its `workflow_call` takes no secret; it checks the management API's published document for the calls and fields `dynjandi setup` uses). The second is not in `smoke.yml` so a dashboard change cannot block an SDK release, and it is here because `setup` is the CLI's. A failure of either blocks the publish; fix the cause and re-run the failed workflow, or push again |
| Jobs | `check` (`contents: read`) → `smoke` and `management` → `build` (`contents: read`: install, `pnpm build`, `pnpm --filter @dynjandi/cli run test`, `pnpm check:package`, `pnpm pack` from `packages/cli`, upload the tarball) → `publish` (`id-token: write`, **no checkout, no install, no cache**: downloads the tarball, `npm publish`) → `release` (`contents: write`, runs only `gh`). Every job refuses any ref but `refs/heads/main`, because npm trusts any run of this file; that stops accidental runs, not someone with push access |
| Authentication | npm **trusted publishing** (OIDC), **no npm token anywhere**, with the same npm >= 11.5.1 and Node >= 22.14.0 guard as the SDK's. The trusted publisher on npmjs.com names **`publish-cli.yml`**, and renaming or moving the file breaks publishing |
| Provenance | **yes, for every version the workflow publishes**: npm generates it for a trusted publish from a public repository of a public package, and the workflow passes `--provenance` so that a publish that cannot produce it fails. `repository.url` in `packages/cli/package.json` must match this repository. **The first version has none**: it is published from a person's machine |
| Tag and release | `cli-v<version>` on the commit the run is for, and a GitHub release, idempotent. The prefix keeps it apart from `sdk-v<version>`; nothing here is versioned by it (the spec's snapshot URL is the SDK's tag) |
| Pack and publish | `pnpm pack` from `packages/cli` (its `prepack` rebuilds `dist/` and copies the root `LICENSE` in), then `npm publish dynjandi-cli-<version>.tgz --access public --provenance` |
| Dry run | `pnpm check:package`, as for the SDK |

### The CLI's first publish is by hand, and the trusted publisher names `publish-cli.yml`

**Done, except step 4: `0.1.0` is on npm (published by hand on 2026-11-20) and the trusted publisher names
`publish-cli.yml`.** The steps below stay as the record of how it was done. A trusted publisher can only be configured on npmjs.com for a
package that already exists, so CI cannot publish the first version, and the first publish is permanent. In
this order:

1. Run `/release` for the version. It consumes the CLI's pending notes into `packages/cli/CHANGELOG.md` and
   moves `packages/cli/package.json`'s `version` off `0.0.0`, on a release pull request. Nothing else bumps.
   **Then add a commit to that release branch that removes the "not on npm" wording from the files inside the
   tarball** (`/release` edits nothing else, so this is a person's or an agent's), before step 2, because step 2
   packs from the branch's head and the tarball becomes the package's npm page and description. The wording is
   in `packages/cli/README.md` (the status line, the `npx` sentence under the `setup` quick start, and the two
   "not on npm yet" comments in the CI recipes) and in `packages/cli/package.json` (the `description`'s "Not yet
   published;"). It is true once the release pull request merges, and the first version cannot ship it any later.
2. The owner runs `npm publish` from `packages/cli`: `pnpm pack --pack-destination "$(mktemp -d)"` there
   (it runs `prepack`), then `npm login` (the account must belong to the `@dynjandi` organisation; 2FA
   applies), `npm publish <dir>/dynjandi-cli-<version>.tgz --access public`, then `npm view @dynjandi/cli
   version`. Do it from the commit that will merge, and before the release pull request merges: if the merge
   comes first, the run finds the version absent, passes the preconditions and fails at `npm publish` because
   no publisher is configured (nothing is published, no tag or release is made; recover from `main` with
   steps 2 and 3 and re-run only the failed job).
3. On npmjs.com, **the package's Settings, Trusted publishing, GitHub Actions**: Organization or user
   **`dynjandi-dev`**, Repository **`dynjandi`**, Workflow filename **`publish-cli.yml`**, Environment
   **empty**, and **Allowed actions: tick `npm publish`**. The fields are case-sensitive and cannot be edited,
   only deleted and re-created. Optionally set **Publishing access** to "Require two-factor authentication and
   disallow tokens".
4. Tag `cli-v<version>` (with its GitHub release): `gh release create cli-v<version> --target <the commit on
   main the merge produced> --title "@dynjandi/cli <version>" --notes "..."`. The run that merges the release
   finds the version held and stops green, so it makes none.
5. Remove "not yet on npm" from what is outside the tarball: `README.md` (the `packages/cli` row and the two
   paragraphs that say "not on npm") and the "not yet published" wording in `context/stack.md`. The CLI's own
   README and `package.json` were done in step 1, since they ship in the tarball.

The first version CI publishes is the one after it, and that run is what shows the publisher is configured.

### How a release is cut

1. Every change that deserves a note (table above) carries one in `.changeset/`, and it lands on `main` with
   the feature's merge, where the notes accumulate.
2. On an up-to-date `main`, type `/release` (or `/release "<name>"`). It runs Gate 1, lists every pending
   note and its level for you to confirm, makes `release/<name>` with the release form in
   [`executors.md`](executors.md), runs `changeset:prepare-release` once — consuming the notes, writing the
   `CHANGELOG.md` of each package they name and moving its `version` — commits, pushes, and opens a pull
   request. Nothing merges it. To release with one feature instead, `/feature-close --release` runs the same
   script on that feature's branch, committed separately from the work.
3. A person merges it to `main`. For each package whose version moved, its workflow finds the version absent
   from npm, runs its preconditions, builds, publishes with provenance, then tags and cuts the GitHub release:
   `publish.yml` for the SDK (`sdk-v<version>`), and `publish-cli.yml` for the CLI (`cli-v<version>`). The
   CLI's first version is the exception: it is published by hand before this merge, so the run finds it held
   and stops green (*The CLI's first publish*).
4. The spec at that version is
   `https://raw.githubusercontent.com/dynjandi-dev/dynjandi/sdk-v<version>/packages/spec/openapi.yaml`.

**A published version is permanent.** The gate means a version is never published twice, and never
overwritten: fix forward with a new one.

## The rules that hold either way

- **A note is part of the change, and shares its fate.** It lands with the code it describes, under
  whichever answer [`git.md`](git.md) gives about who commits. A change that is abandoned takes its note
  with it.
- **Re-entering the work does not write a second note.** A resumed phase and a review loopback both come
  back through the same step. Update the note that is already there — two files describing one change do
  not conflict and are both counted, which is the one case where doing the right thing twice is the
  failure.
- **Landing a change is not shipping it.** A merged feature carries a note and nothing else; the change
  reaches users on the event above, which is somebody's deliberate act. Never report work as released,
  deployed or live because it landed — say what it is waiting for.
- **A dropped feature announces nothing, and its landed phases keep their notes.** A note belongs to the
  change that landed, not to the outcome the feature was later given.
- **Saying nothing is not the same as answering *no*.** Where a change owes no note, name the paths that
  were checked and why none of them deserved one — the rule a plan's §7 Documentation already follows.
  An empty report reads as "nobody looked".
- **A missing entry is skipped, never faked** — the same rule [`verify.md`](verify.md) states about an empty
  section, applied to a path with no row.
- **A note that describes nothing is never written to satisfy a check.** Mechanisms that gate on notes
  commonly offer a placeholder note carrying no change, for the case of a change that genuinely announces
  nothing — and it is the obvious way past a check that has gone red on a commit which owes nothing, a
  release most of all. **Reaching for it is the signal that the check is asking the wrong question**, so
  the work is to fix the check and to say in the report that it was wrong. Writing the placeholder instead
  trains everyone who sees the commit that notes are what you feed a gate, and a gate that a lie satisfies
  has stopped being one — which is paid for later, by whoever reads a changelog missing an entry for code
  it shipped.
- **This file is unaffected by [`tracking.md`](tracking.md).** A note is an artifact of the change, so it is
  a file in this repository under both of that file's answers. There is no *Under the tracker answer*
  section here, and its absence is deliberate.
- **If this file is missing, the answer is the first one in every section.** An install from before it
  existed has no policy written down: treat it as *nothing here announces a change*, say so once, and name
  `/onboard`.
