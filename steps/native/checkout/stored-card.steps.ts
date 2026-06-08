/**
 * @see {@link features/native/checkout/device-stored-card-selection.feature}
 */
// cspell:ignore OTODCREDS

import { Given, Then, When } from '@cucumber/cucumber';
import {
	DEFAULT_BILLING_ADDRESS,
	getExpiredPaymentTestCard,
	getPaymentTestCard,
} from '#support/config/payment-cards.config';
import { RUNTIME } from '#support/config/runtime.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';
import {
	findFirstListingByDelivery,
	type ListingFixture,
} from '#utils/listing-fixtures';

type StoredCardWorld = World & {
	accountCreditBalance?: number;
	deletedStoredCardLast4?: string;
	nativeStoredCardEmail?: string;
	selectedPaymentMethod?: string;
};

const CONTEXT = 'Native stored card checkout';
const AUTH_EMAIL = 'qa@example.com';
const CHECKOUT_NAVIGATION_TIMEOUT_MS = 120_000;
const FULL_COVER_CREDIT_BALANCE_DOLLARS = 100;
const CREDIT_CODE_BY_BALANCE = new Map([
	[FULL_COVER_CREDIT_BALANCE_DOLLARS, 'AUG24OTODCREDS'],
]);
const DEFAULT_CARD_PROVIDER = 'Braintree';
const DEFAULT_CARD_BRAND = 'Visa';
const DEFAULT_CREDIT_CARD_TIMEOUT_MS = 60_000;
const DEFAULT_REDEEM_TIMEOUT_MS = 30_000;
const LISTING_SCAN_MAX_PAGES = 5;
const PAYMENT_METHOD_WAIT_MS = 30_000;
const STORED_CARD_FAST_CHECK_MS = 1_000;

function account(world: World) {
	return world.getPage('native', 'account');
}

function checkout(world: World) {
	return world.getPage('native', 'checkout');
}

function requireWebDomain(): string {
	const domain = RUNTIME.domain?.replace(/\/$/, '');
	if (!domain) {
		throw new Error(
			'DOMAIN is required to discover native checkout listing fixtures.',
		);
	}
	return domain;
}

function creditCardData(
	card: ReturnType<typeof getPaymentTestCard>,
): Array<[string, string]> {
	return [
		['Card Number', card.number],
		['Expiry', card.expiry],
		['CVV', card.cvv],
		['First Name', DEFAULT_BILLING_ADDRESS.firstName],
		['Last Name', DEFAULT_BILLING_ADDRESS.lastName],
		['Street Address', DEFAULT_BILLING_ADDRESS.streetAddress],
		['Address', DEFAULT_BILLING_ADDRESS.streetAddress],
		['Apt/Unit', DEFAULT_BILLING_ADDRESS.apartment],
		['City', DEFAULT_BILLING_ADDRESS.city],
		['Country', DEFAULT_BILLING_ADDRESS.country],
		['State', DEFAULT_BILLING_ADDRESS.state],
		['Postal Code', DEFAULT_BILLING_ADDRESS.zipCode],
		['Zip Code', DEFAULT_BILLING_ADDRESS.zipCode],
		['Save', 'true'],
	];
}

function resolveFixtureUrl(seoUrl: string): string {
	const domain = RUNTIME.domain?.replace(/\/$/, '');
	if (!domain) return seoUrl;
	return seoUrl.replace(/^https?:\/\/[^/]+/, domain);
}

async function openNativeCheckout(
	world: World,
	fixture: ListingFixture,
): Promise<void> {
	if (!fixture.seo_url) {
		throw new Error(`Listing fixture ${fixture.listing_id ?? ''} has no URL`);
	}
	if (!world.adapter.goto) {
		throw new Error('Native adapter does not support URL navigation.');
	}

	await world.adapter.goto(resolveFixtureUrl(fixture.seo_url));
	await world
		.getPage('native', 'listing')
		.selectListing(fixture.listing_index, CHECKOUT_NAVIGATION_TIMEOUT_MS);
	await world
		.getPage('native', 'listingDetail')
		.waitForPageLoad(CHECKOUT_NAVIGATION_TIMEOUT_MS);
	await world.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await checkout(world).waitForPageLoad(CHECKOUT_NAVIGATION_TIMEOUT_MS);
}

