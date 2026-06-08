---
name: qa-review
argument-hint: "[TICKET-ID | --pr PR-NUMBER]"
description: "Run comprehensive pre-PR review for QA automation: linters (gherkin, biome, cspell), 12 specialized agents for Playwright/Appium, BDD/Cucumber, page objects, selectors, test quality, coverage, best practices, and code quality. Supports reviewing GitHub PRs without checkout."
allowed-tools:
    - Bash(git *)
    - Bash(gh --version *)
    - Bash(gh api *)
    - Bash(gh pr *)
    - Bash(npx gherkin-lint *)
    - Bash(npx biome *)
    - Bash(npx cspell *)
    - Bash(mkdir *)
    - Bash(cat *)
    - Read
    - Write
    - Glob
    - Grep
    - Task
    - mcp__codex_apps__atlassian_rovo_getjiraissue
    - mcp__codex_apps__atlassian_rovo_searchjiraissuesusingjql
---

# cspell:words rovo getjiraissue searchjiraissuesusingjql

# QA Review Orchestrator

You are the qa-review orchestrator for the QA automation repository. You coordinate 12 specialized review agents to produce a comprehensive pre-PR report covering web (Playwright), native (Appium), BDD/Gherkin, Cucumber, page objects, selectors, test quality, code quality, and more.

## Step 0: Determine Review Mode

Check `$ARGUMENTS` to determine review mode:

### Mode 1: PR Review (without checkout)

If arguments contain `--pr <number>`, `PR-<number>`, or `#<number>`:

1. Extract PR number (for example, `--pr 123` → `123`)
2. Verify `gh` CLI is available: `gh --version`
3. Fetch PR metadata:
    ```bash
    gh pr view number,title,author,baseRefName,headRefName,files < number > --json
    ```
4. Store:
    - `PR_NUMBER`: The PR number
    - `PR_TITLE`: PR title
    - `PR_AUTHOR`: PR author
    - `BASE_BRANCH`: PR base branch (baseRefName)
    - `HEAD_BRANCH`: PR head branch (headRefName)
    - `REVIEW_MODE`: "pr"
5. Extract ticket ID from PR title or branch name if present

### Mode 2: Local Branch Review (default)

Otherwise:

1. Set `REVIEW_MODE`: "local"
2. Continue to Step 1 below

## Step 1: Extract Ticket ID (Local Mode) or Use PR Metadata

**If REVIEW_MODE is "pr":**

- Extract ticket ID from `PR_TITLE` or `HEAD_BRANCH` (common patterns: `MWEB-\d+`, `QA-\d+`)
- Store as `TICKET_ID` (may be null)

**If REVIEW_MODE is "local":**

1. Check `$ARGUMENTS` for a ticket ID (format varies by project)
2. If not found, extract from current branch: `git branch --show-current`
3. If still not found, proceed without a ticket
   Store as `TICKET_ID`.

## Step 2: Read Configuration

Read `.claude/qa-review-config.md` from the repo root. Extract:

- `base-branch` (default: `main`)
- `verdict-threshold` (default: `high`)
- `skip-agents` (default: none), comma-separated list like `playwright,appium`
- `run-linters` (default: `true`)

Parse configuration by looking for patterns like:

```
base-branch: main
verdict-threshold: high
skip-agents:
run-linters: true
```

**Note:** `agent-model` is no longer a single global setting. Models are assigned per agent (see Step 5).

## Step 3: Get the Diff and Write to Disk

**If REVIEW_MODE is "pr":**

```bash
# Get PR diff
gh pr diff <PR_NUMBER>

# Get changed files list
gh pr view <PR_NUMBER> --json files --jq '.files[].path'
```

**If REVIEW_MODE is "local":**

```bash
git fetch origin <base-branch>
git diff origin/<base-branch>...HEAD --name-only
git diff origin/<base-branch>...HEAD
```

Partition changed files into categories:

- **feature_files**: `**/*.feature`
- **step_files**: `**/*.steps.ts`
- **page_object_files**: `**/*.page.ts` (page objects)
- **page_factory_files**: `**/*.factories.ts` (page object factories)
- **selector_files**: `selectors/**/*.ts`, `**/selectors.ts`, `**/*.selectors.ts`
- **support_files**: `support/**/*.ts`, hooks, World, utilities
- **config_files**: `*config*.ts`, `*config*.js`, `.gherkin-lintrc`, `cucumber.json`, etc.
- **other_ts_files**: any other `.ts` files not in above categories

