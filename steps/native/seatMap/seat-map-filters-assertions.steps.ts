/**
 * @see {@link features/native/seatMap/seat-map-filters.feature}
 */

import { Then } from '@cucumber/cucumber';
import type { ActionResult } from '#pages/event/event.page';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native seat map filter assertions';

function assertSuccess(result: ActionResult): void {
	if (!result.success)
		throw new Error(result.error ?? 'Native seat map filter step failed');
}

function eventPage(world: World) {
	return world.getPage('native', 'event');
}

Then(
	'the native seat map shows pins only for sections with {int} seats together within {int} ms',
	async function (this: World, quantity: number, timeoutMs: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).verifyNativeTicketQuantity(quantity));
		assertSuccess(await eventPage(this).waitForSeatPins(timeoutMs));
	},
);

Then(
	'the native ticket drawer shows only tickets where {int} seats are together within {int} ms',
	async function (this: World, quantity: number, timeoutMs: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).verifyNativeTicketQuantity(quantity));
		assertSuccess(await eventPage(this).waitForTicketDrawer(timeoutMs));
	},
);

Then(
	'the native ticket drawer reflects the quantity filter for {string} seats within {int} ms',
	async function (this: World, quantity: string, timeoutMs: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).verifyNativeTicketQuantity(
				Number(quantity),
				timeoutMs,
			),
		);
	},
);

Then(
	'the native seat map shows all listings with default ticket quantity of {int} within {int} ms',
	async function (this: World, quantity: number, timeoutMs: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).verifyNativeTicketQuantity(quantity));
		assertSuccess(await eventPage(this).waitForSeatPins(timeoutMs));
	},
);

Then(
	'the native ticket drawer shows tickets with quantity {int} within {int} ms',
	async function (this: World, quantity: number, timeoutMs: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).verifyNativeTicketQuantity(quantity, timeoutMs),
		);
		assertSuccess(await eventPage(this).waitForTicketDrawer(timeoutMs));
	},
);
