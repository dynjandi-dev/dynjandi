---
name: vision
description: "Write or revise context/vision.md, the owner's statement of what this project is, who it is for, what it is not, and the concrete things they like and dislike, each entry marked settled or exploring. It interviews the owner one question at a time, drafts, writes on approval, and has a context that did not write the draft state the goals back. Explicit invocation only — run this when the user types /vision. Do NOT match on 'what is this project', 'describe the product', 'set up the project', or a request to plan, build or document a feature."
disable-model-invocation: true
model: opus
effort: high
hooks:
  PreToolUse:
    - matcher: "Edit|Write|NotebookEdit"
      hooks:
        - type: command
          command: 'sh "${CLAUDE_PROJECT_DIR}/.claude/hooks/skill-write-guard.sh" vision context'
  UserPromptExpansion:
    - hooks:
        - type: command
          command: 'sh "${CLAUDE_PROJECT_DIR}/.claude/hooks/skill-write-guard.sh" vision context'
---

# /vision

The owner's intent for the product as a whole, in one short file: `context/vision.md`. Plans are written
against it, and a question it leaves open stays open rather than being decided inside a plan.

**The owner owns it, and the agent writes it down.** Nobody is asked to write a vision unaided. You ask one
question at a time, draft from the answers, and change the draft until the owner says it is theirs.

**Nothing requires it.** A project with no `context/vision.md` has no vision on record, and every command
that reads one says so in a line and carries on. **Re-runnable**: run it again when the owner's intent
changes, not when the tool does.

## The file

Four `##` sections, in this order. Each holds `###` entries, one claim each, a few lines at most.

| Section | Holds |
|---|---|
| *What it is* | what the project does, in the owner's words |
| *Who it is for* | the people it serves, and the ones it does not set out to |
| *What it is not* | what it will not become, even when asked |
| *Good and bad* | concrete things the owner likes and dislikes: a product, a screen, a behaviour, a sentence. Never an adjective alone |

**Every `###` entry heading ends in exactly one marker, `settled` or `exploring`**, the way a backlog entry
carries its own:

```markdown
### Runs offline after the first sync — `settled`
```

- **`settled`**: plans must not contradict it, and checks may enforce it.
- **`exploring`**: still open. A fork that falls inside it is answered by looking (`/prototype`, where the
  fork is something one can look at), not by a decision written into a plan.

**An entry is `exploring` unless the owner says it is settled.** Never mark one `settled` on your own reading
of an answer. `check` reports a `###` heading in this file with no marker, an unknown one, or two.

No other headings, no status line and no date. The file says what is intended, not what is built.

## 1. Read what is there

Read `context/vision.md` if it exists, [`context/stack.md`](../../../context/stack.md), and the repository's
own README. **On a first run**, they are where the questions start: say what you already understand, in two
or three lines, and ask about what they leave out. **On a re-run**, show the entries as they stand and ask
what changed. Leave the rest alone.

## 2. Interview, one question at a time

Ask one question, wait for the answer, then ask the next. Use your runtime's question mechanism if it has
one, or a plain numbered question if it does not. Never send a list of questions to fill in.

- **Ask for examples, not adjectives.** *Fast*, *simple* and *clean* are not answers. Ask which product does
  it well, which screen they would copy, which behaviour annoys them, and write the example down.
- **Ask what it is not.** The refusals are what keep a plan from quietly growing the project into something
  else.
- **Ask, for each entry, whether it is settled.** Settled means a plan that contradicts it is wrong. Where
  the owner hesitates, it is `exploring`.
- **Stop when each section has what the owner wants in it.** A short vision is the point. A section the
  owner has nothing for yet keeps one `exploring` entry that says what is still open, or is left out.

## 3. Draft, show it, write on approval

Draft the file in the shape above, in the owner's words where they gave words. Show the whole draft, and
**write nothing until the owner approves it.** Change it as often as they push back. Then write
`context/vision.md`.

## 4. The read-back

The writer of a document reads into it what they meant. So the goals are stated back by **a context that
did not write the draft**: the one [`context/executors.md`](../../../context/executors.md)'s *Plan review*
names. Delegate to it if your runtime provides one, briefed with the file's path and nothing else: not the
interview, not this skill. Ask it to say, in its own words and in a few lines each, what the project is,
who it is for, what it refuses, what it aims at, and which of that is settled.

Where *Plan review* names none, or there is no such section, or your runtime has no subagent, write the
restatement yourself from the file alone, and say that it is not independent.

Show the owner the restatement beside the file. **Where the two differ, the document is what changes**, never
the restatement: ask the owner what they meant, and edit the entry until a reader would take it the way
they mean it. Run the read-back again after an edit that changed what an entry says.

**Moving an entry between `settled` and `exploring` is the owner's call**, and the read-back runs again
after one.

## 5. Report and stop

Name the file, the entries in it with their markers, and what the read-back changed. **Do not commit.** The
owner reviews the file and commits it.

Then say what reads it: `/feature-plan` holds a plan to the settled entries, `/roadmap` checks a new idea
against them, and `/prototype` aims at *Good and bad*.

## Rules

- **Never write outside `context/`**, and inside it only `context/vision.md`. Where the host runs skill
  hooks, a hook refuses any other write in the repository until another command is typed.
- **The owner's words, not yours.** An entry you could have written without the interview is a guess.
- **Never settle on the owner's behalf.**
