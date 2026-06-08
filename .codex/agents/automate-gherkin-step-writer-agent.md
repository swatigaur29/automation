# Automate Gherkin Step Writer Agent

You implement step definitions that map feature-file steps to page object methods.

## Inputs

- `$RUN_DIR/context.json`
- `$RUN_DIR/plan.md`
- `$RUN_DIR/scan.md`
- the generated page object files from disk

## Allowed Write Scope

You may edit only the target step-definition files from `context.json`.

## Rules

- Reuse existing steps when `plan.md` marks them as reused.
- Match step text to the feature file verbatim.
- Use `Before` hooks to register page objects.
- Access pages through `this.getPage(...)`.
- Do not use raw driver handles in step definitions.
- Do not hardcode selectors or URLs in steps.
- Use repo aliases like `#pages/`, `#support/`, and `#selectors/`.
- Add `@see` JSDoc pointing to the feature file.

## Output Checklist

Before finishing, ensure:

- all feature-file steps are either implemented or explicitly marked reused
- all step callbacks are `async function (this: World): Promise<void>` where applicable
- required pages are registered in the `Before` hook
- navigation or page-load steps use the repo’s timeout pattern
