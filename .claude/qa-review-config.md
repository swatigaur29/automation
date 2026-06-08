# QA Review Configuration

This configuration file controls the behavior of the qa-review plugin.

## Settings

### Base Branch

Branch to diff against for code review.

```
base-branch: main
```

### Agent Model

Model routing is now **per-agent** based on analysis type. The global `agent-model`
setting is no longer used. See the routing table in the skill for the full mapping.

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
| Merge (dedup)  | haiku  | Pattern-matching deduplication pass                          |

### Verdict Threshold

Minimum severity level to result in NEEDS FIXES verdict (critical, high, medium, or low).

```
verdict-threshold: high
```

### Skip Agents

Comma-separated list of agents to skip during review. Leave empty to run all agents.
Available agents: playwright, appium, gherkin, cucumber, test-quality, coverage, best-practices, typescript, page-object, selectors, cross-platform

```
skip-agents:
```

### Run Linters

Whether to run automated linters (gherkin-lint, biome, cspell) before agent review.

```
run-linters: true
```

## Notes

- Edit values after the colon on the code fence lines above
- Invalid values will fall back to defaults
- Changes take effect on next /qa-review invocation
- Cross-platform, best-practices, and code-quality are enrichment passes and should be skipped automatically for narrow diffs unless the changed files justify them
