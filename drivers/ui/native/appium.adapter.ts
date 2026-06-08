import { ok as assert } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { nativePickerOptionXPath } from '#selectors/native/picker.selectors';
import type { DevicePlatform } from '#support/config/runtime.config';
import type {
	DriverAdapter,
	VideoRecordingOptions,
	VideoRecordingResult,
} from '../ui.adapter';
import {
	createUniversalExpect,
	type Text,
	type Timeout,
	type UniversalExpect,
} from '../utils/expect';
import type { AppIdentifiers } from './appium-session.factory';
import { startSimulatorRecording } from './ios.emulator';

const PLATFORM_ANDROID = 'Android' as const;
const PLATFORM_IOS = 'iOS' as const;
const PLATFORM_WEB = 'Web' as const;

/** Android elements often omit `value`; try these in order. */
const ANDROID_VALUE_PROXY_ATTRS = ['text', 'name'] as const;
const IOS_INPUT_VALUE_ATTRS = ['value', 'text', 'name'] as const;

function attributeNamesForInputValueRead(
	isAndroid: boolean,
): readonly string[] {
	return isAndroid ? ANDROID_VALUE_PROXY_ATTRS : IOS_INPUT_VALUE_ATTRS;
}
export const ANDROID_HOME_KEY_CODE = 3;
export const APP_STATE_FOREGROUND = 4;
/** App not running (queryAppState returns 1). */
const APP_STATE_NOT_RUNNING = 1;
/** iOS: app suspended / inactive in background (queryAppState returns 2). Android may not use this. */
const APP_STATE_SUSPENDED_OR_INACTIVE = 2;
/** App running in background (queryAppState returns 3). */
const APP_STATE_BACKGROUND = 3;
export const DEFAULT_APP_LAUNCH_POLL_INTERVAL_MS = 500;
/** When app is not in foreground, retry activate every this many ms. */
const LAUNCH_RETRY_WHEN_NOT_RUNNING_MS = 5_000;
export const DEFAULT_APP_LAUNCH_TIMEOUT_MS = 15_000;
/** Time to see app stay in foreground before considering launch successful. */
const SUSTAINED_FOREGROUND_MS = 3_000;
export const DEFAULT_TIMEOUT = 5_000;
const DISMISS_DIALOG_DELAY_MS = 1_000;
export const SELECT_OPTION_POLL_INTERVAL_MS = 100;
export const WAIT_FOR_SELECTOR_POLL_INTERVAL_MS = 100;
export const MIN_APP_LAUNCH_DELAY_MS = 50;
export const QUERY_APP_STATE_COMMAND = 'mobile: ' + 'query' + 'AppState';
const DEFAULT_WINDOW_HEIGHT = 800;
const DEFAULT_WINDOW_WIDTH = 400;
const SCROLL_GESTURE_HEIGHT_RATIO = 0.7;
const SCROLL_GESTURE_LEFT_RATIO = 0.1;
const SCROLL_GESTURE_PERCENT = 0.7;
const SCROLL_GESTURE_TOP_RATIO = 0.15;
const SCROLL_GESTURE_WIDTH_RATIO = 0.8;
const PINCH_GESTURE_PERCENT = 0.65;
const IOS_PINCH_CLOSE_SCALE = 0.5;
const IOS_PINCH_OPEN_SCALE = 2;
const IOS_PINCH_VELOCITY = 1;
const IOS_PINCH_DURATION_SECONDS = 0.5;
const IOS_DRAG_DURATION_SECONDS = 0.5;

type AppIdentifierKey = 'appId' | 'bundleId';
type AppIdentifierDescriptor = {
	key: AppIdentifierKey;
	value: string;
};

export type AppiumElement = {
	click: () => Promise<void>;
	elementId?: string | Promise<string>;
	getAttribute: (name: string) => Promise<string | null>;
	getLocation?: () => Promise<{ x: number; y: number }>;
	getRect?: () => Promise<{
		height: number;
		width: number;
		x: number;
		y: number;
	}>;
	getSize?: () => Promise<{ height: number; width: number }>;
	getText: () => Promise<string>;
	isDisplayed: () => Promise<boolean>;
	isExisting: () => Promise<boolean>;
	$: (selector: string) => AppiumElement;
	$$?: (selector: string) => Promise<AppiumElement[]>;
	setValue: (value: string) => Promise<void>;
	waitForDisplayed: (opts?: { timeout?: number }) => Promise<boolean>;
};

/** Android keycode for Back (dismiss keyboard without submitting). */
const ANDROID_BACK_KEY_CODE = 4;
/** Brief delay after system back so the next screen can settle. */
const NAVIGATION_SETTLE_DELAY_MS = 300;

export type AppiumDriver = {
	$: (selector: string) => AppiumElement;
	$$?: (selector: string) => Promise<AppiumElement[]>;
	background?: (seconds: number | null) => Promise<void>;
	closeApp?: () => Promise<void>;
	deleteSession?: () => Promise<void>;
	execute?: (
		command: string,
		args?: Record<string, unknown>,
	) => Promise<unknown>;
	getWindowRect?: () => Promise<{
		height: number;
		width: number;
		x: number;
		y: number;
	}>;
	hideKeyboard?: () => Promise<void>;
	launchApp?: () => Promise<void>;
	pressKeyCode?: (keyCode: number, metaState?: number) => Promise<void>;
	startRecordingScreen?: (options?: Record<string, unknown>) => Promise<void>;
	stopRecordingScreen?: () => Promise<string | undefined>;
	takeScreenshot?: () => Promise<string>;
	terminateApp?: (appId: string) => Promise<unknown>;
	url?: (value: string) => Promise<void>;
};

