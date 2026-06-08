# Failure Ownership Map

<!-- cspell:words CODEOWNERS customerusers ecommerce your-org httpservice kustomer mobileapi pricealert punchatz recaptcha -->

QA-290 maps API domains to likely failure owners and report-routing hints. Use
this as the first routing layer for API automation failures; route to the domain
owner when the failing assertion points at that downstream service, and route to
mobileapi when the failure is in request handling, response shaping, auth
middleware, or client-facing contract drift.

## Ownership Sources

| Signal                                   | Path                                                                                                         | Owner                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| mobileapi Helm metadata                  | `your-org/mobileapi:infrastructure/helm-values/*-values.yaml`                                                | `discover-search`                                                                                      |
| mobileapi Swagger CODEOWNERS             | `your-org/mobileapi:CODEOWNERS`                                                                              | `@your-org/eng-event-team-backend`, `@your-org/eng-mobile`, `@your-org/web` for `swagger.json` changes |
| customer-users CODEOWNERS                | `your-org/customer_users:.github/CODEOWNERS`                                                                 | `@your-org/core-ecommerce-platform`                                                                    |
| notifications CODEOWNERS                 | `your-org/notifications:.github/CODEOWNERS`                                                                  | `@your-org/event-resale`                                                                               |
| the-algo Helm metadata and CODEOWNERS    | `your-org/the-algo:infrastructure/helm-values/*-values*.yaml`, `your-org/the-algo:.github/CODEOWNERS`        | `pricing-curation`, `@your-org/pricing-curation`                                                       |
| partner API Helm metadata and CODEOWNERS | `your-org/partners-api:infrastructure/helm-values/*-values.yaml`, `your-org/partners-api:.github/CODEOWNERS` | `new-user-activation`, `@your-org/new-user-activation`                                                 |

## Routing Map

