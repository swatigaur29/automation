---
name: qa-review
argument-hint: "[TICKET-ID | --pr PR-NUMBER]"
description: "Run comprehensive pre-PR review for QA automation: linters (gherkin, biome, cspell), 12 specialized agents for Playwright/Appium, BDD/Cucumber, page objects, selectors, test quality, coverage, best practices, and code quality. Supports reviewing GitHub PRs without checkout."
allowed-tools:
    - Bash(git *)
    - Bash(gh --version)
    - Bash(gh api *)
    - Bash(gh pr *)
    - Bash(npx gherkin-lint *)
    - Bash(npx biome *)
    - Bash(npx cspell *)
    - Read
    - Glob
    - Grep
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
    gh pr view number,title,author,baseRefName,headRefName,files < PR_NUMBER > --json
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

Read `.codex/qa-review-config.md` from the repo root. Extract:

- `base-branch` (default: `main`)
- `verdict-threshold` (default: `high`)
- `skip-agents` (default: none), comma-separated list like `playwright,appium`
- `run-linters` (default: `true`)

Parse configuration by looking for patterns like:

````yaml
base-branch: main
verdict-threshold: high
skip-agents:
run-linters: true
```yaml

## Step 3: Get the Diff

**If REVIEW_MODE is "pr":**

```bash
# Get PR diff
gh pr diff <PR_NUMBER>

# Get changed files list
gh pr view <PR_NUMBER> --json files --jq '.files[].path'
````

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

Count total changed lines for context.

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

### 4b: Read Changed Files

**If REVIEW_MODE is "pr":**

- Use `gh pr view <PR_NUMBER> --json files` to get file contents
- For each changed file, fetch content from the PR's head branch:
    ```bash
    gh api "repos/:owner/:repo/contents/<file_path>?ref=<HEAD_BRANCH>" --jq '.content' | base64 --decode
    ```
- Parse the diff from `gh pr diff` to identify changed hunks
- For files >500 lines, focus on changed hunks only

**If REVIEW_MODE is "local":**

- Read all changed files using the Read tool
- For files >500 lines, read only the changed hunks by using the diff to identify line ranges

Priority reading order:

1. Feature files (\*.feature)
2. Step definitions (\*.steps.ts)
3. Page objects (\*.page.ts)
4. Selectors (selectors/\*_/_.ts)
5. Support files (support/\*_/_.ts)
6. Config files

### 4c: Read Project Configuration

Read these critical configuration files for context:

- `.gherkin-lintrc` (69 allowed tags, 60+ restricted patterns)
- `cucumber.json` or equivalent config
- `biome.json` or `.biome.json` (if exists)

These will be used by agents to understand project conventions.

### Step 4, part d: Build Test Inventory

Scan the feature files to understand:

- Total scenarios count
- Platform distribution (@web vs @native tags)
- Priority distribution (@p0, @p1, @p2)
- Feature areas (@checkout, @account, @search, etc.)

This helps the Coverage agent identify gaps.

### 4e: Run Linters (if run-linters: true)

**If REVIEW_MODE is "pr":**

- Linters cannot run directly on PR files without checkout
- Option 1: Skip linters and note in report: "Linters skipped (PR review mode)"
- Option 2: Create temp files from PR content and run linters on them
- Recommended: Skip linters for PR mode, focus on agent reviews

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

## Step 5: Run Review Passes in Two Phases

Run review passes in two phases so the core verdict is not delayed by broad enrichment passes.

### Phase 1: Core blocking passes

These passes determine the initial blocking verdict and should run first:

- Gherkin
- Cucumber
- Page Object
- Selectors
- Test Quality
- Coverage
- TypeScript
- Playwright (only when web files changed)
- Appium (only when native files changed)

### Phase 2: Enrichment passes

These passes refine the report but should not delay the initial verdict unless they uncover a uniquely severe issue that Phase 1 would not have caught:

- Cross-Platform
- Best Practices
- Code Quality

Spawn only the passes that apply to the diff. Each pass receives ONLY its relevant context based on the Context Matrix below.

### Per-Agent Model Routing

