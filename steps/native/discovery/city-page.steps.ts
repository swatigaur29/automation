/**
 * @see {@link features/native/discovery/city-page.feature}
 */

import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import type { ActionResult } from '#pages/home/home.page';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native city selection steps';
const METRO_PICKER_TIMEOUT_MS = 5_000;
const DEVICE_LOCATION_TIMEOUT_MS = 5_000;
const MS_PER_SECOND = 1_000;

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, CONTEXT);
}

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

function homePage(world: World) {
	return world.getPage('native', 'home');
}

function tableColumnValues(dataTable: DataTable): string[] {
	return dataTable
		.rows()
		.map((row) => row[0]?.trim() ?? '')
		.filter(Boolean);
}

async function openMetroPicker(world: World): Promise<void> {
	assertSuccess(
		await homePage(world).openMetroPickerDropdown(METRO_PICKER_TIMEOUT_MS),
	);
}

async function chooseMetro(world: World, metro: string): Promise<void> {
	await openMetroPicker(world);
	assertSuccess(await homePage(world).scrollToMetroOption(metro));
	assertSuccess(await homePage(world).pressMetroOption(metro));
}

Given(
	'the native user opens the app for the first time after installing the app',
	async function (this: World): Promise<void> {
		ensureNative(this);
		if (typeof this.adapter.resetAppState !== 'function') {
			throw new Error(
				'Adapter must support resetAppState for native first-launch tests',
			);
		}
		if (typeof this.adapter.launchApp !== 'function') {
			throw new Error(
				'Adapter must support launchApp for native first-launch tests',
			);
		}
		await this.adapter.resetAppState();
		await this.adapter.launchApp();
		await homePage(this).buyTab();
	},
);

Given(
	'the native user opens the filters drawer',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await openMetroPicker(this);
	},
);

Given(
	'the native metro picker is visible',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).seeMetroPickerDropdownWithin(
				METRO_PICKER_TIMEOUT_MS,
			),
		);
	},
);

Given(
	'the native user sees the metro picker',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).seeMetroPickerDropdownWithin(
				METRO_PICKER_TIMEOUT_MS,
			),
		);
	},
);

Given(
	'the native user sees the current metro at the top',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroPickerDropdownVisible());
	},
);

Given(
	'the native metro picker is visible under the title {string}',
	async function (this: World, title: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroPickerDropdownVisible());
		assertSuccess(await homePage(this).verifyTextVisible(title));
	},
);

Given(
	'the native user had metro set to {string}',
	async function (this: World, metro: string): Promise<void> {
		ensureNative(this);
		await chooseMetro(this, metro);
		await homePage(this).pressCloseButton();
	},
);

Given(
	'the native user sets the metro to {string}',
	async function (this: World, metro: string): Promise<void> {
		ensureNative(this);
		await chooseMetro(this, metro);
		await homePage(this).pressCloseButton();
	},
);

Then(
	'the native user sees the closest metro near the location automatically selected',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(METRO_PICKER_TIMEOUT_MS);
	},
);

Then(
	'the native user sees the Discover screen sections show events for the selected metro',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeAllHomeSectionsDisplayDataFor());
	},
);

Then(
	'the native user sees the metro picker within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroPickerDropdownWithin(timeoutMs));
	},
);

Then(
	'the native user sees the title {string}',
	async function (this: World, title: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyTextVisible(title));
	},
);

Then(
	'the native user sees:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative(this);
		for (const label of tableColumnValues(dataTable)) {
			if (label === 'List of available metros') {
				assertSuccess(await homePage(this).seeMetroPickerDropdownVisible());
				continue;
			}
			const normalized = label
				.replace(' button', '')
				.replace('CANCEL', 'Cancel');
			assertSuccess(await homePage(this).verifyTextVisible(normalized));
		}
	},
);

Then(
	'the native {string} option is visible',
	async function (this: World, optionText: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).verifyTextVisible(optionText));
	},
);

When(
	'the native user scrolls to and chooses {string}',
	async function (this: World, metro: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).scrollToMetroOption(metro));
		assertSuccess(await homePage(this).pressMetroOption(metro));
	},
);

When(
	'the native user closes the filters modal',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).pressCloseButton());
	},
);

When(
	'the native user presses the metro picker {string} button',
	async function (this: World, buttonName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).pressMetroOption(buttonName));
	},
);

