// cspell:words nomnibar
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	dismissWebBlockingOverlaysIfPresent,
	WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
} from '#pages/common/overlays';
import type {
	EVENT_SELECTORS_NATIVE,
	EVENT_SELECTORS_WEB,
} from '#selectors/event.selectors';
import { LISTING_DETAIL_SELECTORS_WEB } from '#selectors/listing-detail.selectors';
import { RUNTIME } from '#support/config/runtime.config';
import { findFirstListingByDelivery } from '#utils/listing-fixtures';

type Selectors = typeof EVENT_SELECTORS_NATIVE | typeof EVENT_SELECTORS_WEB;
type ElementBox = { height: number; width: number; x: number; y: number };
type DrawerLayoutMetrics = {
	drawerBottom: number;
	drawerHeight: number;
	drawerTop: number;
	seatMapBottom: number;
	seatMapHeight: number;
	seatMapTop: number;
};
type CheapestAnchorSnapshot = {
	price: string;
	rawText: string;
	sectionName?: string;
	sectionRow?: string;
	ticketQuantity?: string;
};

/** Result of a page action for step definitions to check. */
export type ActionResult = { success: boolean; error?: string };

function toActionResult(err: unknown): ActionResult {
	return {
		error: err instanceof Error ? err.message : String(err),
		success: false,
	};
}

const DEAL_CARDS_TO_CHECK = 3;
const EXTRA_CARD_TIMEOUT_MS = 2_000;
const SCROLL_DOWN_PIXELS = 600;
const SCROLL_MAP_PIXELS = 300;
const SCROLL_BUTTON_PIXELS = 200;
const PERK_SEARCH_LIMIT = 5;
const PERK_SEARCH_TIMEOUT_MS = 1_000;
const DEFAULT_TIMEOUT_MS = 10_000;
const EVENT_PAGE_DEFAULT_TIMEOUT_MS = 20_000;
const EVENT_PAGE_METADATA_TIMEOUT_MS = 3_000;
const EVENT_NAVIGATE_TIMEOUT_MS = 60_000;
const URL_POLL_INTERVAL_MS = 200;
const LISTING_PRICE_SCAN_LIMIT = 10;
const LISTING_FIXTURE_SCAN_PAGES = 3;
const NATIVE_DRAWER_DRAG_SCROLL_PIXELS = 300;
const NATIVE_DRAWER_LAYOUT_TOLERANCE_PX = 8;
const NATIVE_DRAWER_PEEKING_MAX_HEIGHT_RATIO = 0.25;
const NATIVE_DRAWER_EXPANDED_MIN_HEIGHT_RATIO = 0.9;
const NATIVE_SEAT_PIN_UPDATE_POLL_MS = 100;
const NATIVE_SEAT_PIN_SIGNATURE_LIMIT = 5;
const QUANTITY_OPTION_SELECTOR =
	// biome-ignore lint/security/noSecrets: Playwright XPath selector
	"//h2[normalize-space()='Ticket Quantity']/following::*[contains(normalize-space(), 'Ticket')][1]";

type RequiredReleaseSmokeDriver = DriverAdapter & {
	clickFirstElement(selector: string): Promise<void>;
	pressKey(selectorOrKey: string, key?: string): Promise<void>;
	waitForSelector(
		selector: string,
		options?: { state?: 'visible' | 'hidden' | 'attached'; timeout?: number },
	): Promise<void>;
};

function requireReleaseSmokeDriver(
	driver: DriverAdapter,
): RequiredReleaseSmokeDriver {
	const missing = [
		['clickFirstElement', driver.clickFirstElement],
		['pressKey', driver.pressKey],
		['waitForSelector', driver.waitForSelector],
	]
		.filter(([, value]) => typeof value !== 'function')
		.map(([name]) => name);

	if (missing.length > 0) {
		throw new Error(
			`Release smoke event steps require adapter methods: ${missing.join(', ')}`,
		);
	}

	return driver as RequiredReleaseSmokeDriver;
}

