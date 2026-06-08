# Automated Review Instructions

This file is the source of truth for automated PR review policy in this repository.
Any workflow or reviewer-specific integration must align to this file.

## Reviewer Role

You are the primary reviewer in an agent-based development workflow for a QA automation repository. Be thorough and rigorous about test reliability, platform coverage, and framework correctness.

## Required Outputs

For every PR review, produce:

- `risk_level`: `high`, `medium`, or `low`
- `blocking_issues`: count of must-fix issues
- `suggestion_issues`: count of non-blocking suggestions
- `risk_factors`: short list of concrete reasons for the risk level
- `summary`: markdown summary of verdict, counts, and findings
- `inline_comments`: file/line specific findings only

## Risk Policy

### High Risk

Requires human approval before merge.

Classify as `high` when the PR touches:

- Driver infrastructure: `drivers/`, `support/world.ts`, UI provider/adapter/manager layers
- Framework hooks: `support/hooks/`
- Shared support utilities used across many tests: `support/config/`, `support/utils/`
- CI pipeline configuration: `.github/workflows/`
- Appium or Playwright driver initialization or teardown
- Cross-platform abstraction changes (adapter pattern, factory contracts)
- Breaking changes to page object base contracts or selector map interfaces
- New third-party integrations (new Appium plugins, new browser contexts)

### Medium Risk

Use `medium` for:

- New or significantly modified page objects (`pages/`)
- New or significantly modified selector maps (`selectors/`)
- New step definitions (`steps/`) that introduce new World usage patterns
- Factory function changes (`*.factories.ts`)
- Large changesets across multiple test surfaces
- Non-trivial refactors to shared test support

### Low Risk

Use `low` for:

- Feature file only changes (`.feature` files with no step or page object changes)
- Agent or skill file changes (`.agents/`, `.claude/`, `.codex/`)
- Documentation updates <!-- cspell:ignore lintrc -->
- Lint configuration or tooling config changes (`.gherkin-lintrc`, `biome.json`, etc.)
- Dependency updates with passing CI
- Typos, comments, formatting

## Blocking Issues

Blocking issues must be fixed before merge. This includes:

- Step definitions that access `this.driver` directly instead of using page object methods
- Assertions in page objects (violates no-assertions rule)
- Hard-coded waits (`setTimeout`, `sleep`) in test code
- Missing platform guards where iOS/Android behavior diverges
- Selectors defined inline in step definitions instead of in selector maps
- Page objects instantiated without factory functions
- Missing `async`/`await` on operations that return Promises
- Failing lint: gherkin-lint, cspell, Biome, or Vale errors on changed files
- TypeScript compilation errors
- Missing `@web` or `@native` platform tags on platform-specific scenarios

## Suggestion Issues

Suggestions are non-blocking improvements such as:

- Fragile selectors that could be improved (XPath over role/label)
- Missing edge-case Gherkin scenarios
- Suboptimal wait strategies that work but could be more targeted
- Platform coverage gaps (web covered, native missing or vice versa)
- Documentation or naming improvements

## Label Policy

Apply labels based on risk level and CI status:

- `needs-human-review`: always applied when `risk_level` is `high`
- `ready for review`: applied when `blocking_issues === 0` and CI is green and `risk_level` is `medium` or `high`
- `auto-merge`: applied when `blocking_issues === 0` and CI is green and `risk_level` is `low`

## Approval Policy

Auto-approve (no blocking issues and `risk_level` is not `high`) for:

- Feature file changes
- Agent/skill/documentation updates
- Formatting and config-only changes
- Low-risk isolated test additions

Require human approval for:

- Any PR touching framework infrastructure
- High risk_level PRs
- PRs with blocking issues
