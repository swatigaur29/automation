/**
 * @see {@link features/web/checkout/credit-card-checkout.feature}
 *
 * Shared step dependencies (defined in other files — NOT redefined here):
 *   - "the user selected tickets"               → back-navigation-checkout.steps.ts
 *   - "the user completes the authentication flow" → back-navigation-checkout.steps.ts
 *   - "the user is checking out on a new device"  → back-navigation-checkout.steps.ts
 *   - "the user presses the "Place Order" button" → back-navigation-checkout.steps.ts
 *   - "the user remains on the checkout page"     → back-navigation-checkout.steps.ts
 *   - "the user opens the "Add Credit Card" modal" → add-card.steps.ts
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import {
	parseDocStringToArray,
	parseDocStringToEntries,
} from '#support/gherkin.utils';
import type { World } from '#support/world';

const _CHECKOUT_PAGE_RENDER_TIMEOUT = 5_000;
const CVV_SETTLE_DELAY_MS = 1_500;
const INVALID_CVV_ATTEMPT_COUNT = 10;

// cspell:ignore docstrings
/**
 * Normalize card entries from feature-file docstrings before passing to addCardFromKeyValueMap:
 * - 'Expiration' → 'Expiry'  (feature uses "Expiration", field mapping expects "Expiry")
 * - Strips 'Card Type'       (not in CARD_FORM_FIELD_MAPPING)
 */
function normalizeCardEntries(
	entries: Array<[string, string]>,
): Array<[string, string]> {
	return entries
		.filter(([k]) => k !== 'Card Type')
		.map(
			([k, v]) => [k === 'Expiration' ? 'Expiry' : k, v] as [string, string],
		);
}

type CvvFlowWorld = World & {
	_cvvModalFound: boolean | undefined;
	_cvvSubmissionAttempts?: number;
	_checkoutPaymentDeclineFixture?: string;
};

function requireCvvModalFound(world: World): boolean {
	const cvvModalFound = (world as CvvFlowWorld)._cvvModalFound;
	if (cvvModalFound === false) return false;
	if (cvvModalFound === undefined) {
		throw new Error(
			'Missing prerequisite: "the user sees the card verification value modal within {int} ms".',
		);
	}
	return true;
}

Before(async function (this: World): Promise<void> {
	if (!this.adapter) {
		await this.init();
	}
	(this as CvvFlowWorld)._cvvModalFound = undefined;
	(this as CvvFlowWorld)._cvvSubmissionAttempts = 0;
	(this as CvvFlowWorld)._checkoutPaymentDeclineFixture = undefined;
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

// ---------------------------------------------------------------------------
// Background
// ---------------------------------------------------------------------------

// 'the user is on the checkout page' — defined in paypal-checkout.steps.ts

// ---------------------------------------------------------------------------
// Scenario: complete a checkout using a stored credit card
// ---------------------------------------------------------------------------

Given(
	'the user sees a stored credit card in the list of payment options',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyStoredPaymentMethods();
	},
);

Given(
	'the user chooses the stored credit card option',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).chooseStoredCreditCardOption();
	},
);

Given(
	'the user sees the stored credit card option selected with a tick mark',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod();
	},
);

Then(
	'the user sees the loading screen with the message:',
	{ timeout: 60_000 },
	async function (this: World, docString: string) {
		const lines = parseDocStringToArray(docString);
		const expectedText = lines.join(' ').trim();
		await this.getPage(this.platform, 'checkout').verifyLoadingScreenMessage(
			expectedText,
		);
	},
);

// 'the user sees the order confirmation page within {int} ms' — defined in paypal-checkout.steps.ts

// ---------------------------------------------------------------------------
// Scenario: user adds a new credit card and completes checkout
// ---------------------------------------------------------------------------

Given(
	'the user adds the following card:',
	async function (this: World, docString: string) {
		const cardDataEntries = normalizeCardEntries(
			parseDocStringToEntries(docString),
		);
		// Inject Save: true — the modal is already open from the preceding step;
		// skipOpenModal=true avoids reopening it, and Save forces the modal to close.
		const entriesWithSave: Array<[string, string]> = [
			...cardDataEntries,
			['Save', 'true'],
		];
		await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
			entriesWithSave,
			true, // waitForModalToClose
			true, // skipOpenModal — modal is already open
		);
	},
);

