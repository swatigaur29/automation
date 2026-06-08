import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { dismissWebBlockingOverlaysIfPresent } from '#pages/common/overlays';
import type {
	LISTING_SELECTORS_WEB,
	ListingSelectorsNativeFlat,
} from '#selectors/listing.selectors';
import type { HomePage } from '../home/home.page';

const PAGE_LOAD_WAIT_TIME = 20_000;
const POPULAR_TILE_1 = 1;
const POPULAR_TILE_2 = 2;
const POPULAR_TILE_3 = 3;
const POPULAR_TILE_4 = 4;
const POPULAR_TILE_5 = 5;
const NATIVE_POPULAR_EVENT_FALLBACK_INDICES = [
	POPULAR_TILE_1,
	POPULAR_TILE_2,
	POPULAR_TILE_3,
	POPULAR_TILE_4,
	POPULAR_TILE_5,
] as const;
const NAVIGATE_TO_EVENT_TIMEOUT_MS = 15_000;
const CLOSE_BUTTON_WAIT_MS = 1_500;
const POST_DISMISS_DELAY_MS = 500;
const DIALOG_ESCAPE_SETTLE_MS = 300;
const DEFAULT_LISTING_COUNT_FALLBACK = 20;

type Selectors = ListingSelectorsNativeFlat | typeof LISTING_SELECTORS_WEB;

export class ListingPage {
	#driver: DriverAdapter;
	#selectors: Selectors;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async openListingUrl(url: string): Promise<void> {
		if (typeof this.#driver.goto !== 'function') {
			throw new Error('Driver must implement goto for web listing navigation');
		}
		await this.#driver.goto(url);
		await dismissWebBlockingOverlaysIfPresent(this.#driver);
	}

	async selectListing(
		listingNumber: number = 0,
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await dismissWebBlockingOverlaysIfPresent(this.#driver);
		await this.#driver.waitForSelector?.(this.#selectors.event(listingNumber), {
			timeout,
		});
		await this.#dismissBlockingModalIfPresent();
		// Close any native <dialog> that appeared while waiting for the listing card
		// (e.g. All-in Pricing modal) — Escape is the safest universal close action.
		const hasOpenDialog = await this.#driver
			.isVisibleSelector?.(`dialog[open]`)
			.catch(() => false);
		if (hasOpenDialog) {
			await this.#driver.pressKey?.('Escape').catch(() => undefined);
			await new Promise<void>((r) => setTimeout(r, DIALOG_ESCAPE_SETTLE_MS));
		}
		try {
			await this.#driver.click(this.#selectors.event(listingNumber));
		} catch (error) {
			if (!(error instanceof Error)) throw error;
			if (!/timeout|intercept|pointer-events|dialog/i.test(error.message)) {
				throw error;
			}
			// Lightweight recovery only: press Escape + non-blocking overlay probe
			// (timeoutMs: 0). Avoids the ~23 s worst-case budget of the full
			// dismiss helper, which can blow the cucumber step timeout.
			await this.#driver.pressKey?.('Escape').catch(() => undefined);
			await dismissWebBlockingOverlaysIfPresent(this.#driver, { timeoutMs: 0 });
			await this.#driver.click(this.#selectors.event(listingNumber));
		}
	}

