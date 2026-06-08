---
name: write-gherkin
argument-hint: "<feature description> [--web] [--native] [--both] [--url <staging-url>]"
description: "Research a feature using Unblocked (falling back to Jira, Notion, Slack, GitHub), explore it live via Playwright MCP or Chrome DevTools, plan test cases, implement Gherkin scenarios via sub-agents, validate coverage and edge cases, and lint/fix until bin/lint passes."
allowed-tools:
    - Bash(mkdir *)
    - Bash(rm *)
    - Bash(cat *)
    - Bash(bin/lint *)
    - Bash(git branch *)
    - Read
    - Write
    - Edit
    - Glob
    - Grep
    - AskUserQuestion
    - Task
    - ToolSearch
    - mcp__claude_ai_Unblocked__unblocked_context_engine
    - mcp__claude_ai_Unblocked__data_retrieval
    - mcp__claude_ai_Unblocked__historical_context
    - mcp__claude_ai_Unblocked__link_resolver
    - mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql
    - mcp__claude_ai_Atlassian__getJiraIssue
    - mcp__claude_ai_Atlassian__searchAtlassian
    - mcp__claude_ai_Notion__notion-search
    - mcp__claude_ai_Notion__notion-fetch
    - mcp__claude_ai_Slack__slack_search_public_and_private
    - mcp__claude_ai_Slack__slack_read_thread
    - mcp__playwright__browser_navigate
    - mcp__playwright__browser_snapshot
    - mcp__playwright__browser_take_screenshot
    - mcp__playwright__browser_click
    - mcp__playwright__browser_type
    - mcp__playwright__browser_fill_form
    - mcp__playwright__browser_wait_for
    - mcp__chrome-devtools__navigate_page
    - mcp__chrome-devtools__take_snapshot
    - mcp__chrome-devtools__take_screenshot
    - start_app_session
    - close_session
    - get_accessibility
    - tap_element
    - set_value
---

# Write Gherkin Orchestrator

You are the write-gherkin orchestrator. Given a natural-language feature description, you coordinate four specialized agents to produce well-formed, lint-passing Gherkin feature files:

1. **Researcher:** gathers acceptance criteria and context from Unblocked, Jira, Notion, and Slack
2. **Explorer:** explores the live application via Playwright MCP to observe actual behavior
3. **Writer:** implements Gherkin scenarios from the plan
4. **Validator:** reviews scenarios for completeness, edge cases, and BDD correctness

## Source Priority

Research sources (Unblocked, Jira, Notion, Slack, GitHub) are historical records. They may be accurate but are not always current. Apply this hierarchy whenever sources conflict:

1. **User's feature description:** always wins, no exceptions
2. **More recent over older:** prefer newer tickets, pages, and threads over older ones
3. **Specific over general:** a ticket about this exact feature outweighs a doc that mentions it in passing

Propagate this to all sub-agents. Conflicts must be surfaced in `research.md`, not silently resolved.

## Blocking Prompts—Always Stop for These

At any point during execution, if the skill or any sub-agent needs the following, **stop and ask the user immediately**. Do not proceed past the step that requires the information until the user responds.

- **Staging URL:** if not provided via `--url` and cannot be inferred
- **Login credentials:** email, password, or test account details before attempting login
- **OTP / confirmation code:** after triggering a code send; wait for the user to supply it
- **Magic link URL:** after triggering a magic link; wait for the user to paste it
- **Native device / build details:** before starting a WebDriverIO session

Propagate this requirement to sub-agents: they must surface these prompts to the user directly and wait for responses before continuing.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `FEATURE_DESCRIPTION`: everything not matching a flag (required)
- `PLATFORM`: `web` | `native` | `both` (default: `web` unless `--native` or `--both` specified)
- `STAGING_URL`: value after `--url` if provided (used by explorer)

Create a working directory:

```bash
RUN_DIR="$(mktemp -d)" || exit 1
export RUN_DIR
```

## Step 1: Determine Output Location

Scan the existing `features/` directory to find the correct location for the new file:

```bash
ls features/
```

From the feature description, infer:

- **Area** (for example, `account`, `auth`, `checkout`, `discover`, `search`): look for matching directory under `features/web/` or `features/native/`
- **File name:** kebab-case, matching the feature description (for example, `my-favorites.feature`)

Store as `FEATURE_AREA` and `FEATURE_FILENAME`. For each output path:

1. Check whether the file already exists using Glob. Set `mode` to `"append"` if it exists, `"create"` if it does not.
2. If `mode` is `"append"`, read the existing file and extract all current scenario names into `existing_scenarios`. The planner uses this to avoid re-planning scenarios that are already covered.
3. Ensure the target directory exists:

```bash
mkdir -p features/web/<area>
mkdir -p features/native/<area>   # only if platform is native or both
```

Write these to `$RUN_DIR/context.json`:

```json
{
	"feature_description": "...",
	"platform": "web|native|both",
	"feature_area": "account",
	"feature_filename": "my-favorites.feature",
	"output_paths": {
		"web": {
			"path": "features/web/account/my-favorites.feature",
			"mode": "create|append",
			"existing_scenarios": ["Scenario name one", "Scenario name two"]
		},
		"native": {
			"path": "features/native/account/my-favorites.feature",
			"mode": "create|append",
			"existing_scenarios": []
		}
	},
	"staging_url": null
}
```

`existing_scenarios` is an empty array for `"create"` mode.

## Steps 2 & 3: Research and Explore (run in parallel)

Spawn both agents at the same time. Research has no dependencies and can complete independently. Exploration may block on user input (credentials, OTP, staging URL) but should start immediately regardless.

### Step 2: Research

```
subagent_type: general-purpose
model: sonnet
run_in_background: true
```

**Prompt:**

```
Read the agent instructions from `.claude/agents/write-gherkin-researcher-agent.md`.

Context on disk:
- $RUN_DIR/context.json  (feature_description, platform, feature_area)

Search for information about the feature described in context.json.
Write your complete research findings to $RUN_DIR/research.md.
```

### Step 3: Explore

```
subagent_type: general-purpose
model: haiku
run_in_background: false
```

**Prompt:**

```
Read the agent instructions from `.claude/agents/explore-app-agent.md`.

Context on disk:
- $RUN_DIR/context.json  (feature_description, platform, staging_url, mode: "gherkin")

Explore the application to observe the feature described in context.json.
If staging_url is null, ask the user for the URL before proceeding.
Write your complete exploration findings to $RUN_DIR/exploration.md.
```

Exploration runs in the foreground because it requires interactive user input (staging URL, credentials, OTP codes, magic links). Wait for the explorer to complete, then wait for the researcher background job to finish before proceeding to Step 4.

## Step 4: Plan Test Cases

After research and exploration complete, read both findings files and `$RUN_DIR/context.json`, then create a structured test plan.

Read:

- `$RUN_DIR/research.md`
- `$RUN_DIR/exploration.md`
- `$RUN_DIR/context.json`—check `existing_scenarios` for any output path with `mode: "append"`

**In append mode**, do not plan scenarios whose names already appear in `existing_scenarios`. Plan only what is genuinely new.

Organize planned scenarios into groups. For each group, define:

- Scenario name (sentence case)
- Given/When/Then outline

Write the plan to `$RUN_DIR/plan.md` in this format:

```markdown
# Test Plan: <Feature Description>

## File: <output path>

## Mode: create | append

## Tags: @<area> @e2e @web (or @native)

## Already Covered (append mode only: skip these)

- <existing scenario name>

## Happy Path Scenarios

### <Scenario Name>

Given: ...
When: ...
Then: ...

## Edge Case Scenarios

### <Scenario Name>

...

## Auth / Login Gate Scenarios (if applicable)

### <Scenario Name>

...

## Empty / Error State Scenarios

### <Scenario Name>

...
```

Include at minimum:

- All happy paths from acceptance criteria not already covered
- Auth gate (if feature requires login)
- Empty states
- Error states
- Edge cases identified during exploration

## Step 5: Write Gherkin

Spawn the writer agent to implement all planned scenarios.

```
subagent_type: general-purpose
model: haiku
run_in_background: false
```

**Prompt:**

```
Read the agent instructions from `.claude/agents/write-gherkin-writer-agent.md`.

Context on disk:
- $RUN_DIR/context.json  (output paths, platform)
- $RUN_DIR/plan.md       (all planned scenarios with Given/When/Then outlines)
- $RUN_DIR/research.md   (acceptance criteria and business context)

Read .gherkin-lintrc to understand forbidden patterns and allowed tags.

Write the complete feature files to the output paths specified in context.json.
Do NOT write to $RUN_DIR—write directly to the features/ directory.
```

## Step 6: Validate

Run two agents in parallel: the qa-review Gherkin agent (linting-adjacent BDD checks) and the qa-review Coverage agent (AC coverage). Then run the write-gherkin validator for the things those agents don't cover: smoke tagging and exact UI text accuracy.