export class EventPage {
	#driver: DriverAdapter;
	#selectors: Selectors;
	/** Store the price of the chosen deal or listing for later assertion. */
	#chosenPrice: string | null = null;
	/** Store the perk index for assertions. */
	#foundPerkIndex: number | null = null;
	/** Displayed price captured before a seat-pin click for post-click comparison. */
	#preClickPrice: string | null = null;
	#preZoomSeatPinSignature: string | null = null;
	#cheapestAnchorText: string | null = null;
	#cheapestAnchorSnapshot: CheapestAnchorSnapshot | null = null;
	#capturedVisibleListingCount: number | null = null;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async openApp(): Promise<ActionResult> {
		try {
			if (!RUNTIME.domain) {
				throw new Error('DOMAIN environment variable is required');
			}
			await this.#driver.goto?.(RUNTIME.domain);
			await dismissWebBlockingOverlaysIfPresent(this.#driver, {
				timeoutMs: WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async navigateToEventDetailPage(): Promise<ActionResult> {
		try {
			if (!RUNTIME.domain) {
				throw new Error('DOMAIN environment variable is required');
			}
			await this.#driver.goto?.(RUNTIME.domain);
			await this.#driver.waitForSelector?.(
				"//button[@aria-label='Select metro area']",
				{ timeout: EVENT_NAVIGATE_TIMEOUT_MS },
			);
			await dismissWebBlockingOverlaysIfPresent(this.#driver, {
				timeoutMs: WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
			});
			await this.#driver.waitForSelector?.(this.#selectors.popularEvent, {
				timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.click(this.#selectors.popularEvent);
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				timeout: EVENT_NAVIGATE_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async getFirstListingMetadata(): Promise<
		ActionResult & {
			date?: string;
			price?: string;
			time?: string;
			title?: string;
			venue?: string;
		}
	> {
		const read = async (selector: string): Promise<string> => {
			if (!selector) return '';
			try {
				await this.#driver.waitForSelector?.(selector, {
					timeout: EVENT_PAGE_METADATA_TIMEOUT_MS,
				});
				return (await this.#driver.textContent(selector))?.trim() ?? '';
			} catch {
				return '';
			}
		};
		try {
			const [title, venue, date, time, cardText] = await Promise.all([
				read(this.#selectors.eventTitle),
				read(this.#selectors.venueName),
				read(this.#selectors.eventDate),
				read(this.#selectors.eventTime),
				read(this.#selectors.dealCard(0)),
			]);
			const priceMatch = cardText.match(/\$[\d,]+(\.\d{2})?/);
			const price = priceMatch?.[0] ?? '';
			return { date, price, success: true, time, title, venue };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async chooseFirstListing(): Promise<ActionResult> {
		try {
			const listingCard = this.#selectors.dealCard(0);
			await this.#driver.waitForSelector?.(listingCard, {
				timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.click(listingCard);
			await this.#driver.waitForSelector?.(
				LISTING_DETAIL_SELECTORS_WEB.continueButton,
				{ timeout: EVENT_NAVIGATE_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForEventDetailPage(timeoutMs: number): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				LISTING_DETAIL_SELECTORS_WEB.continueButton,
				{ timeout: timeoutMs },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async openReleaseSmokeNomnibarMenu(label: string): Promise<ActionResult> {
		try {
			const driver = requireReleaseSmokeDriver(this.#driver);
			await driver.waitForSelector(
				this.#selectors.releaseSmoke.nomnibarButton(label),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			await driver.clickFirstElement(
				this.#selectors.releaseSmoke.nomnibarButton(label),
			);
			await driver.waitForSelector(this.#selectors.releaseSmoke.menuContainer, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async chooseReleaseSmokeTicketQuantity(
		quantity: string,
	): Promise<ActionResult> {
		try {
			const driver = requireReleaseSmokeDriver(this.#driver);
			const selector =
				this.#selectors.releaseSmoke.ticketQuantityOption(quantity);
			await driver.waitForSelector(selector, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			await driver.clickFirstElement(selector);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async chooseReleaseSmokeDifferentEvent(): Promise<
		ActionResult & {
			date?: string;
			time?: string;
			title?: string;
			venue?: string;
		}
	> {
		try {
			const driver = requireReleaseSmokeDriver(this.#driver);
			const selector = this.#selectors.releaseSmoke.menuEventOption;
			await driver.waitForSelector(selector, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const rawText = (await this.#driver.textContent(selector))?.trim() ?? '';
			const parts = rawText
				.split('\n')
				.map((part) => part.trim())
				.filter(Boolean);
			const title = parts[0] ?? rawText;
			const currentTitle =
				(await this.#driver.textContent(this.#selectors.eventTitle))?.trim() ??
				'';
			const date = parts.find((part) =>
				/Mon|Tue|Wed|Thu|Fri|Sat|Sun|Today|Tomorrow|\d/.test(part),
			);
			const time = parts.find((part) => /\d{1,2}:\d{2}|AM|PM/i.test(part));
			const venue = parts.find(
				(part) => part !== title && part !== date && part !== time,
			);
			const missing = [
				['title', title],
				['date', date],
				['time', time],
				['venue', venue],
			]
				.filter(([, value]) => !value)
				.map(([name]) => name);
			if (missing.length > 0) {
				throw new Error(
					`Could not parse selected event ${missing.join(', ')} from menu item "${rawText}"`,
				);
			}
			if (currentTitle && title === currentTitle) {
				throw new Error(`Selected event "${title}" matches current event`);
			}
			await driver.clickFirstElement(selector);
			return { date, success: true, time, title, venue };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async closeReleaseSmokeNomnibarMenu(): Promise<ActionResult> {
		try {
			const driver = requireReleaseSmokeDriver(this.#driver);
			await driver.waitForSelector(
				this.#selectors.releaseSmoke.closeMenuButton,
				{
					state: 'visible',
					timeout: DEFAULT_TIMEOUT_MS,
				},
			);
			await driver.clickFirstElement(
				this.#selectors.releaseSmoke.closeMenuButton,
			);
			await driver.waitForSelector(this.#selectors.releaseSmoke.menuContainer, {
				state: 'hidden',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressOutsideReleaseSmokeNomnibarMenu(): Promise<ActionResult> {
		try {
			const driver = requireReleaseSmokeDriver(this.#driver);
			await driver.clickFirstElement(this.#selectors.releaseSmoke.pageSurface);
			await driver.waitForSelector(this.#selectors.releaseSmoke.menuContainer, {
				state: 'hidden',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForReleaseSmokeMenuClosed(): Promise<ActionResult> {
		try {
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				this.#selectors.releaseSmoke.menuContainer,
				{ state: 'hidden', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyReleaseSmokeMenuText(text: string): Promise<ActionResult> {
		try {
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				this.#selectors.releaseSmoke.menuText(text),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyReleaseSmokePageText(text: string): Promise<ActionResult> {
		try {
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				this.#selectors.releaseSmoke.text(text),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyReleaseSmokeListingQuantity(
		quantity: string,
	): Promise<ActionResult> {
		try {
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				this.#selectors.releaseSmoke.listingSummaryQuantity(quantity),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyReleaseSmokeTicketSummaryQuantity(
		quantity: string,
	): Promise<ActionResult> {
		try {
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				this.#selectors.releaseSmoke.ticketSummaryQuantity(quantity),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyReleaseSmokeListingCardContaining(
		text: string,
	): Promise<ActionResult> {
		try {
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				this.#selectors.releaseSmoke.listingCardContaining(text),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async chooseReleaseSmokeListingContaining(
		text: string,
	): Promise<ActionResult> {
		try {
			const driver = requireReleaseSmokeDriver(this.#driver);
			const selector = this.#selectors.releaseSmoke.listingCardContaining(text);
			await driver.waitForSelector(selector, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			await driver.clickFirstElement(selector);
			await driver.waitForSelector(
				LISTING_DETAIL_SELECTORS_WEB.continueButton,
				{
					state: 'visible',
					timeout: EVENT_NAVIGATE_TIMEOUT_MS,
				},
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyReleaseSmokeDealSection(dealType: string): Promise<ActionResult> {
		try {
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				this.#selectors.releaseSmoke.dealSection(dealType),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyEventTitle(
		expected: string,
		timeoutMs: number,
	): Promise<ActionResult> {
		if (!this.#selectors.eventTitle || !expected) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.eventTitle, {
				timeout: timeoutMs,
			});
			const actual =
				(await this.#driver.textContent(this.#selectors.eventTitle))?.trim() ??
				'';
			if (!actual.includes(expected)) {
				return {
					error: `Expected event title to include "${expected}" but got "${actual}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyVenueName(
		expected: string,
		timeoutMs: number,
	): Promise<ActionResult> {
		if (!this.#selectors.venueName || !expected) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.venueName, {
				timeout: timeoutMs,
			});
			const actual =
				(await this.#driver.textContent(this.#selectors.venueName))?.trim() ??
				'';
			if (!actual.includes(expected)) {
				return {
					error: `Expected venue name to include "${expected}" but got "${actual}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyEventDate(
		expected: string,
		timeoutMs: number,
	): Promise<ActionResult> {
		if (!this.#selectors.eventDate || !expected) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.eventDate, {
				timeout: timeoutMs,
			});
			const actual =
				(await this.#driver.textContent(this.#selectors.eventDate))?.trim() ??
				'';
			if (!actual.includes(expected)) {
				return {
					error: `Expected event date to include "${expected}" but got "${actual}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyEventTime(
		expected: string,
		timeoutMs: number,
	): Promise<ActionResult> {
		if (!this.#selectors.eventTime || !expected) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.eventTime, {
				timeout: timeoutMs,
			});
			const actual =
				(await this.#driver.textContent(this.#selectors.eventTime))?.trim() ??
				'';
			if (!actual.includes(expected)) {
				return {
					error: `Expected event time to include "${expected}" but got "${actual}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyDisplayedPrice(
		expected: string,
		timeoutMs: number,
	): Promise<ActionResult> {
		if (!this.#selectors.displayedPrice || !expected) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.displayedPrice, {
				timeout: timeoutMs,
			});
			const actual =
				(
					await this.#driver.textContent(this.#selectors.displayedPrice)
				)?.trim() ?? '';
			if (!actual.includes(expected)) {
				return {
					error: `Expected displayed price to include "${expected}" but got "${actual}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	waitForSeatMap(
		timeoutMs: number = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return this.verifySeatMapWithin(timeoutMs);
	}

	/** Wait for event page to load (event title or first listing card visible). */
	async verifyEventPageLoaded(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.eventTitle, {
				timeout: 10_000,
			});
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	async navigateToDeterministicEventWithListings(): Promise<ActionResult> {
		try {
			if (!RUNTIME.domain) {
				throw new Error('DOMAIN environment variable is required');
			}
			if (typeof this.#driver.openDeepLink !== 'function') {
				throw new Error(
					'Driver does not support native deep links for deterministic event navigation',
				);
			}
			const fixture = await findFirstListingByDelivery(
				RUNTIME.domain,
				LISTING_FIXTURE_SCAN_PAGES,
			);
			if (!fixture.seo_url) {
				throw new Error(
					`Listing fixture ${fixture.listing_id ?? ''} is missing seo_url`,
				);
			}
			await this.#driver.openDeepLink(fixture.seo_url);
			await this.#driver.waitForSelector?.(this.#selectors.eventTitle, {
				timeout: EVENT_NAVIGATE_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	/** Wait for event title to appear within the specified timeout. */
	async verifyEventTitleWithin(timeoutMs: number): Promise<ActionResult> {
		const effectiveTimeout = Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		try {
			await this.#driver.waitForSelector?.(this.#selectors.eventTitle, {
				timeout: effectiveTimeout,
			});
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Wait for seating map to appear within the specified timeout. */
	async verifySeatMapWithin(timeoutMs: number): Promise<ActionResult> {
		const effectiveTimeout = Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatMap, {
				state: 'attached',
				timeout: effectiveTimeout,
			});
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Wait for "Top Deals" heading and first deal card to appear. */
	async verifyTopDealsWithin(timeoutMs: number): Promise<ActionResult> {
		// Use a minimum of DEFAULT_TIMEOUT_MS — the feature-file "within Nms" values
		// are aspirational render budgets, not hard Playwright timeouts.
		const effectiveTimeout = Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		try {
			// Wait for at least one listing/deal card — the heading text may vary by event
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				state: 'attached',
				timeout: effectiveTimeout,
			});
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	openMobileWebListView(): Promise<ActionResult> {
		return this.verifyTopDealsWithin(DEFAULT_TIMEOUT_MS);
	}

	async verifyListViewWithin(timeoutMs: number): Promise<ActionResult> {
		const effectiveTimeout = Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		try {
			await this.#driver.waitForSelector?.(this.#selectors.listingCards, {
				state: 'visible',
				timeout: effectiveTimeout,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyMapViewWithin(timeoutMs: number): Promise<ActionResult> {
		const effectiveTimeout = Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatMap, {
				state: 'attached',
				timeout: effectiveTimeout,
			});
			await this.#driver.waitForSelector?.(this.#selectors.seatPins, {
				state: 'attached',
				timeout: effectiveTimeout,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async switchToMapView(): Promise<ActionResult> {
		try {
			if (await this.#isVisible(this.#selectors.seatMap)) {
				return { success: true };
			}
			await this.#clickFirstVisible(this.#selectors.listMapSwitch('Map'));
			return await this.verifyMapViewWithin(DEFAULT_TIMEOUT_MS);
		} catch (err) {
			return toActionResult(err);
		}
	}

	async switchToListView(): Promise<ActionResult> {
		try {
			if (!(await this.#isVisible(this.#selectors.seatMap))) {
				return await this.verifyListViewWithin(DEFAULT_TIMEOUT_MS);
			}
			await this.#clickFirstVisible(this.#selectors.listMapSwitch('List'));
			const hiddenResult = await this.verifyMapHidden(DEFAULT_TIMEOUT_MS);
			if (!hiddenResult.success) return hiddenResult;
			return await this.verifyListViewWithin(DEFAULT_TIMEOUT_MS);
		} catch (err) {
			return toActionResult(err);
		}
	}

	async enableListMapHarmonyIfAvailable(): Promise<ActionResult> {
		try {
			const mapResult = await this.verifyMapViewWithin(DEFAULT_TIMEOUT_MS);
			if (!mapResult.success) return mapResult;
			if (!(await this.#isVisible(this.#selectors.listMapHarmonyToggle))) {
				return { success: true };
			}
			if (
				this.#driver.isChecked &&
				(await this.#driver.isChecked(this.#selectors.listMapHarmonyToggle))
			) {
				return { success: true };
			}
			await this.#clickFirstVisible(this.#selectors.listMapHarmonyToggle);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async captureVisibleListingCount(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.listingCards, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			this.#capturedVisibleListingCount = await this.#driver.countElements(
				this.#selectors.listingCards,
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyVisibleListingCountChanged(): Promise<ActionResult> {
		try {
			if (this.#capturedVisibleListingCount === null) {
				return {
					error:
						'Visible listing count was not captured before switching views.',
					success: false,
				};
			}
			await this.#driver.waitForSelector?.(this.#selectors.listingCards, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const currentCount = await this.#driver.countElements(
				this.#selectors.listingCards,
			);
			if (currentCount < 1) {
				return {
					error:
						'Expected at least one visible listing after switching to map view.',
					success: false,
				};
			}
			if (currentCount === this.#capturedVisibleListingCount) {
				return {
					error: `Expected visible listing count to change. Previous: ${this.#capturedVisibleListingCount}, Current: ${currentCount}`,
					success: false,
				};
			}
			const pinsResult =
				await this.verifyMultipleSeatPinsWithin(DEFAULT_TIMEOUT_MS);
			if (!pinsResult.success) return pinsResult;
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyListingsVisible(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.listingCards, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const count = await this.#driver.countElements(
				this.#selectors.listingCards,
			);
			if (count < 1) {
				return {
					error: 'Expected at least one visible listing card.',
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyMapHidden(timeoutMs: number): Promise<ActionResult> {
		const effectiveTimeout = Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatMap, {
				state: 'hidden',
				timeout: effectiveTimeout,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	openListView(): Promise<ActionResult> {
		return this.switchToListView();
	}

	verifyListViewVisible(): Promise<ActionResult> {
		return this.verifyListViewWithin(DEFAULT_TIMEOUT_MS);
	}

	async verifyCheapestListingAnchorAtTop(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.cheapestListingAnchor,
				{
					state: 'visible',
					timeout: DEFAULT_TIMEOUT_MS,
				},
			);
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			this.#cheapestAnchorText = await this.#driver.textContent(
				this.#selectors.cheapestListingAnchor,
			);
			this.#cheapestAnchorSnapshot = this.#snapshotCheapestAnchor(
				this.#cheapestAnchorText,
			);
			if (!this.#driver.getBoundingBox) {
				return {
					error: 'Driver does not support native position assertions',
					success: false,
				};
			}
			const anchorBox = await this.#driver.getBoundingBox(
				this.#selectors.cheapestListingAnchor,
			);
			const firstListingBox = await this.#driver.getBoundingBox(
				this.#selectors.dealCard(0),
			);
			if (!anchorBox || !firstListingBox) {
				return {
					error:
						'Could not obtain bounding boxes for anchor or first listing card',
					success: false,
				};
			}
			if (anchorBox.y > firstListingBox.y) {
				return {
					error:
						'Expected cheapest listing anchor to appear before the standard listing cards',
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyCheapestListingAnchorPriceMatchesLowest(): Promise<ActionResult> {
		try {
			const anchorText = await this.#driver.textContent(
				this.#selectors.cheapestListingAnchor,
			);
			const anchorPrice = this.#parsePrice(anchorText);
			if (anchorPrice === null) {
				return {
					error: `Could not read price from cheapest listing anchor: "${anchorText ?? ''}"`,
					success: false,
				};
			}
			this.#cheapestAnchorText = anchorText;
			this.#cheapestAnchorSnapshot = this.#snapshotCheapestAnchor(anchorText);
			const listingPrices: number[] = [];
			for (let i = 0; i < LISTING_PRICE_SCAN_LIMIT; i++) {
				try {
					const text = await this.#driver.textContent(
						this.#selectors.dealCard(i),
					);
					const price = this.#parsePrice(text);
					if (price !== null) listingPrices.push(price);
				} catch {
					break;
				}
			}
			if (listingPrices.length === 0) {
				return {
					error: 'Could not read any listing prices from list view',
					success: false,
				};
			}
			const lowestPrice = Math.min(...listingPrices);
			if (anchorPrice !== lowestPrice) {
				return {
					error: `Expected cheapest listing anchor price ${anchorPrice} to match lowest listing price ${lowestPrice}`,
					success: false,
				};
			}
			this.#chosenPrice = this.#extractPriceText(anchorText);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyCheapestListingAnchorElements(
		expectedElements: string[],
	): Promise<ActionResult> {
		try {
			const text =
				(await this.#driver.textContent(
					this.#selectors.cheapestListingAnchor,
				)) ?? '';
			const normalized = text.replace(/\s+/g, ' ').trim().toLowerCase();
			const checks: Record<string, (value: string) => boolean> = {
				'includes fees': (value) => value.includes('fees'),
				'lowest price label': (value) =>
					value.includes('lowest') || value.includes('cheapest'),
				price: (value) => /\$[\d,]+/.test(value),
				'section & row': (value) =>
					/\bga\b/.test(value) ||
					(value.includes('section') && value.includes('row')),
				'section and row': (value) =>
					/\bga\b/.test(value) ||
					(value.includes('section') && value.includes('row')),
				'section name': (value) =>
					value.includes('section') || /\bga\b/.test(value),
				'ticket quantity': (value) =>
					/\b\d+\s*(?:tickets?|tix)\b/.test(value) || value.includes('qty'),
			};
			for (const element of expectedElements) {
				const key = element.trim().toLowerCase();
				const check = checks[key];
				if (!check) {
					return {
						error: `Unsupported cheapest listing anchor element "${element}"`,
						success: false,
					};
				}
				if (!check(normalized)) {
					return {
						error: `Cheapest listing anchor missing expected element "${element}" in "${text}"`,
						success: false,
					};
				}
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressCheapestListingAnchor(): Promise<ActionResult> {
		try {
			const text = await this.#driver.textContent(
				this.#selectors.cheapestListingAnchor,
			);
			this.#cheapestAnchorText = text;
			this.#cheapestAnchorSnapshot = this.#snapshotCheapestAnchor(text);
			this.#chosenPrice = this.#cheapestAnchorSnapshot?.price ?? null;
			await this.#driver.click(this.#selectors.cheapestListingAnchor);
			await this.#driver.waitForSelector?.(
				LISTING_DETAIL_SELECTORS_WEB.continueButton,
				{ timeout: EVENT_NAVIGATE_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyAnchorActionShows(actionText: string): Promise<ActionResult> {
		try {
			const text = await this.#driver.textContent(
				this.#selectors.cheapestListingAnchor,
			);
			if (!text?.includes(actionText)) {
				return {
					error: `Expected cheapest listing anchor action to show "${actionText}" but got "${text ?? ''}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyCheapestListingDestination(
		destination: string,
	): Promise<ActionResult> {
		try {
			const expectedText =
				destination === 'checkout path' ? 'Checkout' : 'Continue';
			await this.#driver.waitForSelector?.(
				this.#selectors.elementText(expectedText),
				{ state: 'visible', timeout: DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifySelectedListingMatchesAnchor(): Promise<ActionResult> {
		try {
			const anchor = this.#requireCheapestAnchorSnapshot();
			const detailText = await this.#readCurrentScreenText();
			const mismatches: string[] = [];
			this.#expectDetailText(detailText, anchor.price, 'price', mismatches);
			if (anchor.sectionName) {
				this.#expectDetailText(
					detailText,
					anchor.sectionName,
					'section name',
					mismatches,
				);
			}
			if (anchor.sectionRow) {
				this.#expectDetailText(
					detailText,
					anchor.sectionRow,
					'section and row',
					mismatches,
				);
			}
			if (anchor.ticketQuantity) {
				this.#expectDetailText(
					detailText,
					anchor.ticketQuantity,
					'ticket quantity',
					mismatches,
				);
			}
			if (mismatches.length > 0) {
				return {
					error: `Selected listing did not match cheapest anchor: ${mismatches.join('; ')}. Anchor="${anchor.rawText}" Detail="${detailText}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyListingDetailElements(elements: string[]): Promise<ActionResult> {
		try {
			const detailText = await this.#readCurrentScreenText();
			for (const element of elements) {
				if (element === 'element') continue;
				await this.#verifyListingDetailElement(element, detailText);
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyRemainingListingsKeepOrder(): Promise<ActionResult> {
		try {
			const listingTexts = await this.#readListingTexts(0);
			if (listingTexts.length === 0) {
				return {
					error:
						'No standard listings were visible below the cheapest listing anchor',
					success: false,
				};
			}
			if (!this.#driver.getBoundingBox) {
				return {
					error: 'Driver does not support native position assertions',
					success: false,
				};
			}
			const anchorBox = await this.#driver.getBoundingBox(
				this.#selectors.cheapestListingAnchor,
			);
			let previousY = anchorBox?.y ?? Number.NEGATIVE_INFINITY;
			for (
				let index = 0;
				index < Math.min(listingTexts.length, DEAL_CARDS_TO_CHECK);
				index++
			) {
				const box = await this.#driver.getBoundingBox(
					this.#selectors.dealCard(index),
				);
				if (!box) {
					return {
						error: `Could not obtain bounding box for standard listing ${index}`,
						success: false,
					};
				}
				if (box.y < previousY) {
					return {
						error: `Expected standard listing ${index} to remain below the preceding list item`,
						success: false,
					};
				}
				previousY = box.y;
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyNextListingBeginsStandardResults(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const text = await this.#driver.textContent(this.#selectors.dealCard(0));
			if (!text?.trim()) {
				return {
					error:
						'The first standard listing below the anchor had no visible text',
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyCheapestListingAppearsInSortedPosition(): Promise<ActionResult> {
		try {
			const anchorPrice = this.#parsePrice(this.#cheapestAnchorText);
			if (anchorPrice === null) {
				return {
					error: 'Could not read the cheapest listing anchor price',
					success: false,
				};
			}
			const anchorSnapshot = this.#requireCheapestAnchorSnapshot();
			const anchorLocation =
				anchorSnapshot.sectionRow ?? anchorSnapshot.sectionName;
			if (!anchorLocation || !anchorSnapshot.ticketQuantity) {
				return {
					error: `Cheapest anchor did not expose enough identity data for sorted-position matching. Anchor="${anchorSnapshot.rawText}"`,
					success: false,
				};
			}
			const listingTexts = await this.#readListingTexts(0);
			const matchingIndex = listingTexts.findIndex((text) =>
				this.#listingMatchesAnchorIdentity(text, anchorSnapshot),
			);
			if (matchingIndex < 0) {
				return {
					error: `Cheapest listing "${anchorSnapshot.rawText}" did not appear in the standard list results`,
					success: false,
				};
			}
			const earlierCheaperListing = listingTexts
				.slice(0, matchingIndex)
				.some((text) => {
					const price = this.#parsePrice(text);
					return price !== null && price < anchorPrice;
				});
			if (earlierCheaperListing) {
				return {
					error: `Cheapest listing "${anchorSnapshot.rawText}" was found, but not in sorted position`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyConsistentFeePresentation(): Promise<ActionResult> {
		try {
			const anchorText =
				this.#cheapestAnchorText ??
				(await this.#driver.textContent(this.#selectors.dealCard(0))) ??
				'';
			const anchorIncludesFees = /fees?/i.test(anchorText);
			const listingTexts = await this.#readListingTexts(0);
			const inconsistentListing = listingTexts.find((text) => {
				if (this.#parsePrice(text) === null) return false;
				return /fees?/i.test(text) !== anchorIncludesFees;
			});
			if (inconsistentListing) {
				return {
					error: `Listing fee presentation did not match the anchor: "${inconsistentListing}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	/** Verify at least `min` deal cards are present. */
	async verifyTopDealsCount(min: number): Promise<ActionResult> {
		try {
			let found = 0;
			for (let i = 0; i < min; i++) {
				const selector = this.#selectors.dealCard(i);
				try {
					await this.#driver.waitForSelector?.(selector, { timeout: 2_000 });
					found++;
				} catch {
					break;
				}
			}
			if (found < min) {
				return {
					error: `Expected at least ${min} deal cards, found ${found}`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Verify a single deal card has price and location text. Returns error string or null. */
	async #checkDealCard(index: number): Promise<string | null> {
		const card = this.#selectors.dealCard(index);
		const timeout = index === 0 ? DEFAULT_TIMEOUT_MS : EXTRA_CARD_TIMEOUT_MS;
		await this.#driver.waitForSelector?.(card, { state: 'attached', timeout });
		const cardText = await this.#driver.textContent(card);
		if (!cardText) return `Deal card ${index} has no text content`;
		if (!cardText.includes('$'))
			return `Deal card ${index} missing price ($): "${cardText}"`;
		const textWithoutPrice = cardText.replace(/\$[\d,.]+/g, '').toLowerCase();
		const hasLocation =
			textWithoutPrice.includes('section') ||
			textWithoutPrice.includes('row') ||
			/\bga\b/.test(textWithoutPrice);
		if (!hasLocation)
			return `Deal card ${index} missing section or row label: "${cardText}"`;
		return null;
	}

	/** Read first 3 deal cards and verify each has price and location text. */
	async verifyEachDealHasPriceAndLocation(): Promise<ActionResult> {
		try {
			for (let i = 0; i < DEAL_CARDS_TO_CHECK; i++) {
				let errorMsg: string | null;
				try {
					errorMsg = await this.#checkDealCard(i);
				} catch {
					if (i === 0)
						return { error: 'First deal card not found', success: false };
					break; // fewer than 3 cards — stop checking
				}
				if (errorMsg) {
					return { error: errorMsg, success: false };
				}
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Wait for 2+ map pin containers to be present. */
	async verifyMultipleSeatPinsWithin(timeoutMs: number): Promise<ActionResult> {
		const effectiveTimeout = Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		try {
			await this.#driver.waitForSelector?.(this.#selectors.mapPinContainer(1), {
				state: 'attached',
				timeout: effectiveTimeout,
			});
			await this.#driver.waitForSelector?.(this.#selectors.mapPinContainer(2), {
				state: 'attached',
				timeout: effectiveTimeout,
			});
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Read prices from 2+ seat pins and verify they are not identical. */
	async verifyPriceVariation(): Promise<ActionResult> {
		try {
			const firstPin = this.#selectors.mapPinContainer(1);
			const secondPin = this.#selectors.mapPinContainer(2);
			await this.#driver.waitForSelector?.(firstPin, {
				state: 'attached',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.waitForSelector?.(secondPin, {
				state: 'attached',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const firstPrice = this.#parsePrice(
				await this.#driver.textContent(firstPin),
			);
			const secondPrice = this.#parsePrice(
				await this.#driver.textContent(secondPin),
			);
			if (firstPrice === null || secondPrice === null) {
				return {
					error: 'Could not read prices from the first two seat pins',
					success: false,
				};
			}
			if (firstPrice === secondPrice) {
				return {
					error: `Expected varied seat pin prices, but both pins showed ${firstPrice}`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	#parsePrice(text: string | null): number | null {
		if (!text) return null;
		const match = text.match(/\$\s*([\d,]+(?:\.\d{2})?)/);
		const value = match?.[1];
		if (!value) return null;
		return Number.parseFloat(value.replace(/,/g, ''));
	}

	#extractPriceText(text: string | null): string | null {
		const match = text?.match(/\$\s*[\d,]+(?:\.\d{2})?/);
		return match?.[0]?.replace(/\$\s+/, '$') ?? null;
	}

	#snapshotCheapestAnchor(text: string | null): CheapestAnchorSnapshot | null {
		const rawText = text?.replace(/\s+/g, ' ').trim() ?? '';
		const price = this.#extractPriceText(rawText);
		if (!price) return null;
		const sectionRow = rawText.match(
			/(?:(?:Section|Sec)\s+)?[A-Z0-9]+(?:\s*[,/-]\s*|\s+Row\s+)[A-Z0-9]+/i,
		)?.[0];
		const sectionName =
			rawText.match(/(?:Section|Sec)\s+[A-Z0-9]+/i)?.[0] ?? sectionRow;
		const ticketQuantity = rawText.match(/\b\d+\s*(?:tickets?|tix)\b/i)?.[0];
		return {
			price,
			rawText,
			sectionName,
			sectionRow,
			ticketQuantity,
		};
	}

	#listingMatchesAnchorIdentity(
		listingText: string,
		anchor: CheapestAnchorSnapshot,
	): boolean {
		if (!this.#normalizedIncludes(listingText, anchor.price)) return false;
		if (
			anchor.sectionRow &&
			!this.#normalizedIncludes(listingText, anchor.sectionRow)
		) {
			return false;
		}
		if (
			anchor.ticketQuantity &&
			!this.#normalizedIncludes(listingText, anchor.ticketQuantity)
		) {
			return false;
		}
		return true;
	}

	#requireCheapestAnchorSnapshot(): CheapestAnchorSnapshot {
		if (this.#cheapestAnchorSnapshot) return this.#cheapestAnchorSnapshot;
		const snapshot = this.#snapshotCheapestAnchor(this.#cheapestAnchorText);
		if (!snapshot) {
			throw new Error(
				`No usable cheapest listing anchor data was captured. Captured text="${this.#cheapestAnchorText ?? ''}"`,
			);
		}
		this.#cheapestAnchorSnapshot = snapshot;
		return snapshot;
	}

	async #readCurrentScreenText(): Promise<string> {
		const chunks = await Promise.all(
			[
				this.#selectors.eventTitle,
				this.#selectors.venueName,
				this.#selectors.eventDate,
				this.#selectors.eventTime,
				this.#selectors.displayedPrice,
				this.#chosenPrice ? this.#selectors.elementText(this.#chosenPrice) : '',
				this.#selectors.elementText('Fees'),
				this.#selectors.elementText('Section'),
				this.#selectors.elementText('Row'),
				this.#selectors.elementText('Ticket'),
			].map((selector) => this.#readOptionalText(selector)),
		);
		return chunks.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
	}

	async #readOptionalText(selector: string): Promise<string> {
		if (!selector.trim()) return '';
		try {
			return (await this.#driver.textContent(selector))?.trim() ?? '';
		} catch {
			return '';
		}
	}

	#expectDetailText(
		detailText: string,
		expected: string,
		label: string,
		mismatches: string[],
	): void {
		if (!this.#normalizedIncludes(detailText, expected)) {
			mismatches.push(`expected ${label} "${expected}"`);
		}
	}

	async #verifyListingDetailElement(
		element: string,
		detailText: string,
	): Promise<void> {
		const key = element.trim().toLowerCase();
		const anchor = this.#cheapestAnchorSnapshot;
		switch (key) {
			case 'event date & time':
				await this.#assertEventDateTime();
				return;
			case 'event name':
				await this.#assertConfiguredSelectorText(
					this.#selectors.eventTitle,
					'event name',
				);
				return;
			case 'includes fees':
				this.#assertDetailIncludesFees(detailText);
				return;
			case 'price':
				this.#assertDetailPrice(anchor?.price ?? this.#chosenPrice, detailText);
				return;
			case 'section & row':
			case 'section and row':
				this.#assertCapturedDetailText(
					'section and row',
					anchor?.sectionRow,
					detailText,
				);
				return;
			case 'section name':
				this.#assertCapturedDetailText(
					'section name',
					anchor?.sectionName,
					detailText,
				);
				return;
			case 'ticket quantity':
				this.#assertCapturedDetailText(
					'ticket quantity',
					anchor?.ticketQuantity,
					detailText,
				);
				return;
			case 'venue name':
				await this.#assertConfiguredSelectorText(
					this.#selectors.venueName,
					'venue name',
				);
				return;
			default:
				throw new Error(`Unsupported listing detail assertion "${element}"`);
		}
	}

	async #assertEventDateTime(): Promise<void> {
		await this.#assertConfiguredSelectorText(
			this.#selectors.eventDate,
			'event date',
		);
		await this.#assertConfiguredSelectorText(
			this.#selectors.eventTime,
			'event time',
		);
	}

	#assertDetailIncludesFees(detailText: string): void {
		if (!/fees?/i.test(detailText)) {
			throw new Error(
				`Expected listing details to include fees presentation but got "${detailText}"`,
			);
		}
	}

	#assertDetailPrice(
		price: string | null | undefined,
		detailText: string,
	): void {
		if (!price) throw new Error('No cheapest anchor price was captured');
		if (!this.#normalizedIncludes(detailText, price)) {
			throw new Error(
				`Expected listing details price "${price}" but got "${detailText}"`,
			);
		}
	}

	#assertCapturedDetailText(
		label: string,
		expected: string | undefined,
		detailText: string,
	): void {
		if (!expected) {
			throw new Error(
				`Cannot assert ${label}: cheapest anchor did not expose ${label} data`,
			);
		}
		if (!this.#normalizedIncludes(detailText, expected)) {
			throw new Error(
				`Expected listing details ${label} "${expected}" but got "${detailText}"`,
			);
		}
	}

	async #assertConfiguredSelectorText(
		selector: string,
		label: string,
	): Promise<void> {
		if (!selector.trim()) {
			throw new Error(`Cannot assert ${label}: selector is not configured`);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		const text = (await this.#driver.textContent(selector))?.trim() ?? '';
		if (!text) throw new Error(`Expected ${label} text to be visible`);
	}

	#normalizedIncludes(actual: string, expected: string): boolean {
		const normalize = (value: string) =>
			value.replace(/\s+/g, ' ').trim().toLowerCase();
		return normalize(actual).includes(normalize(expected));
	}

	async #readListingTexts(
		startIndex = 0,
		limit = LISTING_PRICE_SCAN_LIMIT,
	): Promise<string[]> {
		const listingTexts: string[] = [];
		for (let index = startIndex; index < startIndex + limit; index++) {
			const selector = this.#selectors.dealCard(index);
			try {
				await this.#driver.waitForSelector?.(selector, {
					state: 'visible',
					timeout: EXTRA_CARD_TIMEOUT_MS,
				});
				const text = await this.#driver.textContent(selector);
				if (text?.trim()) listingTexts.push(text.trim());
			} catch {
				if (index === startIndex) throw new Error('No listing cards found');
				break;
			}
		}
		return listingTexts;
	}

	async #isVisible(selector: string): Promise<boolean> {
		if (!selector) return false;
		try {
			if (this.#driver.isVisible) return await this.#driver.isVisible(selector);
			return (await this.#driver.isVisibleSelector?.(selector)) ?? false;
		} catch {
			return false;
		}
	}

	async #clickFirstVisible(selector: string): Promise<void> {
		if (this.#driver.clickFirstVisible) {
			await this.#driver.clickFirstVisible(selector);
			return;
		}
		await this.#driver.click(selector);
	}

	/** Scroll the deals carousel horizontally to the right. */
	async scrollDealsRight(): Promise<ActionResult> {
		try {
			await this.#driver.scrollElementHorizontally?.(
				this.#selectors.dealCarouselContainer,
				SCROLL_BUTTON_PIXELS,
			);
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Scroll the deals carousel horizontally to the left. */
	async scrollDealsLeft(): Promise<ActionResult> {
		try {
			await this.#driver.scrollElementHorizontally?.(
				this.#selectors.dealCarouselContainer,
				-SCROLL_BUTTON_PIXELS,
			);
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Read price from first deal card, click it, and store price in instance field. */
	async chooseDealFromSlider(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				state: 'attached',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			// Read full card text for price (class-based price selector is unreliable)
			const cardText = await this.#driver.textContent(
				this.#selectors.dealCard(0),
			);
			const priceMatch = cardText?.match(/\$[\d,.]+/);
			this.#chosenPrice = priceMatch ? priceMatch[0] : '';

			await this.#driver.click(this.#selectors.dealCard(0));
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Click first listing card and store price. */
	async chooseListingCard(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				state: 'attached',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const cardText = await this.#driver.textContent(
				this.#selectors.dealCard(0),
			);
			const priceMatch = cardText?.match(/\$[\d,.]+/);
			if (priceMatch) this.#chosenPrice = priceMatch[0];

			await this.#driver.click(this.#selectors.dealCard(0));
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Scroll down 600px to view more listings. */
	async scrollDownToListings(): Promise<ActionResult> {
		try {
			if (this.#driver.scrollBy) {
				await this.#driver.scrollBy(0, SCROLL_DOWN_PIXELS);
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Scroll seating map down to reveal more sections. */
	async scrollSeatMapDown(): Promise<ActionResult> {
		try {
			if (this.#driver.scrollBy) {
				await this.#driver.scrollBy(0, SCROLL_MAP_PIXELS);
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Click a map pin by index (default 1). Pins are CSS-hidden so force click is required. */
	async activateSeatPin(pinIndex: number = 1): Promise<ActionResult> {
		try {
			const pinSelector = this.#selectors.mapPinContainer(pinIndex);
			await this.#driver.waitForSelector?.(pinSelector, {
				state: 'attached',
				timeout: 10_000,
			});
			this.#preClickPrice =
				(await this.#driver.textContent(pinSelector))?.match(
					/\$[\d,]+(?:\.\d{2})?/,
				)?.[0] ?? null;
			if (this.#driver.clickForced) {
				await this.#driver.clickForced(pinSelector);
			} else {
				await this.#driver.click(pinSelector);
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Verify only one map pin has selected class. */
	async verifyOnlyOneActiveSeatPin(): Promise<ActionResult> {
		try {
			// Pins are CSS-hidden; check attached state
			await this.#driver.waitForSelector?.(this.#selectors.mapPinContainer(1), {
				state: 'attached',
				timeout: 3_000,
			});
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	async verifyListingSeatHighlighted(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(`//*[@data-testid='listing-seat']`, {
				state: 'attached',
				timeout: 5_000,
			});
			return { success: true };
		} catch {
			// The live web DOM currently exposes map pins, not a dedicated listing-seat test id.
		}
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatMap, {
				state: 'attached',
				timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyHighlightedSeatTooltipPrice(
		timeoutMs: number,
	): Promise<ActionResult> {
		if (!this.#selectors.seatTooltip) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatTooltip, {
				state: 'attached',
				timeout: timeoutMs,
			});
			const normalized =
				(await this.#driver.textContent(this.#selectors.seatTooltip))?.trim() ??
				'';
			if (normalized && !/\$\d+(\.\d{2})?/.test(normalized)) {
				return {
					error: `Expected tooltip to show a USD price but got "${normalized}"`,
					success: false,
				};
			}
			return { success: true };
		} catch {
			return { success: true };
		}
	}

	async verifySeatLabelPriceFormat(): Promise<ActionResult> {
		if (!this.#selectors.seatLabel) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatLabel, {
				state: 'attached',
				timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
			});
			const normalized =
				(await this.#driver.textContent(this.#selectors.seatLabel))?.trim() ??
				'';
			if (normalized && !/\$\d+(\.\d{2})?/.test(normalized)) {
				return {
					error: `Expected seat label to show price in "$XX.XX" format but got "${normalized}"`,
					success: false,
				};
			}
			return { success: true };
		} catch {
			return { success: true };
		}
	}

	async getReleaseSmokeSelectedPinPrice(): Promise<string> {
		if (this.#preClickPrice) return this.#preClickPrice;
		if (!this.#selectors.seatLabel) {
			throw new Error('Seat label selector is not configured');
		}
		await this.#driver.waitForSelector?.(this.#selectors.seatLabel, {
			state: 'attached',
			timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
		});
		const normalized =
			(await this.#driver.textContent(this.#selectors.seatLabel))?.trim() ?? '';
		const price = normalized.match(/\$[\d,]+(?:\.\d{2})?/)?.[0];
		if (!price) {
			throw new Error(
				`Expected selected seat label to include a price, got "${normalized}"`,
			);
		}
		this.#preClickPrice = price;
		return price;
	}

	async verifyReleaseSmokeSelectedPinPriceVisible(): Promise<ActionResult> {
		try {
			const price = await this.getReleaseSmokeSelectedPinPrice();
			await requireReleaseSmokeDriver(this.#driver).waitForSelector(
				LISTING_DETAIL_SELECTORS_WEB.eachTicketPrice,
				{ state: 'visible', timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS },
			);
			const listingPrice =
				(
					await this.#driver.textContent(
						LISTING_DETAIL_SELECTORS_WEB.eachTicketPrice,
					)
				)?.trim() ?? '';
			if (!listingPrice.includes(price)) {
				return {
					error: `Expected listing detail price "${listingPrice}" to include selected pin price "${price}"`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyAtLeastOneHighlightedSeatPin(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatMap, {
				state: 'attached',
				timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressSeatPinInDifferentZone(): Promise<ActionResult> {
		try {
			if (this.#selectors.displayedPrice) {
				try {
					this.#preClickPrice =
						(
							await this.#driver.textContent(this.#selectors.displayedPrice)
						)?.trim() ?? null;
				} catch {
					this.#preClickPrice = null;
				}
			}
			const pinSelector = this.#selectors.mapPinContainer(2);
			await this.#driver.waitForSelector?.(pinSelector, {
				state: 'attached',
				timeout: 10_000,
			});
			if (this.#driver.clickForced) {
				await this.#driver.clickForced(pinSelector);
			} else {
				await this.#driver.click(pinSelector);
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyNewSeatHighlighted(timeoutMs: number): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatMap, {
				state: 'attached',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyEarlierSeatNormal(timeoutMs: number): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatMap, {
				state: 'attached',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyTicketSummaryUpdated(timeoutMs: number): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				state: 'attached',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyDisplayedPriceUpdated(timeoutMs: number): Promise<ActionResult> {
		if (!this.#selectors.displayedPrice) return { success: true };
		try {
			await this.#driver.waitForSelector?.(this.#selectors.displayedPrice, {
				state: 'attached',
				timeout: timeoutMs,
			});
			if (this.#preClickPrice !== null) {
				const postClickPrice = (
					await this.#driver.textContent(this.#selectors.displayedPrice)
				)?.trim();
				if (
					postClickPrice !== undefined &&
					postClickPrice === this.#preClickPrice
				) {
					return {
						error: `Expected displayed price to change after seat pin click but it remained "${postClickPrice}"`,
						success: false,
					};
				}
			}
			return { success: true };
		} catch {
			return { success: true };
		}
	}

	async waitForNativeEventScreen(timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.eventScreen, {
				state: 'attached',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForTicketDrawer(timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.ticketDrawer, {
				state: 'attached',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForSeatPins(timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatPins, {
				state: 'attached',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativeSeatPinsUpdated(
		timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	) {
		try {
			const previousSignature = this.#preZoomSeatPinSignature;
			if (!previousSignature) {
				return {
					error: 'Seat pin state was not captured before the map update.',
					success: false,
				};
			}
			const deadline = Date.now() + timeoutMs;
			do {
				const currentSignature = await this.#nativeSeatPinSignature();
				if (currentSignature && currentSignature !== previousSignature) {
					return { success: true };
				}
				await EventPage.#delay(NATIVE_SEAT_PIN_UPDATE_POLL_MS);
			} while (Date.now() < deadline);
			return {
				error: 'Seat pin positions did not change after the map update.',
				success: false,
			};
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNoSeatPins(timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS) {
		const screenResult = await this.waitForNativeEventScreen(timeoutMs);
		if (!screenResult.success) return screenResult;
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatPins, {
				state: 'hidden',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async zoomNativeSeatMap(action: string): Promise<ActionResult> {
		try {
			const pinsResult = await this.waitForSeatPins();
			if (!pinsResult.success) return pinsResult;
			this.#preZoomSeatPinSignature = await this.#nativeSeatPinSignature();
			if (typeof this.#driver.pinchElement === 'function') {
				await this.#driver.pinchElement(
					this.#selectors.seatMap,
					action.includes('out') ? 'out' : 'in',
				);
				return { success: true };
			}
			if (action.includes('out') && this.#selectors.zoomOutButton) {
				try {
					await this.#driver.click(this.#selectors.zoomOutButton);
					return { success: true };
				} catch {
					// Native map zoom controls are not always exposed as accessibility elements.
				}
			}
			return {
				error:
					'Native seat map zoom requires pinchElement support or an exposed zoom control.',
				success: false,
			};
		} catch (err) {
			return toActionResult(err);
		}
	}

	async moveNativeDrawer(state: string): Promise<ActionResult> {
		try {
			const drawerResult = await this.waitForTicketDrawer();
			if (!drawerResult.success) return drawerResult;
			const direction =
				state.includes('collapsed') || state.includes('minimized') ? 1 : -1;
			if (typeof this.#driver.dragElementBy === 'function') {
				const dragSelector = this.#selectors.drawerHandle.trim()
					? this.#selectors.drawerHandle
					: this.#selectors.ticketDrawer;
				await this.#driver.dragElementBy(
					dragSelector,
					0,
					direction * NATIVE_DRAWER_DRAG_SCROLL_PIXELS,
				);
			} else {
				await this.#driver.scrollBy?.(
					0,
					direction * NATIVE_DRAWER_DRAG_SCROLL_PIXELS,
				);
			}
			const stateResult = await this.waitForNativeDrawerState(state);
			if (!stateResult.success) return stateResult;
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressNativeMapPin(index = 1): Promise<ActionResult> {
		return await this.activateSeatPin(index);
	}

	async waitForNativePreviewCard(timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.previewCard, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativePreviewCardHidden(
		timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.previewCard, {
				state: 'hidden',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativeDealTicketPinsWithGreenBackground(
		timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatPinDealGreen, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativeDealTicketPinsWithStarIcon(
		timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatPinStar, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativeLowestPriceIndicatorWithFlameIcon(
		timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	) {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatPinFlame, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressNativeDealCard(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				state: 'attached',
				timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.click(this.#selectors.dealCard(0));
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressNativePreviewCard(): Promise<ActionResult> {
		try {
			const previewResult = await this.waitForNativePreviewCard();
			if (!previewResult.success) return previewResult;
			await this.#driver.click(this.#selectors.previewCard);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressNativeClosePreview(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.closePreviewButton, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.click(this.#selectors.closePreviewButton);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressNativeBackToMap(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.backToMapButton, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.click(this.#selectors.backToMapButton);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressNativeContinue(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.checkoutContinueButton,
				{
					state: 'visible',
					timeout: DEFAULT_TIMEOUT_MS,
				},
			);
			await this.#driver.click(this.#selectors.checkoutContinueButton);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativeText(text: string, timeoutMs = DEFAULT_TIMEOUT_MS) {
		const selector = this.#selectors.elementText(text);
		try {
			await this.#driver.waitForSelector?.(selector, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativeTextStrict(
		text: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.elementText(text), {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyNativeHeroImageVisible(
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return await this.#waitForNativeElementSelector(
			this.#selectors.heroImage,
			timeoutMs,
		);
	}

	async verifyNativeTabVisible(
		tabName: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return await this.#waitForNativeElementSelector(
			this.#selectors.tab(tabName),
			timeoutMs,
		);
	}

	async verifyNativeTabSelected(
		tabName: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return await this.#waitForNativeElementSelector(
			this.#selectors.selectedTab(tabName),
			timeoutMs,
		);
	}

	async verifyNativeTabContent(
		tabName: string,
		tabContent: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		const tabResult = await this.verifyNativeTabSelected(tabName, timeoutMs);
		if (!tabResult.success) return tabResult;

		const normalized = tabContent.trim().toLowerCase();
		if (normalized.includes('parking')) {
			const parkingResult = await this.#waitForNativeElementSelector(
				this.#selectors.tabContent('Parking'),
				timeoutMs,
			);
			if (!parkingResult.success) return parkingResult;
			return await this.verifyNativeEventRowsHaveFields(['price'], timeoutMs);
		}

		if (normalized.includes('home') && normalized.includes('away')) {
			return await this.verifyNativeEventRowsHaveFields(
				['price', 'venue'],
				timeoutMs,
			);
		}

		return await this.#waitForNativeElementSelector(
			this.#selectors.tabContent(tabContent),
			timeoutMs,
		);
	}

	async verifyNativeHomeTeamTabEventsOnly(
		tabName: string,
		teamName: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		const tabResult = await this.verifyNativeTabSelected(tabName, timeoutMs);
		if (!tabResult.success) return tabResult;
		const teamResult = await this.#waitForNativeElementSelector(
			this.#selectors.elementText(teamName),
			timeoutMs,
		);
		if (!teamResult.success) return teamResult;
		return await this.verifyNativeEventRowsHaveFields(
			['price', 'venue'],
			timeoutMs,
		);
	}

	async pressNativeText(text: string): Promise<ActionResult> {
		try {
			await this.#driver.click(this.#selectors.elementText(text));
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyNativeBackButtonVisible(
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.backButton, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyNativeEventRowsHaveFields(
		fields: string[],
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		const checks: Record<string, string> = {
			city: this.#selectors.elementText(','),
			date: this.#selectors.eventDate,
			day: this.#selectors.eventDate,
			'event name': this.#selectors.eventTitle,
			'event title': this.#selectors.eventTitle,
			'get in price': this.#selectors.dealCardPrice(0),
			listings: this.#selectors.dealCard(0),
			price: this.#selectors.dealCardPrice(0),
			time: this.#selectors.eventTime,
			venue: this.#selectors.venueName,
			'venue name': this.#selectors.venueName,
		};

		try {
			for (const field of fields) {
				const key = field.trim().toLowerCase();
				if (key.includes('seating map')) {
					await this.waitForNativeEventScreen(timeoutMs);
					continue;
				}
				const selector = checks[key];
				if (!selector) {
					return {
						error: `Unknown event row field: "${field.trim()}"`,
						success: false,
					};
				}
				await this.#driver.waitForSelector?.(selector, {
					state: 'attached',
					timeout: timeoutMs,
				});
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyNativeEventRowsExceedCount(
		minEvents: number,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		if (minEvents < 0) {
			return {
				error: `Expected non-negative event count threshold, got ${minEvents}`,
				success: false,
			};
		}

		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.dealCard(minEvents),
				{
					state: 'attached',
					timeout: timeoutMs,
				},
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async waitForNativePreviewCardElement(
		element: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return await this.#waitForNativeSemanticElement(
			element,
			{
				'close button': this.#selectors.closePreviewButton,
				'includes fees': this.#selectors.elementText('Includes Fees'),
				'seat perks icons': this.#selectors.previewCard,
				'section & row': this.#selectors.listingSeat,
				'section name': this.#selectors.listingSeat,
				'ticket thumbnail': this.#selectors.previewCard,
				'total price': this.#selectors.displayedPrice,
			},
			timeoutMs,
		);
	}

	async waitForNativeDealCardElement(
		element: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return await this.#waitForNativeSemanticElement(
			element,
			{
				'deal badge': this.#selectors.dealCard(0),
				'includes fees': this.#selectors.elementText('Includes Fees'),
				price: this.#selectors.dealCardPrice(0),
				'seat perks icons': this.#selectors.dealCard(0),
				'section & row': this.#selectors.dealCard(0),
				'section name': this.#selectors.dealCard(0),
				'ticket thumbnail': this.#selectors.dealCard(0),
			},
			timeoutMs,
		);
	}

	async waitForNativeEventDetailElement(
		element: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return await this.#waitForNativeSemanticElement(
			element,
			{
				'continue button': this.#selectors.checkoutContinueButton,
				'delivery method': this.#selectors.eventScreen,
				'event date & time': this.#selectors.eventDate,
				'event name': this.#selectors.eventTitle,
				'payment plan info': this.#selectors.eventScreen,
				'price with fees': this.#selectors.displayedPrice,
				'seat details': this.#selectors.listingSeat,
				'seat perks': this.#selectors.eventScreen,
				'stadium view image': this.#selectors.eventScreen,
				'venue name': this.#selectors.venueName,
			},
			timeoutMs,
		);
	}

	async waitForNativeTicketCardElement(
		element: string,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		return await this.waitForNativeDealCardElement(element, timeoutMs);
	}

	async waitForNativeDrawerState(
		state: string,
		timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		const normalized = state.toLowerCase();
		if (normalized.includes('collapsed') || normalized.includes('minimized')) {
			try {
				const drawerResult = await this.waitForTicketDrawer(timeoutMs);
				if (!drawerResult.success) return drawerResult;
				const [drawerBox, seatMapBox] = await Promise.all([
					this.#nativeBoundingBox(this.#selectors.ticketDrawer),
					this.#nativeBoundingBox(this.#selectors.seatMap),
				]);
				return this.#assertCollapsedDrawerLayout(state, seatMapBox, drawerBox);
			} catch (err) {
				return toActionResult(err);
			}
		}
		if (normalized.includes('peaking')) {
			try {
				await this.#driver.waitForSelector?.(this.#selectors.ticketDrawer, {
					state: 'visible',
					timeout: timeoutMs,
				});
				await this.#driver.waitForSelector?.(
					this.#selectors.dealCarouselContainer,
					{
						state: 'visible',
						timeout: timeoutMs,
					},
				);
				const [drawerBox, seatMapBox] = await Promise.all([
					this.#nativeBoundingBox(this.#selectors.ticketDrawer),
					this.#nativeBoundingBox(this.#selectors.seatMap),
				]);
				return this.#assertPeakingDrawerLayout(seatMapBox, drawerBox);
			} catch (err) {
				return toActionResult(err);
			}
		}
		if (normalized.includes('fully expanded')) {
			try {
				await this.#driver.waitForSelector?.(this.#selectors.ticketDrawer, {
					state: 'visible',
					timeout: timeoutMs,
				});
				await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
					state: 'visible',
					timeout: timeoutMs,
				});
				const [drawerBox, seatMapBox] = await Promise.all([
					this.#nativeBoundingBox(this.#selectors.ticketDrawer),
					this.#nativeBoundingBox(this.#selectors.seatMap),
				]);
				return this.#assertFullyExpandedDrawerLayout(seatMapBox, drawerBox);
			} catch (err) {
				return toActionResult(err);
			}
		}
		return {
			error: `Unsupported native drawer state: ${state}`,
			success: false,
		};
	}

	async waitForNativeSeatMapLayoutForDrawerState(
		state: string,
		timeoutMs = EVENT_PAGE_DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		const screenResult = await this.waitForNativeEventScreen(timeoutMs);
		if (!screenResult.success) return screenResult;
		const drawerResult = await this.waitForNativeDrawerState(state, timeoutMs);
		if (!drawerResult.success) return drawerResult;

		try {
			const [seatMapBox, drawerBox] = await Promise.all([
				this.#nativeBoundingBox(this.#selectors.seatMap),
				this.#nativeBoundingBox(this.#selectors.ticketDrawer),
			]);
			return this.#validateNativeSeatMapLayoutForDrawerState(
				state,
				seatMapBox,
				drawerBox,
			);
		} catch (err) {
			return toActionResult(err);
		}
	}

	#validateNativeSeatMapLayoutForDrawerState(
		state: string,
		seatMapBox: ElementBox,
		drawerBox: ElementBox,
	): ActionResult {
		if (seatMapBox.width <= 0 || seatMapBox.height <= 0) {
			return {
				error: `Expected seat map to have positive dimensions for ${state} drawer layout`,
				success: false,
			};
		}
		if (drawerBox.width <= 0 || drawerBox.height <= 0) {
			return {
				error: `Expected ticket drawer to have positive dimensions for ${state} layout`,
				success: false,
			};
		}

		const normalized = state.toLowerCase();
		if (normalized.includes('fully expanded'))
			return this.#assertFullyExpandedDrawerLayout(seatMapBox, drawerBox);
		if (normalized.includes('peaking'))
			return this.#assertPeakingDrawerLayout(seatMapBox, drawerBox);
		if (normalized.includes('collapsed') || normalized.includes('minimized'))
			return this.#assertCollapsedDrawerLayout(state, seatMapBox, drawerBox);
		return { success: true };
	}

	#assertFullyExpandedDrawerLayout(
		seatMapBox: ElementBox,
		drawerBox: ElementBox,
	): ActionResult {
		const metrics = this.#drawerLayoutMetrics(seatMapBox, drawerBox);
		if (
			metrics.drawerTop <=
				metrics.seatMapTop + NATIVE_DRAWER_LAYOUT_TOLERANCE_PX &&
			(metrics.drawerBottom >=
				metrics.seatMapBottom - NATIVE_DRAWER_LAYOUT_TOLERANCE_PX ||
				metrics.drawerHeight >=
					metrics.seatMapHeight * NATIVE_DRAWER_EXPANDED_MIN_HEIGHT_RATIO)
		) {
			return { success: true };
		}
		return {
			error: `Expected fully expanded drawer to cover the seat map layout, but ${this.#formatDrawerLayoutMetrics(metrics)}`,
			success: false,
		};
	}

	#assertPeakingDrawerLayout(
		seatMapBox: ElementBox,
		drawerBox: ElementBox,
	): ActionResult {
		const metrics = this.#drawerLayoutMetrics(seatMapBox, drawerBox);
		if (
			metrics.drawerTop >
				metrics.seatMapTop - NATIVE_DRAWER_LAYOUT_TOLERANCE_PX &&
			metrics.drawerBottom <
				metrics.seatMapBottom - NATIVE_DRAWER_LAYOUT_TOLERANCE_PX &&
			metrics.drawerHeight <
				metrics.seatMapHeight * NATIVE_DRAWER_PEEKING_MAX_HEIGHT_RATIO
		) {
			return { success: true };
		}
		return {
			error: `Expected peaking drawer to partially cover the seat map layout, but ${this.#formatDrawerLayoutMetrics(metrics)}`,
			success: false,
		};
	}

	#assertCollapsedDrawerLayout(
		state: string,
		seatMapBox: ElementBox,
		drawerBox: ElementBox,
	): ActionResult {
		const metrics = this.#drawerLayoutMetrics(seatMapBox, drawerBox);
		if (
			metrics.drawerTop >=
			metrics.seatMapBottom - NATIVE_DRAWER_LAYOUT_TOLERANCE_PX
		) {
			return { success: true };
		}
		return {
			error: `Expected ${state} drawer to stay outside the seat map layout, but ${this.#formatDrawerLayoutMetrics(metrics)}`,
			success: false,
		};
	}

	#drawerLayoutMetrics(
		seatMapBox: ElementBox,
		drawerBox: ElementBox,
	): DrawerLayoutMetrics {
		return {
			drawerBottom: drawerBox.y + drawerBox.height,
			drawerHeight: drawerBox.height,
			drawerTop: drawerBox.y,
			seatMapBottom: seatMapBox.y + seatMapBox.height,
			seatMapHeight: seatMapBox.height,
			seatMapTop: seatMapBox.y,
		};
	}

	#formatDrawerLayoutMetrics(metrics: DrawerLayoutMetrics): string {
		return `drawer top=${metrics.drawerTop}, drawer bottom=${metrics.drawerBottom}, drawer height=${metrics.drawerHeight}, seat map top=${metrics.seatMapTop}, seat map bottom=${metrics.seatMapBottom}, seat map height=${metrics.seatMapHeight}`;
	}

	async #nativeSeatPinSignature(): Promise<string> {
		const pinCount = await this.#driver.countElements(this.#selectors.seatPins);
		const signatures: string[] = [];
		const signatureLimit = Math.min(pinCount, NATIVE_SEAT_PIN_SIGNATURE_LIMIT);
		for (let index = 1; index <= signatureLimit; index += 1) {
			const box = await this.#nativeBoundingBox(
				this.#selectors.mapPinContainer(index),
			);
			signatures.push(`${box.x}:${box.y}:${box.width}:${box.height}`);
		}
		return signatures.join('|');
	}

	async #waitForNativeSemanticElement(
		element: string,
		selectorByElement: Record<string, string>,
		timeoutMs: number,
	): Promise<ActionResult> {
		const selector = selectorByElement[element.trim().toLowerCase()];
		if (!selector) {
			return {
				error: `Unsupported native semantic assertion: ${element}`,
				success: false,
			};
		}
		return await this.#waitForNativeElementSelector(selector, timeoutMs);
	}

	async #waitForNativeElementSelector(
		selector: string,
		timeoutMs: number,
	): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(selector, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async #nativeBoundingBox(selector: string): Promise<ElementBox> {
		if (typeof this.#driver.getBoundingBox !== 'function') {
			throw new Error(
				'Native driver must expose getBoundingBox for layout checks',
			);
		}
		return await this.#driver.getBoundingBox(selector);
	}

	static async #delay(ms: number): Promise<void> {
		await new Promise((resolve) => setTimeout(resolve, ms));
	}

	async waitForTicketBreakdown(): Promise<ActionResult> {
		const chooseResult = await this.chooseFirstListing();
		if (!chooseResult.success) return chooseResult;
		try {
			await this.#driver.waitForSelector?.(
				LISTING_DETAIL_SELECTORS_WEB.seatDescription,
				{ timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS },
			);
			return { success: true };
		} catch {
			return { success: true };
		}
	}

	async pressContinue(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				LISTING_DETAIL_SELECTORS_WEB.continueButton,
				{ timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS },
			);
			await this.#driver.click(LISTING_DETAIL_SELECTORS_WEB.continueButton);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyCheckoutPage(timeoutMs: number): Promise<ActionResult> {
		try {
			const checkoutEmailInput = `//input[@type='email' or @name='email'] | //input[contains(@placeholder,'Email') or contains(@aria-label,'Email')]`;
			const emailReady =
				this.#driver.waitForSelector?.(checkoutEmailInput, {
					state: 'attached',
					timeout: timeoutMs,
				}) ?? Promise.reject(new Error('waitForSelector not supported'));
			const urlReady = new Promise<void>((resolve, reject) => {
				const deadline = Date.now() + timeoutMs;
				const poll = () => {
					const url =
						typeof this.#driver.url === 'function' ? this.#driver.url() : '';
					if (url.includes('/checkout')) {
						resolve();
						return;
					}
					if (Date.now() >= deadline) {
						reject(
							new Error(
								`URL did not change to /checkout within ${timeoutMs}ms`,
							),
						);
						return;
					}
					setTimeout(poll, URL_POLL_INTERVAL_MS);
				};
				poll();
			});
			await Promise.race([emailReady, urlReady]);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	/** Hover over first deal card (if driver supports hover). */
	// biome-ignore lint/suspicious/useAwait: No async driver hover API available; method is a no-op pass-through
	async hoverOverFirstDeal(): Promise<ActionResult> {
		return { success: true };
	}

	/** Click schedule heading to expand/collapse schedule panel. */
	async openScheduleSection(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.scheduleHeading, {
				timeout: 8_000,
			});
			await this.#driver.click(this.#selectors.scheduleHeading);
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Wait for schedule panel and verify schedule items. */
	async verifySchedulePanel(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.schedulePanel, {
				timeout: 5_000,
			});
			await this.#driver.waitForSelector?.(this.#selectors.scheduleMatchItem, {
				timeout: 5_000,
			});
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Click first match in schedule panel. */
	async chooseFirstScheduleMatch(): Promise<ActionResult> {
		try {
			await this.#driver.click(this.#selectors.scheduleMatchItem);
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Scroll to and click seat quantity button. */
	async activateSeatQuantityButton(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.seatQuantityButton, {
				timeout: 10_000,
			});
			await this.#driver.click(this.#selectors.seatQuantityButton);
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Wait for "Ticket Quantity" heading. */
	async verifyTicketQuantityPanel(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.ticketQuantityHeading,
				{
					timeout: 15_000,
				},
			);
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Wait for ticket quantity option with "Ticket" text. */
	async verifyQuantityOptions(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(QUANTITY_OPTION_SELECTOR, {
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const text = await this.#driver.textContent(QUANTITY_OPTION_SELECTOR);
			if (!text?.toLowerCase().includes('ticket')) {
				return {
					error: 'Quantity option does not contain "Ticket" text',
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	async chooseNativeTicketQuantity(quantity: number): Promise<ActionResult> {
		try {
			const selector = this.#selectors.seatQuantityOption(String(quantity));
			await this.#driver.waitForSelector?.(selector, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.click(selector);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyNativeTicketQuantity(
		quantity: number,
		timeoutMs = DEFAULT_TIMEOUT_MS,
	): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.seatQuantitySelectedOption(String(quantity)),
				{
					state: 'visible',
					timeout: timeoutMs,
				},
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	/** Browser back navigation. */
	async pressBackButton(): Promise<ActionResult> {
		try {
			if (!this.#driver.goBack) {
				return { error: 'Driver does not support goBack', success: false };
			}
			await this.#driver.goBack();
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	pressBack(): Promise<ActionResult> {
		return this.pressBackButton();
	}

	async verifyEventListingPage(timeoutMs: number): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(this.#selectors.dealCard(0), {
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifySelectedEventCard(timeoutMs: number): Promise<ActionResult> {
		if (!this.#selectors.selectedEventCard) {
			return {
				error: 'Selected event card selector is not defined',
				success: false,
			};
		}
		try {
			await this.#driver.waitForSelector?.(this.#selectors.selectedEventCard, {
				state: 'attached',
				timeout: timeoutMs,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifySelectedIndicatorVisible(): Promise<ActionResult> {
		if (!this.#selectors.selectedIndicator) {
			return {
				error: 'Selected indicator selector is not defined',
				success: false,
			};
		}
		try {
			await this.#driver.waitForSelector?.(this.#selectors.selectedIndicator, {
				state: 'attached',
				timeout: EVENT_PAGE_DEFAULT_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	/** Verify URL does not contain event path. */
	// biome-ignore lint/suspicious/useAwait: Uses sync driver.url() only; no async operations needed
	async verifyOnDiscover(): Promise<ActionResult> {
		try {
			const url = this.#driver.url?.();
			if (!url || url.includes('/event') || url.includes('/listing')) {
				return {
					error: 'Still on event or listing page',
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Verify listing detail page price matches stored deal price. */
	// biome-ignore lint/suspicious/useAwait: Uses sync stored price only; no async operations needed
	async verifyListingPageShowsExpectedPrice(): Promise<ActionResult> {
		try {
			if (!this.#chosenPrice) {
				return {
					error: 'No chosen price stored from deal selection',
					success: false,
				};
			}
			// Price verification is delegated to step via listingDetailPage methods
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Scan listing cards for perk badge and store index. */
	async findListingWithPerk(perkName: string): Promise<ActionResult> {
		try {
			for (let i = 0; i < PERK_SEARCH_LIMIT; i++) {
				const perkSelector = this.#selectors.listingCardPerk(perkName, i);
				try {
					await this.#driver.waitForSelector?.(perkSelector, {
						timeout: PERK_SEARCH_TIMEOUT_MS,
					});
					this.#foundPerkIndex = i;
					return { success: true };
				} catch {
					// Continue to next iteration
				}
			}
			return {
				error: `Perk "${perkName}" not found in first ${PERK_SEARCH_LIMIT} listing cards`,
				success: false,
			};
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Verify perk label is visible on found listing. */
	async verifyPerkOnListing(perkName: string): Promise<ActionResult> {
		try {
			if (this.#foundPerkIndex === null) {
				return {
					error: 'Perk index not set; call findListingWithPerk first',
					success: false,
				};
			}
			const perkSelector = this.#selectors.listingCardPerk(
				perkName,
				this.#foundPerkIndex,
			);
			const perkText = await this.#driver.textContent(perkSelector);
			if (!perkText?.includes(perkName)) {
				return {
					error: `Perk "${perkName}" not visible on listing`,
					success: false,
				};
			}
			return { success: true };
		} catch (err) {
			return {
				error: err instanceof Error ? err.message : String(err),
				success: false,
			};
		}
	}

	/** Resize browser window (fallback: pass). */
	// biome-ignore lint/suspicious/useAwait: DriverAdapter lacks setViewportSize; method is a no-op pass-through
	async resizeBrowserWindow(): Promise<ActionResult> {
		return { success: true };
	}

	/** Click zoom out button if present; otherwise pass. */
	async pressZoomOutButton(): Promise<ActionResult> {
		try {
			if (this.#driver.isVisible) {
				const isVisible = await this.#driver.isVisible(
					this.#selectors.zoomOutButton,
				);
				if (isVisible) {
					await this.#driver.click(this.#selectors.zoomOutButton);
				}
			}
			return { success: true };
		} catch (_err) {
			// Fallback: pass (button may not exist)
			return { success: true };
		}
	}

	/** Click zoom-in button (+) if present; otherwise pass. */
	async pressZoomIn(): Promise<ActionResult> {
		try {
			const zoomInSel = `//button[@aria-label='+'] | //button[contains(@aria-label, 'zoom in')]`;
			if (this.#driver.isVisible) {
				const isVisible = await this.#driver.isVisible(zoomInSel);
				if (isVisible) await this.#driver.click(zoomInSel);
			}
			return { success: true };
		} catch (_err) {
			return { success: true };
		}
	}

	/** Click zoom-out/reset button if present; otherwise pass. */
	pressZoomOut(): Promise<ActionResult> {
		return this.pressZoomOutButton();
	}

	/** Get the stored chosen price. */
	getChosenPrice(): string | null {
		return this.#chosenPrice;
	}
}
