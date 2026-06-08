<!-- cspell:ignore Appium Bitrise the app Gherkin Linear MailHog Notion OpenAPI Playwright Venmo WebDriverIO unlist unlisting -->

# Service Contract Automation Strategy

This document defines how API automation fits into the QA Automation Suite. It
doesn't replace product specs, Notion planning docs, or service-owned API
references. Those remain the source of truth for requirements and endpoint
contracts; this repo maps that source material into release-gate coverage.

## Source Links

- Linear issue: [QA-230 Define API automation strategy](https://linear.app/myapp/issue/QA-230/define-api-automation-strategy).
- Linear project: [API Test Automation](https://linear.app/myapp/project/api-test-automation-55b1164b5528).
- Suite overview: [README.md](../../README.md).
- Current release trigger model: [Continuous integration triggers and versioned runs](../../README.md#-continuous-integration-triggers-and-versioned-runs).
- Existing API references stay with the owning service. Known local references
  include `api/mobile-api/main/swagger.json`,
  `api/mobile-api/main/swagger2.json`,
  `api/mobile-api/main/swagger-partner.json`, and
  `services/press-box/references/mobile-api/`.

## Strategy

API automation should catch contract, data, and integration failures before the
UI suites spend time reproducing them through browsers or devices. The API layer
isn't a substitute for Playwright or Appium coverage. It's the lower-cost gate
that proves release gate flows have working service support before the UI
layer validates real user behavior.

Coverage should start from the same customer flows already modeled in Gherkin:
account, authentication, discovery, event detail, checkout, payment, tickets,
CRM, and notifications. A test belongs in the API suite when the suite can check
the assertion through a stable service contract without relying on layout,
browser state, or device state. Analytics pipeline documentation, monitoring, and broad
analytics validation belong to the separate Analytics Pipeline Documentation
project; this suite only keeps API checks that directly guard a release gate
customer flow.

## Coverage Matrix

| Release gate flow                                                              | Web | Mobile web | iOS | Android | API coverage intent                                                                                                                            |
| ------------------------------------------------------------------------------ | --- | ---------- | --- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Account registration and profile state                                         | Yes | Yes        | Yes | Yes     | Check create, read, update, and deletion contracts for user identity and account profile data.                                                 |
| Login, magic link, and SMS one-time passcode                                   | Yes | Yes        | Yes | Yes     | Check auth challenge creation, token exchange, expiry, retry, and message delivery evidence through inbox or SMS providers.                    |
| Discovery, search, city, venue, collection, and event detail                   | Yes | Yes        | Yes | Yes     | Check event, listing, performer, venue, collection, metro, and search response shape for release gate browse paths.                            |
| Listing, seat map, fees, delivery, and ticket type selection                   | Yes | Yes        | Yes | Yes     | Check listing availability, pricing, fees, delivery groups, transfer types, and address/contact validation contracts.                          |
| Checkout with card, stored card, wallet, PayPal, Venmo, Affirm, and promo code | Yes | Yes        | Yes | Yes     | Check cart, payment method, promo, risk, order, retry, and order confirmation contracts without real paid transactions by default.             |
| Tickets, receipts, help, transfer, and sharing                                 | Yes | Yes        | Yes | Yes     | Check order, ticket list, ticket detail, receipt, help, transfer, and sharing contracts after seeded or fixture-backed orders.                 |
| Sell, payout, resale dashboard, pricing, listing, unlisting, and transfer      | No  | No         | Yes | Yes     | Check seller inventory, payout, price update, list, unlist, and transfer contracts for native release paths.                                   |
| CRM, notifications, and checkout follow-up deep links                          | Yes | Yes        | Yes | Yes     | Check outbound email, SMS, push-token registration, deep-link payload, and CRM-trigger contracts where deterministic provider evidence exists. |
| Flow-blocking analytics identifiers                                            | Yes | Yes        | Yes | Yes     | Check only the API-generated identifiers required by release gate flows; defer broader analytics validation to the analytics project.          |

## Gate Model

| Gate                         | Trigger                                                          | Required API scope                                                                                                                                               | Relationship to UI automation                                                                   |
| ---------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| PR smoke                     | Pull request or targeted workflow dispatch                       | Contract checks for endpoints touched by the change plus the smallest release gate auth, discovery, listing, and checkout path that can run against stable data. | Runs before or beside `@smoke` UI coverage to catch service regressions earlier.                |
| Nightly regression           | Scheduled run                                                    | Full API matrix across account, auth, discovery, event detail, checkout, payment, ticket, sell, CRM, notification, and flow-blocking identifier paths.           | Supplies broad service confidence before the nightly `@e2e` browser and device matrix finishes. |
| On-demand release validation | `workflow_dispatch`, `web-release`, or `native-release` dispatch | Version-pinned API suite for the release surface: web and mobile web for `web-release`; iOS and Android for `native-release`.                                    | Confirms API readiness for the same versioned run model documented in the README.               |

Example dispatch payload for a focused release API run:

```json
{
	"web_version": "2025.10.2",
	"tags": "@api and @smoke"
}
```

Native app scenarios use the `@native` tag. Use `@mobile` only when the scenario
or report intentionally compares mobile web behavior against desktop web
behavior.

## Coverage Rules

- Keep contract expectations aligned to service-owned OpenAPI, Swagger, or
  generated docs. Don't copy endpoint schemas into this repo unless the suite
  uses a checked-in fixture or assertion snapshot.
- Map API scenarios to release gate user flows, not to a raw endpoint
  inventory. Endpoint inventory belongs in the owning API service.
- Prefer deterministic seed data, stable fixtures, or provider-backed evidence
  over assertions that depend on leftover account, inbox, simulator, or order
  state.
- Treat payment and order paths as contract and state-transition coverage
  unless an approved environment supports real transaction execution.
- Use API coverage to narrow failure ownership. A failing API gate should point
  to a contract, data, dependency, or environment issue before UI triage begins.

## Reporting

API runs should publish into the same reporting path as the rest of the suite
when implementation lands. Reports should identify the release surface, version
input, gate type, flow domain, and owning service. The result should show
whether an upstream API failure blocks a UI failure or whether the case still
requires browser/device investigation.
