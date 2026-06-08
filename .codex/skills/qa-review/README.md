# QA Review Skill (Codex)

Comprehensive pre-PR code review for QA automation optimized for Codex implementation workflow.

## Usage

```bash
/qa-review            # Run on current branch
/qa-review TICKET-123 # Run for specific ticket
/qa-review --pr 123   # Review GitHub PR #123 without checkout (NEW!)
/qa-review            #123             # Alternative PR syntax
```

## Structure

```
.codex/
├── qa-review-config.md              # Configuration
├── skills/qa-review/
│   ├── SKILL.md                     # Workflow guide
│   └── README.md                    # This file
└── agents/
    ├── qa-review-gherkin-agent.md          # BDD/Gherkin checklist
    ├── qa-review-cucumber-agent.md         # Cucumber/Steps checklist
    ├── qa-review-page-object-agent.md      # Page Object Model checklist
    ├── qa-review-selectors-agent.md        # Selectors checklist
    ├── qa-review-test-quality-agent.md     # Test quality checklist
    ├── qa-review-coverage-agent.md         # Coverage checklist
    ├── qa-review-typescript-agent.md       # TypeScript checklist
    ├── qa-review-playwright-agent.md       # Playwright (web) checklist
    ├── qa-review-appium-agent.md           # Appium (native) checklist
    ├── qa-review-cross-platform-agent.md   # Cross-platform checklist
    └── qa-review-best-practices-agent.md   # Best practices checklist
```

## Codex vs Claude

**Codex (`.codex/`):**

- Simpler workflow-based skill
- Agent checklists guide review passes
- Optimized for Codex's implementation flow
- Uses explicit `spawn_agent` routing with per-agent GPT models and reasoning settings

**Claude (`.claude/`):**

- Full orchestration with Task agents
- Parallel agent execution with background tasks
- More complex deduplication logic
- Uses per-agent routing with the same conservative defaults

Both use the same agent checklist files for consistency.

## Configuration

Edit `.codex/qa-review-config.md`:

```markdown
base-branch: main
verdict-threshold: high
skip-agents:
run-linters: true
```

Default routing is explicit:

- `gpt-5.4-mini` with low reasoning: Gherkin, Selectors, Merge
- `gpt-5.4-mini` with medium reasoning: Coverage
- `gpt-5.4` with medium reasoning: Cucumber, Page Object, Test Quality, TypeScript, Playwright, Appium, Cross-Platform, Best Practices, Code Quality

## What Gets Reviewed

12 specialized review passes:

1. **Gherkin** - Feature file quality, BDD patterns, .gherkin-lintrc compliance
2. **Cucumber** - Step definitions, World context, hooks
3. **Page Object** - POM architecture, factory pattern, encapsulation
4. **Selectors** - Accessibility-first, platform separation
5. **Test Quality** - Determinism, flakiness, wait strategies
6. **Coverage** - Missing scenarios, edge cases, platform parity
7. **TypeScript** - Type safety, async patterns, error handling
8. **Playwright** - Web automation, browser patterns
9. **Appium** - Native mobile, iOS/Android specifics
10. **Cross-Platform** - Platform abstraction, feature parity
11. **Best Practices** - Security, code quality, documentation
12. **Code Quality** - Design intent, silent failures, determinism root causes, DRY within the diff

Plus automated linting:

- gherkin-lint
- biome
- cspell

## Review Phases

The skill should run in two phases:

- Phase 1, core blockers: Gherkin, Cucumber, Page Object, Selectors, Test Quality, Coverage, TypeScript, plus Playwright or Appium when that platform changed.
- Phase 2, enrichment: Cross-Platform, Best Practices, and Code Quality only when the diff justifies them.

The blocking verdict should come from Phase 1. Phase 2 is for broader consistency and architectural review and should not hold up the initial verdict for routine PRs.

## Report Structure

```
================================================================
                QA AUTOMATION REVIEW REPORT
================================================================
Branch: feature/new-checkout
Ticket: MWEB-1234 — Add PayPal checkout
Files changed: 12

--- 0. LINT RESULTS ---
[Linter output]

--- 1-12. AGENT REVIEWS ---
[Findings from each agent]

================================================================
SUMMARY
  Critical: X | High: X | Medium: X | Low: X
  OVERALL: [PASS | PARTIAL | NEEDS FIXES]
================================================================
```

## Key Differences from Claude Version

1. **Workflow-based**: Provides step-by-step workflow built around Codex `spawn_agent`
2. **Two-phase orchestration**: Codex should establish a core verdict before running optional enrichment passes
3. **Same agent checklists**: Uses identical agent files as Claude version
4. **Optimized for Codex**: Designed for Codex's implementation-focused workflow
5. **Context efficiency**: Codex manages context differently than Claude

## Testing

See `.claude/skills/qa-review/TEST_QA_REVIEW.md` for the existing test plan reference. The Codex skill uses the same review coverage but different orchestration primitives.

## Troubleshooting

Use the same operational troubleshooting ideas as the Claude version, but prefer the Codex skill and routing tables in `.codex/` as the source of truth.