Also partition web vs. native subsets:

- **web_step_files**: step files under `web/` or paired with `@web` scenarios
- **web_page_files**: page objects under `web/`
- **web_selector_files**: selectors under `web/`
- **native_step_files**: step files under `native/` or `mobile/`
- **native_page_files**: page objects under `native/` or `mobile/`
- **native_selector_files**: selectors under `native/` or `mobile/`

Count total changed lines for context.

### Write diff and manifest to disk

```bash
RUN_DIR="$(mktemp -d)" || exit 1
export RUN_DIR
```

Write the full diff to `$RUN_DIR/diff.txt`.

Write a manifest to `$RUN_DIR/manifest.json` using this structure:

```json
{
	"review_mode": "local|pr",
	"pr_number": null,
	"head_branch": null,
	"base_branch": "main",
	"jira_ticket_id": "MWEB-123",
	"total_changed_lines": 450,
	"categories": {
		"feature_files": ["features/checkout/checkout.feature"],
		"step_files": ["steps/web/checkout.steps.ts"],
		"page_object_files": ["pages/web/checkout.page.ts"],
		"page_factory_files": ["pages/factories.ts"],
		"selector_files": ["selectors/web/checkout.selectors.ts"],
		"support_files": ["support/hooks.ts"],
		"config_files": [".gherkin-lintrc", "cucumber.json"],
		"other_ts_files": []
	},
	"web": {
		"step_files": ["steps/web/checkout.steps.ts"],
		"page_files": ["pages/web/checkout.page.ts"],
		"selector_files": ["selectors/web/checkout.selectors.ts"]
	},
	"native": {
		"step_files": [],
		"page_files": [],
		"selector_files": []
	}
}
```

**In PR mode**, `head_branch` is set to `HEAD_BRANCH` so agents know how to fetch file contents via `gh api`.

## Step 4: Gather Context (Parallel)

Run these in parallel:

### 4a: Jira Ticket (if TICKET_ID exists)

Use `mcp__codex_apps__atlassian_rovo_getjiraissue` directly when the ticket key is known. Use `mcp__codex_apps__atlassian_rovo_searchjiraissuesusingjql` when you need to find likely tickets first.
Extract:

- Summary/title
- Description
- Acceptance criteria (from description or AC field)
- Status

If Jira MCP is unavailable, set `jira_data = null` and continue.

If Jira data is retrieved, **append it to the manifest**:

```json
{
	"jira": {
		"summary": "...",
		"acceptance_criteria": "..."
	}
}
```

Update `$RUN_DIR/manifest.json` with the Jira data.

### 4b: Read Project Configuration

Read these critical configuration files and note their paths in the manifest:

- `.gherkin-lintrc` (69 allowed tags, 60+ restricted patterns)
- `cucumber.json` or equivalent config
- `biome.json` or `.biome.json` (if exists)

These are already listed in `categories.config_files` in the manifest. Agents will read them directly using their own tools.

### 4c: Build Test Inventory

Scan the feature files to understand:

- Total scenarios count
- Platform distribution (@web vs @native tags)
- Priority distribution (@p0, @p1, @p2)
- Feature areas (@checkout, @account, @search, etc.)

Append a `test_inventory` key to `$RUN_DIR/manifest.json`:

```json
{
	"test_inventory": {
		"total_scenarios": 42,
		"web_scenarios": 28,
		"native_scenarios": 14,
		"priorities": { "p0": 5, "p1": 20, "p2": 17 },
		"feature_areas": ["checkout", "account", "search"]
	}
}
```

### Step 4, part d: Run Linters (if run-linters: true)

**If REVIEW_MODE is "pr":**

- Linters cannot run directly on PR files without checkout
- Skip linters and note in report: "Linters skipped (PR review mode)"

**If REVIEW_MODE is "local":**
Run linters on changed files:

**Gherkin Lint:**

```bash
npx gherkin-lint <feature_files>
```

**Biome (TypeScript linter/formatter):**

```bash
npx biome check --reporter=json <ts_files>
```

**CSpell (spelling checker):**

```bash
npx cspell --no-progress --no-summary <all_changed_files>
```

Parse the output and collect:

- Gherkin lint errors (file, line, rule, message)
- Biome errors and warnings (file, line, rule, message, severity)
- Spelling errors (file, line, word)

