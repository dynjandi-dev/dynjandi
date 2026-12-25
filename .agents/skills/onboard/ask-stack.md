# /onboard — Step 8, the stack

Read this from step 8 of [`SKILL.md`](SKILL.md), and only where step 8 is reached: after step 7, never ahead
of it. Every rule in `SKILL.md` holds here, *An answer already written is not re-asked* among them.

What each section takes is in [`context/stack.notes.md`](../../../context/stack.notes.md), including the
rule that a generated changelog is an output rather than a documentation surface. Start from what Step 1
routed here, show it back as a draft, and ask only for the gaps:

- What does this project do, in a paragraph — and anything about its history that explains its shape.
- Runtime, package manager, database, storage, hosting.
- **Who uses it**, for the *Audience* section. Ask whether everyone who uses what this project puts in
  front of a person is known by name and needs nothing past the floor, and paste *public* or *private*
  from the notes. Say what it changes: how far the accessibility row reaches, and nothing else. Never
  infer *private* from a repository being private. A private repository can ship a public site.
- The directories that matter, one line each.
- **The conventions that would not be guessed** — what breaks in this runtime, what is deliberately kept
  separate, where local secrets live, what must never be run against production. This section is the one
  that earns its keep; the rest is discoverable. Inherited prose is usually strongest here and weakest at
  describing layout, which drifts.

Then fill in the **Documentation** section, which is the one every later plan reads:

1. **Sweep the repository.** The root `README`, a `README` in every package, `docs/`, a docs site or
   landing page built from this repo, an API reference or OpenAPI document, a changelog, a `man` page or
   `--help` text that lives in the code, a comment that is the only description of a file format.
2. **Ask what is published elsewhere** — a wiki, a hosted docs site built from another repository, a
   support centre, a public API reference. Nothing in the tree can reveal those, and they are the surfaces
   that rot longest without anyone noticing.
3. **Ask which of them are actually maintained.** A directory nobody has touched in two years is worth
   recording as exactly that; a plan can then say so instead of proposing an update to a dead file.
4. **Write "none" if there is none.** An empty section reads as "nobody checked", and `/feature-plan`
   cannot tell those apart — it sweeps the tree itself when the section is empty, which finds files but
   never finds the docs site nobody mentioned.

Say what this is for: every plan's §7 starts from this list, and whatever a feature makes untrue there is
fixed by the phase that makes it untrue.

Point out that anything else added under `context/` should be indexed in `stack.md`, not in
`context/README.md`, which is tool-owned and replaced on update.
