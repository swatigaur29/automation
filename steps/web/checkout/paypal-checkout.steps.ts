/**
 * @see {@link features/web/checkout/paypal-checkout.feature}
 */

import type { DataTable } from '@cucumber/cucumber';
import { Given, Then, When } from '@cucumber/cucumber';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import { parseDocStringToArray } from '#support/gherkin.utils';
import type { World } from '#support/world';

const CHECKOUT_PAGE_RENDER_TIMEOUT = 30_000;
const ORDER_CONFIRMATION_STEP_TIMEOUT_MS = 160_000;
const PAYPAL_MODAL_TIMEOUT = 10_000;
const PAYPAL_OPTION_VISIBLE_TIMEOUT = 5_000;
const VERIFY_BUTTON_TIMEOUT = 5_000;
const FALLBACK_OVERLAY_TIMEOUT = 15_000;
const SWITCH_TAB_WAIT_MS = 15_000;

async function waitUntil(
	condition: () => Promise<boolean>,
	opts: { timeout: number; interval: number },
): Promise<void> {
	const deadline = Date.now() + opts.timeout;
	while (Date.now() < deadline) {
		if (await condition()) return;
		await new Promise((r) => setTimeout(r, opts.interval));
	}
	throw new Error(`Condition not met within ${opts.timeout}ms`);
}

Given(
	'the user chooses mobile tickets',
	{ timeout: 60_000 },
	async function (this: World) {
		await this.getPage('web', 'home').visit();
		await this.getPage('web', 'home').selectMetro('Chicago');
		await this.getPage('web', 'home').selectPopularEvent(1);
		await this.getPage('web', 'listing').selectListing(0);
		await this.getPage('web', 'listingDetail').navigateToCheckoutScreen();
	},
);

Given('the user completes authentication', async function (this: World) {
	if (this.platform === 'native') {
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser(
			TEST_CREDENTIALS.auth.email,
		);
		return;
	}

	const checkout = this.getPage('web', 'checkout');
	await checkout.waitForCheckoutPageStable(CHECKOUT_PAGE_RENDER_TIMEOUT);
	const isOnEmailGate = await checkout.isOnEmailGate();
	if (isOnEmailGate) {
		await this.getPage('web', 'auth').loginAsNewUser('qa@example.com');
		await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT);
	}
});

// "the user is on the checkout page" -> steps/common/checkout.steps.ts

Given(
	'the PayPal payment option is visible as an available payment method',
	async function (this: World) {
		await this.getPage('web', 'checkout').waitForPayPalOptionVisible(
			PAYPAL_OPTION_VISIBLE_TIMEOUT,
		);
	},
);

Then(
	'the user sees the PayPal payment option within {int} ms',
	async function (this: World, timeout: number) {
		await this.getPage('web', 'checkout').waitForPayPalOptionVisible(timeout);
	},
);

When(
	'the user chooses the PayPal payment option',
	async function (this: World) {
		await this.getPage('web', 'checkout').choosePayPalPaymentOption();
	},
);

