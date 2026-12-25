# /feature-close — under the tracker answer

Read this after [`SKILL.md`](SKILL.md), and only where [`context/tracking.md`](../../../context/tracking.md)
names the tracker. Every step in that file holds; this says what changes.

## Under the tracker answer

**Where the plan lives is [`context/tracking.md`](../../../context/tracking.md)'s *where a plan is written
and read*.** On GitHub, and where that row is absent, it is the issue body, and this file is written for
that. Where it names a field of its own, read *the body* below as that field wherever it means the plan,
leave the description in the body as you found it, and take *has a plan* from its own row, never the
body.

| Above | Becomes |
|---|---|
| resolve from `roadmap.md` | resolve from the issues carrying the backlog label |
| every phase `done` | **unchanged** — every row in the body's ledger reads `done` |
| remove the entry, append a `history.md` row | **the issue is closed** — *completed* for shipped, *not planned* for `--dropped`. See *Who closes it* |
| the one-line why | the closing comment |
| `git mv` the plan to `archive/` | nothing moves; the issue keeps its body and its whole thread |
| rewrite the document header | nothing — a closed issue does not claim to be open |
| the reference sweep | **nothing to sweep.** No path changed, so no link broke |
| the plan's §9, read out of the document | **unchanged** — §9 is a section of the body, and the body is the plan |
| answered or waived, written into the item | a read-modify-write of the plan, guarded by the tracker's version where it has one |
| the why names the filed issue | the closing comment names it, by its reference — both issues are in one tracker, so it is a reference rather than a path |
| delete `context/notes.md` | **unchanged** — it is a file in a working tree under either answer, and it is deleted the same way |
| a line of prose the user accepted, for a kind the gates kept catching | **unchanged** — `stack.md` and the standards are files in the tree, and the line rides what this command commits |
| a check the user accepted, filed as an issue | **unchanged** — filed wherever this project files bugs, which the tracker answer does not move |

**The archive is the closed issue**, and it is more than the file it replaces: the plan, the discussion
that shaped it, the finished ledger with every phase's Note, and the pull request, all at one id that
nothing had to rewrite. This is why the sweep and the header rewrite both disappear rather than being
ported.

### Who closes it

**What closes it is [`context/tracking.md`](../../../context/tracking.md)'s *how a change closes one*;
when is this section's.** Where that row is absent, the answer is GitHub's keyword, `Closes #<n>`: say so
once and name `/onboard`. Name the issue in the form *how an issue is referenced* gives, wherever this
command writes it.

**Where the close is a command, it runs when the keyword answer would close: on merge where a pull
request carries the change, here otherwise.** Put no keyword anywhere; nothing else will run it.

- **[`context/git.md`](../../../context/git.md) says the agent pushes and opens a pull request** → run
  nothing here. Name the command in the pull request body, as the line to run once it merges, and again
  in the report. Run on commit, it closes the issue ahead of an unmerged fix.
- **Anything else** → run it here, once what this command writes is committed. Every phase is already
  committed, which is what the refusal checked; **where the user commits, hand the command over with the
  change** rather than closing ahead of their commit.

`--dropped` runs the *not planned* one here under every answer, as below.

**Where it is a keyword and [`context/git.md`](../../../context/git.md) says the agent pushes and opens a
pull request**, put it in the pull request body and let the merge close it. The close then rides the same
change as the work — which is exactly what appending the `history.md` row does under the other answer.

**Where `git.md` says anything else, close the issue here**, with the closing comment, and say that is what
happened. Nothing else will: the keyword fires only when the commit reaches the default branch, and under
those answers it never gets there.

**`--dropped` always closes here, whatever `git.md` says.** A keyword closes an issue as *completed*, and
that is the wrong outcome for an idea that will not be built — the two close reasons are how this answer
records what `history.md`'s Outcome column used to.

Only *Who closes it* turns on `git.md`'s answer in this file, and that is why
[`context/tracking.md`](../../../context/tracking.md) recommends pairing this substrate with the push
answer rather than requiring it.

**A feature's owner checks are one issue here, and it stays outside the one bit.** No backlog
label, no planned label, and **no `blocked by` relationship** — that primitive is between features, and an
owner check is not one. It carries this project's own labels and the assignees of whoever its boxes wait
on, all of them, and nothing in the workflow acts on it again.

**The release note is unchanged.** It is an artifact of the change rather than workflow state, so it is a
file in this repository under both of [`context/tracking.md`](../../../context/tracking.md)'s answers —
written, confirmed and committed exactly as above, and carried by the same pull request that closes the
issue.

**Keep the label and keep the assignee.** The label is what makes retired features findable later, and the
assignee is the record of who ran it. Neither means anything once the issue is closed, and removing either
loses a fact for no gain.

**`--dropped` closes as *not planned*, and the reason goes in the comment**, verbatim in substance. That
comment is what stops the idea being re-proposed, so a vague one makes it worthless — exactly what the
`history.md` row was for.

**Say what this feature was blocking, before closing it.** A closed issue stops blocking whatever was
waiting on it — see [`context/tracking.md`](../../../context/tracking.md) — and for a shipped feature that
is the point: the wait is over and nothing has to be cleared. **For `--dropped` it is not.** Those issues
have just been freed by work nobody is going to do, and their entries may have been written expecting it.
Name them in the closing comment and in the report, and **leave the relationship alone** — the closed issue
and its reason are the only explanation a person will find when they open one of those issues next month.

**Then push, if `git.md` says so.** Unchanged, except that the pull request body links the issue rather
than an archived path, and carries the keyword only where *Who closes it* puts one there, or the command to
run on merge.
