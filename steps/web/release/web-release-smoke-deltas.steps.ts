// cspell:words nomnibar
import { Given, Then, When } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import type { World } from '#support/world';

const DEFAULT_TIMEOUT_MS = 10_000;
const CHOSEN_TICKET_QUANTITY = '2';
const DEFAULT_TICKET_QUANTITY = '1';

type ActionResult = { error?: string; success: boolean };

function state(world: World): World['releaseSmoke'] {
	return world.releaseSmoke;
}

function assertSuccess(result: ActionResult, context: string): void {
	if (!result.success) {
		throw new Error(result.error ?? `${context} failed`);
	}
}

async function waitForEventListingPage(world: World): Promise<void> {
	const result = await world
		.getPage(world.platform, 'event')
		.verifyEventPageLoaded();
	assertSuccess(result, 'EventPage.verifyEventPageLoaded');
}

async function chooseFirstEventListing(world: World): Promise<void> {
	const result = await world
		.getPage(world.platform, 'event')
		.chooseFirstListing();
	assertSuccess(result, 'EventPage.chooseFirstListing');
}

async function captureSelectedSeatDetails(world: World): Promise<void> {
	const listingDetail = world.getPage(world.platform, 'listingDetail');
	state(world).chosenSection = await listingDetail.getSelectedSeatSection();
	state(world).chosenRow = await listingDetail.getSelectedSeatRow();
}

async function choosePopularEventFromHome(world: World): Promise<void> {
	const homeResult = await world
		.getPage(world.platform, 'home')
		.chooseEventFromSection('Popular Events');
	assertSuccess(homeResult, 'popular event selection');
	const event = world.getPage(world.platform, 'event');
	assertSuccess(
		await event.verifyEventPageLoaded(),
		'EventPage.verifyEventPageLoaded',
	);
	const metadata = await event.getFirstListingMetadata();
	assertSuccess(metadata, 'EventPage.getFirstListingMetadata');
	state(world).chosenEventName = metadata.title;
}

async function verifyEventText(world: World, text: string): Promise<void> {
	const result = await world
		.getPage(world.platform, 'event')
		.verifyReleaseSmokePageText(text);
	assertSuccess(result, `EventPage.verifyReleaseSmokePageText(${text})`);
}

async function navigateToCheckout(world: World): Promise<void> {
	await world
		.getPage(world.platform, 'listingDetail')
		.navigateToCheckoutScreen();
	await world
		.getPage(world.platform, 'checkout')
		.waitForPageLoad(DEFAULT_TIMEOUT_MS);
}

Given(
	'the user starts from the release smoke home page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage(this.platform, 'home').visit();
		if (!result.success)
			throw new Error(result.error ?? 'Home page visit failed');
	},
);

Given(
	'the user opens the release smoke search bar',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'search').clickSearchBar();
	},
);

Given(
	'the user views the event page on mobile web',
	async function (this: World): Promise<void> {
		await waitForEventListingPage(this);
	},
);

Given(
	'the user views listings on mobile web',
	async function (this: World): Promise<void> {
		await waitForEventListingPage(this);
	},
);

Given(
	'the user views listings on desktop web',
	async function (this: World): Promise<void> {
		await waitForEventListingPage(this);
	},
);

Given(
	'the user views listings for an event with {string} inventory',
	async function (this: World, inventoryLabel: string): Promise<void> {
		state(this).chosenTag = inventoryLabel;
		await choosePopularEventFromHome(this);
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeListingCardContaining(inventoryLabel);
		assertSuccess(result, `EventPage listing card with ${inventoryLabel}`);
	},
);

Given(
	'the user views an event with {string} inventory',
	async function (this: World, dealType: string): Promise<void> {
		state(this).chosenDealType = dealType;
		await choosePopularEventFromHome(this);
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeDealSection(dealType);
		assertSuccess(result, `EventPage deal section ${dealType}`);
	},
);

Given(
	'the user chooses a {string} listing from the event page',
	async function (this: World, deliveryType: string): Promise<void> {
		state(this).chosenDeliveryType = deliveryType;
		state(this).chosenTicketQuantity ??= DEFAULT_TICKET_QUANTITY;
		await choosePopularEventFromHome(this);
		const result = await this.getPage(
			this.platform,
			'event',
		).chooseReleaseSmokeListingContaining(deliveryType);
		assertSuccess(result, `EventPage listing with ${deliveryType}`);
		await captureSelectedSeatDetails(this);
	},
);