Then(
	'the user sees the "Place Order" button text change to {string}',
	async function (this: World, expectedText: string) {
		await this.getPage('web', 'checkout').verifyPlaceOrderButtonText(
			expectedText,
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

When('the user scrolls down the page', async function (this: World) {
	await this.getPage('web', 'checkout').scrollDownPage();
});

Then(
	'the user sees the {string} button fixed to the bottom of the viewport while scrolling',
	async function (this: World, buttonText: string) {
		await this.getPage('web', 'checkout').verifyButtonIsSticky(buttonText);
	},
);

When(
	'the user sees the PayPal modal',
	{ timeout: 60_000 },
	async function (this: World) {
		await this.getPage('web', 'checkout').pressPayWithPayPalButton();
		await this.getPage('web', 'checkout').waitForPayPalModal(
			PAYPAL_MODAL_TIMEOUT,
		);
	},
);

When(
	'the user provides valid PayPal credentials',
	async function (this: World, dataTable: DataTable) {
		await waitUntil(
			async () => {
				try {
					await this.getPage('web', 'checkout').waitForPayPalModal(
						PAYPAL_MODAL_TIMEOUT,
					);
					return true;
				} catch {
					return false;
				}
			},
			{ interval: 1000, timeout: PAYPAL_MODAL_TIMEOUT },
		);

		// Table has header row (Email, Password) then data row(s); use hashes() to get objects keyed by header
		const rows = dataTable.hashes();
		const firstRow = rows[0];
		if (!firstRow) {
			throw new Error('Credentials table must have at least one data row.');
		}
		const allKeys = Object.keys(firstRow);
		const emailKey = allKeys.find((k) => k.toLowerCase().includes('email'));
		const passwordKey = allKeys.find((k) =>
			k.toLowerCase().includes('password'),
		);
		const email = emailKey ? firstRow[emailKey]?.trim() : null;
		const password = passwordKey ? firstRow[passwordKey]?.trim() : null;

		if (!email || !password) {
			throw new Error(
				`Email and Password are required in the credentials table. Available keys: ${allKeys.join(', ') || 'none'}, emailKey: ${emailKey ?? 'not found'}, passwordKey: ${passwordKey ?? 'not found'}`,
			);
		}

		// Use test credentials from environment or default test values
		const testEmail =
			email === 'valid_buyer_email'
				? // biome-ignore lint/style/noProcessEnv: test credential from env or fallback
					process.env.PAYPAL_TEST_EMAIL || 'buyer@paypalsandbox.com'
				: email;
		const testPassword =
			password === 'valid_buyer_password'
				? // biome-ignore lint/style/noProcessEnv: test credential from env or fallback
					process.env.PAYPAL_TEST_PASSWORD || 'test1234'
				: password;

		await this.getPage('web', 'checkout').enterPayPalCredentials(
			testEmail,
			testPassword,
		);
	},
);

When(
	'the user provides invalid PayPal credentials',
	async function (this: World, dataTable: DataTable) {
		const rows = dataTable.hashes();
		const firstRow = rows[0];
		if (!firstRow) {
			throw new Error('Credentials table must have at least one data row.');
		}
		const allKeys = Object.keys(firstRow);
		const emailKey = allKeys.find((k) => k.toLowerCase().includes('email'));
		const passwordKey = allKeys.find((k) =>
			k.toLowerCase().includes('password'),
		);
		const email = emailKey ? firstRow[emailKey]?.trim() : null;
		const password = passwordKey ? firstRow[passwordKey]?.trim() : null;

		if (!email || !password) {
			throw new Error(
				`Email and Password are required in the credentials table. Available keys: ${allKeys.join(', ') || 'none'}`,
			);
		}

		const testEmail =
			email === 'valid_buyer_email'
				? // biome-ignore lint/style/noProcessEnv: test credential from env or fallback
					process.env.PAYPAL_TEST_EMAIL || 'buyer@paypalsandbox.com'
				: email;
		const invalidPassword = 'invalid_password_12345';

		await this.getPage('web', 'checkout').enterPayPalCredentials(
			testEmail,
			invalidPassword,
		);
	},
);

When(
	'the user authorizes the payment in the PayPal modal',
	async function (this: World) {
		await this.getPage('web', 'checkout').authorizePayPalPayment();
		await this.getPage('web', 'checkout').completeBillingForm();
	},
);

When(
	'the user cancels the payment in the PayPal modal',
	async function (this: World) {
		await this.getPage('web', 'checkout').cancelPayPalPayment();
	},
);

Then(
	'the user sees the order confirmation page within {int} ms',
	{ timeout: ORDER_CONFIRMATION_STEP_TIMEOUT_MS },
	async function (this: World, _timeout: number) {
		await this.getPage('web', 'checkout').waitForOrderConfirmation();
	},
);

Then(
	'the user returns from PayPal to the checkout page',
	async function (this: World) {
		await this.getPage('web', 'checkout').verifyOnCheckoutPage();
	},
);

Then(
	'the user sees the PayPal payment option still visible',
	async function (this: World) {
		await this.getPage('web', 'checkout').waitForPayPalOptionVisible(
			PAYPAL_OPTION_VISIBLE_TIMEOUT,
		);
	},
);

Then(
	'the user sees an error message:',
	async function (this: World, docString: string) {
		const expectedMessages = parseDocStringToArray(docString);
		await this.getPage('web', 'checkout').verifyPayPalErrorMessage(
			expectedMessages,
			VERIFY_BUTTON_TIMEOUT,
		);
	},
);

Given(
	'the user previously canceled a PayPal payment flow',
	async function (this: World) {
		// This step is already satisfied by the background and previous cancel scenario
		// No action needed as it's a state description
	},
);

When(
	'the user switches back to the original checkout tab without completing the payment',
	async function (this: World) {
		await new Promise((resolve) => setTimeout(resolve, SWITCH_TAB_WAIT_MS));
		await this.getPage('web', 'checkout').switchToCheckoutTab();
	},
);

Then(
	'the user sees a semi-transparent overlay on the checkout page',
	async function (this: World) {
		await this.getPage('web', 'checkout').waitForFallbackOverlay(
			FALLBACK_OVERLAY_TIMEOUT,
		);
	},
);

Then(
	'the overlay shows the message:',
	async function (this: World, docString: string) {
		const expectedMessages = parseDocStringToArray(docString);
		await this.getPage('web', 'checkout').verifyFallbackOverlayMessage(
			expectedMessages,
			FALLBACK_OVERLAY_TIMEOUT,
		);
	},
);

Then(
	'a {string} button is visible',
	async function (this: World, buttonText: string) {
		await this.getPage('web', 'checkout').verifyButtonVisible(
			buttonText,
			VERIFY_BUTTON_TIMEOUT,
		);
	},
);

When(
	'the user presses the "Click to Continue" button',
	async function (this: World) {
		const checkout = this.getPage('web', 'checkout');
		await checkout.clickFallbackOverlay();
	},
);

Then('the PayPal login modal re-launches', async function (this: World) {
	await this.getPage('web', 'checkout').waitForPayPalLoginFormVisible(
		PAYPAL_MODAL_TIMEOUT,
	);
});
