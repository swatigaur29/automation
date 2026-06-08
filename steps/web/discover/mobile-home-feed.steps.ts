import { Before, type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { createWebHomePage } from '#pages/home/home.factories';
import {
	type ActionResult,
	HOME_VISIT_STEP_TIMEOUT_MS,
} from '#pages/home/home.page';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

const MS_PER_SECOND = 1000;
const homeFeedState = new WeakMap<
	World,
	{ activeSection: string; visibleSections: string[] }
>();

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

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

function tableColumnValues(dataTable: DataTable): string[] {
	return dataTable
		.rows()
		.map((row) => row[0]?.trim() ?? '')
		.filter(Boolean);
}

Before({ tags: '@mobile-web' }, async function (this: World): Promise<void> {
	homeFeedState.set(this, { activeSection: '', visibleSections: [] });

	if (RUNTIME.webFormFactor !== 'mobile') {
		throw new Error(
			'@mobile-web scenarios must run with WEB_FORM_FACTOR=mobile',
		);
	}

	if (!this.adapter) {
		await this.init();
	}
	this.setPage('web', 'home', createWebHomePage(this.adapter));
});

Given(
	'the user opens the mobile web Home Feed',
	{ timeout: HOME_VISIT_STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const homePage = this.getPage('web', 'home');
		assertSuccess(await homePage.visit());
		await homePage.dismissBlockingModalIfPresent();
	},
);

Given(
	'the mobile web Home Feed appears within {int} seconds',
	async function (this: World, seconds: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyPageTitleIncludes(
				'the app',
				seconds * MS_PER_SECOND,
			),
		);
	},
);

Given(
	'the Discover screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyPageTitleIncludes(
				'the app',
				timeoutMs,
			),
		);
	},
);

Given(
	'the mobile web Home Feed {string} section is visible',
	async function (this: World, sectionName: string): Promise<void> {
		getState(this).activeSection = sectionName;
		assertSuccess(
			await this.getPage('web', 'home').scrollToSection(sectionName),
		);
	},
);

Then(
	'the user sees the following mobile web Home Feed sections:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		const state = getState(this);
		state.visibleSections = tableColumnValues(dataTable);
		assertSuccess(
			await this.getPage('web', 'home').verifyHomeFeedSectionsVisible(
				state.visibleSections,
			),
		);
	},
);

Then(
	'each visible mobile web Home Feed section shows content',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).verifyHomeFeedVisibleSectionsHaveContent(
				getState(this).visibleSections,
			),
		);
	},
);

When(
	'the user presses the {string} button for the mobile web Home Feed {string} section',
	async function (
		this: World,
		label: string,
		sectionName: string,
	): Promise<void> {
		if (label !== 'See All') {
			throw new Error(`Unsupported Home Feed button "${label}"`);
		}
		getState(this).activeSection = sectionName;
		assertSuccess(
			await this.getPage('web', 'home').pressSeeAllForSection(sectionName),
		);
	},
);

Then(
	'the mobile web Home Feed {string} destination appears within {int} ms',
	async function (
		this: World,
		sectionName: string,
		timeoutMs: number,
	): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifySectionDestinationVisible(
				sectionName,
				timeoutMs,
			),
		);
	},
);

Then(
	'the mobile web {string} collection route and heading appear within {int} ms',
	async function (
		this: World,
		sectionName: string,
		timeoutMs: number,
	): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifySectionDestinationVisible(
				sectionName,
				timeoutMs,
			),
		);
	},
);

Then(
	'the user sees the mobile web {string} collection route and heading within {int} ms',
	async function (
		this: World,
		sectionName: string,
		timeoutMs: number,
	): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifySectionDestinationVisible(
				sectionName,
				timeoutMs,
			),
		);
	},
);

Then(
	'at least one mobile web event card appears in the list',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyAtLeastOneEventCardInList(),
		);
	},
);

Then(
	'the user sees at least one mobile web event card in the list',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyAtLeastOneEventCardInList(),
		);
	},
);

