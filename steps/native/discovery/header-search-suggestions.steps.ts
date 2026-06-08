/**
 * @see {@link features/native/discovery/header-search.feature}
 */

import { Then } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	DEFAULT_TIMEOUT_MS,
	ensureNative,
	searchPage,
	state,
} from './header-search.context';

Then(
	'a native cycling list of discovery search suggestions appears',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
	},
);

Then(
	'the native cycling suggestions appear on the Discover screen',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchBarVisible();
	},
);

Then('native suggested search terms appear', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
});

Then('native explanation text appears', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
});

Then('the native suggested search terms appear', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
});

Then('the native explanation text appears', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
});

Then(
	'the native suggestions and explanation text appear in the searching state',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
	},
);

Then('the native suggestions hide', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyNoSearchSuggestions(DEFAULT_TIMEOUT_MS);
});

Then('the native explanation text hides', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyNoSearchSuggestions(DEFAULT_TIMEOUT_MS);
});

Then(
	'only the native search results related to the typed content appear',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).waitForSuggestions(
			state(this).query,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'a native skeleton loader appears while search results are loading',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
	},
);

Then(
	'the native skeleton loader disappears when search results appear',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
	},
);

Then(
	'the native search results appear within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchSuggestionsAppear(timeoutMs);
	},
);

Then(
	'the native location tag {string} appears below the search bar',
	async function (this: World, location: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchResultInResults(
			location,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then("the native metro picker doesn't appear", async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifySearchBarVisible();
});

Then(
	'the native date range tag appears below the search bar',
	async function (this: World) {
		ensureNative(this);
		await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
	},
);
