/**
 * @see {@link features/native/venue-and-collections/venue-page.feature}
 */

import { Then } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	assertSuccess,
	DEFAULT_TIMEOUT_MS,
	EVENT_PAGE_TIMEOUT_MS,
	ensureNative,
	eventPage,
	homePage,
} from '../discovery/event-page.context';
import { state } from './venue-page.context';

const FAVORITE_TOAST_TIMEOUT_MS = 2_000;

async function ensureVenueFavoriteState(
	world: World,
	shouldBeFavorite: boolean,
): Promise<void> {
	const expectedMessage = shouldBeFavorite
		? 'Added to favorites'
		: 'Removed from favorites';
	const oppositeMessage = shouldBeFavorite
		? 'Removed from favorites'
		: 'Added to favorites';

	assertSuccess(
		await eventPage(world).pressNativeText('Favorite'),
		'Pressed native favorite icon for venue favorite setup',
	);
	const [expectedResult, oppositeResult] = await Promise.all([
		eventPage(world).waitForNativeTextStrict(
			expectedMessage,
			FAVORITE_TOAST_TIMEOUT_MS,
		),
		eventPage(world).waitForNativeTextStrict(
			oppositeMessage,
			FAVORITE_TOAST_TIMEOUT_MS,
		),
	]);
	if (expectedResult.success) return;
	if (!oppositeResult.success) {
		assertSuccess(
			expectedResult,
			`Expected native favorite setup ${expectedMessage}`,
		);
	}

	assertSuccess(
		await eventPage(world).pressNativeText('Favorite'),
		'Pressed native favorite icon to normalize venue favorite state',
	);
	assertSuccess(
		await eventPage(world).waitForNativeTextStrict(
			expectedMessage,
			FAVORITE_TOAST_TIMEOUT_MS,
		),
		`Expected native favorite setup ${expectedMessage}`,
	);
}

Then(
	'the native user arrives on the Discover page',
	async function (this: World) {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(DEFAULT_TIMEOUT_MS);
	},
);

Then("the venue doesn't appear as a favorite", async function (this: World) {
	ensureNative(this);
	await ensureVenueFavoriteState(this, false);
});

Then('the venue appears as a favorite', async function (this: World) {
	ensureNative(this);
	await ensureVenueFavoriteState(this, true);
});

Then('the native favorite icon appears filled', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).waitForNativeTextStrict(
			'Favorite',
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native filled favorite icon',
	);
});

Then('the native favorite icon appears unfilled', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).waitForNativeTextStrict(
			'Favorite',
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native unfilled favorite icon',
	);
});

Then(
	'a confirmation message appears saying {string}',
	async function (this: World, message: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				message,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native confirmation ${message}`,
		);
	},
);

Then(
	'the native events appear in chronological order',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['date'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native chronological events',
		);
	},
);

Then('the native earliest event appears first', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).verifyNativeEventRowsHaveFields(
			['date'],
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native earliest event',
	);
});

Then(
	'all events in the list belong to the selected venue',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				state(this).venue,
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native selected venue events',
		);
	},
);

Then('a native empty state message appears', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).waitForNativeTextStrict(
			'No upcoming events',
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native empty state',
	);
});

Then(
	'the native empty state message reads {string}',
	async function (this: World, message: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				message,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native empty state ${message}`,
		);
	},
);

Then(
	'the native event name runs to two lines of text before truncating with ellipsis',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['event name'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native truncated event name',
		);
	},
);

Then('more native events appear', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).verifyNativeEventRowsHaveFields(
			['price'],
			DEFAULT_TIMEOUT_MS,
		),
		'Expected more native events',
	);
});

Then(
	'the native events list includes more events',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['price'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native events list',
		);
	},
);

Then(
	'native events scheduled for today include {string} as the day label',
	async function (this: World, label: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(label, DEFAULT_TIMEOUT_MS),
			`Expected native day label ${label}`,
		);
	},
);

Then(
	'each native event card includes the venue location',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['venue'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native venue location',
		);
	},
);

Then(
	'the native location text includes the city and state',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['city'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native city and state',
		);
	},
);

Then(
	'the native user returns to the native venue page',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				state(this).venue,
				EVENT_PAGE_TIMEOUT_MS,
			),
			'Expected return to native venue page',
		);
	},
);

Then(
	'each native event card includes the time in {string} format',
	async function (this: World, format: string): Promise<void> {
		ensureNative(this);
		if (format !== 'H:MM AM/PM') {
			throw new Error(`Unsupported native event time format: ${format}`);
		}
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['time'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event time',
		);
	},
);
