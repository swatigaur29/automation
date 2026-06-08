/**
 * @see {@link features/web/event/event-detail.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebEventPage } from '#pages/event/event.factories';
import type { ActionResult } from '#pages/event/event.page';
import type { World } from '#support/world';

/** Throw if the ActionResult indicates failure — provides step-level context on error. */
function assertSuccess(result: ActionResult, context: string): void {
	if (!result.success) {
		throw new Error(`${context}: ${result.error ?? 'unknown error'}`);
	}
}

Before(
	{ tags: '@event and @web' },
	async function (this: World): Promise<void> {
		// Ensure adapter is initialized (support/hooks.ts should handle this, but
		// we guard here in case this hook runs first)
		if (!this.adapter) {
			await this.init();
		}
		// Reset per-scenario state (World properties — isolated per scenario, no file-scope leakage)
		this.chosenEventTitle = '';
		this.chosenVenueName = '';
		this.chosenEventDate = '';
		this.chosenEventTime = '';
		this.chosenEventPrice = '';
		this.setPage('web', 'event', createWebEventPage(this.adapter));
	},
);

// --- Background ---

Given(
	'the user opens the the app app',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage(this.platform, 'event').openApp();
		assertSuccess(result, 'Failed to open the app app');
	},
);

Given(
	'the user is on an event detail page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).navigateToEventDetailPage();
		assertSuccess(result, 'Failed to navigate to event detail page');
	},
);

// --- Scenario: Event information matches the listing choice ---

When(
	'the user chooses an event from the listing',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		const page = this.getPage(this.platform, 'event');
		// Capture expected values from the listing page BEFORE clicking the listing card,
		// so the Then steps compare the detail modal against the pre-navigation listing state
		// rather than comparing the page against itself.
		const expected = await page.getFirstListingMetadata();
		assertSuccess(expected, 'EventPage.getFirstListingMetadata');
		this.chosenEventTitle = expected.title ?? '';
		this.chosenVenueName = expected.venue ?? '';
		this.chosenEventDate = expected.date ?? '';
		this.chosenEventTime = expected.time ?? '';
		this.chosenEventPrice = expected.price ?? '';
		// Navigate into the listing detail modal
		const clickResult = await page.chooseFirstListing();
		assertSuccess(clickResult, 'EventPage.chooseFirstListing');
	},
);

Then(
	'the event detail page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).waitForEventDetailPage(timeoutMs);
		assertSuccess(result, 'EventPage.waitForEventDetailPage');
	},
);

Then(
	'the event title shows the chosen event title within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(this.platform, 'event').verifyEventTitle(
			this.chosenEventTitle,
			timeoutMs,
		);
		assertSuccess(result, 'EventPage.verifyEventTitle');
	},
);

Then(
	'the venue name shows the venue name for the chosen event within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(this.platform, 'event').verifyVenueName(
			this.chosenVenueName,
			timeoutMs,
		);
		assertSuccess(result, 'EventPage.verifyVenueName');
	},
);

Then(
	'the event date shows the event date for the chosen event within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(this.platform, 'event').verifyEventDate(
			this.chosenEventDate,
			timeoutMs,
		);
		assertSuccess(result, 'EventPage.verifyEventDate');
	},
);

Then(
	'the event time shows the event time for the chosen event within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(this.platform, 'event').verifyEventTime(
			this.chosenEventTime,
			timeoutMs,
		);
		assertSuccess(result, 'EventPage.verifyEventTime');
	},
);

Then(
	'the displayed price shows the price for the chosen event within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyDisplayedPrice(this.chosenEventPrice, timeoutMs);
		assertSuccess(result, 'EventPage.verifyDisplayedPrice');
	},
);

// --- Scenario: Seat map highlights the listing seat ---

Then(
	'the event detail seating map appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(this.platform, 'event').waitForSeatMap(
			timeoutMs,
		);
		// biome-ignore lint/security/noSecrets: method name, not a secret
		assertSuccess(result, 'EventPage.waitForSeatMap');
	},
);

