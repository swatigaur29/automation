# QA Report Hosting Decision

## Decision

QA automation reports use a hybrid model:

- S3-hosted Allure static sites are the canonical report for sharing and triage.
- GitHub Actions artifacts are the raw-result fallback for debugging and republishing.

This keeps review links stable while preserving the underlying Cucumber and Allure result files when publishing fails.

## Rationale

S3 is the right long-lived report host because Allure depends on static-site hosting and history carryover. GitHub artifacts are useful as raw output, but they're tied to workflow retention and are awkward as a review destination.

The current repository already publishes merged Allure reports to `s3://qa-test-reports` through `bin/publish-report`, `.github/actions/publish-report/action.yml`, and `.github/workflows/qa-matrix.yml`. Keeping S3 as canonical avoids another hosting path while preserving GitHub artifacts as a fallback.

## Access Model

| Surface         | Access                                                                 |
| --------------- | ---------------------------------------------------------------------- |
| S3 bucket       | Private bucket owned by QA automation infrastructure                   |
| Static report   | Shared through the approved internal access path for `qa-test-reports` |
| GitHub artifact | Repository members with Actions access                                 |
| AWS credentials | GitHub Actions secrets `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` |

Platform owns bucket provisioning and IAM. QA automation owns report layout, workflow wiring, and triage documentation.

## Link Format

Merged release-gate reports publish to this storage prefix:

```text
s3://qa-test-reports/automation/merged/<timestamp>/latest
```

API reports use this storage prefix once the gated API job lands:

```text
s3://qa-test-reports/automation/api/<timestamp>/latest
```

Each publish also writes a versioned run folder under the same prefix:

```text
s3://qa-test-reports/<prefix>/run-<run-id>/site
```

Use the approved internal static-report URL for Linear, Slack, and release notes. The URL path mirrors the storage prefix, for example:

```text
<approved-static-report-origin>/automation/merged/<timestamp>/latest/
```

Keep the S3 `latest` path as the storage identifier for AWS triage and republishing. Use GitHub artifact links only when S3 publishing skips upload, when the static URL is unavailable, or when triage requires raw result files.

## Retention

| Surface                                  | Retention                                              |
| ---------------------------------------- | ------------------------------------------------------ |
| S3 `latest`                              | Kept until the next successful publish for that prefix |
| S3 Allure history under `latest/history` | Kept across publishes                                  |
| S3 `run-*` folders                       | 90 days by Terraform lifecycle                         |
| GitHub raw result artifacts              | 14 days                                                |

Terraform in `terraform/s3-reports` controls the S3 lifecycle. `.github/workflows/qa-matrix.yml` sets GitHub artifact retention.

## Failure Behavior

Test execution and report publishing are separate concerns.

- Test jobs upload raw Allure results as GitHub artifacts even when scenarios return failures.
- The publish job downloads raw artifacts, generates the Allure site, and uploads to S3.
- Missing AWS secrets skip S3 publishing before `bin/publish-report` runs.
- Missing `aws` or `allure` CLIs skip publishing in `bin/publish-report` so local or partially provisioned runners can still retain raw artifacts.
- Configured publishing failures, including missing `S3_BUCKET`, missing `S3_PREFIX`, Allure generation errors, or S3 sync errors, return a `FAIL` status for the publish job, not the already-completed test jobs.
- When publishing skips upload or fails, triage uses the GitHub artifact and reruns `npm run report:gen` locally to reproduce the report.

## Implementation Follow-Up

QA-94 should treat this decision as the reporting contract for nightly regression. Implementation should keep publishing merged reports to S3, keep GitHub artifacts available for 14 days, and add report links to Linear or release-gate summaries using the approved static-report URL that maps to the S3 `latest` prefix.
