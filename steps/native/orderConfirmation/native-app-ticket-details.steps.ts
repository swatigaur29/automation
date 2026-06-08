/**
 * @see {@link features/native/orderConfirmation/native-app-ticket-details.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_TICKET_DETAILS_CONTEXT = 'Native ticket details steps';
const ELEMENT_TIMEOUT_MS = 5_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, NATIVE_TICKET_DETAILS_CONTEXT);
}

function accountPage(world: World) {
	return world.getPage('native', 'account');
}

Given(
	/^(Upcoming|Past|upcoming|past) events exist for the user with (ORDER CONFIRMED|ORDER COMPLETED|ORDER PENDING|ORDER CANCELLED) status$/,
	function (this: World, _tabName: string, _orderStatus: string) {
		ensureNative(this);
	},
);

Given('the order includes a confirmation number', function (this: World) {
	ensureNative(this);
});

Given(
	'upcoming app delivery ticket exist for the user',
	function (this: World) {
		ensureNative(this);
	},
);

Given('the user receives the app delivery ticket', function (this: World) {
	ensureNative(this);
});

Given(
	/^the user completes checkout with a delivered ticket$/,
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	'the user completes checkout with a print required ticket using {string}',
	function (this: World, _emailAddress: string) {
		ensureNative(this);
	},
);

Given(
	'the user completes checkout with a shipping required ticket',
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	/^(upcoming|past) events exist for the user with (seat attribute|seat disclosure) "([^"]+)"$/,
	function (
		this: World,
		_tabName: string,
		_detailKind: string,
		_detailLabel: string,
	) {
		ensureNative(this);
	},
);

Given(
	/^the ticket delivery is in progress with (transfer initiated|transfer pending acceptance|barcode generation in progress)$/,
	function (this: World, _deliveryStage: string) {
		ensureNative(this);
	},
);

Given(
	/^(upcoming|past) events exist for the user with a (TicketMaster|AXS|MLB|SeatGeek) ticket$/,
	function (this: World, _tabName: string, _ticketSource: string) {
		ensureNative(this);
	},
);

Given(
	/^upcoming events exist for the user with an? (standard mobile|PDF|wallet|MLB Ballpark|Ticketmaster SecureEntry|delivered) ticket$/,
	function (this: World, _ticketType: string) {
		ensureNative(this);
	},
);

Given('the ticket delivery is complete', function (this: World) {
	ensureNative(this);
});

Given(
	'the user owns a ticket shared with another recipient',
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	"the recipient hasn't accepted the shared ticket",
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	"upcoming events exist for the user with a ticket that isn't ready",
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	'the user attempts to open a ticket owned by a different account',
	function (this: World) {
		ensureNative(this);
	},
);

Given('the ticket access attempt fails temporarily', function (this: World) {
	ensureNative(this);
});

When(
	'the user opens the app delivery ticket card',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).clickFirstTicketCard();
	},
);

When('the user opens the ticket card', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').ticketsTab();
	await accountPage(this).waitForMyTicketsPage(ELEMENT_TIMEOUT_MS);
	await accountPage(this).clickFirstTicketCard();
});

When(
	'the user chooses the {string} action',
	async function (this: World, actionName: string) {
		ensureNative(this);
		await accountPage(this).clickTicketCardElement(actionName);
	},
);

When(
	'the user chooses the shared ticket management action',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).clickTicketCardElement('Manage Shared Ticket');
	},
);

When(
	'the user chooses the reclaim ticket action',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).clickTicketCardElement('Reclaim Ticket');
	},
);

When('the user opens the ticket access link', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').ticketsTab();
});

When(
	'the user swipes down on the Order Confirmation page',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).swipeDownOnOrderConfirmation();
	},
);

Then(
	'the user sees the {string} status',
	async function (this: World, orderStatus: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			orderStatus,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the {string} element',
	async function (this: World, elementName: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			elementName,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	"the user doesn't see the {string} element",
	async function (this: World, elementName: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElementHidden(
			elementName,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the {string} title at the top',
	async function (this: World, title: string) {
		ensureNative(this);
		await accountPage(this).waitForTitle(title, ELEMENT_TIMEOUT_MS);
	},
);

Then(
	'the user sees print required instructions sent to {string}',
	async function (this: World, emailAddress: string) {
		ensureNative(this);
		await accountPage(this).waitForTitle(emailAddress, ELEMENT_TIMEOUT_MS);
	},
);

Then(
	'the user sees the {string} message:',
	async function (this: World, _messageName: string, message: string) {
		ensureNative(this);
		await accountPage(this).waitForTitle(message, ELEMENT_TIMEOUT_MS);
	},
);

Then('the user sees the {string}', async function (this: World, text: string) {
	ensureNative(this);
	await accountPage(this).waitForTitle(text, ELEMENT_TIMEOUT_MS);
});

Then(
	'the user sees the {string} delivery status message',
	async function (this: World, message: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			message,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the user sees the (standard mobile ticket|PDF ticket viewer|wallet ticket handoff|MLB Ballpark ticket handoff|Ticketmaster SecureEntry handoff|ticket barcode|ticket seat information|ticket transfer instructions|wallet ticket provider name|MLB Ballpark provider name|Ticketmaster provider name|ticket returned to the order|ticket unavailable message|unauthorized ticket access message|ticket access error message|retry ticket access action) within (\d+) ms$/,
	async function (
		this: World,
		elementName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(elementName, timeoutMs);
	},
);

Then(
	"the ticket access remains under the user's account within {int} ms",
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await accountPage(this).waitForMyTicketsPage(timeoutMs);
	},
);

Then(
	'the user remains on the Order Confirmation page within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await accountPage(this).waitForOrderConfirmationPage(timeoutMs);
	},
);

Then(
	"the user doesn't view the ticket barcode within {int} ms",
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElementHidden(
			'ticket barcode',
			timeoutMs,
		);
	},
);

Then(
	/^the user sees the (TicketMaster|AXS|MLB|SeatGeek)-specific delivery instructions$/,
	async function (this: World, ticketSource: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			ticketSource,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the user sees the (TicketMaster|AXS|MLB|SeatGeek)-specific order completed message$/,
	async function (this: World, ticketSource: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			ticketSource,
			ELEMENT_TIMEOUT_MS,
		);
	},
);
