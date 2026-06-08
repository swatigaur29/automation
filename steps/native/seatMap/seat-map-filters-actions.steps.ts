/**
 * @see {@link features/native/seatMap/seat-map-filters.feature}
 */

import { When } from '@cucumber/cucumber';
import { createNativeEventPage } from '#pages/event/event.factories';
import type { ActionResult } from '#pages/event/event.page';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native seat map filter actions';
const EVENT_WAIT_MS = 20_000;

function assertSuccess(result: ActionResult): void {
	if (!result.success)
		throw new Error(result.error ?? 'Native seat map filter step failed');
}

function eventPage(world: World) {
	return world.getPage('native', 'event');
}

function ensureNativeEventPage(world: World): void {
	world.setPage('native', 'event', createNativeEventPage(world.adapter));
}

When(
	'the native user presses on the Quantity filter',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).activateSeatQuantityButton());
	},
);

When(
	'the native Quantity filter modal is visible',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).verifyTicketQuantityPanel());
	},
);

When(
	'the native user chooses {string} tickets',
	async function (this: World, quantity: string) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).chooseNativeTicketQuantity(Number(quantity)),
		);
	},
);

When(
	'the native user presses on the back button to return to the event list',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).pressBack());
	},
);

When('the native user chooses another event', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	ensureNativeEventPage(this);
	assertSuccess(await this.getPage('native', 'home').selectPopularEvent(2));
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});
