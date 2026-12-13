# Tracking

Where this project's workflow state lives — the backlog, the plans, and the phase ledgers. **Every command
that reads or writes workflow state reads this file first** — the exact parallel to [`verify.md`](verify.md)
for commands, [`executors.md`](executors.md) for dispatch and [`git.md`](git.md) for git etiquette, and for
the same reason: a skill that assumes one project's answer ships one project's habits everywhere.

**This file holds an answer, not a procedure.** Which substrate, which labels, which remote — those are
this project's choices. *How* a phase is claimed, when a heartbeat is written, and in what order a plan and
its phases are created are not choices; they live in the skills, so a defect in one can be fixed by an
update. Run `/onboard` to set the answer below, or edit it here.

**Setting the answer is not moving the work.** `/onboard` writes the answer; `/tracking-migrate` carries
whatever already exists in the tree onto it. Where the two disagree — this file naming a tracker while
`roadmap.md` still holds entries — every command reads an **empty backlog**, so the migration is a task
rather than an option. If that split exists here, it is named in this file.

What each section takes, and the alternative answers written out, are in
[`tracking.notes.md`](tracking.notes.md). `/onboard` reads that file when it fills this one.

## Where tracking lives

**In an issue tracker: verk.** A feature is an issue, its plan is that issue's plan field, and its phase
ledger is the issue's phases. The tracker is the shared home every working tree can reach. It was chosen
because [`git.md`](git.md) puts each feature in its own worktree, several at once, and pushes each branch.
The tracker is the only thing outside every worktree that all of them can write to.

**Switched from GitHub Issues to verk on 2026-12-13.** The tracker answer was set on 2026-09-30 with
nothing in the tree to migrate (`roadmap.md`, `history.md`, `drafts/`, `plans/` and `archive/` held
nothing), so no `/tracking-migrate` was ever owed. The move from GitHub to verk was a tracker-to-tracker
copy, which `/tracking-migrate` does not do. `verk import dynjandi-dev/dynjandi --apply` did it instead:
every open issue kept its number as `DYN-<n>`, and the open owner checks became questions on `DYN-133`.
The backlog came across whole: `verk ls --kind feature --repo dynjandi-dev/dynjandi` lists `DYN-7` and
`DYN-130`, the same two issues `label:workflow:feature` held open on GitHub. Checked on 2026-12-13, when
GitHub's `Feature` type and the label also agreed on every open issue, so the kinds come out the same
whichever of the two the import read. The one planned feature, `DYN-7`, came across with its plan in the body. `/onboard` moved that plan into
the plan field and the ledger into `verk phases`, the same day.

**The GitHub issues are still open on GitHub**, as the record of that era. Nothing in the workflow reads
or writes them any more. Closing them on GitHub is the owner's call, and so is when.

### Under the tracker answer

**Nothing in the workflow names verk. This table is where it is named**, so a different tracker means
rewriting this section, not the skills. A command asks for the *fact*, and this table says how to read it.
Every command is `verk`, run from a clone of this repository: the clone's `origin` binds it to the `DYN`
project.

