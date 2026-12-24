---
name: feature-implement
description: "Activate a planned feature and run the next phase of its plan — or, with --all, phase after phase until something stops it — through implementation, verification and review, updating that phase's status where context/tracking.md says it lives. Explicit invocation only — run this when the user types /feature-implement. Do NOT match on 'implement X', 'build this', 'let's code it', or any general request to write code."
disable-model-invocation: true
model: sonnet
effort: medium
---

# /feature-implement

Owns the transition from *has a plan* to *being worked*, **and** the phases within it. One invocation runs
**one round**: pick a phase, do it, gate it, close out its ledger row — and where phases of this plan are
independent of each other, up to the cap in [`context/executors.md`](../../../context/executors.md) of them
side by side, per [`parallel.md`](parallel.md). `--all` (step 14) runs that same loop back to back instead
of stopping after the first.

Read [`context/tracking.md`](../../../context/tracking.md) for where the ledger lives. **Everything below
is written for the working-tree answer**; where that file names the tracker, read [`tracker.md`](tracker.md)
beside this file before step 1 — it says what changes.

## Usage

```
/feature-implement            # resolve or choose a feature, then run the next phase
/feature-implement "<name>"   # a named feature
/feature-implement --all      # keep going, phase after phase, until step 14's stop list says otherwise
```

## 1. Resolve the feature

Read `context/roadmap.md`.

- **One entry is `active`** → that is the feature. Skip to step 3.
- **None active** → rank the entries whose **Doc** points into `context/plans/` and **ask which to
  activate**, using your runtime's question mechanism if it has one. Rank by: open questions resolved →
  dependencies shipped (a `history.md` row under it) → smaller first.
- **No entry has a plan** → say so and name `/feature-plan`. Do not plan one here.
- **A name was given** → resolve it against `roadmap.md`. It must have a plan; if it does not, name
  `/feature-plan`.

**Never execute anything out of `context/drafts/`.** A draft has no ledger and is not a plan, however
detailed it looks.

## 2. Activate — only where step 1 activated an entry

**A feature that is already `active` skips this step.** Where the feature step 1 resolved is not `active`
— chosen from the ranking or named — read [`activate.md`](activate.md) beside this file first: the approval
checkpoint, the one-active-feature stop, where the work lands, and setting the marker.

## 3. Pick the phase

Read the plan's status ledger. Take the **lowest-numbered phase that is not `done` and whose `Depends on`
entries are all `done`.**

**State which phase you picked, and why, in one line, before doing anything else.**

If it is already `in progress`, **read its Note and resume from there — do not restart it.**

**Then see what can run beside it.** Where this phase and another runnable one are both `not started` —
every `Depends on` `done` — and share **no path** on their **Files:** lines, prose included, the two can
run at the same time, each with its own coder, up to the cap in
[`context/executors.md`](../../../context/executors.md). Where that is true, read
[`parallel.md`](parallel.md) beside this file before step 6: it holds how the round is formed,
every line that makes it fall back to one phase at a time, and how the work comes back. **No flag asks for
this and none turns it on** — it is this command's own decision, each round, and a round of one phase is
the ordinary run the steps below describe.

## 4. Read the row you are about to work

If the phase you picked reads `blocked`, its Note says what stopped it. **That is the work** — clear it
before starting anything new, or say plainly why it cannot be cleared and stop. A `blocked` row is the only
durable record a previous run left, so it is read rather than overwritten.

**If the Note names a tree, this phase's work is already in it** — a round left it there. Read
[`parallel.md`](parallel.md) and land that tree before briefing anybody; a coder re-run over finished work
throws it away.

## 5. Stop on disagreement

If the ledger's claim contradicts the repo — a phase marked `done` whose **Files:** do not exist, or work
plainly in the tree under a phase marked `not started` — **say so and stop.** Never silently re-do or skip
a phase on a stale ledger.

## 6. Open the ledger row

Set the phase's Status to `in progress` and write a Note naming what is underway — **before any code.**

This row is what a *later* session reads. A phase interrupted here — context exhausted, session closed, run
cancelled — leaves a working tree with half a phase in it. A row still reading `not started` sends the next
run into step 5's disagreement stop, or into redoing work that is already there.

**One line**, by the same rule step 11 applies: what is underway, so a
session arriving after an interruption knows where it landed. If the row is already `in progress` because
you are resuming it, leave it alone; step 11 rewrites the Note.

## 7. Do the work

Read the phase's §6.2 sub-section: its scope, its **Files:**, and what `done` means for it.

**The plan's Documentation rows assigned to this phase are part of this phase**, not a follow-up — their
paths are on the same **Files:** line as the code. Per the standing rule in
[`context/workflow.md`](../../../context/workflow.md), whatever this phase makes untrue is fixed by this
phase. If the work turned out differently from the plan and made something *else* untrue — a README the
plan never listed — fix that too and say so; the sweep happened before the code existed.

