---
name: write-gherkin
argument-hint: "<feature description> [--web] [--native] [--both] [--url <staging-url>]"
description: "Research a feature with Unblocked, Jira, Notion, and Slack; explore the live app with Playwright or Chrome DevTools; plan scenarios; write lint-compliant Gherkin through Codex agents; validate coverage, exact UI text, and smoke tagging; then run bin/lint in a fix loop."
---

# cspell:words rovo getjiraissue

# Write Gherkin Orchestrator

Use this skill when the user wants a new or expanded `.feature` file from a natural-language feature description.

Coordinate four supporting agent prompts:

1. `.codex/agents/write-gherkin-researcher-agent.md`
2. `.codex/agents/write-gherkin-explorer-agent.md`
3. `.codex/agents/write-gherkin-writer-agent.md`
4. `.codex/agents/write-gherkin-validator-agent.md`

Keep context on disk in a temporary run directory so the orchestrator stays small.

## Agent Routing

Use explicit Codex agent routing:

| Agent      | Agent Type | Model        | Reasoning |
| ---------- | ---------- | ------------ | --------- |
| Researcher | default    | gpt-5.4      | medium    |
| Explorer   | default    | gpt-5.4-mini | medium    |
| Writer     | worker     | gpt-5.4-mini | medium    |
| Validator  | worker     | gpt-5.4      | medium    |

Use these exact settings with `spawn_agent`.

## Source Priority

When sources conflict:

1. The user's feature description wins.
2. More recent sources beat older ones.
3. More specific sources beat broader references.

Conflicts belong in `research.md`. Do not silently resolve them.

## Blocking Prompts

Stop and ask the user immediately when any of these are required:

- Staging URL, if `--url` was not provided and you cannot infer one safely
- Login credentials before attempting authenticated exploration
- OTP or confirmation code after triggering a send
- Magic-link URL after triggering a send
- Native device, build, or environment details before native exploration

Do not continue the dependent step until the user responds.

## Step 0: Parse Arguments

Parse `$ARGUMENTS` into:

- `FEATURE_DESCRIPTION`
- `PLATFORM`: `web`, `native`, or `both` (`web` by default)
- `STAGING_URL`: the value after `--url`, when present

Create a run directory under `tmp/write-gherkin/` and keep all temporary artifacts there:

```bash
RUN_DIR="tmp/write-gherkin/$(date +%Y%m%d-%H%M%S)-$(echo "$FEATURE_DESCRIPTION" | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-')"
mkdir -p "$RUN_DIR"
```

## Step 1: Determine Output Location

Inspect `features/` and infer the closest area and filename from the feature description.

- Prefer an existing area directory when there is a clear match.
- Use kebab-case for the filename.
- For append mode, read the existing file and collect current scenario names so planning can skip duplicates.

Persist `context.json` in the run directory:

```json
{
	"feature_description": "...",
	"platform": "web|native|both",
	"feature_area": "account",
	"feature_filename": "my-favorites.feature",
	"output_paths": {
		"web": {
			"path": "features/web/account/my-favorites.feature",
			"mode": "create|append",
			"existing_scenarios": []
		}
	},
	"staging_url": null
}
```

## Step 2: Research

Use `spawn_agent` with:

- `agent_type: "default"`
- `model: "gpt-5.4"`
- `reasoning_effort: "medium"`

Pass only:

- `.codex/agents/write-gherkin-researcher-agent.md`
- `$RUN_DIR/context.json`

Have the agent write `$RUN_DIR/research.md`.

Prefer:

- `mcp__codex_apps__unblocked_unblocked_context_engine`
- `mcp__codex_apps__unblocked_historical_context`
- `mcp__codex_apps__unblocked_link_resolver`

Fallbacks:

- `mcp__codex_apps__atlassian_rovo_search`, `mcp__codex_apps__atlassian_rovo_getjiraissue`
- `mcp__notion__notion_search`, `mcp__notion__notion_fetch`
- `mcp__codex_apps__slack_slack_search_public_and_private`, `mcp__codex_apps__slack_slack_read_thread`

