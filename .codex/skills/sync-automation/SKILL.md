---
name: sync-automation
argument-hint: "[--area <area>] [--surface web|native|both] [--since <date|ref>] [--url <staging-url>] [--dry-run]"
description: "Detect drift between the application codebase and QA automation by comparing app component changes against page objects, selectors, and step definitions, then apply updates to bring the automation in sync."
---

# Sync Automation (Codex)

You are the `sync-automation` orchestrator. You detect drift between application code changes and the QA automation layer, then apply targeted updates to page objects, selectors, and step definitions to bring the automation in sync.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `AREA_FILTER`: value after `--area`, restrict to a single domain area (default: all areas)
- `SURFACE_FILTER`: value after `--surface`, restrict to `web`, `native`, or `both` (default: both)
- `SINCE`: value after `--since`, git ref or date for the lower bound of app changes to inspect (default: last 7 days)
- `STAGING_URL`: value after `--url`, may be used by sub-agents for live exploration
- `DRY_RUN`: true if `--dry-run` present, report drift without writing any files

## Step 1: Locate the Application Repository

Check common sibling locations:

```bash
# cspell:ignore toplevel
git -C ../web/app/main rev-parse --show-toplevel 2> /dev/null
git -C ../app/main rev-parse --show-toplevel 2> /dev/null
```

If neither resolves, ask the user for the app repository path. Store as `APP_REPO`.

## Step 2: Get Recent App Changes

Compute the change window:

```bash
# cspell:ignore oneline
git -C "$APP_REPO" log --since="$SINCE" --oneline --name-only -- src/ app/ components/ pages/ lib/
```

Default: `--since="7 days ago"`.

Collect changed files grouped by domain area. Apply `AREA_FILTER` and `SURFACE_FILTER` if set. Store as `APP_CHANGES`.

If no relevant changes found, tell the user the automation appears in sync and stop.

## Step 3: Map App Changes to Automation Files

For each changed app area, identify the corresponding automation files:

```bash
find pages/ -name "*.page.ts" | sort
find selectors/ -name "*.selectors.ts" | sort
find steps/ -name "*.steps.ts" | sort
find features/ -name "*.feature" | sort
```

Build a drift map showing which automation files exist (✅) or are missing (❌) for each changed area.

## Step 4: Identify Specific Drift

For each area with app changes, read the changed app files and the corresponding automation files side by side.

Look for:

**Selector drift** (highest priority):

- Element IDs, test IDs, or accessibility labels changed in app code
- New UI elements added with no selector entry
- UI elements removed that still have selector entries

**Page object drift**:

- New user-facing methods needed for new app behaviors
- Existing method signatures that no longer match the app's interaction model

**Step definition drift**:

- Step definitions referencing page object methods that no longer exist
- Missing step definitions for new page object methods

**Feature file drift**:

- Scenarios describing flows that no longer exist in the app
- Missing scenarios for new app behaviors

Record each drift item with: area, surface, type, severity (`high` | `medium` | `low`), file, and detail.

## Step 5: Review and Confirm

Report to the user:

```text
Found N drift items across X areas:

  High severity (automation will break):
    - checkout (web): selector data-testid changed in 2 places

  Medium severity (coverage gap introduced):
    - search (native): 2 new accessibility labels not in selector map

  Low severity (stale references):
    - checkout (web): page object method 'enterPromoCode' references removed UI
```

If `--dry-run`, stop here. Otherwise ask the user to confirm before applying changes.

## Step 6: Apply Updates

Process drift items **sequentially**, highest severity first.

For each item, spawn a sub-agent:

```
spawn_agent({
  agent_type: "implementer",
  model: "gpt-5.4",
  reasoning_effort: "medium",
  fork_context: true,
  prompt: "
You are updating QA automation files to reflect recent application code changes.

Context:
- Area: <area>
- Surface: <surface>
- Drift type: <type>
- Severity: <severity>
- File to update: <file>
- Detail: <detail>

App code that changed:
<relevant snippet from app file>

Current automation file:
<relevant snippet from automation file>

Task:
1. Read the full automation file.
2. Apply the minimal change needed to bring it in sync with the app change described above.
3. Do NOT rewrite the file. Change only what drifted.
4. Run bin/lint on changed files and fix until clean.
5. Run npm run check to verify TypeScript compiles.

Work from the repository root.
"
})
```

## Step 7: Summary Report

```text
## sync-automation Summary

Inspection window: <SINCE> → now
App repository:    <APP_REPO>

Drift items found:  N
✅ Fixed:           X
⚠️ Skipped:         Y  (manual review needed)
❌ Failed:          Z

### Changed Files
- selectors/web/checkout.selectors.ts
- pages/web/checkout/checkout.page.ts

### Skipped / Manual Review
- features/web/search/search-empty-state.feature — scenario describes removed flow; verify intent before deleting
```

## Notes

- This skill detects and fixes structural drift (renamed selectors, changed method signatures). It does not rewrite test strategy or Gherkin scenarios wholesale.
- Use `--dry-run` to audit drift without making any changes.
- Use `--area` to scope to a single domain when you know which part of the app changed.
- For new features with no existing automation at all, use `/write-gherkin` then `/automate-gherkin` instead.
- After running this skill, run the full test suite to verify no regressions.
