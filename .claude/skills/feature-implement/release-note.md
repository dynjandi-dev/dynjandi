# /feature-implement — a release note per phase

Read this from step 7 of [`SKILL.md`](SKILL.md), and only where
[`context/release.md`](../../../context/release.md) answers **per phase**. Under *once per feature* this
command writes no note and reads none of this: `/feature-close` writes it, with the whole feature in view.

## The note is part of this phase's scope

For each path this phase touches, read that path's row: write a note where the *deserves a note when*
column says so, in whatever that file says records one, and **put the note's path on the phase's `Files:`
line** alongside the code. Step 11 then refuses `done` on a phase whose note has not landed, by the rule it
already applies to documentation. Write it at the level you recommend and ask nothing: `/feature-close`
confirms it as often as that file's *When a note's level is confirmed* answer says.

**A note is one or two sentences.** It is read by someone deciding whether this affects them — not
reviewing the diff. Say what changed for them and stop: no phase-by-phase account, no list of files, no
rationale that belongs in the plan. If it needs a paragraph, the thing to link is the plan, not to inline
it.

**Say which paths you checked and what each one owed** — including when the answer is *none*. An empty
report reads as "nobody looked", exactly as it does for documentation.

**A path [`context/release.md`](../../../context/release.md) does not cover is named, not guessed at.**
Write no note for it and name `/onboard`: the file is missing an answer, and inventing one mid-phase writes
policy nobody chose. It is not a reason to stop the phase either — the same rule
[`context/verify.md`](../../../context/verify.md) states about an empty section.

**Coming back here does not write a second note.** A resumed phase and a Gate 2 loopback both re-enter this
step. Update the note that is already there — two notes describing one change do not collide and are both
counted, so the announcement says the same thing twice.

**Name no release tool.** That file says what records a note in this project, the same way
[`context/verify.md`](../../../context/verify.md) is the only file that names a command.

Then go on with step 7 of [`SKILL.md`](SKILL.md), at the dispatch.
