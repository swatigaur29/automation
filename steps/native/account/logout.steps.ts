import { Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';

Given(
	'the user is on the native profile page',
	{ timeout: 15_000 },
	async function (this: World): Promise<void> {
		await this.getPage('native', 'account').goToNativeProfile();
	},
);

When(
	'the user chooses the native {string} option',
	{ timeout: 15_000 },
	async function (this: World, option: string): Promise<void> {
		if (option.toLowerCase() !== 'sign out') {
			throw new Error(`Unsupported native account option "${option}"`);
		}
		await this.getPage('native', 'account').chooseNativeSignOut();
	},
);

When(
	'the user goes to the native {string} section',
	{ timeout: 15_000 },
	async function (this: World, section: string): Promise<void> {
		await this.getPage('native', 'account').goToNativeSection(section);
	},
);

When(
	'the user goes to the native profile page',
	{ timeout: 15_000 },
	async function (this: World): Promise<void> {
		await this.getPage('native', 'account').goToNativeProfile();
	},
);

Given('the user closes the app', async function (this: World): Promise<void> {
	if (typeof this.adapter.resetAppState !== 'function') {
		throw new Error('Native adapter does not support resetting app state');
	}
	await this.adapter.resetAppState();
});

When('the user reopens the app', async function (this: World): Promise<void> {
	if (typeof this.adapter.launchApp !== 'function') {
		throw new Error('Native adapter does not support launching the app');
	}
	await this.adapter.launchApp();
});

Then(
	'the {string} button is visible within {int} ms',
	async function (this: World, label: string, timeout: number): Promise<void> {
		await this.getPage('native', 'account').waitForNativeButtonVisible(
			label,
			timeout,
		);
	},
);

Then(
	"the {string} button isn't visible within {int} ms",
	async function (this: World, label: string, timeout: number): Promise<void> {
		await this.getPage('native', 'account').waitForNativeButtonHidden(
			label,
			timeout,
		);
	},
);

Then(
	/^the user doesn't see (tickets|resale listings) within (\d+) ms$/,
	async function (
		this: World,
		target: 'resale listings' | 'tickets',
		timeout: string,
	): Promise<void> {
		await this.getPage('native', 'account').waitForNativeContentHidden(
			target,
			Number(timeout),
		);
	},
);

Then(
	"the email address field is pre-filled with the user's email address within {int} ms",
	async function (this: World, timeout: number): Promise<void> {
		await this.getPage('native', 'account').waitForNativePrefilledEmail(
			timeout,
		);
	},
);
