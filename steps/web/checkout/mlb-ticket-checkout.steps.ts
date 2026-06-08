/**
 * @see {@link features/web/checkout/mlb-ticket-checkout.feature}
 *
 * Steps also used in this feature but implemented in other files:
 * - "the user completes authentication"       → steps/web/checkout/paypal-checkout.steps.ts
 * - "the user is on the checkout page"        → steps/web/checkout/paypal-checkout.steps.ts
 * - "the user sees the order confirmation page within {int} ms"
 *                                             → steps/web/checkout/paypal-checkout.steps.ts
 *
 * Navigation pattern follows:
 * - PR #96  (feat: add delivery listing fixtures) — loadListingFixtures / selectListingFixture
 * - PR #124 (feat: automate insurance checkout)   — seo_url-based navigation + dismissBlockingModalIfPresent
 */

// cspell:words ndjson mlb

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import { RUNTIME } from '#support/config/runtime.config';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import { parseDocStringToArray } from '#support/gherkin.utils';
import type { World } from '#support/world';
import { loadListingFixtures } from '#utils/listing-fixtures';

const CHECKOUT_PAGE_RENDER_TIMEOUT = 10_000;
const MLB_DISCLOSURE_SECTION_TIMEOUT = 5_000;
const MLB_ACCOUNT_INFO_SCREEN_TIMEOUT = 30_000;
const CHECKOUT_PAGE_LOAD_TIMEOUT = 30_000;
const MLB_NAVIGATION_TIMEOUT = 60_000;
const MLB_FIXTURES_FILE = 'fixtures/mlb-ticket-listings.ndjson';
const DEFAULT_MLB_FIRST_NAME = 'Automation';
const DEFAULT_MLB_LAST_NAME = 'QA';

/** Stored between steps in the subsequent-purchase scenario. */
let storedMlbEmail: string | undefined;

Before(
	{ tags: '@mlb', timeout: 180_000 },
	async function (this: World): Promise<void> {
		if (!this.adapter) {
			await this.init();
		}
		storedMlbEmail = undefined;
		this.setPage('web', 'auth', createWebAuthPage(this.adapter));
		this.setPage('web', 'home', createWebHomePage(this.adapter));
		this.setPage('web', 'listing', createWebListingPage(this.adapter));
		this.setPage(
			'web',
			'listingDetail',
			createWebListingDetailPage(this.adapter),
		);
		this.setPage('web', 'checkout', createWebCheckoutPage(this.adapter));
		// Each scenario navigates to its own event via the step definitions
		// (navigateToMlbTicketCheckout / the user picks a non-MLB ticket).
		// No pre-navigation needed here.
	},
);

// ─── Background / shared navigation ──────────────────────────────────────────

/**
 * Wait for the checkout page to be loaded and ready.
 *
 * In the Background: navigation was already done by the Before hook; this step
 * simply confirms the page is ready after authentication completes.
 *
 * In scenario body (e.g. "the user picks another MLB ticket … And the user
 * reaches the checkout page"): navigateToMlbTicketCheckout already called
 * navigateToCheckoutScreen, so this step only waits for the page to settle.
 */
Given(
	'the user reaches the checkout page',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

// ─── MLB / non-MLB ticket navigation ─────────────────────────────────────────

/**
 * Navigate to an MLB ticket checkout using the pre-generated fixture file.
 * Fixture file: fixtures/mlb-ticket-listings.ndjson
 * Format follows PR #96 + PR #124 (seo_url, listing_index fields).
 *
 * Filters for any MLB ticket (TM or TDC). For type-specific selection use
 * "the user picks an {string} ticket".
 */
Given(
	'the user picks an MLB ticket',
	{ timeout: 180_000 },
	async function (this: World): Promise<void> {
		await navigateToMlbTicketCheckout.call(this, 'mlb');
	},
);

/**
 * Navigate to a non-MLB ticket checkout.
 * Uses the home page to find any popular event with a mobile-delivery listing.
 */
Given(
	'the user picks a non-MLB ticket',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').selectMetro('Chicago');
		await this.getPage(this.platform, 'home').selectPopularEvent(1);
		await this.getPage(this.platform, 'listing').selectListing(0);
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();

		// Handle auth redirect (same pattern as navigateToMlbTicketCheckout).
		const AUTH_EMAIL_SELECTOR = `//input[@name='email']`;
		try {
			await this.adapter.waitForSelector?.(AUTH_EMAIL_SELECTOR, {
				state: 'visible',
				timeout: 10_000,
			});
			await this.getPage(this.platform, 'auth').loginAsNewUser(
				'qa@example.com',
			);
		} catch {
			// Already on checkout page (active session).
		}
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_LOAD_TIMEOUT,
		);
	},
);