**An open question this phase settles is answered in the plan's §9, by this phase** — in place, in the
item it settles, riding the same change as the ledger row. Same rule as the documentation rows above and
the same reason: the answer is cheapest to write while the work that produced it is still in front of you,
and `/feature-close` goes through that section before the plan is archived and has to give whatever is left
an end. **Leave the items this phase did not settle alone**, and do not invent an answer to close one — an
honest open question is what that section is for, and the one no phase could finish is exactly what the
retirement is there to catch. Settling one is not part of this phase's scope and step 11 does not test for
it.

**Read [`context/release.md`](../../../context/release.md) and find out whether this phase owes a release
note.** That file answers per path and at one granularity, and only one of its two granularity answers
reaches this step:

- **Once per feature** → nothing here. `/feature-close` writes it, with the whole feature in view.
- **Per phase** → the note is part of this phase's scope. Read [`release-note.md`](release-note.md) beside
  this file before the dispatch below: it says what the note holds and where its path goes.

**A landed phase has shipped nothing, under either granularity.** *Per phase* is a claim about what one
changelog entry covers, not about reaching users: what puts this in front of anyone is the event that file's
*what a release ships* answer names, and this command never fires it. Report the phase as landed and say
what it is waiting for.

Dispatch per [`context/executors.md`](../../../context/executors.md), which holds one of three answers:
hand the work to a **coder subagent if your runtime provides one** — on the model tier that file names,
where your runtime lets you choose one — implement in-host, or offload to an external executor, a CLI or a
tool. The brief is the same either way, and so is the system prompt —
[`context/roles/coder.md`](../../../context/roles/coder.md). A runtime with no subagent mechanism reads
the first answer and implements in-host; that is a fallback, not a failure, and say which one you ran.

**A coder that stopped**, under *Diagnose before fixing* in that file, closes the row `blocked`, with the
cause and the proper fix it named in the Note, before handing back to the user: they widen the phase to
it, or sign off the workaround, recorded in the plan's §3 and on the phase's `Decisions:` line, which step
9's brief carries. Decide neither yourself.

**Isolating the implementation does not move the gates.** They run here, in the caller, on the diff the
coder produced. A coder that reports its own success has reported nothing — that is what step 11 means by
refusing `done` on a self-report.

The brief **cites paths, it does not paste files, and it names the phase rather than the plan.** Point at
the phase's own §6.2 section — its `Files:`, its `Standards:` line, which is the plan's one traversal of
`context/standards/README.md` and what the coder loads instead of the table, and its `Decisions:` line,
which is the plan's one traversal of §3 — and at `context/stack.md`. Anything that can read this repository
can open them, and a brief that inlines them is a brief that goes stale.

**A whole-plan read is the fallback, not the route.** Plans in the field run tens of thousands of
characters and three readers open one on every phase; the §6.2 section plus the two lines is what a coder
needs, and a brief that says *read the plan* spends the rest on §1, §5 and the phases that are already
`done`. A plan written before phases carried these lines has neither: then say to load per that README's
conditional table, and to read §3 for the decisions that bind this phase.

Describe **what** needs to happen, never **how** to code it. Scope each delegated task to specific files.

## 8. Gate 1 — verification

Per the gate contract in [`context/gates.md`](../../../context/gates.md): read
[`context/verify.md`](../../../context/verify.md) and run every section above *Not run by Gate 1*, in
order — Lint → Typecheck → Build → Test first, then anything that file adds after them. What a missing
section, a non-zero exit or an empty file means is in that contract and in `verify.md`'s own rules, not
here; docs-only changes run Lint plus a read of the diff.

A failure is the verdict — go to step 10 with the failing output verbatim as the feedback.

## 9. Gate 2 — review

Run the comment check first, per *The gates* in [`context/gates.md`](../../../context/gates.md); what it
reports is a `FAIL`, and step 10 fixes it.

Then dispatch per [`context/executors.md`](../../../context/executors.md), which holds one of three
answers: a **reviewer subagent if your runtime provides one**, an external reviewer, or the host reading
its own diff.

The last is the fallback and the weakest — the session that wrote the code judging whether the code is good
— so **say which one you ran**, every time. The first is the cheapest real independence available: a
reader that never saw the implementation being written, only what it produced. Brief it with the phase's
§6.2 section — its `Files:`, its review expectations, its `Standards:` line and its `Decisions:` line —
and the diff. **The section, not the plan**, for the reason step 7 gives; a reviewer judging whether the
change honoured a decision needs the decisions the phase cites, not all of §3. Where the runtime
has no such mechanism, fall back to reviewing the diff yourself against the plan's review expectations and
the standards, and say that is what happened.

