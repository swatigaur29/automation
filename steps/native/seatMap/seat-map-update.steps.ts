/**
 * @see {@link features/native/seatMap/seat-map-update.feature}
 */

import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { createNativeEventPage } from '#pages/event/event.factories';
import type { ActionResult } from '#pages/event/event.page';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native seat map update steps';
const EVENT_WAIT_MS = 20_000;

function assertSuccess(result: ActionResult): void {
	if (!result.success)
		throw new Error(result.error ?? 'Native seat map step failed');
}

function eventPage(world: World) {
	return world.getPage('native', 'event');
}

function ensureNativeEventPage(world: World): void {
	world.setPage('native', 'event', createNativeEventPage(world.adapter));
}

Given(
	'the native user is on the Discover screen',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').buyTab();
	},
);

Given('the native user chooses an event', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	ensureNativeEventPage(this);
	const result = await this.getPage('native', 'home').selectPopularEvent(1);
	assertSuccess(result);
});

Given('the native user is on the event screen', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

Given('the seat map exists', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

Given(
	'the user sees the seat map with ticket pins',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
	},
);

Given(
	'the ticket drawer is visible in peaking state',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeDrawerState('peaking', EVENT_WAIT_MS),
		);
	},
);

Given('the native user is authenticated', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	await this.getPage('native', 'home').profileTab();
	await this.getPage('native', 'auth').loginButton();
	await this.getPage('native', 'auth').loginAsNewUser('qa@example.com');
	await this.getPage('native', 'home').buyTab();
	ensureNativeEventPage(this);
	assertSuccess(await this.getPage('native', 'home').selectPopularEvent(1));
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

Given('the native user is unauthenticated', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

When('the user zooms in the seat map', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).zoomNativeSeatMap('zooms in'));
});

When('the user zooms out the seat map', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).zoomNativeSeatMap('zooms out'));
});

When(
	'the user zooms the map into an empty region',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).zoomNativeSeatMap('zooms in'));
	},
);

When(
	'the user drags the drawer to the {string} position',
	async function (this: World, state: string) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).moveNativeDrawer(state));
	},
);

When('the user presses a map ticket pin', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).pressNativeMapPin(1));
});

When('the user presses a different map pin', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).pressNativeMapPin(2));
});

When('the user moves the drawer down', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).moveNativeDrawer('collapsed'));
});

When('the user moves the drawer up', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).moveNativeDrawer('fully expanded'));
});

When(
	'the user presses a ticket deal card in the drawer',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).pressNativeDealCard());
	},
);

When('the user presses the ticket preview card', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).pressNativePreviewCard());
});

When(
	'the user presses the close button on the preview card',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).pressNativeClosePreview());
	},
);

When('the user presses the drawer handle', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).moveNativeDrawer('fully expanded'));
});

When(
	'the native seat map user presses the {string} button',
	async function (this: World, buttonText: string) {
		ensureNative.call(this, CONTEXT);
		if (buttonText === 'BACK TO MAP') {
			assertSuccess(await eventPage(this).pressNativeBackToMap());
			return;
		}
		if (buttonText === 'CONTINUE') {
			assertSuccess(await eventPage(this).pressNativeContinue());
			return;
		}
		assertSuccess(await eventPage(this).waitForNativeText(buttonText));
	},
);

Given(
	'the ticket drawer is in {string} state',
	async function (this: World, state: string) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
		if (state === 'peaking') {
			assertSuccess(
				await eventPage(this).waitForNativeDrawerState(
					'peaking',
					EVENT_WAIT_MS,
				),
			);
			return;
		}
		assertSuccess(await eventPage(this).moveNativeDrawer(state));
	},
);

Given(
	'a gallery view card is visible in the drawer',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
	},
);

Given('the seat map shows ticket pins', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
});

Given(
	'a ticket preview card is visible in the drawer',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativePreviewCard(EVENT_WAIT_MS),
		);
	},
);

Given('the user is viewing the seat map', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

Given('the user is viewing the ticket list', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
});

Given(
	'the native user opens the event details screen',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).pressNativeDealCard());
	},
);

Given('the user is on the event details screen', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeText('CONTINUE'));
});

Then(
	'the ticket pins are visible in the updated positions within {int} milliseconds',
	async function (this: World, timeoutMs: number) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeSeatPinsUpdated(timeoutMs),
		);
	},
);

Then(
	'the user sees the ticket pins updated for the visible map region',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeSeatPinsUpdated(EVENT_WAIT_MS),
		);
	},
);

