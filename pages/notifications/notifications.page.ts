import { strict as assert } from 'node:assert';
import { BROWSER_CONFIG } from '#drivers/ui/browser/browser.config';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType, navigateWithGoto } from '#drivers/ui/ui.utils';
import {
	dismissWebBlockingOverlaysIfPresent,
	WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
} from '#pages/common/overlays';
import type { NotificationsSelectorsWeb } from '#selectors/notifications.selectors';
import { RUNTIME } from '#support/config/runtime.config';

const PAGE_READY_TIMEOUT_MS = 20_000;
const DEFAULT_WAIT_MS = 5_000;
const SERVICE_UNAVAILABLE_STATUS = 503;
const SMS_SUBSCRIPTION_API_PATHS = new Set([
	'/notifications/sms',
	'/notifications/sms-alerts',
	'/preferences/sms',
]);

type ContactDetails = {
	emailAddress?: string;
	phoneNumber?: string;
};

function toAbsoluteUrl(pathOrUrl: string): string {
	if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
	if (!RUNTIME.domain)
		throw new Error('DOMAIN environment variable is required');
	return new URL(pathOrUrl, RUNTIME.domain).toString();
}

function normalizePhone(value: string): string {
	return value.replace(/\D/g, '');
}

function normalizeApiPath(pathname: string): string {
	return pathname.replace(/^\/api(?=\/)/, '').toLowerCase();
}

function isSmsSubscriptionApi(url: string): boolean {
	try {
		const normalizedPath = normalizeApiPath(new URL(url).pathname);
		return (
			SMS_SUBSCRIPTION_API_PATHS.has(normalizedPath) ||
			normalizedPath.startsWith('/notifications/sms/') ||
			normalizedPath.startsWith('/preferences/sms/')
		);
	} catch {
		return false;
	}
}

export class NotificationsPage {
	#driver: DriverAdapter;
	#selectors: NotificationsSelectorsWeb;

