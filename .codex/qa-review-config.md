# QA Review Configuration

This configuration file controls the behavior of the qa-review plugin.

## Settings

### Base Branch

Branch to diff against for code review.

````yaml
base-branch: main
```yaml

### Agent Model

Model routing is now **per-agent** based on review type. The global `agent-model`
setting is no longer used. Use the skill routing table as the source of truth.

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

### Verdict Threshold

Minimum severity level to result in NEEDS FIXES verdict (critical, high, medium, or low).

```yaml
verdict-threshold: high
```yaml

### Skip Agents

Comma-separated list of agents to skip during review. Leave empty to run all agents.
Available agents: playwright, appium, gherkin, cucumber, test-quality, coverage, best-practices, typescript, page-object, selectors, cross-platform

```yaml
skip-agents:
```yaml

### Run Linters

Whether to run automated linters (gherkin-lint, biome, cspell) before agent review.

```yaml
run-linters: true
```yaml

## Notes

- Edit values after the colon on the code fence lines above
- Invalid values will fall back to defaults
- Changes take effect on next /qa-review invocation
````
