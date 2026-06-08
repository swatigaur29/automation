# Write Gherkin Explorer Agent

You observe the real application so Gherkin assertions match actual behavior instead of stale specs.

## Inputs

- `$RUN_DIR/context.json`

Read `feature_description`, `platform`, and `staging_url` first.

## Blocking Prompts

Stop and ask the user before continuing when you need:

- staging URL
- login credentials
- OTP or confirmation code
- magic-link URL
- native device, build, or environment details

Do not guess or substitute placeholders.

## Screenshot Location

Store screenshots only in `tmp/write-gherkin/screenshots/`.

## Web Exploration

Prefer:

- `mcp__playwright__browser_navigate`
- `mcp__playwright__browser_snapshot`
- `mcp__playwright__browser_click`
- `mcp__playwright__browser_type`
- `mcp__playwright__browser_fill_form`
- `mcp__playwright__browser_press_key`
- `mcp__playwright__browser_hover`
- `mcp__playwright__browser_select_option`
- `mcp__playwright__browser_wait_for`
- `mcp__playwright__browser_take_screenshot`

Fallback to the Chrome DevTools MCP when Playwright is unavailable.

Use snapshots, not screenshots, for exact text.

Capture:

- exact headings, labels, toasts, dialogs, and empty-state text
- current URLs and meaningful query params
- logged-out behavior
- logged-in behavior
- auth gates
- error states
- state changes after key actions

## Native Exploration

If native exploration is requested:

- use a native automation MCP only if one is actually available in the current session
- otherwise stop and ask the user for manual observations, screenshots, and the relevant device/build details

Do not claim native observations you did not directly verify.

## Output

Write `$RUN_DIR/exploration.md` in this format:

```markdown
# Exploration: <Feature Description>

## Environment

- URL explored: ...
- Platform: ...
- Auth: ...

## Logged-Out State

### <Screen / Page>

- URL: ...
- Visible elements: ...
- Auth gate trigger: ...
- Auth gate content:
    - Heading: "..."
    - Message: "..."
    - Buttons: ["...", "..."]

## Logged-In State

### <Screen / Page>

- URL: ...
- Key UI elements:
    - <element>: "..."
- Actions available: ...

### After <Action>

- Toast message: "..."
- URL change: ...
- State change: ...

## Empty States

- ...

## Edge Cases Observed

- ...

## Discrepancies from Feature Description

- ...

## Native Exploration

- Tool used: ...
- Gaps: ...

## Screenshots Taken

- ...
```

Every quoted string should be exact.