async function getFirstNonEmptyAttribute(
	element: AppiumElement,
	attributeNames: readonly string[],
): Promise<string | null> {
	for (const attributeName of attributeNames) {
		try {
			const raw = await element.getAttribute(attributeName);
			if (raw?.trim()) return raw;
		} catch {
			// attribute missing or unsupported for this element
		}
	}

	return null;
}

/** Resolves attribute value for universal `expect().attribute`; Android `value` uses text/name fallback. */
function readAttributeForUniversalExpect(
	element: AppiumElement,
	platform: DevicePlatform,
	attributeName: string,
): Promise<string | null> {
	if (typeof element.getAttribute !== 'function') return Promise.resolve(null);
	if (attributeName === 'value' && platform === PLATFORM_ANDROID) {
		return getFirstNonEmptyAttribute(element, ANDROID_VALUE_PROXY_ATTRS);
	}
	return element.getAttribute(attributeName);
}

export class AppiumAdapter implements DriverAdapter {
	#appIdentifier?: string;
	#driver: AppiumDriver;
	#platform: DevicePlatform;
	#simulatorRecording?: ReturnType<typeof startSimulatorRecording>;
	#videoTargetPath?: string;
	#appStateQueryWarningLogged = false;

	constructor(
		driver: AppiumDriver,
		platform: DevicePlatform,
		identifiers?: AppIdentifiers,
	) {
		this.#appIdentifier = this.#resolveAppIdentifier(platform, identifiers);
		this.#driver = driver;
		this.#platform = platform;
	}

