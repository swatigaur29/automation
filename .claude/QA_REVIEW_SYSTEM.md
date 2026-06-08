# Claude Skills System - Complete Documentation

This document provides an overview of all Claude Code skills and agents in this repository.

## 📚 Documentation Index

### Core Skills

#### 1. Write Gherkin (`/write-gherkin`)

- **Orchestrator:** `.claude/skills/write-gherkin/SKILL.md`
- **Usage Guide:** `.claude/skills/write-gherkin/README.md`

**Purpose:** Author new Gherkin feature files from a natural-language description—research, live app exploration, plan, write, validate, and lint in one command.

**Usage:**

```bash
/write-gherkin <feature description>
/write-gherkin <feature description> --url <staging-url>
/write-gherkin <feature description> --native
/write-gherkin <feature description> --both
```

**Sub-agents:**

- `write-gherkin-researcher-agent.md`: gathers AC and context from Unblocked, Jira, Notion, Slack
- `write-gherkin-explorer-agent.md`: explores live app via Playwright MCP (web) / WebDriverIO MCP (native)
- `write-gherkin-writer-agent.md`: implements scenarios from the plan; handles create and append modes
- `write-gherkin-validator-agent.md`: checks coverage, BDD intent, exact UI text, and applies `@smoke` tags

#### 2. Automate Gherkin (`/automate-gherkin`)

- **Orchestrator:** `.claude/skills/automate-gherkin/SKILL.md`
- **Usage Guide:** `.claude/skills/automate-gherkin/README.md`

**Purpose:** Convert an existing Gherkin feature file into working automation code (step definitions, page objects, selectors) following repo conventions.

**Usage:**

```bash
/automate-gherkin features/web/account/my-favorites.feature
/automate-gherkin features/web/checkout/add-card.feature --url <staging-url>
/automate-gherkin features/native/account/my-favorites.feature --native
/automate-gherkin features/web/account/my-favorites.feature --no-explore
```

**Sub-agents:**

- `automate-gherkin-scanner-agent.md`: scans existing steps, page objects, and selectors for reuse
- `explore-app-agent.md` (shared): explores live app in `automation` mode for selectors and accessibility IDs
- `automate-gherkin-page-writer-agent.md`: writes selectors, page object methods, and factory functions
- `automate-gherkin-step-writer-agent.md`: writes step definitions mapped to page methods

#### 3. Single PR Review (`/qa-review`)

- **Orchestrator:** `.claude/skills/qa-review/SKILL.md`
- **Usage Guide:** `.claude/skills/qa-review/README.md`
- **PR Review Guide:** `.claude/skills/qa-review/PR_REVIEW_GUIDE.md`
- **Testing Guide:** `.claude/skills/qa-review/TEST_QA_REVIEW.md`

**Purpose:** Review a single PR comprehensively using 12 specialized agents

**Usage:**

```bash
/qa-review            # Review current branch
/qa-review TICKET-123 # Review with ticket context
/qa-review --pr 123   # Review GitHub PR without checkout
```

#### 4. Batch PR Review (`/batch-review`)

- **Orchestrator:** `.claude/skills/batch-review/SKILL.md`
- **Usage Guide:** `.claude/skills/batch-review/README.md`

**Purpose:** Review multiple PRs efficiently and post findings to GitHub

**Usage:**

```bash
/batch-review all         # Review all open PRs
/batch-review 105 104 103 # Review specific PRs
/batch-review --newest 5  # Review newest 5 PRs
```

### Agents

All agents located in `.claude/agents/`:

#### Write Gherkin Agents (4)

1. **write-gherkin-researcher-agent.md:** Unblocked/Jira/Notion/Slack research, conflict resolution
2. **write-gherkin-writer-agent.md:** Gherkin implementation, create/append mode
3. **write-gherkin-validator-agent.md:** Coverage, BDD semantics, exact UI text, smoke tagging
4. **explore-app-agent.md** (shared): Playwright MCP (web) / WebDriverIO MCP (native) live exploration; `gherkin` mode for UI copy, `automation` mode for selectors

#### Automate Gherkin Agents (3)

