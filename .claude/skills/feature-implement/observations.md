# /feature-implement — what the review raised that does not block

Read this from step 9 of [`SKILL.md`](SKILL.md), and only where Gate 2's review raised an observation that
does not block this phase. Step 9 has already sorted every note by where its defect came from, and nothing
this feature wrote is ever filed as a bug: what reaches this file is the rest.

## One end each

**Every other non-blocking observation gets one of two ends, and kind decides which** — not size. The
full argument is *What happens to a defect the gate found* in
[`context/gates.md`](../../../context/gates.md):

- **A real defect that was there before this feature, and it is user-visible or a regression would land
  green** → it is a **bug**. File it
  wherever this project already files bugs, with this project's own labels, and say in the report that you
  did. **Do not apply the backlog label** — see *A bug is not a backlog entry* in
  [`context/gates.md`](../../../context/gates.md). The backlog is a list of features and this is not
  one.
- **Not a defect, but work you would want a `history.md` row for** → that is a backlog entry, and adding
  one is `/roadmap`'s. **Run it with what you would add**; never append to the backlog by hand. That
  command applies the worth-adopting test and writes what the ranking reads, and a gate doing it by hand
  produces neither. **Under the working-tree answer**, run it before step 12, so the entry rides this
  phase's commit. Under the tracker answer nothing rides it: `/roadmap` asks first, then opens an issue at
  once or nothing at all, and [`tracker.md`](tracker.md) says what each means here.
- **Anything else** → one short entry in `context/notes.md`, naming the phase it came from. It is branch-local, it rides this phase's commit the way the ledger row does, and
  `/feature-close` deletes it whole.

**Do not brief the next phase on either one.** `notes.md` is written for a person and read by nothing — a
phase that took it as input would be reading it against code that has moved, which is the drift the split
above exists to avoid.
