# /onboard — Step 9, what a change announces, and to whom

Read this from step 9 of [`SKILL.md`](SKILL.md), and only where step 9 is reached: after step 8, never ahead
of it. Every rule in `SKILL.md` holds here, *An answer already written is not re-asked* among them.

Ask what a change here announces, and write the answer to
[`context/release.md`](../../../context/release.md). **It runs after Stack** because it needs the layout
that step settled, and because it may send you back to the Documentation index that step just wrote.

What each section takes, the alternative answers, the mechanism's settings and the wires are written out in
[`context/release.notes.md`](../../../context/release.notes.md); the stub itself holds only the answers.

**This one answer is unlike the other five, and the difference decides the whole step.**
[`context/verify.md`](../../../context/verify.md) can say *no lint step* and be accurate — a project with
no linter chose that. This file cannot. *"A change is announced by writing a note"* is **false** in a
repository where nothing records one, and a false answer here is the same defect as a `done` row whose
**Files:** do not exist. So there are only two endings to this step: **the true answer, or the true answer
plus a named gap.** Never a mechanism that is not on disk.

**This step installs nothing.** It does not add a dependency, create a notes directory, or write a
workflow. Where the mechanism is absent, it says exactly what is missing, names the command that would
close it, and stops — naming an installer is not running one, and nothing below is conditional on the
user taking the offer.

## Look first, and say what you found — always

**A check, not a question**, and like Step 5 it reports even when there is nothing to ask:

1. **The publishable and deployable paths.** Read each `package.json`, or this stack's equivalent, and
   note which declare themselves private and which do not. Take the layout from `context/stack.md` rather
   than re-deriving it.
2. **Whatever already records notes** — a notes directory, an `## Unreleased` heading in a changelog, a
   fragment directory. Name what you found, or say there is none.
3. **Whether a changelog is generated or hand-maintained.** It matters twice: a generated one is an output
   rather than a documentation surface, so if Step 8 listed it in `stack.md`'s Documentation index, take it
   out and say why.
4. **Whether anything publishes or deploys, and on what event.** A workflow, a job or a hook, plus the line
   that says when it runs. It decides whether a *yes* here would be honest, and it is where the one
   contradiction worth catching shows up: **a deploy wired to every merge of the base branch, in a
   repository that records notes, ships whatever unreleased work is in the tree at the time** — other
   people's included — and announces itself with a changelog a release behind. Report it as the defect it
   is, in the words above, and name the condition that resolves it: *this path's own version moved*. Do
   not rewire it: what fires a deploy is the user's, and this step changes no workflow.
5. **Whether anything tags or cuts a release, and what this repository already has.** Two different
   questions and both are cheap: read the workflows for a step that tags, and **look at the repository's
   existing tags**. A repository that has been deploying for a while and has no tags at all is the finding —
   it means nothing has ever recorded what went live, and it is invisible from inside the tree because the
   deploys all succeeded. **Do not report this as working because the deploy works.** Where the mechanism
   from step 2 has a tagging setting, read it and say what it is set to: a deployed app is usually a private
   package, and these settings commonly leave private packages untagged, so the answer is *off* unless
   somebody chose otherwise.

6. **Whatever asks for a note on a change, and what it does on the release commit.** Where step 2 found a
   mechanism there is usually a job asking *did this change get a note* — find it, and then read what it
   does on the commit where the notes were **consumed**. That commit has none pending, because they became
   the changelog, so a check asking only *are there pending notes* fails on the one push that owes nothing,
   every time. **The finding is not the red square.** These mechanisms offer a placeholder note carrying no
   change, for the case of a change that genuinely announces nothing — so there is a one-command way out,
   and a repository that has hit this will often have **written that command into its own instructions as a
   step**. Look for that too, in the contributing notes, the release docs and `CLAUDE.md`: a documented
   step that writes an empty note is this same finding, already paid for and mistaken for a procedure.
   Report it, and name the condition that resolves it — the one step 4 names, *this path's own version
   moved*. **Do not rewire it**, the same as step 4: what this step changes is the answer file.

**Where any of those named a workflow, a job or a hook, say whether it has ever run, and what it left
behind.** A file that reads correctly is a **claim** about a mechanism, not the mechanism — and the worst
answers this file has ever carried lived in that gap.

- **Never run is a real answer.** Record it as *written, never run*, and say so in the file. That is honest
  and it is what the answer should say until the day it runs.
- **Ran is evidence only of what it produced.**
- **A workflow that fails to load is inert in its entirety, and reading it will not show you.** One
  unresolvable reference anywhere in the file kills **every job in it** — including jobs that have nothing
  to do with the change and were passing yesterday. It reports as a failed run with no job inside to open,
  which reads as *nothing ran* rather than *something is broken*, and the file itself can be perfectly
  sensible. **If the latest run of a workflow you are about to name failed with no job inside it, name
  that instead**: the mechanism is not wired whatever the file says, and this project's verification gate
  is probably down with it.

Say all six back in a line each, including the empty ones.

## Then ask, per path

**If the sweep found nothing that records a note, skip this section** and go straight to the one below.
Collecting a table of paths whose answer nothing can carry out spends the user's time on a file that would
read as configured and do nothing.

**The table is per path, not per repository.** A repository can publish one artifact, deploy another and
say nothing about a third, and a repo-wide yes/no cannot express that. For each path from the sweep above,
ask three things — *who it announces to*, *when a change to it deserves a note*, and *what a bump of it
means*. **A single-package repository gets one row and that is a real answer**, exactly as `git.md`'s *the
main working tree* is.

The *deserves a note when* column is the one that earns its keep: it is where "an internal refactor to the
app gets no note" is written down once instead of being re-argued on every pull request.