Then(
	"the seat with data-testid='listing-seat' shows a highlighted state with a blue outline",
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyListingSeatHighlighted();
		assertSuccess(result, 'EventPage.verifyListingSeatHighlighted');
	},
);

Then(
	'the highlighted seat tooltip shows the listing price in USD format within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyHighlightedSeatTooltipPrice(timeoutMs);
		// biome-ignore lint/security/noSecrets: method name, not a secret
		assertSuccess(result, 'EventPage.verifyHighlightedSeatTooltipPrice');
	},
);

Then(
	'the price appears in the format "$XX.XX" in the seat label',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifySeatLabelPriceFormat();
		assertSuccess(result, 'EventPage.verifySeatLabelPriceFormat');
	},
);

// --- Scenario: Seat map interaction updates the active seat ---

Given(
	'the seating map is visible and fully loaded',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage(this.platform, 'event').waitForSeatMap();
		// biome-ignore lint/security/noSecrets: method name, not a secret
		assertSuccess(result, 'EventPage.waitForSeatMap');
	},
);

Given(
	'one seat pin shows a highlighted state',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyAtLeastOneHighlightedSeatPin();
		// biome-ignore lint/security/noSecrets: method name, not a secret
		assertSuccess(result, 'EventPage.verifyAtLeastOneHighlightedSeatPin');
	},
);

When(
	'the user presses a seat pin in a different price zone',
	// Extended timeout: waitForSelector(10s) + Playwright click(30s) can exceed the 30s default
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).pressSeatPinInDifferentZone();
		assertSuccess(result, 'Failed to press seat pin in different zone');
	},
);

Then(
	'the new seat pin shows a highlighted state within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyNewSeatHighlighted(timeoutMs);
		assertSuccess(result, 'EventPage.verifyNewSeatHighlighted');
	},
);

Then(
	'the earlier seat pin shows a normal state within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyEarlierSeatNormal(timeoutMs);
		assertSuccess(result, 'EventPage.verifyEarlierSeatNormal');
	},
);

Then(
	'the ticket summary updates to show the new seat location and availability within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyTicketSummaryUpdated(timeoutMs);
		// biome-ignore lint/security/noSecrets: method name, not a secret
		assertSuccess(result, 'EventPage.verifyTicketSummaryUpdated');
	},
);

Then(
	'the displayed price updates to match the new seat price within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyDisplayedPriceUpdated(timeoutMs);
		assertSuccess(result, 'EventPage.verifyDisplayedPriceUpdated');
	},
);

// --- Scenario: Continue button routes to checkout ---

Given(
	'the user views a ticket breakdown on the event detail page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).waitForTicketBreakdown();
		assertSuccess(result, 'EventPage.waitForTicketBreakdown');
	},
);

When(
	'the user presses the Continue button',
	async function (this: World): Promise<void> {
		const result = await this.getPage(this.platform, 'event').pressContinue();
		assertSuccess(result, 'EventPage.pressContinue');
	},
);

Then(
	'the checkout page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyCheckoutPage(timeoutMs);
		assertSuccess(result, 'EventPage.verifyCheckoutPage');
	},
);

// --- Scenario: Back navigation restores listing context ---

When(
	'the user presses the event detail back button',
	async function (this: World): Promise<void> {
		const result = await this.getPage(this.platform, 'event').pressBack();
		assertSuccess(result, 'Failed to press back button');
	},
);

Then(
	'the event listing page from the Background appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyEventListingPage(timeoutMs);
		assertSuccess(result, 'EventPage.verifyEventListingPage');
	},
);

Then(
	'the event card for the previously selected event shows a selected indicator within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifySelectedEventCard(timeoutMs);
		assertSuccess(result, 'EventPage.verifySelectedEventCard');
	},
);

Then(
	'the selected indicator appears as a checkmark icon or highlight',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifySelectedIndicatorVisible();
		assertSuccess(result, 'EventPage.verifySelectedIndicatorVisible');
	},
);