| Domain             | Primary service boundary                                                                                                                | Likely owner                                                                                                                                            | Escalate when                                                                                                                                     | Report fields                                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth/session       | mobileapi user routes plus customer-users-backed user/session state                                                                     | `discover-search` for mobileapi contract and handler failures; `@your-org/core-ecommerce-platform` for customer-users state or auth dependency failures | Login/token/logout responses drift from `swagger.json`, sessions expire incorrectly, or tests can't create or read customer user state            | `domain=auth-session`, `service=mobileapi`, `downstream=customer-users`, `owner=discover-search`, `fallbackOwner=@your-org/core-ecommerce-platform`     |
| Discovery/search   | mobileapi search, taxonomy, performer, venue, metro, collection routes; the-algo for listing/ranking inputs                             | `discover-search`; `@your-org/pricing-curation` when ranking, pricing, or listing quality inputs break                                                  | Search, taxonomy, or collection contracts break independently of UI rendering; listing order, score, or price assertions point at the-algo data   | `domain=discovery-search`, `service=mobileapi`, `downstream=the-algo`, `owner=discover-search`, `fallbackOwner=@your-org/pricing-curation`              |
| Event/listing      | mobileapi event, listing, ticket config, zone config, and venue area config routes; the-algo for listing and seat map data              | `discover-search`; `@your-org/pricing-curation` for listing/ranking data defects                                                                        | Event/detail/listing responses violate contract, inventory disappears, or seat map/listing data disagrees with the API source                     | `domain=event-listing`, `service=mobileapi`, `downstream=the-algo`, `owner=discover-search`, `fallbackOwner=@your-org/pricing-curation`                 |
| Checkout/payment   | mobileapi order, payment method, insurance, gift card, and recaptcha-protected payment routes; customer-users for account/payment state | `discover-search` for mobileapi contract/handler failures; `@your-org/core-ecommerce-platform` for customer-users and payment-account state             | Payment session, stored card, wallet session, insurance quote, promo, or order responses break; fixture account/payment state is invalid          | `domain=checkout-payment`, `service=mobileapi`, `downstream=customer-users`, `owner=discover-search`, `fallbackOwner=@your-org/core-ecommerce-platform` |
| Tickets/order      | mobileapi order, Ticketmaster, TDC, share, transfer, resale, and order result routes                                                    | `discover-search`; `@your-org/event-resale` when resale or notification handoff breaks                                                                  | Order lookup, ticket receipt, render token, share, transfer, resale, or provider-backed ticket paths break                                        | `domain=tickets-order`, `service=mobileapi`, `downstream=tdc-tm-resale`, `owner=discover-search`, `fallbackOwner=@your-org/event-resale`                |
| Account            | mobileapi user, favorite, external account, profile, credit, promo, and account deletion routes; customer-users for account state       | `discover-search` for mobileapi contract/handler failures; `@your-org/core-ecommerce-platform` for customer-users state                                 | Tests can't set up or read profile, favorites, external account, deletion, credit, promo, or payment-account state                                | `domain=account`, `service=mobileapi`, `downstream=customer-users`, `owner=discover-search`, `fallbackOwner=@your-org/core-ecommerce-platform`          |
| CRM                | mobileapi Kustomer token, subscriptions, promo, and user contact paths                                                                  | `discover-search` until QA confirms CRM-specific ownership; likely downstream owner is `@your-org/core-ecommerce-platform` for user state               | Kustomer token, marketing subscription, SMS subscription, promo, or contact sync behavior breaks                                                  | `domain=crm`, `service=mobileapi`, `downstream=kustomer-braze`, `owner=discover-search`                                                                 |
| Notifications      | mobileapi SMS, push registration, subscription, and price alert routes; notifications service for messaging delivery                    | `discover-search` for mobileapi contract/handler failures; `@your-org/event-resale` for notifications service behavior                                  | SMS opt-in, push registration, marketing subscription, price alert, or notification delivery setup fails                                          | `domain=notifications`, `service=mobileapi`, `downstream=notifications`, `owner=discover-search`, `fallbackOwner=@your-org/event-resale`                |
| Analytics-adjacent | mobileapi request metadata, search headers, checkout session side effects, and service behavior that gates client flows                 | `discover-search` for client-gating API behavior; Analytics Pipeline project for direct analytics validation                                            | API behavior breaks release-blocking client flows; direct analytics event correctness belongs outside this project unless a QA ticket pulls it in | `domain=analytics-adjacent`, `service=mobileapi`, `downstream=analytics-pipeline`, `owner=discover-search`                                              |
| Partner API        | partners-api event pricing and partner-facing discovery/search aggregation                                                              | `new-user-activation`, `@your-org/new-user-activation`                                                                                                  | Partner event price or partner aggregation contracts break                                                                                        | `domain=partner-api`, `service=partners-api`, `owner=new-user-activation`                                                                               |

## Future Report Routing Fields

The suite doesn't emit domain ownership fields yet. Until report routing lands,
use this map manually during triage. When API report routing lands, it should add
these fields only when the suite can infer them from deterministic contract
metadata:

- `domain`
- `service`
- `endpoint`
- `owner`
- `fallbackOwner`
- `downstream`
- `contractSource`
- `linearIssue`
- `environment`
- `failureKind`

Future report routing should use `failureKind=contract-drift` for schema or response-shape failures,
`failureKind=downstream-state` for fixture or dependency state failures,
`failureKind=auth` for authentication and authorization failures, and
`failureKind=rate-limit` for abuse-protection coverage.

## Open Risks

- CRM ownership remains unresolved. QA should confirm the Kustomer/Braze routing
  owner before creating Linear issues automatically from CRM failures.
- The mobileapi Swagger CODEOWNERS file notifies service, mobile, and web for
  `swagger.json` changes, but it doesn't provide domain-level triage ownership.
- Fixture setup can make the owner unclear. QA-232 should tag fixture failures
  apart from endpoint contract failures.
- Analytics-adjacent ownership remains unresolved for direct analytics event
  correctness. Those failures shouldn't route to this project unless they break
  client-gating API behavior.
- Partner API fallback ownership remains unresolved. QA should confirm the
  escalation target before creating Linear issues for partner API failures that
  need escalation beyond `new-user-activation`.
