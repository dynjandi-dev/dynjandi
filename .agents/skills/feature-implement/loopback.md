# /feature-implement — the loopback

Read this from step 10 of [`SKILL.md`](SKILL.md), and only where a gate failed: Gate 1's verdict, or a
Gate 2 `FAIL`. A phase whose gates both passed never reads it.

## Two loops per gate, per phase

Under the cap: re-brief with the prior implementation and the validator's feedback **verbatim — do not
summarise or paraphrase it** — plus the instruction to address only the failing items, change passing
code only where a failing item's cause is, and expand no scope. Then re-run the same gate. **Each loop is a
`Loopback:` line**, per *A loopback leaves a line too* in [`context/gates.md`](../../../context/gates.md).

**A coder that stopped under *Diagnose before fixing* is not a failed loop.** Step 7 says what happens to
it, on any loop.

**An earlier phase's defect is a failing item, wherever its fix lies.** A path outside this phase's
**Files:** line is in scope for that fix and nothing else, and it joins the phase's diff for the overlap
test in [`parallel.md`](parallel.md), which already reads real diffs.

**An old defect step 9's sort promoted never reaches the cap.** If one loop does not settle it, back its
edit out and give it its kind's end, and the verdict stands on the rest.

**A test-only fix never reaches the cap either.** At the cap, a blocking item whose whole fix adds or
tightens a test, one targeted edit with no line outside the tests, is made in-host: re-run Gate 1, then have
the same reviewer confirm that edit alone. Once per gate, per phase. A test that fails because the code is
wrong is not test-only. If the confirmation does not pass, the cap stands.

When the cap stands: **close the row to `blocked` with the reason in its Note — before you escalate**, not after.
A phase whose verification cannot pass is blocked by definition. Then hand back to the user with the
current state and the last feedback verbatim.
