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
    - Read
    - Glob
    - Grep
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

Read `.codex/qa-review-config.md`:

- `verdict-threshold` (default: high)
- `skip-agents` (default: none)

### Step 3: Review Each PR

For each PR number in `PR_LIST`:

#### 3a. Fetch PR Metadata

```bash
gh pr view number,title,author,baseRefName,headRefName,files,url < number > --json
```

Store:

- `PR_NUMBER`, `PR_TITLE`, `PR_AUTHOR`, `BASE_BRANCH`, `HEAD_BRANCH`, `PR_URL`

#### 3b. Run QA Review

Follow the full orchestrator workflow from `.codex/skills/qa-review/SKILL.md` in PR review mode:

1. **Get diff and files**

    ```bash
    gh pr diff <number>
    gh pr view <number> --json files --jq '.files[].path'
    ```

2. **Partition files** into categories:
    - feature_files, step_files, page_object_files, page_factory_files
    - selector_files, support_files, config_files, other_ts_files

3. **Read project config**
    - `.gherkin-lintrc`
    - Configuration files as needed

4. **Run the same two-phase review policy as `qa-review`**:
   Read agent instructions from `.codex/agents/qa-review-*.md`:
    - qa-review-gherkin-agent.md
    - qa-review-cucumber-agent.md
    - qa-review-page-object-agent.md
    - qa-review-selectors-agent.md
    - qa-review-test-quality-agent.md
    - qa-review-coverage-agent.md
    - qa-review-typescript-agent.md
    - qa-review-playwright-agent.md
    - qa-review-appium-agent.md
    - qa-review-cross-platform-agent.md
    - qa-review-best-practices-agent.md
    - qa-review-code-quality-agent.md

    Phase 1, core blockers:
    - Gherkin
    - Cucumber
    - Page Object
    - Selectors
    - Test Quality
    - Coverage
    - TypeScript
    - Playwright only when web files changed
    - Appium only when native files changed

    Phase 2, enrichment:
    - Cross-Platform only when both platforms or shared abstractions changed
    - Best Practices only for broad diffs
    - Code Quality only for support/driver/factory/shared-architecture changes or large diffs

    For each pass:
    - Pass only relevant file types per context matrix
    - Use the explicit per-agent model and reasoning routing from `.codex/skills/qa-review/SKILL.md`
    - Launch the pass with `spawn_agent`
    - Use `agent_type: "explorer"` for the read-only review passes
    - Collect structured results from each pass before merging findings

    After Phase 1 completes, determine, record, and communicate the core verdict immediately. Continue with Phase 2 only when it applies, and allow it to change the final verdict only for non-duplicate issues that newly cross the severity threshold.

5. **Aggregate results**
    - Collect all agent findings
    - Deduplicate overlapping findings
    - Count severities: Critical, High, Medium, Low
    - Determine verdict (PASS | PARTIAL | NEEDS FIXES)

#### 3c. Format GitHub Comment

Create concise, actionable comment:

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

_🤖 Generated by [QA Review](../../.codex/skills/qa-review) automation_
```

#### Step 3, part d: Post Comment to GitHub

```bash
gh pr comment <number> --body-file <comment-file>
```

#### 3e. Log Progress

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
- If GitHub comment fails: Save to file, continue
- Always complete all PRs even if some fail

## Performance Notes

- Each PR should finish faster for routine web-only or native-only diffs because enrichment passes are conditional
- Core passes determine the blocking verdict before enrichment passes finish
- Agents run in parallel within each PR when applicable
- PRs are processed sequentially (to avoid overwhelming GitHub API)
- Total time: ~5-7 minutes × number of PRs

## Configuration

Uses same config as qa-review skill (`.codex/qa-review-config.md`):

- `verdict-threshold`: Minimum severity for NEEDS FIXES
- `skip-agents`: Agents to skip

## Context Matrix (per qa-review)

Each agent receives specific file types:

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
| Code Quality   | -       | All    | All    | -         | -         | Yes     | -      |

## Deduplication

Apply these explicit merge rules when findings overlap:

**Exact duplicates** (same file:line AND same underlying issue):

1. Elevate to the **highest severity** of either finding
2. Combine both **Why** explanations into a single entry
3. Use the most **actionable Fix** suggestion
4. Tag with both section names, for example, `[TypeScript + Cucumber]`
5. Keep in the **lower-numbered section** (Cucumber=2 beats TypeScript=7; Selectors=4 beats Test Quality=5)
6. Remove from the higher-numbered section

**Near-duplicates** (same file, lines within ±2, same pattern):
Apply the same merge procedure as exact duplicates.

**Known overlap zones:**

- TypeScript + Cucumber on step files → merge to Cucumber (section 2) if same issue
- Playwright + Selectors on web selectors → merge to Selectors (section 4)
- Appium + Selectors on native selectors → merge to Selectors (section 4)
- Playwright + Test Quality on wait patterns → merge to Test Quality (section 5)
- Appium + Test Quality on wait patterns → merge to Test Quality (section 5)
- Test Quality + Page Object → keep both unless identical
- Best Practices + any specific agent → keep in specific agent's lower-numbered section
