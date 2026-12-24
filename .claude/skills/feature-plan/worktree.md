# /feature-plan — where work lands in a worktree per feature

Read this from step 8 of [`SKILL.md`](SKILL.md), and only where [`context/git.md`](../../../context/git.md)
answers *a worktree per feature*.

## The plan lands before the tree

**Under [`git.md`](../../../context/git.md)'s worktree answer that ordering is load-bearing.** A worktree
branches from a ref, and it carries only what that ref already holds — so the plan has to be committed, and
pushed if the configured source ref is a remote one, **before the worktree exists.** Plan first, land it on
the default branch, then create the tree. A worktree made too early gets an entry whose **Doc** points at
nothing, and `check` inside that tree is red from its first run.

This is the one place the ordering is not obvious: everywhere else in this workflow a document and the work
it describes land together, and here the document has to land *first*, in a different tree from the one that
will use it.

Then go on to step 9 of [`SKILL.md`](SKILL.md).