| To know | Read |
|---|---|
| the backlog | open issues of kind `feature` in this repository: `verk ls --kind feature --repo dynjandi-dev/dynjandi` (add `--include body,blockers --json` for the one-query print). A `done` one has landed and waits only on its questions |
| whether a feature has a plan | whether its plan field holds one: `plan: yes` in `verk show <n>`, a non-empty `plan` with `--json` |
| whether a feature is being worked | whether the issue is **claimed** and not yet landed (its state is not `done`, `closed` or `cancelled`): `claimedBy` and `state` in `verk show <n> --json`. See *The claim* below |
| which phases exist, in what order, depending on what | `verk phases <n>` |
| where a phase stands | that phase's Status in `verk phases <n>`, written with `verk phase <n> <p> --status <status> --note <text>` |
| what a retired feature's outcome was | the closed issue: state `closed` is shipped, `cancelled` is dropped. `verk ls --all` includes both |
| what kind of work it is | the issue's kind (`feature`, `enhancement` or `bug`). **Unlike GitHub's type, the kind is read**: `feature` is the backlog bit. See *The kind* below |
| what gets planned next | the issue's **priority** field, then its **rank** within that priority. `verk ls` already prints in that order |
| which features have to land before this one | the issue's **blocked by** edges: `blockedBy` in `verk ls --include blockers --json` |
| how much a plan may hold | *How much a plan may hold* below: verk's own limits, 262,144 characters in the plan field and 50 phases |
| how an issue is referenced | `DYN-<n>`, in a commit, a pull request and a report. A command that takes an issue accepts `DYN-<n>` or a bare `<n>`. **Never write `#<n>`**: GitHub reads that as its own issue or pull request |
| how a change closes one | **a keyword**: `Closes DYN-<n>` in the pull request description. When the pull request merges, verk lands the issue (`done`) and closes it once no question on it is open. A plain mention, `DYN-<n>`, only links it. A change with no pull request is closed by **a command**, `verk close <n> --reason completed`; a dropped feature always is, with `verk close <n> --reason not_planned` |
| where a plan is written and read | **the plan field, not the body.** `verk edit <n> --plan-file -` writes it, and `verk show <n> --plan` reads it. The body stays the issue's description, with its `Size:` line, and the owner's notes. A write carries the version it was read at (`--version <n>`, default: read just now), and verk refuses it with exit 5 when the issue moved since. Re-read and redo it, never force it |
| where an owner check goes | **a question on the feature's own issue**: `verk ask <n> --title <text> --body-file <path>`. Ask it before the pull request merges: the merge leaves the issue in state `done`, flagged `verifying` (a flag in `verk ls`, not a state), until the check is answered or waived, and a `completed` close is refused while it is open. `/answer-questions` works through them |

**The ledger is the same table, kept by verk.** `verk phases <n>` prints `#`, `Phase`, `Status`,
`Depends on` and `Note`, the same columns a plan document carries. `/feature-plan` sets the phase list once
with `verk phases <n> --set-file <path>`, a JSON array of `{ "name", "dependsOn" }`, numbered in the order
given, each depending only on lower numbers. `/feature-implement` moves one row at a time with `verk phase`.
Each phase's `Files:` line stays in the plan's own section for that phase. **A Note is one line of at most
500 characters**: verk refuses a longer one, and the sha is what it has to hold.

**A closing row names the commit that carried the phase.** A phase write cannot ride a commit, so evidence
replaces that atomicity: a `done` row whose sha is in the branch is checkable, and a `done` row with no sha
is a disagreement to stop on.

**Repository:** `dynjandi-dev/dynjandi`, in the verk project `DYN`
**Backlog label:** none. Kind `feature` is the backlog bit
**Planned label:** none. Nothing is applied when a plan lands

**The `DYN` project also holds `dynjandi-dev/dynjandi-core`, and that is its default repository.** Its
issues share the numbering and show in every unfiltered `verk ls`. So **every listing passes
`--repo dynjandi-dev/dynjandi`, and every `verk new` does too**. Without it the issue lands on
`dynjandi-core`, whichever clone it was typed in.

### The kind

**`feature` is this workflow's word, and here it is also verk's kind.** [`workflow.md`](workflow.md)
defines a feature as work you would want a history row for. So a bug large enough to plan is a feature, and
putting it in the loop means setting its kind to `feature`. That is the one way this answer differs from
GitHub's, where the label added a bit and left the reporter's type alone. Here the kind **is** the bit, so
adopting an issue rewrites it: `verk edit <n> --kind feature`, plus `--state backlog` for one still in
`triage`. Say so when adopting.

**`enhancement` and `bug` stay outside the loop.** They are `/orchestrate` work, or verk's own, and
nothing in this workflow ranks or carries them.

**`/roadmap` opens an entry as** `verk new <name> --kind feature --state backlog --priority <p> --repo
dynjandi-dev/dynjandi --body-file <path>`. The backlog state needs a kind, and an entry the owner asked to
have filed is not `triage`.

### No planned label: verk renders it

**A plan is the plan field and the phases, and nothing else records it.** GitHub needed a second label so a
person scanning the issues list could tell the tiers apart. verk shows it on every row: `verk ls` flags a
feature with phases as `phases:<done>/<total>`, and `verk show` prints `plan: yes`. So **where a command
would apply the planned label, there is nothing to apply.** Say nothing about it, and carry on.

### The claim

**Being worked is the claim, not the assignee.** verk keeps the two apart, and neither sets the other:
the assignee is the person the issue belongs to, and the claim is who is working it now.

