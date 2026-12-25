# Why the gates' rules are what they are

The reasoning behind [`gates.md`](gates.md), under matching headings. Nothing in the loop reads this file.

## The gates

The gate contract is stated whole only in `gates.md`, because the reference restated it in four places and
they drifted. Three files carry a part, and none carries the mechanics that drifted — Gate 1's sections and
record, the comment check, the defect tables. `workflow.md` names the two gates, their order and that `done`
needs both. `executors.md` keeps the outcome a project's executor answer cannot change, and names no number.
The reviewer prompt names the verdicts and the cap, because a subagent reads nothing else, and a test holds
its cap equal to the one in `gates.md`.

Gate 1 runs *every section above Not run by Gate 1* rather than four named headings because the four read
as a schema and were never anything but prose — no code has ever parsed `verify.md`. A project with an
end-to-end suite, an accessibility pass or a size budget could stretch one into a heading it did not belong
in or exile it to *Not run by Gate 1*, and both ended with the gate green for a change that broke a check
the project owns.

Gate 2's cap of two loops is what makes the loop converge instead of spin, and the row is written before the
escalation because the conversation ends and the ledger does not — a run that escalates without writing the
row leaves the next session nothing to read.

**A test-only fix is made past the cap** because *a defect this work put there blocks* sends every missing
test to the loopback, and a reviewer reading a fixed diff finds a narrower gap each round. Stopping a phase
for one assertion costs a hand-back and a re-run to buy nothing the in-host edit does not. The edit cannot
change behaviour, the reviewer still confirms it, and it runs once, so the loop still converges.

## What happens to a defect the gate found

**Why there is no severity scale.** Earlier versions kept a findings file under `context/` with four
severity grades — a second status vocabulary laid across the ledger's four, kept in sync by discipline. One
repository reached 1097 lines of defects nothing could close, because their gates belonged to phases that
no longer existed, and the file grew past what a tool reads in one go: the gate that asked *is anything
blocking this phase* was answering from a file that came back truncated. The scale's only real question had
always been *does this block the phase*, which is one bit. Four values invited the lowest grade — *a note
worth not losing* — to be filed and kept, and that was the category that grew without bound.

**Kind is the test because severity was tried and failed.** A grade assigned to answer *does this stop the
phase* tells you nothing about *is this worth keeping*, and having one on hand invited the second question
to be answered with the first question's answer. The first repair widened `/feature-close` to dispose of
everything tied to the feature, with three dispositions and a `check` rule for orphans. It worked and it was
the wrong fix: it bounded the tail and left the accumulation, since an eight-phase feature could still carry
thirty notes through its whole life, read by every phase, going stale as the code moved. The question that
settled it was *what does this file do that something else does not already do*, and the answer was nothing
that matters — a file whose invariant is maintained by discipline has no invariant.

### A defect this work put there is never filed

**Why where it came from is asked before kind.** The kind test sorts what a gate did not block on, and the
reviewer's three conditions for blocking say nothing about whose code it is. So a defect in code the phase
had written minutes earlier went out as a bug, and the feature merged carrying it. In four repositories a
month's bugs said *on branch …, not yet on main* in 80 of 253 first lines, and each became a pull request of
its own after the feature merged: one loopback's work, paid for at the price of a whole run.

**Why an old defect blocks only when the fix is small, and never holds the phase.** A defect that was already
there, in a file the phase changes, is cheapest to fix while the phase has it open. A fix that grows was never
the phase's, and it goes back to being judged by kind.

### A bug is not a backlog entry

With nowhere of its own, a defect went into the backlog, because that was the only *record* the workflow
knew about — which is how a list of features fills up with defects. One repository reached fourteen of them
ranking against its actual roadmap. Filing a defect there makes it compete for the next plan against work of
a different kind and a different size, and a gate that labels an issue itself has appended to the backlog
while skipping the one test that decides whether it belongs there, producing an entry missing the `Size:`
and `Priority:` the ranking reads.

`/tracking-migrate` and `/feature-plan` also write the backlog label, and neither is an exception to
*nothing enters except through `/roadmap`*: the first carries an existing backlog out of the working tree
onto the tracker, and the second splits one entry already in it into several. Both move or divide what
`/roadmap` has already admitted, which keeps the worth-adopting test applied exactly once per entry, at the
only moment anyone is deciding whether to have it at all.

### `notes.md`

**Why a file rather than an issue, when an issue is also somewhere to put it.** A note in the backlog is an
object with a number, a title and a rank, competing with real features for the next plan — and the backlog
is a list of features, which a note about internals is not. A line in a branch-local file costs nothing to
write, nothing to ignore and nothing to delete. Keeping the cheap disposition cheap is what stops the
expensive one from being used for everything: the rule that sent every observation "needing code changes"
to the backlog ran to twenty finding-issues in one repository against none in another on the same install.

**Why nothing reads it.** The 76 KB file's real failure was never clutter: it came back truncated to the
very gate that read it, so the check was answering from a file it had not seen. A file nothing reads cannot
fail so quietly, and a `check` rule about it would be exactly that reader. It carries no severities, ids or
statuses because nothing tracks the state of something nothing acts on.

**Why the delete is unconditional.** The scheduled sweep had been built — three dispositions, a `check`
rule, every acceptance test passing — and it still bounded the tail while leaving the accumulation. The
whole bound on the file is that it does not survive the branch, which is a property of the lifecycle rather
than a rule somebody has to keep; a retirement that spends ten minutes disposing of notes has bought back
the cost the arrangement exists to avoid. Anything that should outlive the branch was promoted to an issue
while the branch was alive, the only moment that call can be made against code that still exists.

**Why the ledger is the record.** A row opens to `in progress` before any code and closes when the phase
ends, so a session that dies mid-gate has already written where the phase stands. A separate file saying
*this phase is done and also broken* would be a second answer to a question the Status column already
answers — which is why a defect found against a `done` phase sets that phase back to `blocked` rather than
being recorded elsewhere.

**Why `/orchestrate` writes no `notes.md`.** The file's bound is `/feature-close` deleting it, and an ad-hoc
change has no close — so a note written there is the one that would outlive every branch. A commit-sized
change that cannot pass its gates is not a thing to file away; it is a thing to hand back, because nothing
about it is half-finished in a way the next session could resume. The tree either carries the change or it
does not.
