/**
 * Shared checkout steps used by both native and web add-card (and other) flows.
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { resolveConfiguredPaymentCard } from '#support/config/payment-cards.config';
import { PAYMENT_PROVIDER_FEATURE_FLAGS } from '#support/config/runtime.config';
import {
	parseDocStringToArray,
	parseDocStringToEntries,
} from '#support/gherkin.utils';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_TICKETS_LISTING_DETAIL_LOAD_MS = 20_000;
const CHECKOUT_PAGE_READY_TIMEOUT_MS = 10_000;

async function selectTickets(this: World): Promise<void> {
	const uri = this.currentFeatureUri ?? '';
	const webDeleteCard =
		this.platform === 'web' && uri.includes('delete-card.feature');

	if (webDeleteCard) {
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').selectMetro('Chicago');
		await this.getPage(this.platform, 'home').selectPopularEvent(1);
		await this.getPage(this.platform, 'listing').selectListing(0);
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
		return;
	}

	if (this.platform === 'native') {
		ensureNative.call(this, 'Checkout steps');
		const home = this.getPage(this.platform, 'home');
		const listing = this.getPage(this.platform, 'listing');
		await listing.selectTicketsForNativeCheckout(home);
		await this.getPage(this.platform, 'listingDetail').waitForPageLoad(
			NATIVE_TICKETS_LISTING_DETAIL_LOAD_MS,
		);
		return;
	}

	await this.getPage(this.platform, 'home').visit();
	await this.getPage(this.platform, 'home').selectMetro('Dallas');
	await this.getPage(this.platform, 'home').selectPopularEvent(2);
	await this.getPage(this.platform, 'listing').selectListing(0);
	await this.getPage(this.platform, 'listingDetail').navigateToCheckoutScreen();
}

/** Native: listing → checkout. Web: Dallas (default) or Chicago when `delete-card.feature` runs. */
Given('the user selected tickets', { timeout: 120_000 }, selectTickets);

Given(
	'the native user selected tickets',
	{ timeout: 120_000 },
	async function (this: World) {
		ensureNative.call(this, 'Checkout steps');
		await selectTickets.call(this);
	},
);

Given('the user is on the checkout page', async function (this: World) {
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		CHECKOUT_PAGE_READY_TIMEOUT_MS,
	);
});

Then(
	'the populated fields are visible within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForBillingAddressFieldsVisibility(
			['city', 'country', 'state', 'postal_code'],
			timeoutMs,
		);
	},
);

Given(
	'the payment provider is {string}',
	{ timeout: 90_000 },
	async function (this: World, paymentProvider: string) {
		const provider = paymentProvider.trim();
		const normalized = provider.toLowerCase();
		const flagKey = PAYMENT_PROVIDER_FEATURE_FLAGS[normalized];
		if (!flagKey) {
			throw new Error(`Unknown payment provider: ${paymentProvider}`);
		}
		this.activePaymentProvider = provider;
		if (this.platform === 'native') return;

		switch (normalized) {
			case 'gr4vy': {
				await this.getPage(this.platform, 'checkout').setFeatureFlag(
					flagKey,
					true,
				);
				break;
			}
			case 'braintree': {
				await this.getPage(this.platform, 'checkout').setFeatureFlag(
					flagKey,
					false,
				);
				break;
			}
			default:
				throw new Error(`Unknown payment provider: ${paymentProvider}`);
		}
	},
);

Given(
	'the checkout page renders within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(timeoutMs);
	},
);

Then(
	'the billing address fields populate with:',
	async function (this: World, docString: string) {
		const expectedFields = parseDocStringToArray(docString);
		await this.getPage(this.platform, 'checkout').validateBillingAddressFields(
			expectedFields,
		);
	},
);

When(
	'the user chooses "United States" in the Country dropdown',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').selectCountry(
			'United States',
		);
	},
);

Then(
	'the State dropdown lists all U.S. states and territories',
	async function (this: World) {
		const result = await this.getPage(
			this.platform,
			'checkout',
		).validateStateDropdown('US');
		if (result.isValid) return;
		throw new Error(
			`State dropdown validation failed. Missing: ${result.missingStates.join(', ')}.`,
		);
	},
);

When(
	'the user chooses "Canada" in the Country dropdown',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').selectCountry('Canada');
	},
);

Then(
	'the State dropdown lists all Canadian provinces and territories',
	async function (this: World) {
		const result = await this.getPage(
			this.platform,
			'checkout',
		).validateStateDropdown('Canada');
		if (result.isValid) return;
		throw new Error(
			`State dropdown validation failed. Missing: ${result.missingStates.join(', ')}.`,
		);
	},
);

Then(
	'the card brand icon {string} is visible',
	async function (this: World, expectedCardIcon: string) {
		await this.getPage(this.platform, 'checkout').verifyCardBrandIcon(
			expectedCardIcon,
		);
	},
);

Then(
	'the inline error message {string} is visible within {int} ms',
	async function (this: World, expectedErrorMessage: string, timeout: number) {
		await this.getPage(this.platform, 'checkout').verifyInlineErrorMessage(
			expectedErrorMessage,
			timeout,
		);
	},
);

When(
	'the user enters the card details:',
	async function (this: World, docString: string) {
		const cardDataEntries = resolveConfiguredPaymentCard(
			parseDocStringToEntries(docString),
			this.activePaymentProvider,
		);
		// Skip opening modal since it's already open from the previous step
		await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
			cardDataEntries,
			true, // waitForModalToClose
			true, // skipOpenModal
		);
	},
);