/**
 * Navigate to checkout for a specific MLB ticket type (quoted string form).
 * ticket_type values: 'MLB TM', 'MLB TDC'
 */
Given(
	'the user picks an {string} ticket',
	{ timeout: 180_000 },
	async function (this: World, ticketType: string): Promise<void> {
		await navigateToMlbTicketCheckout.call(this, ticketType);
	},
);

/**
 * Navigate to checkout for a specific MLB ticket type from Scenario Outline parameters
 * (unquoted). Handles the MLB TM and MLB TDC variants.
 */
Given(
	/^the user picks an (MLB TM|MLB TDC) ticket$/,
	{ timeout: 180_000 },
	async function (this: World, ticketType: string): Promise<void> {
		await navigateToMlbTicketCheckout.call(this, ticketType);
	},
);

/**
 * Alias for "the user picks an {string} ticket" — covers both MLB TM and TDC
 * in a single step for the subsequent-purchase scenario.
 */
Given(
	'the user picks an MLB TM or MLB TDC ticket',
	{ timeout: 180_000 },
	async function (this: World): Promise<void> {
		await navigateToMlbTicketCheckout.call(this, 'mlb');
	},
);

/** Navigate to a second MLB ticket for the subsequent-purchase session scenario. */
Given(
	/^the user picks another MLB TM\/MLB TDC ticket$/,
	{ timeout: 180_000 },
	async function (this: World): Promise<void> {
		await navigateToMlbTicketCheckout.call(this, 'mlb', 1);
	},
);

// ─── MLB data disclosure section ──────────────────────────────────────────────

Then(
	'the user sees the MLB data disclosure section within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForMlbDisclosureSection(
			timeoutMs,
		);
	},
);

Then(
	'the MLB opt-in checkbox appears unchecked by default',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbOptInCheckboxUnchecked(MLB_DISCLOSURE_SECTION_TIMEOUT);
	},
);

Then(
	'the user sees the MLB data disclosure section on the checkout page',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbDisclosureSectionVisible(MLB_DISCLOSURE_SECTION_TIMEOUT);
	},
);

Then(
	'the user sees the MLB webpage link in the email opt-in option',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').verifyMlbWebpageLink(
			MLB_DISCLOSURE_SECTION_TIMEOUT,
		);
	},
);

Then(
	'the user sees the MLB team webpage link as underlined text',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbTeamWebpageLinkUnderlined(MLB_DISCLOSURE_SECTION_TIMEOUT);
	},
);

Then(
	"the MLB data disclosure section isn't visible",
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbDisclosureSectionNotVisible(MLB_DISCLOSURE_SECTION_TIMEOUT);
	},
);

Then(
	'the user sees the checkout page with payment method selection',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').verifyPaymentMethodSelection(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

// ─── Opt-in checkbox interaction ──────────────────────────────────────────────

Given(
	'the user {string} the MLB opt-in checkbox',
	async function (this: World, action: string): Promise<void> {
		const normalizedAction = action.trim() as 'checks' | 'leaves unchecked';
		if (
			normalizedAction !== 'checks' &&
			normalizedAction !== 'leaves unchecked'
		) {
			throw new Error(
				`Unknown MLB opt-in action: "${action}". Expected "checks" or "leaves unchecked".`,
			);
		}
		await this.getPage(this.platform, 'checkout').handleMlbOptInCheckbox(
			normalizedAction,
		);
	},
);

/** Unquoted form used by Scenario Outline parameter substitution. */
Given(
	/^the user (checks|leaves unchecked) the MLB opt-in checkbox$/,
	async function (this: World, action: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').handleMlbOptInCheckbox(
			action as 'checks' | 'leaves unchecked',
		);
	},
);

// ─── Payment method selection and order placement ────────────────────────────

When(
	/^the user initiates the checkout using (.+)$/,
	{ timeout: 120_000 },
	async function (this: World, paymentMethod: string): Promise<void> {
		const checkout = this.getPage(this.platform, 'checkout');
		await checkout.initiateCheckoutWithPaymentMethod(paymentMethod);

		if (paymentMethod === 'PayPal') {
			// Authenticate in the PayPal popup opened by initiateCheckoutWithPaymentMethod.
			// After authorization the main page shows the MLB Account Information screen.
			const { email, password } = TEST_CREDENTIALS.paypal;
			if (!password) {
				throw new Error(
					'PAYPAL_TEST_PASSWORD env var is required for PayPal checkout tests',
				);
			}
			await checkout.enterPayPalCredentials(email, password);
			await checkout.authorizePayPalPayment();
		} else if (paymentMethod === 'Google Pay') {
			// Confirm the Google Pay popup opened by initiateCheckoutWithPaymentMethod.
			await checkout.authorizeGooglePayment(TEST_CREDENTIALS.googlePay.email);
		}
	},
);

