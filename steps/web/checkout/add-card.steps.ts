/**
 * @see {@link features/web/checkout/add-card.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import {
	PAYMENT_PROVIDER_FEATURE_FLAGS,
	RUNTIME,
} from '#support/config/runtime.config';
import { parseDocStringToEntries } from '#support/gherkin.utils';
import type { World } from '#support/world';
import { findFirstListingByDelivery } from '#utils/listing-fixtures';

const CHECKOUT_NAVIGATION_TIMEOUT_MS = 120_000;
const LISTING_DETAIL_LOAD_TIMEOUT_MS = 30_000;
const LISTING_SCAN_MAX_PAGES = 5;
const POST_NAV_MODAL_DISMISS_TIMEOUT_MS = 3_000;
const CARD_SETUP_TIMEOUT_MS = 120_000;
const MODAL_STEP_TIMEOUT_MS = 60_000;

Before(async function (this: World): Promise<void> {
	// Ensure adapter is initialized (support/hooks.ts should handle this, but
	// we check here in case this hook runs first)
	if (!this.adapter) {
		await this.init();
	}
	// Pages are set up here; adapter is guaranteed to be initialized
	this.setPage('web', 'auth', createWebAuthPage(this.adapter));
	this.setPage('web', 'home', createWebHomePage(this.adapter));
	this.setPage('web', 'listing', createWebListingPage(this.adapter));
	this.setPage(
		'web',
		'listingDetail',
		createWebListingDetailPage(this.adapter),
	);
	this.setPage('web', 'checkout', createWebCheckoutPage(this.adapter));
});

Given(
	'the user chooses tickets',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World) {
		const domain = requireWebDomain();
		const fixture = await findFirstListingByDelivery(
			domain,
			LISTING_SCAN_MAX_PAGES,
		);

		if (!fixture.seo_url) {
			throw new Error(`Listing fixture ${fixture.listing_id ?? ''} has no URL`);
		}
		if (typeof this.adapter.goto !== 'function') {
			throw new Error('Adapter does not support goto()');
		}

		await this.adapter.goto(
			buildListingDetailUrl(fixture.seo_url, fixture.listing_id),
		);
		await this.getPage(this.platform, 'home').dismissBlockingModalIfPresent(
			POST_NAV_MODAL_DISMISS_TIMEOUT_MS,
		);
		await this.getPage(this.platform, 'listingDetail').waitForPageLoad(
			LISTING_DETAIL_LOAD_TIMEOUT_MS,
		);
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
	},
);

Given(
	'the user completes authentication with email {string}',
	{ timeout: 90_000 },
	async function (this: World, email: string) {
		await this.getPage(this.platform, 'auth').loginAsNewUser(email);
	},
);

// "the checkout page renders within {int} ms" → steps/common/checkout.steps.ts

Given(
	'the "Saved Cards" list shows no saved cards',
	async function (this: World) {
		const hasNoCards = await this.getPage(
			this.platform,
			'checkout',
		).hasNoCards();
		if (!hasNoCards) {
			throw new Error('Expected no saved cards, but saved cards were found');
		}
	},
);

When(
	'the user presses the "Pay with Credit Card" option',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).pressPayWithCreditCardButton();
	},
);

Then(
	'the "Add Credit Card" modal is visible within {int} ms',
	async function (this: World, timeout: number) {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForAddCreditCardModalToRender(timeout);
	},
);

Given(
	'the "Saved Cards" list shows at least one saved card:',
	{ timeout: CARD_SETUP_TIMEOUT_MS },
	async function (this: World, docString: string) {
		const cardDataEntries = parseDocStringToEntries(docString);
		await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
			cardDataEntries,
		);
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNewCardAppearsInSavedCardsList();
	},
);

When(
	'the user presses the "Add New Card" button',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').pressAddNewCardButton();
	},
);

Given(
	'the user opens the "Add Credit Card" modal',
	{ timeout: MODAL_STEP_TIMEOUT_MS },
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').openAddCardModal();
	},
);

When(
	'the user types a partial street address {string} in the "Street Address" field',
	async function (this: World, streetAddress: string) {
		await this.getPage(this.platform, 'checkout').enterStreetAddress(
			streetAddress,
		);
	},
);

Then(
	'the address suggestions list is visible with results matching the entered text {string} within 10000 ms',
	async function (this: World, expectedText: string) {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForAddressSuggestionsToRender(expectedText);
	},
);

When(
	'the address suggestions list is visible for {string}',
	async function (this: World, expectedText: string) {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForAddressSuggestionsToRender(expectedText);
	},
);

When(
	'the user chooses an address from the suggestions list',
	{ timeout: MODAL_STEP_TIMEOUT_MS },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).selectFirstAddressFromSuggestionList();
	},
);

// "the billing address fields populate with:" → steps/common/checkout.steps.ts (shared)
// "the populated fields are visible within {int} ms" → steps/common/checkout.steps.ts (shared)

// Country/State dropdown steps → steps/common/checkout.steps.ts (shared)

When(
	'the "Gr4vy" Statsig feature flag is active for the user',
	{ timeout: 90_000 },
	async function (this: World) {
		const flagKey = PAYMENT_PROVIDER_FEATURE_FLAGS.gr4vy;
		if (!flagKey) {
			throw new Error('Feature flag key "gr4vy" is not configured');
		}

		await this.getPage(this.platform, 'checkout').setFeatureFlag(flagKey, true);
	},
);

Then('the security message "Secured" is visible', async function (this: World) {
	await this.getPage(this.platform, 'checkout').verifySecurityMessage(
		'secured',
		'gr4vy',
	);
});

When(
	'the "Gr4vy" service is unavailable',
	{ timeout: 90_000 },
	async function (this: World) {
		const flagKey = PAYMENT_PROVIDER_FEATURE_FLAGS.gr4vy;
		if (!flagKey) {
			throw new Error('Feature flag key "gr4vy" is not configured');
		}

		await this.getPage(this.platform, 'checkout').setFeatureFlag(
			flagKey,
			false,
		);
	},
);

Then(
	'the security message "Secured by PayPal" is visible',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySecurityMessage(
			'secured by paypal',
			'braintree',
		);
	},
);

When(
	'the user presses the "Save Card" button',
	{ timeout: CARD_SETUP_TIMEOUT_MS },
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').saveCreditCard();
	},
);

Then(
	'the new card appears in the "Saved Cards" list within 5000 ms',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNewCardAppearsInSavedCardsList();
	},
);

When(
	'the user submits the card form with:',
	{ timeout: CARD_SETUP_TIMEOUT_MS },
	async function (this: World, docString: string) {
		const cardDataEntries = parseDocStringToEntries(docString);
		// Skip opening modal since it's already open from the previous step
		await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
			cardDataEntries,
			false, // waitForModalToClose
			true, // skipOpenModal
		);
		await this.getPage(this.platform, 'checkout').saveCreditCard(false);
	},
);

function requireWebDomain(): string {
	if (!RUNTIME.domain) throw new Error('DOMAIN is required for web checkout');
	return RUNTIME.domain;
}

function buildListingDetailUrl(
	eventUrl: string,
	listingId: string | null,
): string {
	if (!listingId) throw new Error('Listing fixture is missing listing_id');
	return `${eventUrl.replace(/\/+$/, '')}/listings/${listingId}`;
}
