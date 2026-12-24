# /feature-close — the items that still need a person

Read this from *Go through the plan's open questions* in [`SKILL.md`](SKILL.md), and only where an item
there still needs a person.

**Run what you can before you ask.** Browser device emulation, keyboard and focus, contrast, the
accessibility tree, a PDF rendered to images, a read of new wording, an eval it has keys for: run
each with what [`context/verify.md`](../../../context/verify.md) names, and write the result into the item
as **answered**, with what emulation could not prove. Where it names nothing, the item stays an owner check.
**A wrong result stops the retirement**: set its phase back to `blocked`, the reason in its Note, write
nothing past this step in [`SKILL.md`](SKILL.md), and name `/feature-implement`. Under `--dropped`, set it back and go on.

**Every item that still needs a person gets one of three:**

- **answered** → write the answer into the item, in the plan, in place.
- **filed** → a box on **one owner-check issue for this feature**, wherever this project already files
  bugs, carrying this project's own labels, each box saying what to look at and who it waits on.
  **One issue per feature, never one per item.** **Never the backlog label**, and not written up as a
  defect — it is a check nobody has run, not a thing known to be wrong. **It is filed as what it is, and
  not as a bug.** **The person who does the checks is what closes it**, once every box is ticked or waived,
  and the workflow neither ranks it nor acts on it.
- **waived** → the user says in this turn that it does not matter. Mark the item waived and move on.

**The user picks, item by item, and silence is not a waiver.** Use your runtime's question mechanism if it
has one. **Where this project files bugs nowhere, there are two ends rather than three** — say so, and the
item is answered or waived. Do not invent a store for it, and do not hold up the retirement over it.

**This runs before the writes in `SKILL.md`** because its result is what the `history.md` row's Why and the archived
document both carry. Nothing afterwards would have anything to amend.

**This adds no status and no fourth phase state.** An owner check is not a phase's and does not gate one:
a phase whose scope landed and whose gates passed is `done` whether or not a person has since looked at
what it produced, and the feature's Outcome stays `shipped` for the same reason.
