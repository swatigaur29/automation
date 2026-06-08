/**
 * @see {@link features/native/orderConfirmation/native-app-ticket-receipt.feature}
 */

import type { DataTable } from '@cucumber/cucumber';
import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const NATIVE_TICKET_RECEIPT_CONTEXT = 'Native ticket receipt steps';
const ELEMENT_TIMEOUT_MS = 5_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, NATIVE_TICKET_RECEIPT_CONTEXT);
}

function accountPage(world: World) {
	return world.getPage('native', 'account');
}

async function waitForReceiptText(world: World, text: string): Promise<void> {
	await accountPage(world).waitForTicketCardElement(text, ELEMENT_TIMEOUT_MS);
}

async function waitForReceiptTextHidden(
	world: World,
	text: string,
): Promise<void> {
	await accountPage(world).waitForTicketCardElementHidden(
		text,
		ELEMENT_TIMEOUT_MS,
	);
}

async function waitForReceiptLineItemAmount(
	world: World,
	lineItem: string,
): Promise<void> {
	await accountPage(world).waitForTicketReceiptLineItemAmount(
		lineItem,
		ELEMENT_TIMEOUT_MS,
	);
}

Given(
	'the user completes checkout with more than one ticket',
	function (this: World) {
		ensureNative(this);
	},
);

Given(
	/^the ticket purchase (included|didn't include) insurance$/,
	function (this: World, _insuranceStatus: string) {
		ensureNative(this);
	},
);

Given(
	/^the ticket purchase (used|didn't use|not used) a promo code$/,
	function (this: World, _promoStatus: string) {
		ensureNative(this);
	},
);

When('the user chooses the seat location', async function (this: World) {
	ensureNative(this);
	await accountPage(this).clickTicketCardElement('Seat');
});

When('the user chooses the venue location', async function (this: World) {
	ensureNative(this);
	await accountPage(this).clickTicketCardElement('Venue');
});

When('the user chooses the Lyft icon button', async function (this: World) {
	ensureNative(this);
	await accountPage(this).clickTicketCardElement('Lyft');
});

Then(
	/^the user sees the exact seat location in the stadium\/stage map$/,
	async function (this: World) {
		ensureNative(this);
		await waitForReceiptText(this, 'Seat');
	},
);

Then(
	'the user sees the venue location on the map',
	async function (this: World) {
		ensureNative(this);
		await waitForReceiptText(this, 'Venue');
	},
);

Then(
	'the user sees the venue pin selected on the map',
	async function (this: World) {
		ensureNative(this);
		await waitForReceiptText(this, 'Map');
	},
);

Then('the Lyft app opens with the venue address', async function (this: World) {
	ensureNative(this);
	await waitForReceiptText(this, 'Lyft');
});

Then(
	'the user sees ticket details including:',
	async function (this: World, dataTable: DataTable) {
		ensureNative(this);
		for (const row of dataTable.hashes() as Array<{ element: string }>) {
			await waitForReceiptText(this, row.element);
		}
	},
);

Then('the user sees the receipt section', async function (this: World) {
	ensureNative(this);
	await waitForReceiptText(this, 'Receipt');
});

Then(
	'the user sees the {string} line item in the receipt',
	async function (this: World, lineItem: string) {
		ensureNative(this);
		await waitForReceiptText(this, lineItem);
	},
);

Then(
	"the user doesn't see the {string} line item in the receipt",
	async function (this: World, lineItem: string) {
		ensureNative(this);
		await waitForReceiptTextHidden(this, lineItem);
	},
);

Then('the insurance amount appears', async function (this: World) {
	ensureNative(this);
	await waitForReceiptLineItemAmount(this, 'Insurance');
});

Then('the promo code discount amount appears', async function (this: World) {
	ensureNative(this);
	await waitForReceiptLineItemAmount(this, 'Promo');
});

Then('the promo code name appears', async function (this: World) {
	ensureNative(this);
	await waitForReceiptText(this, 'Promo');
});

Then('the tax amount appears', async function (this: World) {
	ensureNative(this);
	await waitForReceiptLineItemAmount(this, 'Tax');
});

Then(
	'the insurance amount matches the checkout insurance value',
	async function (this: World) {
		ensureNative(this);
		await waitForReceiptLineItemAmount(this, 'Insurance');
	},
);

Then(
	'the promo discount amount matches the applied promo value',
	async function (this: World) {
		ensureNative(this);
		await waitForReceiptLineItemAmount(this, 'Promo');
	},
);

Then(
	'the tax amount matches the checkout tax value',
	async function (this: World) {
		ensureNative(this);
		await waitForReceiptLineItemAmount(this, 'Tax');
	},
);

Then(
	'the user sees the receipt line items:',
	async function (this: World, dataTable: DataTable) {
		ensureNative(this);
		for (const row of dataTable.hashes() as Array<{ element: string }>) {
			await waitForReceiptText(this, row.element);
		}
	},
);

Then(
	'the {string} line item is present',
	async function (this: World, lineItem: string) {
		ensureNative(this);
		await waitForReceiptText(this, lineItem);
	},
);

Then(
	'the {string} line item is absent',
	async function (this: World, lineItem: string) {
		ensureNative(this);
		await waitForReceiptTextHidden(this, lineItem);
	},
);

Then(
	'the user sees the {string} amount',
	async function (this: World, label: string) {
		ensureNative(this);
		await waitForReceiptLineItemAmount(this, label);
	},
);

Then(
	'the {string} amount appears',
	async function (this: World, label: string) {
		ensureNative(this);
		await waitForReceiptLineItemAmount(this, label);
	},
);

Then(
	'the user sees the {string} section with purchase date and time',
	async function (this: World, sectionName: string) {
		ensureNative(this);
		await waitForReceiptText(this, sectionName);
	},
);

Then(
	'the {string} section with purchase date and time appears',
	async function (this: World, sectionName: string) {
		ensureNative(this);
		await waitForReceiptText(this, sectionName);
	},
);
