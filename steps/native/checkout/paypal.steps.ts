import { Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CHECKOUT_WAIT_MS = 15_000;

function checkout(world: World) {
	return world.getPage(world.platform, 'checkout');
}

When(
	'the native user chooses the PayPal payment option',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native PayPal checkout steps');
		await checkout(this).selectPaymentMethodByName('PayPal', CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native user sees the PayPal checkout CTA text {string} within {int} ms',
	async function (
		this: World,
		expectedText: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native PayPal checkout steps');
		await checkout(this).verifyPlaceOrderButtonText(expectedText, timeoutMs);
	},
);
