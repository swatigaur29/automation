/**
 * @see {@link features/web/performer/performer-taxonomy.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebSearchPage } from '#pages/search/search.factories';
import type { World } from '#support/world';

const STEP_TIMEOUT = 60_000;

Before({ tags: '@performer' }, async function (this: World): Promise<void> {
	if (!this.adapter) await this.init();
	this.setPage('web', 'home', createWebHomePage(this.adapter));
	this.setPage('web', 'search', createWebSearchPage(this.adapter));
});

When(
	'the user opens the {string} category performer page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, categoryName: string): Promise<void> {
		await this.getPage('web', 'search').navigateToPerformerCategoryPage(
			categoryName,
		);
	},
);

When(
	'the user opens the {string} genre performer page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, genreName: string): Promise<void> {
		await this.getPage('web', 'search').navigateToGenrePerformerPage(genreName);
	},
);

Given(
	'the user opens the performer page {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, path: string): Promise<void> {
		await this.getPage('web', 'search').navigateToPerformerPage(path);
	},
);

When(
	'the user opens a matchup performer page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').navigateToMatchupPerformerPage();
	},
);

When(
	'the user opens the matchup performer page {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, path: string): Promise<void> {
		await this.getPage('web', 'search').navigateToPerformerPage(path);
	},
);

When(
	'the user opens the performer taxonomy page {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, path: string): Promise<void> {
		await this.getPage('web', 'search').navigateToPerformerPage(path);
	},
);

When(
	'the user opens the performer page {string} with no available events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, path: string): Promise<void> {
		const searchPage = this.getPage('web', 'search');
		await searchPage.mockPerformerEventsUnavailable();
		await searchPage.navigateToPerformerPage(path);
	},
);

When(
	'the user presses the first available performer event',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').pressFirstAvailablePerformerEvent();
	},
);

Then(
	'the user sees category page title {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, title: string): Promise<void> {
		await this.getPage('web', 'search').verifyMainHeading(title);
	},
);

Then(
	'the user sees genre page title {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, title: string): Promise<void> {
		await this.getPage('web', 'search').verifyMainHeading(title);
	},
);

Then(
	'the user sees performer page title {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, title: string): Promise<void> {
		await this.getPage('web', 'search').verifyMainHeading(title);
	},
);

Then(
	'the user sees performer cards',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyPerformerCardsVisible();
	},
);

Then(
	'the user sees performer names on the cards',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyPerformerCardNamesVisible();
	},
);

Then(
	'the user sees event counts on the cards',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyPerformerCardEventCountsVisible();
	},
);

Then(
	'the user sees upcoming events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyUpcomingEventsVisible();
	},
);

Then(
	'the user sees matchup events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyMatchupEventsVisible();
	},
);

Then(
	'the user sees parking events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyParkingEventsVisible();
	},
);

Then(
	'the user sees event dates',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyPerformerEventDatesVisible();
	},
);

Then(
	'the user sees venue names',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyPerformerEventVenueNamesVisible();
	},
);

Then(
	'the user sees ticket prices',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage(
			'web',
			'search',
		).verifyPerformerEventTicketPricesVisible();
	},
);

Then(
	'the user sees {string} taxonomy results',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, resultType: string): Promise<void> {
		const searchPage = this.getPage('web', 'search');
		switch (resultType.trim().toLowerCase()) {
			case 'performer cards':
				await searchPage.verifyPerformerCardsVisible();
				break;
			case 'upcoming events':
				await searchPage.verifyUpcomingEventsVisible();
				break;
			default:
				throw new Error(`Unsupported taxonomy result type "${resultType}".`);
		}
	},
);

Then(
	'the user sees both performer names',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyBothPerformerNamesVisible();
	},
);

Then(
	'the user arrives at the event listing page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyEventDetailsPageOpened();
	},
);

Then(
	'the listing page title includes {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, title: string): Promise<void> {
		await this.getPage('web', 'search').verifyListingPageTitleIncludes(title);
	},
);

Then(
	'the user sees the canonical link tag',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyCanonicalLinkTag();
	},
);

Then(
	'the user sees breadcrumb navigation',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyBreadcrumbNavigation();
	},
);

Then(
	'the user sees the no events message',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyNoEventsMessage();
	},
);

Then(
	'the user sees related performer recommendations',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyRelatedPerformerRecommendations();
	},
);

Then(
	'the user sees a performer link back to Discover events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'search').verifyDiscoverEventsLink();
	},
);