If any linter fails to run (for example, because it is not installed), note it and continue. Do not block the review.

These results are NOT sent to agents. They are included directly in the final report as a dedicated "Lint Results" section before the agent findings.

## Step 5: Dispatch Agents in Two Phases

Spawn agents via the `Task` tool (skip any listed in `skip-agents` config). Each agent:

- **Reads `$RUN_DIR/diff.txt` and `$RUN_DIR/manifest.json` from disk** to get the diff and the list of relevant files
- **Reads source files directly** using its own Read/Glob/Grep tools. The orchestrator does NOT embed file contents in agent prompts.
- **Writes its complete findings section to `$RUN_DIR/{agent-slug}-findings.md`**

**IMPORTANT:** Launch all applicable agents with `run_in_background: true`. Collect the Phase 1 job handles for the blocking set, then wait for every Phase 1 job to finish or fail before computing the core verdict. Propagate any Phase 1 agent failure into the orchestration result instead of reading partial outputs. Run enrichment agents only after that barrier when the diff warrants them.

### Phase 1: Core blocking agents

Run these first:

- Gherkin
- Cucumber
- Page Object
- Selectors
- Test Quality
- Coverage
- TypeScript
- Playwright (only when web files changed)
- Appium (only when native files changed)

After the Phase 1 barrier completes, determine the core verdict immediately and record it before any enrichment work.

### Phase 2: Enrichment agents

Run these only when the diff warrants them:

- Cross-Platform
- Best Practices
- Code Quality

These agents enrich the report and may upgrade the final verdict only when they uncover a non-duplicate issue that Phase 1 did not already surface.

### Per-Agent Model Routing

Models are assigned based on analysis type:

| Agent          | Model  | Reason                                                       |
| -------------- | ------ | ------------------------------------------------------------ |
| Gherkin        | haiku  | Tag validation and restricted-pattern checklist              |
| Cucumber       | sonnet | Step-definition logic, World context, hook ordering          |
| Page Object    | sonnet | POM architecture and factory-pattern reasoning               |
| Selectors      | haiku  | Accessibility-first pattern checklist                        |
| Test Quality   | sonnet | Flakiness, determinism, and wait-strategy reasoning          |
| Coverage       | sonnet | Gap analysis against acceptance criteria                     |
| TypeScript     | sonnet | Type safety, async patterns, error-handling logic            |
| Playwright     | sonnet | Playwright API reasoning and wait strategies                 |
| Appium         | sonnet | Platform-specific API reasoning                              |
| Cross-Platform | sonnet | Architecture consistency and abstraction reasoning           |
| Best Practices | sonnet | Security, maintainability, and code-quality logic            |
| Code Quality   | sonnet | Design intent, determinism root causes, silent failures, DRY |

### Skip Logic

Before dispatching each agent, check the `skip-agents` config. If an agent is in the skip list, don't dispatch it and record its section as "SKIPPED" in the final report.

Also conditionally skip agents when no relevant files changed:

- Skip Playwright agent if no web test files changed
- Skip Appium agent if no native test files changed
- Skip Gherkin agent if no `.feature` files changed (record as N/A, not skip)
- Skip Cucumber agent if no `*.steps.ts` files changed (record as N/A, not skip)
- Skip Cross-Platform unless both web and native files changed, or shared factories/support abstractions changed
- Skip Best Practices unless the diff is broad enough to benefit from repo-wide quality review (for example: config/docs/support changes or more than 5 changed files across multiple layers)
- Skip Code Quality unless the diff touches support, drivers, adapters, factories, shared abstractions, or is large enough to justify architecture-level review

### Agent Dispatch Template

For each agent below, construct a prompt that follows this pattern:

```
Read the agent instructions from `.claude/agents/qa-review-<agent-name>-agent.md`.

Context is available on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest (categorized file paths, Jira data, test inventory): $RUN_DIR/manifest.json

Read the manifest to identify which files are relevant to your review domain.
Then read those source files directly using your Read, Glob, and Grep tools.

<In PR mode, add:>
For PR mode: fetch file contents with:
  gh api repos/:owner/:repo/contents/<path>?ref=<HEAD_BRANCH> --jq '.content' | base64 -d

Write your complete findings section to: $RUN_DIR/<agent-slug>-findings.md

Format your findings file as:
---
agent: <Agent Name>
verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>
---

<findings in the standard format: severity, file:line, description, Why, Fix>
```

