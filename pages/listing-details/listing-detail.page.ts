import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { dismissWebBlockingOverlaysIfPresent } from '#pages/common/overlays';
import type {
	LISTING_DETAIL_SELECTORS_NATIVE_ANDROID,
	LISTING_DETAIL_SELECTORS_NATIVE_IOS,
	LISTING_DETAIL_SELECTORS_WEB,
} from '#selectors/listing-detail.selectors';

type Selectors =
	| typeof LISTING_DETAIL_SELECTORS_NATIVE_ANDROID
	| typeof LISTING_DETAIL_SELECTORS_NATIVE_IOS
	| typeof LISTING_DETAIL_SELECTORS_WEB;

const DEFAULT_TIMEOUT_MS = 10_000;
const EMAIL_OPT_IN_DISMISS_TIMEOUT_MS = 2_500;
const MARKETING_DISMISS_PROBE_TIMEOUT_MS = 1_000;
// biome-ignore lint/security/noSecrets: CSS attribute selector, not a secret.
const EMAIL_OPT_IN_BACKDROP_ROLE_SELECTOR = '[role="presentation"]';
const EMAIL_OPT_IN_SHEET_BACKDROP_SELECTOR = [
	`exp-email-opt-in-sheet-events ${EMAIL_OPT_IN_BACKDROP_ROLE_SELECTOR}`,
	`exp-email-opt-in-sheet-persist ${EMAIL_OPT_IN_BACKDROP_ROLE_SELECTOR}`,
].join(', ');
const SEAT_PIN_SELECTOR = `//div[@data-testid='map-pin-container']`;
const ZOOM_IN_BUTTON_SELECTOR = `//button[@aria-label='+'] | //button[contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'zoom in')]`;
const ZOOM_OUT_BUTTON_SELECTOR = `//button[@aria-label='-'] | //button[contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'zoom out')]`;
const ZOOM_POLL_MS = 250;
const ZOOM_SIGNATURE_PIN_LIMIT = 3;