Given(
	'the user logs in as an existing user',
	async function (this: World): Promise<void> {
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('RUNTIME.domain is not configured');
		const { existingEmail, phone } = TEST_CREDENTIALS.auth;
		if (!existingEmail) {
			throw new Error('QA_LOGIN_EXISTING_EMAIL is not configured');
		}
		if (!phone) {
			throw new Error('AUTH_PHONE is not configured');
		}
		await this.getPage(this.platform, 'auth').loginWithExistingUser(
			existingEmail,
			phone,
			domain,
		);
	},
);

Given('the user logs out', async function (this: World): Promise<void> {
	await this.getPage(this.platform, 'auth').logout();
});

When(
	'the user opens the ticket quantity menu from the nomnibar',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).openReleaseSmokeNomnibarMenu('Tickets');
		assertSuccess(result, 'open ticket menu');
	},
);

When(
	'the user chooses a different ticket quantity',
	async function (this: World): Promise<void> {
		state(this).chosenTicketQuantity = CHOSEN_TICKET_QUANTITY;
		const result = await this.getPage(
			this.platform,
			'event',
		).chooseReleaseSmokeTicketQuantity(CHOSEN_TICKET_QUANTITY);
		assertSuccess(result, 'EventPage.chooseReleaseSmokeTicketQuantity');
	},
);

When(
	'the user opens the event menu from the nomnibar',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).openReleaseSmokeNomnibarMenu('Event');
		assertSuccess(result, 'open event menu');
	},
);

When(
	'the user chooses a different event from the menu',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).chooseReleaseSmokeDifferentEvent();
		assertSuccess(result, 'EventPage.chooseReleaseSmokeDifferentEvent');
		state(this).chosenEventName = result.title;
		state(this).chosenEventDate = result.date;
		state(this).chosenEventTime = result.time;
		state(this).chosenEventVenue = result.venue;
	},
);

When(
	'the user opens each nomnibar menu',
	async function (this: World): Promise<void> {
		let result = await this.getPage(
			this.platform,
			'event',
		).openReleaseSmokeNomnibarMenu('Event');
		assertSuccess(result, 'open event menu');
		result = await this.getPage(
			this.platform,
			'event',
		).openReleaseSmokeNomnibarMenu('Tickets');
		assertSuccess(result, 'open ticket menu');
	},
);

When(
	'the user opens each nomnibar menu again',
	async function (this: World): Promise<void> {
		let result = await this.getPage(
			this.platform,
			'event',
		).openReleaseSmokeNomnibarMenu('Event');
		assertSuccess(result, 'open event menu');
		result = await this.getPage(
			this.platform,
			'event',
		).openReleaseSmokeNomnibarMenu('Tickets');
		assertSuccess(result, 'open ticket menu');
	},
);

When('the user presses close in the menu', async function (this: World) {
	const result = await this.getPage(
		this.platform,
		'event',
	).closeReleaseSmokeNomnibarMenu();
	assertSuccess(result, 'EventPage.closeReleaseSmokeNomnibarMenu');
});

When('the user presses outside the menu', async function (this: World) {
	const result = await this.getPage(
		this.platform,
		'event',
	).pressOutsideReleaseSmokeNomnibarMenu();
	assertSuccess(result, 'press outside menu');
});

When('the user chooses the top event result', async function (this: World) {
	state(this).chosenEventName = await this.getPage(
		this.platform,
		'search',
	).chooseTopEventResult();
});

When(
	'the user opens the account menu from the header',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').openAccountMenu();
	},
);

When(
	'the user presses the {string} header action',
	async function (this: World, actionLabel: string): Promise<void> {
		if (actionLabel !== 'Log In') {
			throw new Error(
				`Unsupported release smoke header action: ${actionLabel}`,
			);
		}
		await this.getPage(this.platform, 'auth').clickLogInButton();
	},
);

When(
	'the event listing page finishes loading',
	async function (this: World): Promise<void> {
		await waitForEventListingPage(this);
	},
);

When(
	'the user starts checkout for the listing',
	async function (this: World): Promise<void> {
		await navigateToCheckout(this);
	},
);

Then(
	'the listing page shows the chosen ticket quantity',
	async function (this: World): Promise<void> {
		const quantity = state(this).chosenTicketQuantity ?? CHOSEN_TICKET_QUANTITY;
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeListingQuantity(quantity);
		assertSuccess(result, `listing quantity ${quantity}`);
	},
);

