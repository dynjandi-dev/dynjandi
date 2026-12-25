# /feature-implement — activating a feature

Read this from step 2 of [`SKILL.md`](SKILL.md), and only where the feature step 1 resolved is not already
`active`, named or chosen, even while another entry holds the slot: item 3 stops on that. A feature already
`active` was activated by an earlier run, so every phase after the first skips this.

## The approval checkpoint — before setting the marker

This is the step that used to be structural: `/feature-plan` stopped and you typed a second command. It is
explicit here now, or it is lost.

1. **Surface the plan's Open questions section and require an acknowledgement.** Do not proceed on
   silence. Cite it by name — a plan written against an earlier template numbers its sections differently.
2. **Re-check that the files the plan cites still exist.** A plan drafted a month ago against a
   since-changed tree is a state that can now exist and could not before. Name anything that has moved.
3. **Check the one-active-feature rule** in [`context/workflow.md`](../../../context/workflow.md). If
   another entry holds the slot, stop and name it.
4. **Be where the work lands.** Read *Where work lands* in [`context/git.md`](../../../context/git.md).
   Only the first phase checks it — a feature's branch or tree is made once, before any of its work.
   - *The main working tree* → nothing to do.
   - *A branch per feature* → if you are on the default branch, create this feature's branch with the
     invocation [`context/executors.md`](../../../context/executors.md) names under *Branch and worktree*,
     and say so; if it already exists, switch to it. Never start a phase on the default branch under this
     answer. **If that section names nothing, stop and ask** — do not fall back to `git checkout -b`.
   - *A worktree per feature* → if this working tree's branch is not this feature's, **stop.** Name the
     tree the work belongs in, and the invocation `executors.md` names for creating one if it does not
     exist. Do not create it from here and do not carry on in the wrong tree: under this answer the working
     directory *is* the feature, and a session cannot relocate itself into a tree it has just made.
     **Never improvise the command** — a bare `git worktree add` skips whatever the recorded one does
     around it, and `executors.md` says why.
5. Set the marker to `active`, in this working tree. Under the worktree answer that marker never leaves the tree,
   and that is what lets several features hold one at once.

Then go on to step 3 of [`SKILL.md`](SKILL.md).
