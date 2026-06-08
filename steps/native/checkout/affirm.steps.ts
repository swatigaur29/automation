import { When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_AFFIRM_CONTEXT = 'Native Affirm checkout steps';

function checkout(world: World) {
	return world.getPage(world.platform, 'checkout');
}

When(
	'the native user chooses Affirm as the payment option',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_AFFIRM_CONTEXT);
		await checkout(this).chooseAffirmPaymentOption();
	},
);
