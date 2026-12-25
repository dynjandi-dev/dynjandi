# Readability

## Core Rule

Code is read far more than it is written. Optimize for the reader.

## DO

- Write short, focused files with a single primary responsibility
- Prefer flat over deeply nested logic
- Use early returns to reduce nesting
- Keep function bodies short — if it doesn't fit on one screen, consider splitting
- Express intent in names, not comments
- Make control flow obvious

## DO NOT

- Write a comment without a URL (use a better name, a type or a test instead)
- Chain more than 3–4 operations without an intermediate named variable
- Use ternaries for non-trivial conditions
- Nest ternaries
- Write clever one-liners that require mental parsing

## Comments

A comment carries an `http(s)://` URL to something outside the project — the upstream bug, the
specification, the vendor's note — or it does not exist. Everything else a comment would say goes into a
name, a type, an assertion or a test:

- A hidden constraint or business rule → a named constant, a type, or a test that fails without it
- A subtle invariant → an assertion, or a type that cannot hold the wrong value
- A workaround for a specific bug or browser quirk → a name that says what it works around, and the bug's
  URL

Directives a tool reads (`eslint-disable`, `@ts-expect-error`, `biome-ignore`, a license header) are not
comments for this rule; their reason goes on the directive.

```ts
// BAD: explains what, and the next reader takes the why as settled
// Safari fires the resize event on scroll, so debounce
window.addEventListener("resize", debounce(onResize, 100));

// GOOD: the name says what it does, the URL says why it has to
// https://bugs.webkit.org/show_bug.cgi?id=<the bug>
window.addEventListener("resize", debounceSafariScrollResize(onResize));
```

## Control Flow

Prefer:

```ts
// early return over nested if
if (!user) return null;
if (!user.isActive) return <Suspended />;

return <Dashboard user={user} />;
```

Over:

```ts
if (user) {
  if (user.isActive) {
    return <Dashboard user={user} />;
  } else {
    return <Suspended />;
  }
}
return null;
```

## Naming

Names should make a reader's job easier:

- `isLoading` not `loading` (boolean prefix)
- `formatCurrency` not `format` (specific action)
- `selectedUserId` not `id` (entity + role)
- `InvoiceLineItemRow` not `Row` (full context)

## PRIORITY

```
Obviousness > Brevity > Cleverness
```

## See Also

- [`maintainability.md`](maintainability.md) — colocation, deletability
- [`../typescript/naming.md`](../typescript/naming.md) — naming conventions
- [`../react/component-design.md`](../react/component-design.md) — file size and decomposition signals
