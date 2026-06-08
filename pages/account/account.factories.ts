import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	ACCOUNT_SELECTORS_NATIVE_ANDROID,
	ACCOUNT_SELECTORS_NATIVE_IOS,
	ACCOUNT_SELECTORS_WEB,
} from '#selectors/account.selectors';
import {
	CHECKOUT_SELECTORS_NATIVE_ANDROID,
	CHECKOUT_SELECTORS_NATIVE_IOS,
} from '#selectors/checkout.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { AccountPage } from './account.page';

/** Native account page: account screen from account selectors, payment keys from checkout selectors. */
export function createNativeAccountPage(adapter: DriverAdapter): AccountPage {
	const accountSelectors = getNativeSelectors(
		ACCOUNT_SELECTORS_NATIVE_ANDROID,
		ACCOUNT_SELECTORS_NATIVE_IOS,
		'account page',
	);
	const checkoutSelectors = getNativeSelectors(
		CHECKOUT_SELECTORS_NATIVE_ANDROID,
		CHECKOUT_SELECTORS_NATIVE_IOS,
		'account page',
	);
	return new AccountPage(adapter, {
		...accountSelectors,
		addCreditOrDebitCardOption: checkoutSelectors.addCreditOrDebitCardOption,
		paymentMethodList: checkoutSelectors.paymentMethodList,
		paymentMethodsSection: checkoutSelectors.paymentMethodsSection,
	});
}

export function createWebAccountPage(adapter: DriverAdapter): AccountPage {
	return new AccountPage(adapter, ACCOUNT_SELECTORS_WEB);
}
