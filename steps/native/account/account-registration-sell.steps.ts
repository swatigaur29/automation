/**
 * @see {@link features/native/account/account-registration-sell.feature}
 */

import { Given } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const ACCOUNT_REGISTRATION_SELL_CONTEXT =
	'Native account registration sell steps';
const ELEMENT_TIMEOUT_MS = 5_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, ACCOUNT_REGISTRATION_SELL_CONTEXT);
}

Given('the user is on the Sell tab', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').sellTab();
	await this.getPage('native', 'account').waitForTicketCardElement(
		'Sell',
		ELEMENT_TIMEOUT_MS,
	);
});