Then(
	'the ticket summary shows the same quantity before checkout',
	async function (this: World): Promise<void> {
		const quantity = state(this).chosenTicketQuantity ?? CHOSEN_TICKET_QUANTITY;
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeTicketSummaryQuantity(quantity);
		assertSuccess(result, `ticket summary quantity ${quantity}`);
	},
);

Then(
	'the event page shows the chosen event name',
	async function (this: World): Promise<void> {
		const chosenEvent = state(this).chosenEventName;
		if (!chosenEvent) throw new Error('No release smoke event name captured');
		assertSuccess(
			await this.getPage(this.platform, 'event').verifyEventTitle(
				chosenEvent,
				DEFAULT_TIMEOUT_MS,
			),
			'EventPage.verifyEventTitle',
		);
	},
);

Then(
	'the venue, date, and time match the chosen event',
	async function (this: World): Promise<void> {
		const chosen = state(this);
		const missing = [
			['venue', chosen.chosenEventVenue],
			['date', chosen.chosenEventDate],
			['time', chosen.chosenEventTime],
		]
			.filter(([, value]) => !value)
			.map(([name]) => name);
		if (missing.length > 0) {
			throw new Error(`Missing selected event metadata: ${missing.join(', ')}`);
		}
		const venue = chosen.chosenEventVenue;
		const date = chosen.chosenEventDate;
		const time = chosen.chosenEventTime;
		if (!venue || !date || !time) {
			throw new Error('Selected event metadata was not captured');
		}
		const event = this.getPage(this.platform, 'event');
		assertSuccess(
			await event.verifyVenueName(venue, DEFAULT_TIMEOUT_MS),
			'EventPage.verifyVenueName',
		);
		assertSuccess(
			await event.verifyEventDate(date, DEFAULT_TIMEOUT_MS),
			'EventPage.verifyEventDate',
		);
		assertSuccess(
			await event.verifyEventTime(time, DEFAULT_TIMEOUT_MS),
			'EventPage.verifyEventTime',
		);
	},
);

Then('listings refresh for the chosen event', async function (this: World) {
	await waitForEventListingPage(this);
});

Then('the menu closes', async function (this: World): Promise<void> {
	const result = await this.getPage(
		this.platform,
		'event',
	).waitForReleaseSmokeMenuClosed();
	assertSuccess(result, 'EventPage.waitForReleaseSmokeMenuClosed');
});

Then('the menu shows the selected event name', async function (this: World) {
	const title = state(this).chosenEventName;
	if (!title) throw new Error('No selected event name available');
	const result = await this.getPage(
		this.platform,
		'event',
	).verifyReleaseSmokeMenuText(title);
	assertSuccess(result, `EventPage.verifyReleaseSmokeMenuText(${title})`);
});

Then('the menu shows the selected date and time', async function (this: World) {
	const date = state(this).chosenEventDate;
	const time = state(this).chosenEventTime;
	if (!date) throw new Error('No selected event date available');
	if (!time) throw new Error('No selected event time available');
	let result = await this.getPage(
		this.platform,
		'event',
	).verifyReleaseSmokeMenuText(date);
	assertSuccess(result, `EventPage.verifyReleaseSmokeMenuText(${date})`);
	result = await this.getPage(
		this.platform,
		'event',
	).verifyReleaseSmokeMenuText(time);
	assertSuccess(result, `EventPage.verifyReleaseSmokeMenuText(${time})`);
});

Then(
	'the menu shows the selected ticket quantity',
	async function (this: World): Promise<void> {
		const quantity = state(this).chosenTicketQuantity ?? CHOSEN_TICKET_QUANTITY;
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeMenuText(quantity);
		assertSuccess(result, `EventPage.verifyReleaseSmokeMenuText(${quantity})`);
	},
);

Then(
	'the event page for the top event result appears',
	async function (this: World): Promise<void> {
		const chosenEvent = state(this).chosenEventName;
		if (!chosenEvent) {
			throw new Error('No release smoke top event result was captured');
		}
		await this.getPage(this.platform, 'search').verifyEventDetailsPageFor(
			chosenEvent,
		);
	},
);

Then(
	'the event page shows listings for that event',
	async function (this: World): Promise<void> {
		await waitForEventListingPage(this);
	},
);

Then(
	'the user sees the {string} menu option',
	async function (this: World, menuOption: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForMenuOption(menuOption);
	},
);

Then(
	'the user chooses "My Tickets" from the account menu',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').clickMyTicketsFromMenu();
	},
);

Then(
	'the release smoke My Tickets page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').waitForMyTicketsPage(
			timeoutMs,
		);
	},
);

