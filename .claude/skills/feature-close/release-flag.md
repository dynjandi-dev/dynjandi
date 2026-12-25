# /feature-close — `--release`, the release cut with the retirement

Read this from *`--release` — and only with the flag* in [`SKILL.md`](SKILL.md), and only where the user
typed `--release` in Mode 1.

Read [`context/release.md`](../../../context/release.md) and run **the script its Bump wire names**. That
file says what it is; naming a tool here would be wrong in half the repositories this command runs in.

**Refuse, finish the retirement without it, and say so, where:**

- **there is no Bump wire** — nothing in this repository is written down as consuming the notes, so there
  is nothing to run and inventing it would be guessing at how someone releases. Name `/onboard`. The notes
  are unharmed; they wait, which is what they are for.
- **the user declined the note** — they said this feature announces nothing, and a release that ships an
  unannounced change is not what they agreed to. Ask before going further.

**Show what it will consume before running it, never after.** That script takes **every** pending note, not
this feature's — including ones other people wrote for work they have not shipped yet. List all of them,
say what version each package lands on, and confirm. Then run it exactly once: it cannot be run twice, the
notes are deleted as it goes, and for a path that deploys this is the act that ships it.

**The level chosen a moment ago is now final, and say so while asking it.** It is chosen where it is
because a note is cheap to correct right up to the release — and this flag deletes the gap it was
relying on. Under `--release` the level chosen is the version that publishes, and for a path that deploys
it is what puts the change in front of users on the merge.

**Commit the bump separately** where [`context/git.md`](../../../context/git.md) says the agent commits.
The retirement and the release are two acts, and somebody deciding whether to merge wants to see which
lines are the version move. Where that file says the user commits, stop and hand over the whole tree,
saying what is in it and which part of it is the release.

**Then push as *Then push, if `git.md` says so* in [`SKILL.md`](SKILL.md) says.** Nothing else changes: this command still does not merge, and **the change still is
not shipped** — the version moved in a branch, and what ships it is the merge. Report what it is waiting
for, exactly as without the flag.

**If a note check goes red on the pull request this opens, do not write a note to silence it.** A release
commit has no pending notes because they became the changelog, and a check that reads that as a missing
note is asking the wrong question — [`context/release.md`](../../../context/release.md) says what to do
about it. Report it and leave it; a placeholder note written to get past a gate is the one thing that file
forbids outright.
