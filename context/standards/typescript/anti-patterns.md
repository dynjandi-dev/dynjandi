# TypeScript Anti-Patterns

## Type Assertions

```ts
// BAD — silences the compiler without verification
const user = JSON.parse(raw) as User;

// GOOD — validate before using
const user = userSchema.parse(JSON.parse(raw));
```

## `@ts-ignore` Without Explanation

```ts
// BAD
// @ts-ignore
doSomethingWeird(value);

// ACCEPTABLE — only when necessary, always with context
// @ts-expect-error — third-party type definition is wrong, see github.com/foo/bar/issues/123
doSomethingWeird(value);
```

## Non-null Assertions Without Verification

```ts
// BAD — crashes at runtime if undefined
const name = user!.profile!.name;

// GOOD
const name = user?.profile?.name ?? "Anonymous";
```

## `object` or `{}` as a Type

```ts
// BAD — accepts almost anything
function format(value: object): string { ... }
function format(value: {}): string { ... }

// GOOD — be explicit
function format(value: Record<string, string>): string { ... }
```

## See Also

- [`rules.md`](rules.md) — the positive rules these anti-patterns violate
- [`validation.md`](validation.md) — runtime validation for `unknown` data
- [`error-handling.md`](error-handling.md) — async, throwing, and preserving error context
