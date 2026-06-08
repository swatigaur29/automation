/**
 * @see {@link features/native/orderConfirmation/native-app-ticket-list.feature}
 */

import type { DataTable } from '@cucumber/cucumber';
import { Given, Then, When } from '@cucumber/cucumber';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_TICKET_LIST_CONTEXT = 'Native ticket list steps';
const ELEMENT_TIMEOUT_MS = 5_000;
const AUTH_STATE_PROBE_TIMEOUT_MS = 1_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, NATIVE_TICKET_LIST_CONTEXT);
}

Given('the user is on the "Account" screen', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').profileTab();
	await this.getPage('native', 'account').waitForAccountScreen(
		ELEMENT_TIMEOUT_MS,
	);
});

When(
	'the user chooses the {string} icon from the bottom navigation',
	async function (this: World, iconName: string) {
		ensureNative(this);
		switch (iconName) {
			case 'Account':
			case 'Profile': {
				await this.getPage('native', 'home').profileTab();
				return;
			}
			case 'Discover': {
				await this.getPage('native', 'home').buyTab();
				return;
			}
			case 'Tickets': {
				await this.getPage('native', 'home').ticketsTab();
				return;
			}
			default:
				throw new Error(
					`Unsupported native bottom navigation icon: ${iconName}`,
				);
		}
	},
);

Then(
	'the My Tickets page appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await this.getPage('native', 'account').waitForMyTicketsPage(timeoutMs);
	},
);

When('the user opens the My Tickets page', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').ticketsTab();
	await this.getPage('native', 'account').waitForMyTicketsPage(
		ELEMENT_TIMEOUT_MS,
	);
});

Given('no tickets are available for the user', function (this: World) {
	ensureNative(this);
});

Given('the user starts signed out', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').profileTab();
	if (
		await this.getPage('native', 'account').isTicketCardElementVisible(
			'Log In',
			AUTH_STATE_PROBE_TIMEOUT_MS,
		)
	) {
		return;
	}
	if (
		await this.getPage('native', 'account').isTicketCardElementVisible(
			'Sign out',
			AUTH_STATE_PROBE_TIMEOUT_MS,
		)
	) {
		await this.getPage('native', 'account').clickTicketCardElement('Sign out');
		await this.getPage('native', 'account').waitForTicketCardElement(
			'Log In',
			ELEMENT_TIMEOUT_MS,
		);
		return;
	}
	throw new Error(
		'Could not determine native auth state before signed-out Tickets guard.',
	);
});

Given('the user sees no tickets are available', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'account').waitForEmptyStateMessage(
		'Easily access your tickets here for upcoming shows.',
		ELEMENT_TIMEOUT_MS,
	);
});

Then(
	'the user sees the empty state message',
	async function (this: World, message: string) {
		ensureNative(this);
		await this.getPage('native', 'account').waitForEmptyStateMessage(
			message,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user scrolls to the {string} section',
	async function (this: World, tabName: string) {
		ensureNative(this);
		await this.getPage('native', 'account').clickTab(tabName);
	},
);

Then(
	'the user sees the following on each ticket card:',
	async function (this: World, dataTable: DataTable) {
		ensureNative(this);
		for (const row of dataTable.hashes() as Array<{ element: string }>) {
			await this.getPage('native', 'account').waitForTicketCardElement(
				row.element,
				ELEMENT_TIMEOUT_MS,
			);
		}
	},
);

Then(
	'the user sees the following on each shared ticket card:',
	async function (this: World, dataTable: DataTable) {
		ensureNative(this);
		for (const row of dataTable.hashes() as Array<{ element: string }>) {
			await this.getPage('native', 'account').waitForTicketCardElement(
				row.element,
				ELEMENT_TIMEOUT_MS,
			);
		}
	},
);

When(
	'the user opens the first ticket card under {string}',
	async function (this: World, sectionName: string) {
		ensureNative(this);
		await this.getPage('native', 'account').clickFirstTicketCardUnder(
			sectionName,
		);
	},
);

Then(
	'the Order Confirmation page appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await this.getPage('native', 'account').waitForOrderConfirmationPage(
			timeoutMs,
		);
	},
);

Then('the user sees:', async function (this: World, dataTable: DataTable) {
	ensureNative(this);
	for (const row of dataTable.hashes() as Array<{ element: string }>) {
		await this.getPage('native', 'account').waitForTicketCardElement(
			row.element,
			ELEMENT_TIMEOUT_MS,
		);
	}
});

Then(
	'the user sees a {string} button',
	async function (this: World, buttonName: string) {
		ensureNative(this);
		if (buttonName !== 'Discover Events') {
			throw new Error(`Unsupported native button assertion: ${buttonName}`);
		}
		await this.getPage('native', 'account').waitForDiscoverEventsCTA(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user chooses the {string} call-to-action button',
	async function (this: World, buttonName: string) {
		ensureNative(this);
		if (buttonName !== 'Discover Events') {
			throw new Error(`Unsupported native call-to-action: ${buttonName}`);
		}
		await this.getPage('native', 'account').clickDiscoverEventsCTA();
	},
);

Then(
	'the Discover page appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await this.getPage('native', 'account').waitForDiscoverPage(timeoutMs);
	},
);

Given('another user shares tickets with the user', function (this: World) {
	ensureNative(this);
});

When(
	'the user scrolls to the shared ticket list',
	async function (this: World) {
		ensureNative(this);
		await this.getPage('native', 'account').waitForSharedTicketList(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees at least 1 shared ticket card',
	async function (this: World) {
		ensureNative(this);
		await this.getPage('native', 'account').waitForSharedTicketCard(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user opens the {word} ticket card',
	async function (this: World, transferType: string) {
		ensureNative(this);
		await this.getPage('native', 'account').clickTransferTicketCard(
			transferType,
		);
	},
);

Then(
	'the user sees the registered email address in the transfer instructions',
	async function (this: World) {
		ensureNative(this);
		await this.getPage('native', 'account').waitForTitle(
			TEST_CREDENTIALS.auth.email,
			ELEMENT_TIMEOUT_MS,
		);
	},
);
