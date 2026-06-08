import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type { SellSelectorsNativeFlat } from '#selectors/sell.selectors';

const PAGE_LOAD_WAIT_TIME = 20_000;

export class SellPage {
	#driver: DriverAdapter;
	#selectors: SellSelectorsNativeFlat;
	#capturedPayoutEstimate: string | null = null;

	constructor(driver: DriverAdapter, selectors: SellSelectorsNativeFlat) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async waitForSellScreen(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.sellScreen, {
			timeout,
		});
	}

	async waitForSellFeedScreen(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.sellFeedScreen, {
			timeout,
		});
	}

	async waitForResaleDashboardScaffolding(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.waitForSellFeedScreen(timeout);
		await this.#driver.waitForSelector?.(this.#selectors.activeListingsTab, {
			timeout,
		});
		await this.#driver.waitForSelector?.(this.#selectors.historyListingsTab, {
			timeout,
		});
	}

	async waitForAddTicketsButton(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.addTicketsButton, {
			timeout,
		});
	}

	async waitForActiveListing(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.activeListingTile, {
			timeout,
		});
	}

	async waitForActiveListingById(
		listingId: string,
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.activeListingTileById(listingId),
			{ timeout },
		);
	}

	async openAdjustTicketPriceScreen(): Promise<void> {
		await this.waitForActiveListing();
		await this.#driver.click(this.#selectors.activeListingTile);
		await this.#driver.waitForSelector?.(this.#selectors.editPriceButton, {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		await this.#driver.click(this.#selectors.editPriceButton);
		await this.waitForAdjustPriceScreen();
	}

	async openAdjustTicketPriceScreenForListing(
		listingId: string,
	): Promise<void> {
		await this.waitForActiveListingById(listingId);
		await this.#driver.click(this.#selectors.activeListingTileById(listingId));
		await this.#driver.waitForSelector?.(this.#selectors.editPriceButton, {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		await this.#driver.click(this.#selectors.editPriceButton);
		await this.waitForAdjustPriceScreen();
	}

	async waitForAdjustPriceScreen(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.adjustPriceScreen, {
			timeout,
		});
	}

	async waitForCurrentListingPriceInput(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.pricePerTicketInput, {
			timeout,
		});

		const value = await this.#driver.getInputValue(
			this.#selectors.pricePerTicketInput,
		);
		if (!/\d/.test(value)) {
			throw new Error(
				'Expected the price input to include the current listing price.',
			);
		}
	}

	async waitForPriceGuidanceSection(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.priceGuidanceSection, {
			timeout,
		});
	}

	async waitForPriceInputFocused(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.pricePerTicketInput, {
			timeout,
		});
		const focused =
			(await this.#driver.getElementAttribute?.(
				this.#selectors.pricePerTicketInput,
				'focused',
			)) ??
			(await this.#driver.getElementAttribute?.(
				this.#selectors.pricePerTicketInput,
				'hasKeyboardFocus',
			));
		if (focused !== 'true' && focused !== '1') {
			throw new Error('Expected the Price Per Ticket input to have focus.');
		}
	}

	async waitForMinimumPriceGuidance(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.minimumPriceGuidance, {
			timeout,
		});
	}

	async waitForMaximumPriceGuidance(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.waitForMinimumPriceGuidance(timeout);
		const text = await this.#driver.textContent(
			this.#selectors.minimumPriceGuidance,
		);
		if (!text || !/\$?\d+.*[-–].*\$?\d+/.test(text)) {
			throw new Error(`Expected price guidance range, got "${text ?? ''}".`);
		}
	}

	async waitForRecommendedPriceGuidance(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.recommendedPriceGuidance,
			{ timeout },
		);
	}

	async clearPricePerTicketInput(): Promise<void> {
		await this.#driver.clear(this.#selectors.pricePerTicketInput);
	}

	async enterPricePerTicket(price: string): Promise<void> {
		this.#capturedPayoutEstimate = await this.#readOptionalText(
			this.#selectors.ticketPayoutEstimate,
		);
		await this.#driver.fill(this.#selectors.pricePerTicketInput, price);
	}

	async waitForPayoutBreakdown(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.ticketPayoutDetails, {
			timeout,
		});
	}

	async waitForEstimatedPayoutAmount(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.ticketPayoutEstimate, {
			timeout,
		});
		const text = await this.#driver.textContent(
			this.#selectors.ticketPayoutEstimate,
		);
		if (!text || !/\$\d/.test(text)) {
			throw new Error(`Expected estimated payout amount, got "${text ?? ''}".`);
		}
		if (this.#capturedPayoutEstimate && text === this.#capturedPayoutEstimate) {
			throw new Error(
				`Expected estimated payout amount to update after price change, but it remained "${text}".`,
			);
		}
	}

	async waitForSetButtonState(
		state: 'active' | 'disabled',
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.priceSetButton, {
			timeout,
		});
		const enabled = await this.#driver.getElementAttribute?.(
			this.#selectors.priceSetButton,
			'enabled',
		);
		const disabled = await this.#driver.getElementAttribute?.(
			this.#selectors.priceSetButton,
			'disabled',
		);
		if (
			(enabled === undefined || enabled === null) &&
			(disabled === undefined || disabled === null)
		) {
			throw new Error('Could not read Set button enabled state.');
		}
		const isEnabled =
			enabled !== undefined && enabled !== null
				? enabled === 'true' || enabled === '1'
				: disabled !== 'true' && disabled !== '1';
		if (state === 'active' && !isEnabled) {
			throw new Error('Expected Set button to be active.');
		}
		if (state === 'disabled' && isEnabled) {
			throw new Error('Expected Set button to be disabled.');
		}
	}

	async pressSetButton(): Promise<void> {
		await this.waitForSetButtonState('active');
		await this.#driver.click(this.#selectors.priceSetButton);
	}

	async waitForPriceUpdateSuccess(
		expectedMessage = 'Price update successful.',
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.successAlertMessage(expectedMessage),
			{ timeout },
		);
	}

	async #readOptionalText(selector: string): Promise<string | null> {
		try {
			return await this.#driver.textContent(selector);
		} catch {
			return null;
		}
	}

	async pressAddTickets(): Promise<void> {
		await this.waitForAddTicketsButton();
		await this.#driver.click(this.#selectors.addTicketsButton);
	}

	async waitForEligibleTicketsSheet(
		timeout = PAGE_LOAD_WAIT_TIME,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.eligibleTicketsSheet, {
			timeout,
		});
	}

	async chooseFirstEligibleTicket(): Promise<void> {
		await this.waitForEligibleTicketsSheet();
		await this.#driver.waitForSelector?.(this.#selectors.eligibleTicketRow, {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		await this.#driver.click(this.#selectors.eligibleTicketRow);
	}

	async waitForListTicketsScreen(timeout = PAGE_LOAD_WAIT_TIME): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.listTicketsScreen, {
			timeout,
		});
	}
}
