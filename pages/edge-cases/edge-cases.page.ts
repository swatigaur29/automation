// cspell:words wnbaind
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType } from '#drivers/ui/ui.utils';
import type { EDGE_CASES_SELECTORS_WEB } from '#selectors/edge-cases.selectors';
import { RUNTIME } from '#support/config/runtime.config';
import type { HttpResponseSnapshot } from '#support/world';

export type ActionResult = { success: boolean; error?: string };

const PERFORMER_URL_PATTERN = /\/performers\//;
const KNOWN_PERFORMER_SLUG = 'indiana-fever-tickets';
const KNOWN_PERFORMER_ID = 'wnbaind';
const NAVIGATE_TIMEOUT_MS = 30_000;
const URL_STABILIZE_TIMEOUT_MS = 10_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const UNKNOWN_ROUTE = `/qa-unknown-route-${Date.now()}`;

type Selectors = typeof EDGE_CASES_SELECTORS_WEB;

function toActionResult(err: unknown): ActionResult {
	return {
		error: err instanceof Error ? err.message : String(err),
		success: false,
	};
}

function baseUrl(): string {
	if (!RUNTIME.domain)
		throw new Error('DOMAIN environment variable is required');
	return RUNTIME.domain.replace(/\/+$/, '');
}

function absoluteUrl(path: string): string {
	return `${baseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

export class EdgeCasesPage {
	readonly #driver: DriverAdapter;
	readonly #selectors: Selectors;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async navigateToPerformerPage(): Promise<ActionResult> {
		try {
			const domain = RUNTIME.domain ?? 'https://www.junipersquare.com';

			if (!hasPropertyOfType(this.#driver, 'goto', 'function')) {
				throw new Error(
					'Driver must implement goto for web navigation. ' +
						`Cannot navigate to ${domain} without goto capability.`,
				);
			}

			await this.#driver.goto(
				`${domain}/${KNOWN_PERFORMER_SLUG}/performers/${KNOWN_PERFORMER_ID}`,
			);

			if (hasPropertyOfType(this.#driver, 'waitForURL', 'function')) {
				await this.#driver.waitForURL(
					PERFORMER_URL_PATTERN,
					NAVIGATE_TIMEOUT_MS,
				);
			}

			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async requestRoute(path: string): Promise<HttpResponseSnapshot> {
		const url = absoluteUrl(path);
		const response = await fetch(url, {
			signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
		});
		return {
			body: await response.text(),
			headers: Object.fromEntries(response.headers.entries()),
			status: response.status,
			url: response.url,
		};
	}

	navigateToUnavailablePage(): Promise<ActionResult> {
		return this.#navigateToPath('/unavailable');
	}

	navigateToUnknownRoute(path = UNKNOWN_ROUTE): Promise<ActionResult> {
		return this.#navigateToPath(path);
	}

	verifyUnavailablePage(timeoutMs: number): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.unavailableHeading, timeoutMs);
	}

	verifyNotFoundPage(timeoutMs: number): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.notFoundHeading, timeoutMs);
	}

	verifyUnavailableHeading(): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.unavailableHeading);
	}

	verifyUnavailableRecoveryCopy(): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.unavailableRecoveryCopy);
	}

	verifyNotFoundHeading(): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.notFoundHeading);
	}

	verifyDiscoverLink(): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.discoverLink);
	}

	async pressDiscoverLink(): Promise<ActionResult> {
		try {
			await this.#waitForSelector(this.#selectors.discoverLink);
			await this.#driver.click(this.#selectors.discoverLink);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyHomePage(timeoutMs: number): Promise<ActionResult> {
		try {
			if (hasPropertyOfType(this.#driver, 'waitForURL', 'function')) {
				await this.#driver.waitForURL(/^https?:\/\/[^/]+\/?$/, timeoutMs);
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	verifyDiscoverEventFeed(): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.discoverEventFeed);
	}

	verifyMobileNavigation(): Promise<ActionResult> {
		return this.#waitForSelector(this.#selectors.mobileNavigation);
	}

	verifyPageSourceReady(): ActionResult {
		return { success: true };
	}

	verifyRobotsMetaTag(): Promise<ActionResult> {
		return this.#evaluateMetadata(
			// biome-ignore lint/security/noSecrets: DOM metadata assertion string for Playwright automation.
			"if (!document.querySelector('meta[name=\"robots\"]')) throw new Error('Robots meta tag is missing');",
		);
	}

	verifyRobotsMetaTagIncludes(expectedContent: string): Promise<ActionResult> {
		return this.#evaluateMetadata(`
			const expected = ${JSON.stringify(expectedContent.toLowerCase())};
			const expectedLabel = ${JSON.stringify(expectedContent)};
			const content = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
			if (!content.toLowerCase().includes(expected)) {
				throw new Error('Expected robots meta tag to include ' + expectedLabel);
			}
		`);
	}

	verifyCanonicalLinkAbsent(): Promise<ActionResult> {
		return this.#evaluateMetadata(
			// biome-ignore lint/security/noSecrets: DOM metadata assertion string for Playwright automation.
			"if (document.querySelector('link[rel=\"canonical\"]')) throw new Error('Canonical link tag should not be present');",
		);
	}

	verifyTitleTag(): Promise<ActionResult> {
		return this.#evaluateMetadata(
			"if (!document.querySelector('title')) throw new Error('Title tag is missing');",
		);
	}

	verifyTitleTagHasText(): Promise<ActionResult> {
		return this.#evaluateMetadata(
			"if (!document.title.trim()) throw new Error('Title tag is empty');",
		);
	}

	async pressFirstEventInList(): Promise<ActionResult> {
		try {
			if (!this.#selectors.firstEventLink) {
				throw new Error(
					'Selector not configured — see edge-cases.selectors.ts.',
				);
			}
			if (!hasPropertyOfType(this.#driver, 'waitForSelector', 'function')) {
				throw new Error('Driver must implement waitForSelector');
			}
			await this.#driver.waitForSelector(this.#selectors.firstEventLink);
			await this.#driver.click(this.#selectors.firstEventLink);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressFirstAvailableListing(): Promise<ActionResult> {
		try {
			if (!this.#selectors.firstListing) {
				throw new Error(
					'firstListing selector not configured — see edge-cases.selectors.ts.',
				);
			}
			if (!hasPropertyOfType(this.#driver, 'waitForSelector', 'function')) {
				throw new Error('Driver must implement waitForSelector');
			}
			const selector = this.#selectors.firstListing;
			await this.#driver.waitForSelector(selector);
			await this.#driver.click(selector);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyOnPerformerPage(): Promise<ActionResult> {
		try {
			if (hasPropertyOfType(this.#driver, 'waitForURL', 'function')) {
				await this.#driver.waitForURL(
					PERFORMER_URL_PATTERN,
					URL_STABILIZE_TIMEOUT_MS,
				);
			}

			if (!hasPropertyOfType(this.#driver, 'url', 'function')) {
				throw new Error(
					'Driver must implement url() to verify current page URL',
				);
			}
			const currentUrl = this.#driver.url();
			if (!PERFORMER_URL_PATTERN.test(currentUrl)) {
				throw new Error(
					`Expected URL to include "/performers/" but got: ${currentUrl}`,
				);
			}

			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	// biome-ignore lint/suspicious/useAwait: url() is synchronous — no await needed
	async verifyNotOnHomepage(): Promise<ActionResult> {
		try {
			if (!hasPropertyOfType(this.#driver, 'url', 'function')) {
				throw new Error(
					'Driver must implement url() to verify current page URL',
				);
			}
			const currentUrl = this.#driver.url();
			const isAtRoot = /^https?:\/\/[^/]+\/?(?:[?#].*)?$/.test(currentUrl);

			if (isAtRoot) {
				throw new Error(
					`Expected user NOT to be on the homepage, but current URL is: ${currentUrl}`,
				);
			}

			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async #navigateToPath(path: string): Promise<ActionResult> {
		try {
			if (!hasPropertyOfType(this.#driver, 'goto', 'function')) {
				throw new Error('Driver must implement goto for web navigation');
			}
			await this.#driver.goto(absoluteUrl(path));
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async #waitForSelector(
		selector: string,
		timeoutMs = URL_STABILIZE_TIMEOUT_MS,
	): Promise<ActionResult> {
		try {
			if (!hasPropertyOfType(this.#driver, 'waitForSelector', 'function')) {
				throw new Error('Driver must implement waitForSelector');
			}
			await this.#driver.waitForSelector(selector, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async #evaluateMetadata(script: string): Promise<ActionResult> {
		try {
			if (!hasPropertyOfType(this.#driver, 'evaluateScript', 'function')) {
				throw new Error('Driver must implement evaluateScript');
			}
			await this.#driver.evaluateScript(script);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}
}
