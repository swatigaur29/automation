/**
 * @see {@link features/web/checkout/delete-card.feature}
 */

import { Before, type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import type { World } from '#support/world';

const CARD_LAST4_LENGTH = 4;

function requireRowField(row: Record<string, string>, key: string): string {
	const value = row[key];

	if (!value) {
		throw new Error(`Missing required table field: ${key}`);
	}

	return value;
}

function normalizeCountryValue(country: string): string {
	const normalized = country.trim().toLowerCase();

	if (normalized === 'united states' || normalized === 'usa') return 'US';
	if (normalized === 'canada') return 'CA';

	return country;
}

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

// "the user selected tickets" (Chicago for delete-card.feature) → steps/common/checkout.steps.ts

Given(
	'the user stored the following cards in the account:',
	{ timeout: 120_000 },
	async function (this: World, dataTable: DataTable) {
		const rows = dataTable.hashes();

		for (const row of rows) {
			const countryValue = normalizeCountryValue(
				requireRowField(row, 'Country'),
			);
			const cardEntries: Array<[string, string]> = [
				['Card Number', requireRowField(row, 'Card number')],
				['Expiry', requireRowField(row, 'Expiry')],
				['CVV', requireRowField(row, 'CVV')],
				['First Name', requireRowField(row, 'First Name')],
				['Last Name', requireRowField(row, 'Last Name')],
				['Street Address', requireRowField(row, 'Street Address')],
				['City', requireRowField(row, 'City')],
				['Country', countryValue],
				['State', requireRowField(row, 'State')],
				['Postal Code', requireRowField(row, 'Postal Code')],
				['Save', 'true'],
			];

			await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
				cardEntries,
			);
		}
	},
);

When('the user presses the "Edit" link', async function (this: World) {
	await this.getPage(this.platform, 'checkout').pressEditPaymentMethodLink();
});

Then(
	'the "Edit Payment Method" modal becomes visible',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForEditPaymentMethodModalToRender();
	},
);

Then(
	'the "Edit Payment Method" modal renders within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForEditPaymentMethodModalToRender(timeoutMs);
	},
);

Then(
	'the "Edit Payment Method" modal shows the following card details:',
	async function (this: World, dataTable: DataTable) {
		const rows = dataTable.hashes() as Array<Record<string, string>>;
		const expectedCards = rows.map((row) => ({
			cardType: requireRowField(row, 'Card type'),
			displayText: requireRowField(row, 'Display text'),
			last4: requireRowField(row, 'Card Last 4'),
		}));

		await this.getPage(
			this.platform,
			'checkout',
		).verifyEditPaymentMethodCardDetails(expectedCards);
	},
);

Given(
	'the card appears as the default payment method',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifySavedCardSelectedByLast4('1111');
	},
);

Given('the "Edit Payment Method" modal is open', async function (this: World) {
	await this.getPage(this.platform, 'checkout').pressEditPaymentMethodLink();
	await this.getPage(
		this.platform,
		'checkout',
	).waitForEditPaymentMethodModalToRender();
});

When(
	'the user presses the delete button for the card ending in {int}',
	async function (this: World, last4: number) {
		await this.getPage(this.platform, 'checkout').deleteCardByLast4(
			last4.toString().padStart(CARD_LAST4_LENGTH, '0'),
		);
	},
);

When(
	'the user presses the "Close" link in the "Edit Payment Method" modal',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').closeEditPaymentMethodModal();
	},
);

Then(
	'the "Edit Payment Method" modal is no longer visible',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForEditPaymentMethodModalToClose();
	},
);

Then(
	'the deleted card ending in {int} no longer appears in the payment selection list within {int} ms',
	async function (this: World, last4: number, timeoutMs: number) {
		await this.getPage(this.platform, 'checkout').waitForSavedCardToDisappear(
			last4.toString().padStart(CARD_LAST4_LENGTH, '0'),
			timeoutMs,
		);
	},
);

Then(
	'the user sees no payment method selected by default on the checkout page',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNoDefaultPaymentMethodSelected();
	},
);

Then(
	'the user sees the "Pay with Credit Card" payment button',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPayWithCreditCardButtonVisible();
	},
);
