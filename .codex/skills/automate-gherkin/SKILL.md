---
name: automate-gherkin
argument-hint: "<feature-file-path> [--native] [--both] [--url <staging-url>] [--no-explore]"
description: "Scan existing steps, page objects, and selectors for reuse; optionally explore the live app for selector candidates; then plan, write, validate, lint, and type-check automation code for an existing Gherkin feature file."
---

# Automate Gherkin Orchestrator

Use this skill when the user wants to convert an existing `.feature` file into working automation code.

Coordinate four Codex agent prompts:

1. `.codex/agents/automate-gherkin-scanner-agent.md`
2. `.codex/agents/explore-app-agent.md`
3. `.codex/agents/automate-gherkin-page-writer-agent.md`
4. `.codex/agents/automate-gherkin-step-writer-agent.md`

## Agent Routing

Use explicit Codex agent routing:

| Agent       | Agent Type | Model        | Reasoning |
| ----------- | ---------- | ------------ | --------- |
| Scanner     | explorer   | gpt-5.4      | medium    |
| Explorer    | default    | gpt-5.4-mini | medium    |
| Page Writer | worker     | gpt-5.4      | medium    |
| Step Writer | worker     | gpt-5.4      | medium    |

Validation should reuse the explicit routing from `.codex/skills/qa-review/SKILL.md`.

## Step 0: Parse Arguments

Parse `$ARGUMENTS` into:

- `FEATURE_FILE`
- `PLATFORM`: `web`, `native`, or `both`
- `STAGING_URL`
- `NO_EXPLORE`

Stop immediately if the feature file does not exist.

Create a run directory under `tmp/automate-gherkin/`:

```bash
RUN_DIR="tmp/automate-gherkin/$(basename "$FEATURE_FILE" .feature)-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$RUN_DIR"
```

## Step 1: Determine Output Paths

Read the feature file and infer:

- `feature_area`
- `platform`
- target step-definition paths
- target page, factory, and selector paths

Write `context.json` with:

- `feature_file`
- `feature_area`
- `platform`
- `staging_url`
- `no_explore`
- `mode: "automation"`
- `output_paths`

Set each output path to `create` or `append` based on whether the file already exists.

## Step 2: Scan Existing Automation

Spawn the scanner with:

- `agent_type: "explorer"`
- `model: "gpt-5.4"`
- `reasoning_effort: "medium"`

Pass:

- `.codex/agents/automate-gherkin-scanner-agent.md`
- `$RUN_DIR/context.json`

Expected output:

- `$RUN_DIR/scan.md`

## Step 3: Explore the Live App

If `--no-explore` was passed, create a minimal `exploration.md` that clearly marks selector values as unknown.

Otherwise spawn the shared explorer with:

- `agent_type: "default"`
- `model: "gpt-5.4-mini"`
- `reasoning_effort: "medium"`

Pass:

- `.codex/agents/explore-app-agent.md`
- `$RUN_DIR/context.json`

This step runs in the foreground because it may need the user to provide:

- staging URL
- credentials
- OTP or magic-link values
- native device or build details

## Step 4: Plan Implementation

Read:

- `$RUN_DIR/scan.md`
- `$RUN_DIR/exploration.md`
- `$RUN_DIR/context.json`
- the feature file

Build `plan.md` that maps:

- feature-file steps to either reuse or new implementations
- new steps to page methods
- new page methods to selector keys
- new selector keys to confirmed candidates or `TBD`

## Step 5: Write Selectors, Pages, and Factories

Spawn the page writer with:

- `agent_type: "worker"`
- `model: "gpt-5.4"`
- `reasoning_effort: "medium"`

Pass:

- `.codex/agents/automate-gherkin-page-writer-agent.md`
- `$RUN_DIR/context.json`
- `$RUN_DIR/plan.md`
- `$RUN_DIR/scan.md`
- `$RUN_DIR/exploration.md`

The page writer may edit only:

- `selectors/<area>.selectors.ts`
- `pages/<area>/<area>.page.ts`
- `pages/<area>/<area>.factories.ts`

## Step 6: Write Step Definitions

Spawn the step writer with:

- `agent_type: "worker"`
- `model: "gpt-5.4"`
- `reasoning_effort: "medium"`

Pass:

- `.codex/agents/automate-gherkin-step-writer-agent.md`
- `$RUN_DIR/context.json`
- `$RUN_DIR/plan.md`
- `$RUN_DIR/scan.md`

The step writer may edit only the target step files from `context.json`.

## Step 7: Validate

Use the applicable Codex qa-review agents as targeted validation passes:

- Cucumber
- Page Object
- Selectors
- TypeScript

Use the routing already defined in `.codex/skills/qa-review/SKILL.md`. Fix critical and high-severity findings directly, then write `$RUN_DIR/validation.md`.

## Step 8: Lint and Type Check

Run:

```bash
bin/lint <generated-files>
npm run check
```

Fix issues directly and retry up to 3 rounds.

Common fixes:

- `cspell` exceptions
- missing imports
- wrong alias paths
- type mismatches
- formatting or linting violations

## Step 9: Final Report

Summarize:

- files created or updated
- reused vs new steps
- new page methods
- new selectors
- selectors still marked `TBD`
- lint result
- type-check result

## Codex Notes

- Prefer `spawn_agent` with narrow prompts over copying large file contents into the main thread.
- The shared `.codex/agents/explore-app-agent.md` supports both `gherkin` and `automation` modes.
- If native automation tools are unavailable in the Codex session, stop and ask for manual observations instead of inventing selectors.
