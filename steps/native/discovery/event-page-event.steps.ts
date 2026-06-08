/**
 * @see {@link features/native/discovery/event-page.feature}
 */

import { type DataTable, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	assertSuccess,
	DEFAULT_TIMEOUT_MS,
	EVENT_PAGE_TIMEOUT_MS,
	ensureNative,
	eventPage,
	homePage,
	tableValues,
} from './event-page.context';

When(
	'the native user presses on the first event in the list',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).pressNativeDealCard(),
			'Pressed first native event',
		);
	},
);

When('the native user presses an event', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).pressNativeDealCard(),
		'Pressed native event',
	);
});

When('the native user presses the back button', async function (this: World) {
	ensureNative(this);
	assertSuccess(await eventPage(this).pressBackButton(), 'Pressed back button');
});

Then(
	'the native Event page opens within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeEventScreen(timeoutMs),
			'Expected native event page',
		);
	},
);

Then(
	'the native Event page shows:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				tableValues(dataTable),
				EVENT_PAGE_TIMEOUT_MS,
			),
			'Expected native event page fields',
		);
	},
);

Then('the native back button is visible', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).verifyNativeBackButtonVisible(DEFAULT_TIMEOUT_MS),
		'Expected native back button',
	);
});

Then(
	'the native event title, listings, date, time, venue, and price match the selected event',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['listings', 'date', 'time', 'venue', 'price'],
				EVENT_PAGE_TIMEOUT_MS,
			),
			'Expected native selected event details',
		);
	},
);

Then(
	'the native user returns to the {string} within {int} ms',
	async function (
		this: World,
		previousPage: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		if (previousPage.toLowerCase().includes('discover')) {
			await homePage(this).waitForDiscoverPage(timeoutMs);
			return;
		}
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(previousPage, timeoutMs),
			`Expected return to ${previousPage}`,
		);
	},
);

Then(
	'all native listed events have metro equal to {string}',
	async function (this: World, metro: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(metro, DEFAULT_TIMEOUT_MS),
			`Expected listed events for ${metro}`,
		);
	},
);
