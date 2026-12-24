---
name: onboard
description: "Fill in this project's own workflow stubs — context/verify.md, context/executors.md, context/git.md, context/tracking.md, context/release.md and context/stack.md — by adopting what the repository already documented, asking wherever a claim's destination is unclear, and running each candidate verification command so only the ones that pass are written down. Explicit invocation only — run this when the user types /onboard. Do NOT match on 'set up the project', 'get started', or general setup requests."
disable-model-invocation: true
model: opus
effort: high
---

# /onboard

Fills the project-owned stubs the installer deliberately left empty, and folds whatever the repository
already documented into them. **Re-runnable** — run it again after the stack changes, and it re-proposes
against what is there now.

**Run it after an `update`, too.** The updater replaces tool-owned files only; the stubs are project-owned
and it cannot reach them, so a section a new version's stub gained arrives only through this command. The
update prints the gaps it found under **Next** — every one of them is this command's work. Until it runs,
a command can be pointed at a section of a file that does not have it.

**Asking is not guessing.** The installer could have detected a test command and written it in; that is
exactly how a file ends up naming a command that has never run. This command asks, and where it can, it
*checks*.

**An answer already written is not re-asked.** On a re-run, a section that holds something other than its
shipped answer — an executor somebody wired, a git policy somebody chose — is reported in a line and left
alone unless the user asks to change it. This command fills gaps; it does not re-open decisions.

Each stub has a `<stub>.notes.md` beside it — what each section takes, and the alternative answers written
out so the chosen one can be pasted in. Those notes are tool-owned and read here; nothing in the loop reads
them.

## What it writes

| File | Gets |
|---|---|
| [`context/verify.md`](../../../context/verify.md) | the real Lint / Typecheck / Build / Test commands, plus whatever else a phase should pass — **only ones that exited 0** |
| [`context/executors.md`](../../../context/executors.md) | how this project dispatches a coder, a reviewer and a plan review, and the exact command that makes a branch or a worktree |
| [`context/git.md`](../../../context/git.md) | who commits, where work lands, whether it is pushed, what a pull request carries, and at what granularity |
| [`context/tracking.md`](../../../context/tracking.md) | where the backlog, the plans and the phase ledgers live |
| [`context/release.md`](../../../context/release.md) | what a change here announces and to whom, what records a note, how often, and when its level is confirmed |
| [`context/stack.md`](../../../context/stack.md) | runtime, audience, layout, conventions, and the index of where this project documents itself |
| [`AGENTS.md`](../../../AGENTS.md) | pruned, on confirmation, of what moved into those six. The region between the `ai-workflow` markers is never touched |

Show every proposed edit before writing it, and **do not commit.** The user reviews and commits. One write
is not a file: Step 4 offers to change the GitHub repository's merge settings, and runs that only on a yes.

**Steps 2 to 5 and 7 to 9 each keep their work in a file beside this one**, named in the step; steps 1, 6
and 10 are here whole. Take all ten steps in order, and read each of those seven files when its step is
reached, never ahead of it. **A step's file is read whether or not its sections are already answered**:
it holds the step's sweeps and offers as well as its questions, and those run on every invocation. Whether
it asks anything is *An answer already written is not re-asked*, above.

## Step 1 — Adopt what the repository already says

The installer appends its block to `AGENTS.md` and leaves the rest of that file alone, so a repository that
documented itself before the overlay arrived now states some of the same things twice, in two places, with
no rule about which wins. Resolving that is this step, and it runs first because what turns up here is the
raw material for every step below.

**Read, in this order:** everything in `AGENTS.md` *outside* the `ai-workflow` markers, then `CLAUDE.md`
apart from its import line. If the repository carries other agent-instruction files — a nested `AGENTS.md`
under a subdirectory, a directory of per-host instruction files — **list them and stop there.** Say they
exist and that this command left them alone. A nested file usually scopes to its own subtree, and moving it
up is a decision rather than a cleanup.

Break what you read into claims — a paragraph, a table row, a bullet — and propose a destination for each:

| A claim about | Goes to |
|---|---|
| what the project is, its layout, its conventions | `context/stack.md` |
| where the project's own documentation lives, or how it is published | `context/stack.md`, its Documentation section |
| a lint, typecheck, build or test command | a **candidate** for `context/verify.md` — Step 7 still has to run it |
| how a coder or a reviewer is dispatched | `context/executors.md` |
| a rule about who commits, when work is committed, or what may be pushed | `context/git.md` |
| the command this project uses to make a branch or a worktree | `context/executors.md` |
| a rule about what deserves a changelog entry or a release note, or what is published where | `context/release.md` |
| a rule the bundled standards already state | nowhere — the standards own it. Ask before dropping |
| planning or review process this workflow now owns | nowhere — superseded. Ask before dropping |
| anything else — ownership, contacts, external links | stays in `AGENTS.md`, outside the block |

