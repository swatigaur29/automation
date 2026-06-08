---
name: automate-gherkin
argument-hint: "<feature-file-path> [--native] [--both] [--url <staging-url>] [--no-explore]"
description: "Scan existing step definitions, page objects, and selectors for reuse; optionally explore the live app for selectors; plan, implement, and validate automation code (steps, page objects, selectors) for an existing Gherkin feature file."
allowed-tools:
    - Bash(mkdir *)
    - Bash(mktemp *)
    - Bash(rm *)
    - Bash(cat *)
    - Bash(bin/lint *)
    - Bash(npm run check *)
    - Bash(git branch *)
    - Read
    - Write
    - Edit
    - Glob
    - Grep
    - AskUserQuestion
    - Task
    - ToolSearch
---

# Automate Gherkin Orchestrator

You are the automate-gherkin orchestrator. Given a path to an existing Gherkin feature file, you coordinate specialized agents to produce step definitions, page objects, and selectors that implement every scenario in that file.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `FEATURE_FILE`: path to the target `.feature` file (required; reject if missing or file does not exist)
- `PLATFORM`: `web` | `native` | `both` (default: `web` unless `--native` or `--both` specified)
- `STAGING_URL`: value after `--url` if provided (used by explorer)
- `NO_EXPLORE`: true if `--no-explore` flag is present (skip live exploration)

Create a working directory:

```bash
RUN_DIR="$(mktemp -d)" || exit 1
export RUN_DIR
```

Verify the feature file exists. If it does not, stop, and tell the user.

## Step 1: Determine Output Locations

Read the feature file to extract:

- `FEATURE_AREA`: the domain directory (for example, `checkout`, `account`, `search`)—infer from the file path (for example, `features/web/checkout/add-card.feature` → `checkout`)
- `PLATFORM_SURFACE`: `web` | `native` | `both` from the feature file path or the parsed flags (`--native` / `--both`)
- `SCENARIO_COUNT`: total number of `Scenario:` and `Scenario Outline:` lines

Compute output paths:

```text
steps/web/<area>/<feature-name>.steps.ts       (web or both)
steps/native/<area>/<feature-name>.steps.ts    (native or both)
pages/<area>/<area>.page.ts                    (if not already exists)
pages/<area>/<area>.factories.ts               (if not already exists)
selectors/<area>.selectors.ts                  (if not already exists)
```

For each output path, check whether it already exists (Glob). Set `mode` to `"append"` if it exists, `"create"` if it does not.

Ensure output directories exist:

```bash
mkdir -p steps/web/<area>
mkdir -p steps/native/<area>   # only if native or both
mkdir -p pages/<area>
mkdir -p selectors
```

Write to `$RUN_DIR/context.json`:

```json
{
	"feature_file": "features/web/account/my-favorites.feature",
	"feature_area": "account",
	"platform": "web|native|both",
	"staging_url": null,
	"no_explore": false,
	"output_paths": {
		"steps_web": {
			"path": "steps/web/account/my-favorites.steps.ts",
			"mode": "create|append"
		},
		"steps_native": {
			"path": "steps/native/account/my-favorites.steps.ts",
			"mode": "create|append"
		},
		"page": {
			"path": "pages/account/account.page.ts",
			"mode": "create|append"
		},
		"factories": {
			"path": "pages/account/account.factories.ts",
			"mode": "create|append"
		},
		"selectors": {
			"path": "selectors/account.selectors.ts",
			"mode": "create|append"
		}
	}
}
```

Omit `steps_native` if platform is `web` only. Omit `steps_web` if platform is `native` only.

## Step 2: Scan Existing Code

Spawn the scanner agent to find reusable step phrases, page object methods, and selectors.

```text
subagent_type: general-purpose
model: sonnet
run_in_background: true
```

**Prompt:**

```text
Read the agent instructions from `.claude/agents/automate-gherkin-scanner-agent.md`.

Context on disk:
- $RUN_DIR/context.json  (feature_file, feature_area, platform, output_paths)

Scan the repository for existing automation code that can be reused.
Write your complete findings to $RUN_DIR/scan.md.
```

## Step 3: Explore Live App (optional, runs in parallel with scan)

