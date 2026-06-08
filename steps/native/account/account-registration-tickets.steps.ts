/**
 * @see {@link features/native/account/account-registration-tickets.feature}
 */

import { Given } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const ACCOUNT_REGISTRATION_TICKETS_CONTEXT =
	'Native account registration tickets steps';
const ELEMENT_TIMEOUT_MS = 5_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, ACCOUNT_REGISTRATION_TICKETS_CONTEXT);
}

Given('the user is on the Tickets tab', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').ticketsTab();
	await this.getPage('native', 'account').waitForMyTicketsPage(
		ELEMENT_TIMEOUT_MS,
	);
});
