import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType } from '#drivers/ui/ui.utils';
import { HOME_SELECTORS_WEB } from '#selectors/home.selectors';
import { RUNTIME } from '#support/config/runtime.config';

/** Per-overlay `waitForSelector` timeout when a promo appears during navigation / page load. */
export const WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS = 2_500;
const OVERLAY_DISMISS_MAX_ATTEMPTS = 3;
const OVERLAY_DISMISS_RETRY_DELAY_MS = 300;
const WEB_BLOCKING_OVERLAY_DISMISS_TARGET_COUNT = 3;
const EMAIL_OPT_IN_SHEET_SELECTOR = 'exp-email-opt-in-sheet-events';

/** Worst-case budget for all overlay dismiss attempts. */
export const WEB_BLOCKING_OVERLAY_TOTAL_DISMISS_BUDGET_MS =
	WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS *
		WEB_BLOCKING_OVERLAY_DISMISS_TARGET_COUNT *
		OVERLAY_DISMISS_MAX_ATTEMPTS +
	OVERLAY_DISMISS_RETRY_DELAY_MS * (OVERLAY_DISMISS_MAX_ATTEMPTS - 1);

async function tryDismissWebOverlay(
	driver: DriverAdapter,
	dismissSel: string,
	timeoutMs: number,
): Promise<void> {
	if (dismissSel.trim() === '') return;
	if (!hasPropertyOfType(driver, 'waitForSelector', 'function')) return;

	try {
		await driver.waitForSelector(dismissSel, {
			state: 'visible',
			timeout: timeoutMs,
		});
		if (hasPropertyOfType(driver, 'clickFirstElement', 'function')) {
			await driver.clickFirstElement(dismissSel);
		} else {
			await driver.click(dismissSel);
		}
	} catch {
		// Overlay not shown or already dismissed
	}
}

async function hasKnownBlockingOverlayVisible(
	driver: DriverAdapter,
	options?: { timeoutMs?: number },
): Promise<boolean> {
	const dialogTextPredicate =
		`not(@aria-hidden='true') and (` +
		`contains(normalize-space(),'Get $20 off') or ` +
		`(contains(normalize-space(),'Get $') and contains(normalize-space(),'first order')) or ` +
		`contains(normalize-space(),'All-in Pricing') or ` +
		`contains(normalize-space(),"Let's Go!") or ` +
		`contains(normalize-space(),'No thanks'))`;
	// Match BOTH native HTML <dialog> (used by All-in Pricing) and ARIA role="dialog" overlays.
	const genericBlockingDialog = `//dialog[${dialogTextPredicate}] | //*[@role='dialog' and ${dialogTextPredicate}]`;
	const isVisibleNow = hasPropertyOfType(driver, 'isVisible', 'function')
		? driver.isVisible.bind(driver)
		: driver.isVisibleSelector?.bind(driver);
	if (!isVisibleNow) return false;
	const timeoutMs = options?.timeoutMs ?? 0;
	if (
		timeoutMs > 0 &&
		hasPropertyOfType(driver, 'waitForSelector', 'function')
	) {
		const [dialogVisible, emailSheetVisible] = await Promise.all([
			driver
				.waitForSelector(genericBlockingDialog, {
					state: 'visible',
					timeout: timeoutMs,
				})
				.then(() => true)
				.catch(() => false),
			driver
				.waitForSelector(EMAIL_OPT_IN_SHEET_SELECTOR, {
					state: 'visible',
					timeout: timeoutMs,
				})
				.then(() => true)
				.catch(() => false),
		]);
		return dialogVisible || emailSheetVisible;
	}
	const [dialogVisible, emailSheetVisible] = await Promise.all([
		isVisibleNow(genericBlockingDialog).catch(() => false),
		isVisibleNow(EMAIL_OPT_IN_SHEET_SELECTOR).catch(() => false),
	]);
	return dialogVisible || emailSheetVisible;
}

/**
 * Dismisses first-order / email capture on web QA when present.
 */
export async function dismissMarketingEmailModalIfPresent(
	driver: DriverAdapter,
	options?: { timeoutMs?: number },
): Promise<void> {
	const timeoutMs = options?.timeoutMs ?? WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS;
	await tryDismissWebOverlay(
		driver,
		HOME_SELECTORS_WEB.marketingEmailCapture.dismissNoThanksButton,
		timeoutMs,
	);
}

/**
 * Dismisses the **App All-in Pricing** modal via the corner **X** when present
 * (e.g. home / discover on web-qa).
 */
export async function dismissAppAllInPricingModalIfPresent(
	driver: DriverAdapter,
	options?: { timeoutMs?: number },
): Promise<void> {
	const timeoutMs = options?.timeoutMs ?? WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS;
	await tryDismissWebOverlay(
		driver,
		HOME_SELECTORS_WEB.myappAllInPricing.closeButton,
		timeoutMs,
	);
}

/**
 * Dismiss the listing-page email opt-in sheet (`exp-email-opt-in-sheet-events`)
 * by pressing Escape — the sheet has no reliable CSS-reachable dismiss button.
 */
async function dismissEmailOptInSheetIfPresent(
	driver: DriverAdapter,
	options?: { timeoutMs?: number },
): Promise<void> {
	const timeoutMs = options?.timeoutMs ?? WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS;
	if (!hasPropertyOfType(driver, 'waitForSelector', 'function')) return;
	if (!hasPropertyOfType(driver, 'pressKey', 'function')) return;
	try {
		await driver.waitForSelector(EMAIL_OPT_IN_SHEET_SELECTOR, {
			state: 'visible',
			timeout: timeoutMs,
		});
		await driver.pressKey('Escape');
	} catch {
		// Sheet not present
	}
}

/** Email promo + the app All-in Pricing overlays that can block clicks on any web screen. */
export async function dismissWebBlockingOverlaysIfPresent(
	driver: DriverAdapter,
	options?: { timeoutMs?: number },
): Promise<void> {
	if (RUNTIME.platform !== 'web') return;
	// Fast-path so this is cheap to call before interaction steps:
	// skip the per-overlay waitForSelector budget when nothing is currently visible.
	if (!(await hasKnownBlockingOverlayVisible(driver, options))) return;
	for (let attempt = 0; attempt < OVERLAY_DISMISS_MAX_ATTEMPTS; attempt++) {
		await dismissMarketingEmailModalIfPresent(driver, options);
		await dismissAppAllInPricingModalIfPresent(driver, options);
		await dismissEmailOptInSheetIfPresent(driver, options);
		if (hasPropertyOfType(driver, 'pressKey', 'function')) {
			await driver.pressKey('Escape').catch(() => undefined);
		}
		const stillVisible = await hasKnownBlockingOverlayVisible(driver);
		if (!stillVisible) return;
		await new Promise((resolve) =>
			setTimeout(resolve, OVERLAY_DISMISS_RETRY_DELAY_MS),
		);
	}
}
