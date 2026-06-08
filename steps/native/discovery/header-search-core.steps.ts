/**
 * @see {@link features/native/discovery/header-search.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	DEFAULT_TIMEOUT_MS,
	ensureNative,
	enterQuery,
	homePage,
	searchPage,
	state,
} from './header-search.context';

Given(
	'the native search bar labeled {string} appears',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchBarVisible();
	},
);

Given(
	'the native Discover screen renders within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(timeoutMs);
	},
);

Given('the native search bar appears', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifySearchBarVisible();
});

When(
	'the native user presses on the search bar',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).clickSearchBar();
	},
);

When(
	'the native user presses the search bar to open the overlay',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).clickSearchBar();
	},
);

When(
	'the native user enters {string} in the search bar',
	async function (this: World, query: string): Promise<void> {
		ensureNative(this);
		await enterQuery(this, query);
	},
);

When(
	'the native user types {string} in the search bar',
	async function (this: World, text: string): Promise<void> {
		ensureNative(this);
		const nextQuery = `${state(this).query}${text}`;
		await enterQuery(this, nextQuery);
	},
);

When(
	'the native user types {string} into the search bar',
	async function (this: World, text: string): Promise<void> {
		ensureNative(this);
		await enterQuery(this, text);
	},
);

When(
	'the native user enters a search query {string} in the search bar',
	async function (this: World, query: string): Promise<void> {
		ensureNative(this);
		await enterQuery(this, query);
	},
);

When('the native user clears the search bar', async function (this: World) {
	ensureNative(this);
	state(this).query = '';
	await searchPage(this).clearSearchBar();
});

When('the native user cancels the search', async function (this: World) {
	ensureNative(this);
	await searchPage(this).pressCloseButton();
});

When(
	'the native user leaves the search bar empty',
	async function (this: World) {
		ensureNative(this);
		state(this).query = '';
		await searchPage(this).clearSearchBar();
	},
);

When(
	'the native user leaves the search input empty',
	async function (this: World) {
		ensureNative(this);
		state(this).query = '';
		await searchPage(this).clearSearchBar();
	},
);

When(
	'the native user presses the {string} key',
	async function (this: World, keyName: string): Promise<void> {
		ensureNative(this);
		await this.adapter.pressKey?.(keyName);
	},
);

When(
	'the native user dismisses the virtual keyboard',
	async function (this: World) {
		ensureNative(this);
		await this.adapter.hideKeyboard?.();
	},
);

When(
	'the native user searches for {string} in the search bar',
	async function (this: World, query: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).clickSearchBar();
		await enterQuery(this, query);
	},
);

Then(
	'native search results related to {string} appear within {int} ms',
	async function (
		this: World,
		query: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		await searchPage(this).waitForSuggestions(query, timeoutMs);
	},
);

Then(
	'native search suggestions related to {string} appear within {int} ms',
	async function (
		this: World,
		query: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		await searchPage(this).waitForSuggestions(query, timeoutMs);
	},
);

Then(
	'native search suggestions update to show results related to {string} within {int} ms',
	async function (
		this: World,
		query: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		await searchPage(this).waitForSuggestions(query, timeoutMs);
	},
);

Then(
	'the native search suggestions update to show results related to {string} within {int} ms',
	async function (
		this: World,
		query: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		await searchPage(this).waitForSuggestions(query, timeoutMs);
	},
);

Then(
	'the native below message appears within {int} ms',
	async function (
		this: World,
		timeoutMs: number,
		expectedMessage: string,
	): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyNoResultsMessage(timeoutMs, expectedMessage);
	},
);

Then(
	'the native user returns to the default search screen',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySearchBarEmpty();
	},
);

Then('the native search overlay appears', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifySearchSuggestionsAppear(DEFAULT_TIMEOUT_MS);
});
