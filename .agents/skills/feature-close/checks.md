# /feature-close — a check for each kind that kept going wrong

Read this from *What kept going wrong* in [`SKILL.md`](SKILL.md), and only where a kind repeated.

**Propose one check per repeated kind, on the first rung that would have caught it**, and name the
`Loopback:` lines it would have caught. A type, a lint rule or a test remembers the mistake without anybody
reading a file; a line of prose only works if the next agent reads it, and believes it over what it reads
next. So the rungs are tried in this order, strongest first:

1. **An API or type change** that makes the mistake impossible to write, or a type that rejects it.
2. **A lint rule**, a custom one where this project's linter allows it.
3. **A test, or a command in [`context/verify.md`](../../../context/verify.md)** that fails on the mistake.
4. **A line of prose**, only where none of the three could catch it, **saying why each could not.** A prose
   proposal without that reason is not made.

**Offer one rung, not a menu.** Offered every rung, the cheapest is picked each time, and the cheapest is
prose.

**Rungs 1 to 3 are filed, not made.** One issue per accepted check, wherever this project already files
bugs (*A bug goes wherever this project already files bugs* in
[`context/gates.md`](../../../context/gates.md)), carrying this project's own labels: the kind, the check,
and the `Loopback:` lines it would have caught. **Never the backlog label.** This command runs no coder and
no gate, so code it wrote would land unreviewed in the commit that retires the feature, and a `verify.md`
command is written only after it has been run. **Where this project files bugs nowhere**, say so, and name
the check in the report unfiled. Do not invent a store, and do not fall back to prose.

**Rung 4 is written, where the user accepts it**, as one imperative line that rides the change `SKILL.md`
commits:

- **`context/stack.md`'s *Conventions*** by default: the project's own, read by every coder and review.
- **A file under `context/standards/`** where the rule is its subject. Say that one edited standard makes
  the whole tree the project's, and `update` stops refreshing it.

**Never a skill, agent or other file this tool installs**, on any rung: `update` calls an edited one a
conflict. A mistake in a step of the workflow itself is named in the report, and nothing is filed or
written.

**The user picks, proposal by proposal: filed or written** (as proposed or reworded) **or declined**,
through your runtime's question mechanism if it has one; silence is not a yes. Report each: its kind, its
rung, and where it went, a filed one by its reference.