If `no_explore` is false, spawn the explorer agent to observe the live application and capture selectors and accessibility identifiers.

```text
subagent_type: general-purpose
model: haiku
run_in_background: false
```

**Prompt:**

```text
Read the agent instructions from `.claude/agents/explore-app-agent.md`.

Context on disk:
- $RUN_DIR/context.json  (feature_description = feature_file, platform, staging_url, mode: "automation")

Explore the application to observe the feature described by the feature file in context.json.
If staging_url is null, ask the user for the URL before proceeding.
Write your complete exploration findings to $RUN_DIR/exploration.md.
```

If `no_explore` is true, write a minimal `$RUN_DIR/exploration.md`:

```markdown
# Exploration: Skipped

Exploration was skipped via --no-explore. Selector candidates must be inferred from
existing selectors and the feature file steps. Leave selector values as empty strings
where unknown; they can be filled in after manual inspection.
```

Exploration runs in the foreground because it requires interactive user input (staging URL, credentials, OTP codes, magic links). Wait for the explorer to complete, then wait for the scanner background job to finish before proceeding to Step 4.

## Step 4: Plan Implementation

After scan and exploration complete, read all findings and plan the implementation.

Read:

- `$RUN_DIR/scan.md` (reusable steps, page methods, selectors)
- `$RUN_DIR/exploration.md` (element identifiers, selector candidates)
- `$RUN_DIR/context.json` (output paths, modes)
- The feature file itself

For each Gherkin step in the feature file:

1. Check if an existing step definition already covers this phrase (from `scan.md`)—if so, mark as `reuse`
2. If not, plan a new step definition: which page object method it calls, what parameters it passes
3. For each new page method needed: what selectors it requires, what it returns
4. For each new selector needed: identify the best candidate from `exploration.md` or mark as `TBD`

Write the plan to `$RUN_DIR/plan.md`:

```markdown
# Implementation Plan: <feature file>

## Platform: web | native | both

## Steps

### Reused (already implemented)

- `step phrase` → `steps/web/checkout/add-card.steps.ts:42`

### New Steps Needed

#### `step phrase`

- File: steps/web/<area>/<name>.steps.ts
- Page method: `<PageClass>.<method>(args)`
- Returns: <description>

## Page Object Methods

### Reused

- `<PageClass>.<method>` already exists at `pages/<area>/<area>.page.ts:N`

### New Methods Needed

#### `<PageClass>.<method>(args): ReturnType`

- Selectors required: `<selector key>`
- Behavior: <description>

## Selectors

### Reused

- `SELECTORS.<key>` already exists at `selectors/<area>.selectors.ts`

### New Selectors Needed

#### `<key>`

- Platform: web | native | both
- Candidate: `<getByRole/getByLabel/getByTestId/aria value from exploration>`
- Status: confirmed | TBD

## Files to Create/Modify

- <path> (create|append)
```

## Step 5: Write Page Object and Selectors

Spawn the page writer agent to implement selectors and page object methods.

```text
subagent_type: general-purpose
model: haiku
run_in_background: false
```

**Prompt:**

```text
Read the agent instructions from `.claude/agents/automate-gherkin-page-writer-agent.md`.

Context on disk:
- $RUN_DIR/context.json   (output paths, platform, modes)
- $RUN_DIR/plan.md        (new page methods and selectors needed)
- $RUN_DIR/scan.md        (existing patterns and conventions to follow)
- $RUN_DIR/exploration.md (selector candidates)

Read .gherkin-lintrc to understand the feature area tags.

Write or update:
- selectors/<area>.selectors.ts
- pages/<area>/<area>.page.ts
- pages/<area>/<area>.factories.ts

Do NOT write step definitions—that is the step writer's job.
Do NOT write to $RUN_DIR.
```

## Step 6: Write Step Definitions

After the page writer completes, spawn the step writer agent.

```text
subagent_type: general-purpose
model: haiku
run_in_background: false
```

**Prompt:**

