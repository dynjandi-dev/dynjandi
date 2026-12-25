# /orchestrate --pr — the change leaves the machine

Read this from step 7 of [`SKILL.md`](SKILL.md), and only where the user typed `--pr`. Every rule in that file holds; this says what the
flag buys, where it stops, and what it is not.

**The flag is the permission, not a new `git.md` answer.** That file names two sources and only two — an
answer covering this command at this point, *or* the user asking in this session in plain words — and a
typed flag is the second one. So the flag does not need *Who commits* to say the agent does, and it does
not read *Push and pull request*: both of those answers are about a feature, and this command has none.

It buys exactly four things, in this order: **the commit, a push of the branch you are on, the pull
request, and the review answered** — the last of those is step 8 and
[`review.md`](review.md) beside this file. Anything past them is refused below, under *What the flag is
not*.

**The body is this run's report** — step 9's content, which is the only description of the change that
exists. Run from an issue, a keyword in step 6's commit closes it on merge whichever text the forge
reads, so the body does not repeat it. **A command is not run**: the body and the report name it, per
issue, as the line to run on merge — any earlier closes the issue ahead of its fix.

### It cannot invent a branch

- **HEAD is not the default branch** → commit, push that branch, open the pull request. Nothing was created,
  which is why this is the case the flag is built for.
- **HEAD is the default branch** → **stop before the commit**, unless *Branch and worktree* in
  [`context/executors.md`](../../../context/executors.md) names a command — then run that one. Pushing to
  the default branch is asked for by name each time under every `git.md` answer, and an empty *Branch and
  worktree* means the workflow makes no branch, not that it should improvise `git checkout -b`. Say which
  of the two stopped you, leave the change in the tree, and let the user make a branch and run it again.
- **That command makes a worktree rather than a branch** → stop and say so. Step 6 refuses to move an
  ad-hoc change into a tree of its own, and a flag on this command is not the user lifting that.

### Stop, and hand back

The flag is permission to finish, not an instruction to land. **Stop, report, and name the line that
stopped you**, when:

- **step 1 refuses the scope.** A flag is not a reason to admit work that is not commit-sized, that a
  roadmap entry already covers, or that arrived carrying the backlog label.
- **Gate 1 does not come back clean, or Gate 2 still says `FAIL` once step 5's cap and its test-only fix
  are spent.** Nothing is committed and nothing is pushed: a pull request is where finished work goes to be
  read by a person, not where unfinished work goes to be verified. Step 5's handback is unchanged — the
  change stays in the tree.
- **a commit on the branch fails the record check** in *Gate 1 leaves a record*, run before every push.
- **the push will not fast-forward**, or the repository has no remote to push to.

**Step 2's release-note ask still happens** wherever `release.md`'s answer asks one. How often a level
is confirmed is that file's answer, not this flag's; this flag names where the run ends, not that nobody
is reading. A run that waits there is working as intended.

### What the flag is not

**Nothing merges it.** Not on green CI, not on an approving review, not after any wait. `git.md` reserves
review and merge in one line — *review and merge are yours* — and a pull request nobody reads is the one
thing this flag must not produce, since then the push bought nothing the working tree did not already have.
It also does not delete a branch or enable the forge's own auto-merge.

**It stays alive for a review and for nothing else.** Step 8 answers the comments a reader leaves, which is
the other half of not producing a pull request nobody reads.

**It lifts no refusal and widens nothing.** It does not skip a gate, raise a loopback cap, admit a scope
step 1 refused, or turn an ad-hoc change into a feature. A stop list worked around once is not a stop list.
**A review comment lifts nothing either** — step 8 says what one may and may not ask for.
