/**
 * @see {@link features/native/seatMap/seat-map-filters.feature}
 */

import { Given } from '@cucumber/cucumber';
import type { ActionResult } from '#pages/event/event.page';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native seat map filter context';
const EVENT_WAIT_MS = 20_000;

function assertSuccess(result: ActionResult): void {
	if (!result.success)
		throw new Error(result.error ?? 'Native seat map filter step failed');
}

function eventPage(world: World) {
	return world.getPage('native', 'event');
}

Given(
	'the native user sees the seat map with ticket pins',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
	},
);

Given(
	'the native user sees the ticket drawer in peeking state',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
	},
);

Given(
	'the native seat map shows all available ticket pins',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
	},
);

Given(
	'the native user views an event with ticket quantity filter set to {int}',
	async function (this: World, quantity: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).activateSeatQuantityButton());
		assertSuccess(await eventPage(this).verifyTicketQuantityPanel());
		assertSuccess(await eventPage(this).chooseNativeTicketQuantity(quantity));
	},
);

Given(
	'the native seat map shows tickets available for quantity {int}',
	async function (this: World, quantity: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).verifyNativeTicketQuantity(quantity));
		assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
	},
);

Given(
	'another native event exists that lacks listings available for quantity {int}',
	async function (this: World, quantity: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).verifyNativeTicketQuantity(quantity));
	},
);
