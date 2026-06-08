# Batch Review Skill

Efficiently review multiple GitHub PRs using the qa-review system and post findings as comments.

## Usage

```bash
# Review all open PRs
/batch-review all

# Review specific PRs
/batch-review 105 104 103

# Review newest 5 PRs
/batch-review --newest 5
```

## What It Does

For each PR:

1. ✅ Fetches PR metadata and diff
2. ✅ Runs core review agents first and computes a blocking verdict
3. ✅ Runs enrichment agents only when the diff warrants them
4. ✅ Aggregates and deduplicates findings
5. ✅ Posts concise comment to PR on GitHub
6. ✅ Generates summary report

## Performance

- **Per PR:** Faster for routine single-platform diffs because enrichment agents are conditional
- **26 PRs:** ~2-3 hours total
- Core agents run first within each PR, then enrichment agents only when applicable
- PRs processed sequentially (avoids API limits)

## GitHub Comments

Each PR receives a comment with:

✅ **PASS verdict:**

```markdown
## 🤖 Automated QA Review

**Verdict:** PASS
✅ All quality checks passed! No critical or high priority issues found.
```

⚠️ **PARTIAL verdict:**

```markdown
## 🤖 Automated QA Review

**Verdict:** PARTIAL
**Issues:** Critical: 0 | High: 0 | Medium: 3 | Low: 2

### 💡 Suggestions

- Fix suggestions for medium issues
```

🔴 **NEEDS FIXES verdict:**

```markdown
## 🤖 Automated QA Review

**Verdict:** NEEDS FIXES
**Issues:** Critical: 2 | High: 5 | Medium: 1 | Low: 0

### 🔴 Critical Issues

- **file:line** — Issue description
    - Why: Impact explanation
    - Fix: Concrete solution

### ⚠️ High Priority

- List of high priority issues
```

## Summary Report

After all PRs reviewed:

```markdown
# Batch Review Summary

## Overview

| PR   | Title | Verdict     | Critical | High | Medium | Low |
| ---- | ----- | ----------- | -------- | ---- | ------ | --- |
| #105 | ...   | NEEDS FIXES | 2        | 3    | 1      | 0   |
| #104 | ...   | PASS        | 0        | 0    | 0      | 0   |

## Action Items

- PRs requiring immediate attention
- PRs with high priority issues
- PRs ready to merge
```

## Configuration

Uses `.claude/qa-review-config.md`:

- `verdict-threshold`: high (default)
- `skip-agents`: none (default)

The batch skill should stay at parity with `qa-review`: the blocking verdict comes from the core pass set, while Cross-Platform, Best Practices, and Code Quality are enrichment passes for broader diffs.

## Requirements

- GitHub CLI installed and authenticated: `gh auth status`
- Write access to post PR comments
- Same requirements as qa-review skill

## Error Handling

- Skips PRs that fail to fetch
- Continues if agent fails
- Saves comments to files if posting fails
- Always completes all PRs in list

## See Also

- [QA Review Skill](../qa-review/README.md) - Single PR review
- [PR Review Guide](../qa-review/PR_REVIEW_GUIDE.md) - PR review without checkout