When(
	/^the user chooses (.+) as the payment method$/,
	{ timeout: 120_000 },
	async function (this: World, paymentMethod: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').selectPaymentMethodByName(
			paymentMethod,
		);
	},
);

When(
	'the user places the MLB order',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressPurchaseButton();
	},
);

// ─── MLB Account Information screen ──────────────────────────────────────────

When(
	'the web app shows {string} screen',
	{ timeout: 30_000 },
	async function (this: World, screenName: string): Promise<void> {
		if (screenName === 'MLB Account Information') {
			await this.getPage(this.platform, 'checkout').waitForMlbAccountInfoScreen(
				MLB_ACCOUNT_INFO_SCREEN_TIMEOUT,
			);
			return;
		}
		throw new Error(
			`Unknown screen name: "${screenName}". Add support for additional screens if needed.`,
		);
	},
);

Then(
	'the sub copy says',
	async function (this: World, docString: string): Promise<void> {
		const expectedText = parseDocStringToArray(docString).join(' ');
		await this.getPage(this.platform, 'checkout').verifyMlbAccountInfoSubCopy(
			expectedText,
			MLB_ACCOUNT_INFO_SCREEN_TIMEOUT,
		);
	},
);

Then(
	'the note appears saying',
	async function (this: World, docString: string): Promise<void> {
		const expectedText = parseDocStringToArray(docString).join(' ');
		await this.getPage(this.platform, 'checkout').verifyMlbAccountInfoNote(
			expectedText,
			MLB_ACCOUNT_INFO_SCREEN_TIMEOUT,
		);
	},
);

When(
	'the user enters the MLB email, first name and last name',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		const email = `qa+mlb+${Date.now()}@example.com`;
		storedMlbEmail = email;
		await this.getPage(this.platform, 'checkout').enterMlbAccountInfo(
			email,
			DEFAULT_MLB_FIRST_NAME,
			DEFAULT_MLB_LAST_NAME,
			MLB_ACCOUNT_INFO_SCREEN_TIMEOUT,
		);
	},
);

When(
	'the user enters the email, first name and last name associated with the MLB Ballpark account',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		const email = `qa+mlb+${Date.now()}@example.com`;
		storedMlbEmail = email;
		await this.getPage(this.platform, 'checkout').enterMlbAccountInfo(
			email,
			DEFAULT_MLB_FIRST_NAME,
			DEFAULT_MLB_LAST_NAME,
			MLB_ACCOUNT_INFO_SCREEN_TIMEOUT,
		);
	},
);

// ─── Contact information screen ───────────────────────────────────────────────