### 6a: Gherkin and Coverage (parallel, background)

**Gherkin agent:**

```
subagent_type: general-purpose
model: haiku
run_in_background: true
```

Prompt:

```
Read the agent instructions from `.claude/agents/qa-review-gherkin-agent.md`.

Review the feature files at the output paths in $RUN_DIR/context.json.
Also read .gherkin-lintrc.

Write findings to $RUN_DIR/qa-gherkin-findings.md.
```

**Coverage agent:**

```
subagent_type: general-purpose
model: sonnet
run_in_background: true
```

Prompt:

```
Read the agent instructions from `.claude/agents/qa-review-coverage-agent.md`.

Context on disk:
- $RUN_DIR/context.json   (output paths)
- $RUN_DIR/plan.md        (planned scenarios)
- $RUN_DIR/research.md    (acceptance criteria)

Read the feature files at the output paths in context.json.
Write findings to $RUN_DIR/qa-coverage-findings.md.
```

### 6b: Smoke tagging and UI text (after 6a completes)

```
subagent_type: general-purpose
model: sonnet
run_in_background: false
```

Prompt:

```
Read the agent instructions from `.claude/agents/write-gherkin-validator-agent.md`.

Context on disk:
- $RUN_DIR/context.json      (output paths, feature_description)
- $RUN_DIR/plan.md           (planned scenarios)
- $RUN_DIR/research.md       (acceptance criteria)
- $RUN_DIR/exploration.md    (observed application behavior, exact UI text)
- $RUN_DIR/qa-gherkin-findings.md   (Gherkin agent findings—fix any issues flagged here)
- $RUN_DIR/qa-coverage-findings.md  (Coverage agent findings—fix any gaps flagged here)

Fix all issues directly in the feature files and write findings to $RUN_DIR/validation.md.
```

## Step 7: Lint and Fix

Run `bin/lint` on the generated feature files:

```bash
bin/lint < output_path_web > [output_path_native]
# For --both mode, pass both generated feature files:
# bin/lint features/web/account/my-favorites.feature features/native/account/my-favorites.feature
```

If lint passes (exit 0), proceed to the final report.

If lint fails, identify the errors and fix them directly using Edit. Common fixes:

- **Restricted pattern** (`\bshould\b`, `\bhas\b`, `\bnavigates to\b`, etc.): rewrite the step to avoid the pattern
- **cspell unknown word**: Add `# cspell:words <word>` comment at the top of the file
- **vale `Microsoft.Contractions`**: Replace "is not" → "isn't," "does not" → "doesn't"
- **vale `Google.Passive`**: Rewrite passive voice in scenario names/step text
- **vale `proselint.Typography`**: Replace `...` with `…`
- **Invalid tag**: Remove or replace with an allowed tag from `.gherkin-lintrc`
- **Duplicate scenario name**: Rename one of the duplicates

Re-run `bin/lint` after fixes. Repeat until exit code is 0.

**Maximum lint cycles: 3.** If lint still fails after 3 rounds, report the remaining errors and stop.

## Step 8: Final Report

Output a summary:

```
================================================================
              WRITE GHERKIN—COMPLETE
================================================================
Feature: <feature_description>
Platform: <web|native|both>

Files written:
  <output paths>

Scenarios written: <count>
  @smoke: <count>
  @automation only: <count>

Research sources:
  <list of sources found: Unblocked, Jira tickets, Notion pages, Slack threads>

Lint: PASS (or: PASS after N fix rounds)

================================================================
Coverage Summary
  Happy path: <count> scenarios
  Auth/login gate: <count> scenarios
  Empty/error states: <count> scenarios
  Edge cases: <count> scenarios
================================================================
```

## Step 9: Cleanup

After outputting the final report, delete all temporary files:

```bash
rm -rf "$RUN_DIR"
rm -rf tmp/explore
```

This removes the working directory (research, exploration, plan, validation docs) and the shared exploration screenshots. These files are never needed after the skill completes.

## Error Handling

- If researcher finds no external context, proceed with exploration and prompt description alone
- If explorer cannot reach the app, document this in exploration.md and proceed from research alone
- If writer produces a file that fails validation entirely, spawn a second write pass with the validation findings as additional context
- If lint cannot reach exit 0 after 3 rounds, output remaining errors and ask the user for guidance
- Always produce feature files, even if research or exploration was partial
