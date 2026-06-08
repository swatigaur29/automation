# Reviewing GitHub PRs Without Checkout

The qa-review skill supports reviewing GitHub Pull Requests without checking them out locally. This is useful for:

- Reviewing PRs from other contributors
- Quick reviews without disrupting your working tree
- Reviewing PRs before they're merged
- Reviewing multiple PRs in succession

## Usage

### Basic PR Review

```bash
/qa-review --pr 123
```

This will:

1. Fetch PR #123 metadata from GitHub
2. Get the PR diff using `gh pr diff`
3. Run the core review agents first, then enrichment agents only when the diff warrants them
4. Generate a comprehensive report

### Alternative Syntax

```bash
/qa-review        #123         # Short syntax
/qa-review PR-123 # Explicit PR prefix
```

## How It Works

### 1. PR Metadata Fetching

```bash
gh pr view 123 --json number,title,author,baseRefName,headRefName,files
```

This retrieves:

- PR number and title
- Author information
- Base branch (for example, `main`)
- Head branch (for example, `feature/new-checkout`)
- List of changed files

### 2. Diff Retrieval

```bash
gh pr diff 123
```

This gets the complete diff of all changes in the PR.

### 3. File Content Access

For each changed file, the skill fetches the file content from the PR's head branch:

```bash
gh api repos/:owner/:repo/contents/<file_path>?ref=<head_branch>
```

### 4. Agent Review

The PR review follows the same two-phase policy as local review.

Core agents run first:

- Gherkin Agent - Feature files
- Cucumber Agent - Step definitions
- Page Object Agent - Page objects and factories
- Selectors Agent - Selector files
- Test Quality Agent - Wait patterns and determinism
- Coverage Agent - Test coverage gaps
- TypeScript Agent - Type safety
- Playwright Agent - Web automation (if applicable)
- Appium Agent - Native automation (if applicable)

Enrichment agents run only when the diff justifies them:

- Cross-Platform Agent - Platform consistency
- Best Practices Agent - General quality
- Code Quality Agent - Design intent and silent failure patterns

## Report Format

The PR review report includes PR-specific metadata:

```text
================================================================
                QA AUTOMATION REVIEW REPORT
================================================================
PR: #123 — Add PayPal checkout support
Author: john.doe
Base: main → Head: feature/paypal-checkout
Ticket: MWEB-1234 — Add PayPal checkout
Files changed: 12
  Feature files: 3
  Step definitions: 4
  Page objects: 3
  Selectors: 2
================================================================

--- 0. LINT RESULTS ---
Note: Linters skipped (PR review mode - files not checked out locally)

--- 1-12. AGENT REVIEWS ---
[Detailed findings from each agent]

================================================================
SUMMARY
  Critical: 2 | High: 5 | Medium: 3 | Low: 1
  OVERALL: NEEDS FIXES
================================================================
```

## Limitations

### Linters Not Available

Linters (gherkin-lint, biome, cspell) require local files and cannot run in PR review mode. The report will note:

````text
--- 0. LINT RESULTS ---
Note: Linters skipped (PR review mode - files not checked out locally)
```text

**Workaround**: If linter results are critical, you can:

1. Checkout the PR: `gh pr checkout 123`
2. Run the review: `/qa-review`

### Requires GitHub CLI

PR review mode requires the GitHub CLI (`gh`) to be installed and authenticated:

```bash
# Install gh (if not installed)
brew install gh

# Authenticate
gh auth login

# Verify
gh --version
gh auth status
````

### Repository Access

You must have read access to the repository to fetch PR data.

## Use Cases

### 1. Pre-Merge Review

Review a PR before approving and merging:

```bash
/qa-review --pr 123
```

### 2. Review Multiple PRs

Quickly review several PRs without changing branches:

```bash
/qa-review --pr 120
/qa-review --pr 121
/qa-review --pr 122
```

### 3. Review External Contributions

Review PRs from external contributors without affecting your local branch:

```bash
/qa-review --pr 150
```

### 4. Continuous Review

Set up a workflow to review PRs as they're updated:

```bash
# Review PR when opened
/qa-review --pr 123

# Review again after updates
/qa-review --pr 123
```

## Ticket ID Extraction

The skill will attempt to extract a ticket ID from:

1. PR title (for example, "MWEB-1234: Add PayPal checkout")
2. Head branch name (for example, "feature/MWEB-1234-paypal")

This ticket ID is used to:

- Fetch Jira context (if Jira MCP is available)
- Include in the report header
- Provide context to Coverage and Gherkin agents

## Configuration

PR review mode uses the same configuration as local mode:

`.claude/qa-review-config.md`:

```text
base-branch: main # Not used in PR mode (uses PR's base)
verdict-threshold: high # Applies to PR reviews
skip-agents: # Applies to PR reviews
run-linters: true # Ignored in PR mode
```

Model routing remains per-agent in PR mode:

- `haiku`: Gherkin, Selectors, Merge
- `sonnet`: Coverage and the semantic reviewers

## Troubleshooting

### "gh: command not found"

Install the GitHub CLI:

```bash
brew install gh
```

### "Could not resolve to a PullRequest"

- Verify the PR number is correct
- Check you have access to the repository
- Ensure you're in the correct repository directory

### "Not authenticated"

Authenticate with GitHub:

```bash
gh auth login
```

### Slow Performance

PR review involves multiple GitHub API calls and can be slower than local review:

- Fetching PR metadata: about 1 second
- Fetching diff: about 2 seconds
- Fetching file contents: about 1 second per file
- Core agent reviews: ~3-5 minutes for a typical PR
- Enrichment agents: additional time only when the diff warrants them

**Total**: usually faster for single-platform or narrow PRs, with broader changes taking longer

### Rate Limiting

GitHub API has rate limits:

- Authenticated: 5000 requests/hour
- Each PR review uses ~10-20 API calls

If you hit rate limits:

```bash
gh api rate_limit
```

## Comparison: PR Mode vs Local Mode

| Feature               | PR Mode             | Local Mode           |
| --------------------- | ------------------- | -------------------- |
| **Linters**           | ❌ Skipped          | ✅ Full support      |
| **Agent reviews**     | ✅ Full support     | ✅ Full support      |
| **Speed**             | ~5-7 min            | ~3-5 min             |
| **Working tree**      | ✅ Unchanged        | ⚠️ Must checkout     |
| **Multiple PRs**      | ✅ Easy             | ⚠️ Requires checkout |
| **Ticket extraction** | ✅ From PR metadata | ✅ From branch       |
| **Jira integration**  | ✅ Supported        | ✅ Supported         |

## Best Practices

1. **Use PR mode for quick reviews**: When you just need agent feedback without linters
2. **Use local mode for final review**: When you need full linter output before merge
3. **Review early**: Use PR mode to review PRs as soon as they're opened
4. **Combine with CI**: Use PR mode as a complement to CI checks, not a replacement
5. **Comment findings**: Copy critical findings to PR comments for the author

## Examples

### Example 1: Quick Review

```bash
# Someone opens PR #125
/qa-review --pr 125

# Review shows 2 CRITICAL issues
# Copy findings to PR comment
# Request changes
```

### Example 2: Pre-Merge Check

```bash
# PR #130 is approved, before merging:
/qa-review --pr 130

# Review shows PASS
# Safe to merge
```

### Example 3: Comprehensive Review

```bash
# First pass: PR mode for agent reviews
/qa-review --pr 135

# Findings look good, checkout for linter verification
gh pr checkout 135
/qa-review

# All checks pass, approve and merge
```