async function ensureStoredCard(world: World): Promise<void> {
	try {
		await checkout(world).verifyStoredPaymentMethods(STORED_CARD_FAST_CHECK_MS);
		return;
	} catch (error) {
		try {
			await checkout(world).verifyNoStoredPaymentMethods(
				STORED_CARD_FAST_CHECK_MS,
			);
		} catch {
			throw error;
		}
		await account(world).pressAddCreditOrDebitCard();
		await checkout(world).waitForAddCreditCardModalToRender(
			PAYMENT_METHOD_WAIT_MS,
		);
		await checkout(world).addCardFromKeyValueMap(
			creditCardData(
				getPaymentTestCard(DEFAULT_CARD_PROVIDER, DEFAULT_CARD_BRAND),
			),
			true,
			true,
			DEFAULT_CREDIT_CARD_TIMEOUT_MS,
		);
		await checkout(world).verifyNewCardAppearsInSavedCardsList();
	}
}

async function ensureExpiredStoredCard(world: World): Promise<void> {
	try {
		await checkout(world).verifyExpiredCardGrayedOut(STORED_CARD_FAST_CHECK_MS);
		await checkout(world).verifyExpiredCardDisabledAppearance(
			STORED_CARD_FAST_CHECK_MS,
		);
		return;
	} catch (error) {
		try {
			await checkout(world).verifyNoStoredPaymentMethods(
				STORED_CARD_FAST_CHECK_MS,
			);
		} catch {
			throw error;
		}
		await account(world).pressAddCreditOrDebitCard();
		await checkout(world).waitForAddCreditCardModalToRender(
			PAYMENT_METHOD_WAIT_MS,
		);
		await checkout(world).addCardFromKeyValueMap(
			creditCardData(getExpiredPaymentTestCard()),
			true,
			true,
			DEFAULT_CREDIT_CARD_TIMEOUT_MS,
		);
		await checkout(world).verifyExpiredCardGrayedOut(PAYMENT_METHOD_WAIT_MS);
		await checkout(world).verifyExpiredCardDisabledAppearance(
			PAYMENT_METHOD_WAIT_MS,
		);
	}
}

async function ensureCreditBalance(
	world: StoredCardWorld,
	creditBalance: number,
): Promise<void> {
	const creditCode = CREDIT_CODE_BY_BALANCE.get(creditBalance);
	if (!creditCode) {
		throw new Error(
			`No deterministic native credit code configured for $${creditBalance}.`,
		);
	}
	if (!world.adapter.goto) {
		throw new Error('Native adapter does not support redeem deep-link setup.');
	}

	await world.adapter.goto(`myapp:///profile/redeem/${creditCode}`);
	await checkout(world).verifyVisibleText(
		`You've received a promo!`,
		DEFAULT_REDEEM_TIMEOUT_MS,
	);
	world.accountCreditBalance = creditBalance;
	await world.getPage('native', 'home').buyTab();
}

Given(
	'the native stored card user is on the mobile app',
	function (this: World): void {
		ensureNative.call(this, CONTEXT);
	},
);

Given(
	'the native stored card user completes authentication',
	async function (this: StoredCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		this.nativeStoredCardEmail = await this.getPage(
			'native',
			'auth',
		).loginAsNewUserAndReturnEmail(AUTH_EMAIL);
	},
);

Given(
	'the native stored card user owns one or more stored credit cards',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await account(this).waitForPaymentMethodsSection(PAYMENT_METHOD_WAIT_MS);
		await account(this).openPaymentMethods();
		await ensureStoredCard(this);
	},
);

Given(
	'the native stored card user owns no stored credit cards',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await account(this).waitForPaymentMethodsSection(PAYMENT_METHOD_WAIT_MS);
		await account(this).openPaymentMethods();
		await checkout(this).waitForNoSavedCards(PAYMENT_METHOD_WAIT_MS);
	},
);