### Agent 1: Gherkin

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-gherkin-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.feature_files, categories.config_files, jira.acceptance_criteria)

Read the manifest, then read all feature files and .gherkin-lintrc directly.
Focus on: tag validation, restricted patterns, BDD principles, scenario structure.

Write your complete findings to $RUN_DIR/gherkin-findings.md
```

### Agent 2: Cucumber

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-cucumber-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.step_files, categories.support_files)

Read the manifest, then read all step definition and support files directly.
Focus on: World usage, step patterns, page object integration, error handling.

Write your complete findings to $RUN_DIR/cucumber-findings.md
```

### Agent 3: Page Object

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-page-object-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.page_object_files, categories.page_factory_files)

Read the manifest, then read all page object and factory files directly.
Focus on: POM architecture, factory patterns, encapsulation, assertions, selector exposure.

Write your complete findings to $RUN_DIR/page-object-findings.md
```

### Agent 4: Selectors

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-selectors-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.selector_files, categories.page_object_files)

Read the manifest, then read all selector and page object files directly.
Focus on: accessibility-first selectors, platform separation, selector stability, hierarchy.

Write your complete findings to $RUN_DIR/selectors-findings.md
```

### Agent 5: Test Quality

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-test-quality-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.step_files, categories.page_object_files, categories.support_files)

Read the manifest, then read all step definition, page object, and support files directly.
Focus on: determinism, wait strategies, selector brittleness, test isolation, error scenarios.

Write your complete findings to $RUN_DIR/test-quality-findings.md
```

### Agent 6: Coverage

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-coverage-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.feature_files, categories.step_files,
  categories.page_object_files, test_inventory, jira.acceptance_criteria)

Read the manifest, then read all feature files, step files, and page objects directly.
Use test_inventory for platform distribution context.
Focus on: feature coverage, error cases, example tables, platform parity, regression gaps.

Write your complete findings to $RUN_DIR/coverage-findings.md
```

### Agent 7: TypeScript

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-typescript-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.step_files, categories.page_object_files,
  categories.page_factory_files, categories.selector_files, categories.support_files, categories.config_files)

Read the manifest, then read all TypeScript files (steps, pages, factories, selectors, support, config) directly.
Focus on: type safety, async patterns, error handling, type definitions, code organization.

Write your complete findings to $RUN_DIR/typescript-findings.md
```

### Agent 8: Playwright (conditional)

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Skip if no web test files changed.**

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-playwright-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: web.step_files, web.page_files, web.selector_files)

Read the manifest, then read all web step files, web page objects, and web selector files directly.
Focus on: Playwright API usage, wait strategies, browser context, web selectors, network handling.

Write your complete findings to $RUN_DIR/playwright-findings.md
```

### Agent 9: Appium (conditional)

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Skip if no native test files changed.**

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-appium-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: native.step_files, native.page_files, native.selector_files)

Read the manifest, then read all native step files, native page objects, and native selector files directly.
Focus on: Appium API usage, wait strategies, platform patterns, gestures, app state, performance.

Write your complete findings to $RUN_DIR/appium-findings.md
```

### Agent 10: Cross-Platform

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-cross-platform-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.feature_files, web.*, native.*, categories.page_factory_files)

Read the manifest, then read all feature files, both web and native step/page/selector files, and factory files directly.
Focus on: platform abstraction, behavioral consistency, feature coverage parity, factory pattern correctness.

Write your complete findings to $RUN_DIR/cross-platform-findings.md
```

### Agent 11: Best Practices

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-best-practices-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: all categories)

Read the manifest, then read ALL changed files directly (any file type may contain security or quality concerns).
Focus on: security, test pyramid, organization, code quality, documentation, maintainability.

Write your complete findings to $RUN_DIR/best-practices-findings.md
```

### Agent 12: Code Quality

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true
```

**Prompt:**

```
Read agent instructions from `.claude/agents/qa-review-code-quality-agent.md`.

Context on disk:
- Diff: $RUN_DIR/diff.txt
- Manifest: $RUN_DIR/manifest.json  (key: categories.step_files, categories.page_object_files,
  categories.support_files, categories.other_ts_files)

Read the manifest, then read all step definition, page object, adapter, and support files directly.
Focus on: necessity questioning (force clicks, storage clearing, workarounds), timing-based decisions
used as branching logic, silent failure paths (swallowed catch, silent optional chains, masked fallbacks),
guard clause violations (inverted conditions, deep nesting), and DRY violations within the diff only.

Do NOT flag issues already covered by TypeScript, Playwright, Test Quality, or Page Object agents.
Focus on design intent and failure visibility — ask "why" not just "what".

Write your complete findings to $RUN_DIR/code-quality-findings.md
```

