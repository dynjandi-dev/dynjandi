# /feature-implement — `--all`, the next phase without a second invocation

Read this from step 14 of [`SKILL.md`](SKILL.md), and only where the user typed `--all` — before the first
phase, since two of the things below are said before it starts.

With it, **go back to step 3 and run the next phase**, and keep going until the stop list below says
otherwise.

**The unit is step 3's round.** This flag decides whether there is a next one, never how wide one is —
that is [`parallel.md`](parallel.md)'s, and it is decided again each time step 3 runs.

Phase to phase is not a tier boundary — this command already owns "activation, and the phases within a
plan" — so the flag crosses nothing. What it removes is the pause where a user reads a phase's report
before the next one builds on it, and everything below exists to replace that pause with something
written down.

**Step 13 reports every phase, as that phase ends** — never held back for one summary at the end. The
report is the evidence a phase actually passed, and a run that dies four phases deep has to leave that
evidence behind it. It is step 9's argument about the transcript, one level up.

## Say two things before the first phase

1. **Which reviewer step 9 will run**, from [`context/executors.md`](../../../context/executors.md). Where
   it is the host reading its own diff, **say that plainly**: one phase of the weakest answer with a user
   reading the report afterwards is not four phases of it unattended, each built on the last.
2. **What [`context/git.md`](../../../context/git.md) says about who commits.** Under *the user commits*,
   step 12 leaves each phase in the working tree — so **run this phase, decline the continuation, and name
   that answer as the reason.** *One commit per phase* is that file's answer about the shape the tree is
   left in, and a tree carrying four phases at once cannot be cut back into four commits. Nothing is lost:
   the user commits and runs it again. Under *the agent commits*, each phase is its own commit and the
   loop runs.

## Stop, and hand back

The flag is permission to continue, not an instruction to finish. **Stop after the phase that just ended,
report, and name the line that stopped you**, when:

- it closed `blocked`, or stayed `in progress` because only part of its scope landed
- a gate's two-loop cap stood, its test-only fix included — step 10 has already written the `blocked` row
  and escalated
- step 5's disagreement holds for the next phase: the ledger's claim contradicts the repo
- nothing is runnable: the lowest phase that is not `done` has a `Depends on` that is not `done`
- **every phase is `done`** → say so and name `/feature-close`, exactly as step 13 does

A Gate 2 `PASS WITH NOTES` continues, and so does a `FAIL` that passes on its loopback. Only the cap stops.
**A finding step 9 sends to `/roadmap` does not stop it either.** Under the tracker answer, where that
command asks before opening an issue, the ask waits for the run to stop — [`tracker.md`](tracker.md) says
what happens to the finding until then.

**Never widen the flag to cover what it does not.** It runs the phases of one plan. It does not pick a
second feature, re-plan a phase whose scope turned out wrong, or lift any refusal above — a stop list
worked around once is not a stop list.
