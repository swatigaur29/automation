# Automate Gherkin Skill (Codex)

Convert an existing Gherkin feature file into working automation code: step definitions, page objects, factories, and selectors.

## Usage

```bash
/automate-gherkin features/web/account/my-favorites.feature
/automate-gherkin features/web/checkout/add-card.feature --url https://staging.example.com
/automate-gherkin features/native/account/my-favorites.feature --native
/automate-gherkin features/web/account/my-favorites.feature --no-explore
```

## Structure

```
.codex/
├── skills/automate-gherkin/
│   ├── SKILL.md
│   └── README.md
└── agents/
    ├── automate-gherkin-scanner-agent.md
    ├── automate-gherkin-page-writer-agent.md
    ├── automate-gherkin-step-writer-agent.md
    └── explore-app-agent.md
```

## Workflow

1. Scan existing steps, page objects, selectors, and support utilities for reuse.
2. Optionally explore the live app for selectors and accessibility identifiers.
3. Plan the mapping from each Gherkin step to automation code.
4. Write selectors, page methods, factories, and step definitions.
5. Validate with targeted `qa-review` passes.
6. Run `bin/lint` and `npm run check` until clean or until three rounds fail.

## Agent Routing

- Scanner: `explorer`, `gpt-5.4`, `medium`
- Explorer: `default`, `gpt-5.4-mini`, `medium`
- Page Writer: `worker`, `gpt-5.4`, `medium`
- Step Writer: `worker`, `gpt-5.4`, `medium`

## Output Paths

Typical outputs:

- `steps/web/<area>/<feature>.steps.ts`
- `steps/native/<area>/<feature>.steps.ts`
- `pages/<area>/<area>.page.ts`
- `pages/<area>/<area>.factories.ts`
- `selectors/<area>.selectors.ts`

Files are created or appended depending on what already exists.

## Native Exploration

The Codex version uses native automation only when those tools are actually exposed in the current session. Otherwise it pauses for user-provided screenshots or notes and leaves unknown selectors marked `TBD`.