When(
	'the user presses an event card inside the mobile web Home Feed {string} section',
	async function (this: World, sectionName: string): Promise<void> {
		getState(this).activeSection = sectionName;
		assertSuccess(
			await this.getPage('web', 'home').pressFirstEventCardInSection(
				sectionName,
			),
		);
	},
);

Then(
	'the mobile web event screen opens within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyEventScreenOpen(timeoutMs),
		);
	},
);

Then(
	'the mobile web event detail route and event heading appear within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyEventScreenOpen(timeoutMs),
		);
	},
);

Then(
	'the mobile web event name is visible',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyEventNameVisible());
	},
);

Then(
	'the mobile web event date is visible',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyEventDateVisible());
	},
);

Then(
	'each mobile web performer card shows the performer name',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyArtistCardFields());
	},
);

Then(
	'each mobile web performer card shows the event count',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyPerformerCardEventCount(),
		);
	},
);

Then(
	'each mobile web team card shows the team name',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyTeamCardFields());
	},
);

Then(
	'each mobile web team card shows the event count',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyTeamCardEventCount());
	},
);

When(
	/^the user presses a mobile web (performer|team) card inside the "([^"]+)" section$/,
	async function (
		this: World,
		cardType: string,
		sectionName: string,
	): Promise<void> {
		getState(this).activeSection = sectionName;
		assertSuccess(
			await this.getPage('web', 'home').pressCollectionCard(
				sectionName,
				cardType,
			),
		);
	},
);

Then(
	/^the mobile web (performer schedule screen|team screen) opens within (\d+) ms$/,
	async function (
		this: World,
		destinationScreen: string,
		timeoutMs: string,
	): Promise<void> {
		const cardType = destinationScreen.startsWith('team')
			? 'team'
			: 'performer';
		assertSuccess(
			await this.getPage('web', 'home').verifyCollectionDestination(
				cardType,
				Number(timeoutMs),
			),
		);
	},
);

Then(
	/^the mobile web (performer name|team name) is visible$/,
	async function (this: World, nameType: string): Promise<void> {
		const cardType = nameType.startsWith('team') ? 'team' : 'performer';
		assertSuccess(
			await this.getPage('web', 'home').verifyCollectionNameVisible(cardType),
		);
	},
);

Then(
	/^the mobile web event list for the (performer|team) is visible$/,
	async function (this: World, _kind: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCollectionEventListVisible(),
		);
	},
);

Given(
	'the user viewed at least one mobile web event',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').viewEventsForRecentlyViewed(1),
		);
	},
);

Given(
	'the user viewed at least two mobile web events',
	{ timeout: 90_000 },
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').viewEventsForRecentlyViewed(2),
		);
	},
);

Then(
	'at least one mobile web event card appears in {string}',
	async function (this: World, sectionName: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyAtLeastOneEventCardInSection(
				sectionName,
			),
		);
	},
);

Then(
	'each mobile web event card shows event name, date, venue, and price',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyEventCardFields());
	},
);

Then(
	'each mobile web event card shows the event name, date, venue, and price',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyEventCardFields());
	},
);

Then(
	'at least one mobile web event card matches a viewed event',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyEventMatchesPreviouslyViewed(),
		);
	},
);

Then(
	'the events in the mobile web Recently Viewed section appear in order by most recently viewed first',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyRecentlyViewedOrder(),
		);
	},
);

Then(
	'the mobile web Home Feed {string} empty state shows message {string}',
	async function (
		this: World,
		sectionName: string,
		message: string,
	): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifySectionEmptyStateMessage(
				sectionName,
				message,
			),
		);
	},
);

When(
	'the user scrolls horizontally in the mobile web Home Feed {string} section',
	async function (this: World, sectionName: string): Promise<void> {
		getState(this).activeSection = sectionName;
		const homePage = this.getPage('web', 'home');
		assertSuccess(await homePage.captureSectionCardState(sectionName));
		assertSuccess(await homePage.scrollSectionHorizontally(sectionName));
	},
);

Then(
	'more mobile web event cards become visible',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyMoreSectionCardsVisible(
				getState(this).activeSection,
			),
		);
	},
);

