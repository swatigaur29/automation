---
name: batch-review
argument-hint: "[all | PR-NUMBER PR-NUMBER ...]"
description: "Review multiple GitHub PRs in batch and post findings as comments. Efficiently processes multiple PRs using the qa-review orchestrator."
allowed-tools:
    - Bash(git *)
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
---

# cspell:words rovo getjiraissue

# Batch PR Review Skill

Review multiple GitHub PRs using the qa-review system and post findings as comments.

## Usage

```bash
/batch-review all         # Review all open PRs
/batch-review 105 104 103 # Review specific PRs
/batch-review --newest 5  # Review 5 newest PRs
```

## Workflow

### Step 1: Determine PR List

**If argument is "all":**

```bash
gh pr list --state open --json number --jq '.[].number'
```

**If argument is "--newest N":**

```bash
gh pr list --state open --limit N --json number --jq '.[].number'
```

**If arguments are PR numbers:**
Use the provided list.

Store as `PR_LIST`.

### Step 2: Load Configuration

Read `.claude/qa-review-config.md`:

- `verdict-threshold` (default: high)
- `skip-agents` (default: none)

**Note:** `agent-model` is no longer a single global setting. Models are assigned per agent (see Step 3b).

### Step 3: Review Each PR (sequentially)

PRs are processed one at a time to avoid overwhelming the GitHub API.

For each PR number in `PR_LIST`:

#### 3a. Fetch PR Metadata

```bash
gh pr view number,title,author,baseRefName,headRefName,files,url < number > --json
```

Store: `PR_NUMBER`, `PR_TITLE`, `PR_AUTHOR`, `BASE_BRANCH`, `HEAD_BRANCH`, `PR_URL`

#### 3b. Prepare Per-PR Temp Directory

Each PR uses a namespaced temp directory to avoid collisions between concurrent or sequential runs:

```bash
mkdir -p /tmp/qa-review/pr-<PR_NUMBER>
```

All temp files for this PR are written under `/tmp/qa-review/pr-<PR_NUMBER>/`.

#### 3c. Get Diff and Write to Disk

```bash
# Get PR diff and write to disk
gh pr diff <PR_NUMBER> > /tmp/qa-review/pr-<PR_NUMBER>/diff.txt

# Get changed files list
gh pr view <PR_NUMBER> --json files --jq '.files[].path'
```

Partition changed files into categories:

- **feature_files**: `**/*.feature`
- **step_files**: `**/*.steps.ts`
- **page_object_files**: `**/*.page.ts`
- **page_factory_files**: `**/*.factories.ts`
- **selector_files**: `selectors/**/*.ts`, `**/*.selectors.ts`
- **support_files**: `support/**/*.ts`, hooks, World, utilities
- **config_files**: `*config*.ts`, `*config*.js`, `.gherkin-lintrc`, `cucumber.json`, etc.
- **other_ts_files**: any other `.ts` files

Also partition web vs. native subsets:

- **web**: step_files, page_files, selector_files under `web/`
- **native**: step_files, page_files, selector_files under `native/` or `mobile/`

Write manifest to `/tmp/qa-review/pr-<PR_NUMBER>/manifest.json`:

```json
{
  "review_mode": "pr",
  "pr_number": 123,
  "head_branch": "feature/MWEB-456-checkout",
  "base_branch": "main",
  "jira_ticket_id": "MWEB-456",
  "total_changed_lines": 230,
  "categories": {
    "feature_files": [...],
    "step_files": [...],
    "page_object_files": [...],
    "page_factory_files": [...],
    "selector_files": [...],
    "support_files": [...],
    "config_files": [...],
    "other_ts_files": []
  },
  "web": {
    "step_files": [...],
    "page_files": [...],
    "selector_files": [...]
  },
  "native": {
    "step_files": [],
    "page_files": [],
    "selector_files": []
  }
}
```

#### Step 3, part d: Dispatch Review Agents in Two Phases

Spawn agents via the `Task` tool. Each agent:

- Reads `/tmp/qa-review/pr-<PR_NUMBER>/diff.txt` and `/tmp/qa-review/pr-<PR_NUMBER>/manifest.json` from disk
- Reads source files directly via `gh api` (PR mode, no checkout available):
    ```bash
    gh api repos/:owner/:repo/contents/ '.content' < path > ?ref= < HEAD_BRANCH > --jq | base64 -d
    ```
- Writes its complete findings to `/tmp/qa-review/pr-<PR_NUMBER>/<agent-slug>-findings.md`

Read agent instructions from `.claude/agents/qa-review-*.md`.

