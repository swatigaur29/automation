# automate-gherkin

Convert an existing Gherkin feature file into working automation code: step definitions, page objects, and selectors—following repo conventions.

## Quick Start

```bash
/automate-gherkin features/web/account/my-favorites.feature
/automate-gherkin features/web/checkout/add-card.feature --url https://staging.example.com
/automate-gherkin features/native/account/my-favorites.feature --native
/automate-gherkin features/web/account/my-favorites.feature --no-explore
```

## Arguments

| Argument              | Required | Description                                                |
| --------------------- | -------- | ---------------------------------------------------------- |
| `<feature-file-path>` | Yes      | Path to the `.feature` file to automate                    |
| `--web`               | No       | Target web platform (default)                              |
| `--native`            | No       | Target native platform (iOS/Android)                       |
| `--both`              | No       | Generate automation for both web and native                |
| `--url <staging-url>` | No       | Staging URL for live app exploration                       |
| `--no-explore`        | No       | Skip live app exploration; use TBD selectors where unknown |

## What It Does

1. **Scans** existing step definitions, page objects, and selectors for reuse
2. **Explores** the live app (Playwright for web, WebDriverIO for native) to capture accessibility identifiers and selector candidates
3. **Plans** a mapping from each Gherkin step to a page object method and selector
4. **Writes** selectors, page object methods, and factory functions
5. **Writes** step definitions that call those page methods
6. **Validates** the code with qa-review agents (Cucumber, Page Object, Selectors, TypeScript)
7. **Lints** and type-checks until clean

## What Gets Created

For a feature at `features/web/account/my-favorites.feature`:

| File                                      | Action              |
| ----------------------------------------- | ------------------- |
| `steps/web/account/my-favorites.steps.ts` | Created or appended |
| `pages/account/account.page.ts`           | Created or appended |
| `pages/account/account.factories.ts`      | Created or appended |
| `selectors/account.selectors.ts`          | Created or appended |

Files are appended if they already exist, preserving all current code.

## Blocking Prompts

The skill stops and asks you before:

- **Staging URL:** if not provided via `--url` (unless `--no-explore` is used)
- **Login credentials:** before exploring any authenticated state
- **OTP / confirmation code:** immediately after triggering a code send
- **Magic link URL:** after triggering a magic link
- **Native device details:** before starting a WebDriverIO session

Respond in the conversation to unblock the skill.

## TBD Selectors

When exploration cannot confirm a selector (for example, `--no-explore` was used or an element was not reachable), the selector value is left as an empty string with a `// TODO:` comment:

```typescript
// TODO: fill in after manual inspection
favoritesToggle: '',
```

These are listed in the final report so you know exactly what to fill in.

## Reuse

Steps already implemented in another file are not re-implemented. The skill notes at the top of the new step file which phrases are covered elsewhere.

## Architecture

The skill follows the repo's conventions:

- **Page objects:** private `#driver` and `#selectors`; no assertions; all methods `async`
- **Factories:** `createWeb<Area>Page` and `createNative<Area>Page` inject platform selectors
- **Selectors:** accessibility-first (role > label > testId > text); web and native in separate maps
- **Steps:** `Before` hook registers pages; steps call page methods only; no direct driver access
- **Imports:** `#pages/`, `#selectors/`, `#support/`, `#drivers/` aliases
