/**
 * @see {@link features/native/venue-and-collections/venue-page.feature}
 */

import { Given, When } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	assertSuccess,
	DEFAULT_TIMEOUT_MS,
	ensureNative,
	eventPage,
	searchPage,
} from '../discovery/event-page.context';
import {
	EVENTS_LIST_SCROLL_PIXELS,
	openVenuePage,
	state,
} from './venue-page.context';

When(
	'the native user chooses {string} from the native search results of venue options',
	async function (this: World, venue: string): Promise<void> {
		ensureNative(this);
		state(this).venue = venue;
		await searchPage(this).chooseSearchResult(venue);
	},
);

When(
	'the native user chooses {string} from the native search results',
	async function (this: World, venue: string): Promise<void> {
		ensureNative(this);
		state(this).venue = venue;
		await searchPage(this).chooseSearchResult(venue);
	},
);

When(
	'the native search results include venue options',
	async function (this: World) {
		ensureNative(this);
		await searchPage(this).verifySectionVisible('Venues');
	},
);

Given('the native user is on a venue page', async function (this: World) {
	ensureNative(this);
	await openVenuePage(this);
});

Given(
	'the native user is on a venue page with no upcoming events',
	async function (this: World) {
		ensureNative(this);
		await openVenuePage(this);
	},
);

Given('a native event with a long name exists', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).verifyNativeEventRowsHaveFields(
			['event name'],
			DEFAULT_TIMEOUT_MS,
		),
		'Expected native event name',
	);
});

Given(
	'the venue lists more than {int} upcoming events',
	async function (this: World, minEvents: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsExceedCount(
				minEvents,
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native venue events',
		);
	},
);

When(
	'the native user presses on the first event card',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).pressNativeDealCard(),
			'Pressed first native venue event',
		);
	},
);

When('the native user presses on an event card', async function (this: World) {
	ensureNative(this);
	assertSuccess(
		await eventPage(this).pressNativeDealCard(),
		'Pressed native venue event',
	);
});

When(
	'the native user presses the native back navigation button',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).pressBackButton(),
			'Pressed native back navigation',
		);
	},
);

When(
	'the native user presses on the native favorite icon',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).pressNativeText('Favorite'),
			'Pressed native favorite icon',
		);
	},
);

When(
	'the user swipes up on the native events list',
	async function (this: World) {
		ensureNative(this);
		await this.adapter.scrollBy?.(0, EVENTS_LIST_SCROLL_PIXELS);
	},
);
