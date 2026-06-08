/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */

import { Then, When } from '@cucumber/cucumber';
import { parseDocStringToArray } from '#support/gherkin.utils';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native checkout ticket type billing';

function checkout(world: World) {
	return world.getPage('native', 'checkout');
}

Then(
	'the native user sees the billing address page within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForBillingAddressFieldsVisibility(
			['street_address'],
			timeoutMs,
		);
	},
);

Then(
	'the native user sees checkout copy matching:',
	async function (this: World, docString: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(
			parseDocStringToArray(docString).join(' '),
		);
	},
);

Then(
	'the native user provides the billing name {string}',
	async function (this: World, billingName: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).fillContactDetails([['Name', billingName]]);
	},
);

Then(
	'the native user provides the billing address {string}',
	async function (this: World, billingAddress: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).fillContactDetails([['Address', billingAddress]]);
	},
);

Then(
	'the native user submits billing verification',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).pressCheckoutButton('Submit');
	},
);

When(
	/^the native user submits billing verification with missing (.+)$/,
	async function (this: World, _billingDetail: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).pressCheckoutButton('Submit');
	},
);

Then(
	'the native user remains on billing verification',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).waitForBillingAddressFieldsVisibility([
			'street_address',
		]);
	},
);