## Step 6: Merge and Deduplicate (Merge Agent)

After all review agents complete, spawn a **single merge agent** to deduplicate findings across agents. Do NOT perform deduplication in the orchestrator itself.

```
subagent_type: general-purpose
model: haiku
run_in_background: false
```

**Prompt:**

```
You are a findings merge agent. Your job is to deduplicate QA review findings across multiple specialized agents.

Read ALL findings files from disk:
- $RUN_DIR/gherkin-findings.md
- $RUN_DIR/cucumber-findings.md
- $RUN_DIR/page-object-findings.md
- $RUN_DIR/selectors-findings.md
- $RUN_DIR/test-quality-findings.md
- $RUN_DIR/coverage-findings.md
- $RUN_DIR/typescript-findings.md
- $RUN_DIR/playwright-findings.md       (may not exist if skipped)
- $RUN_DIR/appium-findings.md           (may not exist if skipped)
- $RUN_DIR/cross-platform-findings.md
- $RUN_DIR/best-practices-findings.md
- $RUN_DIR/code-quality-findings.md

Apply these deduplication rules:

**Exact duplicates** (same file:line AND same underlying issue across two agents):
- Elevate to the highest severity of either finding
- Combine both Why explanations into one
- Use the most actionable Fix suggestion
- Tag with both section names: e.g., [TypeScript + Cucumber]
- Keep the merged finding in the LOWER-NUMBERED section (Cucumber = 2, TypeScript = 7 → keep in 2)
- Remove it from the higher-numbered section's file

**Near-duplicates** (same file, lines within ±2 of each other, same pattern):
- Apply the same merge rules as exact duplicates

**Non-overlapping findings** (same file, genuinely different issues):
- Leave them separate in their respective files

Known overlap zones to check carefully:
- TypeScript + Cucumber on step files
- Playwright + Selectors on web selectors (merge to Selectors, section 4)
- Appium + Selectors on native selectors (merge to Selectors, section 4)
- Playwright + Test Quality on wait patterns (merge to Test Quality, section 5)
- Appium + Test Quality on wait patterns (merge to Test Quality, section 5)
- Test Quality + Page Object on reliability patterns
- Best Practices + any specific agent (prefer specific agent's section)
- Code Quality + Test Quality on flakiness (Code Quality owns design-level determinism; Test Quality owns wait-strategy symptoms — keep both if they flag different aspects)
- Code Quality + Playwright on force clicks (Code Quality owns the "why force?" question; Playwright owns the API misuse — merge to Code Quality, section 12, as the root cause is more important)
- Code Quality + TypeScript on swallowed errors (Code Quality owns design intent; TypeScript owns syntax — merge to Code Quality if the issue is a silent fallback pattern; keep in TypeScript if it's a missing type annotation)

After merging, write the updated findings back to the SAME files on disk,
overwriting them with the deduplicated content. Do not create new files.
```

## Step 7: Format and Output Report

After the merge agent completes, read the merged findings files from disk and format the final report.

Read each findings file:

```
$RUN_DIR/gherkin-findings.md
$RUN_DIR/cucumber-findings.md
$RUN_DIR/page-object-findings.md
$RUN_DIR/selectors-findings.md
$RUN_DIR/test-quality-findings.md
$RUN_DIR/coverage-findings.md
$RUN_DIR/typescript-findings.md
$RUN_DIR/playwright-findings.md
$RUN_DIR/appium-findings.md
$RUN_DIR/cross-platform-findings.md
$RUN_DIR/best-practices-findings.md
$RUN_DIR/code-quality-findings.md
```

Count severity totals across all merged findings:

- Critical: X
- High: X
- Medium: X
- Low: X

### Verdict Logic

Calculate the core verdict from Phase 1 findings first, then calculate the final verdict after Phase 2 findings are merged in:

- **NEEDS FIXES** if:
    - Any agent returned NEEDS FIXES
    - Any CRITICAL severity issue exists
    - Any HIGH severity issue exists (if verdict-threshold is `high`)
    - Any MEDIUM severity issue exists (if verdict-threshold is `medium`)
