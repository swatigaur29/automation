/**
 * @see {@link features/native/discovery/event-page.feature}
 */

import { Given, When } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	ensureNative,
	homePage,
	openEntityPage,
	searchPage,
} from './event-page.context';

When(
	'the native user searches for {string}',
	async function (this: World, query: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).clickSearchBar();
		await searchPage(this).enterSearchQuery(query);
	},
);

When(
	'the native user chooses {string} from the search suggestions',
	async function (this: World, resultName: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).chooseSearchResult(resultName);
	},
);

When(
	'the native user chooses {string} from search results',
	async function (this: World, resultName: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).chooseSearchResult(resultName);
	},
);

Given(
	'the native user is on the Team page for {string}',
	async function (this: World, teamName: string): Promise<void> {
		ensureNative(this);
		await openEntityPage(this, 'team', teamName);
	},
);

Given(
	'the native user is on the Venue page for {string}',
	async function (this: World, venueName: string): Promise<void> {
		ensureNative(this);
		await openEntityPage(this, 'venue', venueName);
	},
);

Given(
	'the native user is on the {string} page for {string}',
	async function (
		this: World,
		pageType: string,
		entity: string,
	): Promise<void> {
		ensureNative(this);
		await openEntityPage(this, pageType, entity);
	},
);

Given(
	'the native user opens the {string} page for {string}',
	async function (
		this: World,
		pageType: string,
		entity: string,
	): Promise<void> {
		ensureNative(this);
		await openEntityPage(this, pageType, entity);
	},
);

Given(
	'the native user sets metro to {string}',
	async function (this: World, metro: string): Promise<void> {
		ensureNative(this);
		await homePage(this).selectMetro(metro);
	},
);