	get #isAndroid(): boolean {
		return this.#platform === PLATFORM_ANDROID;
	}

	get #isIos(): boolean {
		return this.#platform === PLATFORM_IOS;
	}

	#resolveAppIdentifier(
		platform: DevicePlatform,
		identifiers?: AppIdentifiers,
	): string | undefined {
		if (!identifiers) return undefined;

		switch (platform) {
			case PLATFORM_ANDROID:
				return identifiers.androidAppId ?? undefined;

			case PLATFORM_IOS:
				return identifiers.iosBundleId ?? undefined;
		}

		return undefined;
	}

	#getLaunchQueryDescriptor(): AppIdentifierDescriptor | null {
		if (!this.#appIdentifier) return null;

		switch (this.#platform) {
			case PLATFORM_ANDROID:
				return { key: 'appId', value: this.#appIdentifier };
			case PLATFORM_IOS:
				return { key: 'bundleId', value: this.#appIdentifier };
			default:
				return null;
		}
	}

	async #delay(ms: number): Promise<void> {
		await new Promise((resolve) => setTimeout(resolve, ms));
	}

	async #windowRect(): Promise<{ height: number; width: number }> {
		if (typeof this.#driver.getWindowRect === 'function') {
			const rect = await this.#driver.getWindowRect();
			return { height: rect.height, width: rect.width };
		}

		return { height: DEFAULT_WINDOW_HEIGHT, width: DEFAULT_WINDOW_WIDTH };
	}

	async #queryAppState(
		descriptor: AppIdentifierDescriptor,
	): Promise<number | null> {
		if (typeof this.#driver.execute !== 'function') return null;

		try {
			const rawState = await this.#driver.execute(QUERY_APP_STATE_COMMAND, {
				[descriptor.key]: descriptor.value,
			});

			const numeric =
				typeof rawState === 'number'
					? rawState
					: Number.parseInt(String(rawState ?? ''), 10);

			return Number.isFinite(numeric) ? numeric : null;
		} catch (error) {
			if (!this.#appStateQueryWarningLogged) {
				this.#appStateQueryWarningLogged = true;

				console.warn(
					`Unable to query app state for '${descriptor.value}'. Assuming the app launched successfully.`,
					error,
				);
			}

			return null;
		}
	}

	async resetAppState(): Promise<void> {
		await this.#terminateForegroundApp();
		await this.#pressHomeButton();
	}

	async #terminateForegroundApp(): Promise<void> {
		const appId = this.#appIdentifier;

		if (appId) {
			try {
				if (typeof this.#driver.terminateApp === 'function') {
					await this.#driver.terminateApp(appId);

					return;
				}

				if (typeof this.#driver.execute === 'function') {
					const key = this.#isIos ? 'bundleId' : 'appId';
					await this.#driver.execute('mobile: terminateApp', {
						[key]: appId,
					});

					return;
				}
			} catch (error) {
				console.warn(`Failed to terminate app '${appId}'.`, error);
			}
		}

		if (typeof this.#driver.closeApp === 'function') {
			try {
				await this.#driver.closeApp();
			} catch (error) {
				console.warn('Failed to close app.', error);
			}
		}
	}

	async #pressHomeButton(): Promise<void> {
		if (this.#platform === PLATFORM_WEB) return;

		try {
			if (this.#isIos) {
				if (typeof this.#driver.execute !== 'function') return;

				await this.#driver.execute('mobile: pressButton', { name: 'home' });

				return;
			}

			if (this.#isAndroid) {
				if (typeof this.#driver.pressKeyCode === 'function') {
					await this.#driver.pressKeyCode(ANDROID_HOME_KEY_CODE);

					return;
				}
			}
		} catch (error) {
			console.warn('Failed to return to home screen.', error);
		}
	}

	/** Dismiss the on-screen keyboard so fields below (e.g. Country) are visible. */
	async hideKeyboard(): Promise<void> {
		try {
			if (typeof this.#driver.hideKeyboard === 'function') {
				await this.#driver.hideKeyboard();
				return;
			}
		} catch (err) {
			// hideKeyboard can fail (e.g. "keyboard not visible" or iOS); fall back to key.
			console.warn('hideKeyboard() failed, trying Back key.', err);
		}
		if (this.#isAndroid && typeof this.#driver.pressKeyCode === 'function') {
			await this.#driver.pressKeyCode(ANDROID_BACK_KEY_CODE);
			const KEYBOARD_DISMISS_DELAY_MS = 300;
			await this.#delay(KEYBOARD_DISMISS_DELAY_MS);
		}
	}

	async #elements(selector: string): Promise<AppiumElement[]> {
		if (!selector?.trim()) return [];

		try {
			if (typeof this.#driver.$$ === 'function') {
				const elements = await this.#driver.$$(selector);

				return Array.isArray(elements) ? elements : [];
			}

			const element = this.#driver.$(selector);

			return [element];
		} catch {
			return [];
		}
	}

	async #nestedElements(
		parentSelector: string,
		childSelector?: string,
	): Promise<AppiumElement[]> {
		if (!childSelector || childSelector.trim() === '')
			return this.#elements(parentSelector);

		const parents = await this.#elements(parentSelector);
		const nested: AppiumElement[] = [];

		for (const parent of parents) {
			try {
				if (typeof parent.$$ === 'function') {
					const children = await parent.$$(childSelector);

					if (Array.isArray(children)) nested.push(...children);

					continue;
				}

				if (typeof parent.$ === 'function') {
					const child = parent.$(childSelector);

					nested.push(child);
				}
			} catch {
				// Ignore parent-specific lookup failures.
			}
		}

		return nested;
	}

	async click(selector: string): Promise<void> {
		if (!selector?.trim()) {
			throw new Error('Cannot click: selector is empty');
		}

		const element = this.#driver.$(selector);
		// Wait for element to be displayed and clickable before clicking
		// This matches Playwright's behavior where click waits for the element to be actionable
		await element.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
		await element.click();
	}

	async clickFirstElement(selector: string): Promise<void> {
		const elements = await this.#elements(selector);

		if (elements.length === 0) {
			throw new Error(`No elements found for selector: ${selector}`);
		}

		const firstElement = elements[0];

		if (!firstElement) {
			throw new Error(`First element is null for selector: ${selector}`);
		}

		await firstElement.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
		await firstElement.click();
	}

	async countElements(
		parentSelector: string,
		childSelector?: string,
	): Promise<number> {
		const elements = await this.#nestedElements(parentSelector, childSelector);

		return elements.length;
	}

	async getBoundingBox(
		selector: string,
	): Promise<{ x: number; y: number; width: number; height: number }> {
		const element = this.#driver.$(selector);
		await element.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });

		if (typeof element.getRect === 'function') {
			const rect = await element.getRect();
			return {
				height: rect.height,
				width: rect.width,
				x: rect.x,
				y: rect.y,
			};
		}

		if (
			typeof element.getLocation === 'function' &&
			typeof element.getSize === 'function'
		) {
			const [location, size] = await Promise.all([
				element.getLocation(),
				element.getSize(),
			]);
			return {
				height: size.height,
				width: size.width,
				x: location.x,
				y: location.y,
			};
		}

		throw new Error(`Native element geometry is unavailable: ${selector}`);
	}

	async dragElementBy(selector: string, x: number, y: number): Promise<void> {
		if (typeof this.#driver.execute !== 'function') {
			throw new Error('dragElementBy is not supported for this Appium driver.');
		}
		const box = await this.getBoundingBox(selector);
		const startX = Math.floor(box.x + box.width / 2);
		const startY = Math.floor(box.y + box.height / 2);
		const endX = startX + x;
		const endY = startY + y;

		if (this.#isAndroid) {
			await this.#driver.execute('mobile: dragGesture', {
				endX,
				endY,
				startX,
				startY,
			});
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}

		if (this.#isIos) {
			await this.#driver.execute('mobile: dragFromToForDuration', {
				duration: IOS_DRAG_DURATION_SECONDS,
				fromX: startX,
				fromY: startY,
				toX: endX,
				toY: endY,
			});
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}

		throw new Error(
			'dragElementBy is only supported for native Appium platforms.',
		);
	}

	async pinchElement(selector: string, direction: 'in' | 'out'): Promise<void> {
		if (typeof this.#driver.execute !== 'function') {
			throw new Error('pinchElement is not supported for this Appium driver.');
		}
		const box = await this.getBoundingBox(selector);

		if (this.#isAndroid) {
			await this.#driver.execute(
				direction === 'out'
					? 'mobile: pinchCloseGesture'
					: 'mobile: pinchOpenGesture',
				{
					height: box.height,
					left: box.x,
					percent: PINCH_GESTURE_PERCENT,
					top: box.y,
					width: box.width,
				},
			);
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}

		if (this.#isIos) {
			const element = this.#driver.$(selector);
			await element.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
			const elementId = await element.elementId;
			if (!elementId) {
				throw new Error(`Native element id is unavailable: ${selector}`);
			}
			await this.#driver.execute('mobile: pinch', {
				duration: IOS_PINCH_DURATION_SECONDS,
				elementId,
				scale:
					direction === 'out' ? IOS_PINCH_CLOSE_SCALE : IOS_PINCH_OPEN_SCALE,
				velocity: IOS_PINCH_VELOCITY,
			});
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}

		throw new Error(
			'pinchElement is only supported for native Appium platforms.',
		);
	}

	// biome-ignore lint/complexity/noExcessiveLinesPerFunction: composed of tiny helpers
	expect(): UniversalExpect {
		function resolve(
			this: AppiumAdapter,
			selector: string | AppiumElement,
		): AppiumElement {
			if (typeof selector === 'string') return this.#driver.$(selector);

			return selector;
		}

		function sleep(ms: number): Promise<void> {
			return new Promise((r) => setTimeout(r, ms));
		}

		function hasAttributeValue(
			value: string | null | undefined,
		): value is string {
			if (value === null) return false;
			if (value === undefined) return false;

			return true;
		}

		function shouldReturn(wantTrue: boolean, ok: boolean): boolean {
			if (wantTrue) return ok;

			return !ok;
		}

		async function waitUntil(
			fn: () => Promise<boolean>,
			wantTrue: boolean,
			timeout: number,
		): Promise<void> {
			const end = Date.now() + Math.max(timeout, 0);
			const wait = 50;
			// biome-ignore lint/nursery/noUnnecessaryConditions: logic breaks loop
			while (true) {
				const ok = await fn();

				if (shouldReturn(wantTrue, ok)) return;

				if (Date.now() >= end) {
					throw new Error('Condition not met within timeout');
				}

				await sleep(wait);
			}
		}

		async function attribute(
			this: AppiumAdapter,
			subject: string | AppiumElement,
			negate: boolean,
			name: string,
			value?: Text,
			opts?: Timeout,
		): Promise<void> {
			const element = resolve.call(this, subject);
			const timeout = opts?.timeout ?? DEFAULT_TIMEOUT;
			const platform = this.#platform;

			function isAttributePresent(attributeValue: string | null): boolean {
				return hasAttributeValue(attributeValue);
			}

			function matchesExpectedValue(
				attributeValue: string,
				expectedValue: Text,
			): boolean {
				if (typeof expectedValue === 'string') {
					return attributeValue === expectedValue;
				}

				return expectedValue.test(attributeValue);
			}

			await waitUntil(
				async () => {
					const attributeValue = await readAttributeForUniversalExpect(
						element,
						platform,
						name,
					);

					if (value === undefined) {
						const isPresent = isAttributePresent(attributeValue);

						return negate ? !isPresent : isPresent;
					}

					if (!hasAttributeValue(attributeValue)) {
						return negate;
					}

					const isMatch = matchesExpectedValue(attributeValue, value);

					return negate ? !isMatch : isMatch;
				},
				true,
				timeout,
			);
		}

		async function exist(
			this: AppiumAdapter,
			subject: string | AppiumElement,
			negate: boolean,
			opts?: Timeout,
		): Promise<void> {
			await waitUntil(
				() => resolve.call(this, subject).isExisting(),
				!negate,
				opts?.timeout ?? DEFAULT_TIMEOUT,
			);
		}

		async function text(
			this: AppiumAdapter,
			subject: string | AppiumElement,
			negate: boolean,
			exp: Text,
			opts?: Timeout,
		): Promise<void> {
			function match(actual: string, expected: Text): boolean {
				return typeof expected === 'string'
					? actual === expected
					: expected.test(actual);
			}

			await waitUntil(
				async () => {
					const actual = await resolve.call(this, subject).getText();
					const ok = match(actual ?? '', exp);

					return negate ? !ok : ok;
				},
				true,
				opts?.timeout ?? DEFAULT_TIMEOUT,
			);
		}

		async function textContains(
			this: AppiumAdapter,
			subject: string | AppiumElement,
			negate: boolean,
			exp: Text,
			opts?: Timeout,
		): Promise<void> {
			function contains(actual: string, expected: Text): boolean {
				return typeof expected === 'string'
					? actual.includes(expected)
					: expected.test(actual);
			}

			await waitUntil(
				async () => {
					const actual = await resolve.call(this, subject).getText();
					const ok = contains(actual ?? '', exp);

					return negate ? !ok : ok;
				},
				true,
				opts?.timeout ?? DEFAULT_TIMEOUT,
			);
		}

		async function visible(
			this: AppiumAdapter,
			subject: string | AppiumElement,
			negate: boolean,
			opts?: Timeout,
		): Promise<void> {
			const element = resolve.call(this, subject);
			const timeout = opts?.timeout ?? DEFAULT_TIMEOUT;

			if (typeof element.waitForDisplayed === 'function') {
				await element.waitForDisplayed({ timeout });

				return;
			}

			if (typeof element.isDisplayed === 'function') {
				await waitUntil(
					async () => (await element.isDisplayed()) ?? false,
					!negate,
					timeout,
				);

				return;
			}

			// Fallback: visibility unknown → treat "has any text" as visible
			await waitUntil(
				async () => (await element.getText())?.length > 0,
				true,
				timeout,
			);
		}

		async function hasValueExpectation(
			this: AppiumAdapter,
			subject: string | AppiumElement,
			negate: boolean,
			expected: Text,
			opts?: Timeout,
		): Promise<void> {
			const element = resolve.call(this, subject);
			const timeout = opts?.timeout ?? DEFAULT_TIMEOUT;
			const valueAttrs = attributeNamesForInputValueRead(this.#isAndroid);

			function match(actual: string, expectedValue: Text): boolean {
				return typeof expectedValue === 'string'
					? actual === expectedValue
					: expectedValue.test(actual);
			}

			async function getElementValue(
				el: AppiumElement,
			): Promise<string | null> {
				if (typeof el.getAttribute !== 'function') {
					return typeof el.getText === 'function' ? el.getText() : null;
				}
				const fromAttrs = await getFirstNonEmptyAttribute(el, valueAttrs);
				if (fromAttrs) return fromAttrs;
				if (typeof el.getText === 'function') return el.getText();
				return null;
			}

			// For Appium, we need to get the value attribute or text
			// Try getAttribute('value') first, then fall back to getText()
			await waitUntil(
				async () => {
					const actualValue = await getElementValue(element);

					if (actualValue === null) {
						return negate;
					}

					const ok = match(actualValue, expected);

					return negate ? !ok : ok;
				},
				true,
				timeout,
			);
		}

		function toBeGreaterThan(actual: number, expected: number): void {
			assert(
				actual > expected,
				`Expected ${actual} to be greater than ${expected}`,
			);
		}

		function toContain(actual: string, expected: string): void {
			assert(
				actual.includes(expected),
				`Expected "${actual}" to contain "${expected}"`,
			);
		}

		return createUniversalExpect({
			attribute: attribute.bind(this),
			exist: exist.bind(this),
			resolve: resolve.bind(this),
			text: text.bind(this),
			textContains: textContains.bind(this),
			toBeGreaterThan: toBeGreaterThan.bind(this),
			toContain: toContain.bind(this),
			value: hasValueExpectation.bind(this),
			visible: visible.bind(this),
		});
	}

	async enterCharsSequentially(
		selector: string,
		text: string,
		options?: { delay?: number },
	): Promise<void> {
		const element = this.#driver.$(selector);
		await element.setValue('');
		const delay = options?.delay ?? 0;
		let currentValue = '';

		for (const char of Array.from(text)) {
			currentValue += char;
			await element.setValue(currentValue);

			if (delay > 0) await this.#delay(delay);
		}
	}

	async clear(selector: string): Promise<void> {
		await this.#driver.$(selector).setValue('');
	}

	async fill(selector: string, value: string): Promise<void> {
		await this.#driver.$(selector).setValue(value);
	}

	async fillSecureField(
		_frameSelector: string,
		fieldSelector: string,
		value: string,
		timeoutMs?: number,
	): Promise<void> {
		// Appium doesn't support iframes - use fieldSelector directly for native apps
		// frameSelector is ignored in native context
		const element = this.#driver.$(fieldSelector);
		await element.waitForDisplayed({ timeout: timeoutMs ?? DEFAULT_TIMEOUT });
		await element.setValue(value);
	}

	async goto(url: string): Promise<void> {
		if (typeof this.#driver?.url !== 'function') return;

		await this.#driver.url(url);
	}

	async openDeepLink(url: string): Promise<void> {
		if (typeof this.#driver.execute !== 'function') {
			await this.goto(url);

			return;
		}

		if (this.#isAndroid) {
			if (!this.#appIdentifier) {
				throw new Error('Cannot open Android deep link without app package.');
			}
			await this.#driver.execute('mobile: deepLink', {
				package: this.#appIdentifier,
				url,
			});

			return;
		}

		await this.goto(url);
	}

	async setOffline(offline: boolean): Promise<void> {
		if (typeof this.#driver.execute !== 'function') {
			throw new Error('Native network control requires Appium execute');
		}

		if (this.#isAndroid) {
			for (const [service, state] of [
				['wifi', offline ? 'disable' : 'enable'],
				['data', offline ? 'disable' : 'enable'],
			]) {
				await this.#driver.execute('mobile: shell', {
					args: [service, state],
					command: 'svc',
				});
			}
			return;
		}

		await this.#driver.execute(
			offline
				? 'mobile: enableConditionInducer'
				: 'mobile: disableConditionInducer',
			offline
				? {
						conditionID: 'Network Link',
						profileID: '100% Loss',
					}
				: {},
		);
	}

	async scrollElementHorizontally(
		selector: string,
		pixels: number,
	): Promise<void> {
		if (typeof this.#driver.execute !== 'function') {
			throw new Error('Native swipe requires Appium execute');
		}

		const element = this.#driver.$(selector);
		await element.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
		const elementId = element.elementId;
		if (!elementId) {
			throw new Error(`Unable to resolve element id for selector: ${selector}`);
		}

		const direction = pixels < 0 ? 'left' : 'right';
		if (this.#isAndroid) {
			await this.#driver.execute('mobile: swipeGesture', {
				direction,
				elementId,
				percent: 0.75,
			});
			return;
		}

		await this.#driver.execute('mobile: swipe', {
			direction,
			elementId,
		});
	}

	async goBack(): Promise<void> {
		if (this.#isAndroid && typeof this.#driver.pressKeyCode === 'function') {
			await this.#driver.pressKeyCode(ANDROID_BACK_KEY_CODE);
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}
		if (this.#isIos && typeof this.#driver.execute === 'function') {
			await this.#driver.execute('mobile: pressButton', { name: 'back' });
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}
		throw new Error('goBack is not supported for this Appium driver/platform');
	}

	async scrollBy(_x: number, y: number): Promise<void> {
		if (typeof this.#driver.execute !== 'function') {
			throw new Error('scrollBy is not supported for this Appium driver.');
		}

		if (this.#isAndroid) {
			const rect = await this.#windowRect();
			await this.#driver.execute('mobile: scrollGesture', {
				direction: y >= 0 ? 'down' : 'up',
				height: Math.floor(rect.height * SCROLL_GESTURE_HEIGHT_RATIO),
				left: Math.floor(rect.width * SCROLL_GESTURE_LEFT_RATIO),
				percent: SCROLL_GESTURE_PERCENT,
				top: Math.floor(rect.height * SCROLL_GESTURE_TOP_RATIO),
				width: Math.floor(rect.width * SCROLL_GESTURE_WIDTH_RATIO),
			});
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}

		if (this.#isIos) {
			await this.#driver.execute('mobile: swipe', {
				direction: y >= 0 ? 'up' : 'down',
			});
			await this.#delay(NAVIGATION_SETTLE_DELAY_MS);
			return;
		}

		throw new Error('scrollBy is only supported for native Appium platforms.');
	}

	async isVisibleSelector(selector: string): Promise<boolean> {
		const elements = await this.#elements(selector);

		if (!elements.length) return false;
		if (!elements[0]) return false;

		try {
			return await elements[0].isDisplayed();
		} catch {
			return false;
		}
	}

	async isVisible(selector: string): Promise<boolean> {
		const elements = await this.#elements(selector);

		if (!elements.length) return false;
		if (!elements[0]) return false;

		try {
			return await elements[0].isDisplayed();
		} catch {
			return false;
		}
	}

	async waitForSelector(
		selector: string,
		options?: { state?: 'visible' | 'hidden' | 'attached'; timeout?: number },
	): Promise<void> {
		if (!selector?.trim()) return;

		const timeout = options?.timeout ?? DEFAULT_TIMEOUT;
		const state = options?.state ?? 'visible';
		const endTime = Date.now() + Math.max(timeout, 0);

		const isConditionMet = async (targetSelector: string): Promise<boolean> => {
			const elements = await this.#elements(targetSelector);

			if (state === 'hidden') return this.#isElementHidden(elements);
			if (state === 'attached') return this.#isElementAttached(elements);
			return this.#isElementVisible(elements);
		};

		while (Date.now() < endTime) {
			if (await isConditionMet(selector)) return;

			await this.#delay(WAIT_FOR_SELECTOR_POLL_INTERVAL_MS);
		}

		throw new Error(
			`Timeout waiting for selector "${selector}" to become ${state}`,
		);
	}

	async getAllTextContents(
		parentSelector: string,
		childSelector?: string,
	): Promise<string[]> {
		const elements = await this.#nestedElements(parentSelector, childSelector);

		return Promise.all(elements.map((el) => el.getText()));
	}

	async getElementAttribute(
		selector: string,
		attribute: string,
	): Promise<string | null> {
		try {
			const element = this.#driver.$(selector);
			const attributeValue = await element.getAttribute(attribute);
			return attributeValue;
		} catch {
			return null;
		}
	}

	async #getElementValueWithFallback(element: AppiumElement): Promise<string> {
		const attrs = attributeNamesForInputValueRead(this.#isAndroid);
		const fromAttrs = await getFirstNonEmptyAttribute(element, attrs);
		if (fromAttrs) return fromAttrs;
		try {
			const text = await element.getText();
			return text ?? '';
		} catch {
			return '';
		}
	}

	async getInputValue(selector: string): Promise<string> {
		const element = this.#driver.$(selector);
		return await this.#getElementValueWithFallback(element);
	}

	async getNestedElementText(
		parentSelector: string,
		childSelector: string,
	): Promise<string | null> {
		const elements = await this.#nestedElements(parentSelector, childSelector);

		const [first] = elements;

		try {
			if (!first) return null;

			return await first.getText();
		} catch {
			return null;
		}
	}

	async getSelectValue(selector: string): Promise<string> {
		const element = this.#driver.$(selector);
		return await this.#getElementValueWithFallback(element);
	}

	async screenshot(): Promise<Buffer> {
		if (typeof this.#driver.takeScreenshot !== 'function') {
			throw new Error('Screenshots are not supported by this Appium driver.');
		}

		const base64 = await this.#driver.takeScreenshot();

		return Buffer.from(base64, 'base64');
	}

	async launchApp(): Promise<void> {
		if (typeof this.#driver.launchApp !== 'function') {
			throw new Error('App launch is not supported by this Appium driver.');
		}
		await this.#driver.launchApp();
	}

	async activateApp(): Promise<void> {
		const descriptor = this.#getLaunchQueryDescriptor();
		if (descriptor && typeof this.#driver.execute === 'function') {
			await this.#driver.execute('mobile: activateApp', {
				[descriptor.key]: descriptor.value,
			});
			const launched = await this.waitForAppLaunch();
			if (launched === false) {
				throw new Error(
					`App '${descriptor.value}' did not return to the foreground.`,
				);
			}
			return;
		}

		if (typeof this.#driver.launchApp === 'function') {
			await this.#driver.launchApp();
			return;
		}

		throw new Error('App activation is not supported by this Appium driver.');
	}

	async backgroundApp(seconds = -1): Promise<void> {
		if (typeof this.#driver.background === 'function') {
			await this.#driver.background(seconds);
			return;
		}

		if (typeof this.#driver.execute === 'function') {
			await this.#driver.execute('mobile: backgroundApp', { seconds });
			return;
		}

		throw new Error('Putting the app in the background is not supported.');
	}

	/** Terminate the app then launch it so it starts from MainActivity before each scenario. */
	async relaunchApp(): Promise<void> {
		await this.#terminateForegroundApp();
		await this.launchApp();
	}

	/**
	 * Dismiss Android "App keeps stopping" dialog by tapping "Close app" if present.
	 * @deprecated This is a temporary workaround for an emulator build bug. This should be removed
	 * once the underlying emulator issue is fixed. Do not use this as a long-term solution.
	 */
	async dismissAppStoppedDialog(selectors: readonly string[]): Promise<void> {
		if (!this.#isAndroid) return;

		const waitMs = 400; // Short timeout when dialog is absent to avoid long stalls and log spam

		for (const selector of selectors) {
			try {
				const element = this.#driver.$(selector);
				await element.waitForDisplayed({ timeout: waitMs });
				await element.click();
				await this.#delay(DISMISS_DIALOG_DELAY_MS);
				return;
			} catch {
				// not found or not clickable, try next selector
			}
		}
	}

	async selectOption(
		selector: string,
		option: string,
		acceptedValues?: readonly string[],
	): Promise<void> {
		const element = this.#driver.$(selector);
		await element.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
		await element.click();

		const normalizeValue = (value: string): string =>
			value.trim().toLowerCase();

		const optionElement = this.#driver.$(
			nativePickerOptionXPath(this.#isIos, option),
		);

		await optionElement.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
		await optionElement.click();

		// Verify the option was selected (normalize like web step definitions)
		const verifyTimeoutMs = 10_000;
		const deadline = Date.now() + verifyTimeoutMs;
		const accepted = acceptedValues ?? [option];
		const normalizedAccepted = accepted.map(normalizeValue);

		while (Date.now() < deadline) {
			const currentValue = normalizeValue(await this.getSelectValue(selector));
			const currentText = normalizeValue(
				(await this.#driver
					.$(selector)
					.getText()
					.catch(() => '')) ?? '',
			);

			if (normalizedAccepted.includes(currentValue)) return;
			if (normalizedAccepted.includes(currentText)) return;

			await this.#delay(SELECT_OPTION_POLL_INTERVAL_MS);
		}

		throw new Error(
			`Option "${option}" was not selected within ${verifyTimeoutMs}ms (accepted: ${accepted.join(', ')})`,
		);
	}

	/** Check whether at least one element actually exists in the view hierarchy.
	 *  Uses isExisting() rather than array length because the `$()` fallback in
	 *  #elements() returns a placeholder that is always present regardless of DOM state.
	 */
	async #isElementAttached(elements: AppiumElement[]): Promise<boolean> {
		if (!elements.length) return false;

		for (const element of elements) {
			try {
				if (await element.isExisting()) return true;
			} catch {
				// ignore stale or lookup failures for individual elements
			}
		}

		return false;
	}

	async #isElementVisible(elements: AppiumElement[]): Promise<boolean> {
		if (!elements.length) return false;
		if (!elements[0]) return false;

		try {
			return await elements[0].isDisplayed();
		} catch {
			return false;
		}
	}

	async #isElementHidden(elements: AppiumElement[]): Promise<boolean> {
		if (!elements.length) return true;
		if (!elements[0]) return true;

		try {
			const displayed = await elements[0].isDisplayed();

			return !displayed;
		} catch {
			return true;
		}
	}

	textContent(selector: string): Promise<string | null> {
		return this.#driver
			.$(selector)
			.getText()
			.catch(() => null);
	}

	getAppIdentifier(): string | undefined {
		return this.#appIdentifier;
	}

	/** Native UIs use pickers, not DOM select/option elements. */
	hasDomSelectOptions(): boolean {
		return false;
	}

	/**
	 * Checks if the app state requires activation (not running, suspended, or in background).
	 */
	#needsActivation(state: number | null): boolean {
		if (state === null) return false;
		switch (state) {
			case APP_STATE_NOT_RUNNING:
			case APP_STATE_SUSPENDED_OR_INACTIVE:
			case APP_STATE_BACKGROUND:
				return true;
		}

		return false;
	}

	/**
	 * Verifies that the app stays in foreground for a sustained period.
	 * Returns true if verified, false if dropped from foreground.
	 */
	async #verifySustainedForeground(
		descriptor: AppIdentifierDescriptor,
		deadline: number,
		requireStateQuery: boolean,
	): Promise<boolean> {
		const sustainMs = Math.max(
			0,
			Math.min(SUSTAINED_FOREGROUND_MS, deadline - Date.now()),
		);
		await this.#delay(sustainMs);
		const again = await this.#queryAppState(descriptor);
		return (
			again === APP_STATE_FOREGROUND || (!requireStateQuery && again === null)
		);
	}

	/**
	 * Attempts to activate the app if enough time has passed since the last attempt.
	 * Returns the updated lastLaunchAttempt timestamp.
	 */
	async #attemptActivationIfNeeded(
		descriptor: AppIdentifierDescriptor,
		lastLaunchAttempt: number,
	): Promise<number> {
		const now = Date.now();
		if (now - lastLaunchAttempt < LAUNCH_RETRY_WHEN_NOT_RUNNING_MS) {
			return lastLaunchAttempt;
		}

		if (typeof this.#driver.execute !== 'function') {
			return now;
		}

		try {
			await this.#driver.execute('mobile: activateApp', {
				[descriptor.key]: descriptor.value,
			});
		} catch {
			// ignore, keep polling
		}

		return now;
	}

	async #pollForForegroundApp(
		descriptor: AppIdentifierDescriptor,
		deadline: number,
		intervalMs: number,
		requireStateQuery: boolean,
	): Promise<boolean> {
		let lastLaunchAttempt = 0;

		while (Date.now() < deadline) {
			const state = await this.#queryAppState(descriptor);

			if (state === null) return !requireStateQuery;

			if (state === APP_STATE_FOREGROUND) {
				const verified = await this.#verifySustainedForeground(
					descriptor,
					deadline,
					requireStateQuery,
				);
				if (verified) return true;
			}

			if (this.#needsActivation(state)) {
				lastLaunchAttempt = await this.#attemptActivationIfNeeded(
					descriptor,
					lastLaunchAttempt,
				);
			}

			const remaining = deadline - Date.now();
			if (remaining <= 0) break;

			await this.#delay(
				Math.min(intervalMs, Math.max(remaining, MIN_APP_LAUNCH_DELAY_MS)),
			);
		}

		return false;
	}

	async waitForAppLaunch(options?: {
		intervalMs?: number;
		requireStateQuery?: boolean;
		timeoutMs?: number;
	}): Promise<boolean> {
		const descriptor = this.#getLaunchQueryDescriptor();

		const requireStateQuery = options?.requireStateQuery ?? false;

		if (!descriptor) return !requireStateQuery;

		const timeoutMs = Math.max(
			options?.timeoutMs ?? DEFAULT_APP_LAUNCH_TIMEOUT_MS,
			0,
		);
		const intervalMs = Math.max(
			options?.intervalMs ?? DEFAULT_APP_LAUNCH_POLL_INTERVAL_MS,
			MIN_APP_LAUNCH_DELAY_MS,
		);

		if (timeoutMs === 0) {
			const state = await this.#queryAppState(descriptor);
			switch (state) {
				case null:
					return !requireStateQuery;
				case APP_STATE_FOREGROUND:
					return true;
				default:
					return false;
			}
		}

		const deadline = Date.now() + timeoutMs;
		return await this.#pollForForegroundApp(
			descriptor,
			deadline,
			intervalMs,
			requireStateQuery,
		);
	}

	async startVideoRecording(options: VideoRecordingOptions): Promise<void> {
		this.#videoTargetPath = options.filePath;

		if (typeof this.#driver.startRecordingScreen === 'function') {
			await this.#driver.startRecordingScreen();

			return;
		}

		if (!this.#isIos) return;

		this.#simulatorRecording = startSimulatorRecording({
			filePath: options.filePath,
		});
	}

	async stopVideoRecording(): Promise<VideoRecordingResult | null> {
		if (this.#isIos) {
			if (!this.#simulatorRecording) return null;

			const recording = this.#simulatorRecording;
			this.#simulatorRecording = undefined;
			await recording.stop();

			if (!this.#videoTargetPath) return null;

			const buffer = await readFile(this.#videoTargetPath);
			const filePath = this.#videoTargetPath;
			this.#videoTargetPath = undefined;

			return {
				buffer,
				filePath,
				mimeType: 'video/mp4',
			};
		}

		if (typeof this.#driver.stopRecordingScreen !== 'function') return null;

		const base64 = await this.#driver.stopRecordingScreen();

		if (!base64) return null;

		const buffer = Buffer.from(base64, 'base64');
		const filePath = this.#videoTargetPath;
		this.#videoTargetPath = undefined;

		return {
			buffer,
			filePath,
			mimeType: 'video/mp4',
		};
	}
}
