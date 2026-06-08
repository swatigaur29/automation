/**
 * @see {@link features/native/orderConfirmation/native-app-ticket-sharing.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_TICKET_SHARING_CONTEXT = 'Native ticket sharing steps';
const ELEMENT_TIMEOUT_MS = 5_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, NATIVE_TICKET_SHARING_CONTEXT);
}

function accountPage(world: World) {
	return world.getPage('native', 'account');
}

function contactField(contactType: string): string {
	return contactType === 'phone number' ? 'Phone' : 'Email';
}

Then('the user sees the ticket sharing screen', async function (this: World) {
	ensureNative(this);
	await accountPage(this).waitForTicketCardElement('Share', ELEMENT_TIMEOUT_MS);
});

Then(
	/^the user enters (a valid|an invalid) (email|phone number) "([^"]+)"$/,
	async function (
		this: World,
		_validity: string,
		contactType: string,
		contactValue: string,
	) {
		ensureNative(this);
		await accountPage(this).fillTicketCardElement(
			contactField(contactType),
			contactValue,
		);
	},
);

Then('the user closes the ticket sharing screen', async function (this: World) {
	ensureNative(this);
	await accountPage(this).clickTicketCardElement('Close');
});

Then(
	'the user sees the {string} prompt',
	async function (this: World, promptText: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			promptText,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees {string} with a circle verification mark',
	async function (this: World, sharedState: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			sharedState,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the {string} button remains disabled',
	async function (this: World, buttonName: string) {
		ensureNative(this);
		await accountPage(this).assertTicketCardElementDisabled(buttonName);
	},
);

Given('another user shares a ticket with the user', function (this: World) {
	ensureNative(this);
});

Given('the user purchased the mobile delivery ticket', function (this: World) {
	ensureNative(this);
});

Given('the user receives the ticket', function (this: World) {
	ensureNative(this);
});

Given(
	/^the ticket configuration (enables|disables) "External Transfer Sharing"$/,
	function (this: World, _state: string) {
		ensureNative(this);
	},
);

Given(
	'at least one ticket in the order remains unshared',
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	/^the user owns a (Ticketmaster|Major League Baseball|SeatGeek) ticket$/,
	function (this: World, _provider: string) {
		ensureNative(this);
	},
);

Given(
	'the ticket configuration restricts in-app ticket sharing',
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	"another user owns a ticket and doesn't share it with the user",
	function (this: World) {
		ensureNative(this);
	},
);

Given('the ticket sharing request fails', function (this: World) {
	ensureNative(this);
});

When(
	'the user is on the Order Confirmation page',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).waitForOrderConfirmationPage(ELEMENT_TIMEOUT_MS);
	},
);

When(
	"the user enters the receiver's email address",
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).fillTicketCardElement(
			'Email',
			'sgaur.contractor+1@example.com',
		);
	},
);

When('the user attempts to access the ticket', function (this: World) {
	ensureNative(this);
});

When(
	'the user presses the back control from ticket sharing',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).clickTicketCardElement('Back');
	},
);

Then(
	'the user returns to My Tickets from Order Confirmation',
	async function (this: World) {
		ensureNative(this);
		await this.getPage('native', 'home').ticketsTab();
		await accountPage(this).waitForMyTicketsPage(ELEMENT_TIMEOUT_MS);
	},
);

Then(
	/^the user sees the (Ticketmaster|Major League Baseball|SeatGeek) ticket access instructions$/,
	async function (this: World, provider: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			provider,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the {string} modal with the message:',
	async function (this: World, modalTitle: string, message: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			modalTitle,
			ELEMENT_TIMEOUT_MS,
		);
		await accountPage(this).waitForTicketCardElement(
			message,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	"the ticket doesn't appear on the My Tickets page",
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElementHidden(
			'Unshared',
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then("the user doesn't view the ticket details", async function (this: World) {
	ensureNative(this);
	await accountPage(this).waitForTicketCardElementHidden(
		'Order Confirmation',
		ELEMENT_TIMEOUT_MS,
	);
});
