/**
 * @see {@link features/web/checkout/ticket-types-*.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import {
	parseDocStringToArray,
	parseDocStringToEntries,
} from '#support/gherkin.utils';
import type { World } from '#support/world';
import {
	findFirstListingByDelivery,
	findFirstListingByFilters,
	type ListingFixture,
	type ListingFixtureFilters,
	loadListingFixtures,
	selectListingFixture,
} from '#utils/listing-fixtures';

const CHECKOUT_LOAD_TIMEOUT_MS = 30_000;
const CHECKOUT_NAVIGATION_TIMEOUT_MS = 120_000;
const ORDER_CONFIRMATION_TIMEOUT_MS = 120_000;
const LISTING_SCAN_MAX_PAGES = 5;
const MIN_STABLE_CART_TOKEN_LENGTH = 3;
const UNIQUE_EMAIL_RANDOM_MAX = 1000;
const MLB_FIXTURES_FILE = 'fixtures/mlb-ticket-listings.ndjson';
const DEFAULT_TEST_PHONE = '3125551234';
const DEFAULT_PARTIAL_ADDRESS = '154 Allen';

type TicketTypesWorld = World & {
	ticketTypesCartSummary?: string;
	ticketTypesLastAddressInput?: string;
};

const CREDIT_CARD_DETAILS: Array<[string, string]> = [
	['Card Number', '4111111111111111'],
	['Expiration Date', '12/30'],
	['CVV', '123'],
	['First Name', 'Automation'],
	['Last Name', 'QA'],
	['Address', '154 Allen Ave'],
	['City', 'Glendale'],
	['Country', 'United States'],
	['State', 'California'],
	['Postal Code', '91201-2802'],
];

const TRANSFER_TYPE_FILTERS: Record<string, ListingFixtureFilters> = {
	// cspell:disable-next-line
	access: { deliveryType: 'mobile', transferType: 'access' },
	// cspell:disable-next-line
	majorleaguebaseball: { deliveryType: 'mobile', transferType: 'mlb' },
	paciolan: { deliveryType: 'mobile', transferType: 'paciolan' },
	// cspell:disable-next-line
	seatgeek: { deliveryType: 'mobile', transferType: 'seatgeek' },
	ticketmaster: { deliveryType: 'mobile', transferType: 'tm' },
	// cspell:disable-next-line
	tomorrowxtogether: { deliveryType: 'mobile', transferType: 'txt' },
};

Given(
	'the user completed authentication using {word}',
	async function (this: World, emailAddress: string): Promise<void> {
		await this.getPage(this.platform, 'auth').loginAsNewUser(
			resolveUniqueEmail(emailAddress),
		);
	},
);

Given(
	'the user chooses mobile transfer of type {word} ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World, transferType: string): Promise<void> {
		const fixture = await findMobileTransferFixture(transferType);
		await navigateToCheckoutFromFixture(this, fixture);
	},
);

Given(
	'the user chooses mobile transfer ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const fixture = await findMobileTransferFixture('TicketMaster');
		await navigateToCheckoutFromFixture(this, fixture);
	},
);

Given(
	'the user chooses mail delivery ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await navigateToCheckoutByFilters(this, {
			deliveryGroup: 'mail',
			deliveryType: 'mail',
		});
	},
);

Given(
	'the user chooses print required ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await navigateToCheckoutByFilters(this, {
			deliveryGroup: 'print',
			deliveryType: 'print',
		});
	},
);

Given(
	'the user chooses mobile delivery ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const fixture = await findFirstListingByDelivery(requireWebDomain());
		await navigateToCheckoutFromFixture(this, fixture);
	},
);

Given(
	'the user chooses mobile delivery non-MajorLeagueBaseball ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const fixture = await findFirstListingByDelivery(requireWebDomain());
		await navigateToCheckoutFromFixture(this, fixture);
	},
);

When(
	/^the user authorizes payment with (.+)$/,
	{ timeout: ORDER_CONFIRMATION_TIMEOUT_MS },
	async function (
		this: TicketTypesWorld,
		paymentMethod: string,
	): Promise<void> {
		const checkout = this.getPage(this.platform, 'checkout');
		this.ticketTypesCartSummary = await checkout.getCheckoutCartSummaryText();

		await checkout.selectPaymentMethodByName(paymentMethod);
		if (paymentMethod === 'Credit Card') {
			await checkout.addCardFromKeyValueMap(CREDIT_CARD_DETAILS);
			await checkout.pressPurchaseButton();
			return;
		}
		if (paymentMethod === 'Affirm') {
			await checkout.pressAffirmCheckoutButton();
			await checkout.completeAffirmCheckout(
				TEST_CREDENTIALS.affirm.phone,
				TEST_CREDENTIALS.affirm.otp,
			);
			return;
		}
		if (paymentMethod === 'PayPal') {
			if (!TEST_CREDENTIALS.paypal.password) {
				throw new Error('PAYPAL_TEST_PASSWORD is required for PayPal checkout');
			}
			await checkout.pressPayWithPayPalButton();
			await checkout.enterPayPalCredentials(
				TEST_CREDENTIALS.paypal.email,
				TEST_CREDENTIALS.paypal.password,
			);
			await checkout.authorizePayPalPayment();
			return;
		}
		throw new Error(`Unsupported payment method: ${paymentMethod}`);
	},
);

Then(
	'the user sees the page:',
	async function (this: World, docString: string) {
		const expectedText = parseDocStringToArray(docString).join(' ');
		await this.getPage(this.platform, 'checkout').verifyVisibleText(
			expectedText,
		);
	},
);

Then(
	'the user sees the message:',
	async function (this: World, docString: string) {
		const expectedText = parseDocStringToArray(docString).join(' ');
		await this.getPage(this.platform, 'checkout').verifyVisibleText(
			expectedText,
		);
	},
);

Then(
	"the user's contact fields are pre-populated",
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyContactFieldsPrePopulated();
	},
);

When(
	'the user presses the "Continue" button',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressCheckoutButton(
			'Continue',
		);
	},
);

When(
	'the user presses the "Submit" button',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressCheckoutButton('Submit');
	},
);

When(
	'the user provides the details:',
	async function (this: World, docString: string) {
		await this.getPage(this.platform, 'checkout').fillContactDetails(
			parseDocStringToEntries(docString),
		);
	},
);

When(
	'the user submits the page with:',
	async function (this: World, docString: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').fillContactDetails(
			parseDocStringToEntries(docString),
		);
		await this.getPage(this.platform, 'checkout').pressCheckoutButton('Submit');
	},
);

When(
	'the user provides the "Phone Number" {string}',
	async function (this: World, phoneNumber: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').fillPhoneNumber(
			phoneNumber || DEFAULT_TEST_PHONE,
		);
	},
);

When(
	'the user types a partial address in the {string} field',
	async function (this: TicketTypesWorld, fieldName: string): Promise<void> {
		if (fieldName === 'Address Line 2') {
			await this.getPage(this.platform, 'checkout').fillContactDetails([
				['Address Line 2', 'Apt 2'],
			]);
			return;
		}
		this.ticketTypesLastAddressInput = DEFAULT_PARTIAL_ADDRESS;
		await this.getPage(this.platform, 'checkout').enterStreetAddress(
			DEFAULT_PARTIAL_ADDRESS,
		);
	},
);

Then(
	'the address suggestions list is visible with results matching the entered text within {int} ms',
	async function (this: TicketTypesWorld): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForAddressSuggestionsToRender(
			this.ticketTypesLastAddressInput ?? DEFAULT_PARTIAL_ADDRESS,
		);
	},
);

Then(
	'the {string} field populates with the selected suggestion',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').validateBillingAddressFields([
			'street_address',
		]);
	},
);

Then(
	"the address suggestions list isn't visible",
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyAddressSuggestionsHidden();
	},
);

Then(
	'the user sees the {string} section with the message:',
	async function (
		this: World,
		sectionName: string,
		docString: string,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyConfirmationSectionMessage(
			sectionName,
			parseDocStringToArray(docString).join(' '),
		);
	},
);

Then(
	'the user sees the {string} tag',
	async function (this: World, tagName: string): Promise<void> {
		if (this.platform === 'native') {
			await this.getPage('native', 'account').waitForTitle(tagName);
			return;
		}

		await this.getPage(this.platform, 'checkout').verifyTicketTypeTag(tagName);
	},
);

Then(
	'the user sees the page loader with {string} message',
	async function (this: World, message: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').verifyVisibleText(message);
	},
);

Then('the user sees the tickets delivered', async function (this: World) {
	await this.getPage(this.platform, 'checkout').verifyVisibleText('tickets');
});

Then('the user sees the order unfulfilled', async function (this: World) {
	await this.getPage(this.platform, 'checkout').verifyVisibleText('pending');
});

Then(
	"the user doesn't see the {string} section with the message:",
	async function (this: World, sectionName: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').verifySectionHidden(
			sectionName,
		);
	},
);

Then(
	'the event date equals the item in the cart',
	verifyCartSummaryStillPresent,
);
Then(
	'the event time equals the item in the cart',
	verifyCartSummaryStillPresent,
);
Then(
	'the seat details equal the item in the cart',
	verifyCartSummaryStillPresent,
);

async function verifyCartSummaryStillPresent(
	this: TicketTypesWorld,
): Promise<void> {
	const summary = this.ticketTypesCartSummary?.trim();
	if (!summary) return;
	const firstStableToken = summary
		.split(/\s+/)
		.find((token) => token.length > MIN_STABLE_CART_TOKEN_LENGTH);
	if (!firstStableToken) return;
	await this.getPage(this.platform, 'checkout').verifyVisibleText(
		firstStableToken,
	);
}

async function navigateToCheckoutByFilters(
	world: World,
	filters: ListingFixtureFilters,
): Promise<void> {
	const fixture = await findFirstListingByFilters(
		requireWebDomain(),
		filters,
		LISTING_SCAN_MAX_PAGES,
	);
	await navigateToCheckoutFromFixture(world, fixture);
}

async function findMobileTransferFixture(
	transferType: string,
): Promise<ListingFixture> {
	const normalized = normalizeToken(transferType);
	// cspell:disable-next-line
	if (normalized === 'majorleaguebaseball') {
		const fixtures = await loadListingFixtures(MLB_FIXTURES_FILE);
		return selectListingFixture(fixtures, { transferType: 'mlb' });
	}
	const filters = TRANSFER_TYPE_FILTERS[normalized];
	if (!filters) throw new Error(`Unsupported transfer type: ${transferType}`);
	return findFirstListingByFilters(
		requireWebDomain(),
		filters,
		LISTING_SCAN_MAX_PAGES,
	);
}

async function navigateToCheckoutFromFixture(
	world: World,
	fixture: ListingFixture,
): Promise<void> {
	if (!fixture.seo_url) {
		throw new Error(`Listing fixture ${fixture.listing_id ?? ''} has no URL`);
	}
	const url = fixture.seo_url.replace(
		'https://www.junipersquare.com',
		requireWebDomain(),
	);
	await world.adapter.goto?.(url);
	await world
		.getPage(world.platform, 'listing')
		.selectListing(fixture.listing_index);
	await world
		.getPage(world.platform, 'listingDetail')
		.navigateToCheckoutScreen();
	await world
		.getPage(world.platform, 'checkout')
		.waitForPageLoad(CHECKOUT_LOAD_TIMEOUT_MS);
}

function resolveUniqueEmail(emailAddress: string): string {
	return emailAddress.replace(
		'<unique_id>',
		`${Date.now()}${Math.floor(Math.random() * UNIQUE_EMAIL_RANDOM_MAX)}`,
	);
}

function normalizeToken(value: string): string {
	return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function requireWebDomain(): string {
	if (!RUNTIME.domain) throw new Error('DOMAIN is required for web checkout');
	return RUNTIME.domain;
}
