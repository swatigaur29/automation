import { Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const DEFAULT_CARD_TIMEOUT_MS = 10_000;

function checkout(world: World) {
	return world.getPage(world.platform, 'checkout');
}

Then(
	/^the user sees the (delivery progress|view tickets|receipt|help|venue) card$/,
	async function (this: World, cardName: string): Promise<void> {
		ensureNative.call(this, 'Native order confirmation card steps');
		await checkout(this).verifyOrderConfirmationCardVisible(
			cardName,
			DEFAULT_CARD_TIMEOUT_MS,
		);
	},
);

Then(
	/^the user doesn't see the (view tickets|add more tickets|sell tickets) card$/,
	async function (this: World, cardName: string): Promise<void> {
		ensureNative.call(this, 'Native order confirmation card steps');
		await checkout(this).verifyOrderConfirmationCardHidden(
			cardName,
			DEFAULT_CARD_TIMEOUT_MS,
		);
	},
);

When(
	/^the user chooses the (delivery progress|view tickets|venue) card$/,
	async function (this: World, cardName: string): Promise<void> {
		ensureNative.call(this, 'Native order confirmation card steps');
		await checkout(this).pressOrderConfirmationCard(cardName);
	},
);

Then(
	'the user sees the ticket delivery progress details',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native order confirmation card steps');
		await checkout(this).verifyOrderConfirmationTextVisible(
			'Ticket Delivery',
			DEFAULT_CARD_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the ticket access screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native order confirmation card steps');
		await checkout(this).verifyOrderConfirmationTextVisible(
			'My Tickets',
			DEFAULT_CARD_TIMEOUT_MS,
		);
	},
);

Then(
	'the venue detail screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native order confirmation card steps');
		await checkout(this).verifyOrderConfirmationTextVisible(
			'Upcoming Events',
			timeoutMs,
		);
	},
);

Then(
	'the user sees upcoming events for the venue',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native order confirmation card steps');
		await checkout(this).verifyOrderConfirmationTextVisible(
			'Buy Tickets',
			DEFAULT_CARD_TIMEOUT_MS,
		);
	},
);
