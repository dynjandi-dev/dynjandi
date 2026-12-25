# /onboard — Step 7, the verification commands

Read this from step 7 of [`SKILL.md`](SKILL.md), and only where step 7 is reached: after step 6, never ahead
of it. Every rule in `SKILL.md` holds here, *An answer already written is not re-asked* among them.

What each section of the file takes is in [`context/verify.notes.md`](../../../context/verify.notes.md).

1. **Propose candidates.** Take the command claims Step 1 adopted, then read `package.json` scripts, or the
   stack's equivalent — `Makefile`, `composer.json`, `pyproject.toml`, `Cargo.toml`, the CI workflow. The
   CI config is the best source available: it lists commands that demonstrably run in a clean checkout. A
   command the old file named and CI does not is worth asking about — one of the two is stale.
   **A script that writes is not a candidate.** Anything that moves a version, records a release note,
   tags, publishes or deploys belongs to [`context/release.md`](../../../context/release.md), and Gate 1
   never runs it. Do not propose one, and **do not run one to find out what it does** — step 4 runs every
   candidate, so a wrong candidate here bumps versions or publishes rather than failing politely. A
   *check* that a release note exists is a real check and still not this file's: it belongs on the pull
   request, because Gate 1 runs per phase and would flag every docs-only change.
2. **Show the candidates and ask** which belong in Lint, Typecheck, Build and Test, and whether anything is
   missing. Ask about prerequisites too — a package manager version, an install step, a service that must
   be up. **Whatever has to be *run* to make a clean checkout pass goes in *Prepare a fresh tree***, not
   into the preamble: `/feature-implement` runs that section when it prepares a tree for a phase, and
   without it runs one phase at a time.
3. **Ask what else this project runs to prove a change is good.** The four headings are the ones every
   project has, not the whole of what one checks — an end-to-end run, an accessibility suite, a size
   budget, a coverage floor, a visual snapshot, a dependency audit. **Ask specifically about the end-to-end
   one wherever this project has a user interface**, because it is the check most often configured, run in
   one pipeline, and never written down anywhere a per-task gate can see it. A project with such a check
   and nowhere to record it is a project where Gate 1 reports green for a change that broke it.
   **Then sort each one by whether Gate 1 can afford it.** Gate 1 runs on every phase, so anything measured
   in minutes, or needing a browser, a running server, a built artifact or a deploy, goes under **Not run
   by Gate 1**. Anything faster goes in whichever of the four it belongs to — a lint rule that reads markup
   is Lint, an assertion inside the test run is Test — or under **a heading of its own**, above *Not run by
   Gate 1*, where it fits none of them. Gate 1 runs every section above that one.
   **Then ask of everything still bound for a gate section whether a change is what makes it fail.** A
   dependency audit is cheap enough for any gate and still belongs under *Not run by Gate 1*: it turns red
   when an advisory is published against a lockfile nobody touched, and a phase gate cannot tell that from
   a defect the phase introduced. Ask before sorting one there — a project that holds the check clean as a
   standing invariant has decided the opposite, and for that project a red one is this change's problem.
   **Then offer one candidate of your own, and only this one: a check that no test in the suite is
   skipped, focused or expected to fail.** A runner reports a skipped test as a pass and a focused one
   silences every test beside it, so the Test section can exit 0 while the suite asserts almost nothing,
   and nothing else you write here would notice. It is cheap and the change is what makes it fail, so it
   belongs above *Not run by Gate 1* — inside Test where this project's runner or its lint rules can
   assert it, otherwise under a heading of its own. **Offer it; do not assume it.** A project that marks
   work in progress with a skip has chosen something this check forbids, and declining is an answer. If it
   is taken, the command is whatever this project already has or a short one written for it, and like every
   other it is run in step 4 before it is written down.
4. **Run every candidate bound for a gate section.** Actually run it, from the repo root. One sorted
   under *Not run by Gate 1* is not run here — this command has no Docker, no deploy target and no
   reason to spend minutes driving a browser — and step 6 says what is recorded in its place.
5. **Write only the commands that exited 0.** For each one that failed, show the output and ask: fix it,
   replace it, or leave that section empty. **Never write a command that has not passed** — an inherited
   one least of all, since it is the likeliest to have rotted. An empty section is skipped by Gate 1 and
   says so; a wrong command fails a gate on every task until someone notices.
6. Put anything that needs Docker, a cloud account or a deploy target under **Not run by Gate 1**, along
   with whatever step 3 sorted there, so nobody promotes it into a gate section by mistake. **Name what
   does run each one** — the pipeline, the deploy, a person before a release. That section is the record of
   a check this project has and this gate does not run; without the name it reads as a check nobody runs,
   which is a different and much worse fact.

7. **Verify *Prepare a fresh tree* in a tree that is actually fresh.** Step 4 does not run it — it is below
   the Gate 1 line, and it is an answer about a checkout nobody has lived in, which this one is not. Clone
   the repository into a temporary directory instead: `git clone --no-hardlinks . <tmp>`. **That is not a
   worktree**, and it is not the invocation [`context/executors.md`](../../../context/executors.md) names;
   nothing here makes one of those. Run the candidates there, in order, and then **check the tree is still
   clean** — `git -C <tmp> status --porcelain` must print nothing. **A dirty tree is a wrong answer, not
   something to work around:** name what it changed and fix the answer — the install form that reads the
   lockfile instead of rewriting it, or a `.gitignore` entry for a file a step generates. Remove the
   directory afterwards. Where this repository has no commit yet there is nothing to clone, so say the
   section was written unverified and name what you would have run.

8. **Then put the phase trees out of Gate 1's way, and prove they are.** `/feature-implement` runs a round
   of phases in detached checkouts under `.phase-trees/` **inside this working tree**, so every command
   above has to pass over that directory — or phase *k*'s gate lints the other phases' half-written work,
   runs their copies of the suite, and in at least one real configuration *writes* to them.
   - **Write `.phase-trees/` into this project's `.gitignore`** at the repository root. The entry is where
     most tools take their ignore list from, and it is also what keeps these checkouts out of `git status` and
     out of `git add -A`.
   - **Then prove it, because honouring that file is a per-tool setting and not every tool does.** Plant
     two files under `.phase-trees/probe/`: one the lint command must reject, and one test that must fail.
     Run every command bound for a gate section. **None of them may see either file.**
   - **Where one does, fix that tool's own configuration** — whichever it has: a setting that reads the
     ignore file, a file list, a test exclude — then run it again. **Say which tool and which setting**;
     that edit is this project's, not this workflow's.
   - **Where it cannot be fixed, set the cap to 1** in *Coder* in
     [`context/executors.md`](../../../context/executors.md), with the reason beside it. That is the
     recorded way to say one phase at a time, and it is an answer rather than a gap.
   - **Remove the planted files**, and report what the proof found either way.

Explain what you are doing: this turns `verify.md` from someone's guess into something verified at install
time, which is the one moment it is cheap to catch.