1. **automate-gherkin-scanner-agent.md:** scans existing steps, page objects, and selectors for reuse opportunities
2. **automate-gherkin-page-writer-agent.md:** implements selectors, page object methods, and factory functions
3. **automate-gherkin-step-writer-agent.md:** implements Cucumber step definitions mapped to page methods

#### QA Review Agents (12)

1. **qa-review-gherkin-agent.md:** BDD/Gherkin quality, linting compliance
2. **qa-review-cucumber-agent.md:** Step definitions, World context, hooks
3. **qa-review-page-object-agent.md:** POM architecture, factory pattern
4. **qa-review-selectors-agent.md:** Selector strategy, accessibility-first
5. **qa-review-test-quality-agent.md:** Determinism, flakiness, wait patterns
6. **qa-review-coverage-agent.md:** Missing scenarios, edge cases, platform parity
7. **qa-review-typescript-agent.md:** Type safety, async patterns, error handling
8. **qa-review-playwright-agent.md:** Web automation, Playwright best practices
9. **qa-review-appium-agent.md:** Native mobile, iOS/Android specifics
10. **qa-review-cross-platform-agent.md:** Platform abstraction, feature parity
11. **qa-review-best-practices-agent.md:** Security, code quality, documentation
12. **qa-review-code-quality-agent.md:** Design intent, silent failures, determinism root causes

### Configuration

- **Claude Config:** `.claude/qa-review-config.md`
- **Codex Config:** `.codex/qa-review-config.md`

**Settings:**

- `base-branch`: Branch to diff against (default: main)
- per-agent model routing: `haiku` for Gherkin, Selectors, and Merge; `sonnet` for Coverage and the semantic reviewers
- `verdict-threshold`: Minimum severity for NEEDS FIXES (default: high)
- `skip-agents`: Agents to skip (default: none)
- `run-linters`: Run gherkin-lint, biome, cspell (default: true)

### Codex Versions

Mirror structure for Codex (implement tool):

- `.codex/skills/qa-review/SKILL.md`
- `.codex/skills/qa-review/README.md`
- `.codex/agents/qa-review-*.md` (12 agents)

### Helper Scripts

- `review-all-prs.sh` - Bash script to list all open PRs for review

### Reports

- `BATCH_REVIEW_SUMMARY.md` - Example comprehensive batch review report

## 🎯 What Each Component Does

### Orchestrator Skills

**qa-review (SKILL.md):**

1. Extracts ticket ID from args or branch
2. Reads configuration
3. Gets diff and partitions files
4. Gathers context (Jira, files, config, linters)
5. Dispatches 12 agents in parallel (background)
6. Aggregates and deduplicates findings
7. Generates comprehensive report

**batch-review (SKILL.md):**

1. Gets list of PRs to review
2. For each PR, runs full qa-review workflow
3. Posts findings as GitHub comments
4. Generates summary report with all PRs

### Specialized Agents

Each agent receives specific file types and checks against a detailed checklist:

| Agent          | Reviews                 | Key Checks                                                       |
| -------------- | ----------------------- | ---------------------------------------------------------------- |
| Gherkin        | Feature files           | Restricted patterns, tags, structure, .gherkin-lintrc compliance |
| Cucumber       | Step definitions        | World usage, page objects, error handling, Gherkin utilities     |
| Page Object    | Page objects, factories | Encapsulation, factory pattern, no assertions, return values     |
| Selectors      | Selector files          | Accessibility-first, platform separation, stability              |
| Test Quality   | Steps, pages            | Determinism, flakiness, wait strategies, race conditions         |
| Coverage       | Features, steps         | Missing scenarios, edge cases, platform parity                   |
| TypeScript     | All .ts files           | Type safety, async patterns, error handling                      |
| Playwright     | Web files               | Playwright API usage, browser patterns, auto-waiting             |
| Appium         | Native files            | Mobile patterns, iOS/Android specifics, gestures                 |
| Cross-Platform | All files               | Platform abstraction, factory usage, feature parity              |
| Best Practices | All files               | Security, code quality, documentation                            |
| Code Quality   | All files               | Design intent, silent failures, determinism root causes          |

### Context Matrix

