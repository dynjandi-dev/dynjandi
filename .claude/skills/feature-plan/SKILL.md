---
name: feature-plan
description: "Promote one item from the Tier-1 backlog into a Tier-2 plan with a phase ledger — a document under context/plans/, or wherever context/tracking.md puts a plan — then stop without implementing. Explicit invocation only — run this when the user types /feature-plan. Do NOT match on 'plan out X', 'how should we build X', or any general planning or design request."
disable-model-invocation: true
model: sonnet
effort: medium
hooks:
  PreToolUse:
    - matcher: "Edit|Write|NotebookEdit"
      hooks:
        - type: command
          command: 'sh "${CLAUDE_PROJECT_DIR}/.claude/hooks/skill-write-guard.sh" feature-plan context'
  UserPromptExpansion:
    - hooks:
        - type: command
          command: 'sh "${CLAUDE_PROJECT_DIR}/.claude/hooks/skill-write-guard.sh" feature-plan context'
---

# /feature-plan

Turns one roadmap entry into a plan document, then **stops**. It never implements anything and never marks
a phase `done` — every phase in a new plan is `not started`.

Read [`context/tracking.md`](../../../context/tracking.md) for where plans live. **Everything below is
written for the working-tree answer**; where that file names the tracker, read [`tracker.md`](tracker.md)
beside this file before step 1 — it says what changes.

## Usage

```
/feature-plan                        # rank the pending entries and ask which to plan
/feature-plan "<name>"               # plan a named entry
/feature-plan "<name>" --activate    # plan it, and mark it active
```

## Steps

### 1. Pick the entry

Read `context/roadmap.md`.

**With a name:** take that entry. If none matches, say which names exist and stop.

**With no argument:** read [`rank.md`](rank.md) beside this file — it ranks the `pending` entries and asks
which to plan, since taking the top one silently decides for the user.

**State which entry you picked and why, in one line, before doing anything else.**

### 2. Already planned? Start a conversation, not a refusal

An entry whose **Doc** already points into `context/plans/` has a plan: read [`replan.md`](replan.md)
beside this file before writing anything, for when to iterate and when to warn first.

### 3. Decide the document

The plan ends up at `context/plans/<NAME>-PLAN.md`, where `<NAME>` is the entry's kebab-case name
upper-cased.

- **If the entry's **Doc** names a draft in `context/drafts/`**, `git mv` it to that path and build the
  plan on top of its content. Do not create a second file and do not leave the
  draft behind — a draft and a plan for the same feature is two documents disagreeing about one thing.
- **Otherwise** copy [`context/plan-template.md`](../../../context/plan-template.md) to that path.
  [`context/plan-template.notes.md`](../../../context/plan-template.notes.md) says what goes in each
  section.

**The draft is the most valuable input you have** — material the user gathered deliberately, often from
somewhere you cannot reach. Carry its specifics forward; do not summarise them away, and do not silently
drop a fact because you could not verify it. Mark it as an open question instead.

### 4. Research, then draft

**Research that knows what is being built comes back with opinions about building it.** So the codebase is
researched in a context that never sees the entry, and the plan is drafted from the entry plus the facts.

**Write the questions.** From the entry, its draft and any prototype notes, write the questions about the
codebase the plan needs answered: how X works today, where Y is called, what pattern Z follows, what tests
cover W. **Each asks what is, never what should be.** None names the feature, the change or its goal, and
none could be answered with a recommendation. One is always there, and carries its sweep with it:
**where does this project document itself?** Start from the Documentation section of `context/stack.md`;
if that section is empty, missing, or names less than the tree plainly holds, sweep the root `README`, a
`README` in each package, `docs/`, a docs site or landing page, an API reference or OpenAPI document, a
changelog, help text and format comments in the code. **An index nobody filled in is not evidence that there
are no docs.**

**Answer them in a fresh general-purpose subagent if your runtime provides one**, not the planner, whose
output is a plan. Its brief is the questions and the reply they need: facts, each cited to a file and line
or to command output, and a question the tree cannot answer said to be one, never a guess or a proposal.
**Nothing about the feature goes with them**: not the entry, not the draft, not the prototype, not its
name. With no subagent, answer them inline and **say in the report that the research saw the entry**.

**Then draft.** Delegate it to a planner subagent **if your runtime provides one**; otherwise do it
inline. Either way the brief is the same, and the output contract is the template's section list, not a
planner's own default shape:

- The roadmap entry verbatim, and the full content of its draft if there was one.
- **The questions and their facts, verbatim.** A gap they leave is read and cited by the planner, not
  assumed.
- **If `prototypes/<NAME>/` exists at the repository root**, what [`prototype.md`](prototype.md) beside
  this file says goes in the brief from it.
