import type { UniversalExpect } from './utils/expect';

export interface Locator {
	evaluate: (fn: (el: unknown) => unknown) => Promise<unknown>;
	inputValue: (opts?: { timeout?: number }) => Promise<string>;
	textContent: () => Promise<string | null>;
	locator: (selector: string) => Locator;
	count: () => Promise<number>;
	allTextContents: () => Promise<string[]>;
	first: () => { click: () => Promise<void> };
}

export type MockJsonResponse = {
	status: number;
	body: unknown;
	headers?: Record<string, string>;
};

export interface FrameLocator {
	locator: (selector: string) => { fill: (value: string) => Promise<void> };
}

export interface DriverAdapter {
	click(selector: string): Promise<void>;
	/** Force-click a CSS-hidden element and fail if the selector is missing. */
	clickForced?(selector: string): Promise<void>;
	/** Click the first visible match — use when a selector may match hidden React-portal duplicates. */
	clickFirstVisible?(selector: string): Promise<void>;
	/** Dispatch a keyboard key globally, or after focusing a selector. */
	pressKey?(selectorOrKey: string, key?: string): Promise<void>;
	/** Click an element inside an iframe (e.g. PayPal link inside SDK iframe). */
	clickInFrame?(frameSelector: string, elementSelector: string): Promise<void>;
	/** Wait for an element inside an iframe to be visible. */
	waitForSelectorInFrame?(
		frameSelector: string,
		elementSelector: string,
		options?: { timeout?: number },
	): Promise<void>;
	clickFirstElement?(selector: string): Promise<void>;
	countElements(
		parentSelector: string,
		childSelector?: string,
	): Promise<number>;
	/** Drag an element by a pixel delta. Native adapters use platform gestures; web may omit it. */
	dragElementBy?(selector: string, x: number, y: number): Promise<void>;
	/** Pinch an element in or out. Native adapters use platform gestures; web may omit it. */
	pinchElement?(selector: string, direction: 'in' | 'out'): Promise<void>;
	enterCharsSequentially?(
		selector: string,
		text: string,
		options?: { delay?: number },
	): Promise<void>;
	expect(): UniversalExpect;
	/** Clear an input or textarea. Must be implemented by all adapters for consistent behavior. */
	clear(selector: string): Promise<void>;
	fill(selector: string, value: string): Promise<void>;
	fillSecureField(
		frameSelector: string,
		fieldSelector: string,
		value: string,
		timeoutMs?: number,
	): Promise<void>;
	getBoundingBox?(
		selector: string,
	): Promise<{ x: number; y: number; width: number; height: number }>;
	/** Navigate the active native app through an app/universal link. Native only. */
	openDeepLink?(url: string): Promise<void>;
	getAllTextContents(
		parentSelector: string,
		childSelector?: string,
	): Promise<string[]>;
	getElementAttribute?(
		selector: string,
		attribute: string,
	): Promise<string | null>;
	getInputValue(selector: string): Promise<string>;
	/** Read the HTML5 constraint-validation message for a form field (e.g. input.validationMessage). */
	getValidationMessage?(selector: string): Promise<string>;
	getNestedElementText(
		parentSelector: string,
		childSelector: string,
	): Promise<string | null>;
	getSelectValue(selector: string): Promise<string>;
	getViewportSize?(): { width: number; height: number };
	getAppIdentifier?(): string | undefined;
	goBack?(): Promise<void>;
	goto?(url: string): Promise<void>;
	/** Dismiss the on-screen keyboard (e.g. after CVV so Country field is visible). Native only. */
	hideKeyboard?(): Promise<void>;
	/** False for native (picker) UIs; true or undefined for web (DOM select/option). */
	hasDomSelectOptions?(): boolean;
	/** Bring this page/tab to front (e.g. switch back from popup to main page). */
	bringToFront?(): Promise<void>;
	/** Resume a native app that is already installed and in the background. */
	activateApp?(): Promise<void>;
	/** Send a native app to the background. Negative or omitted seconds keep it there. */
	backgroundApp?(seconds?: number): Promise<void>;
	/** Open a new browser tab in the same session and return a DriverAdapter for it. */
	newTab?(): Promise<DriverAdapter>;
	isMobileView?(): boolean;
	// Indicates whether a selector is visible (not just present).
	isVisibleSelector?(selector: string): Promise<boolean>;
	isVisible?(selector: string): Promise<boolean>;
	dismissAppStoppedDialog?(selectors: readonly string[]): Promise<void>;
	launchApp?(): Promise<void>;
	relaunchApp?(): Promise<void>;
	resetAppState?(): Promise<void>;
	screenshot?(): Promise<Buffer>;
	scrollBy?(x: number, y: number): Promise<void>;
	scrollElementHorizontally?(selector: string, pixels: number): Promise<void>;
	selectOption(
		selector: string,
		option: string,
		acceptedValues?: readonly string[],
	): Promise<void>;
	startVideoRecording?(options: VideoRecordingOptions): Promise<void>;
	stopVideoRecording?(): Promise<VideoRecordingResult | null>;
	textContent(selector: string): Promise<string | null>;
	title?(): Promise<string>;
	/** Text content of an element inside an iframe (e.g. PayPal CTA label). */
	textContentInFrame?(
		frameSelector: string,
		elementSelector: string,
	): Promise<string | null>;
	/** Get aria-label attribute of an element inside an iframe (e.g. PayPal CTA button). */
	getAriaLabelInFrame?(
		frameSelector: string,
		elementSelector: string,
	): Promise<string | null>;
	url?(): string;
	/** Wait for page URL to match pattern (e.g. after clicking a link). */
	waitForURL?(pattern: string | RegExp, timeoutMs?: number): Promise<void>;
	/** Wait for the page to reach a load state (e.g. 'networkidle' for SPA hydration). */
	waitForLoadState?(
		state: 'load' | 'domcontentloaded' | 'networkidle',
		options?: { timeout?: number },
	): Promise<void>;
	/**
	 * Navigate client-side via the History API without triggering a full HTTP request.
	 * Useful post-logout: preserves the SPA's logged-out auth state while changing the
	 * URL, avoiding server-side session re-authentication from persistent cookies.
	 */
	pushState?(path: string): Promise<void>;
	/** Reload the current page. */
	reloadPage?(): Promise<void>;
	/** Simulate network offline (true) or restore network (false). */
	setOffline?(offline: boolean): Promise<void>;
	/** Mock a JSON HTTP response before navigation. Web only. */
	mockJsonResponse?(
		matcher: string | RegExp | ((url: string) => boolean),
		body: unknown,
		status?: number,
		options?: { times?: number },
	): Promise<void>;
	/** Remove one mocked response pattern or every response mock created by the adapter. */
	clearMockResponses?(
		matcher?: string | RegExp | ((url: string) => boolean),
	): Promise<void>;
	/** Clear cookies for the current browser context. Web only. */
	clearCookies?(): Promise<void>;
	waitForAppLaunch?(options?: {
		intervalMs?: number;
		requireStateQuery?: boolean;
		timeoutMs?: number;
	}): Promise<boolean>;
	waitForSelector?(
		selector: string,
		options?: {
			state?: 'visible' | 'hidden' | 'attached';
			timeout?: number;
			firstVisible?: boolean;
		},
	): Promise<void>;
	/** Execute a JavaScript expression in the page context (web only). */
	evaluateScript?(script: string): Promise<void>;
	/** Return whether a checkbox or radio input is currently checked (web only). */
	isChecked?(selector: string): Promise<boolean>;
	/** Wait for popup opened by openPopup(), return adapter for the popup page. */
	waitForPopupAndGetAdapter?(
		openPopup: () => Promise<void>,
		timeoutMs?: number,
	): Promise<DriverAdapter>;
	/** Wait for any already-open page in the browser context to match the URL pattern (for target=_blank links). */
	waitForNewPageURL?(
		pattern: string | RegExp,
		timeoutMs?: number,
	): Promise<void>;
	/** Pause execution for interactive debugging (Playwright inspector). No-op in non-Playwright drivers. */
	debugPause?(): Promise<void>;
}

export type VideoRecordingOptions = {
	filePath: string;
};

export type VideoRecordingResult = {
	buffer?: Buffer;
	filePath?: string;
	sourcePath?: string;
	mimeType?: string;
};
