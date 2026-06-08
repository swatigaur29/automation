/**
 * @see {@link features/native/discovery/event-page.feature}
 */

import { type DataTable, Then } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	assertSuccess,
	DEFAULT_TIMEOUT_MS,
	ensureNative,
	eventPage,
	tableValues,
	verifyEntityPage,
} from './event-page.context';

Then(
	'the native Team page for {string} is visible',
	async function (this: World, teamName: string): Promise<void> {
		ensureNative(this);
		await verifyEntityPage(this, 'team', teamName);
	},
);

Then(
	'the native Performer page for {string} is visible',
	async function (this: World, performer: string): Promise<void> {
		ensureNative(this);
		await verifyEntityPage(this, 'performer', performer);
	},
);

Then(
	'the native Venue page shows the name {string}',
	async function (this: World, venueName: string): Promise<void> {
		ensureNative(this);
		await verifyEntityPage(this, 'venue', venueName);
	},
);

Then(
	'the native header shows the team name {string}',
	async function (this: World, teamName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				teamName,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native team header ${teamName}`,
		);
	},
);

Then(
	'the native header shows {string}',
	async function (this: World, heading: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeTextStrict(
				heading,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native header ${heading}`,
		);
	},
);

Then(
	'a native background hero image for the team is visible',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeHeroImageVisible(DEFAULT_TIMEOUT_MS),
			'Expected native team hero context',
		);
	},
);

Then(
	'the native image of the performer or banner is visible',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeHeroImageVisible(DEFAULT_TIMEOUT_MS),
			'Expected native performer banner context',
		);
	},
);

Then(
	'the native venue banner image is visible',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeHeroImageVisible(DEFAULT_TIMEOUT_MS),
			'Expected native venue banner context',
		);
	},
);

Then(
	'the native event list is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['price'],
				timeoutMs,
			),
			'Expected native event list',
		);
	},
);

Then(
	'the native list is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['price'],
				timeoutMs,
			),
			'Expected native list',
		);
	},
);

Then(
	'the native {string} list is visible within {int} ms',
	async function (
		this: World,
		listName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				[listName, 'price'],
				timeoutMs,
			),
			`Expected native ${listName} list`,
		);
	},
);

Then(
	'each native event in the list shows:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				tableValues(dataTable),
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event list fields',
		);
	},
);

Then(
	'each native event row shows:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				tableValues(dataTable),
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event row fields',
		);
	},
);