- **If `context/vision.md` exists**, what [`vision.md`](vision.md) beside this file says goes in the brief
  from it, and in the report. Without it, there is no vision on record: say so in one line of the report,
  and go on.
- **The full section list from `context/plan-template.md`, stated as required output**, in order, with the
  ledger's exact column set. A general-purpose planner will otherwise emit implementation-steps-and-
  acceptance-criteria — a per-phase artifact, not a plan — and you will throw it away.
- Pointers to `context/stack.md`, `context/standards/README.md` (load per its conditional table) and
  `context/verify.md`. Cite the paths; do not paste the files in. Anything reading this repo can open them.
- **A `Standards:` line on every phase** — the files from that table the phase will be reviewed against,
  the always row included and the surface rows below added. The plan is the one traversal of the table:
  whoever implements the phase and whoever reviews it read that line, and neither opens the README again.
- **A `Decisions:` line on every phase** — the §3 decisions that govern it, by number and in a clause
  each. Same principle one section over: whoever implements a phase is briefed with that phase's own
  section, so a constraint living only in §3 either rides a whole-plan read or gets re-decided
  downstream. A phase genuinely governed by none says `—`.
- **The surface question, asked out loud** — per the standing rule in
  [`context/workflow.md`](../../../context/workflow.md): does this feature put something in front of a
  person, sit in a hot path, or cross a trust boundary? Each *yes* names the standards rows the phases will
  be reviewed against, and each is a row nothing downstream will reach on its own. *None of these* is an
  answer and belongs in the report.
- **What this feature makes untrue where the project documents itself**, per surface the facts found. Ask
  the user about anything hosted elsewhere: a wiki, a docs site built from another repo, a published
  reference. A plan that assumes there are no docs ships the drift.
- **Cite file paths and command output for every claim about the current codebase.** Anything unverified is
  an open question, not an assertion.
- Phases are **commit-sized units with checkable outcomes**, each with a real `Depends on` value and a
  **Files:** line naming every path it touches. That line is what makes reconciliation a check rather than
  a judgement call. **Phase 1 is a vertical slice** and later phases widen it, as
  [`plan-template.notes.md`](../../../context/plan-template.notes.md) §6.2 says.

#### Check the slice, before you measure

Read the drafted phases, not the planner's summary of them. Drafts come back split by layer often enough,
whatever the brief said, that this is a check and not a reminder:

1. **Name the layers** the feature touches — the parts of this project a request passes through, as its
   tree and `context/stack.md` divide them — from every phase's `Files:` line together.
2. **The slice reaches each of them** — phase 1, or where phase 1 is forced, the first phase without a
   *One layer:* clause. Its `Files:` line names every layer, and its `Done when:` is exercised end to
   end: something done at the outermost layer that the innermost answers.
3. **Each phase after the slice widens that path** and leaves the feature exercisable end to end when it
   lands, rather than building a layer a later phase connects. Widening within one layer is still widening.

A phase that fails one of these and carries no *One layer:* clause is a horizontal split, and so is a plan
whose every phase carries one: **redraft it**, yourself from the research if the planner hands back the
same shape, and check again. An exception names a reason the order is forced; *this was
easier to plan* is not one. **Say the result in the report**: the layers, which phase is the slice and
what it reaches, and each *One layer:* clause with its reason.

#### Have the draft reviewed, before you measure

**A plan is cheapest to correct before code is written against it**, and the context that drafted it is the
worst placed to find what it got wrong. [`context/executors.md`](../../../context/executors.md)'s *Plan
review* says who reads it instead: a fresh subagent, the executor it names, or none. **No section reads as
none**, and the report names `/onboard`.

Write the draft to a temporary file outside the repository, the file step 5 measures, and brief the
reviewer with that path and nothing else from this run: not the entry, not the questions or their facts, not the planner's
report. It checks the plan against the code as it stands: each claim about the codebase, each phase's
`Files:` and `Depends on`, each §3 decision the tree contradicts, each one that contradicts a `settled` entry
of `context/vision.md` where the file exists, and work a phase needs that no phase carries. It returns findings, each naming the section or phase and citing a file and line or command
output. **It adds findings and never rewrites**: no redrafted phase, no new decision, no plan text. An
executor recorded as needing content inline gets the draft in the brief. **Its reply first lists the
draft's phases by number and title**; one that does not match read nothing, and the plan went unreviewed.

**Take or reject each finding yourself.** A finding taken is your edit to the draft, and one that moves a
`Files:` line or a phase runs the slice check again. A rejected one keeps its reason. One only a person can
settle goes into §9 as one that needs a person. **The report lists every finding and what became of it**,
so the user can overrule a rejection.

