---
name: feature-close
description: "Retire a finished or abandoned feature — write its context/history.md row and git mv its document to context/archive/, or close its issue with the matching reason where context/tracking.md says so. Explicit invocation only — run this when the user types /feature-close. Do NOT match on 'we're done with X', 'close this out', or general wrap-up requests."
disable-model-invocation: true
model: sonnet
effort: medium
---

# /feature-close

Owns the **Tier 2 → retired** transition. Nothing else in this workflow archives a plan —
`/feature-implement` detects that a feature is finished and *names* this command; it never does the work.

Read [`context/workflow.md`](../../../context/workflow.md) for the tier model, and
[`context/tracking.md`](../../../context/tracking.md) for where a retired feature goes. **Everything below
is written for the working-tree answer**; where that file names the tracker, read [`tracker.md`](tracker.md)
beside this file before anything else — it says what changes.

## Usage

```
/feature-close                                # retire the active feature as shipped
/feature-close "<name>"                       # retire a named feature as shipped
/feature-close "<name>" --dropped "<why>"     # retire one that will not be built
/feature-close --release                      # retire it, then cut the release its note goes out in
```

**`--release` is Mode 1 only**, and it is the one flag in this workflow that acts on the world. What it
does and what it refuses are below, under *The release note*.

**Resolving the target:** with no argument, the entry marked `active`. With a name, resolve it against
`context/roadmap.md` — **any entry holding a plan is a valid target**, not just an active one. An abandoned
plan is a droppable state.

## Mode 1 — `shipped`

### Refuse first

Check this before touching anything, and refuse if it fails:

**Every phase in the ledger is `done`.** If not, list the ones that are not, and stop. Do not offer to mark
them. A phase that ended `blocked` is on that list by definition, and its Note says what stopped it.

**One check, not two.** `done` already means the scope landed and both gates passed, so a defect the gates
caught is either fixed, or it is a row that does not read `done`, or it is an issue this feature never
owned. There is nothing left for a second refusal to catch.

A refusal here is the workflow working, not a problem to route around. If the user overrides after being
told, say plainly what is being overridden, then proceed.

### Go through the plan's open questions — before anything is written

Read the plan's **§9 Open questions**, and the **Note** column of its ledger. `/feature-implement` surfaced
§9 at activation and nothing has read it since, and **this is the last command that ever will** — after the
`git mv` it is in `context/archive/`, where no command looks.

**What is still open here is an owner check** — an item no gate can close because it needs the person: a
judgement only they can make, their accounts or clicks, a language nobody on the branch reads, real use over
time. *What happens to a question the plan could not settle* in
[`context/workflow.md`](../../../context/workflow.md) is the standing rule; the ends are here.

**Where an item still needs a person, read [`owner-checks.md`](owner-checks.md) beside this file** — what
to run before asking, the three ends each item gets, and why this comes before the writes below.

**Most of §9 is not an owner check.** The filter is one bit — *does this need a person* — applied to a list
the plan already wrote, not a disposition assigned to every line. **This is not the `notes.md` triage
refused further down**, and that refusal stands: that file is a gate's and grows without bound, while §9 is
the plan's and is bounded by it.

**Then say in the report where each one went**, including when the answer is *none*. An empty report reads
as "nobody looked".

### What kept going wrong — a check proposed, never made silently

Read the `Loopback:` lines (*A loopback leaves a line too* in
[`context/gates.md`](../../../context/gates.md)), a fixed review thread's among them, in the history
`HEAD` reaches. The ones naming this
feature are its own, with or without a branch of its own. **A kind repeated** when two of its phases looped
on it, or a line naming another feature, or `-`, has it: judged by whether one warning would have stopped
both, not string-matched. A kind seen once is left alone.

**Where a kind repeated, read [`checks.md`](checks.md) beside this file**: the check proposed for it,
strongest first and prose last, and where an accepted one goes. Report each, or that nothing repeated.
**This reads no `notes.md`**: the triage refused below stands.

### Then, as one reviewed change

1. **Move the entry into history.** Remove it from `context/roadmap.md` entirely, and append one row to
   `context/history.md`: date, name, outcome `shipped`, a one-line why, and a link into `context/archive/`.
   One line. That file **indexes** depth, it does not duplicate it — the reasoning stays in the archived
   plan. **Where an owner check was filed, the why names it and the issue that carries it**, and the
   outcome stays `shipped` and gains no value.
2. **`git mv` the plan** from `context/plans/` to `context/archive/`.
3. **Rewrite the document's header to point at the history row.** In the moved document, replace
   whatever the header claimed before with:

   ```markdown
   Retired — its outcome and date are in [`../history.md`](../history.md).
   ```

   **Do not stamp the outcome and date into the document.** `history.md` owns them, and a copy in the
   header is a second place to maintain. Replacing the old header is what stops a stale status surviving
   the move.

   **§9 travels with it, carrying the ends the step above gave it** — each item answered, marked waived, or
   naming the issue it was filed as. That is what makes the archived plan the record for the two ends that
   have no other one.
4. **Sweep every reference to its old path**, and **show the sweep for review before committing.**

### The sweep

Plan documents get cited by path from root-level entry points, from other `context/` files, from skills,
and from inside `context/standards/`. An unattended `git mv` breaks all of them silently.

```bash
grep -rn "<old-path>\|<OLD-FILENAME>" --include='*.md' . | grep -v node_modules
```

