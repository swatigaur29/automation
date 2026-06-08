---
name: write-gherkin-all
argument-hint: "[--surface web|native|mobile|both] [--area <area>] [--gaps-only] [--jql <jql>] [--sprint] [--url <staging-url>]"
description: "Write Gherkin feature files across the entire application by scanning page objects and selectors for areas, cross-referencing existing feature coverage, and delegating to the write-gherkin skill for each uncovered or thinly covered area."
allowed-tools:
    - Bash(git *)
    - Bash(find *)
    - Glob
    - Grep
    - Read
    - Task
    - mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql
    - mcp__claude_ai_Atlassian__getJiraIssue
    - mcp__claude_ai_Unblocked__unblocked_context_engine
---

# Write Gherkin All

You are the `write-gherkin-all` orchestrator. You build a complete map of the application's testable surfaces, identify coverage gaps, and delegate to the `write-gherkin` skill for each area that needs scenarios written.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `SURFACE_FILTER`: restrict to `web`, `native`, `mobile`, or `both` (default: all surfaces)
- `AREA_FILTER`: restrict to a specific domain area like `checkout` (default: all areas)
- `GAPS_ONLY`: if `--gaps-only` present, skip areas that already have feature files (default: false, also writes for thinly covered areas)
- `STAGING_URL`: value after `--url`, passed through to each write-gherkin run
- `PLATFORM_FLAG`: `--web` (default), `--native`, or `--both` derived from `SURFACE_FILTER`
- `JQL_MODE`: if `--jql <query>` present, skip Steps 1–2 and go directly to Jira-driven mode (Step 1b)
- `SPRINT_MODE`: if `--sprint` present, same as above but query the active sprint

## Step 1: Discover Application Feature Areas

Scan the codebase to build a complete map of what the application does.

### 1a. Read Page Objects

```bash
find pages/ -name "*.page.ts" | sort
```

For each page file, extract:

- `area`: the domain directory name (for example, `pages/checkout/checkout.page.ts` → `checkout`)
- `surface`: inferred from path or page class name (`web`, `native`, or `both`)
- `public methods`: skim the file for public async method names that represent testable behaviors

### 1b. Read Selector Maps

```bash
find selectors/ -name "*.selectors.ts" | sort
```

Cross-reference selector files with page objects to confirm which areas have active UI abstraction

### 1c. Read Existing Feature Files

```bash
find features/ -name "*.feature" | sort
```

For each area found in pages/, compare:

- How many feature files exist in `features/<surface>/<area>/`?
- How many scenarios are in those files? (count `Scenario:` and `Scenario Outline:` lines)

Build a coverage table:

| Area     | Surface | Page Objects | Selectors | Feature Files | Scenario Count |
| -------- | ------- | ------------ | --------- | ------------- | -------------- |
| checkout | web     | ✅           | ✅        | 3             | 12             |
| account  | web     | ✅           | ✅        | 1             | 2              |
| search   | native  | ✅           | ✅        | 0             | 0              |

### Step 1D: Identify Write Targets

An area is a write target if:

- It has page objects and selectors but **zero feature files** (uncovered), OR
- It has fewer than 3 scenarios per page object method on average (thinly covered), AND
- It matches `SURFACE_FILTER` and `AREA_FILTER` if those are set

If `--gaps-only` is set, restrict to areas with zero feature files only.

Store as `WRITE_TARGETS`.

## Step 1b: Jira-Driven Mode (--jql or --sprint)

If `JQL_MODE` is set, replace Steps 1–2 with a Jira query:

**--jql:** Run the provided JQL and use each ticket summary as a feature description.

**--sprint:** Run:

```
jql: "project = QA AND sprint in openSprints() AND type in (Story, Task, Bug) ORDER BY priority DESC"
```

Build `WRITE_TARGETS` from the results. Each target has:

- `id`: Jira ticket key
- `description`: ticket summary
- `area`: inferred from labels or summary

Filter out tickets that already have a matching feature file.

## Step 2: Review and Confirm

Report the discovered targets to the user:

```
Found N areas to write Gherkin for:

  Coverage gaps (no feature files):
    - search (native) — 2 page objects, 0 feature files
    - venue-and-collections (native) — 1 page object, 0 feature files

  Thin coverage (< 3 scenarios/method avg):
    - account (web) — 1 page object, 1 feature file, 2 scenarios

  Already covered (skipping):
    - checkout (web) — 3 feature files, 12 scenarios
```

Ask the user to confirm before continuing. If the user wants to exclude any areas, remove them from `WRITE_TARGETS`.

## Step 3: Write Gherkin for Each Target

Process `WRITE_TARGETS` **sequentially** (each run may write to overlapping areas).

For each target:

1. Print progress: `[X/N] Writing Gherkin: <area> (<surface>)`

2. Build the feature description:
    - For codebase-driven targets: `"<area> — cover all user-facing flows for the <surface> surface. Page objects: <method list>"`
    - For Jira-driven targets: `"<ticket key>: <ticket summary>"`

3. Build the arguments string:

    ```
    <feature description> <PLATFORM_FLAG> [--url <STAGING_URL>]
    ```

4. Spawn a sub-agent:

    ```
    Task({
      subagent_type: "general-purpose",
      model: "sonnet",
      run_in_background: false,
      prompt: "
    Follow the write-gherkin skill. Read the full instructions from .claude/skills/write-gherkin/SKILL.md.

    ARGUMENTS: <arguments string>

    Work from the repository root. Research the feature thoroughly using the page object methods as a guide to testable behaviors. Run bin/lint on written files after each attempt and fix until clean.
    "
    })
    ```

5. Record `STATUS` (`done` | `failed`), `OUTPUT_FILES`, and `NOTES`.

## Step 4: Summary Report

```
## write-gherkin-all Summary

Processed: N areas
✅ Done:    X
❌ Failed:  Y

### Written Files
- features/web/account/profile.feature
- features/native/search/search.feature
...

### Failed Areas
- venue-and-collections (native) — <reason>
```

If any areas failed, the user can re-run individually with `/write-gherkin`.

## Notes

- Areas are processed sequentially to avoid file conflicts within the same domain.
- Coverage thresholds are heuristics. The user can use `--gaps-only` to restrict to completely uncovered areas.
- To target only current sprint work: `/write-gherkin-all --sprint`
- To target only a specific area: `/write-gherkin-all --area checkout --web`
- To re-run a single area: `/write-gherkin <description> [options]`
