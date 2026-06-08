import { readFile } from 'node:fs/promises';
import type { Locator, Page } from 'playwright';
import { expect } from 'playwright/test';
import {
	ARTIFACTS,
	withFailureScreenshotFontPolicy,
} from '#support/config/artifacts.config';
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
import { BROWSER_CONFIG } from './browser.config';

const MOBILE_VIEWPORT_WIDTH = 768;
const SECURE_FIELD_DIRECT_WAIT_TIMEOUT_MS = 1_500;
const SECURE_FIELD_IFRAME_PROBE_TIMEOUT_MS = 500;
const SECURE_FIELD_DIRECT_RETRY_TIMEOUT_MS = 3_000;
type MockUrlPattern = string | RegExp | ((url: string) => boolean);
type PlaywrightUrlPattern = string | RegExp | ((url: URL) => boolean);

export class PlaywrightAdapter implements DriverAdapter {
	#page: Page;
	#videoStopped = false;
	#videoTargetPath?: string;
	#mockedUrlPatterns = new Map<MockUrlPattern, PlaywrightUrlPattern>();

	constructor(page: Page) {
		this.#page = page;
	}

	async bringToFront(): Promise<void> {
		await this.#page.bringToFront();
	}

	async newTab(): Promise<PlaywrightAdapter> {
		const newPage = await this.#page.context().newPage();
		return new PlaywrightAdapter(newPage);
	}

	click(selector: string): Promise<void> {
		return this.#page.click(selector);
	}

