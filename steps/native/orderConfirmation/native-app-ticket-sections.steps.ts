/**
 * @see {@link features/native/orderConfirmation/native-app-ticket-sections.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_TICKET_SECTIONS_CONTEXT = 'Native ticket sections steps';
const ELEMENT_TIMEOUT_MS = 5_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, NATIVE_TICKET_SECTIONS_CONTEXT);
}

function accountPage(world: World) {
	return world.getPage('native', 'account');
}

Given(
	/^the event (is|isn't) RSVP-eligible$/,
	function (this: World, _eligibility: string) {
		ensureNative(this);
	},
);

Given(
	/^the event (is|isn't) a metro-based event$/,
	function (this: World, _eligibility: string) {
		ensureNative(this);
	},
);

Given(
	/^the event performer (is|isn't) eligible for parking passes$/,
	function (this: World, _eligibility: string) {
		ensureNative(this);
	},
);

Given(
	/^the event (is|isn't) eligible for the "([^"]+)" section$/,
	function (this: World, _eligibility: string, _sectionName: string) {
		ensureNative(this);
	},
);

Given(
	/^the event performer (is|isn't) eligible for ticket resale$/,
	function (this: World, _eligibility: string) {
		ensureNative(this);
	},
);

Given('the user lists the ticket as <resale_status>', function (this: World) {
	ensureNative(this);
});

Given("the user doesn't list the ticket for resale", function (this: World) {
	ensureNative(this);
});

Then(
	'the user sees the {string} button',
	async function (this: World, buttonName: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			buttonName,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	"the user doesn't see the {string} button",
	async function (this: World, buttonName: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElementHidden(
			buttonName,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user chooses the {string} button',
	async function (this: World, buttonName: string) {
		ensureNative(this);
		await accountPage(this).clickTicketCardElement(buttonName);
	},
);

When(
	'the user chooses the share button in the {string} section',
	async function (this: World, sectionName: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			sectionName,
			ELEMENT_TIMEOUT_MS,
		);
		await accountPage(this).clickTicketCardElement('Share');
	},
);

When(
	'the user sees the unique referral name shown as a clickable element',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			'Referral',
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user chooses the unique referral name button',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).clickTicketCardElement('Referral');
	},
);

When(
	'the user chooses the {string} button in the {string} section',
	async function (this: World, buttonName: string, sectionName: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			sectionName,
			ELEMENT_TIMEOUT_MS,
		);
		await accountPage(this).clickTicketCardElement(buttonName);
	},
);

When(
	'the user chooses the action button in the {string} section',
	async function (this: World, sectionName: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			sectionName,
			ELEMENT_TIMEOUT_MS,
		);
		await accountPage(this).clickTicketCardElement(sectionName);
	},
);

Then('the RSVP management screen appears', async function (this: World) {
	ensureNative(this);
	await accountPage(this).waitForTitle('RSVP', ELEMENT_TIMEOUT_MS);
});

Then(
	'the referral page header appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTitle('Referral', timeoutMs);
	},
);

Then(
	'the referral code element appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement('Code', timeoutMs);
	},
);

Then(
	'the event title appears on the event details screen within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		const result = await this.getPage('native', 'event').verifyEventTitleWithin(
			timeoutMs,
		);
		if (!result.success) {
			throw new Error(result.error ?? 'Event title did not appear.');
		}
	},
);

Then(
	'the user sees the {string} button on the event details screen within {int} ms',
	async function (this: World, buttonName: string, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(buttonName, timeoutMs);
	},
);

Then(
	'the parking PASS event screen appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTitle('Parking', timeoutMs);
	},
);

Then(
	'the user arrives at the related event or promotion detail screen',
	async function (this: World) {
		ensureNative(this);
		await accountPage(this).waitForTitle('Tickets', ELEMENT_TIMEOUT_MS);
	},
);

Then(
	'the ticket resale screen appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTitle('Sell', timeoutMs);
	},
);

Then(
	'the ticket listing form appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement('Price', timeoutMs);
	},
);

Then('the user sees the Help Center screen', async function (this: World) {
	ensureNative(this);
	await accountPage(this).waitForHelpCenterPage(ELEMENT_TIMEOUT_MS);
});