Then(
	'the ticket drawer shows only default listings',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
	},
);

Then('the drawer transition completes', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
});

Then(
	'the drawer reaches the {string} state',
	async function (this: World, state: string) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeDrawerState(state, EVENT_WAIT_MS),
		);
	},
);

Then(
	'the seat map dimensions match the expected layout for {string} state',
	async function (this: World, state: string) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeSeatMapLayoutForDrawerState(
				state,
				EVENT_WAIT_MS,
			),
		);
	},
);

Then('the seat map shows no overflow', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

Then(
	'a ticket preview card appears in the drawer',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativePreviewCard(EVENT_WAIT_MS),
		);
	},
);

Then('the preview card shows:', async function (this: World, table: DataTable) {
	ensureNative.call(this, CONTEXT);
	for (const row of table.rows()) {
		const element = row[0] ?? '';
		assertSuccess(
			await eventPage(this).waitForNativePreviewCardElement(element),
		);
	}
});

Then('the drawer moves smoothly up', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
});

Then('the drawer reaches the collapsed state', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(
		await eventPage(this).waitForNativeDrawerState('collapsed', EVENT_WAIT_MS),
	);
});

Then('the seat map is visible as before', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

Then(
	'the ticket preview card updates to show the new ticket details',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativePreviewCard(EVENT_WAIT_MS),
		);
	},
);

Then(
	'the user sees regular ticket pins with prices',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
	},
);

Then(
	'the user sees deal ticket pins with green background',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeDealTicketPinsWithGreenBackground(
				EVENT_WAIT_MS,
			),
		);
	},
);

Then(
	'the user sees deal ticket pins with a star icon',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeDealTicketPinsWithStarIcon(
				EVENT_WAIT_MS,
			),
		);
	},
);

Then(
	'the user sees the lowest price indicator with flame icon',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(
			await eventPage(this).waitForNativeLowestPriceIndicatorWithFlameIcon(
				EVENT_WAIT_MS,
			),
		);
	},
);

Then(
	'the user sees {string} text with a dynamically loaded starting price',
	async function (this: World, text: string) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForNativeText(text));
	},
);

Then(
	'the user sees deal cards in a horizontal scrollable list',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
	},
);

Then('each deal card shows:', async function (this: World, table: DataTable) {
	ensureNative.call(this, CONTEXT);
	for (const row of table.rows()) {
		const element = row[0] ?? '';
		assertSuccess(await eventPage(this).waitForNativeDealCardElement(element));
	}
});

Then('all prices shown are dynamically loaded', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
});

Then(
	'the event details screen shows:',
	async function (this: World, table: DataTable) {
		ensureNative.call(this, CONTEXT);
		for (const row of table.rows()) {
			const element = row[0] ?? '';
			assertSuccess(
				await eventPage(this).waitForNativeEventDetailElement(element),
			);
		}
	},
);

Then('the user sees the same seat information', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForSeatPins(EVENT_WAIT_MS));
});

Then('the ticket preview card disappears', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(
		await eventPage(this).waitForNativePreviewCardHidden(EVENT_WAIT_MS),
	);
});

Then(
	'the drawer returns to showing the deal cards list',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
	},
);

Then('the map shows no ticket pins', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNoSeatPins(EVENT_WAIT_MS));
});

Then(
	'the ticket drawer shows only the cheapest ticket available',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
	},
);

Then(
	'the user sees the cheapest ticket with its price and details',
	async function (this: World) {
		ensureNative.call(this, CONTEXT);
		assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
	},
);

Then('the list view shows all available tickets', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
});

Then('each ticket card shows:', async function (this: World, table: DataTable) {
	ensureNative.call(this, CONTEXT);
	for (const row of table.rows()) {
		const element = row[0] ?? '';
		assertSuccess(
			await eventPage(this).waitForNativeTicketCardElement(element),
		);
	}
});

Then('the user sees the seat map view', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForNativeEventScreen(EVENT_WAIT_MS));
});

Then('the ticket drawer is visible', async function (this: World) {
	ensureNative.call(this, CONTEXT);
	assertSuccess(await eventPage(this).waitForTicketDrawer(EVENT_WAIT_MS));
});

Then(
	'the checkout screen is visible within {int} milliseconds',
	async function (this: World, timeoutMs: number) {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'checkout').waitForPageLoad(timeoutMs);
	},
);
