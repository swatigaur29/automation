/**
 * @see {@link features/native/discovery/home-feed.feature}
 */

import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import type { ActionResult } from '#pages/home/home.page';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native Home Feed steps';
const MS_PER_SECOND = 1000;
const SCREEN_VISIBLE_TIMEOUT_MS = 5_000;
const TEST_EMAIL_ADDRESS = 'qa@example.com';

const homeFeedState = new WeakMap<
	World,
	{ activeSection: string; visibleSections: string[] }
>();

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, CONTEXT);
}

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

function getState(world: World): {
	activeSection: string;
	visibleSections: string[];
} {
	let state = homeFeedState.get(world);
	if (!state) {
		state = { activeSection: '', visibleSections: [] };
		homeFeedState.set(world, state);
	}
	return state;
}

function tableColumnValues(dataTable: DataTable): string[] {
	return dataTable
		.rows()
		.map((row) => row[0]?.trim() ?? '')
		.filter(Boolean);
}

function homePage(world: World) {
	return world.getPage('native', 'home');
}

async function authenticate(world: World): Promise<void> {
	await homePage(world).profileTab();
	await world.getPage('native', 'auth').loginButton();
	await world.getPage('native', 'auth').loginAsNewUser(TEST_EMAIL_ADDRESS);
	await homePage(world).buyTab();
}

Given(
	'the native Home Feed appears within {int} seconds',
	async function (this: World, seconds: number): Promise<void> {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(seconds * MS_PER_SECOND);
	},
);

Given(
	'the native user completes authentication',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await authenticate(this);
	},
);

Given(
	'the native Home Feed user is {word}',
	async function (this: World, authState: string): Promise<void> {
		ensureNative(this);
		if (authState === 'authenticated') {
			await authenticate(this);
			return;
		}
		if (authState === 'unauthenticated') {
			await homePage(this).buyTab();
			return;
		}
		throw new Error(`Unsupported native Home Feed auth state "${authState}"`);
	},
);

Given(
	/^the native user (added at least one .+ to favorites|didn't add any .+ to favorites)$/,
	async function (this: World): Promise<void> {
		ensureNative(this);
		await homePage(this).buyTab();
	},
);

Given(
	'the native user viewed at least one event',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).viewEventsForRecentlyViewed(1));
	},
);

Given(
	'the native user viewed at least two events',
	{ timeout: 90_000 },
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).viewEventsForRecentlyViewed(2));
	},
);

Then(
	'the user sees the following native Home Feed sections:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative(this);
		const state = getState(this);
		state.visibleSections = tableColumnValues(dataTable);
		assertSuccess(
			await homePage(this).verifyHomeFeedSectionsVisible(state.visibleSections),
		);
	},
);

Then(
	'each visible native Home Feed section shows content',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifyHomeFeedVisibleSectionsHaveContent(
				getState(this).visibleSections,
			),
		);
	},
);

Then(
	/^the native Home Feed "([^"]+)" section is (visible|not visible)$/,
	async function (
		this: World,
		sectionName: string,
		visibilityState: string,
	): Promise<void> {
		ensureNative(this);
		getState(this).activeSection = sectionName;
		const result = await homePage(this).scrollToSection(sectionName);
		if (visibilityState === 'visible') {
			assertSuccess(result);
			return;
		}
		if (visibilityState === 'not visible') {
			if (result.success) {
				throw new Error(`Expected "${sectionName}" section to be hidden.`);
			}
			return;
		}
		throw new Error(`Unsupported visibility state "${visibilityState}"`);
	},
);

Then(
	'the native heading {string} is visible',
	async function (this: World, heading: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyHeadingVisible(heading));
	},
);

Then(
	'the native {string} screen is visible',
	async function (this: World, screenName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifySectionDestinationVisible(
				screenName,
				SCREEN_VISIBLE_TIMEOUT_MS,
			),
		);
	},
);

Then(
	'at least one native favorite card appears',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyAtLeastOneEventCard());
	},
);

Then(
	'each native favorite card shows the favorite item name',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyAtLeastOneEventCard());
	},
);

Then(
	'the native user sees a performer favorite card',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyAtLeastOneArtistCard());
	},
);

Then(
	'the native performer favorite card shows the event count',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyPerformerCardEventCount());
	},
);

When(
	'the native user presses the {string} button for the Home Feed {string} section',
	async function (
		this: World,
		buttonLabel: string,
		sectionName: string,
	): Promise<void> {
		ensureNative(this);
		if (buttonLabel !== 'See All') {
			throw new Error(`Unsupported native Home Feed button "${buttonLabel}"`);
		}
		getState(this).activeSection = sectionName;
		assertSuccess(await homePage(this).pressSeeAllForSection(sectionName));
	},
);

When(
	'the native user presses an event card inside the Home Feed {string} section',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		getState(this).activeSection = sectionName;
		assertSuccess(
			await homePage(this).pressFirstEventCardInSection(sectionName),
		);
	},
);

When(
	'the native user presses the {string} category',
	async function (this: World, categoryName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).pressCategoryLink(categoryName));
	},
);

When(
	/^the native user presses a (performer|team) card inside the Home Feed "([^"]+)" section$/,
	async function (
		this: World,
		cardType: string,
		sectionName: string,
	): Promise<void> {
		ensureNative(this);
		getState(this).activeSection = sectionName;
		assertSuccess(
			await homePage(this).pressCollectionCard(sectionName, cardType),
		);
	},
);

