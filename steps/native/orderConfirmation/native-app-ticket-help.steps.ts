/**
 * @see {@link features/native/orderConfirmation/native-app-ticket-help.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_TICKET_HELP_CONTEXT = 'Native ticket help steps';
const ELEMENT_TIMEOUT_MS = 5_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, NATIVE_TICKET_HELP_CONTEXT);
}

function accountPage(world: World) {
	return world.getPage('native', 'account');
}

async function openFaqScreen(world: World): Promise<void> {
	await accountPage(world).clickFirstTicketCardUnder('Upcoming Events');
	await accountPage(world).waitForOrderConfirmationPage(ELEMENT_TIMEOUT_MS);
	await accountPage(world).clickTicketCardElement('Contact Us');
	await accountPage(world).clickTicketCardElement('FAQ');
	await accountPage(world).waitForTicketCardElement('FAQ', ELEMENT_TIMEOUT_MS);
}

When(
	'the user opens the first upcoming ticket card',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).clickFirstTicketCardUnder('Upcoming Events');
	},
);

Then('the FAQ screen appears', async function (this: World) {
	ensureNative(this);
	await accountPage(this).waitForTicketCardElement('FAQ', ELEMENT_TIMEOUT_MS);
});

Then(
	'the user sees at least {int} FAQ entries',
	async function (this: World, minimumEntries: number) {
		ensureNative(this);
		await accountPage(this).waitForFaqEntryCount(
			minimumEntries,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Given('the user is on the FAQ screen', async function (this: World) {
	ensureNative(this);
	await openFaqScreen(this);
});

When(
	'the user searches FAQ for {string}',
	async function (this: World, searchQuery: string) {
		ensureNative(this);
		await accountPage(this).fillFaqSearch(searchQuery);
	},
);

Then(
	'the user sees the tickets related FAQ entries',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			'tickets',
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then('the user sees the DOT bot screen', async function (this: World) {
	ensureNative(this);
	await accountPage(this).waitForTicketCardElement('DOT', ELEMENT_TIMEOUT_MS);
});

Then('the user sees the question input field', async function (this: World) {
	ensureNative(this);
	await accountPage(this).waitForQuestionInput(ELEMENT_TIMEOUT_MS);
});