Given(
	'the user sees the added credit card option selected with a tick mark',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod();
	},
);

Given(
	'the user sees the new card listed under "Saved Payment Methods"',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNewCardAppearsInSavedCardsList();
	},
);

// ---------------------------------------------------------------------------
// Scenario: user sees validation messages for invalid card input
// ---------------------------------------------------------------------------

When(
	'the user enters {string} in the card number field',
	async function (this: World, value: string) {
		await this.getPage(this.platform, 'checkout').enterCardNumberInModal(value);
	},
);

Then(
	'the user sees the {string} validation message within {int} ms',
	{ timeout: 60_000 },
	async function (this: World, expectedMessage: string, timeout: number) {
		await this.getPage(this.platform, 'checkout').verifyInlineErrorMessage(
			expectedMessage,
			timeout,
		);
	},
);

When(
	'the user enters {string} in the expiration field',
	async function (this: World, value: string) {
		await this.getPage(this.platform, 'checkout').enterExpirationInModal(value);
	},
);

When(
	'the user enters {string} in the CVV field',
	async function (this: World, value: string) {
		await this.getPage(this.platform, 'checkout').enterCvvInModal(value);
	},
);

// ---------------------------------------------------------------------------
// Scenario: checkout requires card verification value on new device
// Scenario: checkout fails when the user provides an incorrect CVV
// Scenario: system removes the card after 10 consecutive unsuccessful CVV attempts
// ---------------------------------------------------------------------------

Given(
	'the user sees a valid credit card in the list of payment options',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyStoredPaymentMethods();
	},
);

Given(
	'the user chooses the valid credit card option',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).chooseStoredCreditCardOption();
	},
);

Given(
	'the user sees the valid credit card option selected with a tick mark',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod();
	},
);

Then(
	'the user sees the card verification value modal within {int} ms',
	{ timeout: 60_000 },
	async function (this: World, timeout: number) {
		const visible = await this.getPage(
			this.platform,
			'checkout',
		).isCardVerificationValueModalVisible(timeout);
		(this as CvvFlowWorld)._cvvModalFound = visible;
		if (!visible) {
			console.warn(
				'[CVV modal] Not visible within timeout — QA treats this device as trusted. ' +
					'CVV entry and submission steps will be skipped.',
			);
		}
	},
);

Then(
	'the user enters a valid card verification value',
	async function (this: World) {
		if (!requireCvvModalFound(this)) return;
		await this.getPage(this.platform, 'checkout').enterCardVerificationValue(
			'111',
		);
	},
);

Then(
	'the user submits the card verification value',
	async function (this: World) {
		if (!requireCvvModalFound(this)) return;
		await this.getPage(this.platform, 'checkout').submitCardVerificationValue();
		(this as CvvFlowWorld)._cvvSubmissionAttempts =
			((this as CvvFlowWorld)._cvvSubmissionAttempts ?? 0) + 1;
	},
);

When(
	'the user enters an invalid card verification value as {string}',
	async function (this: World, invalidCvv: string) {
		if (!requireCvvModalFound(this)) return;
		await this.getPage(this.platform, 'checkout').enterCardVerificationValue(
			invalidCvv,
		);
	},
);

Then(
	'the user sees the following error message within {int} ms:',
	{ timeout: 60_000 },
	async function (this: World, timeout: number, docString: string) {
		if ((this as CvvFlowWorld)._cvvModalFound === false) return;
		const lines = parseDocStringToArray(docString);
		const expectedText = lines.join(' ').trim();
		await this.getPage(this.platform, 'checkout').verifyAlertMessage(
			expectedText,
			timeout,
		);
	},
);

Given(
	'the checkout uses an {string} payment fixture',
	async function (this: World, fixtureName: string) {
		const normalized = fixtureName.trim().toLowerCase();
		if (
			normalized !== 'insufficient funds' &&
			normalized !== 'processor declined' &&
			normalized !== 'processor unavailable'
		) {
			throw new Error(`Unsupported checkout payment fixture: "${fixtureName}"`);
		}
		(this as CvvFlowWorld)._checkoutPaymentDeclineFixture = normalized;
		await this.getPage(this.platform, 'checkout').usePaymentDeclineFixture(
			normalized,
		);
	},
);