	constructor(driver: DriverAdapter, selectors: NotificationsSelectorsWeb) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async visit(route: string): Promise<void> {
		await navigateWithGoto(this.#driver, toAbsoluteUrl(route), {
			missingGotoMessage:
				'Driver must implement goto for SMS alerts page navigation',
		});
		await this.waitForPageReady();
	}

	async openMobileDeepLink(query = ''): Promise<void> {
		this.assertMobileWebViewport();
		const suffix = query.trim();
		const route = `/notifications/sms-alerts${suffix ? `?${suffix}` : ''}`;
		await this.visit(route);
	}

	async addCampaignAttribution(query: string): Promise<void> {
		const currentUrl = this.#driver.url?.();
		if (!currentUrl) {
			await this.openMobileDeepLink(query);
			return;
		}
		const url = new URL(currentUrl);
		const params = new URLSearchParams(query);
		for (const [key, value] of params) url.searchParams.set(key, value);
		await this.visit(url.toString());
	}

	async waitForPageReady(
		timeoutMs: number = PAGE_READY_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForLoadState?.('domcontentloaded', {
			timeout: BROWSER_CONFIG.navigationTimeout,
		});
		await dismissWebBlockingOverlaysIfPresent(this.#driver, {
			timeoutMs: WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
		});
		await this.#waitForVisible(this.#selectors.pageReady, timeoutMs);
		await this.#waitForVisible(this.#selectors.heading, timeoutMs);
	}

	async waitForRoute(timeoutMs: number = DEFAULT_WAIT_MS): Promise<void> {
		if (typeof this.#driver.waitForURL === 'function') {
			await this.#driver.waitForURL(this.#selectors.urlPattern, timeoutMs);
			return;
		}
		const currentUrl = this.#driver.url?.() ?? '';
		assert.match(currentUrl, this.#selectors.urlPattern);
	}

	async seeHeading(timeoutMs: number = DEFAULT_WAIT_MS): Promise<void> {
		await this.#waitForVisible(this.#selectors.heading, timeoutMs);
	}

	async seeField(label: string, timeoutMs = DEFAULT_WAIT_MS): Promise<void> {
		await this.#waitForVisible(this.#selectors.field(label), timeoutMs);
	}

	async seeSubmitButton(
		label: string,
		timeoutMs = DEFAULT_WAIT_MS,
	): Promise<void> {
		await this.#waitForVisible(this.#selectors.submitButton(label), timeoutMs);
	}

	async submitContactDetails(details: ContactDetails): Promise<void> {
		if (details.emailAddress !== undefined) {
			await this.#driver.fill(
				this.#selectors.field('Email Address'),
				details.emailAddress,
			);
		}
		if (details.phoneNumber !== undefined) {
			await this.#driver.fill(
				this.#selectors.field('Phone Number'),
				details.phoneNumber,
			);
		}
		await this.#driver.click(this.#selectors.submitButton());
	}

	async seeInlineError(
		message: string,
		timeoutMs: number = DEFAULT_WAIT_MS,
	): Promise<void> {
		await this.#waitForVisible(
			this.#selectors.errorMessage(message),
			timeoutMs,
		);
	}

	async seeSuccessMessage(timeoutMs: number = DEFAULT_WAIT_MS): Promise<void> {
		await this.#waitForVisible(this.#selectors.successMessage, timeoutMs);
	}

	async seeSubscriptionError(
		timeoutMs: number = DEFAULT_WAIT_MS,
	): Promise<void> {
		await this.#waitForVisible(this.#selectors.errorMessage(), timeoutMs);
	}

	async prepareSubscriptionUnavailable(): Promise<void> {
		if (!this.#driver.mockJsonResponse) {
			throw new Error(
				'SMS subscription failure coverage requires a web adapter that can mock API responses.',
			);
		}
		await this.#driver.mockJsonResponse(
			isSmsSubscriptionApi,
			{
				error: 'SMS alert subscription is unavailable',
				message: 'SMS alert subscription is unavailable',
			},
			SERVICE_UNAVAILABLE_STATUS,
		);
	}

	async assertPreferenceOptedInFor(emailAddress: string): Promise<void> {
		await this.seeSuccessMessage();
		const bodyText = (await this.#driver.textContent('body')) ?? '';
		assert.ok(
			bodyText.includes(emailAddress) ||
				/subscribed|opted in|signed up|thank you/i.test(bodyText),
			`Expected SMS alerts preference to appear opted in for ${emailAddress}.`,
		);
	}

	async expectFieldValue(
		label: string,
		expectedValue: string,
		timeoutMs: number = DEFAULT_WAIT_MS,
	): Promise<void> {
		const selector = this.#selectors.field(label);
		await this.#waitForVisible(selector, timeoutMs);
		const actualValue = await this.#driver.getInputValue(selector);
		const matches = label.toLowerCase().includes('phone')
			? normalizePhone(actualValue) === normalizePhone(expectedValue)
			: actualValue === expectedValue;
		assert.ok(
			matches,
			`Expected ${label} field to contain "${expectedValue}", got "${actualValue}".`,
		);
	}

	assertUrlIncludes(fragment: string): void {
		const currentUrl = this.#driver.url?.() ?? '';
		assert.ok(
			currentUrl.includes(fragment),
			`Expected SMS alerts URL to include "${fragment}", got "${currentUrl}".`,
		);
	}

	assertMobileWebViewport(): void {
		if (!hasPropertyOfType(this.#driver, 'isMobileView', 'function')) {
			throw new Error(
				'Driver must implement isMobileView for mobile web checks.',
			);
		}
		assert.equal(
			this.#driver.isMobileView(),
			true,
			'Expected mobile web runtime for SMS alerts mobile web scenarios.',
		);
	}

	async #waitForVisible(
		selector: string,
		timeoutMs: number = DEFAULT_WAIT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}
}
