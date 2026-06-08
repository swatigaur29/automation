import { Given, Then } from '@cucumber/cucumber';
import { ensureNativeDevice } from '#support/native.utils';
import type { World } from '#support/world';

const CHECKOUT_WAIT_MS = 15_000;

function checkout(world: World) {
	return world.getPage('native', 'checkout');
}

Given(
	'the native Apple Pay checkout user is {word}',
	async function (this: World, authState: string): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', 'Native Apple Pay checkout steps');

		switch (authState) {
			case 'authenticated': {
				await this.getPage('native', 'home').profileTab();
				await this.getPage('native', 'auth').loginButton();
				await this.getPage('native', 'auth').loginAsNewUser('qa@example.com');
				await this.getPage('native', 'home').buyTab();
				return;
			}
			case 'unauthenticated': {
				await this.getPage('native', 'home').buyTab();
				return;
			}
			default:
				throw new Error(
					`Unknown native checkout auth_state: ${authState}. Use authenticated or unauthenticated.`,
				);
		}
	},
);

Given(
	'the native user is on an Apple Pay enabled iOS device',
	function (this: World): void {
		ensureNativeDevice.call(this, 'iOS', 'Native Apple Pay checkout steps');
	},
);

Then(
	'the native user sees the Payment Method modal within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', 'Native Apple Pay checkout steps');
		await checkout(this).waitForPaymentMethodModal(timeoutMs);
	},
);

Then(
	'the native user sees the Apple Pay payment option within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', 'Native Apple Pay checkout steps');
		await checkout(this).waitForApplePayOption(timeoutMs);
	},
);

Then(
	'the native user sees the Apple Pay payment option selected by default',
	async function (this: World): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', 'Native Apple Pay checkout steps');
		await checkout(this).verifyPaymentMethodSelectedByName(
			'Apple Pay',
			CHECKOUT_WAIT_MS,
		);
	},
);

Then(
	'the native checkout submit button text is {string}',
	async function (this: World, expectedText: string): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', 'Native Apple Pay checkout steps');
		await checkout(this).verifyCheckoutSubmitButtonText(
			expectedText,
			CHECKOUT_WAIT_MS,
		);
	},
);
