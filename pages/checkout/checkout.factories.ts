import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	CHECKOUT_SELECTORS_NATIVE_ANDROID,
	CHECKOUT_SELECTORS_NATIVE_IOS,
	CHECKOUT_SELECTORS_WEB,
} from '#selectors/checkout.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { CheckoutPage } from './checkout.page';

export function createWebCheckoutPage(adapter: DriverAdapter): CheckoutPage {
	return new CheckoutPage(adapter, CHECKOUT_SELECTORS_WEB, false);
}

export function createNativeCheckoutPage(adapter: DriverAdapter): CheckoutPage {
	const selectors = getNativeSelectors(
		CHECKOUT_SELECTORS_NATIVE_ANDROID,
		CHECKOUT_SELECTORS_NATIVE_IOS,
		'checkout page',
	);
	return new CheckoutPage(adapter, selectors, true);
}