	async selectOneTicketIfAvailable() {
		const ticketSelector = (this.#selectors as { ticketQuantityOne?: string })
			.ticketQuantityOne;
		if (!ticketSelector?.trim()) return;

		await this.#driver.waitForSelector?.(ticketSelector, {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		await this.#driver.click(ticketSelector);
	}

	// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: bounded native inventory fallback mirrors checkout event selection.
	async openNativeEventWithAvailableListings(
		home: HomePage,
		popularEventIndices: readonly number[] = NATIVE_POPULAR_EVENT_FALLBACK_INDICES,
	): Promise<void> {
		const seeAll = await home.clickSeeAll();
		if (!seeAll.success) {
			throw new Error(seeAll.error ?? 'clickSeeAll failed');
		}

		let lastError: unknown;
		let shouldNavigateBack = false;
		for (let i = 0; i < popularEventIndices.length; i++) {
			if (i > 0 && shouldNavigateBack) {
				const back = await home.pressBackButton();
				if (!back.success) {
					throw new Error(back.error ?? 'back failed');
				}
				shouldNavigateBack = false;
			}

			const eventNum = popularEventIndices[i];
			const popular = await home.selectPopularEvent(eventNum);
			if (!popular.success) {
				lastError = new Error(
					popular.error ?? `selectPopularEvent(${String(eventNum)}) failed`,
				);
				continue;
			}
			shouldNavigateBack = true;

			try {
				try {
					await this.selectOneTicketIfAvailable();
				} catch {
					// Quantity control may be hidden when a ticket count is already set.
				}
				await this.verifyEventPage();
				return;
			} catch (err) {
				lastError = err;
			}
		}

		throw lastError instanceof Error
			? lastError
			: new Error(
					String(
						lastError ?? 'No popular events with available listings found',
					),
				);
	}

	/**
	 * Native checkout: `HomePage.clickSeeAll` when configured, then popular-event tiles with optional ticket + first listing.
	 * Web callers can ignore this; native add-card uses it. Selectors distinguish platforms via factories.
	 */
	// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: sequential native navigation with retries
	async selectTicketsForNativeCheckout(
		home: HomePage,
		popularEventIndices: readonly number[] = NATIVE_POPULAR_EVENT_FALLBACK_INDICES,
	): Promise<void> {
		const seeAll = await home.clickSeeAll();
		if (!seeAll.success) {
			throw new Error(seeAll.error ?? 'clickSeeAll failed');
		}

		let lastError: unknown;
		for (let i = 0; i < popularEventIndices.length; i++) {
			if (i > 0) {
				const back = await home.pressBackButton();
				if (!back.success) {
					const errMsg = 'back failed';
					throw new Error(back.error ?? errMsg);
				}
			}
			const eventNum = popularEventIndices[i];
			const popular = await home.selectPopularEvent(eventNum);
			if (!popular.success) {
				throw new Error(
					popular.error ?? `selectPopularEvent(${String(eventNum)}) failed`,
				);
			}
			try {
				try {
					await this.selectOneTicketIfAvailable();
				} catch {
					// Quantity control may be hidden when a ticket count is already set.
				}
				await this.selectListing(0);
				return;
			} catch (err) {
				lastError = err;
			}
		}
		throw lastError instanceof Error
			? lastError
			: new Error(
					String(
						lastError ?? 'Ticket or listing selection failed for all events',
					),
				);
	}

	async #dismissBlockingModalIfPresent(timeoutMs = 250): Promise<void> {
		// The email opt-in sheet can appear on the listing page and its
		// [role='presentation'] backdrop intercepts listing card clicks.
		// Remove only the backdrop — same approach as auth.page.ts.
		try {
			await this.#driver.waitForSelector?.(
				`exp-email-opt-in-sheet-events [role='presentation']`,
				{ state: 'visible', timeout: timeoutMs },
			);
			await this.#driver.evaluateScript?.(
				`document.querySelector('exp-email-opt-in-sheet-events [role="presentation"]')?.remove()`,
			);
		} catch (e) {
			if (e instanceof Error && /timeout/i.test(e.message)) return;
			throw e;
		}
	}

	/** Verify event/listing page is displayed (listing cards visible). */
	async verifyEventPage(timeout: number = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.event(0), { timeout });
	}

	/** Click the seat quantity button. */
	async pressSeatQuantityButton(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.seatQuantityButton, {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		await this.#driver.click(this.#selectors.seatQuantityButton);
	}

	/** Choose a different seat quantity (e.g. second option in dropdown). */
	async chooseDifferentSeatQuantity(optionIndex: number = 1): Promise<string> {
		await this.#driver.waitForSelector?.(
			this.#selectors.seatQuantityOption(optionIndex),
			{
				timeout: PAGE_LOAD_WAIT_TIME,
			},
		);
		const seatQuantityText = await this.#driver.textContent(
			this.#selectors.seatQuantityOption(optionIndex),
		);
		if (seatQuantityText === null) {
			throw new Error(`Seat quantity option at index ${optionIndex} not found`);
		}
		const seatQuantity = seatQuantityText?.split(' ')[0] ?? '';
		if (seatQuantity === '') {
			throw new Error(`Seat quantity option at index ${optionIndex} not found`);
		}
		await this.#driver.click(this.#selectors.seatQuantityOption(optionIndex));
		return seatQuantity;
	}

	/**
	 * If on a performer/category page (no listing cards visible), click the first
	 * specific event date link to navigate to the event listing page.
	 * Only triggers when the URL contains '/performers/' to avoid false clicks on nav links.
	 */
	async #navigateToEventListingPageIfNeeded(): Promise<void> {
		const currentUrl =
			typeof this.#driver.url === 'function' ? this.#driver.url() : '';
		const isPerformerOrTeamPage =
			currentUrl.includes('/performers/') ||
			currentUrl.includes('/teams/') ||
			currentUrl.includes('/mlb/') ||
			currentUrl.includes('/nba/') ||
			currentUrl.includes('/nfl/') ||
			currentUrl.includes('/nhl/') ||
			currentUrl.includes('/mls/');
		if (!isPerformerOrTeamPage) return;
		// On a performer/team page — click the first event date link to reach the listing page
		const eventLinkSel = `//main//a[contains(@href,'/events/')] | //section//a[contains(@href,'/events/')]`;
		try {
			await this.#driver.waitForSelector?.(eventLinkSel, { timeout: 5_000 });
			await this.#driver.click(eventLinkSel);
			if (typeof this.#driver.waitForURL === 'function') {
				await this.#driver.waitForURL(
					/\/events\//,
					NAVIGATE_TO_EVENT_TIMEOUT_MS,
				);
			}
		} catch {
			// Could not navigate to an event page — let the main wait fail with a clear error
		}
	}

	/**
	 * Dismiss any blocking promo overlay (e.g. "$20 off your first order") that
	 * may appear after the event page loads. Tries button close selectors first,
	 * then falls back to Escape key.
	 */
	async #dismissOverlayWithEscape(): Promise<void> {
		const OVERLAY_APPEAR_MS = 2_000;
		// Detect the overlay by its promo text
		const overlaySelector =
			`//*[contains(normalize-space(),'Get $20 off') or contains(normalize-space(),'No thanks')]` +
			` | //*[@role='dialog' and not(@aria-hidden='true')]//button`;
		try {
			await this.#driver.waitForSelector?.(overlaySelector, {
				state: 'visible',
				timeout: OVERLAY_APPEAR_MS,
			});
		} catch {
			// No overlay appeared — safe to proceed
			return;
		}
		// Overlay found — try close selectors in order (buttons preferred; Escape as last resort)
		const closeSelectors = [
			`button:has-text("No thanks")`,
			`button[data-testid='dialog-button-close']`,
			`button[aria-label='Close']`,
			`button[aria-label='close']`,
		];
		for (const sel of closeSelectors) {
			try {
				await this.#driver.waitForSelector?.(sel, {
					state: 'visible',
					timeout: CLOSE_BUTTON_WAIT_MS,
				});
				await this.#driver.click(sel);
				await new Promise((r) => setTimeout(r, POST_DISMISS_DELAY_MS));
				return;
			} catch {
				// Try next selector
			}
		}
		// Fall back to Escape key
		if (typeof this.#driver.pressKey === 'function') {
			await this.#driver.pressKey('Escape');
			await new Promise((r) => setTimeout(r, POST_DISMISS_DELAY_MS));
		}
	}

	/** Select the first listing with price >= minPriceDollars. */
	async selectListingByMinPrice(minPriceDollars: number): Promise<void> {
		await dismissWebBlockingOverlaysIfPresent(this.#driver);
		await this.#navigateToEventListingPageIfNeeded();
		// If a late-loading overlay (e.g. "$20 off") is blocking listing cards, close it.
		await this.#dismissOverlayWithEscape();
		// Fast-fail if event shows "no tickets available" (sold-out page)
		const noTicketsSel = `//*[contains(normalize-space(),'No tickets available') or contains(normalize-space(),'no tickets available') or contains(normalize-space(),'Sold Out')]`;
		const isSoldOut = await this.#driver
			.isVisibleSelector?.(noTicketsSel)
			.catch(() => false);
		if (isSoldOut) {
			throw new Error('Event page shows no tickets available — skipping event');
		}
		await this.#driver.waitForSelector?.(this.#selectors.event(0), {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		const listingCount =
			typeof this.#driver.countElements === 'function'
				? await this.#driver
						.countElements(
							`//div/div[starts-with(@data-testid,'listing-card-')]/a`,
						)
						.catch(() => DEFAULT_LISTING_COUNT_FALLBACK)
				: DEFAULT_LISTING_COUNT_FALLBACK;
		for (let i = 0; i < Math.max(1, listingCount); i++) {
			const eventSelector = this.#selectors.event(i);
			const cardText = await this.#driver
				.textContent(eventSelector)
				.catch(() => null);
			if (cardText === null) break;
			const match = cardText.match(/\$(\d+(?:\.\d{2})?)/);
			const price = match ? parseFloat(match[1] ?? '0') : 0;
			if (price >= minPriceDollars) {
				// Dismiss overlays that may have appeared while scanning listings
				await dismissWebBlockingOverlaysIfPresent(this.#driver);
				await this.#driver.click(eventSelector);
				return;
			}
		}
		throw new Error(`No listing found with price >= $${minPriceDollars}`);
	}

	/** Select the first listing with price < maxPriceDollars. */
	async selectListingByMaxPrice(maxPriceDollars: number): Promise<void> {
		await dismissWebBlockingOverlaysIfPresent(this.#driver);
		await this.#navigateToEventListingPageIfNeeded();
		// If a late-loading overlay (e.g. "$20 off") is blocking listing cards, close it via Escape.
		await this.#dismissOverlayWithEscape();
		await this.#driver.waitForSelector?.(this.#selectors.event(0), {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		const listingCount =
			typeof this.#driver.countElements === 'function'
				? await this.#driver
						.countElements(
							`//div/div[starts-with(@data-testid,'listing-card-')]/a`,
						)
						.catch(() => DEFAULT_LISTING_COUNT_FALLBACK)
				: DEFAULT_LISTING_COUNT_FALLBACK;
		for (let i = 0; i < Math.max(1, listingCount); i++) {
			const eventSelector = this.#selectors.event(i);
			const cardText = await this.#driver
				.textContent(eventSelector)
				.catch(() => null);
			if (cardText === null) break;
			const match = cardText.match(/\$(\d+(?:\.\d{2})?)/);
			const price = match ? parseFloat(match[1] ?? '0') : 0;
			if (price < maxPriceDollars) {
				// Dismiss overlays that may have appeared while scanning listings
				await dismissWebBlockingOverlaysIfPresent(this.#driver);
				await this.#driver.click(eventSelector);
				return;
			}
		}
		throw new Error(`No listing found with price < $${maxPriceDollars}`);
	}

	/** Select a different listing (e.g. second listing card). */
	async selectListingAndGetSeatDescription(
		listingIndex: number = 1,
		selectionMethod: string,
	): Promise<string> {
		let seatDescription = '';
		switch (selectionMethod) {
			case 'selects a different listing': {
				await this.#driver.waitForSelector?.(
					this.#selectors.seatDescription(listingIndex),
					{
						timeout: PAGE_LOAD_WAIT_TIME,
					},
				);
				const text = await this.#driver.textContent(
					this.#selectors.seatDescription(listingIndex),
				);
				if (text === null) {
					throw new Error(
						`Seat description at index ${listingIndex} not found`,
					);
				}
				seatDescription = text;
				await this.#driver.click(this.#selectors.seatDescription(listingIndex));
				break;
			}
			case 'selects a different map pin': {
				await this.#driver.waitForSelector?.(
					this.#selectors.mapPin(listingIndex),
					{
						timeout: PAGE_LOAD_WAIT_TIME,
					},
				);
				const text = await this.#driver.textContent(
					this.#selectors.mapPin(listingIndex),
				);
				if (text === null) {
					throw new Error(`Map pin at index ${listingIndex} not found`);
				}
				seatDescription = text;
				await this.#driver.click(this.#selectors.mapPin(listingIndex));
				break;
			}
			default:
				throw new Error(`Unknown selection method: ${selectionMethod}`);
		}
		return seatDescription.normalize().toLowerCase();
	}
}