- **`verk claim <n>` is a guarded write**: claiming an issue you already hold succeeds and changes
  nothing, and one another holder has claimed is refused with exit 5, naming the holder. That is the
  compare-and-swap an assignee never was. Assign-then-re-read is unnecessary, and a refusal is the hold.
- **The first phase moves the issue to `started`** with `verk edit <n> --state started`. That also
  assigns an unassigned issue to whoever moved it, and verk's own views read `started` as in flight.
- **The heartbeat is `verk comment <n> --body <text>`**, at every phase boundary, as before.
- **The claim is held until the pull request merges**, not released at `/feature-close`. That is where
  the pull request opens, and review rounds still write to the branch after it, so a `started` issue with
  an open pull request is not claimable by another session. **Whoever sees the pull request end releases
  the claim** with `verk release <n>`: the session answering its review (`/orchestrate --pr`, or the loop
  watching it) once it reads `MERGED` or `CLOSED`, otherwise the owner by hand.
- **A claim only counts on an issue not yet landed**: one whose state is not `done`, `closed` or
  `cancelled`. A `done` issue is still open in verk while its questions wait, and its claim does not count
  either. One left on any of the three is a
  release nobody ran, not work in flight: every reading of *being worked* ignores it, and anyone may clear
  it. A claim on an unlanded issue that nobody is working is a crashed run's, and is not this workflow's to
  release: say whose it is and stop.

### Priority and rank

**Priority is the issue's field**: `urgent`, `high`, `medium` or `low`, set with
`verk edit <n> --priority <p>`, defaulting to `medium`. **Rank orders issues within a priority**, moved
with `verk rank <n> --before <m> | --after <m> --reason <text>`. `verk ls` prints in that order, so the
manual order an issues list lacked exists again here.

**`/feature-plan` reads the priority above every other ranking key, then the rank.** A `Priority:` line in
a body imported from GitHub is a stale copy. The field wins, and nothing writes the line any more.

**Size and priority are different questions.** Size is effort, and stays a `Size:` line in the body,
because verk has no field for it. Priority is importance, and leads.

**Milestones are yours.** Nothing here creates, reads or writes one.

### Blocked by: the order between features

**A dependency between two features is verk's blocked-by edge**: `verk block <n> <blocker>` sets it on the
issue that has to wait, and `verk unblock <n> <blocker>` removes it. It is visible from both ends:
`blocked by` on one, `blocking` on the other. verk refuses an edge that would close a loop.
`verk ls --include blockers --json` carries every backlog issue's `blockedBy` in one query, and its `ready`
flag already accounts for them.

**Never a body line and never a comment.** A sentence saying *needs the export API first* is a second home
for a fact the tracker already holds, and the two go out of step the moment one issue closes.

**Between features only.** Phases depend on each other inside one issue's ledger. A phase's `Depends on`
and a feature's blocked-by answer the same question at two scopes that never meet.

**Closing the blocker is the whole of clearing it.** A blocker that is `done`, `closed` or `cancelled` no
longer blocks, so nothing in this workflow removes an edge on the way out. The exception is a feature
closed as *not planned*: whatever it was blocking has just been unblocked by something nobody is going to
build, and the only thing that says so is the close reason.

### Writes are versioned, so a stale one fails instead of overwriting

**A field write carries the version it was read at**, and verk refuses it with exit 5 when somebody
changed the issue since. This is the read-modify-write hazard GitHub's body had, handled by the tracker
rather than by care. Re-read, redo the change against what is there now, and never retry blind. A phase
write takes no version: the last write wins, and a feature has one writer, whoever holds the claim.

## How much a plan may hold

**Plan size ceiling:** 262,144 characters
**Ledger reserve:** 500 characters per phase row

A plan is measured against the ceiling **before it is written**, with the reserve held back — the plan's
own size plus the reserve times its phase count has to come in under the line. Both numbers are this
project's to change; everything that reads them reads them here.

**The reserve is what makes this a check and not a formality.** The ledger is written into for the
feature's whole life: every row opens to `in progress` and then closes, gaining a commit sha and its Note.
A plan that only just fits has already failed, because by the last phase it would not — so the question is
never *does this plan fit*, it is *does it fit with room for the rows still to be written*.

