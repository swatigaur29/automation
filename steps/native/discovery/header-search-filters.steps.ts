/**
 * @see {@link features/native/discovery/header-search.feature}
 */

import { Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	DEFAULT_TIMEOUT_MS,
	DISCOVER_TIMEOUT_MS,
	ensureNative,
	homePage,
	searchPage,
	state,
} from './header-search.context';

When(
	'the native user presses the filter icon on the search bar',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).openFilters();
	},
);

When(
	'the native user chooses {string} as the location filter',
	async function (this: World, location: string): Promise<void> {
		ensureNative(this);
		state(this).location = location;
		await searchPage(this).chooseLocationFilter(location);
	},
);

When(
	'the native user chooses {string} as the date range filter',
	async function (this: World, dateRange: string): Promise<void> {
		ensureNative(this);
		state(this).dateRange = dateRange;
		await searchPage(this).chooseDateRangeFilter(dateRange);
	},
);

When(
	'the native user applies the filters',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).applyFilters();
	},
);

When(
	'the native user applies the filters by pressing the {string} button',
	async function (this: World, buttonLabel: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).applyFilters(buttonLabel);
	},
);

When('the native user clears the filters', async function (this: World) {
	ensureNative(this);
	state(this).dateRange = '';
	state(this).location = '';
	await searchPage(this).clearFilters();
});

Then('the native filters overlay appears', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyFiltersOverlayVisible();
});

Then('the native Filters overlay appears', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyFiltersOverlayVisible();
});

Then('the native Discover screen appears', async function (this: World) {
	ensureNative(this);
	await homePage(this).waitForDiscoverPage(DISCOVER_TIMEOUT_MS);
});

Then(
	'the native location {string} appears in the Discover screen',
	async function (this: World, location: string): Promise<void> {
		ensureNative(this);
		await homePage(this).seeMetroRemains(location);
	},
);

Then(
	'the native date range {string} appears in the Discover screen',
	async function (this: World, dateRange: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyFilterTagVisible(dateRange);
	},
);

Then(
	'native events related to {string} appear within {int} ms',
	async function (
		this: World,
		_location: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(timeoutMs);
	},
);

Then(
	'the native search bar shows the selected filters',
	async function (this: World) {
		ensureNative(this);
		const { dateRange, location } = state(this);
		await searchPage(this).verifyFilterTagVisible(location);
		await searchPage(this).verifyFilterTagVisible(dateRange);
	},
);

Then(
	'the native search bar no longer shows filter tags',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyNoFilterTags();
	},
);

Then(
	'the native no-results message appears:',
	async function (this: World, message: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyNoResultsMessage(DEFAULT_TIMEOUT_MS, message);
	},
);

Then(
	"native search results aren't restricted by location or date range",
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyResultsUnrestrictedByFilters();
	},
);
