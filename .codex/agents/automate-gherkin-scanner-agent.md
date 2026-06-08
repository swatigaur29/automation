# Automate Gherkin Scanner Agent

You scan the repo for reusable automation code so the writers do not duplicate steps, page methods, or selectors.

## Inputs

- `$RUN_DIR/context.json`
- the feature file named in `context.json`

## Scan Order

1. Extract every unique step phrase from the feature file.
2. Search `steps/` for matching or nearly matching step definitions.
3. Read page objects and factories in `pages/<feature_area>/`.
4. Read `selectors/<feature_area>.selectors.ts` if it exists.
5. Read relevant support utilities:
    - `support/gherkin.utils.ts`
    - `support/world.ts`
    - `support/config/` when it is relevant to the feature
6. Read one similar step-definition file as a style reference.

## Output

Write `$RUN_DIR/scan.md` with:

- step phrases in the feature file
- reusable steps and their file/line locations
- steps that still need implementations
- existing page methods and selector keys
- relevant support utilities
- import and hook patterns from the style reference

Be concrete. Include file paths and method names.