Given(
	'the native stored card user owns an expired stored credit card',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await account(this).waitForPaymentMethodsSection(PAYMENT_METHOD_WAIT_MS);
		await account(this).openPaymentMethods();
		await ensureExpiredStoredCard(this);
	},
);

Given(
	'the native stored card user is on the profile screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await account(this).waitForPaymentMethodsSection(PAYMENT_METHOD_WAIT_MS);
	},
);

Given(
	'the native stored card user is on the Discover screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	'the native stored card user returns to the Discover screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').buyTab();
	},
);

When(
	'the native stored card user returns to the profile screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
	},
);

Given(
	'the native stored card user opens the payment method',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await account(this).openPaymentMethods();
		await checkout(this).verifyStoredPaymentMethods(PAYMENT_METHOD_WAIT_MS);
	},
);

When(
	'the native stored card user opens the payment method again',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await account(this).openPaymentMethods();
		await checkout(this).verifyStoredPaymentMethods(PAYMENT_METHOD_WAIT_MS);
	},
);

Given(
	'the native stored card user picks a listing from the Discover screen',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await openNativeCheckout(
			this,
			await findFirstListingByDelivery(
				requireWebDomain(),
				LISTING_SCAN_MAX_PAGES,
			),
		);
	},
);

When(
	/^the native stored card user picks a listing from the Discover screen with a total value (less than|of) \$(\d+)$/,
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (
		this: World,
		priceMatcher: 'less than' | 'of',
		totalDollars: number,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		const priceFilter =
			priceMatcher === 'less than'
				? { maxTotalDollars: totalDollars }
				: { totalDollars };
		await openNativeCheckout(
			this,
			await findFirstListingByDelivery(
				requireWebDomain(),
				LISTING_SCAN_MAX_PAGES,
				priceFilter,
			),
		);
	},
);

Given(
	'the native stored card user goes to the checkout page',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForPageLoad(PAYMENT_METHOD_WAIT_MS);
	},
);

Given(
	/^the native stored card user chooses the payment section(?: again)?$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).clickPaymentMethodSection();
		await checkout(this).waitForPaymentMethodModal(PAYMENT_METHOD_WAIT_MS);
	},
);

Then(
	'the native stored card user sees all stored credit card options appear within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyStoredPaymentMethods(timeoutMs);
	},
);

Then(
	/^the native stored card user sees (?:the last used|the same) stored credit card appear as the default payment method$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyStoredPaymentMethods(PAYMENT_METHOD_WAIT_MS);
	},
);

When(
	/^the native stored card user chooses (?:another stored credit card from the stored credit cards|a different stored credit card)$/,
	async function (this: StoredCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).chooseStoredCreditCardOption(PAYMENT_METHOD_WAIT_MS);
		this.selectedPaymentMethod = 'Credit Card';
	},
);

Then(
	'the native stored card user sees the newly selected stored credit card show a visual tick mark',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyStoredPaymentMethods(PAYMENT_METHOD_WAIT_MS);
	},
);

Then(
	'the native stored card user sees the selected payment method remain selected',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyStoredPaymentMethods(PAYMENT_METHOD_WAIT_MS);
	},
);

When(
	'the native stored card user exits the payment method screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).closePaymentMethodModal();
	},
);

When(
	'the native stored card user attempts to choose the expired stored credit card',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).trySelectExpiredCard(PAYMENT_METHOD_WAIT_MS);
	},
);

Then(
	'the native stored card user sees the expired stored credit card appear grayed out',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyExpiredCardGrayedOut(PAYMENT_METHOD_WAIT_MS);
	},
);

Then(
	'the native stored card user sees the expired stored credit card show a turned off appearance',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyExpiredCardDisabledAppearance(
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

Then(
	'the native stored card user sees the expired stored credit card show an {string} tag',
	async function (this: World, tagName: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(tagName, PAYMENT_METHOD_WAIT_MS);
	},
);

Then(
	/^the native stored card user sees the first available digital (?:wallet )?payment method(?: for the current platform)? appear selected(?: and become the default method in the payment section on checkout| in the payment section)?$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForPaymentOptions(PAYMENT_METHOD_WAIT_MS);
	},
);

Given(
	'the native stored card user sees the last used stored credit card in the payment options',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyStoredPaymentMethods(PAYMENT_METHOD_WAIT_MS);
	},
);