## Then the answer that can be false — what records a note

- **Something on disk already records notes** → write it down: the exact path, the format of one file, and
  the script name for any check it offers, never the raw command — **plus what exempts the release commit
  from that check**, from the sweep's sixth line. Write the exemption even where the check does not have
  one yet, as the gap it is: the answer file is what the next person reads before deciding that an empty
  note is the way out. Confirm all of it by opening what is there rather than by asking.
- **Nothing does** → **write *nothing here announces a change*, name what is missing, and stop.** Say what
  the user would have to put in place, and that re-running this command afterwards will pick it up. Do not
  write a table of paths above an answer that nothing can carry out.
  **Where step 1 found a `package.json`, name the one command that closes this gap**:
  `npx @baldurpan/create-ai-workflow release-init` sets up a note mechanism and writes nothing into
  `context/release.md` — it is the installer, and you are the writer. Pass it what step 1 already
  established: `--private-packages version` where a private package here is deployed, `ignore` where they
  are all fixtures. **Offer it; do not run it.** It mutates `package.json`, and that is the user's call.
  Where there is no `package.json`, name the shape instead of a tool, and leave it there.
  **Say plainly what that answer means where the sweep found something publishable**: it records that this
  project has not said how a change is announced, not that it announces nothing. The two read alike in the
  file and are not the same, and the second is the one a publishing repository will assume.

**Never leave the file saying changes are announced while nothing consumes the notes.** That is the same
failure as a `tracking.md` naming a tracker while the entries are still files: it reads as configured,
every command dutifully writes a note, and no version ever moves. If step 4 of the sweep found nothing that
publishes or deploys, say so plainly and write it into the *what a release ships* section rather than
leaving it implied.

## Then granularity, when a level is confirmed, and what a release ships

- **Granularity** — *once per feature* (the shipped answer, written by `/feature-close`) or *per phase*
  (written by `/feature-implement`, for a repository that cuts a release about as often as it merges, so one
  phase is one entry somebody reads). It is one answer for the project, not a column in the table: it says
  what leaves this repository as a unit. Say that `/orchestrate` has neither value and treats the change as
  the unit.
- **When a note's level is confirmed** — *always*, *major only* or *never*. **Ask only where the sweep
  found something that records notes**; otherwise write the shipped *always* and say why nothing was
  asked. Offer *major only* first, for the reason the notes file gives: the level is in the pull
  request's diff, and a run nobody watches should not stop on every `patch`.
- **What a release ships, and on what event** — fill in what bumps a version, what tags, what cuts a
  release, what publishes and what deploys, one line each, and write "nothing yet" where that is the truth.
  **Nothing in this workflow does any of the five on its own initiative** — `/release` runs the *Bump* wire
  in the turn somebody types that command, and nothing at all runs the other four — and this section is what
  stops the answer being read as "releases happen automatically". **Say who runs the Bump wire while writing
  it**: a wire nobody is recorded as running is the one most likely to be read as firing by itself.

  Then, from the sweep's fourth line, **the event and what it ships per path**. There is **one event, not
  one per artifact kind**: the merge of the pull request where the notes were consumed and the versions
  moved. Publishing a package and deploying an app are two consequences of that same merge, so ask about
  them together and write one answer — a row per path saying what the merge does to it: publishes it,
  deploys it, or nothing. **A feature's merge lands a note and ships nothing**, and that sentence belongs in
  the file rather than in this conversation.

  Then **what that merge leaves behind**, which is the same for every path it ships: a tag and a release.
  The tag says which commit went live; the release is where the note is finally read by whoever it was
  written for. Ask what creates each, and write "nothing yet" where that is the truth.

  **A repository that only deploys is the one that needs asking.** Where something publishes, the command
  that publishes usually tags as a side effect, so the tags exist without anyone deciding they should. A
  deploy has no such command in its path and therefore no such accident: nothing tags, nothing cuts a
  release, and every individual step reports success. Do not let the working deploy answer this question.

  Three things to get written down while the user is here, because all three are silent when wrong:

  - **The condition is that path's own version moving**, never *a release happened*. A release that bumped
    only the package must not deploy the app.
  - **A path that deploys has to be versioned at all.** A deployed app is usually a private package, and a
    note mechanism commonly leaves those unversioned — so ask whether this one's version actually moves. If
    it does not, the deploy has nothing to key on: say so in the file as the gap it is.
  - **A path that deploys has to be tagged, too**, and that is a second setting which is off by default in
    the same place and for the same reason. Versioning it and tagging it are one decision: the reason to
    version a deployed app is that it ships, and a deploy with no tag leaves no record that it did. If the
    two disagree here, say so — it is the state where everything works and nothing is written down.

**Name the release job as the gap it is, and do not generate one.** Accumulating notes, versioning them,
tagging and publishing is a uniform sequence right up to the last step — and the last step plus its
credentials depends on branch protections, registry auth and who is allowed to press the button. A
generated workflow there does damage. Say what is missing; let the user write it.

**That covers the deploy exactly as much as the publish, and they are one gap rather than two.** The event
is uniform and belongs in the file; the credentials that put an app in front of users are no more guessable
than a registry token. So name both halves, name the single merge they hang off, and stop — an answer that
records the event with the job still missing is true, and it is the answer this step is for.

**The tag and the release are part of that gap and are named with it.** They are not a third half: they are
what the one event leaves behind, they need no registry credential, and the step that writes them is
ordinarily the same job that publishes or deploys. **Name them even where the user is not going to write
that job today** — this is the half that is otherwise discovered months later, by someone opening a releases
page and finding it empty.

If Step 1 turned up an existing rule about what deserves a changelog entry, quote it here and let it win
unless the user says otherwise.
