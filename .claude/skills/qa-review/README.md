# QA Review Skill

Comprehensive pre-PR code review for QA automation with a two-phase agent workflow.

## Quick Start

```bash
# Run review on current branch
/qa-review

# Run review for specific ticket
/qa-review TICKET-123

# Review a GitHub PR without checkout (NEW!)
/qa-review --pr 123
/qa-review #123
```

## Structure

```
.claude/
├── qa-review-config.md              # Configuration
├── skills/qa-review/
│   ├── SKILL.md                     # Orchestrator
│   ├── README.md                    # This file
│   └── TEST_QA_REVIEW.md           # Testing guide
└── agents/
    ├── qa-review-gherkin-agent.md
    ├── qa-review-cucumber-agent.md
    ├── qa-review-page-object-agent.md
    ├── qa-review-selectors-agent.md
    ├── qa-review-test-quality-agent.md
    ├── qa-review-coverage-agent.md
    ├── qa-review-typescript-agent.md
    ├── qa-review-playwright-agent.md
    ├── qa-review-appium-agent.md
    ├── qa-review-cross-platform-agent.md
    └── qa-review-best-practices-agent.md
```

## What Gets Reviewed

### 12 Specialized Agents

1. **Gherkin** - Feature file quality, .gherkin-lintrc compliance (69 allowed tags, 60+ restricted patterns)
2. **Cucumber** - Step definitions, World context, hooks, Gherkin utilities
3. **Page Object** - POM architecture, factory pattern, no-assertions rule
4. **Selectors** - Accessibility-first strategy, platform separation (WEB vs NATIVE)
5. **Test Quality** - Determinism, flakiness, wait strategies, race conditions
6. **Coverage** - Missing scenarios, edge cases, platform parity (@web and @native)
7. **TypeScript** - Type safety, async patterns, error handling
8. **Playwright** - Web automation, Playwright API usage, browser patterns
9. **Appium** - Native mobile, iOS/Android specifics, gestures, app state
10. **Cross-Platform** - Platform abstraction, feature parity, factory pattern compliance
11. **Best Practices** - Security, code quality, documentation, test organization
12. **Code Quality** - Design intent, silent failures, determinism root causes, DRY within the diff

### Lint Integration

- **gherkin-lint** - BDD style and tag compliance
- **biome** - TypeScript linting and formatting
- **cspell** - Spelling checks

## Configuration

Edit `.claude/qa-review-config.md`:

```markdown
base-branch: main # Branch to diff against
verdict-threshold: high # Minimum severity for NEEDS FIXES
skip-agents: # Comma-separated list to skip
run-linters: true # Run gherkin-lint, biome, cspell
```

Default routing is conservative:

- `haiku`: Gherkin, Selectors, Merge
- `sonnet`: Cucumber, Page Object, Test Quality, Coverage, TypeScript, Playwright, Appium, Cross-Platform, Best Practices, Code Quality

## Report Structure

The skill generates a comprehensive report with:

1. **Lint Results** - gherkin-lint, biome, cspell output
2. **Core Agent Sections** - Blocking findings from the core pass set
3. **Enrichment Agent Sections** - Cross-platform and architectural findings when applicable
4. **Summary** - Severity counts and overall verdict

## Review Phases

The orchestrator should run in two phases:

- Phase 1, core blockers: Gherkin, Cucumber, Page Object, Selectors, Test Quality, Coverage, TypeScript, plus Playwright or Appium when that platform changed.
- Phase 2, enrichment: Cross-Platform, Best Practices, and Code Quality only when the diff justifies them.

The initial blocking verdict should be based on Phase 1. Enrichment passes improve depth and report quality, but should not hold up routine reviews.

Each finding includes:

- **Severity**: CRITICAL, HIGH, MEDIUM, LOW
- **Location**: file:line
- **Description**: What's wrong
- **Why**: Impact on quality
- **Fix**: Concrete suggestion with code

## Performance

- **Runtime**: Faster for routine single-platform PRs because enrichment agents are conditional
- **Parallel execution**: Core agents run first; enrichment agents run only when applicable
- **Context efficient**: Agents run in background to avoid flooding context
- **Smart context distribution**: Each agent receives only relevant files

## Common Issues Detected

### CRITICAL

- Restricted Gherkin patterns (60+ forbidden)
- Invalid tags (not in 69 allowed)
- Assertions in page objects
- Direct driver access in steps
- Absolute XPath or index-based selectors
- Fixed timeouts with setTimeout()
- Platform-specific code in shared logic

### HIGH

- Missing platform tags
- Non-accessibility-first selectors
- Using `any` types
- Missing error handling
- Missing platform coverage

### MEDIUM/LOW

- Code duplication, magic numbers
- Missing documentation
- Style inconsistencies

## Testing

See `TEST_QA_REVIEW.md` for comprehensive testing instructions.

Quick test:

1. Create test branch with deliberate issues
2. Run `/qa-review`
3. Verify report catches all issues

## Architecture

```
Orchestrator (SKILL.md)
    ↓
├─ Extract Ticket ID from args or branch
├─ Read Config from .claude/qa-review-config.md
├─ Get Diff & Partition Files (8 categories)
├─ Gather Context (Parallel)
│   ├─ Fetch Jira ticket (optional)
│   ├─ Read changed files
│   ├─ Read project config (.gherkin-lintrc)
│   ├─ Build test inventory
│   └─ Run linters (gherkin-lint, biome, cspell)
├─ Dispatch core agents (Parallel, Background)
├─ Compute core verdict
├─ Dispatch enrichment agents when needed
├─ Aggregate & Deduplicate Findings
└─ Format Report
```

## Context Matrix

Each agent receives specific file types:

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

## Troubleshooting

**Linters not found:**

```bash
npm install -D gherkin-lint @biomejs/biome cspell
```

**Agents timing out:**

- Check background task output
- Reduce PR size
- Skip non-critical agents via config or rely on the conditional enrichment-phase rules

**False positives:**

- Skip specific agents: `skip-agents: playwright,appium`
- Adjust threshold: `verdict-threshold: medium`
