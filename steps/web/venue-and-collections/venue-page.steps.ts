/**
 * @see {@link features/web/venue-and-collections/venue-page.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebHomePage } from '#pages/home/home.factories';
import type { ActionResult } from '#pages/home/home.page';
import { createWebSearchPage } from '#pages/search/search.factories';
import type { World } from '#support/world';

const STEP_TIMEOUT = 60_000;

type VenuePageWorld = World & {
	lastVenueName?: string;
	chosenVenueEventTitle?: string;
};

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error);
}

function rememberVenueName(world: World, name: string): void {
	(world as VenuePageWorld).lastVenueName = name;
}

function venueName(world: World): string {
	return (world as VenuePageWorld).lastVenueName ?? '';
}

Before({ tags: '@venue' }, async function (this: World): Promise<void> {
	if (!this.adapter) await this.init();
	this.setPage('web', 'home', createWebHomePage(this.adapter));
	this.setPage('web', 'search', createWebSearchPage(this.adapter));
});

Given(
	'the user opens the venue automation website',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		const home = this.getPage('web', 'home');
		assertSuccess(await home.visit());
		await home.dismissBlockingModalIfPresent();
	},
);

When(
	'the user opens the venue page {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, path: string): Promise<void> {
		await this.getPage('web', 'search').navigateToRoute(path);
	},
);

When(
	'the user opens the mobile web venue page {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, path: string): Promise<void> {
		await this.getPage('web', 'search').navigateToRoute(path);
	},
);

Then(
	'the user sees venue page title {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, expectedTitle: string): Promise<void> {
		rememberVenueName(this, expectedTitle);
		await this.getPage('web', 'search').verifyVenuePageTitle(expectedTitle);
	},
);

Then(
	'the user sees venue page title {string} within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (
		this: World,
		expectedTitle: string,
		timeoutMs: number,
	): Promise<void> {
		rememberVenueName(this, expectedTitle);
		await this.getPage('web', 'search').verifyVenuePageTitleWithin(
			expectedTitle,
			timeoutMs,
		);
	},
);

Then(
	'the user sees venue metadata',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenuePageMetadata(
			venueName(this),
		);
	},
);

Then(
	'the user sees venue upcoming events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueUpcomingEventsVisible();
	},
);

Then(
	'each venue event card shows event name',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardField('event name');
	},
);

Then(
	'each venue event card shows date',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardField('date');
	},
);

Then(
	'each venue event card shows time',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardField('time');
	},
);

Then(
	'each venue event card shows price',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardField('price');
	},
);

Then(
	'the user sees at least {int} venue event card(s)',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, minimumCount: number): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardCountAtLeast(
			minimumCount,
		);
	},
);

Then(
	'the user sees at least {int} venue event card(s) within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (
		this: World,
		minimumCount: number,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardCountAtLeastWithin(
			minimumCount,
			timeoutMs,
		);
	},
);

When(
	'the user chooses the first venue event card',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		(this as VenuePageWorld).chosenVenueEventTitle = await this.getPage(
			'web',
			'search',
		).chooseFirstVenueEventCard();
	},
);

Then(
	'the venue event listing page appears within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'search').verifyEventListingPageAppears(
			timeoutMs,
		);
	},
);

Then(
	'the event listing page title matches the chosen venue event',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		const title = (this as VenuePageWorld).chosenVenueEventTitle;
		if (!title) throw new Error('No chosen venue event title was captured.');
		await this.getPage('web', 'search').verifyEventListingPageTitleMatches(
			title,
		);
	},
);

Then(
	'the user sees venue events in chronological order',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventsChronological();
	},
);

Then(
	'the user sees the earliest upcoming venue event first',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyEarliestVenueEventFirst();
	},
);

Then(
	'the user sees the {string} tab selected',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, tabName: string): Promise<void> {
		await this.getPage('web', 'search').verifyVenueTabSelected(tabName);
	},
);

When(
	'the user chooses the {string} tab',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, tabName: string): Promise<void> {
		await this.getPage('web', 'search').chooseVenueTab(tabName);
	},
);

Then(
	'each venue event card shows parking event text',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardsContainText(
			'Parking',
		);
	},
);

Then(
	'the user sees venue breadcrumb navigation',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueBreadcrumbNavigation();
	},
);

Then(
	'the user sees the city link {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, cityName: string): Promise<void> {
		await this.getPage('web', 'search').verifyVenueCityLink(cityName);
	},
);

Then(
	'the user sees related venue recommendations',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyRelatedVenueRecommendations();
	},
);

Then(
	'the user sees at least {int} mobile web event card',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, minimumCount: number): Promise<void> {
		await this.getPage('web', 'search').verifyVenueEventCardCountAtLeast(
			minimumCount,
		);
	},
);

When(
	'the user presses the first mobile web venue event card',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		(this as VenuePageWorld).chosenVenueEventTitle = await this.getPage(
			'web',
			'search',
		).chooseFirstVenueEventCard();
	},
);

Then(
	'the user sees the venue no events message',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueNoEventsMessage();
	},
);

When(
	'the user opens a venue page with no upcoming events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		const search = this.getPage('web', 'search');
		await search.mockVenueNoUpcomingEvents();
		await search.navigateToRoute('/sphere-tickets/venues/sphere_lv');
	},
);

Then(
	'the user sees the venue link back to Discover events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueDiscoverEventsLink();
	},
);

Given(
	'the user experiences a temporary venue page load error',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').forceNextVenueLoadError();
	},
);

Then(
	'the user sees the venue load error message',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueLoadErrorMessage();
	},
);

When(
	'the user retries loading venue events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').retryVenueLoad();
	},
);

Then(
	'the user no longer sees the venue load error message within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'search').verifyVenueLoadErrorMessageHidden(
			timeoutMs,
		);
	},
);

Then(
	'the user no longer sees the venue load error message',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyVenueLoadErrorMessageHidden();
	},
);
