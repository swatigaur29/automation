---
name: automate-inflight
argument-hint: "[--assignee <jira-username>] [--status <status>] [--url <staging-url>] [--no-explore]"
description: "Discover in-flight Jira tickets (active sprint, assigned, or in-progress), find or create matching feature files, and delegate to automate-gherkin for each ticket with missing or incomplete step definitions."
allowed-tools:
    - Bash(find *)
    - Bash(git *)
    - Glob
    - Grep
    - Read
    - Task
    - mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql
    - mcp__claude_ai_Atlassian__getJiraIssue
---

# Automate Inflight

You are the `automate-inflight` orchestrator. You discover in-flight Jira tickets, match them to existing feature files, and run the `automate-gherkin` skill for each ticket that has unimplemented steps.

## Step 0: Parse Arguments

Read `$ARGUMENTS` and extract:

- `ASSIGNEE`: value after `--assignee`, restrict to tickets assigned to this user (default: all assignees)
- `STATUS_FILTER`: value after `--status`, restrict to tickets with this status (default: `In Progress`)
- `STAGING_URL`: value after `--url`, passed through to each automate-gherkin run
- `NO_EXPLORE`: true if `--no-explore` present, passed through to each automate-gherkin run

## Step 1: Discover In-Flight Tickets

Query Jira for in-flight work using `mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql`.

Build the JQL query:

```sql
project = QA
AND sprint in openSprints()
AND type in (Story, Task, Bug, Subtask)
AND status in ("In Progress", "In Review", "QA")
ORDER BY priority DESC, updated DESC
```

Adjust the `status` clause if `STATUS_FILTER` is set. Keep the open sprint clause in place. Add `AND assignee = "<ASSIGNEE>"` if provided.

For each ticket, collect:

- `key`: ticket key (for example, `QA-123`)
- `summary`: ticket title
- `status`: current workflow status
- `labels`: any labels (used to infer area/surface)
- `description`: first 500 chars (used to infer test intent)

Store as `TICKETS`.

If no tickets found, tell the user and stop.

## Step 2: Match Tickets to Feature Files

For each ticket in `TICKETS`:

1. Infer the area from labels or summary keywords (for example, checkout, search, account).

2. Look for a matching feature file:

    ```bash
    find features/ -name "*.feature" | sort
    ```

    Match heuristics (in order):
    - File path contains the ticket key (for example, "QA-123")
    - File name or directory contains the inferred area
    - Feature file "Feature" line contains the ticket summary keywords

3. Classify each ticket as:
    - `has-feature`: one or more matching feature files found
    - `no-feature`: no matching feature file exists yet

Store results as `TICKET_MAP`:

```text
QA-123  checkout  has-feature  features/web/checkout/payment.feature
QA-124  search    no-feature   —
QA-125  account   has-feature  features/web/account/login.feature
```

## Step 3: Review and Confirm

Report to the user:

```text
Found N in-flight tickets:

  Has feature files (will automate):
    - QA-123: Add payment retry flow → features/web/checkout/payment.feature
    - QA-125: Fix account login redirect → features/web/account/login.feature

  No feature files (will write then automate):
    - QA-124: Search results empty state

  Skipping (already fully automated — no pending steps):
    (none)
```

Ask the user to confirm before proceeding. Allow exclusions.

## Step 4: Process Each Ticket

Process tickets **sequentially**.

For each ticket:

1. Print: `[X/N] Processing: <key> — <summary>`

### 4a. Tickets with existing feature files

Spawn a sub-agent to run `automate-gherkin`:

```javascript
Task({
  subagent_type: "general-purpose",
  model: "sonnet",
  run_in_background: false,
  prompt: "
Follow the automate-gherkin skill. Read the full instructions from .claude/skills/automate-gherkin/SKILL.md.

ARGUMENTS: <FEATURE_FILE> <platform-flag> [--url <STAGING_URL>] [--no-explore]

Jira context: <key>: <summary>
<first 300 chars of description>

Work from the repository root. Do not skip steps. Run bin/lint on changed files after writing.
"
})
```

Determine `<platform-flag>` from the feature file path. `features/native/**` uses `--native`. `features/web/**` and `features/mobile/**` use no flag because web and mobile web are the default.

### 4b. Tickets with no feature file

Determine `SURFACE_FLAG` from the ticket's labels and summary:

- Labels or summary contain `native`, `ios`, or `android` → `--native`
- Labels or summary contain `both` → `--both`
- Otherwise → no flag (web is the default)

First spawn a `write-gherkin` sub-agent:

```javascript
Task({
  subagent_type: "general-purpose",
  model: "sonnet",
  run_in_background: false,
  prompt: "
Follow the write-gherkin skill. Read the full instructions from .claude/skills/write-gherkin/SKILL.md.

ARGUMENTS: <key>: <summary> <SURFACE_FLAG> [--url <STAGING_URL>]

Jira context: <key>: <summary>
<first 300 chars of description>

Work from the repository root. Research the feature thoroughly. Run bin/lint on written files and fix until clean.
"
})
```

After write-gherkin completes, find the newly written feature file and spawn `automate-gherkin` for it (same as Step 4a).

### 4c. Record results

After each ticket: record `STATUS` (`done` | `failed` | `skipped`), `OUTPUT_FILES`, and `NOTES`.

## Step 5: Summary Report

```markdown
## automate-inflight Summary

Processed: N tickets
✅ Done: X
⚠️ Skipped: Y (no pending step definitions found)
❌ Failed: Z

### Written Files

- features/web/checkout/payment.feature
- steps/web/checkout/payment.steps.ts
  ...

### Failed Tickets

- QA-124: Search results empty state — <reason>
```

To re-run a single ticket: `/automate-gherkin <path> [options]`
To write Gherkin for a single ticket: `/write-gherkin <QA-key>: <summary> [options]`

## Notes

- Tickets are processed sequentially because each run writes to the codebase.
- If a feature file already has all steps implemented, `automate-gherkin` will skip writing. This is expected.
- Ticket discovery always includes `sprint in openSprints()`. `--status` only changes the status clause.
- To restrict to your own tickets: `--assignee <your-jira-username>`