**Per-Agent Model Routing:**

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

**Skip logic:**

- Skip Playwright if no web test files changed
- Skip Appium if no native test files changed
- Skip Cross-Platform unless both web and native files changed, or shared factories/support abstractions changed
- Skip Best Practices unless the diff is broad enough to benefit from repo-wide quality review
- Skip Code Quality unless the diff touches support, drivers, adapters, factories, shared abstractions, or is large enough to justify architecture-level review
- Check `skip-agents` config before dispatching each agent

Run the review in two phases:

- Phase 1, core blockers: Gherkin, Cucumber, Page Object, Selectors, Test Quality, Coverage, TypeScript, plus Playwright or Appium when that platform changed
- Phase 2, enrichment: Cross-Platform, Best Practices, and Code Quality when the diff warrants them

After Phase 1 finishes, determine, record, and communicate the core verdict immediately. Allow Phase 2 to change the final verdict only when it introduces a non-duplicate issue that newly crosses the configured threshold.

**Agent dispatch template (for each agent):**

```
subagent_type: general-purpose
model: <see routing table above>
run_in_background: true

Read agent instructions from `.claude/agents/qa-review-<agent-name>-agent.md`.

Context on disk:
- Diff: /tmp/qa-review/pr-<PR_NUMBER>/diff.txt
- Manifest: /tmp/qa-review/pr-<PR_NUMBER>/manifest.json

Read the manifest to identify which files are relevant to your review domain.
Fetch file contents via:
  gh api repos/:owner/:repo/contents/<path>?ref=<HEAD_BRANCH> --jq '.content' | base64 -d

Write your complete findings to /tmp/qa-review/pr-<PR_NUMBER>/<agent-slug>-findings.md

Format:
---
agent: <Agent Name>
verdict: <PASS | NEEDS FIXES | PARTIAL | N/A>
---
<findings>
```

#### 3e. Merge and Deduplicate (Merge Agent)

After all review agents complete, spawn a single merge agent (run synchronously):

```
subagent_type: general-purpose
model: haiku
run_in_background: false
```

**Prompt:**

```
You are a findings merge agent. Deduplicate QA review findings for PR #<PR_NUMBER>.

Read ALL findings files from /tmp/qa-review/pr-<PR_NUMBER>/:
- gherkin-findings.md
- cucumber-findings.md
- page-object-findings.md
- selectors-findings.md
- test-quality-findings.md
- coverage-findings.md
- typescript-findings.md
- playwright-findings.md       (may not exist if skipped)
- appium-findings.md           (may not exist if skipped)
- cross-platform-findings.md
- best-practices-findings.md
- code-quality-findings.md

Deduplication rules:

**Exact duplicates** (same file:line AND same underlying issue):
- Elevate to the highest severity
- Combine both Why explanations
- Use the most actionable Fix
- Tag with both section names: [Agent1 + Agent2]
- Keep in the LOWER-NUMBERED section (e.g., Selectors=4 beats TypeScript=7)
- Remove from the higher-numbered section's file

**Near-duplicates** (same file, lines within ±2, same pattern):
- Apply the same merge rules

**Non-overlapping findings** (same file, different issues):
- Leave separate in their respective files

Known overlap zones:
- TypeScript + Cucumber on step files (keep in Cucumber=2 if same issue)
- Playwright + Selectors on web selectors (keep in Selectors=4)
- Appium + Selectors on native selectors (keep in Selectors=4)
- Playwright + Test Quality on wait patterns (keep in Test Quality=5)
- Appium + Test Quality on wait patterns (keep in Test Quality=5)
- Best Practices + any specific agent (keep in specific agent's lower-numbered section)

Write merged findings back to the SAME files, overwriting them.
```

#### 3f. Format GitHub Comment

Read the merged findings files and create a concise, actionable comment:

```markdown
## 🤖 Automated QA Review

**Verdict:** <PASS | PARTIAL | NEEDS FIXES>
**Issues:** Critical: X | High: X | Medium: X | Low: X

<if verdict is NEEDS FIXES>
### 🔴 Critical Issues
<for each CRITICAL finding>
- **<file>:<line>** — <description>
  - Why: <why>
  - Fix: <fix>
</for>

### ⚠️ High Priority

<for each HIGH finding>
- **<file>:<line>** — <description>
</for>
</if>

<if verdict is PARTIAL>
### 💡 Suggestions
<list top 3 MEDIUM findings>
</if>

<if verdict is PASS>
✅ **All quality checks passed!**

No critical or high priority issues found. Great work!
</if>

---

<details>
<summary>📊 Review Details</summary>

**Reviewed by core and enrichment review passes:**

- ✅ Gherkin/BDD - <verdict>
- ✅ Cucumber/Steps - <verdict>
- ✅ Page Objects - <verdict>
- ✅ Selectors - <verdict>
- ✅ Test Quality - <verdict>
- ✅ Coverage - <verdict>
- ✅ TypeScript - <verdict>
- ✅ Playwright - <verdict or N/A>
- ✅ Appium - <verdict or N/A>
- ✅ Cross-Platform - <verdict>
- ✅ Best Practices - <verdict>
- ✅ Code Quality - <verdict>

**Note:** Linters (gherkin-lint, biome, cspell) are skipped in PR review mode. Cross-Platform, Best Practices, and Code Quality are enrichment passes and may be N/A when the diff does not warrant them.

</details>

_🤖 Generated by [QA Review](../../.claude/skills/qa-review) automation_
```

#### 3g. Post Comment to GitHub

```bash
gh pr comment "<formatted_comment>" < number > --body
```

#### Step 3, part h: Log Progress

Output to console:

```
✅ PR #<number> reviewed - <verdict> (C:<count> H:<count> M:<count> L:<count>) - <PR_TITLE>
```

If posting fails, save to file `pr-<number>-review.md` and log error.

### Step 4: Generate Summary Report

After all PRs reviewed, create summary:

```markdown
# Batch Review Summary

**Date:** <timestamp>
**PRs Reviewed:** <count>

## Overview

| PR   | Title | Verdict     | Critical | High | Medium | Low |
| ---- | ----- | ----------- | -------- | ---- | ------ | --- |
| #105 | Title | NEEDS FIXES | 2        | 3    | 1      | 0   |
| #104 | Title | PASS        | 0        | 0    | 0      | 0   |
| ...  | ...   | ...         | ...      | ...  | ...    | ... |

## Summary by Verdict

- ✅ **PASS:** <count> PRs
- ⚠️ **PARTIAL:** <count> PRs
- 🔴 **NEEDS FIXES:** <count> PRs

## Action Items

### PRs Requiring Immediate Attention

<list PRs with CRITICAL issues>

### PRs with High Priority Issues

<list PRs with HIGH issues>

### PRs Ready to Merge

<list PRs with PASS verdict>

---

_Generated by batch-review automation_
```

Output this summary to console and optionally save to `batch-review-summary.md`.

## Error Handling

- If PR metadata fetch fails: Skip PR, log error, continue
- If agent fails: Record as ERROR in report, continue
- If agent findings file missing after completion: Treat section as ERROR
- If GitHub comment fails: Save to file, continue
- Always complete all PRs even if some fail
- Clean up `/tmp/qa-review/pr-<PR_NUMBER>/` after successfully posting the comment (optional)

## Performance Notes

- Each PR should finish faster for routine single-platform diffs because enrichment agents are conditional
- Core agents determine the blocking verdict before enrichment agents finish
- Agents run in parallel within each PR when applicable
- PRs are processed sequentially (to avoid overwhelming GitHub API)
- Total time scales with PR breadth; narrow PRs should be meaningfully faster than broad cross-platform changes
- Temp directories are namespaced per PR to prevent cross-PR collisions

## Configuration

Uses same config as qa-review skill (`.claude/qa-review-config.md`):

- `verdict-threshold`: Minimum severity for NEEDS FIXES
- `skip-agents`: Agents to skip

## Context Matrix (per qa-review)

Each agent receives specific file types (read from disk via manifest):

| Agent          | Feature | Steps  | Pages  | Factories | Selectors | Support | Config |
| -------------- | ------- | ------ | ------ | --------- | --------- | ------- | ------ |
| Gherkin        | All     | -      | -      | -         | -         | -       | Yes    |
| Cucumber       | -       | All    | -      | -         | -         | Yes     | -      |
| Page Object    | -       | -      | All    | All       | -         | -       | -      |
| Selectors      | -       | -      | All    | -         | All       | -       | -      |
| Test Quality   | -       | All    | All    | -         | -         | Yes     | -      |
| Coverage       | All     | All    | All    | -         | -         | -       | -      |
| TypeScript     | -       | All    | All    | All       | All       | Yes     | Yes    |
| Playwright     | -       | Web    | Web    | -         | Web       | -       | -      |
| Appium         | -       | Native | Native | -         | Native    | -       | -      |
| Cross-Platform | Both    | Both   | Both   | Both      | Both      | -       | -      |
| Best Practices | All     | All    | All    | All       | All       | Yes     | Yes    |
