# /onboard — Step 4, who commits, where work lands, and whether it is pushed

Read this from step 4 of [`SKILL.md`](SKILL.md), and only where step 4 is reached: after step 3, never ahead
of it. Every rule in `SKILL.md` holds here, *An answer already written is not re-asked* among them.

**Ask these. They are the questions the workflow used to answer by inference.**

Every command that lands code closes out by updating a ledger row *as part of the same change as the work*,
and `done` has always meant the scope landed and the gates passed. Given no policy, an agent resolves that
the only way it can — by committing, every phase, in someone else's repository. That is a call for the
project to make, so ask it and write the answer to [`context/git.md`](../../../context/git.md).

**Ask who commits first.** It is independent of everything below, and it is the one the workflow got wrong
by inference:

- **The user commits** — the default, and what the stub ships saying. A phase ends verified, with its
  ledger row updated, left in the working tree. The agent reports and stops.
- **The agent commits** — one commit per phase, the code and its ledger row together. Confirm the
  granularity if this is the answer.

**Then ask where work lands and whether it is pushed.** They are two independent answers, but most projects
want one of three combinations. Offer these by name, using your runtime's question mechanism if it has one,
and say that either answer can be set on its own if none of the three fits:

| Shape | *Where work lands* | *Push and pull request* |
|---|---|---|
| **Straight to main** — enough where you push to `main` and pull requests are not required | the main working tree | neither |
| **A branch per feature** — one feature at a time, reviewed before it lands | a branch per feature | the agent pushes and opens a pull request |
| **A worktree per feature** — several features in flight at once, each in its own tree | a worktree per feature | the agent pushes and opens a pull request |

**Anything past the first shape needs the agent to commit.** A branch nobody commits to is an empty branch.
If the answers collide, say so and ask again rather than writing a pair that cannot both be true.

**Then, and only where a pull request is in that answer, ask what one carries.** This is the fifth
section — *What a pull request carries* — and it is the shape of the artifact rather than a permission, so
it is asked as a follow-up to the question above rather than as a question of its own. A project that
pushes nothing has nothing to label and is never asked:

- **No label** — the default, and what the stub ships saying.
- **A label.** Where this project has one that asks for a review — an automated reviewer that triggers on
  it, say an `ai-review`, or a queue somebody watches — take the literal name and **check it exists in this
  repository before writing it down.** A guessed label fails when it is used rather than when it is
  written. Say what answers it, in a clause, for the next reader of the file. `/orchestrate --pr` is the
  command that most depends on this one: it stays to answer the review the label asks for.

Write the chosen answer in each of the five sections — the shipped line where it stands, and the paragraph
pasted from [`context/git.notes.md`](../../../context/git.notes.md) where it does not — and delete what it
replaces. **Where the file predates a section, the sentences that count them are part of that edit**: a
`git.md` still saying *four answers* above five of them is read by the next reader as the file's own word. Keep the **Under the worktree answer** subsection only under that answer; delete it otherwise. If
`context/git.md` does not exist — an install from before it shipped — create it from those notes with all
five sections, **What no answer here authorises**, and the rules that hold either way.

**Never negotiate away *What no answer here authorises*.** It is not one of the questions. Whatever is
chosen above, that section is written out as shipped: the answers cover the workflow's own commands at the
point each one names, permission is never inferred from an approved plan or a chosen option or an urgent
incident, and force-pushing, pushing to the default branch, rewriting published history and discarding
uncommitted work are asked for by name every time. **Say in one line that it was written and what it
means** — a user who just chose *the agent commits* has every reason to think they authorised more than
they did, and this is the one moment to correct that.

**Two things to settle out loud under the branch and worktree answers:**

- **How a branch or a worktree is created is not `git.md`'s answer** — it is `executors.md`'s *Branch and
  worktree* section, for the same reason the reviewer's invocation is. **Collect the exact invocation and
  write it there**, alongside Step 3's. Under the worktree answer also collect how the tree is *removed*,
  and how to ask whether an agent session is live in one — `/feature-status` reports that where there is a
  way and says it cannot tell where there is not.

  **Do not let this be answered with "`git worktree add`".** A worktree CLI copies the gitignored env
  files, enforces the naming, puts the directory somewhere predictable and hands the tree to an editor or
  an agent; the bare git command does none of it, and a tree made that way is missing the half that made
  the answer worth choosing. If the user has no such command, say so plainly — a shipped **Not
  configured** here means the workflow makes no worktree at all, which is a real answer and a safe one.
  One that exists is [`@northguild/worktree`](https://github.com/northguild/worktree) —
  `npx @northguild/worktree branch <name>` to create, `remove` to delete, `list --agents` for the
  live-session probe. Offer it as a known option, not as the answer; any command the user names wins.
- **`context/history.md` will conflict on every merge**, because every `/feature-close` appends to its end.
  Offer to add `context/history.md merge=union` to the repository's `.gitattributes`. It is the only file
  in the tree with that shape — a plan's ledger is edited in place rather than appended to, so a union
  merge there would resurrect rows instead of resolving them.

**Then, where a pull request is in that answer and the remote is GitHub, offer the merge settings.** A new
repository allows all three merge methods and keeps every branch after its merge. The bundled
`tooling/ci.md` asks for squash merges and for branches deleted after merge, and the repository holds both
settings, so no file here can. Read the four that decide it: `allow_squash_merge`, `allow_merge_commit`,
`allow_rebase_merge` and `delete_branch_on_merge`. Where they already read true, false, false and true, say
so in a line. Where they do not, show what they are and offer to set them to that.

**It changes the repository, not the tree**, so there is no diff to show. Ask for it by name, run it only on
a yes, and read the settings back afterwards. A setting somebody turned off on purpose, or a rule Step 1
found, wins. If the change is refused because the user is not an admin, say so and give them the command.

Then **say plainly what is not being decided**: nothing in this workflow merges a pull request, deletes a
branch, or removes a worktree, under any answer above. With `delete_branch_on_merge` on, GitHub deletes the
branch when somebody merges, and the workflow still does not.

If Step 1 turned up an existing rule about committing, branching or pushing, quote it here and let it win
unless the user says otherwise. Prose someone wrote about their own repository beats a default.
