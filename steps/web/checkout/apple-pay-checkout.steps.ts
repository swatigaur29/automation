/**
 * @see {@link features/web/checkout/apple-pay-checkout.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';

Given(
	'the checkout page includes the Apple Pay option as an available payment method',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').waitForApplePayOption();
	},
);

Given(
	'the web checkout page is ready',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').waitForPageLoad();
	},
);

Then(
	'the user sees the Apple Pay option within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'checkout').waitForApplePayOption(timeoutMs);
	},
);

When(
	'the user chooses the Apple Pay option',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').chooseApplePayOption();
	},
);

When(
	'the user scrolls down the checkout page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').scrollDownPage();
	},
);

Then(
	'the user sees the "Place Order" button text changes to "Buy with Apple Pay"',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyPlaceOrderButtonText(
			'Buy with Apple Pay',
		);
	},
);

Then(
	'the user sees the "Buy with Apple Pay" button remain sticky',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyButtonIsSticky(
			'Buy with Apple Pay',
		);
	},
);
