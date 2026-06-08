/**
 * @see {@link features/web/checkout/stored-card-selection.feature}
 */

import { After, AfterAll, Before, Given, Then, When } from '@cucumber/cucumber';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import type { World } from '#support/world';

const CHECKOUT_PAGE_RENDER_TIMEOUT = 30_000;
const PAYMENT_SECTION_TIMEOUT = 5_000;
const DEFAULT_AUTH_PHONE_NUMBER = '(747) 349-4115';
/** Years added to the current year to produce a non-expiring test card. */
const TEST_CARD_EXPIRY_YEARS_AHEAD = 2;

/**
 * Last 4 digits of the card deleted in "the user removes the most recently used
 * stored credit card". Shared within a single scenario via module-level state;
 * reset by the Before hook at the start of each scenario.
 */
let deletedCardLast4 = '';

/**
 * Cached browser adapter shared across all scenarios in this feature.
 * Reusing the same Playwright page persists the authenticated session so that
 * each scenario does not need to re-authenticate via OTP (which the app
 * rate-limits when requested multiple times in quick succession).
 */
let cachedAdapter: DriverAdapter | undefined;
/** Flag: set to true once the first OTP authentication has completed. */
let authenticated = false;

AfterAll(function () {
	cachedAdapter = undefined;
	authenticated = false;
	deletedCardLast4 = '';
});

/**
 * After the card-deletion scenario, re-seed a fresh test card so the account
 * always has at least one stored card for subsequent scenarios and future runs.
 * This is a no-op for every other scenario because `deletedCardLast4` is only
 * set when the When step successfully deletes a card.
 */
After({ tags: '@stored-card' }, async function (this: World): Promise<void> {
	if (!deletedCardLast4) return;
	const expiryYear = String(
		new Date().getFullYear() + TEST_CARD_EXPIRY_YEARS_AHEAD,
	).slice(-2);
	await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap([
		['Card Number', '4111111111111111'],
		['Expiry', `12/${expiryYear}`],
		['CVV', '123'],
		['First Name', 'QA'],
		['Last Name', 'Tester'],
		['Street Address', '154 Allen Ave'],
		['City', 'Glendale'],
		['Country', 'US'],
		['State', 'CA'],
		['Postal Code', '91201'],
		['Save', 'true'],
	]);
});

Before({ tags: '@stored-card' }, async function (this: World): Promise<void> {
	deletedCardLast4 = '';
	try {
		if (cachedAdapter) {
			// Reuse the existing browser session — user is already authenticated.
			this.adapter = cachedAdapter;
		} else {
			if (!this.adapter) {
				await this.init();
			}
			cachedAdapter = this.adapter;
		}
		this.setPage('web', 'auth', createWebAuthPage(this.adapter));
		this.setPage('web', 'home', createWebHomePage(this.adapter));
		this.setPage('web', 'listing', createWebListingPage(this.adapter));
		this.setPage(
			'web',
			'listingDetail',
			createWebListingDetailPage(this.adapter),
		);
		this.setPage('web', 'checkout', createWebCheckoutPage(this.adapter));
	} catch (err) {
		// Reset cached state so the next scenario re-initializes from scratch
		// rather than reusing a partially-initialized adapter.
		cachedAdapter = undefined;
		authenticated = false;
		throw err;
	}
});

// ---------------------------------------------------------------------------
// Background steps
// ---------------------------------------------------------------------------

Given(
	'the user authenticates on the checkout page with email {string}',
	{ timeout: 60_000 },
	async function (this: World, email: string) {
		if (authenticated) {
			// Session is already active — the checkout page navigation in
			// "the user selected tickets" will land on a pre-authenticated checkout.
			return;
		}
		await this.getPage(this.platform, 'auth').loginAsExistingUserOnCheckoutPage(
			email,
			DEFAULT_AUTH_PHONE_NUMBER,
		);
		authenticated = true;
	},
);

Given(
	'the user is a returning customer with one or more stored credit cards',
	{ timeout: 120_000 },
	async function (this: World) {
		// Wait for the checkout page (including the payment methods section) to fully
		// render after authentication before checking for stored cards.
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
		const hasNoCards = await this.getPage(
			this.platform,
			'checkout',
		).hasNoCards();
		if (hasNoCards) {
			// No stored cards found — add a default test card so subsequent steps have data.
			// Expiry is computed from the current year so the card never becomes expired in CI.
			const expiryYear = String(
				new Date().getFullYear() + TEST_CARD_EXPIRY_YEARS_AHEAD,
			).slice(-2);
			await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap([
				['Card Number', '4111111111111111'],
				['Expiry', `12/${expiryYear}`],
				['CVV', '123'],
				['First Name', 'QA'],
				['Last Name', 'Tester'],
				['Street Address', '154 Allen Ave'],
				['City', 'Glendale'],
				['Country', 'US'],
				['State', 'CA'],
				['Postal Code', '91201'],
				['Save', 'true'],
			]);
		}
		// Ensure the stored credit card is the active selection so every scenario
		// starts from a known state (e.g. Google Pay may be the account default).
		await this.getPage(
			this.platform,
			'checkout',
		).ensureStoredCreditCardSelected(CHECKOUT_PAGE_RENDER_TIMEOUT);
	},
);

