import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebHomePage } from '#pages/home/home.factories';
import type { ActionResult } from '#pages/home/home.page';
import type { World } from '#support/world';

const STEP_TIMEOUT_MS = 60_000;

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

Before({ tags: '@collections' }, async function (this: World): Promise<void> {
	if (!this.adapter) await this.init();
	this.setPage('web', 'home', createWebHomePage(this.adapter));
});

When(
	'the user opens the {string} collection page',
	{ timeout: STEP_TIMEOUT_MS },
	async function (this: World, collectionName: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').openCollectionPage(collectionName),
		);
	},
);

Then(
	'the user sees collection page title {string}',
	async function (this: World, title: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCollectionPageTitle(title),
		);
	},
);

Then(
	'the user sees the {string} collection route',
	async function (this: World, collectionName: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCollectionRoute(collectionName),
		);
	},
);

Then('the user sees collection metadata', async function (this: World) {
	assertSuccess(await this.getPage('web', 'home').verifyCollectionMetadata());
});

Then('the user sees the collection subtitle', async function (this: World) {
	assertSuccess(await this.getPage('web', 'home').verifyCollectionMetadata());
});

Then(
	'the user sees the collection event count label',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyCollectionMetadata());
	},
);

Then(
	'the user sees the collection date range label',
	async function (this: World): Promise<void> {
		assertSuccess(await this.getPage('web', 'home').verifyCollectionMetadata());
	},
);

Then(
	'the user sees at least {int} event card',
	async function (this: World, minimumCount: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyMinimumCollectionEventCards(
				minimumCount,
			),
		);
	},
);

When(
	'the user opens a collection page with no available events',
	{ timeout: STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).openCollectionPageWithNoAvailableEvents(),
		);
	},
);

Then(
	'the user sees the collection no events message',
	async function (this: World) {
		assertSuccess(
			await this.getPage('web', 'home').verifyNoCollectionEventsMessage(),
		);
	},
);

Then(
	'the user sees at least {int} related collection recommendation card',
	async function (this: World, minimumCount: number): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).verifyRelatedCollectionRecommendationCards(minimumCount),
		);
	},
);

Given(
	'the user sees a collection event load error',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').prepareCollectionEventLoadError(),
		);
	},
);

Then(
	'the user sees the collection load error message',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyCollectionLoadErrorMessage(),
		);
	},
);

When(
	'the user chooses the collection {string} button',
	async function (this: World, label: string): Promise<void> {
		if (label !== 'Try Again') {
			throw new Error(`Unsupported collection button "${label}"`);
		}
		assertSuccess(
			await this.getPage('web', 'home').chooseCollectionTryAgainButton(),
		);
	},
);

Then(
	"the collection load error message isn't visible",
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).verifyCollectionLoadErrorMessageHidden(),
		);
	},
);

Then(
	/^each collection event card shows (event name|date|venue|price)$/,
	async function (this: World, fieldName: string): Promise<void> {
		const fieldByStepText = {
			date: 'date',
			'event name': 'name',
			price: 'price',
			venue: 'venue',
		} as const;
		assertSuccess(
			await this.getPage('web', 'home').verifyCollectionEventCardField(
				fieldByStepText[fieldName as keyof typeof fieldByStepText],
			),
		);
	},
);

When(
	'the user chooses the first collection event card',
	{ timeout: STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').chooseFirstCollectionEventCard(),
		);
	},
);

Then(
	'the event listing page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyEventScreenOpen(timeoutMs),
		);
	},
);

Then(
	'the user sees the event listing page within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyEventScreenOpen(timeoutMs),
		);
	},
);

Then(
	'the event listing page title matches the chosen collection event',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).verifyEventListingTitleMatchesChosenCollectionEvent(),
		);
	},
);

Then(
	'the user sees the event listing page title matching the chosen collection event',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).verifyEventListingTitleMatchesChosenCollectionEvent(),
		);
	},
);

Then('the user sees category navigation', async function (this: World) {
	assertSuccess(await this.getPage('web', 'home').verifyCategoryNavigation());
});

Then(
	'the user sees a {string} navigation item',
	async function (this: World, label: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').verifyNavigationItem(label),
		);
	},
);

When('the user chooses the date filter', async function (this: World) {
	assertSuccess(await this.getPage('web', 'home').chooseDateFilter());
});

Then('the user sees date filter choices', async function (this: World) {
	assertSuccess(await this.getPage('web', 'home').verifyDateFilterChoices());
});

Then(
	'the user chooses the {string} date filter',
	async function (this: World, label: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'home').chooseDateFilterOption(label),
		);
	},
);

Then(
	'each collection event card date falls within the selected date range',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'web',
				'home',
			).verifyCollectionEventCardDatesWithinSelectedRange(),
		);
	},
);