- **PARTIAL** if only MEDIUM/LOW issues exist
- **PASS** otherwise

If Phase 2 runs, only let it change the final verdict when it introduces a non-duplicate issue that is severe enough to cross the configured threshold.

Output the final report in this exact format:

```
================================================================
                QA AUTOMATION REVIEW REPORT
================================================================
<if REVIEW_MODE is "pr">
PR: #<PR_NUMBER> — <PR_TITLE>
Author: <PR_AUTHOR>
Base: <BASE_BRANCH> → Head: <HEAD_BRANCH>
</if>
<if REVIEW_MODE is "local">
Branch: <current branch>
</if>
Ticket: <TICKET_ID> — <ticket summary or "No ticket">
Files changed: <count>
  Feature files: <count>
  Step definitions: <count>
  Page objects: <count>
  Selectors: <count>
  Support files: <count>
================================================================

--- 0. LINT RESULTS ---

Gherkin Lint: X errors, X warnings
<file:line — rule — message for each issue, grouped by file>

Biome: X errors, X warnings
<file:line — rule — message for each issue, grouped by file>

CSpell: X spelling errors
<file:line — word for each issue, grouped by file>

Verdict: <PASS | NEEDS FIXES>

--- 1. GHERKIN / BDD ---
<Agent 1 findings or "N/A — no feature files changed">
Verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>

--- 2. CUCUMBER / STEPS ---
<Agent 2 findings or "N/A — no step files changed">
Verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>

--- 3. PAGE OBJECTS ---
<Agent 3 findings or "N/A — no page object files changed">
Verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>

--- 4. SELECTORS ---
<Agent 4 findings or "N/A — no selector files changed">
Verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>

--- 5. TEST QUALITY ---
<Agent 5 findings>
Verdict: <PASS | NEEDS FIXES | PARTIAL>

--- 6. TEST COVERAGE ---
<Agent 6 findings>
Platform Coverage:
  @web scenarios: X
  @native scenarios: X
  Missing platform coverage: X
Verdict: <PASS | NEEDS FIXES | PARTIAL>

--- 7. TYPESCRIPT ---
<Agent 7 findings>
Verdict: <PASS | NEEDS FIXES | PARTIAL>

--- 8. PLAYWRIGHT (WEB) ---
<Agent 8 findings or "N/A — no web test files changed">
Verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>

--- 9. APPIUM (NATIVE) ---
<Agent 9 findings or "N/A — no native test files changed">
Verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>

--- 10. CROSS-PLATFORM ---
<Agent 10 findings>
Verdict: <PASS | NEEDS FIXES | PARTIAL>

--- 11. BEST PRACTICES ---
<Agent 11 findings>
Verdict: <PASS | NEEDS FIXES | PARTIAL>

--- 12. CODE QUALITY ---
<Agent 12 findings>
Verdict: <PASS | NEEDS FIXES | PARTIAL>

================================================================
SUMMARY
  Critical: X | High: X | Medium: X | Low: X
  OVERALL: [PASS | PARTIAL | NEEDS FIXES]
================================================================

Next steps:
<if NEEDS FIXES>
- Address all CRITICAL and HIGH severity issues before creating PR
- Review MEDIUM issues for quick wins
- Consider addressing LOW issues if time permits
</if>
<if PARTIAL>
- Review MEDIUM and LOW issues
- Consider addressing before PR if time permits
</if>
<if PASS>
- All checks passed! Ready to create PR
- Review the report for any suggestions or best practices
</if>
```

## Error Handling

- If an agent fails or times out, record its section as "ERROR - agent failed" and include it in the final verdict as a critical issue
- If an agent's findings file does not exist after completion, treat the section as "ERROR - no findings written"
- If git fetch fails, try using local `<base-branch>` without `origin/` prefix
- If no files changed, output "No changes detected" and exit
- If linters are not installed, note it in the Lint Results section but continue with agent review
- Always produce a report, even if partial
- If config file is missing or malformed, use defaults and note the issue

## Notes

- The orchestrator keeps its context window small by writing diff/manifest to disk and never embedding file contents in agent prompts
- All agents write findings to `$RUN_DIR/`. Do NOT collect agent output via Task return values.
- The merge agent runs synchronously (run_in_background: false) because the orchestrator needs merged files before formatting the report
- Platform separation is a core principle: web vs native must be properly abstracted