Then(
	'the user sees contact information screen says',
	async function (this: World, docString: string): Promise<void> {
		const expectedText = parseDocStringToArray(docString).join(' ');
		await this.getPage(this.platform, 'checkout').verifyContactInfoScreen(
			expectedText,
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

Then(
	'the user sees the delivery information message:',
	async function (this: World, docString: string): Promise<void> {
		const expectedLines = parseDocStringToArray(docString);
		const expectedText = expectedLines.join(' ');
		await this.getPage(this.platform, 'checkout').verifyAlertMessage(
			expectedText,
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

// ─── Ticket summary panel assertions ─────────────────────────────────────────

Then(
	'the ticket detail section shows the {string} badge on ticket summary panel',
	async function (this: World, badgeName: string): Promise<void> {
		if (badgeName === 'Verified MLB Tickets') {
			await this.getPage(
				this.platform,
				'checkout',
			).verifyMlbVerifiedBadgeVisible();
			return;
		}
		throw new Error(
			`Unknown badge: "${badgeName}". Add support for additional badge types if needed.`,
		);
	},
);

Then(
	"the ticket detail section doesn't show the {string} badge on ticket summary panel",
	async function (this: World, badgeName: string): Promise<void> {
		if (badgeName === 'Verified MLB Tickets') {
			await this.getPage(
				this.platform,
				'checkout',
			).verifyMlbVerifiedBadgeNotVisible();
			return;
		}
		throw new Error(
			`Unknown badge: "${badgeName}". Add support for additional badge types if needed.`,
		);
	},
);

// ─── Subsequent-purchase session scenario assertions ──────────────────────────

Then(
	"the MLB Account Information screen doesn't appear",
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbAccountInfoScreenNotPresent();
	},
);

Then(
	'the Order confirmation copy shows the same MLB account email that the user previously entered',
	async function (this: World): Promise<void> {
		if (!storedMlbEmail) {
			throw new Error(
				'No stored MLB email found. Ensure a prior step called "the user enters the MLB email, first name and last name" or "the user enters the email, first name and last name associated with the MLB Ballpark account".',
			);
		}
		await this.getPage(this.platform, 'checkout').verifyMlbConfirmationEmail(
			storedMlbEmail,
		);
	},
);

// ─── Internal helper ──────────────────────────────────────────────────────────

/**
 * Load MLB listings from the fixture file and navigate to the checkout page for
 * the selected listing. Follows the PR #96 + PR #124 fixture navigation pattern:
 *
 * 1. Load from fixtures/mlb-ticket-listings.ndjson
 * 2. Select by ticket_type filter (e.g. 'MLB TM', 'MLB TDC', or generic 'mlb')
 * 3. Navigate via seo_url (PR #124 field) if available; fall back to home-page flow
 * 4. Select the listing at listing_index (PR #124 field; defaults to 0)
 * 5. Navigate to checkout screen
 */
// biome-ignore lint/complexity/noExcessiveLinesPerFunction: multi-step fixture navigation — fixture selection, URL adaptation, goto retry, auth detection, and page-load verification are a single cohesive unit
async function navigateToMlbTicketCheckout(
	this: World,
	ticketType: string,
	fixtureOffset = 0,
): Promise<void> {
	const fixtures = await loadListingFixtures(MLB_FIXTURES_FILE);

	// normalizeToken: matches PR #96 behavior — case-insensitive, punctuation-folded
	const matchingFixtures = fixtures.filter((f) => {
		if (!ticketType || ticketType.toLowerCase() === 'mlb') {
			return (f.transfer_type ?? '').toLowerCase().includes('mlb');
		}
		const ft = (f.ticket_type ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
		const tt = ticketType.toLowerCase().replace(/[^a-z0-9]+/g, '_');
		return ft.includes(tt);
	});

	if (matchingFixtures.length === 0) {
		throw new Error(
			`No MLB fixture found for ticket_type="${ticketType}" in ${MLB_FIXTURES_FILE}. ` +
				'Populate the file by running: bin/find-events-by-delivery.js --ticket-type mlb',
		);
	}

	// matchingFixtures.length > 0 is guaranteed by the check above
	// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
	// biome-ignore lint/style/noNonNullAssertion: guaranteed non-null by the check above
	const fixture = (matchingFixtures[fixtureOffset] ?? matchingFixtures[0])!;

	// PR #124 pattern: prefer seo_url for direct navigation
	const rawSeoUrl = fixture.seo_url ?? undefined;
	const listingIndex = fixture.listing_index ?? 0;

	// Adapt seo_url to the current test domain (e.g. web-qa) instead of production.
	const domain = RUNTIME.domain?.replace(/\/$/, '') ?? '';
	const seoUrl = rawSeoUrl
		? rawSeoUrl.replace(/^https?:\/\/[^/]+/, domain)
		: undefined;

	if (!seoUrl) {
		throw new Error(
			`MLB fixture for ticket_type="${ticketType}" is missing seo_url. ` +
				'Regenerate fixtures/mlb-ticket-listings.ndjson with seo_url fields.',
		);
	}
	if (typeof this.adapter.goto !== 'function') {
		throw new Error(
			'Adapter does not support goto() — cannot navigate to seo_url',
		);
	}
	// Navigate directly to the MLB event page — retry once on timeout (QA instability).
	const MAX_GOTO_RETRIES = 2;
	let lastGotoError: unknown;
	for (let attempt = 0; attempt < MAX_GOTO_RETRIES; attempt++) {
		try {
			await this.adapter.goto(seoUrl);
			lastGotoError = undefined;
			break;
		} catch (err) {
			lastGotoError = err;
		}
	}
	if (lastGotoError) throw lastGotoError;

	await this.getPage(this.platform, 'listing').selectListing(listingIndex);
	await this.getPage(this.platform, 'listingDetail').verifyMlbTicket();
	await this.getPage(this.platform, 'listingDetail').navigateToCheckoutScreen();

	// After clicking Continue, the app may show a "Continue with Email" / auth page
	// when the user has no active session.  Detect it and authenticate so subsequent
	// steps land on the full checkout page rather than the email-entry form.
	const AUTH_EMAIL_SELECTOR = `//input[@name='email']`;
	try {
		await this.adapter.waitForSelector?.(AUTH_EMAIL_SELECTOR, {
			state: 'visible',
			timeout: 10_000,
		});
		// Email-entry / auth page detected — sign in as a new (guest) user.
		await this.getPage(this.platform, 'auth').loginAsNewUser('qa@example.com');
	} catch {
		// No email-entry page — already on the checkout page (active session).
	}

	// Wait for the full checkout page to render (contact/email section visible)
	// before returning.  This ensures the 1000 ms timer in subsequent steps
	// measures disclosure-section render time, not page-load time.
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		MLB_NAVIGATION_TIMEOUT,
	);
}
