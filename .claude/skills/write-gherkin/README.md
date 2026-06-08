# Write Gherkin Skill

Automated Gherkin feature file authoring from a natural-language feature description.

## Quick Start

```bash
# Write Gherkin for a web feature
/write-gherkin My Favorites management

# Provide the staging URL upfront to skip the prompt
/write-gherkin My Favorites management --url https://staging.junipersquare.com

# Native app feature
/write-gherkin Push notification preferences --native

# Both web and native
/write-gherkin Checkout flow --both --url https://staging.junipersquare.com
```

## What It Does

1. **Research:** Searches Unblocked (primary), then Jira, Notion, and Slack for acceptance criteria, known bugs, and prior decisions. User's feature description always takes precedence over historical sources.
2. **Explore:** Navigates the live app via Playwright MCP (web) or WebDriverIO MCP (native) to capture exact UI copy, URLs, toast messages, empty state text, and auth gate behavior. Stops and prompts for credentials, OTP codes, and magic links as needed.
3. **Plan:** Builds a structured test plan grouped by happy paths, edge cases, auth gates, and empty/error states. Skips scenarios already covered when appending to an existing file.
4. **Write:** Implements all planned scenarios as lint-compliant Gherkin. Creates a new file or appends to an existing one.
5. **Validate:** Checks coverage, BDD semantic intent, scenario independence, exact UI text accuracy, and applies `@smoke` to critical path scenarios.
6. **Lint:** Runs `bin/lint` in a fix loop (max 3 rounds) until exit 0.

## Arguments

| Argument                | Description                                            |
| ----------------------- | ------------------------------------------------------ |
| `<feature description>` | Natural-language description of the feature (required) |
| `--web`                 | Target web platform (default)                          |
| `--native`              | Target native/mobile platform                          |
| `--both`                | Target both web and native                             |
| `--url <url>`           | Staging URL for web exploration (skips the prompt)     |

## Blocking Prompts

The skill stops and waits for user input when it needs:

- Staging URL (if not provided via `--url`)
- Login credentials before attempting auth
- OTP / confirmation code after triggering a send
- Magic link URL after triggering a send
- Native device/build details before starting a WebDriverIO session

## Output

Files are written directly to `features/<platform>/<area>/<name>.feature`. If the file already exists, new scenarios are appended without duplicating the header or Background.

Temporary files (research, exploration, plan, validation, screenshots) are written to `tmp/write-gherkin/` and deleted automatically when the skill completes.

## Structure

```
.claude/
├── skills/write-gherkin/
│   ├── SKILL.md                          # Orchestrator (9 steps)
│   └── README.md                         # This file
└── agents/
    ├── write-gherkin-researcher-agent.md  # Unblocked / Jira / Notion / Slack
    ├── write-gherkin-explorer-agent.md    # Playwright MCP / WebDriverIO MCP
    ├── write-gherkin-writer-agent.md      # Gherkin implementation
    └── write-gherkin-validator-agent.md   # Coverage, BDD, smoke tagging
```

## Source Priority

When research sources conflict with the feature description or each other:

1. User's feature description: always wins
2. More recent sources over older ones
3. More specific sources over general ones

Conflicts are documented in `research.md` and surfaced in the final report.

## Smoke Tagging

`@smoke` is applied by the validator agent, not the writer. It targets the minimum set of scenarios that confirm the feature works end-to-end: primary happy paths and any auth gate that blocks the entire feature. Edge cases and empty states are not smoke-tagged unless explicitly called out in acceptance criteria.

## Troubleshooting

**Lint fails after 3 rounds:**
The skill reports remaining errors and stops. Fix manually and re-run `bin/lint`.

**Explorer can't reach the staging app:**
The skill proceeds from research alone and notes the gap in the final report.

**Research finds nothing:**
The skill proceeds from the feature description and exploration alone.

**Appending to an existing file creates duplicate scenario names:**
The linter catches these in the lint step. The skill renames the duplicate.
