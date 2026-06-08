import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { createNativeEventPage } from '#pages/event/event.factories';
import type { ActionResult } from '#pages/event/event.page';
import type { World } from '#support/world';

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

function tableColumnValues(dataTable: DataTable): string[] {
	return dataTable
		.rows()
		.map((row) => row[0]?.trim() ?? '')
		.filter(Boolean);
}

Given(
	'the user is on an event screen with listings',
	{ timeout: 90_000 },
	async function (this: World): Promise<void> {
		this.setPage('native', 'event', createNativeEventPage(this.adapter));
		assertSuccess(
			await this.getPage(
				'native',
				'event',
			).navigateToDeterministicEventWithListings(),
		);
	},
);

Given('the user opens list view', async function (this: World): Promise<void> {
	assertSuccess(await this.getPage('native', 'event').openListView());
});

Then(
	'the cheapest listing anchor is visible at the top of list view',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyCheapestListingAnchorAtTop(),
		);
	},
);

Then(
	'the cheapest listing anchor price matches the lowest listing price in the list',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'native',
				'event',
			).verifyCheapestListingAnchorPriceMatchesLowest(),
		);
	},
);

Then(
	'the anchor price matches the lowest listing price for the event',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'native',
				'event',
			).verifyCheapestListingAnchorPriceMatchesLowest(),
		);
	},
);

Then(
	'the cheapest listing anchor shows:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyCheapestListingAnchorElements(
				tableColumnValues(dataTable),
			),
		);
	},
);

Then(
	'the remaining listings keep the default list order below the anchor',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyRemainingListingsKeepOrder(),
		);
	},
);

Then(
	'the anchor action shows {string}',
	async function (this: World, actionText: string): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyAnchorActionShows(actionText),
		);
	},
);

Then(
	'the first listing in list view is the cheapest listing anchor',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyCheapestListingAnchorAtTop(),
		);
	},
);

Then(
	'the next listing begins the standard list results',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'native',
				'event',
			).verifyNextListingBeginsStandardResults(),
		);
	},
);

Then(
	'the cheapest listing card also appears in its normal sorted position when list sorting includes it',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'native',
				'event',
			).verifyCheapestListingAppearsInSortedPosition(),
		);
	},
);

Then(
	'all listing prices use the same fee presentation',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyConsistentFeePresentation(),
		);
	},
);

When(
	'the user presses the cheapest listing anchor',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').pressCheapestListingAnchor(),
		);
	},
);

Then(
	/^the user is on the (checkout path|listing details screen)$/,
	async function (this: World, destination: string): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyCheapestListingDestination(
				destination,
			),
		);
	},
);

Then(
	'the selected listing details match the cheapest listing anchor',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'native',
				'event',
			).verifySelectedListingMatchesAnchor(),
		);
	},
);

Then(
	'the user sees the cheapest listing details:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyListingDetailElements(
				tableColumnValues(dataTable),
			),
		);
	},
);

When('the user presses back', async function (this: World): Promise<void> {
	assertSuccess(await this.getPage('native', 'event').pressBack());
});

Then(
	'the user returns to list view',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyListViewVisible(),
		);
	},
);

Then(
	'the cheapest listing anchor remains visible at the top',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('native', 'event').verifyCheapestListingAnchorAtTop(),
		);
	},
);

Then(
	'the selected listing remains the lowest priced listing',
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage(
				'native',
				'event',
			).verifyCheapestListingAnchorPriceMatchesLowest(),
		);
	},
);
