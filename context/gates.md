# The gates, and what happens to what they find

Read this before running either gate, and before a push that publishes what one gated. `/feature-implement`,
`/orchestrate`, `/feature-close` and `/release` each link it where they act on it; a command that does
neither has nothing here to act on. The standing rules in [`workflow.md`](workflow.md) hold here as
everywhere.

Why each rule is what it is is in [`gates.notes.md`](gates.notes.md). Nothing in the loop reads that file.

## The gates

**Gate 1 — verification.** Read [`verify.md`](verify.md) and run **every section above *Not run by Gate
1*, in order** — Lint → Typecheck → Build → Test first, then anything that file adds after them. Those four
are the headings every project has, not the whole of what one checks: an end-to-end run, an accessibility
suite or a size budget that is cheap enough to run on every phase is a section like any other, and a
project that has one with nowhere to write it down is a project where this gate reports green for a change
that broke it. Never carry a copy of those commands and never invent one. A missing section is skipped, never
faked. Exit 0 is the verdict regardless of what any summary text claims. If `verify.md` does not exist, stop
and say so.

**Then run this tool's own check**, at the version this install records: `npx
@baldurpan/create-ai-workflow@<version> check`, `<version>` being `version` in `context/.state/manifest.json`.
It reads the shape of the roadmap, the plans and their ledgers, never the code, and it is one more section:
its exit is its verdict, and its line in the record is `Gate-1: check exit <code>`. No manifest or no
version: run no other version, `@latest` included; the line is `Gate-1: check skipped`, saying why.

**Gate 1 leaves a record, not a claim.** The commit that carries the work ends with one line per section,
`Gate-1: <section> exit <code>` or `Gate-1: <section> skipped`, then `Gate-1-Tree: <hash>`, its tree:
`git write-tree` once the change is staged. Where the user commits, hand them the record's lines for their
message, all but `Gate-1-Tree`, which needs staging. **Before `/feature-close` or `/orchestrate --pr`
pushes**, every commit not on the remote's default branch, merges and the commits `/feature-close` makes
itself aside, carries `Gate-1:` lines with every exit `0`, and any `Gate-1-Tree:` lines include its own tree;
a commit rewritten since holds what the gate never ran on. **Check it with `npx
@baldurpan/create-ai-workflow@<version> check --gate-record <base>`**, `<base>` the fetched remote default
branch such as `origin/main`, with `--exempt <sha>` for each commit `/feature-close` made itself; with no
version, read `git log <base>..HEAD` by hand. Stop and name every commit that fails. One made by hand is among
them, since this push would publish it as gated; an override is the user's. Merging the default branch in
keeps every record whole. After a rebase, re-run Gate 1 at each named commit and reword its record, which
keeps the tree; on a pushed branch that is a rewrite, asked for by name. No hook does this: a person's own
push is theirs.

**Gate 2 — review.** It opens with the comment check, before any review is dispatched: run
`sh context/comment-check.sh` from the repository's root. It reads the working tree against `HEAD`, which is
the change as the gates meet it; where the work is already committed, give it the commit the work started
from. Each line it prints is a comment with no URL, a blocking item per *A comment carries a URL, or it does
not exist* in [`roles/coder.md`](roles/coder.md), and exit 1 is a `FAIL` looped back like any other, against
the same cap. Exit 2 means it could not run: say so, and review without it. Then dispatch per
[`executors.md`](executors.md). Every verdict needs concrete evidence —
file paths, command output — and every item in it is **blocking or it is not.** A `FAIL` is looped back on.
Cap: two loops, then the phase goes `blocked` and the run escalates; a test-only fix is made in-host first. **Escalating is not a substitute for
recording** — the conversation ends, the ledger does not, so the row is written before the hand-back.

**A loopback leaves a line too**: `Loopback: <feature> Gate <n>: <kind>` in Gate 1's record, one per loop,
`<feature>` being `-` under `/orchestrate`. The kind is the mistake in plain words, not the file and line.
The session that finishes a `blocked` phase writes its Note's reason as one. **A review thread fixed under
`/orchestrate --pr` leaves one too**, `Loopback: - Review: <kind>`. Nothing checks these lines:
`/feature-close` reads them.

## What happens to a defect the gate found

A review produces two kinds of thing, and the difference is the only one that matters: **does it block this
phase, or not.** There is no severity scale and no second status vocabulary — a phase has four states, they
are the four in the ledger, and **nothing below adds to them**: the file this section ends up describing
holds no status, gates nothing, and is read by no command.

### A defect this work put there is never filed

**Ask where a defect came from before its kind.** *This work* is the feature, any phase of it, or the one
`/orchestrate` change.

| The defect | It |
|---|---|
| **this work put it there** | **blocks**, whatever the reviewer called it. A rule in it a regression could break with the suite green is a test this phase writes |
| **it was there before**, in a file this phase changes, and the fix is one targeted edit needing no new decision | **blocks** too. If the fix grows or one loop does not settle it, back it out, judge it as below: it never holds the phase |
| **anything else** | is judged as below |

**A blocking item has three ends, and the run that found it picks one before it reports:**

| End | When | Where the record lives |
|---|---|---|
| **fixed** | the loopback fixes it and the gate re-passes | nowhere — there is nothing left to record |
| **`blocked`** | the gate's cap stood, or it cannot be fixed in this phase | the phase's own ledger row: status `blocked`, the reason in its Note |
| **filed** | it is real work that outlives this phase, and it was there before | a bug, or a backlog entry — see *A bug is not a backlog entry* |

**A non-blocking observation has two ends, and kind decides which** — not size, and not how interesting it
was to find:

| End | When | Where the record lives |
|---|---|---|
| **a bug** | it is a real defect that was there before, and it is user-visible or a regression would land green — the gates pass and the defect ships anyway | wherever this project already files bugs |
| **a backlog entry** | it is not a defect, and it is work you would want a `history.md` row for | the backlog, added by `/roadmap` |
| **a note** | anything else | `notes.md` in this branch's working tree, until the branch ends |

### A bug is not a backlog entry

**The backlog is a list of features** — work you would want a `history.md` row for. A defect is not one,
however real it is.

**A bug goes wherever this project already files bugs**, carrying this project's own labels. The workflow
does not rank it or carry it, and only `/roadmap`'s print counts it: [`tracking.md`](tracking.md) adds
one bit to an issue and branches on nothing else, and a bug is outside that bit.

> **A gate never applies the backlog label.** That label is what `/roadmap` writes, and that command
> applies the worth-adopting test first — *would you want a history row for it* — then writes what an entry
> needs to be ranked. A gate that labels an issue itself has appended to the backlog while skipping the one
> test that decides whether it belongs there, and produced an entry missing what the ranking reads. Where a
> finding really is a feature, **run `/roadmap` and let it decide.**

**Nothing enters the backlog except through `/roadmap`.** `/tracking-migrate` and `/feature-plan` also
write the label, and both only move or divide what `/roadmap` has already admitted.

**This is the third category the loop had no word for.** A feature is planned and gets a history row; a
task is `/orchestrate`'s and is not written down at all; a bug is recorded and is neither.

### `notes.md`

**`notes.md` is branch-local, advisory and disposable.** The first note that needs it creates it; it is
never installed and there is no stub. **Nothing reads it** — no gate consults it, no command parses it, no
refusal turns on it, and `check` has no rule about it. It carries no severities, no ids and no statuses,
because nothing tracks the state of something nothing acts on.

> **`/feature-close` deletes it whole** — no triage, no dispositions, no sweep. Anything that should
> outlive the branch was promoted to an issue while the branch was alive. **This is the entire bound:** the
> file cannot accumulate across features because it does not survive one, which is a property of the
> lifecycle rather than a rule somebody has to keep.

**The ledger is the record, because it is already the record.** A row opens to `in progress` before any
code and closes to `done`, `in progress` or `blocked` when the phase ends, so a session that dies mid-gate
has already written where the phase stands.

> **A defect found against a phase that is already `done` sets that phase back to `blocked`**, with the
> reason in its Note. Do not record it elsewhere and leave the row claiming `done`. If it is larger than
> the feature, it is an issue instead, and the row stays as it is. **Where a later phase's gate finds
> it, that gate's loopback fixes it instead**, and that row stays `done`.

**Nothing accumulates across features.** A `blocked` row is archived with its plan at `/feature-close`,
`notes.md` is deleted there, and an issue was never this feature's to carry.

**`/orchestrate` has no ledger**, so a capped gate there hands the work back: it stays in the working tree,
the report says what failed, and anything still worth doing becomes an issue. **It writes no `notes.md`** —
it has no close, so nothing would ever delete one.
