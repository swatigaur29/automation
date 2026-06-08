# Quality assurance feature suite

This repository defines the **behavioral specification and supporting test tooling** for all customer-facing user flows in the app's checkout experience. The work lives **outside the app repository**. That separation creates a central, automation-ready source of truth for both **test coverage via .feature files** and **execution infrastructure such as scripts, runners, and configs**.

This suite supports:

- ✅ Gherkin `.feature` files for declarative coverage.
- ✅ Automated test execution with [**Playwright**](https://playwright.dev/) for desktop and mobile web runs.
- ✅ Native mobile automation via [**Appium**](https://appium.io/) across iOS and Android.
- ✅ Load and performance testing via [**Artillery**](https://www.artillery.io/).
- ✅ Changelog generation with [`git-cliff`](https://git-cliff.org/).
- ✅ GitHub pull request creation via command-line automation.

---

## 📁 Folder structure

```text
features/
├── checkout/
│   ├── add-card.feature
│   ├── stored-card.feature
│   └── ...
├── auth/
├── account/

bin/
├── setup          # Command-line setup and dependency checks
├── pr             # GitHub pull request creation script
├── publish-report # Allure site generation + S3 publish

appium/            # Mobile test support
├── capabilities/
├── tests/

playwright/        # Web and mobile web end-to-end tests
├── tests/

artillery/         # Load test scenarios and configs
├── scenarios/
```

Each part of this suite is modular and independent, yet integrated through tag filtering, shared setup, and naming conventions.

## 🧭 UI automation conventions

- Existing suites already register the page objects and selector maps they need, so you can run tests without creating anything new.
- When you add a brand-new flow or screen, extend the selector module under `selectors/<domain>/<screen>.selectors.ts` (exporting maps per platform) and extend or add a page object that receives the shared `DriverAdapter`.
- Treat page objects as the required integration layer for new UI behaviors. Keeping driver calls inside them makes the same actions reusable from step definitions, autonomous agents, CLI utilities, or load and performance tests.
- Keep step definitions declarative and call into page objects or adapters rather than manipulating Playwright/Appium handles directly.

### Register pages in step files

Register page instances once per scenario using a Cucumber hook, then retrieve them anywhere via `getPage`.

```ts
Before(function (this: World): void {
	this.setPage("native", "checkout", createWebCheckoutPage(this.adapter));
});
```

And later in a step:

```ts
Given("some scenario", async function (this: World): Promise<void> {
	this.getPage("native", "checkout").addCard(/* ... */);
});
```

## Manual test checklist generator

This script extracts `@manual` tagged scenarios from `.feature` files and writes them to a structured Google Sheet with formatting, filters, and tracking columns. Google Sheets remains the source of truth for checklist execution; Linear issue creation is optional linking when configured.

### ✅ What it does

- Parses `.feature` files using `gherkin-parse`.
- Inherits feature-level tags such as `@manual`, `@web`, and `@native`.
- Expands `Scenario Outline` examples into individual rows.
- Interpolates placeholders in steps, doc strings, and data tables.
- Prepends background steps to each scenario.
- Writes output to a Google Sheet in a shared drive.
    - Tabs named `Manual Checklist (Mobile)` and `Manual Checklist (Web)`.
    - One row per manual scenario.
- Optionally creates a Linear issue linked to the Sheet.
- Adds:
    - ✅ Checkbox column.
    - 🧪 Feature name.
    - 🧾 Full scenario name.
    - 🪜 Step list with fully interpolated values.
    - 👤 Assigned QA column with an editable user chip.
    - 🔗 File path with a GitHub link.
    - 🏷️ Tags column.
- Formats the sheet with:
    - Frozen header and checkbox column.
    - Text wrapping.
    - Header styling.
    - Automatically sized columns.

### 🧪 Running the script

```bash
npm run create:checklist
```

The `manual-checklist` GitHub Actions workflow runs on `repository_dispatch` events (`web-release`, `native-release`) and supports manual triggers. Set the repo secrets `GOOGLE_DRIVE_CREDENTIALS` and `GOOGLE_DRIVE_ID` before running it.

### 🔐 Required environment variables

```env
GITHUB_REPO_ROOT=https://github.com/your-org/new-qa-automation/blob/main/
GOOGLE_DRIVE_CREDENTIALS=<base64-encoded-service-account-json>
GOOGLE_DRIVE_ID=<your-shared-drive-id>
```

### 🔗 Optional Linear issue creation

Checklist generation does not require Linear. To create a Linear issue after creating the Sheet, configure `LINEAR_API_KEY` as a secret and `LINEAR_TEAM_ID` as a variable; optional variables are `LINEAR_PROJECT_ID`, `LINEAR_STATE_ID`, `LINEAR_ASSIGNEE_ID`, and comma-separated `LINEAR_LABEL_IDS`. If the required Linear values are missing, the script still creates the Sheet and logs that it skipped Linear.

### 🚀 Release dispatch metadata

App repositories can trigger checklist generation with `repository_dispatch` event types `web-release` or `native-release`. The workflow accepts `web_version`, `native_version`, or `git_tag` for the QA repo checkout ref, and passes these optional release metadata fields through to the script and Linear issue body when provided: `source_repository`, `source_sha`, `release_tag`, `release_version`, and `release_url`.

For release-triggered QA runs, the current rollout dependency requires mirrored QA repo tags named `web-v{version}` and `native-v{version}` that resolve to the intended automation snapshot. Keep that tag mirroring in the rollout checklist and release coordination path. It is not a merge blocker for workflow changes in this repo.

### ✨ Output

The script produces a Google Sheet with:

- One row per scenario.
- Clickable file links.
- Step-by-step assertions.
- QA assignment and tag tracking.
- GitHub Actions step outputs named `sheet_url` and, when created, `linear_issue_url`.

---

## Step stub generator

Use the convert script to scaffold TypeScript step definitions from existing `.feature` files.

```bash
npm run create:steps
```

You can also target a single feature file or a subdirectory. Pass paths after `--` to forward them to the script:

```bash
# Single feature
npm run create:steps -- features/checkout/add-card.feature

# Directory of features
npm run create:steps -- features/checkout
```

### What it does

- Parses every feature under `features/`.
- Preserves the order of Background and Scenario steps, de-duplicating identical sentences.
- Writes one `.steps.ts` file per feature under `steps/<platform>/…`.
    - `features/web/...` → `steps/web/...`
    - `features/native/...` → `steps/native/...`
- Emits Cucumber `Given`/`When`/`Then` stubs with placeholder boilerplate and `@see` links back to the source feature.

Important behavior:

- It generates or updates files only when they're still stubs. If a `.steps.ts` file no longer contains the placeholder line `Not implemented yet.`, the script skips it and doesn't sync text changes from the `.feature` file.
- If a stub file still contains the placeholder and the feature text changed, the script overwrites the stub to reflect the new wording.
- To force regeneration after you’ve begun implementing a file, delete the corresponding `.steps.ts` or reintroduce the placeholder, then re-run the command.

---

## 🔌 Test runner integration

### ✅ Playwright

- Supports full web and mobile web execution.
- Scenarios tagged with `@web` and `@automation` are candidates for Playwright based execution.
- Integrates with continuous integration runners using tags or paths to map to Playwright config files.
- Includes a `@demo` homepage scenario (`features/web/demo/myapp-home.feature`) that opens <https://www.junipersquare.com> for quick smoke checks. Run `npm run demo:web` to exercise it sequentially across Chrome, Edge, Firefox, and Safari in headed mode, or target a single browser with `npm run demo:web:chrome`, `npm run demo:web:edge`, `npm run demo:web:firefox`, or `npm run demo:web:safari`.

### ✅ Appium

- Scenarios tagged with `@native` and `@automation` cover native end-to-end tests.
- Define device capabilities in `drivers/ui/native/capabilities/` (Android defaults to `android.settings.json`, iOS defaults to `ios.settings.json`).
- Override runtime values with environment variables such as `APPIUM_DEVICE_NAME`, `APPIUM_PLATFORM_VERSION`, `APPIUM_BUNDLE_ID`, or `APPIUM_UDID` when you need to match a specific emulator/simulator.
- Android runs automatically attach to the first ready device reported by `adb` (physical > emulator). If nothing is available, the configured AVD in `drivers/ui/native/capabilities/android.settings.json` launches and shuts down after the run.
- iOS runs reuse the first booted simulator reported by `xcrun simctl`; otherwise the configured device profile in `drivers/ui/native/capabilities/ios.settings.json` boots and cleans up once the session ends.
- Native runs fetch the latest the app binaries directly from Bitrise. Provide `BITRISE_API_TOKEN`, `BITRISE_ANDROID_APP_SLUG`, and `BITRISE_IOS_APP_SLUG` (plus optional `BITRISE_{PLATFORM}_ARTIFACT_PATTERN`) so `bin/run-with-appium` can download the `.apk`/`.ipa`/`.app` ahead of every run. iOS simulator targets expect a `.app` bundle (zipped is fine), while physical devices require an `.ipa`, and the helper script automatically picks the correct artifact type. Set `NATIVE_VERSION` (or `MOBILE_VERSION`) to pin automation to a specific app release; omit it to fall back to the newest successful build. Use `NATIVE_ARTIFACT_HOST` to opt into future providers (defaults to `bitrise` today).
- Tests live in `appium/tests/` and may reference shared Gherkin steps.
- `npm install` automatically ensures the Appium UiAutomator2 and XCUITest drivers are available and warns if Android or Xcode tooling is missing locally.
- Local scripts (`npm run test:native:android`, `npm run test:native:ios`, or `bin/run-native-matrix`) automatically reuse an existing Appium server or launch one via `bin/run-with-appium`; set `APPIUM_SERVER_URL` to opt into an external grid.
- Remote native execution is provider-driven. Set `NATIVE_REMOTE_PROVIDER=browserstack`, `BROWSERSTACK_USERNAME`, `BROWSERSTACK_ACCESS_KEY`, and `APPIUM_APP` (or `BROWSERSTACK_ANDROID_APP_ID` / `BROWSERSTACK_IOS_APP_ID`) to run Appium sessions on BrowserStack without starting local Appium; provider-specific device and OS overrides can use `BROWSERSTACK_ANDROID_DEVICE`, `BROWSERSTACK_ANDROID_OS_VERSION`, `BROWSERSTACK_IOS_DEVICE`, or `BROWSERSTACK_IOS_OS_VERSION`. BrowserStack is the first supported provider, and the native remote boundary keeps LambdaTest or AWS Device Farm additions separate from workflow rewrites.
- GitHub Actions workflow `.github/workflows/native-nightly.yml` currently supports manual native BrowserStack E2E coverage for Android and iOS; re-enable its commented schedule after the runner and provider environment is ready. Configure the `native-nightly-qa` environment with `BROWSERSTACK_USERNAME`, `BROWSERSTACK_ACCESS_KEY`, `BROWSERSTACK_ANDROID_APP_ID`, `BROWSERSTACK_IOS_APP_ID`, and `FASTMAIL_API_TOKEN`; the app IDs should point at the nightly binaries uploaded from the current mobile build source, which can remain Bitrise while the workflow itself stays GitHub-owned.
- Local Appium startup includes `--allow-insecure=uiautomator2:adb_shell` so Android tests can use the `mobile: shell` command through `setOffline()`. Override `APPIUM_ALLOW_INSECURE` to customize the Appium insecure-feature list, or set `APPIUM_ALLOW_INSECURE=` to omit the flag. When an Android run finds an existing local Appium server, `bin/run-with-appium` fails fast unless `APPIUM_ALLOW_EXISTING_INSECURE=1` confirms that server was already started with the required insecure feature. iOS offline tests use XCUITest condition inducers through `setOffline()`. External Appium grids must support the same Android insecure feature and iOS condition inducer commands before running scenarios that toggle native connectivity.
- Start a persistent local server with `npm run appium:start` when you want to share a single Appium instance across multiple test runs.
- Install or update simulator/emulator runtimes with `npm run setup:runtimes` (wraps `bin/setup-mobile-runtimes.js`). It installs Android SDK components for the requested API levels via `sdkmanager` and, on macOS, asks `xcodes` (or `xcversion`) to download the specified iOS simulator versions. Provide `IOS_SIM_RUNTIME_VERSIONS="17,18,26"` or `ANDROID_EMULATOR_APIS="33,34"` to target different runtimes. When `xcodes`/`xcversion` are missing, the helper prints the exact Xcode menu path to finish the install manually.
- GitHub Actions workflow `.github/workflows/native-demo.yml` provisions both an Android emulator and an iOS simulator, starts Appium, and executes the `@demo` scenarios end-to-end for smoke validation. Locally, use `npm run demo:native:android`, `npm run demo:native:ios`, or `npm run demo:native` (each expects a running emulator/simulator and forces headed mode). If you need to target a specific iOS runtime, run `npm run demo:native:ios:17`, `npm run demo:native:ios:18`, or `npm run demo:native:ios:26`.

### ✅ Artillery

- Performance and load scenarios live under `artillery/`.
- For Gherkin scenarios that include `@performance`, create matching `.yml` files or call them from scripts.
- Continuous integration enforces the configured thresholds.

---

## 🧠 Tagging conventions

Each `Scenario` must include a set of tags that describe the nature, scope, and execution requirements of the test.

| Tag               | Description                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `@e2e`            | Critical end-to-end user flows that must always pass                                                |
| `@smoke`          | Surface-level sanity checks for visibility, basic UI wiring, or availability                        |
| `@automation`     | Flow is suitable for fully automated execution via Playwright, Appium, or agents                    |
| `@manual`         | Requires manual steps such as using a real payment method or requesting third-party approval        |
| `@retry`          | Flow expects retryable behavior after failure or rejection                                          |
| `@performance`    | Includes explicit timing expectations such as a 500 ms modal open                                   |
| `@api`            | Service-contract coverage that protects release-gate flows without browser or device state          |
| `@reuse-state`    | Can load reusable browser state, such as a pre-authenticated session, without invalidating behavior |
| `@reset-state`    | Forces clean browser state even when the run provides reusable state                                |
| `@isolated-state` | Runs without reusable browser state for scenarios that require clean session context                |
| `@<domain>`       | Functional domain tag such as `@checkout`, `@auth`, `@event`, or `@payment`                         |
| `@<surface>`      | Platform-specific tag such as `@native` or `@web` when applicable                                   |

> 💡 Use more than one tag per scenario for granular CI targeting and QA visibility.

---

## ✅ Feature authoring guidelines

Every `.feature` file must conform to the following conventions.

### Scope

- One domain area per file.
- Grouped under `features/<platform>/<domain>/`.

### Structure

- Use `Feature:` to define the scope.
- Use `Background:` for shared preconditions.
- Use `Scenario` or `Scenario Outline` as appropriate.
- Use **data tables** or **doc strings** to express parameterized inputs.
- Include **edge cases**, **error handling**, and **retry logic** inline.
- Embed **performance expectations** directly in scenario steps, for example within 500 ms of an action.

### Examples

**Scenario Outline with table:**

```gherkin
Scenario Outline: Reject invalid cards
  Given the modal is open
  When the user enters the following:
    | number        | expiration | cvv | zip   |
    | <card_number> | <expiry>   | <cvv> | <zip> |
  Then the appropriate error message is shown

  Examples:
    | card_number      | expiry | cvv  | zip   |
    | 4242424242421234 | 12/26  | 123  | 94103 |
```

**Scenario with doc string:**

```gherkin
Scenario: Retry with corrected credit card
  Given the user previously submitted:
    """
    number: 4242424242421234
    expiration: 12/26
    cvv: 123
    zip: 94103
    """
  And it failed
  When the user updates the card to:
    """
    number: 4111111111111111
    expiration: 12/26
    cvv: 123
    zip: 94103
    """
  And clicks "Place Order" again
  Then the transaction is processed successfully
```

---

## 💪 Setup and tooling

This suite expects a few command-line tools for setup, changelog generation, and pull request automation. Use the scripts below to install dependencies and check your environment.

### Node, CLIs, and shared tooling

```bash
npm run setup
```

This script:

- Checks for required tools: `gh`, `git-cliff`, and `nvm`.
- Installs automatically via Homebrew when available.
- Prompts for manual installation with links when not found.

### Appium drivers and mobile dependencies

```bash
npm run setup-appium
```

This installs the UiAutomator2/XCUITest drivers, verifies Appium ≥3.x, and warns when Android or Xcode prerequisites are missing locally.

### Simulator/emulator runtimes

```bash
npm run setup:runtimes
```

Wraps `bin/setup-mobile-runtimes.js` to install Android SDK components for the requested API levels via `sdkmanager` and, on macOS, asks `xcodes` or `xcversion` to download the chosen iOS simulator versions. Provide `IOS_SIM_RUNTIME_VERSIONS` or `ANDROID_EMULATOR_APIS` to customize targets.

### Playwright browsers

```bash
npm run browsers:install
```

Installs the full Playwright browser bundle (Chromium, Firefox, WebKit, and Edge) so web suites can run locally or in CI without an extra `npx playwright install` step.

---

## 🚀 Quick runbook

- Install deps:
    - `npm ci`
- Start MailHog and wait until ready:
    - `npm run mailhog:up && npm run mailhog:wait`
- Optional: purge inbox between runs—useful for magic-link flows:
    - `npm run inbox:purge`
- Run a quick passing smoke (tagged `@smoke`):
    - `npm run dev:web:chromium` (runs headful locally; sets `HEADLESS=0`)
- Open the Allure report locally after a run:
    - `npm run report:open`

Notes:

- Local inbox base address defaults to `http://localhost:8025`. Override with `INBOX_HTTP_URL`.

- Set `HEADLESS=0` to run headful locally. Dev scripts already set this. CI runs headless by default.
- CI defaults to running `@smoke`; the included “Allure debug smoke” scenario passes without app dependencies.

### Automation audit trail

Retries, guardrail decisions, self-healing hooks, and failure classification now emit scenario-scoped audit JSON under `reports/results/automation-audit`.

- Cucumber and Allure attach records only when a scenario produces audit entries.
- The audit trail is review signal for automation behavior. It must not silently turn product failures into passes.
- Current native launch retries produce evidence under the conservative classifications `product_failure`, `automation_flake`, `environment_issue`, and `selector_drift`.

---

## ✉️ Testing magic links with an inbox provider

Capture outbound emails, for example, login magic links, locally, and in CI using a vendor-agnostic inbox such as MailHog or Mailpit.

- Start a local Simple Mail Transfer Protocol (SMTP) capture:
    - MailHog: `npm run mailhog:up`: SMTP address `localhost:1025`; Web UI and API `http://localhost:8025`
    - Or run your preferred provider and set `INBOX_HTTP_URL` to its API base.

- Point your app under test to the SMTP server:
    - Host: `localhost`
    - Port: `1025`
- Transport Layer Security (TLS): off; plaintext for local

- Optional: purge between tests:
    - `INBOX_HTTP_URL=http://localhost:8025 npm run inbox:purge`

- Select inbox provider:
    - `INBOX_DRIVER=mailhog` (SMTP capture, default), `INBOX_DRIVER=gmail`, or `INBOX_DRIVER=fastmail`

- Required envs by provider:
    - FastMail: `INBOX_DRIVER=fastmail`, `FASTMAIL_API_TOKEN`
    - Gmail: `INBOX_DRIVER=gmail`, `GMAIL_ACCESS_TOKEN` (or `GMAIL_SA_KEYFILE`)
    - MailHog: `INBOX_DRIVER=mailhog` (optionally set `INBOX_HTTP_URL`)

- Example: programmatic access in tests:

    ```ts
    import {
    	purgeInbox,
    	waitForMagicLink,
    } from "#drivers/messaging/email.provider";

    await purgeInbox();
    // Trigger login that sends the magic link to test.user@example.com
    const link = await waitForMagicLink({
    	to: "test.user@example.com",
    	subjectIncludes: "Your Magic Link",
    });
    await this.adapter.goto(link);
    ```

CI tip: you can retrieve emails via the FastMail JMAP API or Gmail API in CI without running MailHog. Configure `INBOX_DRIVER` and the provider credentials via repository secrets. If you prefer a local SMTP sink outside of Actions, you can still run `docker-compose.mailhog.yml` and set `INBOX_HTTP_URL` accordingly.

### Gmail API mode

- Use Gmail’s REST API instead of a local SMTP sink.
- Two auth options:
    - Provide an OAuth access token: set `GMAIL_ACCESS_TOKEN`.
    - Use a service account keyfile (optional domain-wide delegation):
        - `GMAIL_SA_KEYFILE=/path/to/service-account.json`
        - Optional: `GMAIL_SA_SUBJECT=user@your-domain.com` (impersonate user)
        - Optional: `GMAIL_SCOPES` (comma/space delimited; defaults to `https://www.googleapis.com/auth/gmail.modify`)
- Other optional envs:
    - `GMAIL_USER_ID` (defaults to `me`)
    - `INBOX_MAX_RESULTS` (defaults to 50)
    - `GMAIL_API_URL` (defaults to `https://gmail.googleapis.com`)

Local dev quickstart (OAuth to your own mailbox):

```bash
# Create a Google OAuth 2.0 Client (Desktop app) in Cloud Console
# Set these (you will be prompted if omitted):
export GMAIL_OAUTH_CLIENT_ID=your_client_id
export GMAIL_OAUTH_CLIENT_SECRET=your_client_secret

# Run the helper; it opens a browser and writes tokens to .env
npm run authorize:gmail

# The adapter reads GMAIL_ACCESS_TOKEN from .env
```

Notes:

- The helper requests `gmail.modify` scope and writes `GMAIL_ACCESS_TOKEN` (and `GMAIL_REFRESH_TOKEN` if provided) into `.env`.
- The adapter currently uses only `GMAIL_ACCESS_TOKEN`. If it expires, re-run `npm run authorize:gmail`.

Example (service account with delegation):

```bash
export GMAIL_SA_KEYFILE=./secrets/sa.json
export GMAIL_SA_USER=test.user@example.com
export GMAIL_SCOPES="https://www.googleapis.com/auth/gmail.modify"
```

GitHub Actions setup (service account only):

- Add repository secrets:
    - `GMAIL_CREDENTIALS`: base64-encoded contents of your service account JSON key
    - `GMAIL_SA_USER`: the user to impersonate (optional if not using domain-wide delegation)
- The workflow decodes `GMAIL_CREDENTIALS` to a temporary file and exports `GMAIL_SA_KEYFILE` for tests. OAuth tokens are for local development only.

How to create `GMAIL_CREDENTIALS`:

```bash
# macOS
base64 -b 0 path/to/service-account.json
# Linux
base64 -w0 path/to/service-account.json
```

### FastMail JMAP mode

- Use FastMail's JMAP API instead of a local SMTP sink.
- Required envs:
    - `INBOX_DRIVER=fastmail`
    - `FASTMAIL_API_TOKEN` (API token from FastMail account settings)
- Optional envs:
    - `FASTMAIL_SESSION_URL` (defaults to `https://api.fastmail.com/.well-known/jmap`)
    - `INBOX_MAX_RESULTS` (defaults to 50)

GitHub Actions setup:

- Add repository secrets:
    - `FASTMAIL_API_TOKEN`
- Export in workflow env:
    - `INBOX_DRIVER=fastmail`
    - `FASTMAIL_API_TOKEN=${{ secrets.FASTMAIL_API_TOKEN }}`

---

## 🚀 Open a pull request

Use the included pull request script to create a GitHub pull request with fields filled automatically, changelog from `git-cliff`, extracted Jira ticket links, and inferred test coverage checkboxes.

```bash
./bin/pr --title "My PR title"
```

### Options

| Flag      | Description                                            |
| --------- | ------------------------------------------------------ |
| `--title` | Required. Title of the pull request.                   |
| `--base`  | Optional. Base branch, defaults to `main`.             |
| `--draft` | Optional. Opens the pull request in draft mode.        |
| `--body`  | Optional. Path to a custom pull request body template. |
| `--help`  | Shows usage instructions.                              |

If `git-cliff` is available, the script extracts and cleans the changelog automatically. It also:

- Adds formatted links to Jira issues.
- Detects whether test files changed and checks the corresponding box.
- Prompts you to edit the body in the editor defined by `$EDITOR` and falls back to `nano` or `vi`.

See the full `bin/pr` in this repository for implementation details.

## Listing fixtures for checkout ticket types

`features/web/checkout/ticket-types.feature` relies on listings that match specific delivery and transfer types. Use the finder script to generate an NDJSON file containing a few samples per delivery group, then load it in step definitions.

Generate fixtures:

```bash
node bin/find-events-by-delivery.js \
	--profile staging-web \
	--output reports/delivery-report.ndjson \
	--sample-size 3
```

Use in step definitions (example):

```ts
import {
	loadListingFixtures,
	selectListingFixture,
} from "#utils/listing-fixtures";

const fixtures = await loadListingFixtures("reports/delivery-report.ndjson");
const listing = selectListingFixture(fixtures, {
	deliveryGroup: "mobile_transfer",
	transferType: "ticketmaster",
});
```

## Commit message convention

This project uses the Conventional Commits standard for all commits.

```text
type(scope): short description
```

### Common types

| Type     | Usage                                                |
| -------- | ---------------------------------------------------- |
| feat     | Adds new test scenarios or feature files.            |
| fix      | Corrects bugs or updates `.feature` files.           |
| test     | Adds or refines test logic or examples.              |
| docs     | Changes this README or related documentation.        |
| refactor | Reorganizes files or tags without altering behavior. |

### Examples

```text
feat(checkout): add edge case for insurance opt-out
fix(auth): correct login flow background block
docs(readme): document commit format and tag usage
```

`git-cliff` parses conventional commits for changelog generation and uses them to infer scopes, features, and category groupings.

---

## 🔄 Optional tag-to-runner mapping

| Scenario tags                    | Assigned runner or flow           |
| -------------------------------- | --------------------------------- |
| `@checkout @e2e @automation`     | Playwright continuous integration |
| `@checkout @e2e @native @manual` | Appium for QA-led runs            |
| `@checkout @performance`         | Artillery or Lighthouse pipelines |
| `@event @smoke`                  | Playwright smoke test bucket      |

---

## 📋 Acceptance criteria summary

- ✅ One feature per domain area.
- ✅ Uses Background for setup.
- ✅ All flows modeled as Scenario or Scenario Outline.
- ✅ Tags present on every Scenario.
- ✅ Retry and performance expectations inline.
- ✅ Readable by humans and machines.
- ✅ Approved by the QA lead.

---

## 📌 References

- [Appium documentation](https://appium.io/docs/en/about-appium/intro/)
- [Artillery documentation](https://www.artillery.io/docs)
- [CSpell](https://github.com/streetsidesoftware/cspell)
- [Cucumber.js documentation](https://github.com/cucumber/cucumber-js)
- [Gherkin lint](https://github.com/gherkin-lint/gherkin-lint)
- [Gherkin reference](https://cucumber.io/docs/gherkin/)
- [QA API automation strategy](docs/api/automation-strategy.md)
- [Playwright test runner](https://playwright.dev/docs/test-intro)
- [Vale](https://vale.sh/)

---

## 🚦 Continuous integration triggers and versioned runs

Your app repositories trigger this project after deploys, and web automation currently supports manual runs for the nightly QA path while the automatic nightly schedule waits for runner setup.

- `.github/workflows/web-nightly.yml` currently runs manual web `@e2e` coverage across browsers and form factors against the nightly QA build; re-enable its commented schedule after the runner environment is ready.
- `repository_dispatch` events named `web-release` or `native-release` run `@smoke` by default for the deployed environment. Legacy setups may use `mobile-release`.
- The API job supports pull-request smoke, nightly regression, manual, and `api-release` dispatch runs when `API_TESTS_ENABLED=true`.
- Manual runs use `workflow_dispatch` with optional `web_version` or `native_version` inputs.
- API pull-request smoke runs `@api and @smoke and @automation`. API nightly regression runs `@api and @automation`. Manual or dispatch runs can pass a narrower tag expression through `tags` or `api_tags`.
- API reports publish to `s3://qa-test-reports/automation/api/<timestamp>/latest` when AWS report-publishing secrets exist. See [API report triage](docs/api/reporting-triage.md) for field expectations, owner routing, and rerun commands.
- Report hosting uses S3-hosted Allure static sites as the canonical triage surface and GitHub Actions artifacts as the raw-result fallback. See [QA report hosting decision](docs/report-hosting-decision.md) for access, retention, link format, and failure behavior.

### Web nightly environment

The web nightly workflow uses the GitHub Environment `web-nightly-qa`. Configure the Environment variable `WEB_QA_DOMAIN` to the nightly QA build URL, currently `https://qa.junipersquare.com`. The workflow passes that value to the existing runtime config as `DOMAIN`; the URL is not hardcoded in TypeScript or as the workflow's only source of truth.

The QA automation runner contract starts with the generated ARC runner label `platform-qa-automation-ubuntu-development`. The GitHub Environment variable `WEB_QA_DOMAIN` remains the domain source of truth for nightly runs. The QA-owned runner image `ghcr.io/your-org/new-qa-automation/qa-automation-runner:latest` bakes Playwright OS dependencies only; Playwright browser binaries stay repo-managed through the existing setup workflow. Platform owns ARC and runner enablement, while QA owns the runner image dependency freshness and the workflows that consume it.

### Portable QA execution contract

Nightly runs use `bin/qa-run` as the scheduler-neutral execution boundary. GitHub Actions calls it first so scheduled QA coverage can ship now, and merge-triggered GitHub workflows, EKS Jobs, Fargate tasks, CodeBuild, or local shells can call the same entrypoint later without rewriting the test command.

```bash
bin/qa-run --surface web --tags "@e2e" --target-env qa --browser chromium --form-factor desktop --source-ref "$GITHUB_REF" --source-sha "$GITHUB_SHA"
bin/qa-run --surface native --tags "@e2e and @native" --target-env qa --platform Android --device "Google Pixel 8" --os-version "14.0"
```

The entrypoint accepts `--surface`, `--tags`, `--target-env`, `--source-ref`, `--source-sha`, web matrix inputs, native matrix inputs, `--results-dir`, and `--parallel`. It preserves the Cucumber exit code and publishes an Allure report to S3 only when callers configure `QA_RUN_REPORT_S3_BUCKET`/`QA_RUN_REPORT_S3_PREFIX` or `S3_BUCKET`/`S3_PREFIX`; otherwise it keeps the existing GitHub artifact behavior. S3 report prefixes should encode the run type, surface, GitHub run ID, and matrix shard so nightly and future merge-triggered results can coexist.

### Version tagging

- Web app version `2025.10.2` → tag this repository as `web-v2025.10.2`.
- Native app version `2025.10.2` → tag this repository as `native-v2025.10.2`.

### Local versioned runs

Run this repository at a tag matching your app version.

```bash
WEB_QA_VERSION=2025.10.2 npm run test:web        # desktop web, all browsers concurrently
WEB_QA_VERSION=2025.10.2 npm run test:web:mobile # mobile web emulation for Chrome and Safari
NATIVE_QA_VERSION=2025.10.2 npm run test:native  # native runs for Android and iOS concurrently
npm run test:api:smoke                           # API smoke subset
npm run test:api:regression                      # full API regression subset
```

### External trigger snippet for web and native repos

Add a job that fires `repository_dispatch` to this repository after a successful deploy. Example for a web release:

```yaml
name: Notify QA Automation

on:
    workflow_run:
        workflows: ["Deploy"]
        types: ["completed"]

jobs:
    notify-qa:
        if: ${{ github.event.workflow_run.conclusion == 'success' }}
        runs-on: ubuntu-latest
        steps:
            - name: Dispatch web release to QA repo
              uses: peter-evans/repository-dispatch@v3
              with:
                  token: ${{ secrets.QA_AUTOMATION_PAT }}
                  repository: your-org/new-qa-automation
                  event-type: web-release
                  client-payload: |
                      {"web_version":"2025.10.2","release_version":"2025.10.2","release_tag":"web-v2025.10.2","source_repository":"your-org/web-consumer","source_sha":"${{ github.event.workflow_run.head_sha }}","release_url":"https://github.com/your-org/web-consumer/releases/tag/web-v2025.10.2","tags":"@smoke"}
```

For native deployments add:

```yaml
- name: Dispatch native release to QA repo
  uses: peter-evans/repository-dispatch@v3
  with:
      token: ${{ secrets.QA_AUTOMATION_PAT }}
      repository: your-org/new-qa-automation
      event-type: native-release
      client-payload: |
          {"native_version":"2025.10.2","release_version":"2025.10.2","release_tag":"native-v2025.10.2","source_repository":"your-org/client","source_sha":"${{ github.sha }}","release_url":"https://github.com/your-org/client/releases/tag/native-v2025.10.2","tags":"@smoke"}
```

For API release validation add:

```yaml
- name: Dispatch API release to QA repo
  uses: peter-evans/repository-dispatch@v3
  with:
      token: ${{ secrets.QA_AUTOMATION_PAT }}
      repository: your-org/new-qa-automation
      event-type: api-release
      client-payload: |
          {"api_tags":"@api and @smoke and @automation"}
```

Notes:

- `QA_AUTOMATION_PAT` should have `repo` scope on the QA repository.
- The QA workflow `.github/workflows/qa-matrix.yml` checks out tag `web-v{web_version}` or `native-v{native_version}` when provided and otherwise falls back to `git_tag` or the current ref.
- The manual checklist workflow `.github/workflows/manual-checklist.yml` uses the same dispatch event names and checkout fields, then passes `source_repository`, `source_sha`, `release_tag`, `release_version`, and `release_url` into checklist generation and optional Linear issue creation.
- Keep `API_TESTS_ENABLED` unset or `false` until the API step-definition layer is executable. The workflow wiring exists now, but the gate prevents undefined Gherkin steps from breaking unrelated pull requests.
