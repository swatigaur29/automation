/**
 * @see {@link features/native/venue-and-collections/venue-page.feature}
 */

import { Then } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	assertSuccess,
	DEFAULT_TIMEOUT_MS,
	ensureNative,
	eventPage,
} from '../discovery/event-page.context';
import { state } from './venue-page.context';

Then(
	'the native venue page renders within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				state(this).venue,
				timeoutMs,
			),
			'Expected native venue page',
		);
	},
);

Then(
	'the native venue page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				state(this).venue,
				timeoutMs,
			),
			'Expected native venue page',
		);
	},
);

Then('the native venue name appears', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).waitForNativeTextStrict(
			state(this).venue,
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native venue name',
	);
});

Then(
	'the native venue name matches {string}',
	async function (this: World, venue: string) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(venue, DEFAULT_TIMEOUT_MS),
			`Expected native venue name ${venue}`,
		);
	},
);

Then('the native back navigation button appears', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).verifyNativeBackButtonVisible(DEFAULT_TIMEOUT_MS),
		'Expected native back navigation button',
	);
});

Then('the native favorite icon appears', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).waitForNativeTextStrict(
			'Favorite',
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native favorite icon',
	);
});

Then('the {string} tab appears', async function (this: World, tabName: string) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).waitForNativeTextStrict(tabName, DEFAULT_TIMEOUT_MS),
		`Expected native ${tabName} tab`,
	);
});

Then(
	'the {string} tab appears selected by default',
	async function (this: World, tabName: string) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				tabName,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native ${tabName} selected tab`,
		);
	},
);

Then(
	'the {string} tab appears selected',
	async function (this: World, tabName: string) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				tabName,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native ${tabName} selected tab`,
		);
	},
);

Then('the native upcoming events list appears', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).verifyNativeEventRowsHaveFields(
			['price'],
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native upcoming events list',
	);
});
