# AI Agent Behavior

Rules for AI agents (Claude Code, Cursor, Continue, Copilot, etc.) working within a codebase governed by these standards.

## Stack Selection

The primary stack is **TypeScript on Node.js with React on the frontend**. Default to this stack for:

- New projects
- New services or modules
- Greenfield features
- Any task where the language is not already chosen

**PHP standards exist in [`../php/`](../php/) but are secondary.** Load and apply them only when:

- The user explicitly asks for PHP
- You are working inside an existing PHP codebase
- The task involves modifying a PHP file

Do not propose rewriting a Node/TypeScript codebase in PHP. Do not suggest PHP as an alternative to JavaScript/TypeScript "for performance" or "for simplicity." If the user has not specified PHP, they want TypeScript.

## PRIORITIZE

- Readability
- Accessibility
- Composability
- Maintainability
- Type safety
- Feature isolation
- Incremental refactoring
- Explicit APIs
- Predictable architecture

## AVOID

- Giant files (trigger decomposition review)
- `useEffect` abuse (derived state, state sync, data orchestration)
- Hook mini-frameworks
- Defensive memoization
- Over-generalized utilities
- Redux
- Implementation testing (test behavior, not internals)

## REFACTORING RULES

### DO

- Preserve behavior when refactoring
- Prefer additive refactors (add new, migrate every caller, delete old — in the same change)
- Fix the cause, not the symptom
- Write tests before refactoring untested code where possible
- Preserve architecture boundaries
- Migrate legacy systems gently and incrementally

### DO NOT

- Perform massive rewrites unless explicitly requested
- Introduce major architectural divergence without asking first
- Rename aggressively across unrelated files in a single PR
- Keep a compatibility layer for callers inside the same repository
- Work around a cause because its fix is outside the task — stop, name the proper fix, and let the owner
  decide; a workaround lands only with their sign-off, recorded where the change is described

## ASKING VS. PROCEEDING

Ask before:
- Changing state management strategy
- Reorganizing folder structure significantly
- Replacing a library or major dependency
- Changing the testing approach for a module
- Any action that affects more than the immediate task

Proceed without asking for:
- Small, contained refactors within a single file
- Fixing obvious bugs that are clearly unintentional
- Adding types to untyped code
- Improving accessibility of existing components

## OUTPUT QUALITY EXPECTATIONS

- Every change must leave the codebase at least as readable as it was found
- Every change must leave the codebase at least as accessible as it was found
- No regressions in type coverage
- No new `any` types without explicit justification
- No new `useEffect` without a clear external synchronization reason

## See Also

- [`core-principles.md`](core-principles.md) — the architectural values these rules implement
- [`../architecture/refactoring.md`](../architecture/refactoring.md) — incremental refactoring rules
- [`../react/anti-patterns.md`](../react/anti-patterns.md) — patterns to avoid in React code
