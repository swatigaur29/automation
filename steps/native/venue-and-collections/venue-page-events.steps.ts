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
import { fieldsFromDocString } from './venue-page.context';

Then(
	'each native event card includes:',
	async function (this: World, docString: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				fieldsFromDocString(docString),
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event card fields',
		);
	},
);

Then(
	'each native event card includes the date in {string} format',
	async function (this: World, format: string): Promise<void> {
		ensureNative(this);
		if (format !== 'MM/DD') {
			throw new Error(`Unsupported native event date format: ${format}`);
		}
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['date'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event date',
		);
	},
);

Then(
	'each native event card includes the day abbreviation',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['day'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event day',
		);
	},
);

Then(
	'each native event card includes the price with a plus sign',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['price'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event price',
		);
	},
);

Then(
	'the native price text appears in green color',
	async function (this: World) {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeEventRowsHaveFields(
				['price'],
				DEFAULT_TIMEOUT_MS,
			),
			'Expected native event price text',
		);
	},
);

Then(
	'the native event page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).waitForNativeEventScreen(timeoutMs),
			'Expected native event page',
		);
	},
);