Require concrete evidence — file paths, command output — for every verdict, and for every item in it,
**one bit: does it block this phase or not.** There is no severity scale to assign — see *What happens to a
defect the gate found* in [`context/gates.md`](../../../context/gates.md).

**Before reading the verdict, sort each note by where its defect came from**, per *A defect this work put
there is never filed* in [`context/gates.md`](../../../context/gates.md) — an earlier phase's defect
included. **A `PASS WITH NOTES` carrying one that blocks is a `FAIL`**, and step 10 fixes it. Nothing this
feature wrote is ever filed as a bug.

- `PASS` or `PASS WITH NOTES` → the phase's work is done; go to step 11.
- `FAIL` → go to step 10.

**Every other non-blocking observation** — a defect that was there before this feature, or not a defect
at all — has an end of its own, and kind decides which, not size. Where the review raised one, read
[`observations.md`](observations.md) beside this file before step 11: a bug, a backlog entry through
`/roadmap`, or a line in `context/notes.md`.

## 10. Loopback

Cap: **two loops per gate, per phase.** Where a gate failed, read [`loopback.md`](loopback.md) beside this
file: what the re-brief carries, the `Loopback:` line each loop leaves, the two fixes that never reach the
cap, and the `blocked` row written before you escalate. A phase whose gates both passed never reaches this
step.

## 11. Close out the ledger row

The row is part of the same change as the work — never a separate step afterwards:

- **All of the phase's scope landed and both gates passed** → `done`. Its documentation rows are part of
  that scope, and so is any release note step 7 said this phase owed: a phase whose doc update or note has
  not landed has not landed.
- **Some landed** → stays `in progress`, Note rewritten to name exactly what remains.
- **A gate's cap stood, or something external blocks it** → `blocked`, with the blocker in the Note. A
  test-only fix step 10 confirmed did not leave the cap standing.

**The Note is one line**, per §6.1 of the plan itself: what a later session needs in order to understand
or resume the Status beside it, and nothing else. **Gate 1's output, the test counts and the measurements
do not go in it.** They go in the commit message that carries the row, under
[`context/git.md`](../../../context/git.md)'s answer, or in step 13's report. The ledger is read in a hurry
by a session that has just arrived, and a Note that has become a phase log is one it cannot skim.

**Never mark `done` on a coder's self-report** — the gate output is the evidence. A blocking item that was
not fixed means the gate did not pass, and a gate that did not pass means the phase is not `done` — there
is no second check to run, because `done` already says both gates passed.

## 12. Land it — read [`context/git.md`](../../../context/git.md)

**Do not commit until you have read that file, and do not commit at all unless it says the agent does.**
It is the only place this project's answer lives, the same way `verify.md` is the only place its commands
live. If it does not exist — an install from before it shipped — the answer is *the user commits*: say so
once, and name `/onboard`.

- **The user commits** → leave the change **unstaged** in the working tree, ledger row and all. Report it,
  hand it over with Gate 1's record, `Loopback:` lines included, for their message, and stop. Do not stage-and-commit "to be
  helpful", and do not stage without committing either — `git add` is the first half of a commit, and it
  edits what the user's own commit would capture.
- **The agent commits** → the code and the ledger row in one commit, at the granularity that file names, on
  the branch step 2 put you on. **It carries Gate 1's record**, per *Gate 1 leaves a record* in
  [`context/gates.md`](../../../context/gates.md): stage, take the tree, then commit.

**A phase never pushes**, whatever *Push and pull request* says. That answer is acted on once, by
`/feature-close`, when the branch carries the whole feature. A phase that pushes publishes a half-built
feature and turns every phase after it into a force-push.

## 13. Report

- What changed, and which files — and whether it is committed or waiting in the tree.
- Gate 1 output and its record, and Gate 2's verdict.
- Loopback counts, if any.
- Any release note written, with its level and the one-line reason for it.
- Any non-blocking observation the review raised, and where each one went — a bug, the entry `/roadmap`
  added, or `notes.md`. **An entry it opened nothing for was *proposed*, not added** — a tracker ask
  declined, held or not made: say so, with the `/roadmap "…"` line to type.
- The phase's new ledger status, and which phase is next.

**When every phase is `done`, say so and name `/feature-close`.** Do not move files, stamp headers or sweep
references — that is a tier boundary, and crossing it is an explicit command the user runs, not a
side-effect of the last phase finishing.

## 14. `--all` — the next phase without a second invocation

Without the flag, this invocation is over at step 13. With it, read [`all.md`](all.md) beside this file
before the first phase: it goes back to step 3 for the next round, says two things before the first one,
and holds the stop list. **`--all` never crosses into `/feature-close`.**
