/**
 * @see {@link features/native/discovery/home-screen-filters.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { ActionResult } from '#pages/home/home.page';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native home category filter steps';
const DISCOVER_TIMEOUT_MS = 5_000;
const TEST_EMAIL_ADDRESS = 'qa@example.com';
const categoryFeedState = new WeakMap<World, { previousCards: string[] }>();

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, CONTEXT);
}

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

function homePage(world: World) {
	return world.getPage('native', 'home');
}

function state(world: World): { previousCards: string[] } {
	let current = categoryFeedState.get(world);
	if (!current) {
		current = { previousCards: [] };
		categoryFeedState.set(world, current);
	}
	return current;
}

async function authenticate(world: World): Promise<void> {
	await homePage(world).profileTab();
	await world.getPage('native', 'auth').loginButton();
	await world.getPage('native', 'auth').loginAsNewUser(TEST_EMAIL_ADDRESS);
	await homePage(world).buyTab();
}

Given(
	'the native Discover screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(timeoutMs);
	},
);

Given(
	'the native category filter user is {word}',
	async function (this: World, authState: string): Promise<void> {
		ensureNative(this);
		if (authState === 'authenticated') {
			await authenticate(this);
			return;
		}
		if (authState === 'unauthenticated') {
			await homePage(this).buyTab();
			return;
		}
		throw new Error(`Unsupported native category auth state "${authState}"`);
	},
);

When(
	'the native user presses the {string} category tab',
	async function (this: World, category: string): Promise<void> {
		ensureNative(this);
		if (category === 'Discover') {
			state(this).previousCards = [];
			await homePage(this).buyTab();
			return;
		}
		state(this).previousCards =
			await homePage(this).captureVisibleEventCardTexts();
		assertSuccess(await homePage(this).pressCategoryLink(category));
	},
);

When(
	'the native user opens the Event details screen',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).selectPopularEvent(1));
	},
);

When(
	'the native user returns to the Home screen',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await this.adapter.goBack?.();
		await homePage(this).buyTab();
		await homePage(this).waitForDiscoverPage(DISCOVER_TIMEOUT_MS);
	},
);

Then(
	'the native event feed refreshes within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(timeoutMs);
		assertSuccess(await homePage(this).verifyAtLeastOneEventCard());
	},
);

Then(
	'the native event feed for category {string} appears',
	async function (this: World, category: string): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).verifyCategoryEventFeed(
				category,
				state(this).previousCards,
			),
		);
	},
);

Then('at least one native event appears', async function (this: World) {
	ensureNative(this);
	assertSuccess(await homePage(this).verifyAtLeastOneEventCard());
});

Then(
	'the native {string} tab remains selected',
	async function (this: World, category: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyTextVisible(category));
	},
);
