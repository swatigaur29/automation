---
name: write-gherkin-all
argument-hint: "[--surface web|native|mobile|both] [--area <area>] [--gaps-only] [--jql <jql>] [--sprint] [--url <staging-url>]"
description: "Write Gherkin feature files across the entire application by scanning page objects and selectors, cross-referencing existing coverage, and delegating to the write-gherkin skill for each uncovered or thinly covered area."
---

# Write Gherkin All (Codex)

You are the `write-gherkin-all` orchestrator. You build a complete map of the application's testable surfaces, identify coverage gaps, and delegate to the `write-gherkin` skill for each area that needs scenarios written.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `SURFACE_FILTER`: restrict to `web`, `native`, `mobile`, or `both` (default: all surfaces)
- `AREA_FILTER`: restrict to a specific domain area (default: all areas)
- `GAPS_ONLY`: if `--gaps-only`, skip areas that already have feature files
- `STAGING_URL`: value after `--url`, passed to each write-gherkin run
- `PLATFORM_FLAG`: `--web` (default), `--native`, or `--both` derived from `SURFACE_FILTER`
- `JQL_MODE`: if `--jql <query>` present, skip Steps 1–2 and go to Jira-driven mode (Step 1b)
- `SPRINT_MODE`: if `--sprint` present, query the active sprint instead

## Step 1: Discover Application Feature Areas

### 1a. Read Page Objects

```bash
find pages/ -name "*.page.ts" | sort
```

For each page file, extract area, surface, and public async method names (testable behaviors).

### 1b. Read Selector Maps

```bash
find selectors/ -name "*.selectors.ts" | sort
```

Confirm which areas have active UI abstraction.

### 1c. Read Existing Feature Files

```bash
find features/ -name "*.feature" | sort
```

For each area from pages/, count feature files and scenarios in `features/<surface>/<area>/`.

Build a coverage table:

| Area     | Surface | Page Objects | Feature Files | Scenario Count |
| -------- | ------- | ------------ | ------------- | -------------- |
| checkout | web     | ✅           | 3             | 12             |
| search   | native  | ✅           | 0             | 0              |

### Step 1&#100;: Identify Write Targets

Target an area when:

- It has page objects/selectors but **zero feature files**, OR
- Fewer than 3 scenarios per page object method on average (thinly covered)

Apply `SURFACE_FILTER` and `AREA_FILTER` if set. If `--gaps-only`, restrict to zero-coverage areas only.

Store as `WRITE_TARGETS`.

## Step 1b: Jira-Driven Mode (--jql or --sprint)

**--jql:** Run the provided JQL and use each ticket as a write target.

**--sprint:**

```text
jql: "project = QA AND sprint in openSprints() AND type in (Story, Task, Bug) ORDER BY priority DESC"
```

Filter out tickets with existing matching feature files.

## Step 2: Review and Confirm

Report:

```text
Found N areas to write Gherkin for:

  Coverage gaps (no feature files):
    - search (native) — 2 page objects, 0 feature files

  Thin coverage:
    - account (web) — 1 page object, 2 scenarios

  Already covered (skipping):
    - checkout (web) — 12 scenarios
```

Ask the user to confirm. Remove any excluded areas from `WRITE_TARGETS`.

## Step 3: Write Gherkin for Each Target

Process **sequentially**.

For each target:

1. Print: `[X/N] Writing Gherkin: <area> (<surface>)`

2. Build description:
    - Codebase-driven: `"<area> — cover all user-facing flows for the <surface> surface. Page objects: <method list>"`
    - Jira-driven: `"<ticket key>: <ticket summary>"`

3. Build arguments: `<description> <PLATFORM_FLAG> [--url <STAGING_URL>]`

4. Spawn a sub-agent:

    ```javascript
    spawn_agent({
      agent_type: "implementer",
      model: "gpt-5.4",
      reasoning_effort: "high",
      fork_context: true,
      prompt: "
    Follow the write-gherkin skill. Read the full instructions from .codex/skills/write-gherkin/SKILL.md.

    ARGUMENTS: <arguments string>

    Work from the repository root. Research the feature thoroughly. Run bin/lint on written files and fix until clean.
    "
    })
    ```

5. Record `STATUS`, `OUTPUT_FILES`, and `NOTES`.

## Step 4: Summary Report

```markdown
## write-gherkin-all Summary

Processed: N areas
✅ Done: X
❌ Failed: Y

### Written Files

- features/web/account/profile.feature
- features/native/search/search.feature

### Failed Areas

- venue-and-collections (native) — <reason>
```

To re-run a single area: `/write-gherkin <description> [options]`