Then(
	'no duplicate mobile web events appear',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyNoDuplicateSectionEvents(
				getState(this).activeSection,
			),
		);
	},
);

Then(
	'the mobile web the app Guarantee icon is visible',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyGuaranteeIconVisible(),
		);
	},
);

Then(
	'the mobile web {string} badge is visible',
	async function (this: World, label: string): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyBadgeVisible(label));
	},
);

Then(
	'at least one mobile web weekend event card appears',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyAtLeastOneWeekendEventCard(),
		);
	},
);

Then(
	'each mobile web event card falls within the weekend date range',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyEventCardWithinWeekend(),
		);
	},
);

Then(
	'all events in the mobile web {string} section occur on Friday, Saturday, or Sunday of the current week',
	async function (this: World, sectionName: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyEventCardWithinWeekend(
				sectionName,
			),
		);
	},
);

Then(
	'each mobile web event card shows event name, date, time, and venue',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyEventCardFields());
	},
);

Then(
	'each event in the mobile web {string} section shows an announcement date within the last {int} days',
	async function (
		this: World,
		sectionName: string,
		days: number,
	): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).verifyEventCardsInSectionHaveAnnouncementDateWithin(sectionName, days),
		);
	},
);

Then(
	'each mobile web event card shows an announcement badge',
	async function (this: World): Promise<void> {
		const sectionName = getState(this).activeSection;
		if (!sectionName) {
			throw new Error(
				'No active Home Feed section recorded for badge verification',
			);
		}
		assertSuccess(
			await this.getPage('web', 'home').verifyEventCardsInSectionHaveBadge(
				sectionName,
			),
		);
	},
);

Then(
	'at least one mobile web category card or tag appears',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryCardsVisible(),
		);
	},
);

Then(
	'each mobile web category shows the category name',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryCardsVisible(),
		);
	},
);

Then(
	'the following mobile web categories are visible:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryLinks(
				tableColumnValues(dataTable),
			),
		);
	},
);

When(
	'the mobile web user presses the {string} tab',
	async function (this: World, categoryName: string): Promise<void> {
		getState(this).activeSection = categoryName;
		assertSuccess(
			await this.getPage('web', 'home').pressHomeCategoryTab(categoryName),
		);
	},
);

Then(
	'the event feed refreshes within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const activeSection = getState(this).activeSection;
		if (activeSection) {
			assertSuccess(
				await this.getPage('web', 'home').verifyCategoryFeedHasVisibleEvents(
					activeSection,
					timeoutMs,
				),
			);
			return;
		}
		assertSuccess(
			await this.getPage('web', 'home').verifyHomeFeedRefreshed(timeoutMs),
		);
	},
);

Then(
	'the {string} category feed shows visible events',
	async function (this: World, categoryName: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryFeedHasVisibleEvents(
				categoryName,
			),
		);
	},
);

Then('at least one event appears', async function (this: World): Promise<void> {
	assertSuccess(
		await this.getPage('web', 'home').verifyHomeFeedRefreshed(
			HOME_VISIT_STEP_TIMEOUT_MS,
		),
	);
});

Then(
	'the Music tab appears as the active tab',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryTabSelected('Music'),
		);
	},
);

Then(
	'the Sports tab appears as an inactive tab',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryTabInactive('Sports'),
		);
	},
);

Then(
	'the Shows tab appears as an inactive tab',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryTabInactive('Shows'),
		);
	},
);

Given(
	'the user opens the Event details screen',
	async function (this: World): Promise<void> {
		const activeSection = getState(this).activeSection;
		if (activeSection) {
			assertSuccess(
				await this.getPage('web', 'home').pressFirstEventCardInCategoryFeed(
					activeSection,
				),
			);
			return;
		}
		assertSuccess(
			await this.getPage('web', 'home').pressFirstEventCardInSection(
				'Popular Events',
			),
		);
	},
);

When(
	'the user returns to the Home screen',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').pressBackButton());
	},
);

Then(
	'the Sports tab remains selected',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCategoryTabSelected('Sports'),
		);
	},
);
