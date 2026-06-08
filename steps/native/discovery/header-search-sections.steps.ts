/**
 * @see {@link features/native/discovery/header-search.feature}
 */

import { Then } from '@cucumber/cucumber';
import type { World } from '#support/world';
import { ensureNative, searchPage } from './header-search.context';

Then(
	'{string} appears under the native {string} section',
	async function (
		this: World,
		query: string,
		sectionName: string,
	): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyResultInSection(query, sectionName);
	},
);

Then(
	'related native events for {string} appear in the events section',
	async function (this: World, query: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyRelatedEventsVisible(query);
	},
);

Then(
	'the native section {string} appears',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySectionVisible(sectionName);
	},
);

Then(
	'the native {string} section appears',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifySectionVisible(sectionName);
	},
);

Then(
	'the native section shows the most recent events viewed by the user',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyRecentlyViewedEventsContent();
	},
);

Then(
	'each native event shows date, time, location',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyPopularEventsSection();
	},
);

Then(
	"the native {string} section lists teams relevant to the user's selected metro",
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyTeamsNearYouRelevant(sectionName, '');
	},
);

Then('each native team appears as a pill', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyTeamTagsVisible();
});

Then('the native user presses on a team pill', async function (this: World) {
	ensureNative(this);
	await searchPage(this).clickTeamTag();
});

Then(
	"the native user arrives at that performer's schedule screen",
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyTeamPageHeader();
	},
);

Then(
	'the native {string} section lists trending local events',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyPopularEventsSection(sectionName);
	},
);

Then(
	'each native card shows event name',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await searchPage(this).verifyEventCardField('event name');
	},
);

Then('each native card shows date', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyEventCardField('date');
});

Then('each native card shows time', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyEventCardField('time');
});

Then('each native card shows location', async function (this: World) {
	ensureNative(this);
	await searchPage(this).verifyEventCardField('location');
});