**Show the whole table before moving anything**, one row per claim, and let the user correct any
destination. Two kinds of row are never decided alone:

- **Unsure** — a claim you cannot place, or that fits two files equally well. Ask. Do not quietly pick the
  likelier one: a misfiled convention is a rule nobody reads again.
- **Contradicts** — the existing prose and the installed workflow give different answers to the same
  question. Where project-local skills live, what the review process is, which file is authoritative.
  **Quote both and ask which stands.** Never resolve one silently in either direction — the older text is
  often right about this project and wrong only about the overlay.

An adopted claim is an *input* to the steps below, not a substitute for them. A command lifted out of the
old file is a candidate like any other and still has to run.

**Nothing is deleted here.** Pruning is Step 10, after the destination files exist.

On a re-run, a claim its destination file already states is already adopted. Say so in a line and move on.

**If an `update` named a missing section** — `context/stack.md` with no Documentation section, a stub that
is not there at all — add the heading in the shipped stub's order, then fill it through the step below that
owns it. Do not rewrite what is already there to match a newer stub: the section is the part that is new,
not the prose someone wrote about their own project.

## Step 2 — Coder dispatch

How implementation runs — in a subagent, in-host, or offloaded — written to the *Coder* section of
[`context/executors.md`](../../../context/executors.md). Read [`ask-coder.md`](ask-coder.md) beside this file.

## Step 3 — Reviewer dispatch

How Gate 2 gets a review, and who reviews a plan, written to the *Reviewer* and *Plan review* sections of
[`context/executors.md`](../../../context/executors.md). Read [`ask-reviewer.md`](ask-reviewer.md) beside this file.

## Step 4 — Git: who commits, where work lands, and whether it is pushed

Who commits, where work lands, whether it is pushed and what a pull request carries, written to
[`context/git.md`](../../../context/git.md), with the commands that make a branch or a worktree and the
repository's merge settings. Read [`ask-git.md`](ask-git.md) beside this file.

## Step 5 — Tracking: where workflow state lives

Where the backlog, the plans and the phase ledgers live, written to
[`context/tracking.md`](../../../context/tracking.md) after a look at what the tree already holds. Read
[`ask-tracking.md`](ask-tracking.md) beside this file.

## Step 6 — Standards source

`context/standards/` ships with a bundled default. Ask whether that is right for this project.

- **Keep it** — nothing to do. It stays tool-owned and updates with the tool.
- **Swap it** — the user gives a git URL, and the swap is
  `npx @baldurpan/create-ai-workflow standards add <git-url>`. Tell them that command rather than cloning
  it yourself: it validates that the tree has a usable conditional-loading table, and whatever lands
  becomes project-owned from that point.

Say plainly what the default is and that a wrong set is not inert — agents load from that README's
conditional table unprompted, on every task. If Step 1 turned up house rules that the bundled set already
covers, this is the moment that matters: keeping both means the project has two answers.

## Step 7 — Verification commands

The real verification commands, written to [`context/verify.md`](../../../context/verify.md) only once
each has run and passed. Read [`ask-verify.md`](ask-verify.md) beside this file.

## Step 8 — Stack

Runtime, audience, layout, conventions and the Documentation index, written to
[`context/stack.md`](../../../context/stack.md). Read [`ask-stack.md`](ask-stack.md) beside this file.

## Step 9 — Release: what a change announces, and to whom

What a change here announces and to whom, what records a note and what a release ships, written to
[`context/release.md`](../../../context/release.md) after a look at what this repository already does.
Read [`ask-release.md`](ask-release.md) beside this file.

## Step 10 — Prune the sources

Only now, with the six stubs written, remove from `AGENTS.md` and `CLAUDE.md` what has landed elsewhere.
Duplication left standing is the failure this step exists to prevent: two statements of one fact drift, and
the stale copy is indistinguishable from the live one.

- **Show the removal as a diff and ask before applying it.** Whole sections at a time, not scattered lines.
- **Remove only what you can point at.** For each deletion name the file and section that now holds it. A
  claim you could not place stays exactly where it is — an unpruned file is a smaller problem than a lost
  rule.
- **Never touch the region between the `ai-workflow` markers.** It is tool-owned and replaced on update, so
  an edit there is an edit lost, and nothing migrates into it.
- What should be left is what only `AGENTS.md` can say: the repository's own front matter, and the block's
  pointer into `context/`.

Keeping the original prose in place is a valid answer. If the user chooses it, write one line in
`context/stack.md` saying which file is authoritative, so the next reader is not left to guess.

## Rules

- **Never write a credential.** Inherited prose gets the same read before it moves. See the standing rule in
  [`context/workflow.md`](../../../context/workflow.md).
- **Never write a command you have not run.**
- **Never touch a tool-owned file.** `README.md`, `workflow.md`, `gates.md`, `plan-template*.md`, every `*.notes.md`
  and `roles/` are replaced on the next update; an edit there is an edit lost.
