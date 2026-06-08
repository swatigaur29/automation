import { Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const GOOGLE_PAY_CONTEXT = 'Native Google Pay checkout steps';

function checkout(world: World) {
	return world.getPage(world.platform, 'checkout');
}

Then(
	'the native user sees the Payment Method modal within {int} milliseconds',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, GOOGLE_PAY_CONTEXT);
		await checkout(this).waitForPaymentMethodModal(timeoutMs);
	},
);

Then(
	'the native user sees Google Pay in the payment method list within {int} milliseconds',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, GOOGLE_PAY_CONTEXT);
		await checkout(this).waitForGooglePayOption(timeoutMs);
	},
);

Then(
	"the native user doesn't see Google Pay in the payment method list within {int} milliseconds",
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, GOOGLE_PAY_CONTEXT);
		await checkout(this).waitForGooglePayOptionHidden(timeoutMs);
	},
);

When(
	'the native user chooses the Google Pay payment option',
	async function (this: World): Promise<void> {
		ensureNative.call(this, GOOGLE_PAY_CONTEXT);
		await checkout(this).chooseGooglePayOption();
	},
);