Use this conservative routing matrix:

| Agent          | Model        | Reasoning | Reason                                                       |
| -------------- | ------------ | --------- | ------------------------------------------------------------ |
| Gherkin        | gpt-5.4-mini | low       | Tag validation and restricted-pattern checklist              |
| Cucumber       | gpt-5.4      | medium    | Step-definition logic, World context, hook ordering          |
| Page Object    | gpt-5.4      | medium    | POM architecture and factory-pattern reasoning               |
| Selectors      | gpt-5.4-mini | low       | Accessibility-first pattern checklist                        |
| Test Quality   | gpt-5.4      | medium    | Flakiness, determinism, and wait-strategy reasoning          |
| Coverage       | gpt-5.4-mini | medium    | Gap analysis against acceptance criteria                     |
| TypeScript     | gpt-5.4      | medium    | Type safety, async patterns, error-handling logic            |
| Playwright     | gpt-5.4      | medium    | Playwright API reasoning and wait strategies                 |
| Appium         | gpt-5.4      | medium    | Platform-specific API reasoning                              |
| Cross-Platform | gpt-5.4      | medium    | Architecture consistency and abstraction reasoning           |
| Best Practices | gpt-5.4      | medium    | Security, maintainability, and code-quality logic            |
| Code Quality   | gpt-5.4      | medium    | Design intent, determinism root causes, silent failures, DRY |
| Merge (dedup)  | gpt-5.4-mini | low       | Pattern-matching deduplication pass                          |

**IMPORTANT:** Launch review passes with `spawn_agent`. Use `agent_type: "explorer"` for read-only review passes, `fork_context: true` only when the subagent truly needs the current thread context, and set `model` and `reasoning_effort` exactly as listed in the routing table. Do not use Claude-style `run_in_background` or `Task(...)` instructions.

### Context Matrix

This table shows which file categories each agent receives:

| Agent          | Feature | Steps  | Pages  | Factories | Selectors | Support | Config | Jira |
| -------------- | ------- | ------ | ------ | --------- | --------- | ------- | ------ | ---- |
| Gherkin        | All     | -      | -      | -         | -         | -       | Yes    | Part |
| Cucumber       | -       | All    | -      | -         | -         | Yes     | -      | -    |
| Page Object    | -       | -      | All    | All       | -         | -       | -      | -    |
| Selectors      | -       | -      | All    | -         | All       | -       | -      | -    |
| Test Quality   | -       | All    | All    | -         | -         | Yes     | -      | -    |
| Coverage       | All     | All    | All    | -         | -         | -       | -      | Yes  |
| TypeScript     | -       | All    | All    | All       | All       | Yes     | Yes    | -    |
| Playwright     | -       | Web    | Web    | -         | Web       | -       | -      | -    |
| Appium         | -       | Native | Native | -         | Native    | -       | -      | -    |
| Cross-Platform | Both    | Both   | Both   | Both      | Both      | -       | -      | -    |
| Best Practices | All     | All    | All    | All       | All       | Yes     | Yes    | -    |
| Code Quality   | -       | All    | All    | -         | -         | Yes     | -      | -    |

**Notes:**

- "Web" means files under `web/` or tagged with `@web` scenarios
- "Native" means files under `native/` or `mobile/`, or tagged with `@native` scenarios
- "Both" means the agent looks at both web and native to check consistency
- "Part" means partial context (for example, Gherkin agent gets Jira AC but not full ticket details)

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

### Verdict Timing

After Phase 1 completes, calculate, record, and communicate the core verdict immediately.

- If Phase 2 is skipped, the core verdict becomes the final verdict.
- If Phase 2 runs, continue building the final report, but do not delay communicating the core verdict.
- Phase 2 can upgrade the final verdict only when it finds a uniquely severe issue that is not a duplicate of an existing Phase 1 finding.

### Agent Dispatch Details

For each agent below, construct a prompt that includes:

1. The agent's instructions from `.codex/agents/qa-review-<agent-name>-agent.md`
2. Only the relevant files/context per the Context Matrix
3. Specific guidance on what to focus on

