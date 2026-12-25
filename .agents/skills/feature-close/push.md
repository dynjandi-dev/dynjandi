# /feature-close — the push and the pull request

Read this from *Then push, if `git.md` says so* in [`SKILL.md`](SKILL.md), and only where *Push and pull
request* in [`context/git.md`](../../../context/git.md) answers that the agent pushes and opens a pull
request.

**The agent pushes and opens a pull request**, so push this feature's branch and open the pull request. Its
body is the plan's summary, the phases it landed and any level nobody confirmed; link the archived
plan at its **new** path, the one the sweep just rewrote everything else to. **It carries the label *What a pull request carries* names**,
in the same file — and where that names none, or names one this repository does not have, say so and
leave the pull request as it is. A finished feature does not fail on a label.

**Check Gate 1's record first**, per *Gate 1 leaves a record* in
[`context/gates.md`](../../../context/gates.md): a commit on the branch that fails it is a stop,
named, before anything is pushed. A user who overrides has been told what shipped without one.

**A plain push of this feature's branch, and nothing else.** If it will not fast-forward, **stop and say
so** — force-pushing, pushing to the default branch and rewriting published history are asked for by name
each time, under every answer, and this command has not been given that. That the push is the last step of
a finished feature does not change it.

**Both gates have already passed on every phase** — that is what the ledger check at the top of Mode 1
enforced, and the record is what shows it to someone who was not there. A pull request is where finished
work goes to be read by a person, not where unfinished work goes to be verified.

**Nothing merges it.** This command does not merge the pull request, delete the branch, or remove the
worktree. Under the worktree answer all three happen after the merge, and removing a stale tree is the job
of whatever [`context/executors.md`](../../../context/executors.md) names — not of this command, which has
ended by then.
