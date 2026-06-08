/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */

import { Then } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native checkout ticket type summary';

type TicketTypesWorld = World & {
	ticketTypesCartSummaryExpected?: {
		date: string[];
		seats: string[];
		time: string[];
	};
};

Then(
	'the native checkout ticket summary matches the cart event date',
	async function (this: TicketTypesWorld): Promise<void> {
		await verifyExpectedSummaryTokens.call(this, 'date');
	},
);

Then(
	'the native checkout ticket summary matches the cart event time',
	async function (this: TicketTypesWorld): Promise<void> {
		await verifyExpectedSummaryTokens.call(this, 'time');
	},
);

Then(
	'the native checkout ticket summary matches the cart seats',
	async function (this: TicketTypesWorld): Promise<void> {
		await verifyExpectedSummaryTokens.call(this, 'seats');
	},
);

async function verifyExpectedSummaryTokens(
	this: TicketTypesWorld,
	field: keyof NonNullable<TicketTypesWorld['ticketTypesCartSummaryExpected']>,
): Promise<void> {
	ensureNative.call(this, CONTEXT);
	const tokens = this.ticketTypesCartSummaryExpected?.[field] ?? [];
	if (!tokens.length) {
		throw new Error(`Native checkout cart summary ${field} was not captured`);
	}
	for (const token of tokens) {
		await this.getPage('native', 'checkout').verifyCheckoutCartSummaryIncludes(
			token,
		);
	}
}
