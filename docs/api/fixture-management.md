# Fixture Management

<!-- cspell:words CODEOWNERS customerusers mobileapi punchatz recaptcha -->

QA-232 adds the shared lifecycle primitives for API test data. Domain suites
still own the endpoint-specific account, ticket, order, payment, and resale
setup calls. The shared manager gives those suites a repeatable run ID, a
non-production safety gate, fixture registration, and reverse-order cleanup.

## Configuration

| Variable                         | Purpose                                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `API_FIXTURE_BASE_URL`           | API base address for fixture setup. Overrides `MOBILE_API`.                                          |
| `MOBILE_API`                     | Existing mobileapi base address fallback.                                                            |
| `API_FIXTURE_RUN_ID`             | Stable ID to stamp on all fixtures for a run. Defaults to CI or local user context plus a timestamp. |
| `API_FIXTURE_CLEANUP_TIMEOUT_MS` | Per-fixture cleanup timeout. Defaults to `10000`.                                                    |

The manager refuses production-looking hosts. Use local, QA, staging, testing,
development, or `mobile-testing` URLs for fixture setup.

## Usage

```ts
import { createApiFixtureManager } from "#support/api/fixture-manager";

const fixtures = createApiFixtureManager();

const account = fixtures.register("account", userId, {
	cleanup: async (signal) => {
		await fixtures.request(`v1/user/${userId}`, {
			method: "DELETE",
			signal,
		});
	},
	metadata: { email },
});

const cleanupResults = await fixtures.cleanupAll();
```

Register every account, ticket, order, payment method, resale listing, or
listing fixture at creation time. Cleanup runs in reverse registration order so
dependent records can unwind before parent account records.

## Rules

- Tests must create or declare their own fixtures; don't depend on hidden shared
  state.
- Fixture requests must use clean relative paths, without leading slashes,
  absolute URLs, protocol-relative URLs, or backslashes, so they stay on the
  configured non-production fixture host.
- Domain suites should tag fixture metadata with the `runId` so reports can find
  orphaned records.
- Cleanup handlers must forward the provided abort signal into fixture requests so
  timed-out child cleanup stops before parent records unwind.
- Report cleanup failures with the fixture `kind`, `id`, and `owner` fields from
  the manager result.
- Use QA-290 routing fields when fixture cleanup points at a downstream service.
