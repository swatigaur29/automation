// cspell:words BNC
import { Given, Then, When } from '@cucumber/cucumber';
import {
	DEEP_LINKS,
	getBncDeepLink,
	getDeferredDeepLink,
	getMagicLoginDeepLink,
	resolveDeepLinkPlaceholders,
} from '#support/config/deep-links.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

function deepLinks(world: World) {
	return world.getPage('native', 'deepLinks');
}

Given(
	'the user starts from outside the app',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).startOutsideApp();
	},
);

Given(
	'the user requested a magic login link for My Tickets',
	function (this: World): void {
		ensureNative.call(this, 'Native deep-link routing steps');
		deepLinks(this).setMagicLoginLink(getMagicLoginDeepLink('My Tickets'));
	},
);

Given(
	'the user requested a magic login link for Account',
	function (this: World): void {
		ensureNative.call(this, 'Native deep-link routing steps');
		deepLinks(this).setMagicLoginLink(getMagicLoginDeepLink('Account'));
	},
);

Given(
	/^the app received(?: the (.+))? deep link before first launch$/,
	async function (this: World, destination: string | undefined): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		deepLinks(this).setOriginalDestination(
			destination ?? DEEP_LINKS.deferredDestination,
		);
		await deepLinks(this).startOutsideApp();
		await deepLinks(this).openLink(getDeferredDeepLink());
	},
);

When(
	'the user opens universal link {string}',
	async function (this: World, link: string): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).openLink(resolveDeepLinkPlaceholders(link));
	},
);

When(
	'the user opens app link {string}',
	async function (this: World, link: string): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).openLink(resolveDeepLinkPlaceholders(link));
	},
);

When(
	'the user opens BNC link {string}',
	async function (this: World, source: string): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).openLink(getBncDeepLink(source));
	},
);

When(
	'the user opens the magic login link',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).openMagicLoginLink();
	},
);

When(
	'the user completes onboarding',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await this.adapter.launchApp?.();
	},
);

Then(
	'the {string} screen appears within {int} ms',
	async function (
		this: World,
		screenName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen(screenName, timeoutMs);
	},
);

Then(
	'the user reaches the authenticated My Tickets screen within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('My Tickets', timeoutMs);
	},
);

Then(
	'the user reaches the authenticated Account screen within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('Account', timeoutMs);
	},
);

Then(
	'the Redeem Code screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('Redeem Code', timeoutMs);
	},
);

Then(
	'the Sell Tickets screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('Sell Tickets', timeoutMs);
	},
);

Then(
	'the Order Confirmation screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('Order Confirmation', timeoutMs);
	},
);

Then(
	'the native deep link returns to the Discover screen within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('Discover', timeoutMs);
	},
);

Then(
	'the original deep link destination appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForOriginalDestination(timeoutMs);
	},
);

Then(
	'the user sees content for {string} within {int} ms',
	async function (
		this: World,
		content: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForContent(content, timeoutMs);
	},
);

Then(
	'the code {string} appears within {int} ms',
	async function (this: World, code: string, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForContent(code, timeoutMs);
	},
);

Then(
	'the user sees upcoming tickets within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForContent('Upcoming', timeoutMs);
	},
);

Then(
	'the user sees profile details within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('Account', timeoutMs);
	},
);

Then(
	'the user sees sellable tickets within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForContent('Sell', timeoutMs);
	},
);

Then(
	'the user sees the linked order within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native deep-link routing steps');
		await deepLinks(this).waitForScreen('Order Confirmation', timeoutMs);
	},
);