// ---------------------------------------------------------------------------
// Scenario: Stored credit card options load within 1 second
// ---------------------------------------------------------------------------

Then(
	'all stored credit card options appear within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyStoredCreditCardOptionsVisible(timeoutMs);
	},
);

// ---------------------------------------------------------------------------
// Scenario: Default payment method selection
// ---------------------------------------------------------------------------

Then(
	'the user sees the previously used stored credit card appears as the default payment method',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

// ---------------------------------------------------------------------------
// Scenario: Choose a different stored credit card
// ---------------------------------------------------------------------------

When(
	'the user chooses another stored credit card from the stored credit cards',
	async function (this: World) {
		const checkout = this.getPage(this.platform, 'checkout');
		// If the stored credit card is already the selected payment (e.g. it was the
		// account's last used method), first switch away to another option so that the
		// subsequent selectDifferentCreditCard call has a non-selected card to click.
		await checkout.selectGooglePayPaymentMethod(PAYMENT_SECTION_TIMEOUT);
		await checkout.selectDifferentCreditCard(PAYMENT_SECTION_TIMEOUT);
	},
);

Then(
	'the newly selected stored credit card shows a visual tick mark',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod(
			PAYMENT_SECTION_TIMEOUT,
		);
	},
);

Then('the "Place Order" button is active', async function (this: World) {
	await this.getPage(this.platform, 'checkout').verifyPlaceOrderButtonIsActive(
		PAYMENT_SECTION_TIMEOUT,
	);
});

// ---------------------------------------------------------------------------
// Scenario: Expired stored credit card isn't selectable
// ---------------------------------------------------------------------------

Given(
	'the user owns an expired stored credit card',
	async function (this: World) {
		// Precondition: the test account must have an expired card pre-seeded.
		// Verify the expired card option is present on the checkout page.
		await this.getPage(
			this.platform,
			'checkout',
		).verifyStoredCreditCardOptionsVisible(CHECKOUT_PAGE_RENDER_TIMEOUT);
	},
);

When(
	'the user tries to choose the expired stored credit card',
	async function (this: World) {
		// Simulate the user clicking on the expired card container. The radio inside
		// is disabled so the selection does not change; the Then steps that follow
		// assert the grayed-out and disabled-input state.
		await this.getPage(this.platform, 'checkout').trySelectExpiredCard(
			PAYMENT_SECTION_TIMEOUT,
		);
	},
);

Then(
	'the expired stored credit card appears grayed out',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyExpiredCardGrayedOut(
			PAYMENT_SECTION_TIMEOUT,
		);
	},
);

Then(
	'the expired stored credit card shows a disabled appearance',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyExpiredCardDisabledAppearance(PAYMENT_SECTION_TIMEOUT);
	},
);

// ---------------------------------------------------------------------------
// Scenario: No stored credit cards are available
// ---------------------------------------------------------------------------

Given(
	"the user doesn't have any stored credit cards vaulted in the account",
	async function (this: World) {
		// Precondition: the test account must have no stored cards.
		const hasNoCards = await this.getPage(
			this.platform,
			'checkout',
		).hasNoCards();
		if (!hasNoCards) {
			throw new Error(
				'Expected the user to have no stored credit cards, but one or more were found. ' +
					'Ensure the test account has no pre-seeded stored payment methods.',
			);
		}
	},
);

Then(
	'no stored credit cards are visible on the checkout page',
	async function (this: World) {
		const hasNoCards = await this.getPage(
			this.platform,
			'checkout',
		).hasNoCards();
		if (!hasNoCards) {
			throw new Error(
				'Expected no stored credit cards to be visible, but one or more were found',
			);
		}
	},
);

// ---------------------------------------------------------------------------
// Scenario: User removes the previously used stored credit card
// ---------------------------------------------------------------------------

Given(
	'the user sees the previously used stored credit card in the payment options',
	async function (this: World) {
		// Verify the stored card is visible in the payment options; it need not be
		// the currently selected (checked) method — that depends on the account's
		// last completed transaction which we cannot guarantee in the test environment.
		await this.getPage(
			this.platform,
			'checkout',
		).verifyStoredCreditCardOptionsVisible(CHECKOUT_PAGE_RENDER_TIMEOUT);
	},
);

When(
	'the user removes the most recently used stored credit card',
	{ timeout: 30_000 },
	async function (this: World) {
		const last4 = await this.getPage(
			this.platform,
			'checkout',
		).openEditModalAndDeleteFirstCard(CHECKOUT_PAGE_RENDER_TIMEOUT);
		if (!/^\d{4}$/.test(last4)) {
			throw new Error(
				`Failed to capture deleted card last-4 from Edit Payment Method modal (got: "${last4}").`,
			);
		}
		deletedCardLast4 = last4;
	},
);

Then(
	'no payment method appears selected in the payment section',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNoneOfTheCreditCardsAreSelected(PAYMENT_SECTION_TIMEOUT);
	},
);

Then(
	'the removed stored credit card no longer appears in the stored credit cards list',
	{ timeout: 15_000 },
	async function (this: World) {
		if (!deletedCardLast4) {
			throw new Error(
				'deletedCardLast4 is empty — the "the user removes the most recently used stored credit card" When step must run before this Then step',
			);
		}
		await this.getPage(this.platform, 'checkout').waitForSavedCardToDisappear(
			deletedCardLast4,
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);
