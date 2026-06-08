/**
 * @see {@link features/native/discovery/event-page.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';
import {
	assertSuccess,
	currentEntityPage,
	DEFAULT_TIMEOUT_MS,
	ensureNative,
	eventPage,
} from './event-page.context';

Given(
	'the native {string} tab shows home team events only',
	async function (this: World, tabName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeHomeTeamTabEventsOnly(
				tabName,
				currentEntityPage(this).entity,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected ${tabName} tab content`,
		);
	},
);

When(
	'the native user presses on the {string} tab',
	async function (this: World, tabName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).pressNativeText(tabName),
			`Pressed ${tabName} tab`,
		);
	},
);

Then(
	'the native tab {string} is visible',
	async function (this: World, tabName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeTabVisible(tabName, DEFAULT_TIMEOUT_MS),
			`Expected native ${tabName} tab`,
		);
	},
);

Then(
	'the native tab {string} shows selected state by default',
	async function (this: World, tabName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeTabSelected(
				tabName,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native ${tabName} selected tab`,
		);
	},
);

Then(
	'the native {string} tab shows selected state within {int} ms',
	async function (
		this: World,
		tabName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeTabSelected(tabName, timeoutMs),
			`Expected native ${tabName} selected tab`,
		);
	},
);

Then(
	'the native {string} tab shows {string}',
	async function (
		this: World,
		tabName: string,
		tabContent: string,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await eventPage(this).verifyNativeTabSelected(
				tabName,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native ${tabName} tab`,
		);
		assertSuccess(
			await eventPage(this).verifyNativeTabContent(
				tabName,
				tabContent,
				DEFAULT_TIMEOUT_MS,
			),
			`Expected native ${tabName} content`,
		);
	},
);