Each agent receives only relevant file types:

```
                 Feature Steps Pages Factory Selectors Support Config Jira
Gherkin            All     -     -      -        -        -     Yes   Part
Cucumber            -     All    -      -        -       Yes     -     -
Page Object         -      -    All    All       -        -      -     -
Selectors           -      -    All     -       All       -      -     -
Test Quality        -     All   All     -        -       Yes     -     -
Coverage           All    All   All     -        -        -      -    Yes
TypeScript          -     All   All    All      All      Yes    Yes    -
Playwright          -     Web   Web     -       Web       -      -     -
Appium              -    Native Native  -      Native     -      -     -
Cross-Platform     Both   Both  Both   Both     Both      -      -     -
Best Practices     All    All   All    All      All      Yes    Yes    -
```

## 🔍 What Gets Reviewed

### Severity Levels

- **CRITICAL** - Blocks PR, must fix before merge
- **HIGH** - Should fix before merge
- **MEDIUM** - Recommended improvements
- **LOW** - Nice-to-have improvements

### Verdict Logic

- **NEEDS FIXES**: Any CRITICAL or HIGH severity exists (based on verdict-threshold)
- **PARTIAL**: Only MEDIUM/LOW issues exist
- **PASS**: No issues found or only LOW issues

### Finding Format

Every finding includes:

```
[SEVERITY] file:line: Short description
  Why: Explanation of the problem and impact
  Fix: Concrete suggestion with code example
```

### Known Overlap Zones (Deduplication)

The orchestrator deduplicates findings when multiple agents flag the same issue:

- TypeScript + Cucumber: Both review step files
- Playwright + Selectors: Merge to Selectors for selector issues
- Appium + Selectors: Merge to Selectors for selector issues
- Test Quality + Page Object: Keep both unless identical
- Best Practices + All: Prefer specific agent findings

## 📊 Report Structure

### Single PR Review Report

```markdown
================================================================
QA AUTOMATION REVIEW REPORT
================================================================
PR: #123: Title
Author: author-name
Branch: feature/branch
Files changed: X
================================================================

--- 0. LINT RESULTS ---
[Gherkin-lint, Biome, CSpell results]

--- 1-11. AGENT REVIEWS ---
[11 specialized agent findings]

================================================================
SUMMARY
Critical: X | High: X | Medium: X | Low: X
OVERALL: [PASS | PARTIAL | NEEDS FIXES]
================================================================
```

### Batch Review Summary

- Overview table with all PRs
- Verdict distribution
- Issue severity breakdown
- Common issues across PRs
- PRs by status (ready, recommend fixes, requires changes)
- Recommendations by priority
- Statistics and quality trends

## 🚀 Usage Examples

### Review Current Branch

```bash
/qa-review
```

### Review a PR Without Checkout

```bash
/qa-review --pr 123
```

### Review All Open PRs

```bash
/batch-review all
```

### Review Specific PRs

```bash
/batch-review 105 104 103
```

### Configure Review Behavior

Edit `.claude/qa-review-config.md`:

```markdown
verdict-threshold: high
skip-agents: playwright,appium
run-linters: true
```

## 🔧 Extending the System

### Adding a New Agent

1. Create agent file: `.claude/agents/qa-review-newagent-agent.md`
2. Follow agent template structure
3. Update orchestrator SKILL.md context matrix
4. Update configuration to include new agent
5. Test with sample PR

### Customizing for Different Repos

1. Copy `.claude/skills/qa-review/` to new repo
2. Copy `.claude/agents/qa-review-*.md` to new repo
3. Update `.claude/qa-review-config.md` with repo-specific settings
4. Modify agent checklists for repo-specific conventions
5. Update context matrix if file structure differs

## 📁 Directory Structure

