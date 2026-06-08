# cspell:words rovo

# Write Gherkin Skill (Codex)

Automated Gherkin feature authoring for Codex from a natural-language feature description.

## Usage

```bash
/write-gherkin My Favorites management
/write-gherkin My Favorites management --url https://staging.junipersquare.com
/write-gherkin Push notification preferences --native
/write-gherkin Checkout flow --both --url https://staging.junipersquare.com
```

## Structure

```text
.codex/
├── skills/write-gherkin/
│   ├── SKILL.md
│   └── README.md
└── agents/
    ├── write-gherkin-researcher-agent.md
    ├── write-gherkin-explorer-agent.md
    ├── write-gherkin-writer-agent.md
    └── write-gherkin-validator-agent.md
```

## Workflow

1. Research the feature in Unblocked first, then Jira, Notion, and Slack.
2. Explore the live product with Playwright MCP or Chrome DevTools for exact UI text and state changes.
3. Build a scenario plan that skips already-covered scenarios when appending.
4. Write lint-compliant Gherkin into `features/<platform>/<area>/`.
5. Validate coverage, BDD intent, exact UI wording, and smoke tagging.
6. Run `bin/lint` in a fix loop until clean or until three rounds fail.

## Agent Routing

- Researcher: `default`, `gpt-5.4`, `medium`
- Explorer: `default`, `gpt-5.4-mini`, `medium`
- Writer: `worker`, `gpt-5.4-mini`, `medium`
- Validator: `worker`, `gpt-5.4`, `medium`

## Codex vs Claude

Codex uses `.codex/` prompts and Codex connector names. The research and orchestration steps are the same as Claude, but the prompts are rewritten around:

- `spawn_agent` / `wait_agent`
- `mcp__codex_apps__unblocked_*`
- `mcp__codex_apps__atlassian_rovo_*`
- `mcp__notion__*`
- `mcp__codex_apps__slack_slack_*`
- `mcp__playwright__browser_*`

For native exploration, the Codex version only uses native automation tools when they are actually available in the session. Otherwise it stops and asks the user for notes or screenshots instead of fabricating coverage.

## Blocking Inputs

The skill should pause for:

- staging URL
- test credentials
- OTP codes
- magic-link URLs
- native device or build details

## Output

Temporary artifacts go under `tmp/write-gherkin/`. Final feature files are written directly to `features/`.