#### Agent 1: Gherkin

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4-mini"`, `reasoning_effort: "low"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-gherkin-agent.md`
- All changed `.feature` files content and diffs
- `.gherkin-lintrc` content (for tag and pattern validation)
- Jira AC (if available) for checking scenario coverage against requirements
- List of all feature files for context

#### Agent 2: Cucumber

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-cucumber-agent.md`
- All changed `*.steps.ts` files content and diffs
- Support files content (World, hooks, utilities)
- List of all step definition files for context

#### Agent 3: Page Object

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-page-object-agent.md`
- All changed `*.page.ts` files content and diffs
- All changed `*.factories.ts` files content and diffs
- List of page objects and factories for context

#### Agent 4: Selectors

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4-mini"`, `reasoning_effort: "low"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-selectors-agent.md`
- All changed selector files (`selectors/**/*.ts`, `**/*.selectors.ts`)
- Page object files that use selectors (for usage context)
- List of all selector files for context

#### Agent 5: Test Quality

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-test-quality-agent.md`
- All changed `*.steps.ts` files
- All changed `*.page.ts` files
- Support files (for checking wait strategies, error handling patterns)
- List of known flaky tests (if tracked)

#### Agent 6: Coverage

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4-mini"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-coverage-agent.md`
- All changed `.feature` files
- All changed `*.steps.ts` files (to identify what's being tested)
- All changed `*.page.ts` files (to identify new features)
- Test inventory (platform distribution, priority tags, feature areas)
- Jira ticket data (for comparing against acceptance criteria)

#### Agent 7: TypeScript

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-typescript-agent.md`
- All changed `.ts` files (steps, pages, factories, selectors, support, config)
- TypeScript configuration files (tsconfig.json)
- List of type definition files

#### Agent 8: Playwright (conditional)

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Skip if no web test files changed.**

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-playwright-agent.md`
- Web step files (`steps/web/**/*.steps.ts` or similar)
- Web page objects (`pages/web/**/*.page.ts`)
- Web selectors (`selectors/web/**/*.ts`)
- List of web-specific test files

#### Agent 9: Appium (conditional)

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Skip if no native test files changed.**

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-appium-agent.md`
- Native step files (`steps/native/**/*.steps.ts` or `steps/mobile/**/*.steps.ts`)
- Native page objects (`pages/native/**/*.page.ts`)
- Native selectors (`selectors/native/**/*.ts`)
- List of native-specific test files

#### Agent 10: Cross-Platform

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-cross-platform-agent.md`
- ALL changed feature files (to check @web and @native coverage)
- Both web and native step files (to compare implementations)
- Both web and native page objects (to check consistency)
- Both web and native selectors (to verify proper separation)
- Factory files (to verify proper abstraction)

#### Agent 11: Best Practices

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-best-practices-agent.md`
- ALL changed files (security concerns, code quality can appear anywhere)
- Config files (for checking test organization, CI/CD setup)
- List of all changed files with their types

#### Agent 12: Code Quality

Spawn with `agent_type: "explorer"`, `model: "gpt-5.4"`, `reasoning_effort: "medium"`.

**Prompt includes:**

- Agent instructions from `.codex/agents/qa-review-code-quality-agent.md`
- All changed `*.steps.ts` files
- All changed `*.page.ts` files
- Adapter/driver files changed (for force-click and workaround patterns)
- Support files (for swallowed error and fallback patterns)

**Focus:** Design intent and failure visibility, not syntax or type errors. Ask "why" for every force interaction, workaround, and silent fallback. Flag timing-based decisions, DRY violations within the diff, and guard clause inversions. Do NOT duplicate issues already owned by TypeScript, Playwright, Test Quality, or Page Object agents.

## Step 6: Aggregate & Deduplicate Results

Collect all agent responses. Each agent returns a structured section with:

- Findings (severity, file:line, description, why, fix)
- Verdict: PASS, NEEDS FIXES, PARTIAL, or N/A

### Deduplication

Multiple agents may flag the same file:line for overlapping concerns. Before outputting the final report, **deduplicate and consolidate** findings using these explicit rules:

#### Exact duplicates

Two findings are duplicates if they reference the **same file:line AND the same underlying issue** (even if described from different angles). Examples:

- TypeScript flags "unhandled promise rejection" AND Cucumber flags "missing try-catch" on same line → **merge**
- Playwright flags "page.waitForTimeout()" AND Test Quality flags "fixed sleep instead of conditional wait" on same line → **merge**
- Selectors flags "XPath with absolute path" AND Test Quality flags "brittle selector" on same line → **merge**

**Merge procedure:**

1. Elevate to the **highest severity** of either finding
2. Combine both **Why** explanations into a single entry
3. Use the most **actionable Fix** suggestion
4. Tag with both section names, for example, `[TypeScript + Cucumber]`
5. Place the merged finding in the **lower-numbered section** (for example, Cucumber=2 beats TypeScript=7; Selectors=4 beats Test Quality=5)
6. Remove the finding from the higher-numbered section entirely

#### Near-duplicates

If two findings reference the **same file, lines within ±2 of each other, and the same pattern** (for example, "missing await" on adjacent methods), apply the same merge procedure as exact duplicates.

#### Non-overlapping findings

Findings on the same file but describing genuinely different issues remain separate in their respective agent sections.

### Known Overlap Zones

These agent pairs commonly produce duplicates. Check carefully:

- **TypeScript + Cucumber** on step files → merge to Cucumber (section 2) if same issue; keep separate if different concerns (types vs World usage)
- **Playwright + Selectors** on web selectors → merge to Selectors (section 4)
- **Appium + Selectors** on native selectors → merge to Selectors (section 4)
- **Playwright + Test Quality** on wait patterns → merge to Test Quality (section 5)
- **Appium + Test Quality** on wait patterns → merge to Test Quality (section 5)
- **Test Quality + Page Object** on reliability patterns → keep both unless identical
- **Page Object + Selectors** on selector injection → keep in Page Object (section 3, owns architecture)
- **Cucumber + Page Object** on World/page integration → keep in Cucumber (section 2, owns integration)
- **Best Practices + any specific agent** → prefer the specific agent's lower-numbered section
- **Code Quality + Test Quality** on flakiness → Code Quality owns design-level determinism (timing-based decisions); Test Quality owns wait-strategy symptoms, so keep both if they flag different aspects
- **Code Quality + Playwright** on force clicks → merge to Code Quality (section 12); the "why force?" root-cause question supersedes the API-misuse finding
- **Code Quality + TypeScript** on swallowed errors → merge to Code Quality if the issue is a silent fallback design pattern; keep in TypeScript if it's a missing type annotation or untyped catch

### Verdict Logic

Calculate the core verdict from Phase 1 findings first, then calculate the final verdict after any Phase 2 findings are merged in:

- **NEEDS FIXES** if:
    - Any agent returned NEEDS FIXES
    - Any CRITICAL severity issue exists
    - Any HIGH severity issue exists (if verdict-threshold is `high`)
    - Any MEDIUM severity issue exists (if verdict-threshold is `medium`)
- **PARTIAL** if only MEDIUM/LOW issues exist
- **PASS** otherwise

If Phase 2 runs, only let it change the final verdict when it introduces a non-duplicate issue that is severe enough to cross the configured threshold.

### Count Severities

Count severity totals across all agents (after deduplication):

- Critical: X
- High: X
- Medium: X
- Low: X

## Step 7: Format and Output Report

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
- If git fetch fails, try using local `<base-branch>` without `origin/` prefix
- If no files changed, output "No changes detected" and exit
- If linters are not installed, note it in the Lint Results section but continue with agent review
- Always produce a report, even if partial
- If config file is missing or malformed, use defaults and note the issue

## Notes

- The orchestrator should minimize its own context usage by using `spawn_agent` with narrow per-agent prompts and collecting structured output, rather than pasting full review passes into the main thread
- Agent output files should be polled periodically (every 5-10 seconds) to check completion
- Deduplication is critical for report readability. Many agents will identify overlapping concerns.
- The report should be actionable: every finding must have a concrete fix suggestion
- Platform separation is a core principle: web vs native must be properly abstracted
