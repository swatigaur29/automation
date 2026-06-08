# Repository instructions

This file defines repository-specific instructions for contributors and automation in this QA codebase.

## Scope

These instructions apply to the entire repository.

## Primary standards

- Follow [CONTRIBUTING.md](/Users/swatigaur/new-qa-automation/dev/CONTRIBUTING.md) for architecture, coding conventions, and workflow expectations.
- Keep [README.md](/Users/swatigaur/client/new-qa-automation/dev/README.md) and any affected docs up to date whenever behavior, setup, commands, architecture, or workflows change.
- Favor small, reviewable changes that preserve deterministic test behavior across local and CI runs.
- Use the repository review checks as an active validation loop while implementing, not only as a final pre-PR check.

## Automation expectations

- Treat this repository as a shared behavior-driven testing and automation platform for web, mobile web, and native coverage.
- Preserve the existing stack and abstractions:
    - Cucumber.js with TypeScript
    - Playwright for web and mobile web
    - Appium with WebDriverIO for native
    - Allure for reporting
- Keep step definitions declarative. Business actions and UI behavior belong in page objects, adapters, or shared support utilities.
- Reuse existing selector maps, factories, and page objects before adding new ones.
- Don't access raw Playwright pages, browser contexts, Appium drivers, or WebDriver handles directly from step definitions unless the framework has no existing abstraction and the change introduces one.

## Architecture guardrails

- The Cucumber `World` in `support/world.ts` is the shared scenario boundary. It exposes `adapter`, `platform`, `setPage()`, `getPage()`, and scenario-scoped page storage.
- Driver initialization and teardown flow through the UI provider in `drivers/ui/ui.provider.ts`. Keep platform selection and session lifecycle inside the provider and manager layers.
- Use the `DriverAdapter` abstraction as the main UI boundary. Express new test behavior through adapter-driven page objects, not direct framework handles.
- Register page objects once per scenario in hooks, then retrieve them through `this.getPage(...)` in steps.
- Keep selectors in `selectors/` and organize them by domain and screen. Prefer platform-specific selector maps instead of branching inline throughout test code.
- Keep page objects in `pages/` and factories in `*.factories.ts`. Use factories to assemble the correct page object with the correct selector map for each platform.
- Put runtime and environment access in `support/config/`. If a change needs a new setting, add it to the appropriate config module and document it.
- Keep support code, hooks, and shared test utilities under `support/`. Don't duplicate cross-cutting setup logic in individual step files.
- Add new behavior in the existing repository layout:
    - `features/<surface>/<domain>/` for Gherkin coverage
    - `steps/<surface>/` for step definitions
    - `pages/` for page objects
    - `selectors/` for selector maps
    - `drivers/` for driver, messaging, artifact, and infrastructure integrations
- Preserve the separation between declarative behavior, UI abstraction, and infrastructure. Avoid mixing feature intent, page mechanics, and environment plumbing in the same file.

## Review workflow

- During implementation, check changes with the checklists under `.codex/agents/` and the qa-review skill under `.codex/skills/qa-review/`.
- Don't wait until the end of the task to check quality. Apply the relevant review perspectives while you write code:
    - Gherkin and Cucumber for feature and step-definition changes
    - Page object and selectors for UI abstraction changes
    - Test quality for determinism and flake resistance
    - Playwright for web changes
    - Appium for native changes
    - Cross-platform and coverage when behavior spans surfaces
    - Best practices and TypeScript for shared framework changes
- Before you consider a task complete, confirm the changed area satisfies the applicable checklists, then run the narrowest practical automated validation.
- If a change touches each layer, review that layer with the corresponding guidance instead of relying on a single generic pass.

## Writing Gherkin

Use the `/write-gherkin` skill to author new Gherkin feature files from a natural-language feature description. The skill:

1. Researches the feature via Unblocked, Jira, Notion, and Slack
2. Explores the live app via Playwright Model Context Protocol (web) and, for native, uses native automation tools when available or pauses for user-supplied observations
3. Plans, writes, and validates scenarios through coordinated sub-agents
4. Runs `bin/lint` in a fix loop until the file is clean

```bash
/write-gherkin < feature description [--native] [--both] [--url > [--web] < staging-url > ]
```

In Codex, use `.codex/skills/write-gherkin/README.md`. In Claude Code, use `.claude/skills/write-gherkin/README.md`.

## Automating Gherkin

Use the `/automate-gherkin` skill to convert an existing Gherkin feature file into working automation code. The skill:

1. Scans existing step definitions, page objects, and selectors for reuse
2. Explores the live app via Playwright MCP (web) or WebDriverIO MCP (native) to capture selectors and accessibility identifiers
3. Plans a mapping from each Gherkin step to a page object method and selector
4. Writes selectors, page object methods, factory functions, and step definitions
5. Validates with qa-review agents, then runs `bin/lint` and `npm run check`

```bash
/automate-gherkin < feature-file-path > [--native] [--both] [--url [--no-explore] < staging-url > ]
```

In Codex, use `.codex/skills/automate-gherkin/README.md`. In Claude Code, use `.claude/skills/automate-gherkin/README.md`.

## Deterministic tests

- Don't introduce flaky tests.
- Avoid fixed sleeps, fragile timing assumptions, and race-prone assertions. Use explicit waits tied to stable UI or network conditions through the existing driver abstractions.
- Prefer resilient selectors over presentation-driven selectors. Reuse the selector modules under `selectors/`.
- Keep tests isolated:
    - no hidden cross-scenario state
    - no ordering dependencies
    - no reliance on leftover inbox, account, browser, simulator, or report state
- Make test data and environment dependencies explicit through config modules and documented setup.
- When adding or changing automation, verify the result is repeatable in CI and locally with the documented commands.

## Behavior-driven standards

- Keep Gherkin scenarios user-centered and behavior-focused.
- Avoid encoding implementation detail in feature files.
- Keep steps composable and readable; prefer reusing existing step phrases and page actions over creating near-duplicates.
- Maintain consistent tagging and folder conventions under `features/` and `steps/`.

## Code standards

- Use ECMAScript modules.
- Use strict typing and avoid `any`.
- Don't read `process.env` directly in runtime code; use config modules under `support/config/`.
- Prefer repository path aliases such as `#drivers/`, `#pages/`, `#selectors/`, and `#support/` where already configured.
- Keep filenames in kebab-case.

## Validation

Before closing a change, run the narrowest relevant validation that gives confidence in the update. Typical checks include:

- applicable review checks from `.codex/agents/`
- `npm run lint`
- `npm run check`
- targeted Cucumber or platform test commands from `package.json`

If full execution isn't practical, state what you skipped and why.

## Change discipline

- Update documentation alongside code changes rather than leaving follow-up documentation work.
- Call out testability, reliability, and cross-platform implications in change summaries when relevant.
- Prefer improving framework abstractions instead of patching around them in individual scenarios.