```text
Read the agent instructions from `.claude/agents/automate-gherkin-step-writer-agent.md`.

Context on disk:
- $RUN_DIR/context.json   (output paths, platform, modes)
- $RUN_DIR/plan.md        (step-to-page-method mapping)
- $RUN_DIR/scan.md        (reusable step phrases and their files)

The page objects and selectors have already been written. Read them from disk before writing steps.

Write or update:
- steps/web/<area>/<name>.steps.ts   (if platform is web or both)
- steps/native/<area>/<name>.steps.ts (if platform is native or both)

Do NOT write to $RUN_DIR.
```

## Step 7: Validate

Run qa-review agents in parallel to check the written automation code.

### 7a: Parallel validation (background)

Spawn four agents simultaneously:

**Cucumber agent:**

```text
subagent_type: general-purpose
model: haiku
run_in_background: true
```

Prompt:

```text
Read the agent instructions from `.claude/agents/qa-review-cucumber-agent.md`.

Review the step definition files at the paths in $RUN_DIR/context.json output_paths.
Write findings to $RUN_DIR/qa-cucumber-findings.md.
```

**Page Object agent:**

```text
subagent_type: general-purpose
model: haiku
run_in_background: true
```

Prompt:

```text
Read the agent instructions from `.claude/agents/qa-review-page-object-agent.md`.

Review the page object and factory files at the paths in $RUN_DIR/context.json output_paths.
Write findings to $RUN_DIR/qa-page-object-findings.md.
```

**Selectors agent:**

```text
subagent_type: general-purpose
model: haiku
run_in_background: true
```

Prompt:

```text
Read the agent instructions from `.claude/agents/qa-review-selectors-agent.md`.

Review the selector file at the path in $RUN_DIR/context.json output_paths.
Write findings to $RUN_DIR/qa-selectors-findings.md.
```

**TypeScript agent:**

```text
subagent_type: general-purpose
model: sonnet
run_in_background: true
```

Prompt:

```text
Read the agent instructions from `.claude/agents/qa-review-typescript-agent.md`.

Review all TypeScript files at the output_paths in $RUN_DIR/context.json.
Write findings to $RUN_DIR/qa-typescript-findings.md.
```

### 7b: Fix findings (after 7a completes)

Read all four findings files and fix any CRITICAL or HIGH issues directly in the output files using Edit.

Write a summary of fixes to `$RUN_DIR/validation.md`.

## Step 8: Lint and Type Check

Run lint on the generated files, then run the TypeScript type check:

```bash
bin/lint <steps_web_path> <steps_native_path>
npm run check
```

If either fails, identify the errors and fix them directly using Edit. Common fixes:

- **cspell unknown word**: Add `// cspell:words <word>` comment at the top of the file
- **biome lint error**: Follow the specific biome rule suggestion
- **TypeScript type error**: Correct the type annotation or add a cast with a comment explaining why
- **Missing import**: Add the import from the correct `#alias` path

Re-run after fixes. Repeat up to 3 rounds.

**Maximum fix cycles: 3.** If still failing after 3 rounds, report the remaining errors and stop.

## Step 9: Final Report

Output a summary:

```text
================================================================
              AUTOMATE GHERKIN—COMPLETE
================================================================
Feature: <feature_file>
Platform: <web|native|both>

Files written:
  <output paths and create/append mode>

Steps implemented: <count>
  Reused: <count>
  New: <count>

Page methods: <count new>
Selectors: <count new>
  TBD (need manual selector values): <count>

Lint: PASS | PASS after N fix rounds | FAIL (see errors below)
Type check: PASS | FAIL (see errors below)

================================================================
TBD Selectors (require manual values after inspection):
  <selector key> in <file>:<line>
================================================================
```

## Step 10: Cleanup

After the final report, delete all temporary files:

```bash
rm -rf "$RUN_DIR"
rm -rf tmp/explore
```

## Error Handling

- If the feature file does not exist, stop immediately and tell the user
- If the scanner finds no existing automation, proceed with the plan from exploration alone
- If exploration is skipped (`--no-explore`) and no selector candidates are found, mark selectors as TBD and note them in the report
- If a writer produces code that fails type check entirely, spawn a second write pass with the error output as additional context
- If lint or type check cannot reach exit 0 after 3 rounds, output remaining errors and ask the user for guidance
- Always produce implementation files, even if some selector values remain as TBD empty strings