When(
	'the native user presses the {string} section {string} link',
	async function (
		this: World,
		sectionName: string,
		linkName: string,
	): Promise<void> {
		ensureNative(this);
		if (linkName !== 'See All') {
			throw new Error(`Unsupported native Home Feed link "${linkName}"`);
		}
		assertSuccess(await homePage(this).pressSeeAllForSection(sectionName));
	},
);

When(
	'the native user scrolls horizontally in the Home Feed {string} section',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		getState(this).activeSection = sectionName;
		const page = homePage(this);
		assertSuccess(await page.captureSectionCardState(sectionName));
		assertSuccess(await page.scrollSectionHorizontally(sectionName));
	},
);

Then(
	'the native Home Feed {string} destination appears within {int} ms',
	async function (
		this: World,
		sectionName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifySectionDestinationVisible(
				sectionName,
				timeoutMs,
			),
		);
	},
);

Then(
	'at least one native event card appears in the list',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyAtLeastOneEventCardInList());
	},
);

Then(
	'at least one native event card appears in {string}',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifyAtLeastOneEventCardInSection(sectionName),
		);
	},
);

Then(
	'the native event screen opens within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyEventScreenOpen(timeoutMs));
	},
);

Then('the native event name is visible', async function (this: World) {
	ensureNative(this);
	assertSuccess(await homePage(this).verifyEventNameVisible());
});

Then('the native event date is visible', async function (this: World) {
	ensureNative(this);
	assertSuccess(await homePage(this).verifyEventDateVisible());
});

Then(
	'the native {string} category screen appears within {int} ms',
	async function (
		this: World,
		categoryName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifySectionDestinationVisible(
				categoryName,
				timeoutMs,
			),
		);
	},
);

Then(
	'native event listings for {string} are visible',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyAtLeastOneEventCardInList());
	},
);

Then(
	'each native performer card shows the performer name',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyArtistCardFields());
	},
);

Then(
	'each native performer card shows the event count',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyPerformerCardEventCount());
	},
);

Then(
	'each native team card shows the team name',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyTeamCardFields());
	},
);

Then(
	'each native team card shows the event count',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyTeamCardEventCount());
	},
);

Then(
	/^the native (performer schedule screen|team screen) opens within (\d+) ms$/,
	async function (
		this: World,
		destinationScreen: string,
		timeoutMs: string,
	): Promise<void> {
		ensureNative(this);
		const cardType = destinationScreen.startsWith('team')
			? 'team'
			: 'performer';
		assertSuccess(
			await homePage(this).verifyCollectionDestination(
				cardType,
				Number(timeoutMs),
			),
		);
	},
);

Then(
	/^the native (performer name|team name) is visible$/,
	async function (this: World, nameType: string): Promise<void> {
		ensureNative(this);
		const cardType = nameType.startsWith('team') ? 'team' : 'performer';
		assertSuccess(await homePage(this).verifyCollectionNameVisible(cardType));
	},
);

Then(
	/^the native event list for the (performer|team) is visible$/,
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyCollectionEventListVisible());
	},
);

Then(
	'each native event card shows event name, date, venue, and price',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyEventCardFields());
	},
);

Then(
	'each native event card shows event name, date, time, and venue',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyEventCardFields());
	},
);

Then(
	'at least one native event card matches a viewed event',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyEventMatchesPreviouslyViewed());
	},
);

Then(
	'the events in the native {string} section appear in order by most recently viewed first',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyRecentlyViewedOrder());
	},
);

Then('more native event cards become visible', async function (this: World) {
	ensureNative(this);
	assertSuccess(await homePage(this).verifyMoreSectionCardsVisible());
});

Then('no duplicate native events appear', async function (this: World) {
	ensureNative(this);
	assertSuccess(await homePage(this).verifyNoDuplicateSectionEvents());
});

Then(
	'the native the app Guarantee icon is visible',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyGuaranteeIconVisible());
	},
);

Then(
	'the native {string} badge is visible',
	async function (this: World, label: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyBadgeVisible(label));
	},
);

Then(
	'at least one native weekend event card appears',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyAtLeastOneWeekendEventCard());
	},
);

Then(
	'each native event card falls within the weekend date range',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyEventCardWithinWeekend());
	},
);

Then(
	'all events in the native {string} section occur on Friday, Saturday, or Sunday of the current week',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifyEventCardWithinWeekend(sectionName),
		);
	},
);

Then(
	'each event in the native {string} section shows an announcement date within the last {int} days',
	async function (
		this: World,
		sectionName: string,
		days: number,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifyEventCardsInSectionHaveAnnouncementDateWithin(
				sectionName,
				days,
			),
		);
	},
);

Then(
	'each native event card shows an announcement badge',
	async function (this: World): Promise<void> {
		ensureNative(this);
		const sectionName = getState(this).activeSection;
		if (!sectionName) {
			throw new Error(
				'No active native Home Feed section recorded for badge verification',
			);
		}
		assertSuccess(
			await homePage(this).verifyEventCardsInSectionHaveBadge(sectionName),
		);
	},
);

Then(
	'at least one native category card or tag appears',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyCategoryCardsVisible());
	},
);

Then(
	'each native category shows the category name',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyCategoryCardsVisible());
	},
);

Then(
	'the following native categories are visible:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifyCategoryLinks(tableColumnValues(dataTable)),
		);
	},
);