**Which is why a row that has closed holds no reserve.** It has already been written, and its characters
are in the measurement; counting it again would charge the plan twice and report it for making progress.
At planning time every row is still to be written, so the two readings agree — the difference only shows
once phases start landing, and then the thing still growing is the Notes, not the plan.

**Overflow is a scope signal and the answer is to split the feature**, which is `/feature-plan`'s to
propose along phase boundaries and the user's to accept. A plan that reaches this line holds the design,
the phases and the risks of more than one piece of work.
**Three ways out are refused** — trimming the plan until it fits, continuing it into comments or
a second document, and linking out to a gist or a paste. The first throws away the research the plan
exists to hold, to satisfy a number that was telling the truth; the other two give one plan two homes.

**The ceiling is verk's own limit, not a budget this project picked.** verk refuses a plan field over
262,144 characters (`planMax`, counted in Unicode code points, as GitHub counts them), so a plan that
overruns it cannot be written at all. Read from verk's source on 2026-12-13, and the same in the build
this machine runs. It replaced 65,536, GitHub's issue-body limit, which this file held while GitHub was
the tracker. **verk also holds at most 50 phases on one issue** (`phasesMax`): a plan with more is
refused at `verk phases --set-file`, and it is the same scope signal as an oversized plan.

**The reserve counts nothing verk stores in the plan.** Under verk the ledger lives in `verk phases`, and
each Note is its own field of at most 500 characters, so a row's growth never reaches the plan field. The
reserve stays as written, and it only makes the check more cautious than verk is. A plan carried back
into the tree or onto GitHub would have to fit 65,536 again.

`check` reports a plan over the line as a **note** and nothing more. It never proposes the split, and a
note does not fail the check: an oversized plan is a scope finding, not structural breakage.

## What this file does not decide

**How a phase is claimed, and how staleness is noticed.** Optimistic claiming and the phase-boundary
heartbeat are mechanisms, not preferences, and they live in the skills so an update can repair them.

**Whether work is pushed.** That is [`git.md`](git.md). This file only records that the tracker answer
depends on the pushing one.

**Which features are in flight across the repository.** Under the tracker answer that is the set of
claimed issues not yet landed (not `done`, `closed` or `cancelled`); under the working-tree answer with worktrees it is `git worktree list`. Neither is
written down anywhere, and a file that tracked it would be a cache of something already true elsewhere.

## The rules that hold either way

- **A feature never states its own status.** There is no `**Status:**` line in a plan document and none in
  an issue body. *Whether a feature is being worked* is read off the structure — a marker under one answer,
  a claim under the other — so there is never a second copy to go stale. Here the body holds the
  problem and the plan field holds the plan, and neither holds a claim about where the work stands.
- **A phase does state its status, in its ledger row, under both answers.** That is not the rule above
  bending: the ledger is the single home for phase status, and the four values are written rather than
  observed because no structure expresses `blocked`.
- **The ledger row lands with the work, or names it.** Under the working-tree answer the row and the code
  it describes are one commit. A phase write cannot be, so under the tracker answer the closing row carries
  the commit's sha and is checkable against the branch instead.
- **`done` is a verdict about the gates**, not about git and not about the tracker.
- **`notes.md` is a file in the working tree under both answers**, written by a phase's review and deleted
  whole by `/feature-close`. Nothing reads it, so there is no fact in it for a substrate to hold, and it is
  not a thing this file has an answer about.
- **A bug is not a backlog entry**, under either answer. The backlog holds **features** — work you would
  want a `history.md` row for. A defect is a verk issue of kind `bug`,
  and nothing in the workflow reads it, ranks it or carries it. Kind `feature` is the bit that puts an
  issue in the loop, and a bug is outside it — which is also why setting it is `/roadmap`'s and no
  gate's.
- **Neither `history.md` nor `archive/` is ever converted, in either direction.** Fabricating closed
  issues for features shipped months ago produces wrong dates, empty threads and an audit trail that looks
  real and is not. Under the tracker answer they stay as the frozen record of the era before the switch —
  new closures become closed issues, the old ones stay where they happened. Two eras, not two homes.
- **If this file is missing, the answer is the first one in every section.** An install from before it
  existed has no policy written down: treat it as *in the working tree*, say so once, and name `/onboard`.
