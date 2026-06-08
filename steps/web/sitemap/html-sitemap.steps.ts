/**
 * @see {@link features/web/sitemap/html-sitemap.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { SitemapPage } from '#pages/sitemap/sitemap.page';
import { RUNTIME } from '#support/config/runtime.config';
import type { HttpResponseSnapshot, World } from '#support/world';

// cspell:words matchups

const STEP_TIMEOUT = 60_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const UNKNOWN_SITEMAP_PATH = '/html-sitemap/unknown-route';

function getSitemapPage(world: World): SitemapPage {
	return world.getPage('web', 'sitemap');
}

async function requestUnknownSitemapRoute(): Promise<HttpResponseSnapshot> {
	const baseUrl = (RUNTIME.domain ?? 'https://www.junipersquare.com').replace(
		/\/+$/,
		'',
	);
	const url = `${baseUrl}${UNKNOWN_SITEMAP_PATH}`;
	const response = await fetch(url, {
		signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
	});

	return {
		body: await response.text(),
		headers: Object.fromEntries(response.headers.entries()),
		status: response.status,
		url: response.url,
	};
}

Given(
	'the user opens the HTML sitemap index',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).openHtmlSitemapIndex();
	},
);

Given(
	'the user opens the {string} HTML sitemap page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, section: string): Promise<void> {
		await getSitemapPage(this).openHtmlSitemapPage(section);
	},
);

Given(
	'the user opens the {string} category sitemap for {string}',
	{ timeout: STEP_TIMEOUT },
	async function (
		this: World,
		section: string,
		category: string,
	): Promise<void> {
		await getSitemapPage(this).openCategorySitemap(section, category);
	},
);

Given(
	'the user opens the HTML sitemap index with no sitemap data',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).openHtmlSitemapIndexWithNoData();
	},
);

Given(
	'the user sees no sitemap links',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).simulateNoSitemapDataResponse();
	},
);

Given(
	'the user opens an unknown HTML sitemap route',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		this.lastHttpResponse = await requestUnknownSitemapRoute();
		await getSitemapPage(this).openUnknownHtmlSitemapRoute();
	},
);

Given(
	'the user sees a performer category with a more tickets link',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).ensurePerformerCategoryWithMoreTicketsExists();
	},
);

Given(
	'the user sees venue links in the sitemap index',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).ensureVenueLinksExistOnIndex();
	},
);

Given(
	'the user sees city links in the sitemap index',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).ensureCityLinksExistOnIndex();
	},
);

When(
	'the sitemap index finishes loading',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).waitForSitemapIndexToLoad();
	},
);

When(
	'the sitemap section finishes loading',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).waitForSitemapSectionToLoad();
	},
);

When(
	'the category sitemap finishes loading',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).waitForCategorySitemapToLoad();
	},
);

When(
	'the user follows the more tickets link for that performer category',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).followMoreTicketsLinkForPerformerCategory();
	},
);

When(
	'the user follows the {string} sitemap link',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, linkText: string): Promise<void> {
		const sitemapPage = getSitemapPage(this);

		switch (linkText) {
			case 'More Venues':
				await sitemapPage.followMoreVenuesLink();
				return;
			case 'More Cities':
				await sitemapPage.followMoreCitiesLink();
				return;
			default:
				await sitemapPage.assertMoreLinkNavigation(linkText);
		}
	},
);

Then(
	'the user sees the {string} heading',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, heading: string): Promise<void> {
		await getSitemapPage(this).assertHeadingVisible(heading);
	},
);

Then(
	'the user sees performer category sections',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertPerformerCategorySectionsVisible();
	},
);

Then(
	'the user sees the {string} sitemap section',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, sectionName: string): Promise<void> {
		await getSitemapPage(this).assertSectionVisible(sectionName);
	},
);

Then(
	'the user sees sitemap links for performers, venues, metros, and matchups',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertSitemapLinksForCoreSections();
	},
);

Then(
	'the user sees the sitemap URLs navigation',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertSitemapUrlsNavigationVisible();
	},
);

Then(
	'each sitemap link opens an internal the app route',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertEachSitemapUrlPointsToInternalAppRoute();
	},
);

Then(
	'each sitemap link belongs to the selected {string} category',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, category: string): Promise<void> {
		await getSitemapPage(this).assertEachSitemapUrlBelongsToCategory(category);
	},
);

Then(
	'the user sees the matching performer category sitemap page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(
			this,
		).assertMatchingPerformerCategorySitemapPageAppears();
	},
);

Then(
	'the user sees additional performer links for that category',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertAdditionalPerformerLinksForCategory();
	},
);

Then(
	'the user sees the {string} sitemap page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, heading: string): Promise<void> {
		await getSitemapPage(this).assertHeadingVisible(heading);
	},
);

Then(
	'the user sees venue links in the sitemap URLs navigation',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertVenueLinksInSitemapUrlsNavigation();
	},
);

Then(
	'the user sees city links in the sitemap URLs navigation',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertCityLinksInSitemapUrlsNavigation();
	},
);

Then(
	"the user doesn't see unavailable performer, venue, or city sections",
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertPageHidesUnavailableSections();
	},
);

Then(
	"the user doesn't see empty section lists",
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertPageRemainsReadableWithoutEmptyLists();
	},
);

Then(
	'the user sees the global header',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertGlobalHeaderVisible();
	},
);

Then(
	'the user sees the global footer',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertGlobalFooterVisible();
	},
);

Then(
	'the user sees the the app discovery recovery link',
	{ timeout: STEP_TIMEOUT },
	async function (this: World): Promise<void> {
		await getSitemapPage(this).assertAppDiscoveryRecoveryLinkVisible();
	},
);

Then(
	'the user sees a {string} heading and {string} recovery CTA',
	{ timeout: STEP_TIMEOUT },
	async function (
		this: World,
		heading: string,
		recoveryCta: string,
	): Promise<void> {
		await getSitemapPage(this).assertNotFoundHeadingAndRecoveryCta(
			heading,
			recoveryCta,
		);
	},
);
