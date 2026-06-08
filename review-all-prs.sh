#!/bin/bash
# Review all open PRs in the repository

set -e

echo "Fetching open PRs..."
PR_NUMBERS=$(gh pr list --state open --json number --jq '.[].number')

if [ -z "$PR_NUMBERS" ]; then
  echo "No open PRs found."
  exit 0
fi

echo "Found PRs: $PR_NUMBERS"
echo ""

for PR in $PR_NUMBERS; do
  echo "========================================"
  echo "Reviewing PR #$PR"
  echo "========================================"

  # Get PR info
  gh pr view $PR --json title,author --jq '"PR #'$PR': " + .title + " (by " + .author.login + ")"'
  echo ""

  # Trigger Claude to review (you'll run this in Claude)
  echo "Run in Claude: /qa-review --pr $PR"
  echo ""

  # Uncomment to add delay between PRs
  # sleep 2
done

echo "========================================"
echo "Review all PRs listed above in Claude"
echo "========================================"
