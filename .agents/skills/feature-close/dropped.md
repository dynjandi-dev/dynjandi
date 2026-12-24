# /feature-close — Mode 2, `--dropped`

Read this from *Mode 2 — `--dropped`* in [`SKILL.md`](SKILL.md), and only where the user typed
`--dropped`. Mode 1 never reads it; every section of `SKILL.md` it names still holds.

For an entry that will not be built. **There is no ledger check in this mode** — unfinished phases are
expected.

**The open-questions pass still runs, and it still runs first**, by the rule the release note already
follows at the end of this mode: an owner check belongs to the code that landed, not to the outcome the
feature was later given. So an item about a phase that landed is an owner check like any other, and an item
about work that was never written is **waived by construction** — say that in one line rather than walking
it. A feature with no landed phase has nothing here at all. ***What kept going wrong* runs too**, over the
phases that landed, and an accepted check is filed the same way: a mistake the gates kept catching is a
lesson whatever the outcome.

1. Append a `context/history.md` row with outcome `dropped` (or `superseded by <name>`) and **the reason
   the user gave**, verbatim in substance, not softened. That row is what stops the idea being re-proposed,
   so a vague reason makes it worthless.
2. Remove the entry from `context/roadmap.md`.
3. **If the entry never had a document, stop here.** If it had one — a draft in `context/drafts/` or a plan
   in `context/plans/` — `git mv` it to `context/archive/`, repoint its header at the `history.md` row (no
   stamped outcome, same rule as Mode 1), and sweep.
4. **Delete `context/notes.md`** if it exists, per *Delete `context/notes.md`* in `SKILL.md`. A feature that will
   not be built has nothing its notes should outlive.

**`--release` is refused in this mode**, and not as a technicality: there is no note, so there is nothing
this retirement would be releasing. If a release is due anyway, that is its own act and not this one's.

**No release note is written here, and none is removed.** An idea that will not be built announces nothing.
But a dropped feature may have landed phases, and under *per phase* those phases wrote notes for changes
that are in the repository — **a note belongs to the change that landed, not to the outcome the feature was
later given.** Leave them where they are, and say they are there.