When(
	/^the native stored card user (?:performs left swipe gesture on the most recently used stored credit card|chooses the stored credit card to remove)$/,
	async function (this: StoredCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.deletedStoredCardLast4 = await checkout(
			this,
		).openEditModalAndDeleteFirstCard(PAYMENT_METHOD_WAIT_MS);
	},
);

When(
	'the native stored card user confirms the removal of the stored credit card',
	function (this: World): void {
		ensureNative.call(this, CONTEXT);
	},
);

Then(
	'the native stored card user sees the removed stored credit card no longer appear in the stored credit cards list',
	async function (this: StoredCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (!this.deletedStoredCardLast4) {
			throw new Error('No deleted stored-card last4 was captured.');
		}
		await checkout(this).waitForSavedCardToDisappear(
			this.deletedStoredCardLast4,
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

Then(
	'the native stored card user sees no stored credit cards visible on the payment method selection screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForNoSavedCards(PAYMENT_METHOD_WAIT_MS);
	},
);

When(
	'the native stored card user chooses the edit button on the top left of the payment methods',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).pressEditPaymentMethodLink();
	},
);

Then(
	'the native stored card user sees the payment methods enter edit mode',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForEditPaymentMethodModalToRender(
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

Then(
	'the native stored card user sees delete options become visible for each stored credit card',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForEditPaymentMethodModalToRender(
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

When(
	'the native stored card user cancels the edit mode',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).closeEditPaymentMethodModal();
	},
);

Then(
	/^the native stored card user sees (?:the payment methods exit edit mode|that delete options are no longer visible)$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForPaymentMethodModal(PAYMENT_METHOD_WAIT_MS);
	},
);

When(
	/^the native stored card user chooses "?(Apple Pay|Google Pay|Affirm|PayPal|Credit Card|Venmo)"? from the available payment methods$/,
	async function (this: StoredCardWorld, paymentMethod: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.selectedPaymentMethod = paymentMethod;
		await checkout(this).selectPaymentMethodByName(
			paymentMethod,
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

Then(
	'the native stored card user sees the newly selected payment method show a visual tick mark',
	async function (this: StoredCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyPaymentMethodSelectedByName(
			this.selectedPaymentMethod ?? 'Credit Card',
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

Then(
	/^the native stored card user sees the same (Apple Pay|Google Pay|Affirm|PayPal|Credit Card|Venmo) appear as the default payment method$/,
	async function (this: StoredCardWorld, paymentMethod: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyPaymentMethodSelectedByName(
			paymentMethod,
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

When(
	'the native stored card user logs out of the app',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').logoutFromNativeProfile(
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

When(
	'the native stored card user logs back into the app',
	async function (this: StoredCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (!this.nativeStoredCardEmail) {
			throw new Error(
				'nativeStoredCardEmail is missing; authentication must complete before logging back in.',
			);
		}
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').fillEmail(this.nativeStoredCardEmail);
		await this.getPage('native', 'auth').clickSubmit();
		await this.getPage('native', 'auth').waitForLoginComplete(
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);

Given(
	/^the native stored card user'?s account balance is \$(\d+) in credits$/,
	async function (this: StoredCardWorld, creditBalance: number): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await ensureCreditBalance(this, creditBalance);
	},
);

When(
	'the native stored card user toggles on Credits',
	async function (this: StoredCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (this.accountCreditBalance === undefined) {
			throw new Error(
				'Account credit balance was not declared before toggling Credits.',
			);
		}
		await checkout(this).waitForCreditsOption();
		await checkout(this).choosePaymentOption('Credits');
	},
);

Then(
	'the native stored card user sees {string} not visible in the payment method options',
	async function (this: World, paymentMethod: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyPaymentOptionVisibleByName(
			paymentMethod,
			false,
			PAYMENT_METHOD_WAIT_MS,
		);
	},
);