### 5. Measure against the budget, before you write

[`context/tracking.md`](../../../context/tracking.md)'s *How much a plan may hold* gives a **ceiling** and
a **reserve**. Measure the drafted plan's own size, add the reserve for each phase in it, and compare the
total to the ceiling.

**Measure the file, not your impression of it.** Nothing can count the characters of a draft it is holding
in context. Write the draft to a temporary file outside the repository and run `wc -m` on it — the plan is written from
there in step 6, or thrown away — and **say the number in the report.**

**Do this before the write, not after one fails** — under the tracker answer the body is a single write and
a failed one leaves the research with nowhere to go, and in the tree a plan that is already on disk is a
plan somebody will keep rather than split.

**If that section is not there** — an install from before it shipped — read [`no-budget.md`](no-budget.md)
beside this file, and write the plan without a number of your own.

**It is not *does this fit*. It is *does it fit with room for the rows still to be written*.** The ledger
is edited for the feature's whole life: every row opens to `in progress` and then closes with a sha and
its Note. That is what the reserve is, and a plan that only just fits has already failed.

**Under the budget** → carry on to step 6.

**Over the budget** → the feature is more than one feature, and the answer is to split it. Read
[`split.md`](split.md) beside this file — it holds the workarounds that are refused, how the split is
proposed, and what happens to each chunk. Do not improvise one, and **write no plan until it is settled.**

### 6. Write the document

Fill in the template's shape. Then:

- Date it and point its header at the roadmap entry.
- **No `**Status:**` header.** Feature status lives in `roadmap.md`, phase status in the ledger. A document
  that claims its own status is a copy that goes stale.
- Fill in **§7 Documentation** from what the sweep found: one row per surface the feature changes, each
  assigned to the phase that carries it, **and that phase's `Files:` line names the same path.** A
  documentation row with no phase is a follow-up nobody does.
- **Fill in §8 Verification with what proves each surface the question found** — the keyboard and contrast
  pass for something a person operates, the number to compare against §1's measurement for a hot path. A
  *private* `context/stack.md` *Audience* owes no contrast pass. A user interface gets an **end-to-end
  pass in a real browser** there, whatever the audience. Which driver runs it is `context/verify.md`'s
  answer; **if that file names nothing that drives a browser, say so in §9 rather
  than inventing one** — a standard named in a phase's review expectations and nowhere checkable is a rule
  nobody runs, and `/onboard` is what fills the gap.
- Fill in **§9 Open questions** honestly. An honest gap is worth more than an invented decision. **Say
  which of them need a person** — a reading, a judgement, a pass on a device
  [`context/verify.md`](../../../context/verify.md) names no driver for — because `/feature-close` goes
  through this section and each one of those has to be answered, filed or waived before the feature
  retires.
- Every phase is `not started`.

### 7. Update the roadmap entry

Repoint the entry's **Doc** field at the new `plans/` path. If you `git mv`d a draft, that same edit is
what fixes the now-dead `drafts/` link, so do it together.

**Leave the marker alone unless `--activate` was given.** `pending` with a `plans/` document is the correct
state for a planned-but-not-started feature.

**With `--activate`**, read [`activate.md`](activate.md) beside this file before setting the marker.

### 8. The plan and its entry travel together

They are one change: the entry's **Doc** field points at the document, and `check` reports a dead link if
the entry exists where the plan does not. Never leave one behind.

**Under [`git.md`](../../../context/git.md)'s worktree answer the plan lands first**, before the tree that
will use it exists: read [`worktree.md`](worktree.md) beside this file.

### 9. Report and stop

State the document path, the phase count, the slice check's result, who reviewed the draft and what
became of each finding (or that it went unreviewed, and why), the documentation surfaces §7 commits to
updating, and the open questions. Then say plainly that **what you produced is a reviewable skeleton
plus open questions, not a finished plan of record** — the value is the structure and the research. Name the next step: the user reviews and edits the plan, and `/feature-implement` runs it
once they are satisfied.

## Rules

- **Never implement anything.** Not "just the first phase", not "a quick scaffold".
- **Never mark a phase `done`**, and never mark a phase anything other than `not started`.
- **Never write outside `context/`.** No source files, no config. Where the host runs skill hooks, a hook
  refuses any other write in the repository until another command is typed.
- **Never shrink a plan to fit its budget.** A plan over the line in
  [`context/tracking.md`](../../../context/tracking.md) says the feature is too large; splitting it is the
  answer, and trimming the research to fit hides the finding. Step 5 is where that is measured, and it is
  measured under both tracking answers — a plan document having no hard ceiling is not the same as having
  no budget.
- Do not fold the draft's content into `context/roadmap.md`. Tier 1 stays high-level.
