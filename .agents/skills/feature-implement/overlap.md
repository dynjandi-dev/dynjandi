# /feature-implement — two phases touched the same path

Read this from *When two phases touched the same path* in [`parallel.md`](parallel.md), and only where a
later phase's diff shares a path with one this round has already landed. A round whose diffs are disjoint
never reads it.

The round was formed on a prediction; the diffs are the fact. Where a later phase's diff shares a path with
one this round has already landed:

- **The earlier phase stands.** It is already a commit.
- **The later phase's work is thrown away.** Nothing is cherry-picked from it, and the two versions are
  never merged — nothing here has the standing to decide which of two coders' versions of a file wins.
  Name the discarded tip in the report; its range is readable until git collects it.
- **Its Note stops naming its tree.** A Note that names one means *land that tree* — step 4 — and this is
  the one tree whose work must not be landed. It is kept, and it is named in the report instead.
- **Run that phase again, one at a time, on the combined tree**, from step 7, with its row still
  `in progress` and its Note saying so. It can happen at most once per phase per round: the re-run is
  alone, so there is nothing left for it to overlap with.
- **Say it in the report** — the path, the phase that kept it, and the phase that ran again.