When(
	'the native user chooses {string}',
	async function (this: World, optionName: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).pressMetroOption(optionName));
	},
);

When(
	'the native user presses on the current metro label',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).pressMetroDropdown());
	},
);

When(
	/^the native user (presses on the "CANCEL" button|swipes down)$/,
	async function (this: World, gesture: string): Promise<void> {
		ensureNative(this);
		if (gesture.includes('swipes')) {
			assertSuccess(await homePage(this).swipeDownPage());
			return;
		}
		assertSuccess(await homePage(this).pressCloseButton());
	},
);

When(
	'the native user presses on the {string} option',
	async function (this: World, optionText: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).pressMetroOption(optionText));
	},
);

When(
	'the native user goes to an event details screen',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).selectPopularEvent(1));
	},
);

When(
	'the native user returns to the Discover screen',
	async function (this: World): Promise<void> {
		ensureNative(this);
		await this.adapter.goBack?.();
		await homePage(this).buyTab();
	},
);

When(
	'the native user puts the app in the background',
	async function (this: World): Promise<void> {
		ensureNative(this);
		if (!this.adapter.backgroundApp) {
			throw new Error('Adapter must support backgroundApp for this step');
		}
		await this.adapter.backgroundApp();
	},
);

When(
	'the native user returns to the app',
	async function (this: World): Promise<void> {
		ensureNative(this);
		if (!this.adapter.activateApp) {
			throw new Error('Adapter must support activateApp for this step');
		}
		await this.adapter.activateApp();
		await homePage(this).buyTab();
	},
);

Then(
	'the native user sees the metro at the top update to {string} within {int} ms',
	async function (
		this: World,
		metro: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroUpdatesTo(metro, timeoutMs));
	},
);

Then(
	'the native user sees all Discover screen sections refresh for {string} within {int} second:',
	async function (
		this: World,
		metro: string,
		seconds: number,
		dataTable: DataTable,
	): Promise<void> {
		ensureNative(this);
		if (seconds < 1) {
			throw new Error(
				'Native section refresh timeout must be at least 1 second',
			);
		}
		const timeoutMs = seconds * MS_PER_SECOND;
		assertSuccess(await homePage(this).seeMetroRemains(metro));
		assertSuccess(
			await homePage(this).seeAllHomeSectionsRefreshFor(
				timeoutMs,
				tableColumnValues(dataTable),
			),
		);
	},
);

Then(
	'the native user sees the metro update based on the device location',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).seeMetroUpdatesTo(
				'Use My Location',
				DEVICE_LOCATION_TIMEOUT_MS,
			),
		);
	},
);

Then(
	'the native user sees the metro remains unchanged',
	async function (this: World): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroRemainsUnchanged());
	},
);

Then(
	'the native user returns to the Discover screen within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative(this);
		await homePage(this).waitForDiscoverPage(timeoutMs);
	},
);

Then(
	'the native user sees the metro update to {string} within {int} ms',
	async function (
		this: World,
		metro: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroUpdatesTo(metro, timeoutMs));
	},
);

Then(
	'the native user sees the Discover screen sections refresh for {string} within {int} second',
	async function (this: World, metro: string, seconds: number): Promise<void> {
		ensureNative(this);
		if (seconds < 1) {
			throw new Error(
				'Native section refresh timeout must be at least 1 second',
			);
		}
		assertSuccess(await homePage(this).seeMetroRemains(metro));
		assertSuccess(
			await homePage(this).seeAllHomeSectionsDisplayDataFor(
				[
					'Popular Events',
					'Teams Nearby',
					'Top Artists',
					'Events Under $50',
					'This Weekend',
				],
				seconds * MS_PER_SECOND,
			),
		);
	},
);

Then(
	'the native user sees the metro remains {string}',
	async function (this: World, metro: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroRemains(metro));
	},
);

Then(
	'the native user sees all Discover screen sections show events for {string}',
	async function (this: World, metro: string): Promise<void> {
		ensureNative(this);
		assertSuccess(await homePage(this).seeMetroRemains(metro));
		assertSuccess(await homePage(this).seeAllHomeSectionsDisplayDataFor());
	},
);

Then(
	'the native user sees the Discover screen still shows {string} within {int} second',
	async function (this: World, metro: string, seconds: number): Promise<void> {
		ensureNative(this);
		assertSuccess(
			await homePage(this).seeMetroRemains(metro, seconds * MS_PER_SECOND),
		);
	},
);