```
.claude/
├── qa-review-config.md                 # QA review configuration
├── agents/
│   ├── explore-app-agent.md            # Shared: Playwright/WebDriverIO exploration (gherkin + automation modes)
│   ├── write-gherkin-researcher-agent.md
│   ├── write-gherkin-writer-agent.md
│   ├── write-gherkin-validator-agent.md
│   ├── automate-gherkin-scanner-agent.md
│   ├── automate-gherkin-page-writer-agent.md
│   ├── automate-gherkin-step-writer-agent.md
│   ├── qa-review-gherkin-agent.md
│   ├── qa-review-cucumber-agent.md
│   ├── qa-review-page-object-agent.md
│   ├── qa-review-selectors-agent.md
│   ├── qa-review-test-quality-agent.md
│   ├── qa-review-coverage-agent.md
│   ├── qa-review-typescript-agent.md
│   ├── qa-review-playwright-agent.md
│   ├── qa-review-appium-agent.md
│   ├── qa-review-cross-platform-agent.md
│   ├── qa-review-best-practices-agent.md
│   └── qa-review-code-quality-agent.md
├── skills/
│   ├── write-gherkin/
│   │   ├── SKILL.md                    # Orchestrator
│   │   └── README.md                   # Usage guide
│   ├── automate-gherkin/
│   │   ├── SKILL.md                    # Orchestrator
│   │   └── README.md                   # Usage guide
│   ├── qa-review/
│   │   ├── SKILL.md                    # Orchestrator
│   │   ├── README.md                   # Usage guide
│   │   ├── PR_REVIEW_GUIDE.md         # PR review guide
│   │   └── TEST_QA_REVIEW.md          # Testing guide
│   └── batch-review/
│       ├── SKILL.md                    # Batch orchestrator
│       └── README.md                   # Batch usage guide
└── QA_REVIEW_SYSTEM.md                # This file

.codex/
└── [Mirror structure for Codex]

BATCH_REVIEW_SUMMARY.md                # Example report
review-all-prs.sh                       # Helper script
```

## 🎓 Learning Resources

### For New Users

1. Start with: `.claude/skills/qa-review/README.md`
2. Try a single PR review: `/qa-review --pr <number>`
3. Review the agent checklists: `.claude/agents/qa-review-*.md`

### For Batch Reviews

1. Read: `.claude/skills/batch-review/README.md`
2. Try: `/batch-review --newest 3`
3. Review example report: `BATCH_REVIEW_SUMMARY.md`

### For Customization

1. Review orchestrator: `.claude/skills/qa-review/SKILL.md`
2. Review agent structure: Any agent in `.claude/agents/`
3. Understand context matrix (see above)

## 📈 Metrics & Performance

### Typical Performance

- **Single PR:** 5-7 minutes (12 agents in parallel)
- **Batch of 26 PRs:** ~2-3 hours
- **Per agent:** ~30-60 seconds per PR
- **Context efficient:** Agents run in background

### Coverage

- **12 specialized review domains** checked per PR
- **60+ restricted Gherkin patterns** validated
- **69 allowed tags** verified
- **Type safety, async, error handling** checked
- **Platform abstraction** enforced
- **Security, documentation** reviewed

## ✅ Verification

To verify the system is properly set up:

```bash
# 1. Check all files exist
find .claude/skills/qa-review -type f
find .claude/agents -name "qa-review-*.md"

# 2. Verify configuration
cat .claude/qa-review-config.md

# 3. Test single PR review
/qa-review --pr <open-pr-number>

# 4. Check agent outputs
ls .claude/agents/qa-review-*.md | wc -l  # Should be 12
```

## 🐛 Troubleshooting

### Skills not found

- Restart Claude Code session
- Verify files are in `.claude/skills/` not `.claude/plugins/`

### Linters not running

```bash
npm install -D gherkin-lint @biomejs/biome cspell
```

### Agents timing out

- Check the per-agent routing and keep semantic reviewers on `sonnet`
- Reduce PR size for faster reviews
- Skip non-critical agents via config

### Permissions issues

- Ensure `gh` CLI is installed and authenticated
- Verify allowed-tools in SKILL.md include `Bash(gh pr *)`

## 📞 Support

For issues or questions:

1. Check relevant README files
2. Review agent checklists for specific domains
3. Check BATCH_REVIEW_SUMMARY.md for example output
4. Review orchestrator SKILL.md for workflow details

---

**Last Updated:** March 11, 2026
**Version:** 1.0.0
**Maintained By:** QA Automation Team
