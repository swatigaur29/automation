import { strict as assert } from 'node:assert';
import { BROWSER_CONFIG } from '#drivers/ui/browser/browser.config';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType, navigateWithGoto } from '#drivers/ui/ui.utils';
import {
	dismissWebBlockingOverlaysIfPresent,
	WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
} from '#pages/common/overlays';
import type { MarketingSelectorsWeb } from '#selectors/marketing.selectors';
import { RUNTIME } from '#support/config/runtime.config';

const PAGE_READY_TIMEOUT_MS = 20_000;
const APP_DOWNLOAD_TIMEOUT_MS = 30_000;
const APP_DOWNLOAD_POPUP_TIMEOUT_MS = 5_000;
const MOBILE_COLUMN_TOLERANCE_PX = 24;
const MOBILE_STACK_OVERLAP_TOLERANCE_PX = 8;
const HORIZONTAL_SCROLL_TOLERANCE_PX = 1;

function escapeRegExp(value: string): string {
	return value.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toAbsoluteUrl(pathOrUrl: string): string {
	if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
	if (!RUNTIME.domain) {
		throw new Error('DOMAIN environment variable is required');
	}
	return new URL(pathOrUrl, RUNTIME.domain).toString();
}

function isAppStoreHref(href: string): boolean {
	return href.includes('apps.apple.com') || href.includes('play.google.com');
}

export class PromoCodePage {
	#driver: DriverAdapter;
	#selectors: MarketingSelectorsWeb;
	#appDownloadDestinationPattern?: RegExp;
	#appDownloadPopupAdapter?: DriverAdapter;

	constructor(driver: DriverAdapter, selectors: MarketingSelectorsWeb) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async visit(route: string = this.#selectors.promoCodeRoute): Promise<void> {
		await navigateWithGoto(this.#driver, toAbsoluteUrl(route), {
			missingGotoMessage:
				'Driver must implement goto for promo-code page navigation',
		});
		await this.waitForPageReady();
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

	async seePromoCodePageHeading(): Promise<void> {
		await this.#waitForVisible(this.#selectors.heading);
	}

	async seeCouponContent(): Promise<void> {
		await this.#waitForVisible(this.#selectors.couponContent);
		const count = await this.#driver.countElements(
			this.#selectors.couponCard(),
		);
		assert.ok(count > 0, 'Expected at least one promo-code coupon card.');
	}

	async seeOfferTermsSummary(): Promise<void> {
		await this.#waitForVisible(this.#selectors.termsSummary);
	}

	async seeAppDownloadCallToAction(): Promise<void> {
		await this.#waitForVisible(this.#selectors.appDownloadCta);
	}

	async openCoupon(): Promise<void> {
		await this.#waitForVisible(this.#selectors.couponDetailTrigger);
		await this.#driver.click(this.#selectors.couponDetailTrigger);
	}

	async seeCouponDetailContent(): Promise<void> {
		await this.#waitForVisible(this.#selectors.couponDetailContent);
	}

	async seeOfferTerms(): Promise<void> {
		await this.#waitForVisible(this.#selectors.terms);
	}

	async seeRedemptionGuidance(): Promise<void> {
		await this.#waitForVisible(this.#selectors.redemptionGuidance);
	}

	async seeEmptyPromoCodeGuidance(): Promise<void> {
		await this.#waitForVisible(this.#selectors.emptyStateGuidance);
	}

	async seePathBackToEventDiscovery(): Promise<void> {
		await this.#waitForVisible(this.#selectors.discoveryPathCta);
	}

	async followPathBackToEventDiscovery(): Promise<void> {
		await this.#waitForVisible(this.#selectors.discoveryPathCta);
		await this.#driver.click(this.#selectors.discoveryPathCta);
	}

	async assertDiscoveryFallbackDestination(
		timeoutMs: number = APP_DOWNLOAD_TIMEOUT_MS,
	): Promise<void> {
		if (typeof this.#driver.waitForURL === 'function') {
			await this.#driver.waitForURL(
				/^https?:\/\/[^/]+\/(?:[?#].*)?$/,
				timeoutMs,
			);
			return;
		}
		const currentUrl = this.#driver.url?.() ?? '';
		assert.ok(
			currentUrl.endsWith('/') || currentUrl === `${RUNTIME.domain}`,
			`Expected event discovery destination, got "${currentUrl}".`,
		);
	}

	assertMobileWebViewport(): void {
		assert.equal(
			this.#driver.isMobileView?.(),
			true,
			'Expected mobile web runtime for promo-code mobile layout assertions.',
		);
	}

	async seeCouponContentStackedInOneColumn(): Promise<void> {
		this.assertMobileWebViewport();
		await this.seeCouponContent();
		if (!hasPropertyOfType(this.#driver, 'getBoundingBox', 'function')) {
			throw new Error(
				'Driver must implement getBoundingBox for mobile layout checks',
			);
		}

		const count = await this.#driver.countElements(
			this.#selectors.couponCard(),
		);
		if (count < 2) return;

		const firstCard = await this.#driver.getBoundingBox(
			this.#selectors.couponCard(1),
		);
		const secondCard = await this.#driver.getBoundingBox(
			this.#selectors.couponCard(2),
		);

		assert.ok(
			Math.abs(firstCard.x - secondCard.x) <= MOBILE_COLUMN_TOLERANCE_PX,
			'Expected promo-code coupon cards to align in one column on mobile web.',
		);
		assert.ok(
			secondCard.y >=
				firstCard.y + firstCard.height - MOBILE_STACK_OVERLAP_TOLERANCE_PX,
			'Expected promo-code coupon cards to stack vertically on mobile web.',
		);
	}

	async seeAppDownloadCallToActionWithoutHorizontalScrolling(): Promise<void> {
		this.assertMobileWebViewport();
		await this.seeAppDownloadCallToAction();
		if (!hasPropertyOfType(this.#driver, 'evaluateScript', 'function')) {
			throw new Error(
				'Driver must implement evaluateScript for horizontal scroll checks',
			);
		}

		await this.#driver.evaluateScript(`
			const root = document.documentElement;
			if (!root) {
				throw new Error('documentElement is unavailable');
			}
			if (root.scrollWidth > window.innerWidth + ${HORIZONTAL_SCROLL_TOLERANCE_PX}) {
				throw new Error(
					'Promo-code page overflows horizontally: ' +
						root.scrollWidth +
						'px content width vs ' +
						window.innerWidth +
						'px viewport width',
				);
			}
		`);
	}

	async followAppDownloadCallToAction(): Promise<void> {
		await this.#waitForVisible(this.#selectors.appDownloadCta);
		this.#appDownloadPopupAdapter = undefined;
		this.#appDownloadDestinationPattern = await this.#buildAppDownloadPattern();

		if (typeof this.#driver.waitForPopupAndGetAdapter === 'function') {
			try {
				this.#appDownloadPopupAdapter =
					await this.#driver.waitForPopupAndGetAdapter(
						() => this.#driver.click(this.#selectors.appDownloadCta),
						APP_DOWNLOAD_POPUP_TIMEOUT_MS,
					);
				return;
			} catch (error) {
				const message =
					error instanceof Error ? error.message.toLowerCase() : String(error);
				if (!message.includes('timeout')) throw error;
			}
		}

		await this.#driver.click(this.#selectors.appDownloadCta);
	}

	async reachAppDownloadDestination(
		timeoutMs: number = APP_DOWNLOAD_TIMEOUT_MS,
	): Promise<void> {
		const pattern =
			this.#appDownloadDestinationPattern ??
			/(apps\.apple\.com|play\.google\.com|\/get-app(?:[/?#]|$))/i;

		if (this.#appDownloadPopupAdapter) {
			if (typeof this.#appDownloadPopupAdapter.waitForURL !== 'function') {
				throw new Error('Popup adapter does not support waitForURL');
			}
			await this.#appDownloadPopupAdapter.waitForURL(pattern, timeoutMs);
			return;
		}

		if (typeof this.#driver.waitForURL === 'function') {
			await this.#driver.waitForURL(pattern, timeoutMs);
			return;
		}

		const currentUrl = this.#driver.url?.() ?? '';
		assert.ok(
			pattern.test(currentUrl),
			`Expected app download destination to match ${pattern}, got "${currentUrl}".`,
		);
	}

	async returnToPromoCodePageFromBrowserBack(): Promise<void> {
		if (this.#appDownloadPopupAdapter) {
			await this.#driver.bringToFront?.();
			await this.waitForPageReady();
			return;
		}
		if (!hasPropertyOfType(this.#driver, 'goBack', 'function')) {
			throw new Error(
				'Driver must implement goBack for promo-code back navigation',
			);
		}
		await this.#driver.goBack();
		await this.waitForPageReady();
		if (typeof this.#driver.waitForURL === 'function') {
			await this.#driver.waitForURL(
				this.#selectors.urlPattern,
				APP_DOWNLOAD_TIMEOUT_MS,
			);
			return;
		}
		const currentUrl = this.#driver.url?.() ?? '';
		assert.ok(
			this.#selectors.urlPattern.test(currentUrl),
			`Expected to return to promo-code page, got "${currentUrl}".`,
		);
	}

	async seePromoCodePageContent(): Promise<void> {
		await this.seePromoCodePageHeading();
		await this.seeCouponContent();
		await this.seeOfferTermsSummary();
		await this.seeAppDownloadCallToAction();
	}

	async seePromoCodeCouponContent(): Promise<void> {
		await this.seeCouponContent();
	}

	#waitForVisible(selector: string, timeoutMs: number = PAGE_READY_TIMEOUT_MS) {
		return this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async #buildAppDownloadPattern(): Promise<RegExp> {
		if (!hasPropertyOfType(this.#driver, 'getElementAttribute', 'function')) {
			return /(apps\.apple\.com|play\.google\.com|\/get-app(?:[/?#]|$))/i;
		}
		const href =
			(await this.#driver.getElementAttribute(
				this.#selectors.appDownloadCta,
				'href',
			)) ?? '';
		if (!href.trim()) {
			return /(apps\.apple\.com|play\.google\.com|\/get-app(?:[/?#]|$))/i;
		}
		if (isAppStoreHref(href)) {
			return new RegExp(escapeRegExp(href));
		}
		const absolute = toAbsoluteUrl(href);
		return new RegExp(escapeRegExp(absolute));
	}
}
