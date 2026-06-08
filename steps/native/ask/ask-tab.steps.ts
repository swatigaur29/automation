/**
 * @see {@link features/native/ask/ask-tab.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native Ask tab steps';
const DEFAULT_WAIT_MS = 10_000;

function askPage(world: World) {
	return world.getPage('native', 'ask');
}

Given(
	'the Ask tab user opens the native app',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await askPage(this).waitForTab('Discover', DEFAULT_WAIT_MS);
	},
);

Given(
	'the Ask tab user is on the Discover screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await askPage(this).pressTab('Discover');
		await askPage(this).waitForActiveTab('Discover', DEFAULT_WAIT_MS);
	},
);

Given(
	'the Ask tab user is on the Ask screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await askPage(this).pressTab('Ask');
		await askPage(this).waitForActiveTab('Ask', DEFAULT_WAIT_MS);
	},
);

Then(
	'the Ask tab user sees {string} in the tab bar',
	async function (this: World, tabLabel: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await askPage(this).waitForTab(tabLabel, DEFAULT_WAIT_MS);
	},
);

When(
	'the Ask tab user presses {string} in the tab bar',
	async function (this: World, tabLabel: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await askPage(this).pressTab(tabLabel);
	},
);

Then(
	'the Ask tab user sees the {word} screen within {int} ms',
	async function (
		this: World,
		screenName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (screenName === 'Ask') {
			await askPage(this).waitForScreen(timeoutMs);
			return;
		}
		await askPage(this).waitForActiveTab(screenName, timeoutMs);
	},
);

Then(
	'the Ask tab user sees the tab bar with {word} active',
	async function (this: World, tabLabel: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await askPage(this).waitForActiveTab(tabLabel, DEFAULT_WAIT_MS);
	},
);
