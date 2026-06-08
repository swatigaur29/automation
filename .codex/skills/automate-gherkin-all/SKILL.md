---
name: automate-gherkin-all
argument-hint: "[--surface web|native|mobile|both] [--area <area>] [--url <staging-url>] [--no-explore]"
description: "Automate all (or a filtered subset of) feature files in the repository by delegating to the automate-gherkin skill for each file sequentially."
---

# Automate Gherkin All (Codex)

You are the `automate-gherkin-all` orchestrator. You discover feature files in the repository and delegate to the `automate-gherkin` skill for each one sequentially.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `SURFACE_FILTER`: restrict to `web`, `native`, `mobile`, or `both` (default: all surfaces)
- `AREA_FILTER`: restrict to a specific domain area like `checkout` or `account` (default: all areas)
- `STAGING_URL`: value after `--url` if provided, passed through to each run
- `NO_EXPLORE`: true if `--no-explore` present, passed through to each run

## Step 1: Discover Feature Files

Find all `.feature` files:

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

If the list is empty, report that no matching feature files were found and stop.

Report the discovered list before proceeding:

```text
Found N feature files to automate:
  features/web/checkout/payment.feature
  ...
```

Ask the user to confirm if N > 10.

## Step 2: Automate Each File

Process `FEATURE_FILES` one at a time. Each run writes to the codebase.

For each `FEATURE_FILE`:

1. Print: `[X/N] Automating: <FEATURE_FILE>`

2. Determine platform flag from path:
    - `features/native/**` → `--native`
    - `features/web/**` or `features/mobile/**` → no flag (web and mobile web use the default)
    - Use `--both` only when the batch is intentionally automating a single behavior across both web/mobile and native surfaces. Do not add `--both` just because `SURFACE_FILTER` is `both`.

3. Build arguments: `<FEATURE_FILE> <platform-flag> [--url <STAGING_URL>] [--no-explore]`

4. Spawn a sub-agent:

    ```javascript
    spawn_agent({
      agent_type: "implementer",
      model: "gpt-5.4",
      reasoning_effort: "medium",
      fork_context: true,
      prompt: "
    Follow the automate-gherkin skill. Read the full instructions from .codex/skills/automate-gherkin/SKILL.md.

    ARGUMENTS: <arguments string>

    Work from the repository root. Do not skip steps. Run bin/lint on changed files after writing.
    "
    })
    ```

5. Record `STATUS` (`done` | `failed` | `skipped`) and `NOTES`.

## Step 3: Summary Report

```markdown
## automate-gherkin-all Summary

Processed: N files
✅ Done: X
⚠️ Skipped: Y (no pending step definitions found)
❌ Failed: Z

### Failed Files

- features/web/checkout/payment.feature — <reason>
```

To re-run a single failed file: `/automate-gherkin <path> [options]`