export class ListingDetailPage {
	#driver: DriverAdapter;
	#selectors: Selectors;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async goBack(): Promise<void> {
		if (typeof this.#driver.goBack !== 'function') {
			throw new Error('Driver does not support goBack');
		}
		await this.#driver.goBack();
	}

	async getPricePerTicket(): Promise<string> {
		await this.#driver.waitForSelector?.(this.#selectors.linkToPriceBreakdown, {
			timeout: 10_000,
		});
		await this.#driver.click(this.#selectors.linkToPriceBreakdown);
		await this.#driver.waitForSelector?.(this.#selectors.eachTicketPrice, {
			timeout: 10_000,
		});
		const pricePerTicket = await this.#driver.textContent(
			this.#selectors.eachTicketPrice,
		);
		if (pricePerTicket === null) {
			throw new Error('Price per ticket not found');
		}
		await this.#driver.click(this.#selectors.buttonToClosePriceBreakdownModal);
		return pricePerTicket.normalize().toLowerCase();
	}

	/** Assert an MLB indicator is visible on the listing detail panel before proceeding. */
	async verifyMlbTicket(timeout: number = 10_000): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.mlbTicketIndicator, {
			state: 'visible',
			timeout,
		});
	}

	async navigateToCheckoutScreen() {
		await this.#driver.waitForSelector?.(this.#selectors.continueButton, {});
		// Use a short positive timeout: the marketing modal can render *after*
		// continueButton is in the DOM. A non-blocking probe (timeoutMs: 0)
		// misses that race; a brief 1 s wait catches it without blowing the
		// step budget.
		await dismissWebBlockingOverlaysIfPresent(this.#driver, {
			timeoutMs: MARKETING_DISMISS_PROBE_TIMEOUT_MS,
		});
		await this.#dismissBlockingModalIfPresent(EMAIL_OPT_IN_DISMISS_TIMEOUT_MS);
		try {
			await this.#driver.click(this.#selectors.continueButton);
		} catch (error) {
			if (
				error instanceof Error &&
				(error.message.includes('exp-email-opt-in-sheet') ||
					/intercept|pointer-events|dialog|role="dialog"/i.test(error.message))
			) {
				await dismissWebBlockingOverlaysIfPresent(this.#driver, {
					timeoutMs: MARKETING_DISMISS_PROBE_TIMEOUT_MS,
				});
				await this.#dismissBlockingModalIfPresent(
					EMAIL_OPT_IN_DISMISS_TIMEOUT_MS,
				);
				await this.#driver.click(this.#selectors.continueButton);
				return;
			}
			throw error;
		}
	}

	async #dismissBlockingModalIfPresent(timeoutMs = 250): Promise<void> {
		// On listing-detail, the email opt-in sheet (exp-email-opt-in-sheet-events)
		// can appear and its [role='presentation'] backdrop intercepts the checkout button.
		// Remove only the backdrop — same approach as auth.page.ts.
		try {
			await this.#driver.waitForSelector?.(
				EMAIL_OPT_IN_SHEET_BACKDROP_SELECTOR,
				{ state: 'visible', timeout: timeoutMs },
			);
			await this.#driver.evaluateScript?.(
				`document.querySelector('${EMAIL_OPT_IN_SHEET_BACKDROP_SELECTOR}')?.remove()`,
			);
		} catch (e) {
			if (e instanceof Error && /timeout/i.test(e.message)) return;
			throw e;
		}
	}

	/** Wait for listing detail page to load (continue button appears). */
	async waitForPageLoad(timeoutMs: number = 20_000): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.continueButton, {
			timeout: timeoutMs,
		});
	}

	async verifyListingDetailsPage(timeout: number = 10_000): Promise<void> {
		await this.waitForPageLoad(timeout);
	}

	async verifyContinueActionVisible(
		timeout: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.continueButton, {
			state: 'visible',
			timeout,
		});
	}

	async verifyTicketDetails(timeout: number = 10_000): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.seatSection, {
			timeout,
		});
	}

	async verifyEventTitleWithin(timeoutMs: number): Promise<void> {
		const s = this.#selectors as { eventTitle?: string };
		if (!s.eventTitle) return;
		await this.#driver.waitForSelector?.(s.eventTitle, {
			timeout: Math.max(timeoutMs, DEFAULT_TIMEOUT_MS),
		});
	}

	async verifyVenueNameWithin(timeoutMs: number): Promise<void> {
		const s = this.#selectors as { venueName?: string };
		if (!s.venueName) return;
		await this.#driver.waitForSelector?.(s.venueName, {
			timeout: Math.max(timeoutMs, DEFAULT_TIMEOUT_MS),
		});
	}

	async verifyIncludesFeesLabel(): Promise<void> {
		const s = this.#selectors as { includesFeesLabel?: string };
		if (!s.includesFeesLabel) return;
		await this.#driver.waitForSelector?.(s.includesFeesLabel, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifySeatsIndicator(): Promise<void> {
		const s = this.#selectors as { seatsIndicator?: string };
		if (!s.seatsIndicator) return;
		await this.#driver.waitForSelector?.(s.seatsIndicator, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifySeatMapWithin(timeoutMs: number): Promise<void> {
		const s = this.#selectors as { seatingMap?: string };
		if (!s.seatingMap) return;
		await this.#driver.waitForSelector?.(s.seatingMap, {
			state: 'attached',
			timeout: Math.max(timeoutMs, DEFAULT_TIMEOUT_MS),
		});
	}

	async getSelectedSeatSection(): Promise<string> {
		return await this.#requiredText(
			this.#selectors.seatSection,
			'seat section',
		);
	}

	async getSelectedSeatRow(): Promise<string> {
		return await this.#requiredText(this.#selectors.seatRow, 'seat row');
	}

	async verifyZoomControlsChangeMapScale(timeoutMs: number): Promise<void> {
		const s = this.#selectors as { seatingMap?: string };
		if (!s.seatingMap) return;
		if (!this.#driver.getBoundingBox) {
			throw new Error('Driver does not support seat map geometry checks');
		}
		await this.verifySeatMapWithin(timeoutMs);
		const before = await this.#seatMapPinSignature();
		await this.#driver.waitForSelector?.(ZOOM_IN_BUTTON_SELECTOR, {
			state: 'visible',
			timeout: Math.max(timeoutMs, DEFAULT_TIMEOUT_MS),
		});
		await this.#driver.click(ZOOM_IN_BUTTON_SELECTOR);
		await this.#waitForSeatMapSignatureChange(before, timeoutMs);
		await this.#driver.waitForSelector?.(ZOOM_OUT_BUTTON_SELECTOR, {
			state: 'visible',
			timeout: Math.max(timeoutMs, DEFAULT_TIMEOUT_MS),
		});
		await this.#driver.click(ZOOM_OUT_BUTTON_SELECTOR);
	}

	async verifyScheduleSection(): Promise<void> {
		await this.#driver.waitForSelector?.(
			`//h2[contains(., 'Schedule')] | //button[contains(., 'Schedule')] | ${this.#selectors.seatSection}`,
			{
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
	}

	async verifyTicketBreakdownHasBasePrice(): Promise<void> {
		await this.#openPriceBreakdown();
		try {
			await this.#driver.waitForSelector?.(this.#selectors.eachTicketPrice, {
				timeout: DEFAULT_TIMEOUT_MS,
			});
			const priceText = await this.#driver.textContent(
				this.#selectors.eachTicketPrice,
			);
			if (!priceText) {
				throw new Error('Base price not found in breakdown');
			}
		} finally {
			await this.#closePriceBreakdown();
		}
	}

	async verifyTicketBreakdownHasFees(): Promise<void> {
		const s = this.#selectors as { ticketBreakdownFees?: string };
		if (!s.ticketBreakdownFees) return;
		await this.#openPriceBreakdown();
		try {
			await this.#driver.waitForSelector?.(s.ticketBreakdownFees, {
				timeout: DEFAULT_TIMEOUT_MS,
			});
		} finally {
			await this.#closePriceBreakdown();
		}
	}

	async verifyTicketSummaryLocationWithin(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.seatDescription, {
			timeout: Math.max(timeoutMs, DEFAULT_TIMEOUT_MS),
		});
	}

	async verifyTicketSummaryPriceAndFees(): Promise<void> {
		const s = this.#selectors as {
			includesFeesLabel?: string;
			ticketPriceAndFees?: string;
		};
		if (s.ticketPriceAndFees) {
			await this.#driver.waitForSelector?.(s.ticketPriceAndFees, {
				timeout: DEFAULT_TIMEOUT_MS,
			});
		}
		if (s.includesFeesLabel) {
			await this.#driver.waitForSelector?.(s.includesFeesLabel, {
				timeout: DEFAULT_TIMEOUT_MS,
			});
		}
	}

	async #openPriceBreakdown(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.linkToPriceBreakdown, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(this.#selectors.linkToPriceBreakdown);
		await this.#driver.waitForSelector?.(
			this.#selectors.buttonToClosePriceBreakdownModal,
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
	}

	async #closePriceBreakdown(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.buttonToClosePriceBreakdownModal,
			{ timeout: 5_000 },
		);
		await this.#driver.click(this.#selectors.buttonToClosePriceBreakdownModal);
	}

	async #requiredText(selector: string, label: string): Promise<string> {
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		const text = (await this.#driver.textContent(selector))
			?.replace(/\s+/g, ' ')
			.trim();
		if (!text) {
			throw new Error(`Listing detail ${label} text is empty`);
		}
		return text;
	}

	async #seatMapPinSignature(): Promise<string> {
		const pinCount = await this.#driver.countElements(SEAT_PIN_SELECTOR);
		const signatureLimit = Math.min(pinCount, ZOOM_SIGNATURE_PIN_LIMIT);
		const signatures: string[] = [];
		for (let index = 1; index <= signatureLimit; index += 1) {
			const box = await this.#driver.getBoundingBox?.(
				`(${SEAT_PIN_SELECTOR})[${index}]`,
			);
			if (box) {
				signatures.push(`${box.x}:${box.y}:${box.width}:${box.height}`);
			}
		}
		if (signatures.length === 0) {
			throw new Error('Seat map pins did not expose geometry');
		}
		return signatures.join('|');
	}

	async #waitForSeatMapSignatureChange(
		previousSignature: string,
		timeoutMs: number,
	): Promise<void> {
		const deadline = Date.now() + Math.max(timeoutMs, DEFAULT_TIMEOUT_MS);
		do {
			const currentSignature = await this.#seatMapPinSignature();
			if (currentSignature !== previousSignature) return;
			await ListingDetailPage.#delay(ZOOM_POLL_MS);
		} while (Date.now() < deadline);
		throw new Error('Seat map zoom controls did not change map scale');
	}

	static #delay(ms: number): Promise<void> {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}
}
