/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */

import { Then } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

type TicketTypesDeliveryWorld = World & {
	ticketTypesAuthenticatedEmail?: string;
};

const CONTEXT = 'Native checkout ticket type delivery';
const DELIVERED_TICKETS_COPY = 'Your tickets are ready in the the app app.';
const IN_APP_ACCESS_COPY = 'the app app';
const MAIL_DELIVERY_COPY = 'We will deliver your tickets before the event.';
const PENDING_DELIVERY_COPY =
	"Your tickets aren't ready yet. We'll notify you when they're available.";

function checkout(world: World) {
	return world.getPage('native', 'checkout');
}

Then(
	'the native checkout ticket summary shows the {string} tag',
	async function (this: World, tagName: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyTicketTypeTag(tagName);
	},
);

Then(
	'the native checkout delivery instructions mention {string}',
	async function (this: World, expectedText: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(expectedText);
	},
);

Then(
	'the native checkout delivery instructions match:',
	async function (this: World, expectedText: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(expectedText);
	},
);

Then(
	'the native checkout delivery instructions mention the authenticated email',
	async function (this: TicketTypesDeliveryWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (!this.ticketTypesAuthenticatedEmail) {
			throw new Error(
				'Native ticket type authenticated email was not captured',
			);
		}
		await checkout(this).verifyVisibleText(this.ticketTypesAuthenticatedEmail);
	},
);

Then(
	'the native checkout delivery instructions mention mail delivery before the event',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(MAIL_DELIVERY_COPY);
	},
);

Then(
	'the native checkout ticket summary shows the delivery pending state',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(PENDING_DELIVERY_COPY);
	},
);

Then(
	'the native checkout delivery instructions explain ticket delivery timing',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(PENDING_DELIVERY_COPY);
	},
);

Then(
	'the native checkout ticket summary shows delivered tickets',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(DELIVERED_TICKETS_COPY);
	},
);

Then(
	'the native checkout delivery instructions explain in-app ticket access',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyVisibleText(IN_APP_ACCESS_COPY);
	},
);
