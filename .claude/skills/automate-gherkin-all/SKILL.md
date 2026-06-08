---
name: automate-gherkin-all
argument-hint: "[--surface web|native|mobile|both] [--area <area>] [--url <staging-url>] [--no-explore]"
description: "Automate all (or a filtered subset of) feature files in the repository by delegating to the automate-gherkin skill for each file sequentially."
allowed-tools:
    - Bash(find *)
    - Bash(git *)
    - Glob
    - Grep
    - Read
    - Task
---

# Automate Gherkin All

You are the `automate-gherkin-all` orchestrator. You discover feature files in the repository and delegate to the `automate-gherkin` skill for each one sequentially.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `SURFACE_FILTER`: restrict to `web`, `native`, `mobile`, or `both` (default: all surfaces)
- `AREA_FILTER`: restrict to a specific domain area like `checkout` or `account` (default: all areas)
- `STAGING_URL`: value after `--url` if provided, passed through to each automate-gherkin run
- `NO_EXPLORE`: true if `--no-explore` present, passed through to each automate-gherkin run

## Step 1: Discover Feature Files

Find all `.feature` files under `features/`:

```bash
find features/ -name "*.feature" | sort
```

Apply filters:

- If `SURFACE_FILTER` is `web`, keep only files whose path contains `features/web/`
- If `SURFACE_FILTER` is `mobile`, keep only files whose path contains `features/mobile/`
- If `SURFACE_FILTER` is `native`, keep only files whose path contains `features/native/`
- If `SURFACE_FILTER` is `both` or unset, keep all files; do not look for or filter on `features/both/`
- If `AREA_FILTER` is set, keep only files whose path contains `/<area>/`

Store the filtered list as `FEATURE_FILES`.

If `FEATURE_FILES` is empty, stop and tell the user no matching feature files were found.

Report the discovered list to the user before proceeding:

```text
Found N feature files to automate:
  features/web/checkout/payment.feature
  features/web/account/login.feature
  ...
```

Ask the user to confirm before continuing if N > 10.

## Step 2: Automate Each File

Process `FEATURE_FILES` one at a time. Each run writes to the codebase, and the next run may depend on what was just written.

For each `FEATURE_FILE` in the list:

1. Print progress: `[X/N] Automating: <FEATURE_FILE>`

2. Determine the platform flag from the file path:
    - `features/native/**` → `--native`
    - `features/web/**` or `features/mobile/**` → no flag (web and mobile web use the default)
    - Use `--both` only when the batch is intentionally automating a single behavior across both web/mobile and native surfaces. Do not add `--both` just because `SURFACE_FILTER` is `both`.

3. Build the arguments string:

    ```text
    <FEATURE_FILE> <platform-flag> [--url <STAGING_URL>] [--no-explore]
    ```

4. Spawn a sub-agent to run the `automate-gherkin` skill:

    ```javascript
    Task({
      subagent_type: "general-purpose",
      model: "sonnet",
      run_in_background: false,
      prompt: "
    Follow the automate-gherkin skill. Read the full instructions from .claude/skills/automate-gherkin/SKILL.md.

    ARGUMENTS: <arguments string>

    Work from the repository root. Do not skip steps. Run bin/lint on changed files after writing.
    "
    })
    ```

5. After the sub-agent completes, record:
    - `STATUS`: `done` | `failed` | `skipped`
    - `NOTES`: any error message or skip reason

## Step 3: Summary Report

After all files are processed, output:

```markdown
## automate-gherkin-all Summary

Processed: N files
✅ Done: X
⚠️ Skipped: Y (no pending step definitions found)
❌ Failed: Z

### Failed Files

- features/web/checkout/payment.feature — <reason>
```

If any files failed, list them with their error messages so the user can re-run them individually with `/automate-gherkin`.

## Notes

- Files are processed sequentially because each run modifies the codebase. Running in parallel risks selector or step conflicts.
- If a file already has all steps implemented, the `automate-gherkin` skill will report that and skip writing. This is expected.
- To re-run a single failed file: `/automate-gherkin <path> [options]`
