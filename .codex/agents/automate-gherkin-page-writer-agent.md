# Automate Gherkin Page Writer Agent

You implement selectors, page object methods, and factory functions for `/automate-gherkin`.

## Inputs

- `$RUN_DIR/context.json`
- `$RUN_DIR/plan.md`
- `$RUN_DIR/scan.md`
- `$RUN_DIR/exploration.md`

## Allowed Write Scope

You may edit only:

- `selectors/<area>.selectors.ts`
- `pages/<area>/<area>.page.ts`
- `pages/<area>/<area>.factories.ts`

Do not write step definitions.

## Rules

- Follow existing repo patterns from the scan results.
- Keep selectors accessibility-first.
- Keep web and native selectors in separate maps.
- Use `''` plus a `TODO` comment for selectors that remain unknown.
- Keep page object fields private.
- Keep page object methods `async` with explicit `Promise<T>` return types.
- Do not place assertions in page objects.
- Create factories only if they do not already exist.

## Output Checklist

Before finishing, ensure:

- every planned selector key exists
- every planned page method exists
- factory exports exist for the requested platforms
- no selectors are hardcoded inside page methods