Then(
	'the user sees the email entry state',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'auth').waitForLoginEntryState(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'the listing summary shows the small seat map icon',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'listingDetail').verifySeatMapWithin(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'the seat map dot matches the listing section and row',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'listingDetail').verifyTicketDetails(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'the listing summary shows the large seat map',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'listingDetail').verifySeatMapWithin(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'the selected map pin matches the listing section and row',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'listingDetail').verifyTicketDetails(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then('zoom controls change the map scale', async function (this: World) {
	await this.getPage(
		this.platform,
		'listingDetail',
	).verifyZoomControlsChangeMapScale(DEFAULT_TIMEOUT_MS);
});

Then(
	'the listing page shows the same price as the selected map pin',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeSelectedPinPriceVisible();
		assertSuccess(result, 'selected pin price on listing page');
		state(this).chosenPinPrice = await this.getPage(
			this.platform,
			'event',
		).getReleaseSmokeSelectedPinPrice();
	},
);

Then(
	'the user reaches checkout from that listing',
	async function (this: World): Promise<void> {
		await navigateToCheckout(this);
	},
);

Then('checkout shows the same base ticket price', async function (this: World) {
	const price = state(this).chosenPinPrice;
	if (!price) throw new Error('No selected pin price captured');
	await this.getPage(
		this.platform,
		'checkout',
	).verifyCheckoutTicketPriceIncludes(price);
});

Then(
	'at least one listing card shows the {string} tag',
	async function (this: World, tag: string): Promise<void> {
		state(this).chosenTag = tag;
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeListingCardContaining(tag);
		assertSuccess(result, `EventPage listing card with ${tag}`);
	},
);

Then(
	'the tagged listing still shows price, section, and row',
	async function (this: World): Promise<void> {
		const tag = state(this).chosenTag;
		if (!tag) throw new Error('No release smoke listing tag captured');
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeListingCardContaining(tag);
		assertSuccess(result, `EventPage tagged listing with ${tag}`);
	},
);

Then(
	'at least one listing card shows the {string} disclosure',
	async function (this: World, disclosure: string): Promise<void> {
		state(this).chosenDisclosure = disclosure;
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeListingCardContaining(disclosure);
		assertSuccess(result, `EventPage listing disclosure ${disclosure}`);
	},
);

Then(
	'the disclosure remains visible after opening the listing',
	async function (this: World): Promise<void> {
		const disclosure = state(this).chosenDisclosure;
		if (!disclosure) throw new Error('No release smoke disclosure captured');
		const result = await this.getPage(
			this.platform,
			'event',
		).chooseReleaseSmokeListingContaining(disclosure);
		assertSuccess(result, `EventPage listing disclosure ${disclosure}`);
		await verifyEventText(this, disclosure);
	},
);

Then(
	'checkout shows the {string} delivery copy',
	async function (this: World, deliveryType: string): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyCheckoutCartSummaryIncludes(deliveryType);
	},
);

Then(
	'checkout keeps the selected event, section, row, and quantity',
	async function (this: World): Promise<void> {
		const expected = [
			['event name', state(this).chosenEventName],
			['section', state(this).chosenSection],
			['row', state(this).chosenRow],
			['ticket quantity', state(this).chosenTicketQuantity],
		] as const;
		const missing = expected
			.filter(([, value]) => !value)
			.map(([label]) => label);
		if (missing.length > 0) {
			throw new Error(
				`Missing release smoke checkout summary values: ${missing.join(', ')}`,
			);
		}
		const values = expected
			.map(([, value]) => value)
			.filter((value): value is string => Boolean(value));
		for (const value of values) {
			await this.getPage(
				this.platform,
				'checkout',
			).verifyCheckoutCartSummaryIncludes(value);
		}
	},
);

Then(
	'the {string} section appears above standard listings',
	async function (this: World, dealType: string): Promise<void> {
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeDealSection(dealType);
		assertSuccess(result, `EventPage deal section ${dealType}`);
	},
);

Then(
	'the section includes at least one listing card',
	async function (this: World): Promise<void> {
		const dealType = state(this).chosenDealType;
		if (!dealType) throw new Error('No release smoke deal type captured');
		const result = await this.getPage(
			this.platform,
			'event',
		).verifyReleaseSmokeDealSection(dealType);
		assertSuccess(result, `EventPage deal section ${dealType}`);
	},
);

Then('the listing card opens the listing page', async function (this: World) {
	await chooseFirstEventListing(this);
	await this.getPage(this.platform, 'listingDetail').waitForPageLoad();
});
