/**
 * @see {@link features/native/checkout/device-credit-card-checkout-scenario.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { CardFormData } from '#pages/checkout/checkout.types';
import { RUNTIME } from '#support/config/runtime.config';
import { parseDocStringToArray } from '#support/gherkin.utils';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';
import {
	findFirstListingByDelivery,
	findFirstListingByFilters,
	type ListingFixture,
} from '#utils/listing-fixtures';

type CardDetails = Omit<CardFormData, 'save'>;

type CreditCardWorld = World & {
	checkoutContactEmail?: string;
	checkoutContactPhone?: string;
	creditCardContext?: 'account' | 'checkout';
	creditCardDetails?: Partial<CardDetails>;
	deletedStoredCardLast4?: string;
	requiresStoredCreditCard?: boolean;
};

const CONTEXT = 'Native credit card checkout';
const AUTH_EMAIL = 'qa@example.com';
const CHECKOUT_NAVIGATION_TIMEOUT_MS = 120_000;
const CHECKOUT_WAIT_MS = 30_000;
const DEFAULT_CARD: CardDetails = {
	billingAddressCity: 'Glendale',
	billingAddressCountry: 'United States',
	billingAddressPostalCode: '92010',
	billingAddressState: 'CA',
	billingAddressStreetAddress: 'Americana Way',
	cvv: '123',
	expiry: '12/29',
	firstName: 'Automation',
	lastName: 'QA',
	number: '4111111111111111',
};
const DEFAULT_CONTACT_EMAIL = 'qa+native-credit-card@example.com';
const DEFAULT_CONTACT_PHONE = '5551234567';
const LISTING_SCAN_MAX_PAGES = 5;
const PAYMENT_CARD_LAST4_LENGTH = 4;
const STORED_CARD_FAST_CHECK_MS = 2_000;
const TICKET_SHARE_EMAIL = 'qa+native-ticket-share@example.com';
const TICKET_SHARE_PHONE = '5559876543';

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

async function openMobileDeliveryCheckout(world: World): Promise<void> {
	await openNativeCheckout(
		world,
		await findFirstListingByDelivery(
			requireWebDomain(),
			LISTING_SCAN_MAX_PAGES,
		),
	);
}

async function openTwoTicketCheckout(world: World): Promise<void> {
	await openNativeCheckout(
		world,
		await findFirstListingByFilters(
			requireWebDomain(),
			{ deliveryType: 'direct', minQuantity: 2 },
			LISTING_SCAN_MAX_PAGES,
		),
	);
}

function parseCardDetails(
	docString: string,
): Pick<CardDetails, 'cvv' | 'expiry' | 'number'> {
	const [number, expiry, cvv] = parseDocStringToArray(docString);
	if (!number || !expiry || !cvv) {
		throw new Error(
			'Credit card details require card number, expiry, and CVV.',
		);
	}
	return { cvv, expiry, number };
}

function parseBillingDetails(
	docString: string,
): Omit<CardDetails, 'cvv' | 'expiry' | 'number'> {
	const [
		billingAddressPostalCode,
		firstName,
		lastName,
		billingAddressStreetAddress,
		billingAddressCity,
		billingAddressState,
		billingAddressCountry,
	] = parseDocStringToArray(docString);
	if (
		!billingAddressPostalCode ||
		!firstName ||
		!lastName ||
		!billingAddressStreetAddress ||
		!billingAddressCity ||
		!billingAddressState ||
		!billingAddressCountry
	) {
		throw new Error(
			'Billing details require postal code, first name, last name, street address, city, state, and country.',
		);
	}
	return {
		billingAddressCity,
		billingAddressCountry,
		billingAddressPostalCode,
		billingAddressState,
		billingAddressStreetAddress,
		firstName,
		lastName,
	};
}

function requireCardDetails(world: CreditCardWorld): CardDetails {
	return {
		...DEFAULT_CARD,
		...world.creditCardDetails,
	};
}

async function ensureStoredCard(world: CreditCardWorld): Promise<void> {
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
		await checkout(world).waitForAddCreditCardModalToRender(CHECKOUT_WAIT_MS);
		await checkout(world).addCreditCard(
			{ ...DEFAULT_CARD, save: true },
			true,
			true,
			CHECKOUT_WAIT_MS,
		);
		await checkout(world).verifyNewCardAppearsInSavedCardsList();
	}
}

Given(
	'the native credit card user is using the native app',
	function (this: World): void {
		ensureNative.call(this, CONTEXT);
	},
);

Given(
	'the native credit card user completes authentication',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser(AUTH_EMAIL);
	},
);

Given(
	'the native credit card user completes authentication with an existing account',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser(AUTH_EMAIL);
	},
);

Given(
	'the native credit card user owns a stored credit card',
	function (this: CreditCardWorld): void {
		ensureNative.call(this, CONTEXT);
		this.requiresStoredCreditCard = true;
	},
);

Given(
	'the native credit card user opens the Payment Methods screen',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.creditCardContext = 'account';
		await this.getPage('native', 'home').profileTab();
		await account(this).waitForPaymentMethodsSection(CHECKOUT_WAIT_MS);
		await account(this).openPaymentMethods();
		if (this.requiresStoredCreditCard) {
			await ensureStoredCard(this);
		}
	},
);

Given(
	/^the native credit card user sees an "(.+)" option in payment methods$/,
	async function (this: World, optionText: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (optionText !== 'Add Credit or Debit Card') {
			throw new Error(`Unsupported payment method option: "${optionText}"`);
		}
		await account(this).openPaymentMethodList();
	},
);

Given(
	'the native credit card user chooses the add card option',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (this.creditCardContext === 'checkout') {
			await checkout(this).pressAddNewCardOption();
			return;
		}
		await account(this).pressAddCreditOrDebitCard();
	},
);

Given(
	'the native credit card user sees the add new card form',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForAddCreditCardModalToRender(CHECKOUT_WAIT_MS);
	},
);

Given(
	'the native credit card user goes to the Discover screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	/^the native credit card user opens checkout for a(?: non-MLB mobile delivery)? listing(?: with (?:a )?(single|1|2) tickets?)?$/,
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World, quantity?: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (quantity === '2') {
			await openTwoTicketCheckout(this);
			return;
		}
		await openMobileDeliveryCheckout(this);
	},
);

Given(
	/^the native credit card user sees (?:a stored|a valid|the stored|the valid|the added) credit card selected(?: by default| on checkout)?$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyStoredPaymentMethods(CHECKOUT_WAIT_MS);
	},
);

Given(
	'the native credit card user sees an expired stored credit card selected by default',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyExpiredCardGrayedOut(CHECKOUT_WAIT_MS);
	},
);

Given(
	'the native credit card user chooses a stored credit card',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).chooseStoredCreditCardOption(CHECKOUT_WAIT_MS);
	},
);

Given(
	'the native credit card user presses the checkout payment section',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.creditCardContext = 'checkout';
		await checkout(this).clickPaymentMethodSection();
		await checkout(this).waitForPaymentMethodModal(CHECKOUT_WAIT_MS);
	},
);

Given(
	'the native credit card user chooses credit card as payment method',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).prepareNativeMlbCreditCardPayment();
	},
);

Given(
	'the native credit card user is checking out on a new device',
	function (this: World): void {
		ensureNative.call(this, CONTEXT);
	},
);

Given(
	'the native credit card user provides credit card details',
	function (this: CreditCardWorld, docString: string): void {
		ensureNative.call(this, CONTEXT);
		this.creditCardDetails = {
			...this.creditCardDetails,
			...parseCardDetails(docString),
		};
	},
);

Given(
	/^the native credit card user provides (?:card |credit card )billing details$/,
	async function (this: CreditCardWorld, docString: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.creditCardDetails = {
			...this.creditCardDetails,
			...parseBillingDetails(docString),
		};
		await checkout(this).addCreditCard(
			{ ...requireCardDetails(this), save: false },
			false,
			true,
			CHECKOUT_WAIT_MS,
		);
	},
);

Given(
	'the native credit card user provides valid card number {string}',
	async function (this: World, cardNumber: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).enterCardNumberInModal(cardNumber);
	},
);

Given(
	'the native credit card user provides card number {string}',
	async function (this: World, cardNumber: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).enterCardNumberInModal(cardNumber);
	},
);

When(
	'the native credit card user provides invalid card number {string}',
	async function (this: World, cardNumber: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).enterCardNumberInModal(cardNumber);
	},
);

Given(
	'the native credit card user provides valid expiry {string}',
	async function (this: World, expiry: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).enterExpirationInModal(expiry);
	},
);

Given(
	'the native credit card user provides expiry date {string}',
	async function (this: World, expiry: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).enterExpirationInModal(expiry);
	},
);

Then(
	'the native credit card user provides invalid expiry {string}',
	async function (this: World, expiry: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).enterExpirationInModal(expiry);
	},
);

Given(
	'the native credit card user provides invalid card verification value {string}',
	async function (this: World, cvv: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		const isVerificationModalVisible = await checkout(
			this,
		).isCardVerificationValueModalVisible(STORED_CARD_FAST_CHECK_MS);
		if (isVerificationModalVisible) {
			await checkout(this).enterCardVerificationValue(cvv);
			return;
		}
		await checkout(this).enterCvvInModal(cvv);
	},
);

Given(
	'the native credit card user saves the card',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).saveCreditCard();
	},
);

Given(
	'the native credit card user sees the added card selected',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyNewCardAppearsInSavedCardsList();
	},
);

When(
	'the native credit card user presses the {string} button',
	async function (this: World, buttonName: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (buttonName === 'Buy now with 1 tap') {
			await checkout(this).pressPurchaseButton();
			return;
		}
		if (buttonName === 'Save Card') {
			await checkout(this).saveCreditCard(false);
			return;
		}
		await checkout(this).pressCheckoutButton(buttonName);
	},
);

Then(
	'the native credit card user sees the order confirmation screen within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyOrderConfirmationPage(timeoutMs);
	},
);

Then(
	'the native credit card user sees the order confirmation screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyOrderConfirmationPage(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native credit card user sees the {string} validation message within {int} ms',
	async function (
		this: World,
		validationMessage: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyInlineErrorMessage(validationMessage, timeoutMs);
	},
);

Then(
	'the native credit card user sees the validation message {string}',
	async function (this: World, validationMessage: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyInlineErrorMessage(
			validationMessage,
			CHECKOUT_WAIT_MS,
		);
	},
);

Then(
	'the native credit card user sees the following error message within {int} ms:',
	async function (
		this: World,
		timeoutMs: number,
		docString: string,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(
			parseDocStringToArray(docString).join(' '),
			timeoutMs,
		);
	},
);

Then(
	'the native credit card user remains on the checkout screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native credit card user remains on the add new card form',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForAddCreditCardModalToRender(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native credit card user sees the card verification value modal within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, CONTEXT);
		const isVisible =
			await checkout(this).isCardVerificationValueModalVisible(timeoutMs);
		if (!isVisible) {
			throw new Error('Expected card verification value modal to be visible.');
		}
	},
);

When(
	'the native credit card user provides valid card verification value',
	async function (this: World, docString: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		const [cvv] = parseDocStringToArray(docString);
		await checkout(this).enterCardVerificationValue(cvv ?? DEFAULT_CARD.cvv);
	},
);

When(
	'the native credit card user submits the card verification value',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).submitCardVerificationValue();
	},
);

When(
	'the native credit card user provides invalid card verification value {int} consecutive times',
	async function (this: World, attemptCount: number): Promise<void> {
		ensureNative.call(this, CONTEXT);
		for (let attempt = 0; attempt < attemptCount; attempt++) {
			await checkout(this).enterCardVerificationValue('200');
			await checkout(this).submitCardVerificationValue();
		}
	},
);

Then(
	'the native credit card user no longer sees the credit card in the payment options',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForNoSavedCards(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native credit card user sees the first available payment method selected',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyPaymentMethodSelection(CHECKOUT_WAIT_MS);
	},
);

Given(
	'the native credit card user sees a stored credit card in payment options',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyStoredPaymentMethods(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native credit card user swipes left on the stored credit card',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.deletedStoredCardLast4 =
			await checkout(this).openEditModalAndDeleteFirstCard(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native credit card user confirms stored credit card removal',
	function (this: World): void {
		ensureNative.call(this, CONTEXT);
	},
);

Then(
	'the native credit card user no longer sees the stored credit card in payment options',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (!this.deletedStoredCardLast4) {
			throw new Error('No deleted stored-card last4 was captured.');
		}
		await checkout(this).waitForSavedCardToDisappear(
			this.deletedStoredCardLast4,
			CHECKOUT_WAIT_MS,
		);
	},
);

When(
	'the native credit card user enters contact email {string}',
	async function (this: CreditCardWorld, emailAddress: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.checkoutContactEmail = emailAddress;
		await checkout(this).fillContactDetails([['Email Address', emailAddress]]);
	},
);

When(
	'the native credit card user enters contact phone number {string}',
	async function (this: CreditCardWorld, phoneNumber: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.checkoutContactPhone = phoneNumber;
		await checkout(this).fillPhoneNumber(phoneNumber);
	},
);

When(
	'the native credit card user sees the {string} screen within {int} ms',
	async function (
		this: World,
		screenName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (screenName === 'Almost finished') {
			await checkout(this).verifyContactInfoScreen(
				'Contact Information',
				timeoutMs,
			);
			await checkout(this).verifyVisibleText(screenName, timeoutMs);
			return;
		}
		await checkout(this).verifyVisibleText(screenName, timeoutMs);
	},
);

When(
	'the native credit card user enters default contact email',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.checkoutContactEmail = DEFAULT_CONTACT_EMAIL;
		await checkout(this).fillContactDetails([
			['Email Address', DEFAULT_CONTACT_EMAIL],
		]);
	},
);

When(
	'the native credit card user enters default contact phone number',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		this.checkoutContactPhone = DEFAULT_CONTACT_PHONE;
		await checkout(this).fillPhoneNumber(DEFAULT_CONTACT_PHONE);
	},
);

When(
	'the native credit card user submits the information',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).pressCheckoutButton('Continue');
	},
);

When(
	'the native credit card user sees the ticket dealing screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText('Send', CHECKOUT_WAIT_MS);
	},
);

When(
	'the native credit card user enters the ticket sharing email address',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).fillContactDetails([
			['Email Address', TICKET_SHARE_EMAIL],
		]);
	},
);

When(
	'the native credit card user enters the ticket sharing phone number',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).fillPhoneNumber(TICKET_SHARE_PHONE);
	},
);

Then(
	'the native credit card user sees {string} prompt',
	async function (this: World, promptText: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(promptText, CHECKOUT_WAIT_MS);
	},
);

When(
	'the native credit card user goes to the profile screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
	},
);

When(
	'the native credit card user opens the view profile section',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await account(this).waitForPaymentMethodsSection(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native credit card user verifies the checkout contact details in the profile',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (this.checkoutContactEmail) {
			await checkout(this).verifyVisibleText(
				this.checkoutContactEmail,
				CHECKOUT_WAIT_MS,
			);
		}
		if (this.checkoutContactPhone) {
			await checkout(this).verifyVisibleText(
				this.checkoutContactPhone,
				CHECKOUT_WAIT_MS,
			);
		}
	},
);

Then(
	'the native credit card user verifies the newly added card selected in payment methods',
	async function (this: CreditCardWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		const last4 = this.creditCardDetails?.number?.slice(
			-PAYMENT_CARD_LAST4_LENGTH,
		);
		if (!last4) {
			throw new Error('No newly added credit-card number was captured.');
		}
		await account(this).openPaymentMethods();
		await checkout(this).verifySavedCardSelectedByLast4(last4);
	},
);
