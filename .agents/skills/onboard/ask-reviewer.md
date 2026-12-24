# /onboard — Step 3, how a review is dispatched

Read this from step 3 of [`SKILL.md`](SKILL.md), and only where step 3 is reached: after step 2, never ahead
of it. Every rule in `SKILL.md` holds here, *An answer already written is not re-asked* among them.

Ask how Gate 2 should get a review, from three answers. As in Step 2, **a Reviewer section that already
names something other than the shipped answer is reported in a line and left alone** unless the user asks
to change it, and the answers are written out in
[`context/executors.notes.md`](../../../context/executors.notes.md).

- **A reviewer subagent** — an independent reader that never saw the implementation being written. This is
  what ships, wherever the host has the mechanism, and **look for one this installation already put on
  disk**: a host-specific agent directory is exactly where a review contract would have been written, and a
  reviewer sitting there unnamed is the fallback silently winning over the better answer. It needs no
  invocation.
- **The host reviews the diff itself** against the plan's review checklist and the standards. That is the
  fallback because it always works, not because it is good: it is the session that wrote the code judging
  whether the code is good. Any command that runs the gate must say which one it ran.
- **An external reviewer** — the user names the invocation, a CLI or a tool. Write it into
  `context/executors.md` verbatim, including any scoping it needs on this machine.

A host that offers review usually offers more than one shape of it — a review subcommand, a review skill it
can be asked to run, a subagent it installs — and they do not review alike. **Find out what this host
actually provides rather than assuming**, show the user what you found, and let them choose. Nothing
shipped here names a winner: it differs per host and changes underneath you. What ships is the contract,
not the command.

**Say plainly what the fallback costs.** The host reviewing its own diff is the answer every other gate in
this workflow is weakest under, and it is what a host with no subagent mechanism gets. Where either of the
other two is available, recommend it.

Whatever is chosen, that contract stands: a review happens, every item in it is marked blocking or
not, and a `FAIL` is looped back on.

**Then ask who reviews a plan** before `/feature-plan` writes it, into the *Plan review* section, from the
answers in [`context/executors.notes.md`](../../../context/executors.notes.md): a fresh subagent, which
ships; an external executor, tested for repository reads as in Step 2 and **worth recommending where it is
another model**; or none.
