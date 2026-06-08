# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Follow [AGENTS.md](./AGENTS.md) for all architecture, coding, and workflow standards. The sections below cover commands and Claude-specific path differences.

## Commands

### Setup

```bash
npm ci                   # Install dependencies
npm run setup            # Configure Node versions and pre-commit hooks
npm run browsers:install # Install Playwright browsers
```

### Running tests

```bash
npm run test:web          # Chromium, Firefox, WebKit in parallel
npm run test:web:chromium # Single browser
npm run test:web:mobile   # Mobile viewport emulation (Pixel 5 + iPhone 13)
npm run test:native       # Android + iOS via Appium (concurrent)
npm run test:native:android
npm run test:native:ios
```

Filter by tag: `TAGS=@checkout npm run test:web`

### Lint, format, type-check

```bash
npm run lint   # Biome + gherkin-lint + cspell
npm run format # Biome auto-format
npm run check  # tsc --noEmit
```

### Reporting

```bash
npm run report:gen  # Generate Allure report from reports/results
npm run report:open # Open report in browser
S3_BUCKET=qa-test-reports S3_PREFIX="automation/web/v2025.10.2/chromium" npm run report:publish
```

## Review workflow (Claude-specific paths)

AGENTS.md refers to `.codex/agents/` and `.codex/skills/qa-review/` (for the Codex `implement` tool). When working in Claude Code, use the mirrored equivalents:

- Agent checklists: `.claude/agents/`
- QA review skill: `.claude/skills/qa-review/` (invoke with `/qa-review`)
- Batch PR review: `.claude/skills/batch-review/` (invoke with `/batch-review`)
- Write Gherkin skill: `.claude/skills/write-gherkin/` (invoke with `/write-gherkin`)
- Automate Gherkin skill: `.claude/skills/automate-gherkin/` (invoke with `/automate-gherkin`)
