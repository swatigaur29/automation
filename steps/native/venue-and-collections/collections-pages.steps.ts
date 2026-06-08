/**
 * @see {@link features/native/venue-and-collections/collections-pages.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const COLLECTIONS_CONTEXT = 'Native collections page steps';
const DEFAULT_TIMEOUT_MS = 5_000;

// cspell:ignore Blackhawks
const TEAM_LEAGUES: Record<string, string> = {
	'Chicago Blackhawks': 'NHL',
	'Dallas Cowboys': 'NFL',
	'LA Galaxy': 'MLS',
	'Los Angeles Lakers': 'NBA',
	'San Francisco Giants': 'MLB',
};

const scenarioTeamNames = new WeakMap<World, string>();

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, COLLECTIONS_CONTEXT);
}

function homePage(world: World) {
	return world.getPage('native', 'home');
}

function teamName(world: World): string {
	const name = scenarioTeamNames.get(world);
	if (!name) {
		throw new Error('No native collection team name stored for this scenario.');
	}
	return name;
}

function leagueName(world: World): string {
	const league = TEAM_LEAGUES[teamName(world)];
	if (!league) {
		throw new Error(
			`No native collection league stored for ${teamName(world)}.`,
		);
	}
	return league;
}

Given('the Discover page appears', async function (this: World) {
	ensureNative(this);
	await homePage(this).waitForDiscoverPage(DEFAULT_TIMEOUT_MS);
});

Given(
	'the user is on the schedule page for {string}',
	async function (this: World, selectedTeamName: string) {
		ensureNative(this);
		scenarioTeamNames.set(this, selectedTeamName);
		await homePage(this).openSchedulePageFor(selectedTeamName);
	},
);

Given(
	'the user opens a deep link to the schedule page for {string}',
	async function (this: World, selectedTeamName: string) {
		ensureNative(this);
		scenarioTeamNames.set(this, selectedTeamName);
		await homePage(this).openScheduleDeepLinkFor(selectedTeamName);
	},
);

When('the user views the schedule page', function (this: World) {
	ensureNative(this);
});

When('the user views the event list', function (this: World) {
	ensureNative(this);
});

When('the schedule page appears', async function (this: World) {
	ensureNative(this);
	await homePage(this).waitForScheduleText(teamName(this), DEFAULT_TIMEOUT_MS);
});

Then(
	'the {string} tab appears within {int} ms',
	async function (this: World, tabName: string, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleTab(tabName, timeoutMs);
	},
);

Then(
	'the {string} tab appears selected within {int} ms',
	async function (this: World, tabName: string, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForSelectedScheduleTab(tabName, timeoutMs);
	},
);

Then(
	'the schedule page appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleText(teamName(this), timeoutMs);
	},
);

Then(
	'the team name appears prominently in the schedule page header within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleText(teamName(this), timeoutMs);
	},
);

Then(
	'the team logo or image appears in the schedule page header within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleHeaderImage(timeoutMs);
	},
);

Then(
	'the league name appears in the schedule page header within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleText(leagueName(this), timeoutMs);
	},
);

Then(
	'the {string} league badge appears within {int} ms',
	async function (this: World, expectedLeagueName: string, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleText(expectedLeagueName, timeoutMs);
	},
);

Then(
	'the correct league name appears on the league badge within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleText(leagueName(this), timeoutMs);
	},
);

Then(
	'at least one event card appears within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventCard(timeoutMs);
	},
);

Then(
	'each event card shows a date within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventDate(timeoutMs);
	},
);

Then(
	'each event card shows a weekday within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventDay(timeoutMs);
	},
);

Then(
	'each event card shows a name within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventName(timeoutMs);
	},
);

Then(
	'priced cards show a price within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventPrice(timeoutMs);
	},
);

Then(
	'each event card shows a time within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventTime(timeoutMs);
	},
);

Then(
	'each event card shows a location within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventLocation(timeoutMs);
	},
);

Then(
	'the events appear sorted chronologically by date within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForScheduleEventsSortedByDate(timeoutMs);
	},
);

Then(
	'the earliest upcoming event appears first within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await homePage(this).waitForEarliestScheduleEventFirst(timeoutMs);
	},
);