	async clickForced(selector: string): Promise<void> {
		await this.#page.evaluate((sel) => {
			const view = globalThis as unknown as {
				document: {
					evaluate: (
						expression: string,
						contextNode: unknown,
						namespaceResolver: null,
						resultType: number,
						result: null,
					) => { singleNodeValue: unknown };
					querySelector: (selector: string) => unknown;
				};
				XPathResult: { FIRST_ORDERED_NODE_TYPE: number };
			};
			const doc = view.document;
			const isXPath = sel.startsWith('//') || sel.startsWith('(');
			const el = isXPath
				? doc.evaluate(
						sel,
						doc,
						null,
						view.XPathResult.FIRST_ORDERED_NODE_TYPE,
						null,
					).singleNodeValue
				: doc.querySelector(sel);
			if (!el || typeof (el as { click?: unknown }).click !== 'function') {
				throw new Error(`clickForced: element not found for selector "${sel}"`);
			}
			(el as { click: () => void }).click();
		}, selector);
	}

	/** Click the first visible match — use when a selector may match hidden React-portal duplicates. */
	clickFirstVisible(selector: string): Promise<void> {
		return this.#page
			.locator(selector)
			.filter({ visible: true })
			.first()
			.click();
	}

	pressKey(selectorOrKey: string, key?: string): Promise<void> {
		if (key === undefined) {
			return this.#page.keyboard.press(selectorOrKey);
		}
		return this.#page.press(selectorOrKey, key);
	}

	async clickInFrame(
		frameSelector: string,
		elementSelector: string,
	): Promise<void> {
		const locator = this.#page
			.frameLocator(frameSelector)
			.locator(elementSelector);
		await locator.waitFor({
			state: 'visible',
			timeout: BROWSER_CONFIG.selectorTimeout,
		});
		await locator.scrollIntoViewIfNeeded();
		await locator.click();
	}

	async waitForSelectorInFrame(
		frameSelector: string,
		elementSelector: string,
		options?: { timeout?: number },
	): Promise<void> {
		const locator = this.#page
			.frameLocator(frameSelector)
			.locator(elementSelector);
		await locator.waitFor({
			state: 'visible',
			timeout: options?.timeout ?? BROWSER_CONFIG.selectorTimeout,
		});
	}

	async waitForPopupAndGetAdapter(
		openPopup: () => Promise<void>,
		timeoutMs: number = BROWSER_CONFIG.selectorTimeout,
	): Promise<DriverAdapter> {
		const popupPromise = this.#page.waitForEvent('popup', {
			timeout: timeoutMs,
		});
		await openPopup();
		const popupPage = await popupPromise;
		return new PlaywrightAdapter(popupPage);
	}

	async clickFirstElement(selector: string): Promise<void> {
		await this.#page.locator(selector).first().click();
	}

	countElements(
		parentSelector: string,
		childSelector?: string,
	): Promise<number> {
		const parent = this.#page.locator(parentSelector);
		const target = childSelector ? parent.locator(childSelector) : parent;

		return target.count();
	}

	// biome-ignore lint/complexity/noExcessiveLinesPerFunction: Config object
	expect(): UniversalExpect {
		function resolve(
			this: PlaywrightAdapter,
			subject: string | Locator,
		): Locator {
			if (typeof subject === 'string') {
				return this.#page.locator(subject);
			}

			return subject;
		}

		function createAssertion(
			this: PlaywrightAdapter,
			subject: string | Locator,
			negate: boolean,
		) {
			const locator = resolve.call(this, subject);
			const assertion = expect(locator);

			return negate ? assertion.not : assertion;
		}

		async function attribute(
			this: PlaywrightAdapter,
			subject: string | Locator,
			negate: boolean,
			name: string,
			value?: Text,
			options?: Timeout,
		): Promise<void> {
			const assertion = createAssertion.call(this, subject, negate);

			if (value !== undefined)
				await assertion.toHaveAttribute(name, value, options);
			else await assertion.toHaveAttribute(name, /.*/, options);
		}

		async function exist(
			this: PlaywrightAdapter,
			subject: string | Locator,
			negate: boolean,
			options?: Timeout,
		): Promise<void> {
			const locator = resolve.call(this, subject);

			if (negate) {
				await expect(locator).toHaveCount(0, options);

				return;
			}

			await expect(locator).not.toHaveCount(0, options);
		}

		async function text(
			this: PlaywrightAdapter,
			subject: string | Locator,
			negate: boolean,
			value: Text,
			options?: Timeout,
		): Promise<void> {
			const assertion = createAssertion.call(this, subject, negate);

			await assertion.toHaveText(value, options);
		}

		async function textContains(
			this: PlaywrightAdapter,
			subject: string | Locator,
			negate: boolean,
			value: Text,
			options?: Timeout,
		): Promise<void> {
			const assertion = createAssertion.call(this, subject, negate);

			await assertion.toContainText(value, options);
		}

		async function visible(
			this: PlaywrightAdapter,
			target: string | Locator,
			negate: boolean,
			options: Timeout,
		): Promise<void> {
			const assertion = createAssertion.call(this, target, negate);

			await assertion.toBeVisible(options);
		}

		async function hasValue(
			this: PlaywrightAdapter,
			subject: string | Locator,
			negate: boolean,
			expected: Text,
			options?: Timeout,
		): Promise<void> {
			const assertion = createAssertion.call(this, subject, negate);

			await assertion.toHaveValue(expected, options);
		}

		function toBeGreaterThan(actual: number, expected: number): void {
			expect(actual).toBeGreaterThan(expected);
		}

		function toContain(actual: string, expected: string): void {
			expect(actual).toContain(expected);
		}

		return createUniversalExpect({
			attribute: attribute.bind(this),
			exist: exist.bind(this),
			resolve: resolve.bind(this),
			text: text.bind(this),
			textContains: textContains.bind(this),
			toBeGreaterThan: toBeGreaterThan.bind(this),
			toContain: toContain.bind(this),
			value: hasValue.bind(this),
			visible: visible.bind(this),
		});
	}

	async enterCharsSequentially(
		selector: string,
		text: string,
		options?: { delay?: number },
	): Promise<void> {
		await this.#page
			.locator(selector)
			.pressSequentially(text, { delay: options?.delay });
	}

	clear(selector: string): Promise<void> {
		return this.#page.locator(selector).clear();
	}

	fill(selector: string, value: string): Promise<void> {
		return this.#page.fill(selector, value);
	}

	async fillSecureField(
		frameSelector: string,
		fieldSelector: string,
		value: string,
		timeoutMs?: number,
	): Promise<void> {
		const timeout = timeoutMs ?? BROWSER_CONFIG.selectorTimeout;
		const directField = this.#page.locator(fieldSelector).first();

		try {
			await directField.waitFor({
				state: 'visible',
				timeout: SECURE_FIELD_DIRECT_WAIT_TIMEOUT_MS,
			});
			await directField.fill(value);
			return;
		} catch {
			// Hosted fields live inside provider iframes; direct inputs are used by the current secure modal.
		}

		const iframe = this.#page.locator(frameSelector).first();
		const iframeVisible = await iframe
			.isVisible({
				timeout: Math.min(timeout, SECURE_FIELD_IFRAME_PROBE_TIMEOUT_MS),
			})
			.catch(() => false);
		if (!iframeVisible) {
			await directField.waitFor({
				state: 'visible',
				timeout,
			});
			await directField.fill(value);
			return;
		}

		const field = this.#page
			.frameLocator(frameSelector)
			.locator(fieldSelector)
			.first();
		const winner = await Promise.any([
			directField
				.waitFor({
					state: 'visible',
					timeout: Math.min(timeout, SECURE_FIELD_DIRECT_RETRY_TIMEOUT_MS),
				})
				.then(() => 'direct' as const),
			field
				.waitFor({ state: 'visible', timeout })
				.then(() => 'iframe' as const),
		]);

		if (winner === 'direct') {
			await directField.fill(value);
			return;
		}

		await field.fill(value);
	}

	async goBack(): Promise<void> {
		await this.#page.goBack({
			timeout: BROWSER_CONFIG.navigationTimeout,
			waitUntil: 'domcontentloaded',
		});
	}

	async goto(url: string): Promise<void> {
		await this.#page.goto(url, {
			timeout: BROWSER_CONFIG.navigationTimeout,
			waitUntil: 'domcontentloaded',
		});
	}

	isMobileView(): boolean {
		const viewportSize = this.#page.viewportSize();
		if (!viewportSize) {
			throw new Error('Viewport size is not available');
		}

		return viewportSize.width <= MOBILE_VIEWPORT_WIDTH;
	}

	async isVisibleSelector(selector: string): Promise<boolean> {
		try {
			await this.#page.waitForSelector(selector, {
				state: 'visible',
				timeout: BROWSER_CONFIG.selectorTimeout,
			});

			return true;
		} catch {
			return false;
		}
	}

	isVisible(sel: string): Promise<boolean> {
		return this.#page.isVisible(sel);
	}

	getAllTextContents(
		parentSelector: string,
		childSelector?: string,
	): Promise<string[]> {
		const parent = this.#page.locator(parentSelector);
		const target = childSelector ? parent.locator(childSelector) : parent;

		return target.allTextContents();
	}

	async getBoundingBox(
		selector: string,
	): Promise<{ x: number; y: number; width: number; height: number }> {
		const box = await this.#page.locator(selector).boundingBox();

		if (!box) {
			throw new Error(`Could not determine bounding box for ${selector}`);
		}

		return box;
	}

	getInputValue(selector: string): Promise<string> {
		return this.#page.locator(selector).inputValue();
	}

	async getElementAttribute(
		selector: string,
		attribute: string,
	): Promise<string | null> {
		try {
			return await this.#page.locator(selector).first().getAttribute(attribute);
		} catch {
			return null;
		}
	}

	async getValidationMessage(selector: string): Promise<string> {
		type InputElementLike = { validationMessage?: string };
		const result = await this.#page
			.locator(selector)
			.first()
			.evaluate((el: InputElementLike) => el.validationMessage ?? '');
		return typeof result === 'string' ? result : '';
	}

	getNestedElementText(
		parentSelector: string,
		childSelector: string,
	): Promise<string | null> {
		return this.#page
			.locator(parentSelector)
			.locator(childSelector)
			.textContent();
	}

	async getSelectValue(selector: string): Promise<string> {
		type SelectElementLike = {
			tagName?: string;
			value?: string | null;
		};

		const result = await this.#page
			.locator(selector)
			.evaluate((element: SelectElementLike) => {
				const tagName = element.tagName ?? '';

				if (tagName.toUpperCase() !== 'SELECT') return '';

				return element.value ?? '';
			});

		if (typeof result !== 'string') {
			throw new Error('Expected string value from select element');
		}

		return result;
	}

	getViewportSize(): { width: number; height: number } {
		const size = this.#page.viewportSize();

		if (!size) {
			throw new Error('Viewport size is not available');
		}

		return size;
	}

	screenshot(): Promise<Buffer> {
		return withFailureScreenshotFontPolicy(() =>
			this.#page.screenshot({
				animations: 'disabled',
				timeout: ARTIFACTS.failureScreenshotTimeoutMs,
			}),
		);
	}

	async scrollBy(x: number, y: number): Promise<void> {
		await this.#page.evaluate(
			({ deltaX, deltaY }) => {
				const view = globalThis as unknown as {
					scrollBy?: (x: number, y: number) => void;
				};
				view.scrollBy?.(deltaX, deltaY);
			},
			{ deltaX: x, deltaY: y },
		);
	}

	async scrollElementHorizontally(
		selector: string,
		pixels: number,
	): Promise<void> {
		await this.#page.evaluate(
			({ deltaX, sel }) => {
				const view = globalThis as unknown as {
					document: {
						evaluate: (
							expression: string,
							contextNode: unknown,
							namespaceResolver: null,
							resultType: number,
							result: null,
						) => { singleNodeValue: unknown };
						querySelector: (selector: string) => unknown;
					};
					XPathResult: { FIRST_ORDERED_NODE_TYPE: number };
				};
				const doc = view.document;
				const isXPath = sel.startsWith('//') || sel.startsWith('(');
				const el = isXPath
					? doc.evaluate(
							sel,
							doc,
							null,
							view.XPathResult.FIRST_ORDERED_NODE_TYPE,
							null,
						).singleNodeValue
					: doc.querySelector(sel);
				if (
					!el ||
					typeof (el as { scrollLeft?: unknown }).scrollLeft !== 'number'
				) {
					throw new Error(
						`scrollElementHorizontally: element not found for selector "${sel}"`,
					);
				}
				(el as { scrollLeft: number }).scrollLeft += deltaX;
			},
			{ deltaX: pixels, sel: selector },
		);
	}

	async evaluateScript(script: string): Promise<void> {
		await this.#page.evaluate(script);
	}

	isChecked(selector: string): Promise<boolean> {
		return this.#page
			.locator(selector)
			.first()
			.evaluate((el) => (el as unknown as { checked: boolean }).checked);
	}

	async selectOption(selector: string, option: string): Promise<void> {
		await this.#page.selectOption(selector, option);
	}

	startVideoRecording(options: VideoRecordingOptions): Promise<void> {
		this.#videoTargetPath = options.filePath;

		return Promise.resolve();
	}

	async stopVideoRecording(): Promise<VideoRecordingResult | null> {
		if (this.#videoStopped) return null;

		const video = this.#page.video?.();

		if (!video) {
			this.#videoStopped = true;

			return null;
		}

		const sourcePath = await video.path();

		const targetPath =
			(this.#videoTargetPath
				? this.#videoTargetPath.replace(/\.mp4$/i, '.webm')
				: undefined) ?? sourcePath;

		await video.saveAs(targetPath);
		const buffer = await readFile(targetPath);
		await video.delete();
		this.#videoStopped = true;

		return {
			buffer,
			filePath: targetPath,
			mimeType: 'video/webm',
			sourcePath: sourcePath ?? targetPath,
		};
	}

	textContent(selector: string): Promise<string | null> {
		return this.#page.textContent(selector);
	}

	title(): Promise<string> {
		return this.#page.title();
	}

	textContentInFrame(
		frameSelector: string,
		elementSelector: string,
	): Promise<string | null> {
		return this.#page
			.frameLocator(frameSelector)
			.locator(elementSelector)
			.textContent();
	}

	getAriaLabelInFrame(
		frameSelector: string,
		elementSelector: string,
	): Promise<string | null> {
		return this.#page
			.frameLocator(frameSelector)
			.locator(elementSelector)
			.getAttribute('aria-label');
	}

	url(): string {
		return this.#page.url();
	}

	async reloadPage(): Promise<void> {
		await this.#page.reload();
	}

	async setOffline(offline: boolean): Promise<void> {
		await this.#page.context().setOffline(offline);
	}

	async mockJsonResponse(
		matcher: string | RegExp | ((url: string) => boolean),
		body: unknown,
		status: number = 200,
		options?: { times?: number },
	): Promise<void> {
		let fulfilledCount = 0;
		const urlPattern: PlaywrightUrlPattern =
			typeof matcher === 'function'
				? (url) => matcher(url.toString())
				: matcher;
		this.#mockedUrlPatterns.set(matcher, urlPattern);
		await this.#page.route(urlPattern, async (route) => {
			if (options?.times !== undefined && fulfilledCount >= options.times) {
				await route.fallback();
				return;
			}
			fulfilledCount += 1;
			await route.fulfill({
				body: JSON.stringify(body),
				contentType: 'application/json',
				status,
			});
		});
	}

	async clearMockResponses(matcher?: MockUrlPattern): Promise<void> {
		if (matcher) {
			const urlPattern = this.#mockedUrlPatterns.get(matcher);
			if (urlPattern) {
				await this.#page.unroute(urlPattern);
				this.#mockedUrlPatterns.delete(matcher);
			}
			return;
		}
		for (const pattern of this.#mockedUrlPatterns.values()) {
			await this.#page.unroute(pattern);
		}
		this.#mockedUrlPatterns.clear();
	}

	async clearCookies(): Promise<void> {
		await this.#page.context().clearCookies();
	}

	async waitForURL(
		pattern: string | RegExp,
		timeoutMs: number = BROWSER_CONFIG.navigationTimeout,
	): Promise<void> {
		await this.#page.waitForURL(pattern, { timeout: timeoutMs });
	}

	async waitForNewPageURL(
		pattern: string | RegExp,
		timeoutMs: number = BROWSER_CONFIG.navigationTimeout,
	): Promise<void> {
		// Normalize string patterns to a predicate so immediate-match and waitForURL
		// semantics are consistent (Playwright's waitForURL uses URL-pattern matching,
		// not plain substring — use a predicate to ensure both use the same logic).
		const waitPattern =
			typeof pattern === 'string'
				? (url: URL) => url.toString().includes(pattern)
				: pattern;
		const matches = (url: string) =>
			typeof pattern === 'string' ? url.includes(pattern) : pattern.test(url);

		// Exclude the current page so we only inspect tabs opened by actions.
		const existingPages = this.#page
			.context()
			.pages()
			.filter((p) => p !== this.#page);

		if (existingPages.some((p) => matches(p.url()))) return;

		// Wait on any existing tabs that may still be navigating AND any
		// newly-opened tab, so a tab created just before this method runs
		// is not missed because its 'page' event already fired.
		const existingWaiters = existingPages.map((p) =>
			p.waitForURL(waitPattern, { timeout: timeoutMs }),
		);
		const newPageWaiter = this.#page
			.context()
			.waitForEvent('page', { timeout: timeoutMs })
			.then((p) => p.waitForURL(waitPattern, { timeout: timeoutMs }));

		await Promise.any([...existingWaiters, newPageWaiter]);
	}

	async waitForLoadState(
		state: 'load' | 'domcontentloaded' | 'networkidle',
		options?: { timeout?: number },
	): Promise<void> {
		await this.#page.waitForLoadState(state, {
			timeout: options?.timeout ?? BROWSER_CONFIG.navigationTimeout,
		});
	}

	async pushState(path: string): Promise<void> {
		await this.#page.evaluate((p: string) => {
			type BrowserGlobal = {
				history?: {
					pushState: (state: unknown, unused: string, url: string) => void;
				};
				dispatchEvent?: (event: Event) => void;
				PopStateEvent?: new (type: string, init?: { state?: unknown }) => Event;
			};
			const w = globalThis as BrowserGlobal;
			w.history?.pushState({}, '', p);
			if (w.PopStateEvent && w.dispatchEvent) {
				w.dispatchEvent(new w.PopStateEvent('popstate', { state: {} }));
			}
		}, path);
	}

	async debugPause(): Promise<void> {
		await this.#page.pause();
	}

	async waitForSelector(
		selector: string,
		options?: {
			state?: 'visible' | 'hidden' | 'attached';
			timeout?: number;
			firstVisible?: boolean;
		},
	): Promise<void> {
		const timeout = options?.timeout ?? BROWSER_CONFIG.selectorTimeout;
		const state = options?.state ?? 'visible';

		if (state === 'hidden') {
			await this.#page.waitForSelector(selector, { state: 'hidden', timeout });
			return;
		}

		if (state === 'attached') {
			await this.#page.waitForSelector(selector, {
				state: 'attached',
				timeout,
			});
			return;
		}

		if (options?.firstVisible) {
			await this.#page
				.locator(selector)
				.filter({ visible: true })
				.first()
				.waitFor({ state: 'visible', timeout });
			return;
		}

		await this.#page.waitForSelector(selector, { state: 'visible', timeout });
	}
}