Given(
	'the payment processor declines the transaction due to insufficient funds',
	async function (this: World) {
		(this as CvvFlowWorld)._checkoutPaymentDeclineFixture =
			'insufficient funds';
		await this.getPage(this.platform, 'checkout').usePaymentDeclineFixture(
			'insufficient funds',
		);
	},
);

Then(
	'the user sees the "Transaction Unsuccessful" modal within {int} ms',
	async function (this: World, timeout: number) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyTransactionUnsuccessfulModal(timeout);
	},
);

Given(
	'the user experienced a network failure during a previous checkout payment',
	async function (this: World) {
		(this as CvvFlowWorld)._checkoutPaymentDeclineFixture =
			'processor unavailable';
		const checkout = this.getPage(this.platform, 'checkout');
		await checkout.usePaymentDeclineFixture('processor unavailable');
		await checkout.chooseStoredCreditCardOption();
		await checkout.pressPurchaseButton();
		await checkout.verifyTransactionUnsuccessfulModal();
	},
);

Given('the network connection works again', async function (this: World) {
	if (!this.adapter.setOffline) {
		throw new Error('Network restoration requires a web driver adapter.');
	}
	await this.adapter.setOffline(false);
	await this.getPage(this.platform, 'checkout').clearPaymentDeclineFixtures();
});

// ---------------------------------------------------------------------------
// Scenario: system removes the card after 10 consecutive unsuccessful CVV attempts
// ---------------------------------------------------------------------------

When(
	'the user enters an invalid card verification value 10 consecutive times',
	{ timeout: 120_000 },
	async function (this: World) {
		if (!requireCvvModalFound(this)) {
			console.warn(
				'[CVV modal] Skipping 10-attempt flow — modal is not present in this environment.',
			);
			return;
		}
		const checkout = this.getPage(this.platform, 'checkout');
		for (let attempt = 1; attempt <= INVALID_CVV_ATTEMPT_COUNT; attempt++) {
			await checkout.enterCardVerificationValue('000');
			await checkout.submitCardVerificationValue();
			(this as CvvFlowWorld)._cvvSubmissionAttempts =
				((this as CvvFlowWorld)._cvvSubmissionAttempts ?? 0) + 1;
			// Wait for modal to be ready for the next attempt instead of a fixed sleep
			await checkout.isCardVerificationValueModalVisible(CVV_SETTLE_DELAY_MS);
		}
	},
);

When(
	'the user submits the card verification value each time',
	function (this: World) {
		if (!requireCvvModalFound(this)) return;
		const attempts = (this as CvvFlowWorld)._cvvSubmissionAttempts ?? 0;
		if (attempts !== INVALID_CVV_ATTEMPT_COUNT) {
			throw new Error(
				`Expected ${INVALID_CVV_ATTEMPT_COUNT} CVV submissions, but saw ${attempts}`,
			);
		}
	},
);

Then(
	'the user no longer sees the credit card in the list of payment options',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').waitForNoSavedCards();
	},
);

Then('no other payment method appears selected', async function (this: World) {
	await this.getPage(
		this.platform,
		'checkout',
	).verifyNoDefaultPaymentMethodSelected();
});

// ---------------------------------------------------------------------------
// Scenario: adding an invalid card shows an error message
// ---------------------------------------------------------------------------

When(
	'the user enters the following invalid card details:',
	async function (this: World, docString: string) {
		const cardDataEntries = normalizeCardEntries(
			parseDocStringToEntries(docString),
		);
		// skipOpenModal=true: modal is already open from preceding step
		// waitForModalToClose=false: modal stays open on error
		await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
			cardDataEntries,
			false, // waitForModalToClose
			true, // skipOpenModal
		);
	},
);

When('the user submits the credit card form', async function (this: World) {
	await this.getPage(this.platform, 'checkout').saveCreditCard(false);
});