## Step 3: Explore

Run exploration in the foreground because it may block on user input.

Use `spawn_agent` with:

- `agent_type: "default"`
- `model: "gpt-5.4-mini"`
- `reasoning_effort: "medium"`

Pass the explorer agent:

- `.codex/agents/write-gherkin-explorer-agent.md`
- `$RUN_DIR/context.json`

Expected outputs:

- `$RUN_DIR/exploration.md`
- optional screenshots under `tmp/write-gherkin/screenshots/`

Tool preference:

- Web: `mcp__playwright__browser_*`
- Web fallback: `mcp__chrome_devtools__*`
- Native: use any native automation MCP only if it is actually available in the session; otherwise stop and ask the user for manual observations, screenshots, and build/device details

Wait for exploration to finish, then collect the research result if it is still running.

## Step 4: Plan

Read `research.md`, `exploration.md`, and `context.json`. Build `plan.md` grouped by:

- happy paths
- edge cases
- auth gates
- empty and error states

In append mode, skip scenarios already listed in `existing_scenarios`.

Each planned scenario should include:

- scenario name
- Given/When/Then outline
- target file
- required tags

Use execution-state tags deliberately:

- `@automation`: only when the scenario is expected to be selected by normal runners and all steps are already implemented or this change also implements them.
- `@automation-pending`: when the scenario is authored as automation backlog but must not be selected by normal runners yet.
- `@manual`: only when the scenario is genuinely not automatable through the framework.

Do not leave execution state implicit. Every scenario must have exactly one of `@automation`, `@automation-pending`, or `@manual`.

## Step 5: Write

Spawn the writer agent with:

- `agent_type: "worker"`
- `model: "gpt-5.4-mini"`
- `reasoning_effort: "medium"`

- `.codex/agents/write-gherkin-writer-agent.md`
- `$RUN_DIR/context.json`
- `$RUN_DIR/plan.md`
- `$RUN_DIR/research.md`

The writer must read `.gherkin-lintrc` before editing.
Write directly to the `features/` paths from `context.json`, never into the run directory.

## Step 6: Validate

Spawn the validator agent with:

- `agent_type: "worker"`
- `model: "gpt-5.4"`
- `reasoning_effort: "medium"`

- `.codex/agents/write-gherkin-validator-agent.md`
- `$RUN_DIR/context.json`
- `$RUN_DIR/plan.md`
- `$RUN_DIR/research.md`
- `$RUN_DIR/exploration.md`

The validator should:

- fix gaps directly in the feature files
- write `$RUN_DIR/validation.md`
- add `@smoke` only to the minimum critical-path scenarios
- confirm every scenario has exactly one execution-state tag: `@automation`, `@automation-pending`, or `@manual`
- keep `@automation` only on scenarios that are runnable by the normal tag-selected test commands

## Step 7: Lint and Fix

Run the narrowest lint loop possible against the generated feature files:

```bash
bin/lint <output-path>
```

If lint fails, fix the reported issues and retry. Cap the loop at 3 rounds.

Common fixes:

- restricted wording from `.gherkin-lintrc`
- missing `# cspell:words`
- invalid or duplicate tags
- duplicate scenario names
- prose issues such as `is not` vs `isn't` and `...` vs `…`

If lint still fails after round 3, stop, and report the remaining errors.

## Step 8: Final Report

Summarize only the high-signal outcomes:

- output files created or updated
- scenarios added
- whether exploration was live or partially manual
- lint result
- any unresolved questions or missing credentials that blocked deeper coverage

## Codex Notes

- Prefer `spawn_agent` plus output files over pasting large agent results back into the main thread.
- Reuse `.codex/agents/write-gherkin-*.md` as the single source of truth for agent prompts.
- Do not invent native automation tools that are not actually exposed in the current Codex session.