- **Leave §-number citations alone.** Commits and other plans cite plan sections without a path
  (`SMART-CROP-PLAN.md §7.3`). Those survive the move untouched and must not be "helpfully" rewritten
  into paths that will rot.
- **Show the full list of edits before committing.** That review is why this is an explicit command rather
  than a side-effect.

### Delete `context/notes.md`

**If the file is there, delete it — whole, as part of this same change.** Both modes, both tracking
answers.

Do not read it for things to keep, do not assign each line a disposition, and do not fold any of it into
the history row or the closing comment. Anything that should have outlived this feature was promoted to an
issue while the branch was alive, which is the only moment that call can be made against code that still
exists. What is left is what the branch was for.

**Glancing at it on the way past is fine; triaging it is not.** If something jumps out, file that one as an
issue and then delete the file — one judgement, not a ceremony repeated per entry. **The unconditional
delete is the whole bound on that file**, and a retirement that spends ten minutes disposing of notes has
bought back the cost this arrangement exists to avoid.

### The release note — before the commit, under both granularities

Read [`context/release.md`](../../../context/release.md). **This is the last moment before the feature's
notes leave this machine**, which is why the confirmation is here whichever command wrote them.

- **Once per feature** → write the note now, before the commit, so it rides whatever this command hands
  over. One note per path the feature touched whose row says it deserves one, in whatever that file says
  records a note.
- **Per phase** → the phases already wrote them. **Collect them and show them** — do not write another.

**A note is one or two sentences.** It is read by someone deciding whether this affects them — not
reviewing the diff. Say what changed for them and stop: no phase-by-phase account, no list of files, no
rationale that belongs in the plan. If it needs a paragraph, the thing to link is the plan, not to inline
it.

Then, either way: **propose the bump level for each note, with a one-line reason, and confirm it as that
file's *When a note's level is confirmed* answer says.** A level is a per-change judgment rather than
policy; how often it is put to the user is policy. Use your runtime's question mechanism if it has one.

- **Always**, or no such section → confirm every note.
- **Major only** → confirm a note proposed as `major`; keep the rest at the level proposed and carry on.
- **Never** → ask nothing.

Where a note is put to the user:

- **The user changes a level** → amend the note and say so.
- **The user declines a note entirely** → write none, and **say in the report that the feature retired
  with no note and why.** That is their call about their own release; doing it quietly is not.

**A level nobody confirmed is named with its reason** in the report and the pull request body.

**Retiring a feature is not shipping it.** The note rides this hand-over; the change reaches users on
whatever event that file's *what a release ships* answer names, which is somebody's deliberate act and not
this command's. So the report says what the feature is **waiting for** — never that it is released, deployed
or live, and never that a deploy will follow from the merge. Where that answer is not written down, say that
too and name `/onboard`.

**Say which paths you checked and what each one owed**, including when the answer is *none*. **A path
[`context/release.md`](../../../context/release.md) does not cover is named, not guessed at** — write no
note for it and name `/onboard`, and do not hold up the retirement over a gap in a configuration file.
Name no release tool: that file says what records a note here.

Then read [`context/git.md`](../../../context/git.md) before committing anything. `git mv` stages a rename
and writes no history, so it is safe under either answer — but the commit that carries it is the agent's to
make only where that file says so. If it does not exist, the answer is *the user commits*: show the whole
retirement as one reviewable change and hand it over.

### `--release` — and only with the flag

**Without it, this command writes the note and stops.** That is the default and it is the right one.
[`context/workflow.md`](../../../context/workflow.md) forbids running what bumps, tags, publishes or
deploys, with one exception — *when the user asks for it in that turn* — and **this flag is one of the two
shapes that asking takes.** So it is never inferred: not from "and ship it" earlier in the session, not
from a plan, not from the notes looking ready, and not from a release being obviously due. A sentence is
not a flag.

**The other shape is `/release`, and it is the one to name when the user has not typed this flag.** This
flag **fuses** the release into the feature's own merge: one branch, one pull request, and a diff where the
version move sits among the feature's code. `/release` separates them — the note waits on the default
branch with everybody else's, and the release is cut later on a branch of its own, which is where a reader
can see that the version move is the whole of the change. Neither is the better answer in general: this one
suits a repository that releases about as often as it merges, and the separated one suits a repository
where notes accumulate. **If the user asked for a release and typed no flag, name `/release` rather than
assuming this one.**

**With the flag, read [`release-flag.md`](release-flag.md) beside this file**: what it runs, what it
refuses, and what it shows before running.

### Then push, if `git.md` says so

Read *Push and pull request* in that same file — **after the retirement is committed, never before.** This
is the only command in the workflow that acts on that answer.

- **Neither** → stop here. Report what changed and hand it over.
- **The agent pushes and opens a pull request** → read [`push.md`](push.md) beside this file.

## Mode 2 — `--dropped`

For an entry that will not be built, typed as `--dropped`: read [`dropped.md`](dropped.md) beside this
file instead of Mode 1. **Its ledger check, release note and `--release` differ from Mode 1's**, and
it says how.

## Rules

- **Never delete a plan document**, and under the tracker answer never delete an issue. Archiving keeps the
  reasoning; deleting throws away the record of a decision someone will otherwise re-litigate.
- **Never leave `roadmap.md` and `history.md` inconsistent.** An entry is in exactly one of them.
