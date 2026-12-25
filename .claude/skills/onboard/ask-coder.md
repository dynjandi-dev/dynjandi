# /onboard — Step 2, how a coder is dispatched

Read this from step 2 of [`SKILL.md`](SKILL.md), and only where step 2 is reached: after step 1, never ahead
of it. Every rule in `SKILL.md` holds here, *An answer already written is not re-asked* among them.

Ask which of three ways implementation runs. **Find out what this host actually offers before asking** —
the subagent answer is only real if there is a mechanism behind it. The answers are written out in
[`context/executors.notes.md`](../../../context/executors.notes.md); paste the chosen one.

- **In a subagent**, briefed with [`context/roles/coder.md`](../../../context/roles/coder.md), on the tier
  the section names — `sonnet` as shipped. This is what ships, and it is the answer wherever the host has
  such a mechanism. It needs no invocation written down — the brief is a file that is already in the
  repository. What it buys is a caller that keeps the ledger and the gates while the implementation's file
  reads stay elsewhere; what it does not buy is better code. Say both. Confirm the tier, and write it as an
  alias the runtime resolves, never a dated model id.
- **In-host** — what a host without a subagent mechanism falls back to, and a valid answer to choose
  outright rather than a gap. Write it in if it is chosen.
- **Offloaded** — the user names the invocation, a CLI or a tool. Write it into `context/executors.md`
  verbatim, including any directory or permission scoping it needs on this machine. Its system prompt is
  [`context/roles/coder.md`](../../../context/roles/coder.md) as well: one prompt, three ways to dispatch
  it.

If an external executor is named, **test one assumption before writing it down**: that it can read this
repository unaided. Briefs cite paths rather than pasting file contents, so everything downstream depends
on that being true, and it is true of some executors and not others.

1. Pick a fact only available by opening a file here — a heading partway down `context/workflow.md` does.
2. Send a one-line brief that cites the path and asks for that fact. Nothing else.
3. If the fact comes back, record in `context/executors.md` that repository reads were verified, and when.
4. If it comes back empty, guessed, or refused, record that **this executor needs content inline** — the
   one case where a brief carries file contents instead of paths.

