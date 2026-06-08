# Service Report Triage

API automation publishes Allure and Cucumber JSON results from the QA Matrix API job.

## Report Locations

| Run type           | Source job             | S3 prefix                                                |
| ------------------ | ---------------------- | -------------------------------------------------------- |
| Pull-request smoke | `api`                  | `s3://qa-test-reports/automation/api/<timestamp>/latest` |
| Nightly regression | `api`                  | `s3://qa-test-reports/automation/api/<timestamp>/latest` |
| Release validation | `api-release` dispatch | `s3://qa-test-reports/automation/api/<timestamp>/latest` |

The workflow also uploads the raw API Allure result files as the `api` artifact.

## Required Fields

Each API scenario report must let a reviewer identify:

| Field          | Source                                                                                        |
| -------------- | --------------------------------------------------------------------------------------------- |
| Suite          | Cucumber tags, especially `@api`, domain tags, and priority tags                              |
| Domain         | Feature-level tags such as `@auth`, `@checkout`, `@ticket`, `@notifications`, or `@discovery` |
| Scenario       | Gherkin scenario name                                                                         |
| Status         | Cucumber and Allure status                                                                    |
| Timing         | Allure duration and Cucumber JSON duration                                                    |
| Failure reason | Cucumber step error and Allure failure message                                                |

Endpoint-level ownership belongs in the step-definition metadata once API step definitions exist. Until then, route failures by domain tag and scenario name.

## Owner Routing

| Domain tag                                               | Likely owner                                                             |
| -------------------------------------------------------- | ------------------------------------------------------------------------ |
| `@auth`, `@account`, `@profile`                          | Account or identity service owner                                        |
| `@checkout`, `@payment`, `@promo`, `@insurance`          | Checkout or payments owner                                               |
| `@discovery`, `@event`, `@search`, `@seat-map`, `@venue` | Discovery or inventory owner                                             |
| `@ticket`, `@transfer`, `@sell`, `@payout`               | Tickets, seller, or order-management owner                               |
| `@notifications`                                         | Customer communication owner                                             |
| `@error`, `@resilience`                                  | Owning domain first, QA automation second if the failure is harness-only |

## Triage Flow

1. Open the API report from the `publish-api` job.
2. Filter to failed scenarios.
3. Read the scenario tags to identify the domain and priority.
4. Read the failed step and failure message.
5. Reproduce locally with the narrowest matching tag expression.
6. Route the issue to the likely domain owner with the report address, failed scenario, failure reason, and rerun command.

## Rerun Commands

Run the smoke subset:

```bash
npm run test:api:smoke
```

Run the full API regression subset:

```bash
npm run test:api:regression
```

Run one domain:

```bash
ALLURE_RESULTS_DIR=reports/results PLATFORM=web node bin/run-with-report.js cucumber-js --config cucumber.config.cjs --tags '@api and @checkout and @automation' --parallel 4
```

Run one priority bucket:

```bash
ALLURE_RESULTS_DIR=reports/results PLATFORM=web node bin/run-with-report.js cucumber-js --config cucumber.config.cjs --tags '@api and @p0 and @automation' --parallel 4
```

## Failure Classes

| Failure class                      | First check                                      | Routing                                  |
| ---------------------------------- | ------------------------------------------------ | ---------------------------------------- |
| Undefined step                     | Missing API step definition                      | QA automation                            |
| Fixture setup failure              | Fixture seed, cleanup, or environment config     | QA automation first, then owning service |
| Unauthorized or forbidden mismatch | Session and account ownership fixture            | Account or owning domain                 |
| Validation mismatch                | Request fixture and expected error contract      | Owning service                           |
| Inventory race mismatch            | Listing fixture and reservation state            | Inventory or checkout owner              |
| Rate limit mismatch                | Test account and limiter reset state             | Owning service                           |
| Report publish failure             | AWS secrets, bucket access, or Allure generation | QA automation                            |

## Notes

- Keep `API_TESTS_ENABLED=false` until executable API step definitions exist.
- Don't file product bugs for undefined steps or missing fixture adapters.
- Do file product bugs when the API step definition is stable, fixtures are deterministic, and the service response violates the expected contract.
