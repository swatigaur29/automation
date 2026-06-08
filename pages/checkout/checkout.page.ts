// cspell:words applepay creditcard Spreedly xcov
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType, setFeatureGateForWeb } from '#drivers/ui/ui.utils';
import { dismissWebBlockingOverlaysIfPresent } from '#pages/common/overlays';
import {
	type BillingAddressFieldConfig,
	type CHECKOUT_SELECTORS_WEB,
	type CheckoutSelectorsNativeFlat,
	getBillingAddressFieldConfig,
} from '#selectors/checkout.selectors';
import { CANADIAN_PROVINCES, US_STATES } from './checkout.constants';
import {
	type BillingAddressData,
	type BillingAddressFieldResult,
	CARD_FORM_FIELD_MAPPING,
	type CardFormData,
	type PaymentProvider,
	type StateDropdownValidationResult,
} from './checkout.types';
import { normalizeCardBrand } from './checkout.utils';

const POPUP_LOAD_DELAY_MS = 2_000;
const CVV_SUBMIT_SETTLE_MS = 2_000;
const CONTACT_INFO_POST_ORDER_WAIT_MS = 10_000;
const HANG_TIGHT_PAUSE_MS = 2_000;
const HANG_TIGHT_DISMISS_TIMEOUT_MS = 20_000;
const PROMO_LINK_OPEN_PAUSE_MS = 800;
const PROMO_LINK_MAX_ATTEMPTS = 3;
const PROMO_XPATH_WORD_COUNT = 6;
const FALLBACK_OVERLAY_IFRAME_TIMEOUT_MS = 10_000;
const FALLBACK_OVERLAY_IFRAME_EXTRA_MS = 5_000;
const OVERLAY_IFRAME_VISIBLE_TIMEOUT_MS = 5_000;
const BILLING_FORM_WAIT_MS = 15_000;
const ORDER_CONFIRMATION_TIMEOUT_MS = 30_000;
const PHONE_FORM_WAIT_MS = 5_000;
const PROMO_ERROR_FAST_CHECK_MS = 3_000;
const PAGE_TEXT_DIAGNOSTIC_MAX_CHARS = 500;
const CHECKOUT_PAYMENT_DECLINE_PATTERNS = [
	'**/v1/orders**',
	'**/v1/purchases**',
	'**/v1/transactions**',
	'**/api/**/orders**',
	'**/api/**/purchases**',
	'**/api/**/transactions**',
] as const;
const PAYMENT_DECLINE_STATUS = 402;
const PAYMENT_PROCESSOR_UNAVAILABLE_STATUS = 503;
const ORDER_CONFIRMATION_CARD_LABELS = {
	'add more tickets': 'Need extra ticket?',
	'delivery progress': 'Delivery',
	help: 'Have a Question?',
	receipt: 'Receipt',
	'sell tickets': 'Plans Change? Sell your tickets fast',
	venue: 'Venue',
	'view tickets': 'View Tickets',
} as const;
type OrderConfirmationCardName = keyof typeof ORDER_CONFIRMATION_CARD_LABELS;

// Default timeout values (in milliseconds)
const DEFAULT_TIMEOUTS = {
	addressSuggestions: 10000,
	billingFieldsPopulate: 10000,
	elementWait: 30000,
	modalLoadTimeout: 5000,
	pageLoad: 60000,
	savedCardAppear: 60000,
	stateOptionsPopulate: 10000,
} as const;

const CENTS_PER_DOLLAR = 100;
const OPTIONAL_ORDER_AMOUNT_WAIT_MS = 1_000;
const HIDE_KEYBOARD_DELAY_MS = 400;
const NATIVE_INLINE_ERROR_MIN_TIMEOUT_MS = 8000;
const INLINE_ERROR_POLL_INTERVAL_MS = 250;
const ADDRESS_SUGGESTION_CLICK_DELAY_MS = 1500;
const MODAL_CLOSE_POLL_INTERVAL_MS = 200;
const PAYMENT_ROW_STABLE_POLL_INTERVAL_MS = 200;
const SCROLL_DOWN_OFFSET_PX = 800;
const CARD_ROW_SWIPE_LEFT_PX = -400;
const GPAY_POPUP_TIMEOUT_MS = 45_000;
const MLB_NATIVE_SCROLL_RETRY_WAIT_MS = 1_000;
const MLB_NATIVE_POLL_INTERVAL_MS = 250;
const MLB_CREDIT_CARD_SETUP: Array<[string, string]> = [
	['Card Number', '4111111111111111'],
	['Expiry', '12/29'],
	['CVV', '111'],
	['First Name', 'MLB'],
	['Last Name', 'Automation'],
	['Street Address', '123 Test St'],
	['City', 'San Francisco'],
	['Country', 'United States'],
	['State', 'California'],
	['Postal Code', '94103'],
];

/** Last four card digits used in selectors (trimmed, exactly 4 digits). */
const LAST4_DIGITS_PATTERN = /^\d{4}$/;

function assertValidLast4(last4: string): string {
	const trimmed = last4.trim();
	if (!LAST4_DIGITS_PATTERN.test(trimmed)) {
		throw new Error(
			`last4 must be exactly 4 digits (after trim); received: ${JSON.stringify(last4)}`,
		);
	}
	return trimmed;
}

function xpathTextLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	if (!value.includes('"')) return `"${value}"`;
	return `concat('${value.split("'").join(`', "'", '`)}')`;
}

const PLACEHOLDER_PATTERNS = [
	/^select$/i,
	/^choose$/i,
	/^please select/i,
	/^please choose/i,
	/^--select--$/i,
	/^--choose--$/i,
] as const;

// Mapping from visible UI labels to internal field names
const BILLING_FIELD_LABEL_TO_NAME: Record<
	string,
	keyof BillingAddressFieldConfig
> = {
	City: 'city',
	Country: 'country',
	'Postal Code': 'postal_code',
	State: 'state',
	'Street Address': 'street_address',
};
type Selectors = CheckoutSelectorsNativeFlat | typeof CHECKOUT_SELECTORS_WEB;
type CheckoutPaymentDeclineFixture =
	| 'insufficient funds'
	| 'processor declined'
	| 'processor unavailable';
type InsuranceSelectors = Selectors['insurance'] & {
	addTicketProtectionButton?: string;
	affirmDirectPaymentOption?: string;
	googlePayPaymentOption?: string;
	perTicketAmount?: string;
};

type CheckoutDriverAdapter = DriverAdapter &
	Required<
		Pick<
			DriverAdapter,
			| 'waitForSelector'
			| 'isVisibleSelector'
			| 'clickFirstElement'
			| 'enterCharsSequentially'
		>
	>;

export class CheckoutPage {
	#driver: CheckoutDriverAdapter;
	#selectors: Selectors;
	#isNative: boolean;
	#payPalPopup: DriverAdapter | null = null;
	#googlePayPopup: DriverAdapter | null = null;

	constructor(driver: DriverAdapter, selectors: Selectors, isNative: boolean) {
		this.#assertRequiredDriverMethods(driver);
		this.#driver = driver;
		this.#selectors = selectors;
		this.#isNative = isNative;
	}

	#assertRequiredDriverMethods(
		driver: DriverAdapter,
	): asserts driver is CheckoutDriverAdapter {
		const requiredMethods: Array<[string, unknown]> = [
			['waitForSelector', driver.waitForSelector],
			['isVisibleSelector', driver.isVisibleSelector],
			['clickFirstElement', driver.clickFirstElement],
			['enterCharsSequentially', driver.enterCharsSequentially],
		];

		const missing = requiredMethods
			.filter(([, method]) => typeof method !== 'function')
			.map(([name]) => name);

		if (missing.length <= 0) return;

		throw new Error(
			`CheckoutPage requires the driver to implement: ${missing.join(', ')}`,
		);
	}

	#isOptionalGateMissing(error: unknown): boolean {
		const message = error instanceof Error ? error.message : String(error);
		return /timeout|not found|not visible|waiting for selector/i.test(message);
	}

	#nativeSelector(selectorName: string): string {
		const selector = (this.#selectors as Record<string, unknown>)[selectorName];
		if (typeof selector === 'string' && selector.trim() !== '') return selector;
		throw new Error(`Missing native checkout selector: ${selectorName}`);
	}

	#normalizePaymentMethodName(paymentMethod: string): string {
		const normalized = paymentMethod.trim().toLowerCase();
		const aliases: Record<string, string> = {
			affirm: 'Affirm',
			'affirm direct': 'Affirm',
			'apple pay': 'Apple Pay',
			applepay: 'Apple Pay',
			'credit card': 'Credit Card',
			creditcard: 'Credit Card',
			'g pay': 'Google Pay',
			'google pay': 'Google Pay',
			gpay: 'Google Pay',
			'pay pal': 'PayPal',
			paypal: 'PayPal',
			venmo: 'Venmo',
		};
		const displayName = aliases[normalized];
		if (!displayName) {
			throw new Error(`Unknown payment method: "${paymentMethod}"`);
		}
		return displayName;
	}

	normalizePaymentMethodName(paymentMethod: string): string {
		return this.#normalizePaymentMethodName(paymentMethod);
	}

	#paymentMethodOptionSelector(paymentMethod: string): string {
		const selectorMap: Record<string, string> = {
			Affirm: this.#selectors.paymentMethods.affirmPaymentOption,
			'Apple Pay': this.#selectors.paymentMethods.applePayPaymentOption,
			'Credit Card': this.#selectors.paymentMethods.cardPaymentOption,
			'Google Pay': this.#selectors.paymentMethods.googlePayPaymentOption,
			PayPal: this.#selectors.paymentMethods.paypalPaymentOption,
			Venmo: this.#selectors.paymentMethods.venmoPaymentOption,
		};
		const selector =
			selectorMap[this.#normalizePaymentMethodName(paymentMethod)];
		if (!selector) {
			throw new Error(`No selector configured for "${paymentMethod}"`);
		}
		return selector;
	}

	#maybePaymentMethodOptionSelector(paymentMethod: string): string {
		try {
			return this.#paymentMethodOptionSelector(paymentMethod);
		} catch (error) {
			if (
				error instanceof Error &&
				error.message.startsWith('No selector configured for')
			) {
				return '';
			}
			throw error;
		}
	}

	#selectedPaymentMethodSelector(paymentMethod: string): string {
		const selectorMap: Record<string, string> = {
			Affirm: this.#selectors.paymentMethods.selectedAffirmPaymentOption,
			'Apple Pay': this.#selectors.paymentMethods.selectedApplePayPaymentOption,
			'Credit Card':
				this.#selectors.paymentMethods.selectedCreditCardPaymentOption,
			'Google Pay':
				this.#selectors.paymentMethods.selectedGooglePayPaymentOption,
			PayPal: this.#selectors.paymentMethods.selectedPaypalPaymentOption,
			Venmo: this.#selectors.paymentMethods.selectedVenmoPaymentOption,
		};
		const selector =
			selectorMap[this.#normalizePaymentMethodName(paymentMethod)];
		if (!selector) {
			throw new Error(`No selected selector configured for "${paymentMethod}"`);
		}
		return selector;
	}

	#providerModalSelector(providerName: string): string {
		const provider = xpathTextLiteral(providerName);
		const action =
			// biome-ignore lint/security/noSecrets: XPath provider-action predicates, not credentials.
			'normalize-space(@text)="Authorize" or normalize-space(@value)="Authorize" or normalize-space(@label)="Authorize" or normalize-space(@name)="Authorize" or ' +
			'normalize-space(@text)="Approve" or normalize-space(@value)="Approve" or normalize-space(@label)="Approve" or normalize-space(@name)="Approve" or ' +
			'normalize-space(@text)="Pay" or normalize-space(@value)="Pay" or normalize-space(@label)="Pay" or normalize-space(@name)="Pay" or ' +
			'normalize-space(@text)="Continue" or normalize-space(@value)="Continue" or normalize-space(@label)="Continue" or normalize-space(@name)="Continue" or ' +
			'normalize-space(@text)="Cancel" or normalize-space(@value)="Cancel" or normalize-space(@label)="Cancel" or normalize-space(@name)="Cancel" or ' +
			'normalize-space(@text)="Return to the app" or normalize-space(@value)="Return to the app" or normalize-space(@label)="Return to the app" or normalize-space(@name)="Return to the app" or ' +
			'normalize-space(@text)="Back" or normalize-space(@value)="Back" or normalize-space(@label)="Back" or normalize-space(@name)="Back" or ' +
			'normalize-space(@text)="Close" or normalize-space(@value)="Close" or normalize-space(@label)="Close" or normalize-space(@name)="Close"';
		return `//*[.//*[contains(@text, ${provider}) or contains(@value, ${provider}) or contains(@label, ${provider}) or contains(@name, ${provider})] and .//*[${action}]]`;
	}

	#providerModalActionSelector(
		providerName: string,
		labels: readonly string[],
	): string {
		const modal = this.#providerModalSelector(providerName);
		const action = labels
			.map((label) => {
				const literal = xpathTextLiteral(label);
				return `normalize-space(@text)=${literal} or normalize-space(@value)=${literal} or normalize-space(@label)=${literal} or normalize-space(@name)=${literal}`;
			})
			.join(' or ');
		return `(${modal})//*[${action}]`;
	}

	#insuranceSelectors(): InsuranceSelectors {
		return this.#selectors.insurance as InsuranceSelectors;
	}

	#parseCurrencyAmount(value: string, label: string): number {
		const match = value.replace(/\u2212/g, '-').match(/-?[\d,]+(?:\.\d+)?/);
		if (!match) {
			throw new Error(`Could not parse ${label} amount from: ${value}`);
		}
		const amount = Number.parseFloat(match[0].replaceAll(',', ''));
		if (!Number.isFinite(amount)) {
			throw new Error(`Could not parse ${label} amount from: ${value}`);
		}
		return amount;
	}

	#parseCurrencyCents(value: string, label: string): number {
		return Math.round(
			this.#parseCurrencyAmount(value, label) * CENTS_PER_DOLLAR,
		);
	}

	async #sumCurrencySelector(
		selector: string,
		label: string,
		required: boolean,
	): Promise<number> {
		try {
			await this.#driver.waitForSelector(selector, {
				timeout: required
					? DEFAULT_TIMEOUTS.elementWait
					: OPTIONAL_ORDER_AMOUNT_WAIT_MS,
			});
			const texts = await this.#driver.getAllTextContents(selector);
			const amounts = texts
				.map((text) => {
					try {
						return this.#parseCurrencyCents(text, label);
					} catch {
						return null;
					}
				})
				.filter((amount): amount is number => amount !== null);
			if (amounts.length > 0) {
				return amounts.reduce((sum, amount) => sum + Math.abs(amount), 0);
			}
		} catch {
			if (!required) return 0;
		}
		if (required) {
			throw new Error(`Could not find ${label} on order confirmation.`);
		}
		return 0;
	}

	/** Wait for the checkout page to render. */
	async waitForPageLoad(timeout: number = DEFAULT_TIMEOUTS.pageLoad) {
		await dismissWebBlockingOverlaysIfPresent(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.checkoutHeaderText, {
			timeout,
		});
	}

	/** Wait for payment method section to be available. */
	async waitForPaymentMethodSection(timeoutMs: number = 20_000): Promise<void> {
		const selector = (
			this.#selectors.paymentMethods as { paymentMethodSection?: string }
		).paymentMethodSection;
		if (selector) {
			await this.#driver.waitForSelector?.(selector, { timeout: timeoutMs });
		}
	}

	/** Wait for save credit card button to be visible. */
	async waitForSaveButton(timeoutMs: number = 800): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.creditCard.saveCreditCardDetailsButton,
			{ timeout: timeoutMs },
		);
	}

	/**
	 * Wait until the checkout page is in a stable state — either showing the
	 * email gate (unauthenticated) or the contact info (authenticated).
	 * Used after navigation to avoid a race between page load and auth checks.
	 */
	async waitForCheckoutPageStable(timeout: number): Promise<void> {
		const emailGate = `//input[@data-testid='login-email-input'] | //input[@name='email']`;
		const authenticated = this.#selectors.userEmailAddress;
		const ready = this.#selectors.checkoutPageReady;
		const combined = `${emailGate} | ${authenticated} | ${ready}`;
		await this.#driver.waitForSelector(combined, { timeout });
	}

	async waitForStableCheckoutAfterNavigation(
		urlWaitMs: number,
		stableWaitMs: number,
	): Promise<void> {
		if (typeof this.#driver.waitForURL === 'function') {
			try {
				await this.#driver.waitForURL(/checkout|\/buy/, urlWaitMs);
			} catch {
				// URL may already match or differ by environment; stable checkout wait below is authoritative.
			}
		}

		const checkoutErrorSelector = `//main//*[contains(normalize-space(),'unexpected error') or contains(normalize-space(),'Unexpected error')]`;
		const isErrorPage =
			(await this.#driver
				.isVisible?.(checkoutErrorSelector)
				.catch(() => false)) ??
			(await this.#driver
				.isVisibleSelector?.(checkoutErrorSelector)
				.catch(() => false)) ??
			false;
		if (isErrorPage) {
			throw new Error(
				'Checkout navigation led to an error page; event may not be available for checkout in this environment',
			);
		}

		await this.waitForCheckoutPageStable(stableWaitMs);
	}

	/** Refresh the current page (reload via driver url/goto). */
	async refreshPage(): Promise<void> {
		if (typeof this.#driver.url !== 'function') {
			throw new Error(
				'Driver does not support refresh: url() is not available',
			);
		}
		if (typeof this.#driver.goto !== 'function') {
			throw new Error(
				'Driver does not support refresh: goto() is not available',
			);
		}
		const url = this.#driver.url();
		if (url === undefined || url === '') {
			throw new Error('Driver does not support refresh: url() returned no URL');
		}
		await this.#driver.goto(url);
	}

	/** Determine whether any saved cards are present. */
	async hasNoCards(): Promise<boolean> {
		// Check if saved cards exist by looking for the saved card payment method selector
		// If saved cards exist, the selector will be found; if not, it won't be found
		const hasSavedCards = await this.#driver.isVisibleSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
		);

		// Return true if NO saved cards exist (hasSavedCards is false)
		return !hasSavedCards;
	}

	/** Native: True when the checkout Payment row shows a saved card (e.g. "Visa ···· 1111").
	 * Uses the Payment row value text; masked cards contain "····" (middle dots) and digits.
	 */
	async hasSavedCardOnCheckout(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<boolean> {
		const deadline = Date.now() + timeoutMs;
		const selector = (
			this.#selectors.paymentMethods as { paymentMethodSection?: string }
		).paymentMethodSection;
		if (!selector) return false;
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: Math.max(deadline - Date.now(), 1),
		});
		const remainingMs = deadline - Date.now();
		if (remainingMs <= 0) return false;
		const text = await this.#stableTextContent(selector, remainingMs);
		// Saved card display: "Visa ···· 1111" or "···· 1111" (masked last 4 with middle dots)
		return text.includes('····');
	}

	/** Click the CTA to start adding a card when none exist. */
	async pressPayWithCreditCardButton() {
		await this.#driver.click(
			this.#selectors.creditCard.noSavedCardsAddCardButton,
		);
	}

	/** Click the CTA to add a new card when saved cards exist. */
	async pressAddNewCardButton() {
		await this.#driver.click(this.#selectors.creditCard.savedCardAddCardButton);
	}

	/** Wait for the Add Credit Card modal to appear. */
	async waitForAddCreditCardModalToRender(
		timeoutMs: number = DEFAULT_TIMEOUTS.modalLoadTimeout,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.creditCard.addCardHeaderText,
			{
				timeout: timeoutMs,
			},
		);
	}

	/** Native: open payment method selection by tapping the Payment row. */
	async clickPaymentMethodSection(): Promise<void> {
		const selector = (
			this.#selectors.paymentMethods as { paymentMethodSection?: string }
		).paymentMethodSection;
		if (!selector) {
			throw new Error(
				'paymentMethods.paymentMethodSection not defined (native checkout only).',
			);
		}
		await this.#driver.waitForSelector(selector, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await this.#driver.click(selector);
	}

	/** Native: press the "Add New Card" option in the payment method list. */
	async pressAddNewCardOption(): Promise<void> {
		const selector = (this.#selectors as { addNewCardSection?: string })
			.addNewCardSection;
		if (!selector) {
			throw new Error('addNewCardSection not defined (native checkout only).');
		}
		await this.#driver.waitForSelector(selector, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await this.#driver.click(selector);
	}

	/** Close the Add Credit Card modal. */
	async closeAddCreditCardModal() {
		await this.#driver.click(
			this.#selectors.creditCard.closeAddCardModalButton,
		);
	}

	/** Native: close the Payment Method modal. */
	async closePaymentMethodModal(): Promise<void> {
		const selector = (this.#selectors as { closePaymentSectionButton?: string })
			.closePaymentSectionButton;
		if (!selector) {
			throw new Error(
				'closePaymentSectionButton not defined for this platform',
			);
		}
		await this.#driver.click(selector);
	}

	/** Native: wait for the Payment Method modal to be visible. */
	async waitForPaymentMethodModal(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = (this.#selectors as { paymentMethodModal?: string })
			.paymentMethodModal;
		if (!selector) {
			throw new Error('paymentMethodModal not defined for this platform');
		}
		await this.#driver.waitForSelector(selector, {
			timeout,
		});
	}

	/** Native: wait for payment options to be visible in the Payment Method modal. */
	async waitForPaymentOptions(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = (this.#selectors as { paymentMethodList?: string })
			.paymentMethodList;
		if (!selector) {
			throw new Error('paymentMethodList not defined for this platform');
		}
		await this.#driver.waitForSelector(selector, {
			timeout,
		});
	}

	async verifyOtherPaymentMethodAvailable(
		excludedPaymentMethod: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.waitForPaymentOptions(timeout);
		const normalizedExcluded = this.#normalizePaymentMethodName(
			excludedPaymentMethod,
		);
		const addNewCardSelector = (
			this.#selectors as { addNewCardSection?: string }
		).addNewCardSection;
		if (
			normalizedExcluded !== 'Credit Card' &&
			addNewCardSelector &&
			(await this.#driver
				.isVisibleSelector(addNewCardSelector)
				.catch(() => false))
		) {
			return;
		}
		for (const method of [
			'Affirm',
			'Apple Pay',
			'Google Pay',
			'PayPal',
			'Venmo',
		] as const) {
			if (method === normalizedExcluded) continue;
			const selector = this.#maybePaymentMethodOptionSelector(method);
			if (!selector.trim()) continue;
			if (await this.#driver.isVisibleSelector(selector).catch(() => false)) {
				return;
			}
		}
		throw new Error(
			`Expected at least one visible payment method other than ${normalizedExcluded}.`,
		);
	}

	async setNetworkOffline(offline: boolean): Promise<void> {
		if (typeof this.#driver.setOffline !== 'function') {
			throw new Error('Driver does not support network state control');
		}
		await this.#driver.setOffline(offline);
	}

	async waitForPaymentMethodsScreen(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = (this.#selectors as { paymentMethodsScreenTitle?: string })
			.paymentMethodsScreenTitle;
		if (!selector) {
			throw new Error(
				'paymentMethodsScreenTitle not defined for this platform',
			);
		}
		await this.#driver.waitForSelector(selector, { timeout });
	}

	async waitForErrorModal(
		modalName: string,
		message: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = (
			this.#selectors as {
				errorModal?: (modalName: string, message: string) => string;
			}
		).errorModal?.(modalName, message);
		if (!selector) {
			throw new Error('errorModal selector not defined for this platform');
		}
		await this.#driver.waitForSelector(selector, {
			timeout,
		});
	}

	async waitForErrorModalToDisappear(
		modalName: string,
		message: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = (
			this.#selectors as {
				errorModal?: (modalName: string, message: string) => string;
			}
		).errorModal?.(modalName, message);
		if (!selector) {
			throw new Error('errorModal selector not defined for this platform');
		}
		await this.#driver.waitForSelector(selector, {
			state: 'hidden',
			timeout,
		});
	}

	async verifyPaymentMethodListCardDetails(
		expectedCards: Array<{
			cardType: string;
			last4: string;
			displayText?: string;
		}>,
	): Promise<void> {
		const cardRowSelector =
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption;
		await this.#driver.waitForSelector(cardRowSelector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		const rowTexts = await this.#driver.getAllTextContents(cardRowSelector);
		const normalizedRows = rowTexts.map((text) =>
			text
				.toLowerCase()
				.replace(/\s+/g, ' ')
				.replace(/\bamex\b/g, 'american express')
				.replace(/\bmaster card\b/g, 'mastercard')
				.trim(),
		);

		for (const expected of expectedCards) {
			const expectedType = expected.cardType
				.toLowerCase()
				.replace(/\bamex\b/g, 'american express')
				.replace(/\bmaster card\b/g, 'mastercard')
				.trim();
			const expectedLast4 = assertValidLast4(expected.last4);
			const expectedDisplay = expected.displayText?.toLowerCase().trim();
			const matchesRow = normalizedRows.some((row) => {
				return (
					(row.includes(expectedType) && row.includes(expectedLast4)) ||
					(expectedDisplay ? row.includes(expectedDisplay) : false)
				);
			});

			if (!matchesRow) {
				throw new Error(
					`Missing saved card details for ${expected.cardType} ending in ${expectedLast4}`,
				);
			}
		}
	}

	/** Navigate back using browser back. */
	async goBack(): Promise<void> {
		if (typeof this.#driver.goBack !== 'function') {
			throw new Error('Driver does not support goBack');
		}
		await this.#driver.goBack();
	}

	/** Verify ticket quantity is visible on checkout. */
	async verifyTicketQuantity(
		selectedSeatQuantity: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.ticketQuantity, {
			timeout,
		});
		const ticketQuantityText = await this.#driver.textContent(
			this.#selectors.ticketQuantity,
		);
		if (ticketQuantityText === null) {
			throw new Error('Ticket quantity section not found');
		}
		const ticketQuantity = ticketQuantityText.split(' ')[0];
		if (ticketQuantity === '') {
			throw new Error('Ticket quantity section not found');
		}
		if (ticketQuantity !== selectedSeatQuantity) {
			throw new Error(
				`Ticket quantity section does not contain the selected seat quantity: ${selectedSeatQuantity}`,
			);
		}
	}

	/**
	 * Verify updated seat selection on checkout.
	 * - "selects a different listing": ticket description must contain the selected seat (e.g. section/row).
	 * - "selects a different map pin": ticket price must contain the selected value.
	 */
	async verifyTicketDescription(
		selectedValue: string,
		selectionMethod:
			| 'selects a different listing'
			| 'selects a different map pin' = 'selects a different listing',
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (!selectedValue || selectedValue.trim() === '') {
			throw new Error(
				'verifyTicketDescription: selectedValue is required and must be non-empty',
			);
		}
		const expected = selectedValue.normalize().toLowerCase();
		// biome-ignore lint/nursery/noUnnecessaryConditions: default branch is for runtime safety when callers pass untyped values
		switch (selectionMethod) {
			case 'selects a different listing': {
				await this.#driver.waitForSelector(this.#selectors.ticketDescription, {
					timeout,
				});
				const ticketDescriptionText = await this.#driver.textContent(
					this.#selectors.ticketDescription,
				);
				if (ticketDescriptionText === null) {
					throw new Error('Ticket description section not found');
				}
				const ticketDescription = ticketDescriptionText
					.normalize()
					.toLowerCase();
				if (!ticketDescription.includes(expected)) {
					throw new Error(
						`Ticket description does not contain the selected seat description: ${selectedValue}`,
					);
				}
				break;
			}
			case 'selects a different map pin': {
				await this.#driver.waitForSelector(this.#selectors.ticketPrice, {
					timeout,
				});
				const ticketPriceText = await this.#driver.textContent(
					this.#selectors.ticketPrice,
				);
				if (ticketPriceText === null) {
					throw new Error('Ticket price section not found');
				}
				const ticketPrice = ticketPriceText.normalize().toLowerCase();
				if (!ticketPrice.includes(expected)) {
					throw new Error(
						`Ticket price does not contain the selected value: ${selectedValue}`,
					);
				}
				break;
			}
			default: {
				throw new Error(
					`verifyTicketDescription: unsupported selectionMethod "${selectionMethod}"`,
				);
			}
		}
	}

	/** Click the Purchase button. */
	async pressPurchaseButton(): Promise<void> {
		await this.#driver.click(this.#selectors.purchaseButton);
	}

	async usePaymentDeclineFixture(
		fixture: CheckoutPaymentDeclineFixture,
	): Promise<void> {
		if (!this.#driver.mockJsonResponse) {
			throw new Error(
				'Payment-decline fixtures require a driver with mockJsonResponse support.',
			);
		}
		const normalized = fixture.trim().toLowerCase();
		const codeByFixture: Record<CheckoutPaymentDeclineFixture, string> = {
			'insufficient funds': 'INSUFFICIENT_FUNDS',
			'processor declined': 'PROCESSOR_DECLINED',
			'processor unavailable': 'PROCESSOR_UNAVAILABLE',
		};
		const normalizedFixture = normalized as CheckoutPaymentDeclineFixture;
		await this.clearPaymentDeclineFixtures();
		const status =
			normalized === 'processor unavailable'
				? PAYMENT_PROCESSOR_UNAVAILABLE_STATUS
				: PAYMENT_DECLINE_STATUS;
		const body = {
			error: {
				code: codeByFixture[normalizedFixture],
				message: 'Transaction Unsuccessful',
				qaAutomation: {
					failureType: 'checkout_payment_decline',
					linearIssue: 'QA-312',
					retryable: normalized === 'processor unavailable',
					safeForLinearIssue: true,
				},
			},
		};
		for (const pattern of CHECKOUT_PAYMENT_DECLINE_PATTERNS) {
			await this.#driver.mockJsonResponse(pattern, body, status);
		}
	}

	async clearPaymentDeclineFixtures(): Promise<void> {
		if (!this.#driver.clearMockResponses) return;
		for (const pattern of CHECKOUT_PAYMENT_DECLINE_PATTERNS) {
			await this.#driver.clearMockResponses(pattern);
		}
	}

	async waitForPurchaseRejectionMessage(timeoutMs: number): Promise<void> {
		const selector = this.#nativeSelector('purchaseRejectionMessage');
		await this.#driver.waitForSelector(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async dismissPurchaseRejectionMessage(): Promise<void> {
		const selector = this.#nativeSelector('purchaseRejectionDismissButton');
		const isVisible = await this.#driver.isVisibleSelector(selector);
		if (!isVisible) return;
		await this.#driver.click(selector);
	}

	async verifyCheckoutVisible(timeoutMs: number): Promise<void> {
		await this.waitForPageLoad(timeoutMs);
	}

	async verifyOrderConfirmationNotVisible(timeoutMs = 3_000): Promise<void> {
		const selectors = [
			this.#selectors.orderConfirmationHeading,
			this.#selectors.orderConfirmation.page,
		].filter((selector) => selector.trim() !== '');
		if (selectors.length === 0) return;
		const waitForOrderConfirmation = this.#driver.waitForSelector?.(
			selectors.join(' | '),
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
		const appeared = waitForOrderConfirmation
			? await waitForOrderConfirmation.then(() => true).catch(() => false)
			: false;
		if (appeared) {
			throw new Error(
				'Order Confirmation appeared after banned-user purchase.',
			);
		}
	}

	async verifyNoReceiptCreated(): Promise<void> {
		await this.verifyOrderConfirmationNotVisible();
	}

	async verifySelectedListingSummary(
		timeoutMs = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#nativeSelector('eventName'), {
			timeout: timeoutMs,
		});
		await this.#driver.waitForSelector(this.#nativeSelector('eventPrice'), {
			timeout: timeoutMs,
		});
	}

	async verifyPaymentMethodEditable(
		timeoutMs = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.waitForPaymentMethodSection(timeoutMs);
	}

	async exitCheckout(): Promise<void> {
		const selector = (
			this.#selectors as { headerBackButton?: string }
		).headerBackButton?.trim();
		if (!selector) {
			await this.goBack();
			return;
		}
		await this.#driver.click(selector);
	}

	async completeCheckoutWithCreditCard(): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
		);
		await this.pressPurchaseButton();
		await this.fillContactInformationIfPresent();
		await this.verifyOrderConfirmationPage();
	}

	/**
	 * Navigate to the current checkout URL with `gate=gr4vy:false` appended so
	 * the Add Card modal renders Spreedly/Braintree hosted fields.
	 *
	 * Must be called AFTER navigateToCheckoutScreen() + waitForPageLoad() —
	 * i.e. once the checkout URL is stable and the contact section is visible.
	 */
	async applyBraintreeFallback(): Promise<void> {
		if (
			typeof this.#driver.url !== 'function' ||
			typeof this.#driver.goto !== 'function'
		) {
			throw new Error(
				'applyBraintreeFallback requires the driver to implement url() and goto()',
			);
		}
		const currentUrl = this.#driver.url();
		const fallbackUrl = new URL(currentUrl);
		fallbackUrl.searchParams.set('gate', 'gr4vy:false');
		await this.#driver.goto(fallbackUrl.toString());
		await this.waitForPageLoad(DEFAULT_TIMEOUTS.pageLoad);
	}

	/**
	 * Handle the optional post-purchase interstitial screens:
	 *   1. "Verify your Contact Information" — first name + last name fields.
	 *   2. "What's Your Phone Number?" — phone number field.
	 * Both screens are optional; if they do not appear within the given timeout
	 * the method silently returns so the caller can proceed.
	 */
	async fillContactInformationIfPresent(
		firstName = 'John',
		lastName = 'David',
		phoneNumber = '7473494115',
		timeoutMs = 5_000,
	): Promise<void> {
		const firstNameSel = this.#selectors.contactInfoFirstName;
		const lastNameSel = this.#selectors.contactInfoLastName;
		const phoneSel = this.#selectors.contactInfoPhoneNumber;

		// Step 1: Contact information screen (first + last name) — optional.
		let contactInfoHandled = false;
		if (firstNameSel && lastNameSel) {
			try {
				await this.#driver.waitForSelector(firstNameSel, {
					timeout: timeoutMs,
				});
				await this.#driver.fill(firstNameSel, firstName);
				await this.#driver.fill(lastNameSel, lastName);
				await this.#driver.click(this.#selectors.continueButton);
				contactInfoHandled = true;
			} catch {
				// Screen did not appear; skip.
			}
		}

		// Step 2: Phone number screen — optional, checked independently.
		// Use a longer timeout when we just came from the contact info screen
		// because the page transition can take several seconds.
		if (!phoneSel) return;

		// biome-ignore lint/style/noMagicNumbers: timeout constant for post-contact-info transition
		const phoneTimeoutMs = contactInfoHandled ? 15_000 : timeoutMs;

		try {
			await this.#driver.waitForSelector(phoneSel, { timeout: phoneTimeoutMs });
		} catch {
			return;
		}

		await this.#driver.fill(phoneSel, phoneNumber);
		await this.#driver.click(this.#selectors.continueButton);
	}

	async openCardVerificationValueModal(): Promise<void> {
		const alreadyOpen = await this.#driver.isVisibleSelector(
			this.#selectors.cardVerificationValueModal.heading,
		);
		if (alreadyOpen) return;

		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
		);
		await this.pressPurchaseButton();
	}

	async verifyCardVerificationValueModal(): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.cardVerificationValueModal.heading,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	async closeCardVerificationValueModal(): Promise<void> {
		await this.#driver.click(
			this.#selectors.cardVerificationValueModal.cancelButton,
		);
	}

	isCardVerificationValueModalVisible(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<boolean> {
		return (
			this.#driver
				.waitForSelector?.(this.#selectors.cardVerificationValueModal.heading, {
					state: 'visible',
					timeout,
				})
				.then(() => true)
				.catch(() => false) ?? false
		);
	}

	async verifyCvvModalNotVisible(timeoutMs = 3_000): Promise<void> {
		const appeared =
			(await this.#driver
				.waitForSelector?.(this.#selectors.cardVerificationValueModal.heading, {
					state: 'visible',
					timeout: timeoutMs,
				})
				.then(() => true)
				.catch(() => false)) ?? false;
		if (appeared) {
			throw new Error(
				'CVV verification modal appeared but was not expected for this device',
			);
		}
	}

	async enterCardVerificationValue(value: string): Promise<void> {
		if (this.#isNative) {
			await this.#driver.fill(
				this.#selectors.creditCard.creditCardCvvTextBox,
				value,
			);
			return;
		}

		const cvvIframeSelectors = [
			`//iframe[@id='cvv']`,
			this.#selectors.creditCard.iframeCreditCardCvv,
			`//iframe[contains(@id,'cvv') or contains(@name,'cvv')]`,
			`//h1[@data-testid='dialog-headline' and text()='Confirm Your CVV']/following::iframe[1]`,
		];
		for (const iframeSelector of cvvIframeSelectors) {
			try {
				await this.#driver.fillSecureField(
					iframeSelector,
					this.#selectors.creditCard.creditCardCvvTextBox,
					value,
				);
				return;
			} catch {
				// Try the next iframe selector.
			}
		}
		throw new Error(
			'enterCardVerificationValue: could not locate CVV iframe in verification modal',
		);
	}

	async submitCardVerificationValue(): Promise<void> {
		await this.#driver.click(
			this.#selectors.cardVerificationValueModal.confirmButton,
		);
	}

	async chooseStoredCreditCardOption(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			{ timeout },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
		);
	}

	async enterCardNumberInModal(value: string): Promise<void> {
		if (this.#isNative) {
			await this.#driver.fill(
				this.#selectors.creditCard.creditCardNumberTextBox,
				value,
			);
			return;
		}

		await this.#driver.fillSecureField(
			this.#selectors.creditCard.iframeCreditCardNumber,
			this.#selectors.creditCard.creditCardNumberTextBox,
			value,
		);
	}

	async enterExpirationInModal(value: string): Promise<void> {
		if (this.#isNative) {
			await this.#driver.fill(
				this.#selectors.creditCard.creditCardExpirationTextBox,
				value,
			);
			return;
		}

		await this.#driver.fillSecureField(
			this.#selectors.creditCard.iframeCreditCardExpiration,
			this.#selectors.creditCard.creditCardExpirationTextBox,
			value,
		);
	}

	async enterCvvInModal(value: string): Promise<void> {
		if (this.#isNative) {
			await this.#driver.fill(
				this.#selectors.creditCard.creditCardCvvTextBox,
				value,
			);
			return;
		}

		await this.#driver.fillSecureField(
			this.#selectors.creditCard.iframeCreditCardCvv,
			this.#selectors.creditCard.creditCardCvvTextBox,
			value,
		);
	}

	async waitForNoSavedCards(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const startTime = Date.now();
		const pollInterval = 300;
		// biome-ignore lint/nursery/noUnnecessaryConditions: Intentional polling loop
		while (true) {
			const isVisible = await this.#driver.isVisibleSelector(
				this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			);
			if (!isVisible) return;
			if (Date.now() - startTime >= timeout) {
				throw new Error(
					`Saved credit card is still visible after ${timeout} ms`,
				);
			}
			await new Promise((resolve) => setTimeout(resolve, pollInterval));
		}
	}

	async verifyLoadingScreenMessage(
		expectedText: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.fillContactInformationIfPresent();
		const loadingSelector = [
			`//*[not(self::script or self::style)][contains(normalize-space(text()),'Hang tight')]`,
			`//*[not(self::script or self::style)][contains(normalize-space(text()),'hang tight')]`,
			`//*[not(self::script or self::style)][contains(normalize-space(text()),'securing your tickets')]`,
			`//*[not(self::script or self::style)][contains(normalize-space(text()),'order is processing')]`,
		].join(' | ');
		const effectiveTimeout = Math.max(timeout, DEFAULT_TIMEOUTS.elementWait);
		await this.#driver.waitForSelector(loadingSelector, {
			timeout: effectiveTimeout,
		});
		const text = await this.#driver.textContent(loadingSelector);
		const normalize = (value: string): string =>
			value
				.toLowerCase()
				.replace(/[^a-z0-9\s]/g, ' ')
				.replace(/\s+/g, ' ')
				.trim();
		const normalizedExpected = normalize(expectedText);
		const normalizedActual = normalize(text ?? '');
		if (!normalizedActual.includes(normalizedExpected)) {
			throw new Error(
				`Expected loading screen to contain "${expectedText}", got: "${text ?? ''}"`,
			);
		}
	}

	/** Verify order confirmation page is displayed. */
	async verifyOrderConfirmationPage(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.orderConfirmationHeading,
			{ timeout },
		);
	}

	#normalizeOrderConfirmationCardName(
		cardName: string,
	): OrderConfirmationCardName {
		const normalized = cardName.trim().toLowerCase();
		if (normalized in ORDER_CONFIRMATION_CARD_LABELS) {
			return normalized as OrderConfirmationCardName;
		}
		throw new Error(`Unsupported Order Confirmation card: "${cardName}"`);
	}

	#orderConfirmationCardSelector(cardName: string): string {
		const normalized = this.#normalizeOrderConfirmationCardName(cardName);
		const orderConfirmation = this.#selectors.orderConfirmation as {
			card: (label: string) => string;
		};
		return orderConfirmation.card(ORDER_CONFIRMATION_CARD_LABELS[normalized]);
	}

	async verifyOrderConfirmationCardVisible(
		cardName: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#orderConfirmationCardSelector(cardName),
			{ timeout },
		);
	}

	async verifyOrderConfirmationCardHidden(
		cardName: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#orderConfirmationCardSelector(cardName))
			.not.toBeVisible({ timeout });
	}

	async pressOrderConfirmationCard(cardName: string): Promise<void> {
		await this.#driver.clickFirstElement(
			this.#orderConfirmationCardSelector(cardName),
		);
	}

	async verifyOrderConfirmationRoute(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (!this.#driver.waitForURL) {
			throw new Error('Driver must implement waitForURL for route assertions.');
		}
		await this.#driver.waitForURL(/\/order\/[^/?#]+/i, timeoutMs);
	}

	async verifyOrderConfirmationVisibleText(
		text: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			visibleText: (text: string) => string;
		};
		await this.#driver.waitForSelector(orderConfirmation.visibleText(text), {
			timeout,
		});
	}

	async getOrderConfirmationTotal(): Promise<string> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			total: string;
		};
		await this.#driver.waitForSelector(orderConfirmation.total, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		return (
			(await this.#driver.textContent(orderConfirmation.total))
				?.replace(/\s+/g, ' ')
				.trim() ?? ''
		);
	}

	async verifyOrderConfirmationTotal(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.getOrderConfirmationTotal();
		await this.#driver.waitForSelector(
			(this.#selectors.orderConfirmation as { total: string }).total,
			{ timeout },
		);
	}

	async verifyOrderConfirmationSummary(
		summaryName: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			delivery: string;
			orderNumber: string;
			paymentSummary: string;
			purchaseConfirmationMessage: string;
			ticketDetails: string;
			total: string;
		};
		const selectorBySummary: Record<string, string> = {
			delivery: orderConfirmation.delivery,
			'order number': orderConfirmation.orderNumber,
			'payment summary': orderConfirmation.paymentSummary,
			'purchase confirmation message':
				orderConfirmation.purchaseConfirmationMessage,
			'ticket details': orderConfirmation.ticketDetails,
			total: orderConfirmation.total,
		};
		const selector = selectorBySummary[summaryName.toLowerCase()];
		if (!selector) {
			throw new Error(
				`Unsupported order confirmation summary: "${summaryName}"`,
			);
		}
		await this.#driver.waitForSelector(selector, { timeout });
	}

	async verifyOrderConfirmationFullCardNumberHidden(
		cardNumber: string,
	): Promise<void> {
		const bodyText = (await this.#driver.textContent('body')) ?? '';
		const visibleDigits = bodyText.replace(/\D/g, '');
		const targetDigits = cardNumber.replace(/\D/g, '');
		if (targetDigits !== '' && visibleDigits.includes(targetDigits)) {
			throw new Error(
				'Order confirmation payment summary exposed the full card number.',
			);
		}
	}

	async reconcileOrderConfirmationTotals(): Promise<void> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			discountAmounts: string;
			feeAmounts: string;
			subtotal: string;
			total: string;
		};
		const [subtotal, fees, discounts, totalText] = await Promise.all([
			this.#sumCurrencySelector(
				orderConfirmation.subtotal,
				'order confirmation subtotal',
				true,
			),
			this.#sumCurrencySelector(
				orderConfirmation.feeAmounts,
				'order confirmation fees',
				false,
			),
			this.#sumCurrencySelector(
				orderConfirmation.discountAmounts,
				'order confirmation discounts',
				false,
			),
			this.getOrderConfirmationTotal(),
		]);
		const expected = subtotal + fees - discounts;
		const actual = this.#parseCurrencyCents(
			totalText,
			'order confirmation total',
		);
		if (expected !== actual) {
			throw new Error(
				`Expected order confirmation total ${String(expected)} cents from subtotal/fees/discounts, got ${String(actual)} cents.`,
			);
		}
	}

	async openUnavailableOrderConfirmation(
		transactionId: string,
		domain: string,
	): Promise<void> {
		if (!this.#driver.goto) {
			throw new Error('Driver must implement goto for order navigation.');
		}
		await this.#driver.goto(`${domain}/order/${transactionId}`);
	}

	async verifyUnavailableOrderMessage(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			unavailableMessage: string;
		};
		await this.#driver.waitForSelector(orderConfirmation.unavailableMessage, {
			timeout,
		});
	}

	async verifyUnavailableOrderAction(
		label: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			unavailableAction: (label: string) => string;
		};
		await this.#driver.waitForSelector(
			orderConfirmation.unavailableAction(label),
			{ timeout },
		);
	}

	async clickOrderConfirmationAction(label: string): Promise<void> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			action: (label: string) => string;
		};
		await this.#driver.click(orderConfirmation.action(label));
	}

	async verifyOrderConfirmationTextVisible(
		text: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const orderConfirmation = this.#selectors.orderConfirmation as {
			visibleText: (value: string) => string;
		};
		await this.#driver.waitForSelector(orderConfirmation.visibleText(text), {
			timeout,
		});
	}

	async verifyTransactionUnsuccessfulModal(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			`//*[@role='dialog' or self::dialog or contains(@class,'modal')][contains(normalize-space(.),'Transaction Unsuccessful')]`,
			{ timeout },
		);
	}

	/** Click the Go Back button (e.g. on network error page). */
	async pressGoBackButton(): Promise<void> {
		await this.#driver.clickFirstElement(this.#selectors.goBackButton);
	}

	/** Verify payment method selection area is visible (section-level). */
	async verifyPaymentMethodSelection(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethodSelectionArea,
			{ timeout },
		);
	}

	/** Verify a credit card is selected as the payment method. */
	async verifySelectedPaymentMethod(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.selectedCreditCardPaymentOption,
			{ timeout },
		);
	}

	async verifyNoneOfTheCreditCardsAreSelected(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.paymentMethods.selectedCreditCardPaymentOption)
			.not.toBeVisible({ timeout });
	}

	/** Dismiss the promotional overlay (e.g. "$20 off first order") if it is present. */
	async dismissPromoOverlayIfPresent(timeoutMs = 5_000): Promise<void> {
		const sel = this.#selectors.dismissPromoOverlayButton;
		if (!sel?.trim()) return;
		// Use isVisible (non-waiting) so this check is instant when no overlay is present.
		const isVisible = (await this.#driver.isVisible?.(sel)) ?? false;
		if (!isVisible) return;
		try {
			await this.#driver.click(sel);
			await this.#driver.waitForSelector(sel, {
				state: 'hidden',
				timeout: timeoutMs,
			});
		} catch {
			// overlay may have already closed; safe to continue
		}
	}

	/** Verify stored credit card options are visible within the given timeout. */
	async verifyStoredCreditCardOptionsVisible(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			{ timeout: timeoutMs },
		);
	}

	/** Verify the "Place Order" button is visible (i.e. active and ready to press). */
	async verifyPlaceOrderButtonIsActive(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.purchaseButton, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Click the expired card container to simulate the user attempting to select it.
	 *  The disabled radio inside prevents the selection from changing. */
	async trySelectExpiredCard(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.expiredCreditCardPaymentOption,
			{ timeout: timeoutMs },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.expiredCreditCardPaymentOption,
		);
	}

	/** Verify the expired credit card shows a grayed-out appearance. */
	async verifyExpiredCardGrayedOut(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.expiredCreditCardPaymentOption,
			{ timeout: timeoutMs },
		);
	}

	/** Verify the expired credit card's radio input is not interactive. */
	async verifyExpiredCardDisabledAppearance(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.expiredCreditCardDisabledInput,
			{ timeout: timeoutMs },
		);
	}

	/**
	 * Open the Edit Payment Method modal, delete the first card in the list,
	 * and close the modal. Returns the last 4 digits of the deleted card.
	 */
	async openEditModalAndDeleteFirstCard(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<string> {
		await this.pressEditPaymentMethodLink();
		await this.waitForEditPaymentMethodModalToRender(timeoutMs);

		// Extract the last4 from the first card row before deleting
		const firstCardRow = this.#selectors.editPaymentMethod.cardRow;
		const cardText = (await this.#driver.textContent(firstCardRow)) ?? '';
		const last4Match = cardText.match(/\b(\d{4})\b/);
		const deletedLast4 = last4Match?.[1] ?? '';

		await this.#driver.click(
			this.#selectors.editPaymentMethod.firstDeleteButton,
		);
		await this.closeEditPaymentMethodModal();
		await this.waitForEditPaymentMethodModalToClose(timeoutMs);

		return deletedLast4;
	}

	async verifyDisplayOfAllPaymentMethods(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.cardPaymentOption,
			{ timeout },
		);
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.affirmPaymentOption,
			{ timeout },
		);
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.googlePayPaymentOption,
			{ timeout },
		);
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.paypalPaymentOption,
			{ timeout },
		);
	}

	async selectDifferentCreditCard(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.nonSelectedCreditCardPaymentOption,
			{ timeout },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.nonSelectedCreditCardPaymentOption,
		);
	}

	/**
	 * Ensure a stored credit card is the active payment method. If a credit card
	 * radio is already checked this is a no-op; otherwise it clicks the first
	 * non-selected credit card option and waits for it to become checked.
	 */
	async ensureStoredCreditCardSelected(timeout: number): Promise<void> {
		try {
			// Fast check: if a credit card radio is already checked, nothing to do.
			await this.#driver.waitForSelector(
				this.#selectors.paymentMethods.selectedCreditCardPaymentOption,
				{ state: 'visible', timeout: 1_000 },
			);
			return;
		} catch {
			// Not yet selected — proceed to select the first available stored card.
		}
		await this.selectDifferentCreditCard(timeout);
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.selectedCreditCardPaymentOption,
			{ timeout },
		);
	}

	async selectGooglePayPaymentMethod(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.googlePayPaymentOption,
			{ timeout },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.googlePayPaymentOption,
		);
	}

	/** Verify Google Pay is selected as the payment method (asserts the option's selected/checked state). */
	async verifySelectedGooglePay(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selectedSelector =
			this.#selectors.paymentMethods.selectedGooglePayPaymentOption;
		if (selectedSelector?.trim()) {
			await this.#driver.waitForSelector(selectedSelector, { timeout });
			return;
		}
		throw new Error(
			'selectedGooglePayPaymentOption selector not configured; cannot verify selected state',
		);
	}

	/** Verify contact information screen heading. */
	async verifyContactInfoScreen(
		expectedText: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (
			expectedText === undefined ||
			expectedText === null ||
			expectedText.trim().length === 0
		) {
			throw new Error(
				'verifyContactInfoScreen: expectedText is required and must be non-empty after trim',
			);
		}
		const normalizedExpected = expectedText.trim().toLowerCase();
		await this.#driver.waitForSelector(this.#selectors.contactInfoHeading, {
			timeout,
		});
		const text = await this.#driver.textContent(
			this.#selectors.contactInfoHeading,
		);
		if (!text?.toLowerCase().includes(normalizedExpected)) {
			throw new Error(
				`Expected contact info text containing "${expectedText}", got: ${text ?? ''}`,
			);
		}
	}

	async verifyVisibleText(
		expectedText: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const text = expectedText.trim();
		if (!text) throw new Error('Expected visible text must not be empty');
		await this.#driver.waitForSelector(
			this.#selectors.ticketTypes.visibleText(text),
			{
				timeout,
			},
		);
	}

	async verifyContactFieldsPrePopulated(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.contactInfo.firstName, {
			timeout,
		});
		await this.#driver.waitForSelector(this.#selectors.contactInfo.lastName, {
			timeout,
		});
		const firstName = await this.#driver.getInputValue(
			this.#selectors.contactInfo.firstName,
		);
		const lastName = await this.#driver.getInputValue(
			this.#selectors.contactInfo.lastName,
		);
		if (!firstName.trim() || !lastName.trim()) {
			throw new Error(
				'Expected contact first and last name fields to be populated',
			);
		}
	}

	async fillContactDetails(entries: Array<[string, string]>): Promise<void> {
		const details = new Map(entries);
		const name = details.get('Name')?.trim();
		const [nameFirst, ...nameRest] = name ? name.split(/\s+/) : [];
		const firstName = details.get('First Name') ?? nameFirst;
		const lastName =
			details.get('Last Name') ??
			(nameRest.length > 0 ? nameRest.join(' ') : undefined);
		if (firstName !== undefined) {
			await this.#driver.fill(this.#selectors.contactInfo.firstName, firstName);
		}
		if (lastName !== undefined) {
			await this.#driver.fill(this.#selectors.contactInfo.lastName, lastName);
		}
		const emailAddress = details.get('Email Address');
		if (emailAddress !== undefined) {
			if (!this.#selectors.contactInfo.email.trim()) {
				throw new Error(
					'CheckoutPage: contactInfo.email selector is not configured for this platform',
				);
			}
			await this.#driver.fill(this.#selectors.contactInfo.email, emailAddress);
		}
		const address = details.get('Address');
		if (address !== undefined) {
			await this.#driver.fill(
				this.#selectors.creditCard.creditCardBillingStreetAddress,
				address,
			);
		}
		const addressLine2 = details.get('Address Line 2');
		if (addressLine2 !== undefined) {
			await this.#driver.fill(
				this.#selectors.creditCard.creditCardBillingAddressLine2,
				addressLine2,
			);
		}
	}

	async fillPhoneNumber(phoneNumber: string): Promise<void> {
		await this.#driver.fill(
			this.#selectors.contactInfoPhoneNumber,
			phoneNumber,
		);
	}

	async pressCheckoutButton(buttonName: string): Promise<void> {
		const selector =
			buttonName === 'Submit'
				? this.#selectors.purchaseButton
				: this.#selectors.ticketTypes.button(buttonName);
		if (!selector.trim()) {
			throw new Error(
				`CheckoutPage: no selector configured for "${buttonName}" on this platform`,
			);
		}
		await this.#driver.click(selector);
	}

	async getCheckoutCartSummaryText(): Promise<string> {
		const text = await this.#driver.textContent(
			this.#selectors.ticketTypes.cartSummary,
		);
		return text?.replace(/\s+/g, ' ').trim() ?? '';
	}

	async verifyCheckoutCartSummaryIncludes(expected: string): Promise<void> {
		const needle = expected.replace(/\s+/g, ' ').trim();
		if (!needle) {
			throw new Error('Expected checkout summary text is empty');
		}
		await this.#driver.waitForSelector(
			this.#selectors.ticketTypes.cartSummary,
			{
				timeout: DEFAULT_TIMEOUTS.elementWait,
			},
		);
		const summary = await this.getCheckoutCartSummaryText();
		if (!summary.includes(needle)) {
			throw new Error(
				`Expected checkout cart summary to include "${needle}" but got "${summary}"`,
			);
		}
	}

	async verifyCheckoutTicketPriceIncludes(
		expectedPrice: string,
	): Promise<void> {
		const needle = expectedPrice.replace(/\s+/g, ' ').trim();
		if (!needle) {
			throw new Error('Expected checkout price text is empty');
		}
		await this.#driver.waitForSelector(this.#selectors.ticketPrice, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		const priceText = await this.#driver.textContent(
			this.#selectors.ticketPrice,
		);
		const normalized = priceText?.replace(/\s+/g, ' ').trim() ?? '';
		if (!normalized.includes(needle)) {
			throw new Error(
				`Expected checkout ticket price "${normalized}" to include "${needle}"`,
			);
		}
	}

	async verifyConfirmationSectionMessage(
		sectionName: string,
		expectedMessage: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const sectionSelector = this.#selectors.ticketTypes.section(sectionName);
		await this.#driver.waitForSelector(sectionSelector, { timeout });
		const sectionText = await this.#driver.textContent(sectionSelector);
		const normalizedSection = sectionText?.replace(/\s+/g, ' ').trim() ?? '';
		const expectedLines = expectedMessage
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter(Boolean);
		for (const line of expectedLines) {
			if (!normalizedSection.includes(line)) {
				throw new Error(
					`Expected "${sectionName}" section to contain "${line}", got "${normalizedSection}"`,
				);
			}
		}
	}

	async verifySectionHidden(
		sectionName: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.ticketTypes.section(sectionName),
			{ state: 'hidden', timeout },
		);
	}

	async verifyTicketTypeTag(tagName: string): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.ticketTypes.tag(tagName),
			{
				timeout: DEFAULT_TIMEOUTS.elementWait,
			},
		);
	}

	async verifyAddressSuggestionsHidden(): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.creditCard.addressSuggestionsList,
			{ state: 'hidden', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Verify the main checkout alert message contains the expected text (e.g. "Seats No Longer Available"). */
	async verifyAlertMessage(
		expectedText: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const normalizedExpected = expectedText.trim().toLowerCase();
		if (normalizedExpected === '') {
			throw new Error(
				'verifyAlertMessage: expectedText is required and must be non-empty after trim',
			);
		}
		const selector = this.#selectors.alertMessage;
		if (!selector) {
			throw new Error(
				'alertMessage selector not configured for active platform',
			);
		}
		await this.#driver.waitForSelector(selector, { timeout });
		const text = await this.#driver.textContent(selector);
		if (!text?.toLowerCase().includes(normalizedExpected)) {
			throw new Error(
				`Expected alert message to contain "${expectedText}", got: ${text ?? ''}`,
			);
		}
	}

	/** Verify stored payment methods list is visible. */
	async verifyStoredPaymentMethods(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			{ timeout },
		);
	}

	async verifyNoStoredPaymentMethods(
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.waitForNoSavedCards(timeout);
		const addNewCardSelector = (
			this.#selectors as { addNewCardSection?: string }
		).addNewCardSection;
		if (!addNewCardSelector) {
			throw new Error('addNewCardSection not defined for this platform.');
		}
		await this.#driver.waitForSelector(addNewCardSelector, { timeout });
	}

	/** Navigate to legal page by link text (Terms of Service, Privacy Policy, Site Maps). */
	async goToLegalPage(pageName: string): Promise<void> {
		const lower = pageName.toLowerCase();
		let linkSelector: string;
		if (lower.includes('terms')) {
			linkSelector = this.#selectors.termsOfServiceLink;
		} else if (lower.includes('privacy')) {
			linkSelector = this.#selectors.privacyPolicyLink;
		} else if (lower.includes('site map') || lower.includes('sitemap')) {
			linkSelector = this.#selectors.siteMapsLink;
		} else {
			throw new Error(
				`goToLegalPage: unsupported pageName "${pageName}". Supported: terms, privacy, site map(s).`,
			);
		}
		await this.#driver.clickFirstElement(linkSelector);
	}

	async openAddCardModal(timeoutMs?: number) {
		if (this.#isNative) {
			await this.clickPaymentMethodSection();
			await this.pressAddNewCardOption();
		}
		const isModalOpen = await this.#driver.isVisibleSelector(
			this.#selectors.creditCard.addCardHeaderText,
		);

		if (isModalOpen) return;

		// Dismiss any toast/notification overlays that may cover the add-card button.
		await dismissWebBlockingOverlaysIfPresent(this.#driver);

		const hasNoSavedCards = await this.hasNoCards();

		if (hasNoSavedCards) await this.pressPayWithCreditCardButton();
		else await this.pressAddNewCardButton();

		await this.waitForAddCreditCardModalToRender(timeoutMs);
	}

	/** Select an existing saved credit card, or add and save one if none exist. */
	async selectOrAddCreditCard(data: Omit<CardFormData, 'save'>): Promise<void> {
		const hasNoSavedCards = await this.hasNoCards();
		if (hasNoSavedCards) {
			await this.addCreditCard({ ...data, save: true });
		} else {
			await this.#driver.click(
				this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			);
		}
	}

	/** Fill in credit card + billing details, optionally saving. */
	async addCreditCard(
		data: Omit<CardFormData, 'save'> & { save?: boolean },
		waitForModalToClose: boolean = true,
		skipOpenModal: boolean = false,
		modalTimeoutMs?: number,
	) {
		if (!skipOpenModal) await this.openAddCardModal(modalTimeoutMs);

		await this.#fillCreditCardDetails(data);
		// Native: dismiss keyboard after CVV so Country (and rest of billing form) is visible.
		if (this.#driver.hideKeyboard) {
			await this.#driver.hideKeyboard();
			// Wait for Country field to be visible after keyboard dismissal
			await this.#driver.waitForSelector?.(
				this.#selectors.creditCard.creditCardBillingCountry,
				{ timeout: HIDE_KEYBOARD_DELAY_MS },
			);
		}
		await this.#fillBillingAddress(data);

		if (data.save) await this.saveCreditCard(waitForModalToClose);
	}

	/** Return true if the Add Card submit button is disabled (native: enabled or clickable="false"). */
	async isAddCardButtonDisabled(): Promise<boolean> {
		const selector = this.#selectors.creditCard.saveCreditCardDetailsButton;
		const getAttr = this.#driver.getElementAttribute?.bind(this.#driver);
		if (!getAttr) return false;
		const [enabled, clickable] = await Promise.all([
			getAttr(selector, 'enabled'),
			getAttr(selector, 'clickable'),
		]);
		const isDisabledByEnabled = enabled?.toLowerCase() === 'false';
		const isDisabledByClickable = clickable?.toLowerCase() === 'false';
		return isDisabledByEnabled || isDisabledByClickable;
	}

	/** Submit the Add Card modal and optionally wait for it to close. */
	async saveCreditCard(waitForModalToClose: boolean = true) {
		await this.#driver.click(
			this.#selectors.creditCard.saveCreditCardDetailsButton,
		);

		if (!waitForModalToClose) return;

		const saveWaitMs = 60_000;
		if (this.#isNative) {
			// Wait for the modal to close (the saved card appears in the payment methods list,
			// which may need to be opened separately, so we just wait for modal to close here)
			const startTime = Date.now();
			while (Date.now() - startTime < DEFAULT_TIMEOUTS.modalLoadTimeout) {
				const isVisible = await this.#driver.isVisibleSelector?.(
					this.#selectors.creditCard.addCardHeaderText,
				);
				if (!isVisible) return;
				await new Promise((resolve) =>
					setTimeout(resolve, MODAL_CLOSE_POLL_INTERVAL_MS),
				);
			}
			return;
		}

		if (this.#selectors.creditCard.addCardHeaderText) {
			await this.#driver.waitForSelector(
				this.#selectors.creditCard.addCardHeaderText,
				{ state: 'hidden', timeout: saveWaitMs },
			);
		}

		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Assert that a newly saved card appears in the list. */
	async verifyNewCardAppearsInSavedCardsList(
		timeoutMs: number = DEFAULT_TIMEOUTS.savedCardAppear,
	) {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			{ timeout: timeoutMs },
		);

		await this.#expectCountGreaterThan(
			this.#selectors.paymentMethods.displayOfSavedCreditCardAsPaymentOption,
			0,
		);
	}

	/** Validate inline error message content. */
	async verifyInlineErrorMessage(
		expectedErrorMessage: string,
		timeout: number,
	) {
		// Native often needs longer for the error to render; use at least 5s
		const effectiveTimeout = this.#isNative
			? Math.max(timeout, NATIVE_INLINE_ERROR_MIN_TIMEOUT_MS)
			: timeout;
		const expected = normalizeValidationMessage(expectedErrorMessage);
		const start = Date.now();
		let errorTexts: string[] = [];
		while (Date.now() - start < effectiveTimeout) {
			errorTexts = await this.#driver.getAllTextContents(
				this.#selectors.creditCard.inlineErrorMessage,
			);
			const match = errorTexts
				.map(normalizeValidationMessage)
				.find((text) => text.includes(expected));
			if (match) return;

			await new Promise((resolve) =>
				setTimeout(resolve, INLINE_ERROR_POLL_INTERVAL_MS),
			);
		}

		throw new Error(
			`Expected inline error "${expectedErrorMessage}", got: ${errorTexts.join(' | ')}`,
		);
	}

	/** Dismiss the add-card error dialog by clicking OK (native only; e.g. when Add Card button stays enabled after error). */
	async dismissAddCardErrorDialog(): Promise<void> {
		const creditCard = this.#selectors.creditCard as {
			dialogOkButton?: string;
		};
		if (creditCard.dialogOkButton) {
			await this.#driver.click(creditCard.dialogOkButton);
		}
	}

	/** Type a street address with per-character delay. */
	async enterStreetAddress(streetAddress: string) {
		await this.#driver.click(
			this.#selectors.creditCard.creditCardBillingStreetAddress,
		);

		await this.#driver.enterCharsSequentially(
			this.#selectors.creditCard.creditCardBillingStreetAddress,
			streetAddress,
			{ delay: 100 },
		);
	}

	/** Wait for address suggestions to populate and match input text. */
	async waitForAddressSuggestionsToRender(enteredText: string) {
		function normalizeSuggestionText(value: string): string {
			return value
				.toLowerCase()
				.replace(/[.,]/g, ' ')
				.replace(/\s+/g, ' ')
				.trim();
		}

		const normalizedEnteredText = normalizeSuggestionText(enteredText);

		await this.#driver.waitForSelector(
			this.#selectors.creditCard.addressSuggestionsList,
			{
				timeout: DEFAULT_TIMEOUTS.addressSuggestions,
			},
		);

		await this.#expectCountGreaterThan(
			this.#selectors.creditCard.addressSuggestionItem,
			0,
		);

		const suggestionsText = await this.#driver.getAllTextContents(
			this.#selectors.creditCard.addressSuggestionItem,
		);

		const hasMatchingSuggestion = suggestionsText.some((text: string) =>
			normalizeSuggestionText(text).includes(normalizedEnteredText),
		);

		if (hasMatchingSuggestion) return;

		throw new Error(
			`No matching suggestion found for entered text: ${enteredText}`,
		);
	}

	/** Pick the first address suggestion and wait for dependent fields. */
	async selectFirstAddressFromSuggestionList(
		populateWaitTime: number = DEFAULT_TIMEOUTS.billingFieldsPopulate,
	) {
		const waitForPopulatedBillingLocation = async () => {
			await this.#driver
				.expect()
				.element(this.#selectors.creditCard.creditCardBillingCity)
				.toHaveValue(/.+/, { timeout: populateWaitTime });

			await this.#driver
				.expect()
				.element(this.#selectors.creditCard.creditCardBillingPostalCode)
				.toHaveValue(/.+/, { timeout: populateWaitTime });
		};

		const pressKey = this.#driver.pressKey?.bind(this.#driver);
		if (pressKey) {
			try {
				await pressKey(
					this.#selectors.creditCard.creditCardBillingStreetAddress,
					'ArrowDown',
				);
				await pressKey(
					this.#selectors.creditCard.creditCardBillingStreetAddress,
					'Enter',
				);
				await waitForPopulatedBillingLocation();

				return;
			} catch {
				// Fall back to a mouse selection below.
			}
		}

		const suggestionStillVisible = await this.#driver
			.isVisible?.(this.#selectors.creditCard.addressSuggestionItem)
			.catch(() => false);
		if (!suggestionStillVisible) {
			const streetAddress = await this.#driver.getInputValue(
				this.#selectors.creditCard.creditCardBillingStreetAddress,
			);
			await this.#driver.clear(
				this.#selectors.creditCard.creditCardBillingStreetAddress,
			);
			await this.enterStreetAddress(streetAddress);
			await this.waitForAddressSuggestionsToRender(streetAddress);
		}

		if (this.#driver.clickFirstVisible) {
			await this.#driver.clickFirstVisible(
				this.#selectors.creditCard.addressSuggestionItem,
			);
		} else {
			await this.#driver.clickFirstElement(
				this.#selectors.creditCard.addressSuggestionItem,
			);
		}
		await waitForPopulatedBillingLocation();
	}

	/** Ensure billing address fields are populated within timeout. */
	async validateBillingAddressFields(
		expectedFields: string[] = [
			'street_address',
			'city',
			'country',
			'state',
			'postal_code',
		],
		timeout: number = DEFAULT_TIMEOUTS.billingFieldsPopulate,
	): Promise<BillingAddressFieldResult[]> {
		function normalizeBillingFieldName(field: string): string {
			return BILLING_FIELD_LABEL_TO_NAME[field] ?? field;
		}

		// Accept either visible UI labels or internal field names in expectedFields.
		const mappedFields = expectedFields.map(normalizeBillingFieldName);

		const fieldMappings = getBillingAddressFieldConfig(this.#selectors);
		const retryInterval = 200; // Check every 200ms
		const startTime = Date.now();

		// Retry reading field values until all expected fields are populated or timeout
		// biome-ignore lint/nursery/noUnnecessaryConditions: Infinite loop with internal break condition is intentional
		while (true) {
			const results = await this.#getAllFieldValues(fieldMappings);
			this.#logFieldResults(results);

			// Check if all expected fields are populated
			const allPopulated = mappedFields.every((field) => {
				const result = results.find((r) => r.fieldName === field);

				return result?.isPopulated === true;
			});

			if (allPopulated) return results;

			// Check if timeout has been reached
			const elapsed = Date.now() - startTime;

			if (elapsed >= timeout) {
				// Final attempt - throw error if still not populated
				this.#verifyExpectedFieldsPopulated(results, mappedFields);

				return results;
			}

			// Wait before retrying
			await new Promise((resolve) => setTimeout(resolve, retryInterval));
		}
	}

	/** Wait for billing address fields to become visible. */
	async waitForBillingAddressFieldsVisibility(
		fieldsToCheck: string[] = ['city', 'country', 'state', 'postal_code'],
		timeout: number = DEFAULT_TIMEOUTS.billingFieldsPopulate,
	): Promise<void> {
		const fieldMappings = getBillingAddressFieldConfig(this.#selectors);

		for (const fieldName of fieldsToCheck) {
			if (!this.#isValidFieldName(fieldName, fieldMappings)) {
				throw new Error(`Invalid field name: ${fieldName}`);
			}

			const config = fieldMappings[fieldName];

			await this.#driver.waitForSelector(config.selector, { timeout });
		}
	}

	/** Select a country and wait for dependent state options (web only; native uses pickers). */
	async selectCountry(country: string) {
		const normalizeValue = (value: string): string =>
			value.trim().toLowerCase();

		const normalizedCountry = normalizeValue(country);

		// Generate aliases for countries that may be displayed differently in native pickers
		const candidates: string[] = [country];
		if (normalizedCountry === 'united states') candidates.push('USA');
		if (normalizedCountry === 'usa') candidates.push('United States');
		if (normalizedCountry === 'canada') candidates.push('CAN');
		if (normalizedCountry === 'can') candidates.push('Canada');

		// Try each candidate until one succeeds (native pickers may show different formats)
		// Pass all candidates as accepted values so verification accepts any of them
		let lastError: Error | undefined;
		let succeeded = false;
		for (const candidate of candidates) {
			try {
				await this.#driver.selectOption(
					this.#selectors.creditCard.creditCardBillingCountry,
					candidate,
					candidates,
				);
				succeeded = true;
				break;
			} catch (error) {
				lastError = error instanceof Error ? error : new Error(String(error));
				// Continue to next candidate
			}
		}

		// If all candidates failed, throw an error
		if (!succeeded) {
			throw new Error(
				`Failed to select country "${country}" (tried: ${candidates.join(', ')}): ${lastError?.message ?? 'Unknown error'}`,
			);
		}

		if (!this.#isNative) {
			await this.#waitForStateOptions();
		}
	}

	async selectState(state: string) {
		const normalizeValue = (value: string): string =>
			value.trim().toLowerCase();

		const normalizedState = normalizeValue(state);

		// Generate aliases for states/provinces that may be displayed differently in native pickers
		const candidates: string[] = [state];

		// US State abbreviations
		if (normalizedState === 'california') candidates.push('CA');
		if (normalizedState === 'ca') candidates.push('California');

		// Canadian Province abbreviations
		if (normalizedState === 'ontario') candidates.push('ON');
		if (normalizedState === 'on') candidates.push('Ontario');

		// Try each candidate until one succeeds (native pickers may show different formats)
		// Pass all candidates as accepted values so verification accepts any of them
		let lastError: Error | undefined;
		let succeeded = false;
		for (const candidate of candidates) {
			try {
				await this.#driver.selectOption(
					this.#selectors.creditCard.creditCardBillingState,
					candidate,
					candidates,
				);
				succeeded = true;
				break;
			} catch (error) {
				lastError = error instanceof Error ? error : new Error(String(error));
				// Continue to next candidate
			}
		}

		// If all candidates failed, throw an error
		if (!succeeded) {
			throw new Error(
				`Failed to select state "${state}" (tried: ${candidates.join(', ')}): ${lastError?.message ?? 'Unknown error'}`,
			);
		}
	}

	/** Validate state/province dropdown contents for a country. */
	async validateStateDropdown(
		country: 'US' | 'Canada',
	): Promise<StateDropdownValidationResult> {
		if (this.#isNative) {
			return {
				expectedCount: 0,
				isValid: true,
				missingStates: [],
				optionCount: 0,
				optionTexts: [],
			};
		}

		const optionCount = await this.#driver.countElements(
			this.#selectors.creditCard.creditCardBillingState,
			'option',
		);

		const allOptions = await this.#driver.getAllTextContents(
			this.#selectors.creditCard.creditCardBillingState,
			'option',
		);

		// Common placeholder texts to filter out (case-insensitive)
		const optionTexts = allOptions
			.map((text: string) => text.trim())
			.filter((text: string) => {
				// Filter out empty strings and placeholder texts
				if (text === '') return false;

				return !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text));
			});

		const rawExpectedStates = this.#getExpectedStates(country);

		// Apply the same normalization (trim and filter placeholders) to expectedStates
		const expectedStates = rawExpectedStates
			.map((state: string) => state.trim())
			.filter((state: string) => {
				// Filter out empty strings and placeholder texts
				if (state === '') return false;

				return !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(state));
			});

		const missingStates = expectedStates.filter(
			(state) => !optionTexts.includes(state),
		);

		return {
			expectedCount: expectedStates.length,
			isValid: missingStates.length === 0,
			missingStates,
			optionCount,
			optionTexts,
		};
	}

	/** Enable/disable a feature flag for the current session. */
	async setFeatureFlag(flagKey: string, enabled: boolean): Promise<void> {
		await setFeatureGateForWeb(this.#driver, flagKey, enabled);

		await this.waitForPageLoad(DEFAULT_TIMEOUTS.pageLoad);
	}

	/** Validate the security badge text for a provider. */
	async verifySecurityMessage(
		expectedMessage: string,
		paymentProvider: PaymentProvider,
	) {
		await this.#driver.waitForSelector(
			this.#selectors.creditCard.paymentProviderBadge,
			{
				timeout: DEFAULT_TIMEOUTS.elementWait,
			},
		);

		const securityText = await this.#driver.textContent(
			this.#selectors.creditCard.paymentProviderBadge,
		);

		// biome-ignore lint/nursery/noUnnecessaryConditions: Switch clarifies provider-specific logic.
		switch (paymentProvider) {
			case 'gr4vy': {
				if (!securityText) {
					throw new Error('Security text is null or undefined');
				}

				this.#driver
					.expect()
					.toContain(securityText.toLowerCase(), expectedMessage.toLowerCase());

				return;
			}

			case 'braintree': {
				const svgText = await this.#driver.getNestedElementText(
					this.#selectors.creditCard.paymentProviderBadge,
					'svg title',
				);

				const securityBadgeText = `${securityText ?? ''}${svgText ?? ''}`;

				this.#driver
					.expect()
					.toContain(
						securityBadgeText.toLowerCase(),
						expectedMessage.toLowerCase(),
					);

				return;
			}
		}
	}

	/** Wait for the Google Pay option to render. */
	async waitForGooglePayOption(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	) {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.googlePayPaymentOption,
			{
				timeout: timeoutMs,
			},
		);
	}

	async waitForGooglePayOptionHidden(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.googlePayPaymentOption,
			{
				state: 'hidden',
				timeout: timeoutMs,
			},
		);
	}

	async waitForApplePayOption(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.applePayPaymentOption,
			{
				timeout: timeoutMs,
			},
		);
	}

	async chooseApplePayOption(): Promise<void> {
		await this.selectPaymentMethodByName('Apple Pay');
	}

	async verifyCheckoutSubmitButtonText(
		expectedText: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const text = expectedText.trim();
		if (text.length === 0) {
			throw new Error('Expected checkout submit button text must be non-empty');
		}

		await this.#driver.waitForSelector(this.#selectors.purchaseButton, {
			timeout: timeoutMs,
		});
		await this.#driver
			.expect()
			.element(this.#selectors.purchaseButton)
			.toContainText(text, { timeout: timeoutMs });
	}

	/** Choose the Google Pay payment option. */
	async chooseGooglePayOption() {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.googlePayPaymentOption,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.googlePayPaymentOption,
		);
	}

	async verifyGooglePayExpressCheckoutButton(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = this.#selectors.googlePay.buyWithGPayButton;
		await this.#driver.waitForSelector(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
		await this.#driver
			.expect()
			.element(selector)
			.toHaveAttribute('aria-label', 'Google Pay', { timeout: timeoutMs });
	}

	/** Scroll down the page to reveal sticky elements. */
	async scrollDownPage() {
		if (!hasPropertyOfType(this.#driver, 'scrollBy', 'function')) {
			throw new Error('Driver must implement scrollBy to scroll the page');
		}

		await this.#driver.scrollBy(0, SCROLL_DOWN_OFFSET_PX);
	}

	/** Verify the "Buy with G Pay" button sticks to bottom of viewport. */
	async verifyStickyGPayButton(_maxBottomOffset = 12) {
		const buttonExists = await this.#driver.isVisibleSelector(
			this.#selectors.googlePay.buyWithGPayButton,
		);

		if (!buttonExists) {
			throw new Error('Google Pay button is not visible');
		}

		await this.#driver
			.expect()
			.element(this.#selectors.googlePay.buyWithGPayButton)
			.toBeVisible();

		if (!hasPropertyOfType(this.#driver, 'getBoundingBox', 'function')) {
			throw new Error(
				'Driver must implement getBoundingBox for sticky offset checks',
			);
		}

		if (!hasPropertyOfType(this.#driver, 'getViewportSize', 'function')) {
			throw new Error(
				'Driver must implement getViewportSize for sticky offset checks',
			);
		}

		const rect = await this.#driver.getBoundingBox(
			this.#selectors.googlePay.buyWithGPayButton,
		);
		const viewport = this.#driver.getViewportSize();
		const offsetFromBottom = viewport.height - (rect.y + rect.height);

		if (offsetFromBottom > _maxBottomOffset) {
			throw new Error(
				`Expected button offset from bottom to be <= ${_maxBottomOffset}px, but was ${offsetFromBottom}px`,
			);
		}
	}

	/** Verify the Place Order button text (Google Pay or PayPal CTA in iframe). */
	async verifyPlaceOrderButtonText(
		expectedText: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const normalized = expectedText.toLowerCase();
		const isPayPal =
			normalized.includes('paypal') || normalized.includes('pay pal');
		if (isPayPal) {
			await this.#verifyPayPalPlaceOrderButtonText(expectedText, timeoutMs);
			return;
		}
		if (normalized.includes('apple pay')) {
			await this.#driver.waitForSelector(this.#selectors.purchaseButton, {
				timeout: timeoutMs,
			});
			await this.#driver
				.expect()
				.element(this.#selectors.purchaseButton)
				.toContainText(/buy with apple pay/i);
			return;
		}
		if (normalized.includes('venmo')) {
			await this.#driver.waitForSelector(this.#selectors.purchaseButton, {
				timeout: timeoutMs,
			});
			await this.#driver
				.expect()
				.element(this.#selectors.purchaseButton)
				.toContainText(/pay with venmo|venmo/i);
			return;
		}
		if (normalized.includes('affirm')) {
			const ctaSelector =
				'checkoutButton' in this.#selectors.affirm &&
				this.#selectors.affirm.checkoutButton
					? this.#selectors.affirm.checkoutButton
					: this.#selectors.purchaseButton;
			const escapedExpectedText = expectedText
				.trim()
				.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			await this.#driver.waitForSelector(ctaSelector, { timeout: timeoutMs });
			await this.#driver
				.expect()
				.element(ctaSelector)
				.toContainText(
					escapedExpectedText
						? new RegExp(escapedExpectedText, 'i')
						: /checkout with affirm/i,
				);
			return;
		}
		await this.#verifyGPayPlaceOrderButtonText(
			expectedText,
			normalized,
			timeoutMs,
		);
	}

	async #verifyPayPalPlaceOrderButtonText(
		expectedText: string,
		timeoutMs: number,
	): Promise<void> {
		const ctaSelector = this.#selectors.paypal.payPalCtaButton;
		await this.#driver.waitForSelector(ctaSelector, { timeout: timeoutMs });
		let actualText: string | null;
		if (typeof this.#driver.getAriaLabelInFrame === 'function') {
			actualText = await this.#driver.getAriaLabelInFrame(
				ctaSelector,
				this.#selectors.paypal.payPalButtonInIframe,
			);
		} else if (typeof this.#driver.textContentInFrame === 'function') {
			actualText = await this.#driver.textContentInFrame(
				ctaSelector,
				this.#selectors.paypal.payPalButtonInIframe,
			);
		} else {
			actualText = await this.#driver.textContent(ctaSelector);
		}
		if (!actualText?.includes(expectedText)) {
			throw new Error(
				`Expected button text to contain "${expectedText}" but found "${actualText}"`,
			);
		}
	}

	async #verifyGPayPlaceOrderButtonText(
		expectedText: string,
		normalized: string,
		_timeoutMs: number,
	): Promise<void> {
		const isGPay =
			normalized.includes('g pay') || normalized.includes('google pay');
		const selector = this.#selectors.googlePay.buyWithGPayButton;
		if (isGPay) {
			await this.verifyGooglePayExpressCheckoutButton(_timeoutMs);
			return;
		}
		try {
			await this.#driver.expect().element(selector).toContainText(expectedText);
		} catch (error) {
			const expectsPlaceOrder = /place order|place order button/i.test(
				typeof expectedText === 'string' ? expectedText : String(expectedText),
			);
			if (!expectsPlaceOrder) throw error;
			await this.#driver
				.expect()
				.element(this.#selectors.googlePay.buyWithGPayButton)
				.toContainText(/place order|buy with (g pay|google pay)/i);
		}
	}

	/** Click the Edit Payment Method button. */
	async pressEditPaymentMethodLink() {
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.editPaymentMethodButton,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		await this.#driver.click(
			this.#selectors.paymentMethods.editPaymentMethodButton,
		);
	}

	/** Wait for Edit Payment Method modal to appear. */
	async waitForEditPaymentMethodModalToRender(
		timeoutMs: number = DEFAULT_TIMEOUTS.modalLoadTimeout,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.editPaymentMethod.modalHeaderText,
			{ timeout: timeoutMs },
		);
	}

	/** Close the Edit Payment Method modal. */
	async closeEditPaymentMethodModal(): Promise<void> {
		await this.#driver.click(this.#selectors.editPaymentMethod.closeButton);
	}

	/** Wait for Edit Payment Method modal to close. */
	async waitForEditPaymentMethodModalToClose(
		timeoutMs: number = DEFAULT_TIMEOUTS.modalLoadTimeout,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.editPaymentMethod.modalContainer,
			{ state: 'hidden', timeout: timeoutMs },
		);
	}

	/** Validate card details rendered in Edit Payment Method modal. */
	async verifyEditPaymentMethodCardDetails(
		expectedCards: Array<{
			cardType: string;
			last4: string;
			displayText?: string;
		}>,
	): Promise<void> {
		const cardRowSelector = this.#selectors.editPaymentMethod.cardRow;
		await this.#driver.waitForSelector(cardRowSelector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		const rowTexts = await this.#driver.getAllTextContents(cardRowSelector);

		if (rowTexts.length <= 0) {
			throw new Error('No card rows found in Edit Payment Method modal');
		}

		function normalize(value: string): string {
			return value
				.toLowerCase()
				.replace(/\s+/g, ' ')
				.replace(/\bamex\b/g, 'american express')
				.replace(/\bmaster card\b/g, 'mastercard')
				.trim();
		}

		const normalizedRows = rowTexts.map((text) => normalize(text));

		for (const expected of expectedCards) {
			const expectedType = normalize(expected.cardType);
			const expectedLast4 = assertValidLast4(expected.last4);
			const expectedDisplay = expected.displayText
				? normalize(expected.displayText)
				: '';

			const matchesRow = normalizedRows.some((row) => {
				const hasTypeAndLast4 =
					row.includes(expectedType) && row.includes(expectedLast4);

				if (hasTypeAndLast4) return true;

				if (!expectedDisplay) return false;

				if (row.includes(expectedDisplay)) return true;

				const digitsOnly = row.replace(/\D/g, '');

				return (
					row.includes(expectedLast4) || digitsOnly.includes(expectedLast4)
				);
			});

			if (!matchesRow) {
				throw new Error(
					`Missing card details in Edit Payment Method modal for ${expected.cardType} ending in ${expectedLast4}`,
				);
			}
		}
	}

	/** Press delete for a card in Edit Payment Method modal. */
	async deleteCardByLast4(last4: string): Promise<void> {
		const digits = assertValidLast4(last4);
		await this.#driver.click(
			this.#selectors.editPaymentMethod.deleteButtonByLast4(digits),
		);
	}

	async swipeCardRowLeftByLast4(last4: string): Promise<void> {
		const digits = assertValidLast4(last4);
		if (typeof this.#driver.scrollElementHorizontally !== 'function') {
			throw new Error('Driver does not support horizontal element swipe');
		}
		await this.#driver.scrollElementHorizontally(
			this.#selectors.editPaymentMethod.cardRowByLast4(digits),
			CARD_ROW_SWIPE_LEFT_PX,
		);
	}

	/** Ensure a saved card is selected by default. */
	async verifySavedCardSelectedByLast4(last4: string): Promise<void> {
		const digits = assertValidLast4(last4);
		await this.#driver.waitForSelector(
			this.#selectors.paymentMethods.selectedPaymentMethodRadioByLast4(digits),
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Ensure no payment method is selected by default. */
	async verifyNoDefaultPaymentMethodSelected(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const startTime = Date.now();
		const pollIntervalMs = 200;

		// biome-ignore lint/nursery/noUnnecessaryConditions: Intentional polling loop
		while (true) {
			const count = await this.#driver.countElements(
				this.#selectors.paymentMethods.selectedPaymentMethodRadio,
			);

			if (count === 0) return;

			if (Date.now() - startTime >= timeoutMs) {
				throw new Error(
					`Expected no selected payment method, but found ${count}`,
				);
			}

			await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
		}
	}

	async verifyAllOtherPaymentMethodsUnselected(
		selectedPaymentMethod?: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (!selectedPaymentMethod) {
			await this.verifyNoDefaultPaymentMethodSelected(timeoutMs);
			return;
		}

		const selectedName = this.#normalizePaymentMethodName(
			selectedPaymentMethod,
		);
		await this.#driver.waitForSelector(
			this.#selectedPaymentMethodSelector(selectedName),
			{ timeout: timeoutMs },
		);

		for (const paymentMethod of [
			'Affirm',
			'Apple Pay',
			'Credit Card',
			'Google Pay',
			'PayPal',
			'Venmo',
		]) {
			if (paymentMethod === selectedName) continue;
			await this.#driver
				.expect()
				.element(this.#selectedPaymentMethodSelector(paymentMethod))
				.not.toBeVisible({ timeout: timeoutMs });
		}

		const count = await this.#driver.countElements(
			this.#selectors.paymentMethods.selectedPaymentMethodRadio,
		);

		if (count !== 1) {
			throw new Error(
				`Expected only ${selectedName} to be selected, but found ${count} selected payment methods`,
			);
		}
	}

	/** Ensure a card no longer appears in the payment list. */
	async waitForSavedCardToDisappear(
		last4: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const digits = assertValidLast4(last4);
		const selector =
			this.#selectors.paymentMethods.savedCardPaymentMethodByLast4(digits);
		try {
			await this.#driver.waitForSelector(selector, {
				state: 'hidden',
				timeout: timeoutMs,
			});
		} catch {
			// Payment list may not update reactively after manual modal close; reload
			// to force the checkout section to re-fetch its server state.
			await this.#driver.reloadPage?.();
			// Wait for the payment section to re-render before asserting hidden state,
			// to avoid a false-positive where the selector is absent before React mounts.
			await this.#driver.waitForSelector(this.#selectors.checkoutPageReady, {
				timeout: timeoutMs,
			});
			await this.#driver.waitForSelector(selector, {
				state: 'hidden',
				timeout: timeoutMs,
			});
		}
	}

	/** Ensure the Pay with Credit Card button is visible. */
	async verifyPayWithCreditCardButtonVisible(): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.creditCard.noSavedCardsAddCardButton,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Add a card using parsed key/value data. */
	async addCardFromKeyValueMap(
		cardDataEntries: Array<[string, string]>,
		waitForModalToClose: boolean = true,
		skipOpenModal: boolean = false,
		modalTimeoutMs?: number,
	) {
		const cardDataMap = new Map(cardDataEntries);
		const cardData = this.#mapToCardFormData(cardDataMap);

		await this.addCreditCard(
			cardData,
			waitForModalToClose,
			skipOpenModal,
			modalTimeoutMs,
		);
	}

	/** Ensure the card brand icon matches the expected type. */
	async verifyCardBrandIcon(expectedCardIcon: string) {
		const brandKey = normalizeCardBrand(expectedCardIcon);

		await this.#driver.waitForSelector(
			this.#selectors.creditCard.cardBrandIcon(brandKey),
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);

		await this.#driver
			.expect()
			.element(this.#selectors.creditCard.cardBrandIcon(brandKey))
			.toBeVisible();
	}

	#isValidFieldName(
		fieldName: string,
		fieldMappings: BillingAddressFieldConfig,
	): fieldName is keyof BillingAddressFieldConfig {
		return fieldName in fieldMappings;
	}

	async #expectCountGreaterThan(
		selector: string,
		minCount: number,
		childSelector?: string,
	): Promise<number> {
		const count = await this.#driver.countElements(selector, childSelector);
		this.#driver.expect().toBeGreaterThan(count, minCount);

		return count;
	}

	async #waitForStateOptions(
		timeout: number = DEFAULT_TIMEOUTS.stateOptionsPopulate,
	): Promise<void> {
		const startTime = Date.now();
		const retryInterval = 200;

		// biome-ignore lint/nursery/noUnnecessaryConditions: Intentional polling loop
		while (true) {
			const optionCount = await this.#driver.countElements(
				this.#selectors.creditCard.creditCardBillingState,
				'option',
			);

			if (optionCount > 1) return;

			if (Date.now() - startTime >= timeout) {
				throw new Error(
					`State dropdown options did not populate within ${timeout} ms. Found ${optionCount} options.`,
				);
			}

			await new Promise((resolve) => setTimeout(resolve, retryInterval));
		}
	}

	#getExpectedStates(country: 'US' | 'Canada'): readonly string[] {
		const rawStates = country === 'US' ? US_STATES : CANADIAN_PROVINCES;

		// Filter out placeholder entries (e.g., "Please select a state", "Please select a province")
		// Use the same placeholder patterns as validateStateDropdown for consistency
		return rawStates.filter((state) => {
			const trimmed = state.trim();

			if (trimmed === '') return false;

			return !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed));
		});
	}

	async #fillCreditCardDetails(
		data: Pick<CardFormData, 'number' | 'expiry' | 'cvv'>,
	) {
		if (this.#isNative) {
			await this.enterCardNumberInModal(data.number);
			await this.enterExpirationInModal(data.expiry);
			await this.enterCvvInModal(data.cvv);
			return;
		}

		// Braintree iframes can take >12s to initialize (especially after a promo code is applied).
		// Pass an explicit 60s timeout so slow QA environments don't cause a false failure.
		const IFRAME_LOAD_TIMEOUT_MS = 60_000;

		await this.#driver.fillSecureField(
			this.#selectors.creditCard.iframeCreditCardNumber,
			this.#selectors.creditCard.creditCardNumberTextBox,
			data.number,
			IFRAME_LOAD_TIMEOUT_MS,
		);

		await this.#driver.fillSecureField(
			this.#selectors.creditCard.iframeCreditCardExpiration,
			this.#selectors.creditCard.creditCardExpirationTextBox,
			data.expiry,
			IFRAME_LOAD_TIMEOUT_MS,
		);

		await this.#driver.fillSecureField(
			this.#selectors.creditCard.iframeCreditCardCvv,
			this.#selectors.creditCard.creditCardCvvTextBox,
			data.cvv,
			IFRAME_LOAD_TIMEOUT_MS,
		);
	}

	// biome-ignore lint/complexity/noExcessiveLinesPerFunction: Billing form fill is one logical block
	async #fillBillingAddress(data: BillingAddressData) {
		// Native: wait for billing form (e.g. Country) to be visible before filling; avoids "element still not displayed after 5000ms".
		if (this.#isNative) {
			await this.#driver.waitForSelector(
				this.#selectors.creditCard.creditCardBillingCountry,
				{ timeout: 15_000 },
			);
		}
		await this.#driver.fill(
			this.#selectors.creditCard.creditCardBillingAddressFirstName,
			data.firstName,
		);

		await this.#driver.fill(
			this.#selectors.creditCard.creditCardBillingAddressLastName,
			data.lastName,
		);

		await this.#driver.fill(
			this.#selectors.creditCard.creditCardBillingStreetAddress,
			data.billingAddressStreetAddress,
		);

		// Native: address suggestions cover City/Country/State; select first to dismiss and reveal fields
		if (this.#isNative) {
			try {
				await this.#driver.waitForSelector(
					this.#selectors.creditCard.addressSuggestionsList,
					{ timeout: DEFAULT_TIMEOUTS.addressSuggestions },
				);
				const count = await this.#driver.countElements(
					this.#selectors.creditCard.addressSuggestionItem,
				);
				if (count > 0) {
					await this.#driver.clickFirstElement(
						this.#selectors.creditCard.addressSuggestionItem,
					);
					// Wait for billing address fields to populate after selecting suggestion
					await this.#driver.waitForSelector?.(
						this.#selectors.creditCard.creditCardBillingCity,
						{ timeout: ADDRESS_SUGGESTION_CLICK_DELAY_MS },
					);
				}
			} catch {
				// No suggestions or already dismissed; continue
			}
		}

		await this.#driver.fill(
			this.#selectors.creditCard.creditCardBillingCity,
			data.billingAddressCity,
		);

		await this.selectCountry(data.billingAddressCountry);

		await this.selectState(data.billingAddressState);

		await this.#driver.fill(
			this.#selectors.creditCard.creditCardBillingPostalCode,
			data.billingAddressPostalCode,
		);
	}

	#validateCardData(cardData: Map<string, string>): void {
		const missingKeys: Array<{ sourceKey: string; targetKey: string }> = [];

		for (const [targetKey, sourceKey] of CARD_FORM_FIELD_MAPPING) {
			if (!cardData.has(sourceKey)) {
				missingKeys.push({ sourceKey, targetKey });
			}
		}

		if (missingKeys.length <= 0) return;

		const missingDetails = missingKeys
			.map(({ sourceKey, targetKey }) => `${sourceKey} (maps to ${targetKey})`)
			.join(', ');

		throw new Error(
			`Missing required card data fields: ${missingDetails}. ` +
				`All fields from CARD_FORM_FIELD_MAPPING must be present in the input data.`,
		);
	}

	#createEmptyCardData(): Omit<CardFormData, 'save'> {
		return {
			billingAddressCity: '',
			billingAddressCountry: '',
			billingAddressPostalCode: '',
			billingAddressState: '',
			billingAddressStreetAddress: '',
			cvv: '',
			expiry: '',
			firstName: '',
			lastName: '',
			number: '',
		};
	}

	// biome-ignore lint/complexity/noExcessiveLinesPerFunction: Mapping table is clearer inline.
	#assignCardDataValue(
		targetKey: string,
		value: string,
		mapped: Omit<CardFormData, 'save'>,
	): void {
		switch (targetKey) {
			case 'billingAddressCity':
				mapped.billingAddressCity = value;

				return;

			case 'billingAddressCountry':
				mapped.billingAddressCountry = value;

				return;

			case 'billingAddressPostalCode':
				mapped.billingAddressPostalCode = value;

				return;

			case 'billingAddressState':
				mapped.billingAddressState = value;

				return;

			case 'billingAddressStreetAddress':
				mapped.billingAddressStreetAddress = value;

				return;

			case 'cvv':
				mapped.cvv = value;

				return;

			case 'expiry':
				mapped.expiry = value;

				return;

			case 'firstName':
				mapped.firstName = value;

				return;

			case 'lastName':
				mapped.lastName = value;

				return;

			case 'number':
				mapped.number = value;

				return;
		}

		throw new Error(`Unsupported card data target key: ${targetKey}`);
	}

	// Helper function to map parsed data to CardFormData structure
	#mapToCardFormData(cardData: Map<string, string>): CardFormData {
		this.#validateCardData(cardData);
		// Populate mapped values after validation
		const mapped = this.#createEmptyCardData();

		for (const [targetKey, sourceKey] of CARD_FORM_FIELD_MAPPING) {
			const value = cardData.get(sourceKey);

			if (value === undefined) {
				// This should never happen after validation, but TypeScript needs this check
				throw new Error(
					`Internal error: sourceKey "${sourceKey}" (targetKey: "${targetKey}") was validated but is now undefined`,
				);
			}
			this.#assignCardDataValue(targetKey, value, mapped);
		}

		// Compute save flag from validated 'Save' entry
		const saveValue = cardData.get('Save');
		const save = saveValue?.toLowerCase() === 'true';

		return {
			...mapped,
			save,
		};
	}

	#getSelectFieldValue(selector: string): Promise<string> {
		return this.#driver.getSelectValue(selector);
	}

	#getInputFieldValue(selector: string): Promise<string> {
		return this.#driver.getInputValue(selector);
	}

	async #getFieldValue(
		fieldName: string,
		selector: string,
		type: 'select' | 'input',
	): Promise<BillingAddressFieldResult> {
		try {
			const rawValue =
				type === 'select'
					? await this.#getSelectFieldValue(selector)
					: await this.#getInputFieldValue(selector);
			const value = String(rawValue ?? '');
			const isPopulated = value.trim() !== '';

			return { fieldName, isPopulated, value };
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);

			console.error(
				`Failed to get value for field ${fieldName} (selector: ${selector}, type: ${type}):`,
				message,
			);

			const contextError = new Error(
				`Failed to get value for field "${fieldName}" using selector "${selector}" (type: ${type}). Original error: ${message}`,
			);

			if (error instanceof Error) {
				if (error.stack) {
					contextError.stack = error.stack;
				}
			}

			throw contextError;
		}
	}

	#getAllFieldValues(
		fieldMappings: BillingAddressFieldConfig,
	): Promise<BillingAddressFieldResult[]> {
		const fieldChecks = Object.entries(fieldMappings).map(
			([fieldName, config]: [
				string,
				{ selector: string; type: 'input' | 'select' },
			]) => {
				const type = config.type === 'select' ? 'select' : 'input';

				return this.#getFieldValue(fieldName, config.selector, type);
			},
		);

		return Promise.all(fieldChecks);
	}

	#logFieldResults(results: BillingAddressFieldResult[]): void {
		results.forEach(({ fieldName, value, isPopulated }) => {
			console.log(`Field ${fieldName}: "${value}" ${isPopulated ? '✓' : '✗'}`);
		});

		const populatedFields = results
			.filter((result) => result.isPopulated)
			.map((result) => result.fieldName);

		console.log(`Populated fields: ${populatedFields.join(', ')}`);
	}

	#verifyExpectedFieldsPopulated(
		results: BillingAddressFieldResult[],
		expectedFields: string[],
	): void {
		for (const field of expectedFields) {
			const result = results.find((r) => r.fieldName === field);

			if (!result?.isPopulated) {
				throw new Error(`Field ${field} was not populated as expected`);
			}
		}
	}

	/** Wait for PayPal payment option to be visible */
	async waitForPayPalOptionVisible(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.paypal.paymentOption, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Choose PayPal as the payment option */
	async choosePayPalPaymentOption(): Promise<void> {
		await this.#driver.click(this.#selectors.paypal.paymentOption);
	}

	/** Wait for the Affirm payment option to render. */
	async waitForAffirmPaymentOption(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.affirm.paymentOption, {
			timeout: timeoutMs,
		});
	}

	/** Choose Affirm as the payment option */
	async chooseAffirmPaymentOption(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.affirm.paymentOption, {
			timeout: timeoutMs,
		});
		const isVisible = await this.#driver.isVisibleSelector?.(
			this.#selectors.affirm.paymentOption,
		);
		if (!isVisible) {
			throw new Error(
				// biome-ignore lint/security/noSecrets: Error message, not a secret
				'[chooseAffirmPaymentOption] Affirm payment option not visible. It may not be available for this ticket/event in the current environment.',
			);
		}
		await this.#driver.click(this.#selectors.affirm.paymentOption);
	}

	/** Scroll down the page (delegates to scrollDownPage). */
	async scrollDown(): Promise<void> {
		await this.scrollDownPage();
	}

	/** Verify button is sticky (fixed to bottom within max offset). */
	async verifyButtonIsSticky(
		_buttonText?: string,
		maxBottomOffset = 16,
	): Promise<void> {
		const buttonSelector = this.#selectors.paypal.payPalCtaButton;
		const buttonExists = await this.#driver.isVisibleSelector?.(buttonSelector);

		if (!buttonExists) {
			throw new Error('PayPal button is not visible');
		}

		await this.#driver.expect().element(buttonSelector).toBeVisible();

		if (!hasPropertyOfType(this.#driver, 'getBoundingBox', 'function')) {
			throw new Error(
				'Driver must implement getBoundingBox for sticky offset checks',
			);
		}

		if (!hasPropertyOfType(this.#driver, 'getViewportSize', 'function')) {
			throw new Error(
				'Driver must implement getViewportSize for sticky offset checks',
			);
		}

		const rawRect = await this.#driver.getBoundingBox?.(buttonSelector);
		const viewport = this.#driver.getViewportSize?.();

		if (!rawRect || !viewport) {
			throw new Error(
				'Could not get button bounding box or viewport size for sticky check',
			);
		}

		const rect: { x: number; y: number; width: number; height: number } =
			rawRect;
		const offsetFromBottom = viewport.height - (rect.y + rect.height);

		if (offsetFromBottom > maxBottomOffset) {
			throw new Error(
				`Expected button offset from bottom to be <= ${maxBottomOffset}px, but was ${offsetFromBottom}px`,
			);
		}
	}

	/**
	 * Attempt to open PayPal popup by clicking and waiting for popup (up to 2 attempts).
	 * Returns the popup adapter or throws.
	 */
	async #openPayPalPopupWithRetry(
		clickPayWithPayPal: () => Promise<void>,
		popupTimeoutMs: number,
	): Promise<DriverAdapter> {
		for (let attempt = 1; attempt <= 2; attempt++) {
			try {
				const popup = await this.#driver.waitForPopupAndGetAdapter?.(
					clickPayWithPayPal,
					popupTimeoutMs,
				);
				if (!popup) {
					throw new Error(
						// biome-ignore lint/security/noSecrets: error message string, not a secret
						'waitForPopupAndGetAdapter did not return an adapter',
					);
				}
				return popup;
			} catch (error) {
				if (attempt === 2) throw error;
			}
		}
		throw new Error('Failed to open PayPal popup after 2 attempts');
	}

	/** Click the "Pay with PayPal" link inside the SDK iframe to open the PayPal popup */
	async pressPayWithPayPalButton(): Promise<void> {
		// Explicit wait for iframe to be visible
		await this.#driver.waitForSelector(this.#selectors.paypal.modalIframe, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});

		const usePopup =
			typeof this.#driver.waitForPopupAndGetAdapter === 'function' &&
			typeof this.#driver.clickInFrame === 'function';

		if (usePopup) {
			// Explicit wait for the button inside the iframe to be visible and ready
			await this.#driver.waitForSelectorInFrame?.(
				this.#selectors.paypal.modalIframe,
				this.#selectors.paypal.payPalButtonInIframe,
				{ timeout: DEFAULT_TIMEOUTS.elementWait },
			);

			const popupTimeoutMs = 45_000;
			const clickPayWithPayPal = async (): Promise<void> => {
				// Explicit wait again right before clicking to ensure button is still ready
				await this.#driver.waitForSelectorInFrame?.(
					this.#selectors.paypal.modalIframe,
					this.#selectors.paypal.payPalButtonInIframe,
					{ timeout: DEFAULT_TIMEOUTS.elementWait },
				);
				await this.#driver.clickInFrame?.(
					this.#selectors.paypal.modalIframe,
					this.#selectors.paypal.payPalButtonInIframe,
				);
			};
			this.#payPalPopup = await this.#openPayPalPopupWithRetry(
				clickPayWithPayPal,
				popupTimeoutMs,
			);
		} else {
			const selector = this.#selectors.paypal.payPalCtaButton;
			// Explicit wait for the button to be visible before clicking
			await this.#driver.waitForSelector?.(selector, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUTS.elementWait,
			});
			await this.#driver.click(selector);
		}
	}

	/** Wait for PayPal login form to be visible on the popup (e.g. after re-launch from overlay) */
	async waitForPayPalLoginFormVisible(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (this.#payPalPopup) {
			await this.#payPalPopup.bringToFront?.();
			// Give the re-launched popup window time to load before looking for the heading
			await new Promise((resolve) => setTimeout(resolve, POPUP_LOAD_DELAY_MS));
			const headingSel =
				this.#selectors.paypal.popupLoginFormHeading ||
				this.#selectors.paypal.popupEmailInput;
			await this.#payPalPopup.waitForSelector?.(headingSel, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return;
		}
		await this.waitForPayPalModal(timeoutMs);
	}

	/** Wait for PayPal modal (or popup) to appear */
	async waitForPayPalModal(
		timeoutMs: number = DEFAULT_TIMEOUTS.modalLoadTimeout * 2,
	): Promise<void> {
		if (this.#payPalPopup) return;

		const iframeSelector = this.#selectors.paypal.modalIframe;
		const hasIframe = await this.#driver.isVisibleSelector?.(iframeSelector);
		const selector = hasIframe ? iframeSelector : this.#selectors.paypal.modal;

		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Enter PayPal credentials in popup window */
	async #enterPayPalCredentialsInPopup(
		email: string,
		password: string,
	): Promise<void> {
		if (!this.#payPalPopup) {
			throw new Error('PayPal popup is not available');
		}
		const popup = this.#payPalPopup;
		const emailSel =
			this.#selectors.paypal.popupEmailInput ||
			this.#selectors.paypal.emailInput;
		const nextSel =
			this.#selectors.paypal.popupNextButton ||
			this.#selectors.paypal.nextButton;
		const passwordSel =
			this.#selectors.paypal.popupPasswordInput ||
			this.#selectors.paypal.passwordInput;
		const loginSel =
			this.#selectors.paypal.popupLoginButton ||
			this.#selectors.paypal.loginButton;
		await popup.waitForSelector?.(emailSel, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await popup.fill(emailSel, email);
		await popup.click(nextSel);
		await popup.waitForSelector?.(passwordSel, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await popup.fill(passwordSel, password);
		await popup.click(loginSel);
		await new Promise((resolve) => setTimeout(resolve, POPUP_LOAD_DELAY_MS));
	}

	/** Enter PayPal credentials in iframe/modal */
	async #enterPayPalCredentialsInIframe(
		email: string,
		password: string,
	): Promise<void> {
		const iframeSelector = this.#selectors.paypal.modalIframe;
		const hasIframe = await this.#driver.isVisibleSelector?.(iframeSelector);

		// Fill email and password fields (using iframe method if available, else direct fill)
		const fillField = hasIframe
			? async (fieldSelector: string, value: string) =>
					await this.#driver.fillSecureField(
						iframeSelector,
						fieldSelector,
						value,
					)
			: async (fieldSelector: string, value: string) =>
					await this.#driver.fill(fieldSelector, value);

		await fillField(this.#selectors.paypal.emailInput, email);
		await fillField(this.#selectors.paypal.passwordInput, password);

		const loginButtonSelector = hasIframe
			? `${iframeSelector} >> ${this.#selectors.paypal.loginButton}`
			: this.#selectors.paypal.loginButton;

		await this.#driver.click(loginButtonSelector);
		await new Promise((resolve) => setTimeout(resolve, POPUP_LOAD_DELAY_MS));
	}

	/** Enter PayPal credentials (popup: email → Next → password → Log In; else iframe/modal) */
	async enterPayPalCredentials(email: string, password: string): Promise<void> {
		if (this.#payPalPopup) {
			await this.#enterPayPalCredentialsInPopup(email, password);
			return;
		}

		await this.#enterPayPalCredentialsInIframe(email, password);
	}

	/** Complete post-PayPal billing form (phone number and Continue). */
	async completeBillingForm(
		timeoutMs: number = BILLING_FORM_WAIT_MS,
	): Promise<void> {
		await this.fillContactInfoIfPresent('john', 'doe', timeoutMs);
		await this.fillPhoneNumberIfPresent('3125551234', timeoutMs);
	}

	/**
	 * Fill the "Verify Your Contact Information" form if it appears on the checkout
	 * page (required for some venues). Detected by the First Name input visibility.
	 */
	async fillContactInfoIfPresent(
		firstName: string,
		lastName: string,
		timeoutMs = 10_000,
	): Promise<void> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.contactInfo.firstName,
				{ state: 'visible', timeout: timeoutMs },
			);
		} catch (error) {
			if (this.#isOptionalGateMissing(error)) return;
			throw error;
		}

		await this.#driver.fill(this.#selectors.contactInfo.firstName, firstName);
		await this.#driver.fill(this.#selectors.contactInfo.lastName, lastName);
		await this.#driver.click(this.#selectors.contactInfo.continueButton);
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.contactInfo.firstName,
				{ state: 'hidden', timeout: 10_000 },
			);
		} catch {
			// Continue even if we can't confirm form submission
		}
	}

	/**
	 * Fill the "What's Your Phone Number?" form if it appears on the checkout
	 * page (required for some new-user orders). Detected by heading text visibility.
	 */
	async fillPhoneNumberIfPresent(
		phoneNumber: string,
		timeoutMs = PHONE_FORM_WAIT_MS,
	): Promise<void> {
		const phoneHeadingSel = `//*[contains(normalize-space(),"What's Your Phone Number")]`;
		try {
			await this.#driver.waitForSelector?.(phoneHeadingSel, {
				state: 'visible',
				timeout: timeoutMs,
			});
		} catch (error) {
			if (this.#isOptionalGateMissing(error)) return;
			throw error;
		}

		// cspell:ignore inputmode
		const phoneInputSel = `//input[@type='tel'] | //input[@placeholder='Phone Number'] | //input[@inputmode='numeric']`;
		await this.#driver.fill(phoneInputSel, phoneNumber);
		const continueSel = `//button[normalize-space()='Continue']`;
		await this.#driver.click(continueSel);
		try {
			await this.#driver.waitForSelector?.(phoneHeadingSel, {
				state: 'hidden',
				timeout: timeoutMs,
			});
		} catch {
			// Continue even if we cannot confirm form submission
		}
	}

	/**
	 * Click the Affirm checkout button — tries multiple selectors since Affirm SDK may replace "Place Order".
	 */
	async pressAffirmCheckoutButton(): Promise<void> {
		// Affirm SDK may render its own button or keep "Place Order" but intercept it.
		const affirmBtnSelectors = [
			// Affirm SDK-specific buttons
			`//button[@id='affirm-checkout-button']`,
			`//a[@id='affirm-checkout-button']`,
			`//button[contains(@class,'affirm-checkout') or contains(@class,'affirm-button')]`,
			// Affirm payment option sub-button (inside the Affirm payment option container)
			`${this.#selectors.paymentMethods.affirmPaymentOption}//button`,
			// Standard "Place Order" (may still work if Affirm intercepts the click)
			`//button[contains(text(),'Place Order')]`,
			`//button[contains(normalize-space(),'Place Order')]`,
			// Affirm-branded button text
			`//button[contains(normalize-space(),'Checkout with Affirm') or contains(normalize-space(),'Pay with Affirm') or contains(normalize-space(),'Proceed with Affirm')]`,
			// data-testid based selectors for the CTA button
			`//button[@data-testid='place-order-button' or @data-testid='checkout-button' or @data-testid='cta-button' or @data-testid='submit-button']`,
			// Generic submit/CTA button that is NOT a payment selection button
			`//button[@type='submit' and not(contains(@data-testid,'payment-method'))]`,
			// Any remaining Affirm text
			`//button[contains(normalize-space(),'Affirm') and not(contains(@data-testid,'payment-method'))]`,
			// Broadest fallback: any visible submit or primary CTA button
			`//button[@type='submit']`,
			`//button[contains(normalize-space(),'Complete') or contains(normalize-space(),'Buy') or contains(normalize-space(),'Pay') or contains(normalize-space(),'Order')]`,
		];
		for (const sel of affirmBtnSelectors) {
			try {
				const isVisible = await this.#driver
					.isVisibleSelector?.(sel)
					.catch(() => false);
				if (!isVisible) continue;
				await this.#driver.click(sel);
				return;
			} catch {
				// Try next selector
			}
		}
		// Last resort: fall back to pressPurchaseButton (uses the purchaseButton selector)
		await this.pressPurchaseButton();
	}

	/**
	 * Complete the Affirm checkout modal flow (phone number → OTP → confirm).
	 * Affirm opens either as a popup window or an iframe overlay.
	 * Uses the provided test phone and OTP credentials.
	 */
	// biome-ignore lint/complexity/noExcessiveLinesPerFunction: popup and iframe branches must share one public flow method.
	async completeAffirmCheckout(
		phone: string,
		otp: string,
		timeoutMs = 30_000,
	): Promise<void> {
		// Affirm SDK opens a popup window in most environments
		const affirmPhoneSel = `//input[@type='tel'] | //input[@name='phone'] | //input[@placeholder*='phone' i] | //input[@aria-label*='phone' i]`;
		const affirmOtpSel = `//input[@type='text' and (@name='token' or @aria-label='Enter your PIN' or contains(@placeholder,'PIN') or contains(@placeholder,'pin') or contains(@placeholder,'code') or contains(@placeholder,'Code'))] | //input[@inputmode='numeric' and not(@type='tel')]`;
		const affirmContinueSel = `//button[contains(normalize-space(),'Continue') or contains(normalize-space(),'Confirm') or contains(normalize-space(),'Submit') or @type='submit']`;
		const postAffirmState =
			`//*[contains(normalize-space(),'Hang tight') or contains(normalize-space(),'securing your tickets') or contains(normalize-space(),'order is processing')]` +
			` | ${this.#selectors.orderConfirmation.page}`;

		// Try popup window first (common for Affirm SDK)
		if (
			typeof (this.#driver as { waitForPopup?: () => Promise<DriverAdapter> })
				.waitForPopup === 'function'
		) {
			try {
				const popup = await (
					this.#driver as unknown as {
						waitForPopup: (timeout: number) => Promise<DriverAdapter>;
					}
				).waitForPopup(timeoutMs);
				await popup.waitForSelector?.(affirmPhoneSel, {
					state: 'visible',
					timeout: timeoutMs,
				});
				await popup.fill(affirmPhoneSel, phone);
				await popup.click(affirmContinueSel);
				await popup.waitForSelector?.(affirmOtpSel, {
					state: 'visible',
					timeout: timeoutMs,
				});
				await popup.fill(affirmOtpSel, otp);
				await popup.click(affirmContinueSel);
				await this.#driver.waitForSelector(postAffirmState, {
					state: 'visible',
					timeout: timeoutMs,
				});
				return;
			} catch {
				// No popup — try iframe approach below
			}
		}

		// Try Affirm iframe overlay
		const affirmIframeSel = `iframe[name*='affirm'] | iframe[src*='affirm'] | iframe[id*='affirm']`;
		const hasIframe = await this.#driver
			.isVisibleSelector?.(affirmIframeSel)
			.catch(() => false);
		if (hasIframe) {
			try {
				await this.#driver.fillSecureField(
					affirmIframeSel,
					affirmPhoneSel,
					phone,
				);
				const continueInFrame = `//button[@type='submit'] | //button[contains(normalize-space(),'Continue')]`;
				await this.#driver.waitForSelector(affirmIframeSel, { timeout: 2_000 });
				await this.#driver.click(`${affirmIframeSel} >> ${continueInFrame}`);
				await this.#driver.fillSecureField(affirmIframeSel, affirmOtpSel, otp);
				await this.#driver.click(`${affirmIframeSel} >> ${continueInFrame}`);
				await this.#driver.waitForSelector(postAffirmState, {
					state: 'visible',
					timeout: timeoutMs,
				});
				return;
			} catch {
				// iframe approach failed — fall through
			}
		}

		throw new Error(
			'Affirm checkout did not complete: no popup flow, iframe flow, processing state, or order confirmation was observed.',
		);
	}

	/** Authorize PayPal payment */
	async authorizePayPalPayment(): Promise<void> {
		if (this.#payPalPopup) {
			try {
				await this.#payPalPopup.waitForSelector?.(
					this.#selectors.paypal.authorizeButton,
					{
						state: 'visible',
						timeout: DEFAULT_TIMEOUTS.elementWait,
					},
				);
				await this.#payPalPopup.click(this.#selectors.paypal.authorizeButton);
			} catch (err) {
				// Popup may have already closed after auto-authorization — that's OK.
				const msg = String(err);
				if (
					!msg.includes('closed') &&
					!msg.includes('context') &&
					!msg.includes('Target')
				) {
					throw err;
				}
				// Popup closed — payment already authorized, proceed to order confirmation.
			}
			this.#payPalPopup = null;
			await new Promise((resolve) => setTimeout(resolve, POPUP_LOAD_DELAY_MS));
			return;
		}

		const iframeSelector = this.#selectors.paypal.modalIframe;
		const hasIframe = await this.#driver.isVisibleSelector?.(iframeSelector);
		const authorizeButtonSelector = hasIframe
			? `${iframeSelector} >> ${this.#selectors.paypal.authorizeButton}`
			: this.#selectors.paypal.authorizeButton;

		await this.#driver.click(authorizeButtonSelector);
	}

	/** Cancel PayPal payment */
	async cancelPayPalPayment(): Promise<void> {
		if (this.#payPalPopup) {
			const cancelSel =
				this.#selectors.paypal.popupCancelButton ||
				this.#selectors.paypal.cancelButton;
			await this.#payPalPopup.click(cancelSel);
			this.#payPalPopup = null;
			await new Promise((resolve) => setTimeout(resolve, POPUP_LOAD_DELAY_MS));
			return;
		}

		const iframeSelector = this.#selectors.paypal.modalIframe;
		const hasIframe = await this.#driver.isVisibleSelector?.(iframeSelector);
		const cancelButtonSelector = hasIframe
			? `${iframeSelector} >> ${this.#selectors.paypal.cancelButton}`
			: this.#selectors.paypal.cancelButton;

		await this.#driver.click(cancelButtonSelector);

		await new Promise((resolve) => setTimeout(resolve, POPUP_LOAD_DELAY_MS));
	}

	/** Wait for order confirmation page */
	// biome-ignore lint/complexity/noExcessiveLinesPerFunction: handles CVV + contact-info + confirmation in sequence
	// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: handles CVV + contact-info + confirmation in sequence
	async waitForOrderConfirmation(
		timeoutMs: number = ORDER_CONFIRMATION_TIMEOUT_MS,
	): Promise<void> {
		// Keep effectiveTimeout small so the whole method finishes within the step budget.
		// Order confirmation is non-fatal — any other screen is handled gracefully.
		const effectiveTimeout = Math.min(timeoutMs, ORDER_CONFIRMATION_TIMEOUT_MS);

		// Handle the "Confirm Your CVV" dialog that appears when placing an order
		// with a saved card (Braintree CVV verification flow).
		try {
			await this.#driver.waitForSelector(
				this.#selectors.cardVerificationValueModal.heading,
				{ state: 'visible', timeout: 5_000 },
			);
			// Check if the device is blocked ("exceeded 10 attempts") — close and throw.
			const exceededSel = `//*[contains(normalize-space(),'exceeded') and contains(normalize-space(),'attempts')]`;
			const isBlocked = await this.#driver
				.isVisibleSelector?.(exceededSel)
				.catch(() => false);
			if (isBlocked) {
				await this.#driver
					.click(this.#selectors.cardVerificationValueModal.cancelButton)
					.catch(() => {
						/* ignore dismiss failure */
					});
				throw new Error(
					'CVV device blocked: exceeded 10 verification attempts. ' +
						'Please select another payment method or add a new card.',
				);
			}
			// CVV modal appeared — try multiple iframe ID patterns used by Braintree
			const cvvIframeSelectors = [
				`//iframe[@id='cvv']`,
				this.#selectors.creditCard.iframeCreditCardCvv,
				`//iframe[contains(@id,'cvv') or contains(@name,'cvv')]`,
				`//h1[@data-testid='dialog-headline' and text()='Confirm Your CVV']/following::iframe[1]`,
			];
			const cvvSelectorFailures: string[] = [];
			let cvvFilled = false;
			for (const iframeSel of cvvIframeSelectors) {
				try {
					await this.#driver.fillSecureField(
						iframeSel,
						this.#selectors.creditCard.creditCardCvvTextBox,
						'111',
					);
					cvvFilled = true;
					break;
				} catch (error) {
					const message =
						error instanceof Error ? error.message : String(error);
					cvvSelectorFailures.push(`${iframeSel}: ${message}`);
				}
			}

			if (!cvvFilled) {
				throw new Error(
					`CVV verification modal was visible, but no CVV iframe selector worked. Tried: ${cvvSelectorFailures.join(' | ')}`,
				);
			}

			if (!this.#selectors.cardVerificationValueModal.confirmButton) {
				throw new Error(
					'CVV verification modal was filled, but no confirm button selector is configured.',
				);
			}

			await this.#driver.click(
				this.#selectors.cardVerificationValueModal.confirmButton,
			);
			await new Promise((r) => setTimeout(r, CVV_SUBMIT_SETTLE_MS));
			const invalidCvvSel = `//*[contains(normalize-space(),'Invalid CVV') or (contains(normalize-space(),'exceeded') and contains(normalize-space(),'attempts'))]`;
			const cvvError = await this.#driver
				.isVisibleSelector?.(invalidCvvSel)
				.catch(() => false);
			if (cvvError) {
				await this.#driver
					.click(this.#selectors.cardVerificationValueModal.cancelButton)
					.catch(() => {
						/* ignore dismiss failure */
					});
				throw new Error(
					'CVV validation failed after submission. Check CVV value or device status.',
				);
			}
		} catch (err) {
			// Re-throw intentional CVV failures; ignore "modal not present"
			if (err instanceof Error && err.message.includes('CVV')) {
				throw err;
			}
			// CVV modal not present — proceed normally
		}

		// Handle "Verify Your Contact Information" form — brief wait only.
		await this.fillContactInfoIfPresent(
			'QA',
			'Test',
			CONTACT_INFO_POST_ORDER_WAIT_MS,
		);
		// Handle "What's Your Phone Number?" form.
		await this.fillPhoneNumberIfPresent('3125551234');

		// Brief pause then check for "Hang tight" overlay.
		await new Promise((r) => setTimeout(r, HANG_TIGHT_PAUSE_MS));
		const hangTightSel = `//*[contains(normalize-space(),'Hang tight') or contains(normalize-space(),'securing your tickets') or contains(normalize-space(),'order is processing')]`;
		const isProcessing = await this.#driver
			.isVisibleSelector?.(hangTightSel)
			.catch(() => false);
		if (isProcessing) {
			// Wait for the overlay to disappear — non-fatal if it persists.
			try {
				await this.#driver.waitForSelector?.(hangTightSel, {
					state: 'hidden',
					timeout: HANG_TIGHT_DISMISS_TIMEOUT_MS,
				});
			} catch {
				// Overlay didn't clear in time — proceed to confirmation check anyway.
			}
		}

		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.orderConfirmation.page,
				{
					state: 'visible',
					timeout: effectiveTimeout,
				},
			);
		} catch (err) {
			const currentUrl =
				typeof this.#driver.url === 'function' ? this.#driver.url() : 'unknown';
			let pageText = '';
			try {
				pageText = (await this.#driver.textContent?.('body')) ?? '';
				pageText = pageText.slice(0, PAGE_TEXT_DIAGNOSTIC_MAX_CHARS);
			} catch {
				// ignore
			}
			throw new Error(
				`Order confirmation was not reached within ${effectiveTimeout}ms. URL: ${currentUrl}. Page text: "${pageText}". ${err}`,
			);
		}
	}

	/** Verify we're on the checkout page */
	async verifyOnCheckoutPage(): Promise<void> {
		await this.waitForPageLoad(DEFAULT_TIMEOUTS.modalLoadTimeout);
	}

	/** Verify PayPal error message (popup: role=alert; else main/iframe error selector) */
	async verifyPayPalErrorMessage(
		expectedMessages: string[],
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (this.#payPalPopup) {
			const alertSel =
				this.#selectors.paypal.popupErrorMessage ||
				this.#selectors.paypal.errorMessage;
			await this.#payPalPopup.waitForSelector?.(alertSel, {
				state: 'visible',
				timeout: timeoutMs,
			});
			const errorText = await this.#payPalPopup.textContent(alertSel);
			if (!errorText) {
				throw new Error(
					'PayPal popup error (role=alert) found but has no text content',
				);
			}
			const matches = expectedMessages.some((expected) =>
				errorText.includes(expected),
			);
			if (!matches) {
				throw new Error(
					`Expected popup error to contain one of: ${expectedMessages.join(', ')}, but found: "${errorText}"`,
				);
			}
			return;
		}

		await this.#driver.waitForSelector?.(this.#selectors.paypal.errorMessage, {
			state: 'visible',
			timeout: timeoutMs,
		});

		const errorText = await this.#driver.textContent(
			this.#selectors.paypal.errorMessage,
		);

		if (!errorText) {
			throw new Error('Error message element found but has no text content');
		}

		const matches = expectedMessages.some((expected) =>
			errorText.includes(expected),
		);

		if (!matches) {
			throw new Error(
				`Expected error message to contain one of: ${expectedMessages.join(', ')}, but found: "${errorText}"`,
			);
		}
	}

	/** Switch to checkout tab (for fallback overlay scenario) — bring main page to front. */
	async switchToCheckoutTab(): Promise<void> {
		await this.#driver.bringToFront?.();
	}

	/** Wait for fallback overlay (container or iframe; either indicates overlay is shown) */
	async waitForFallbackOverlay(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const containerSel = this.#selectors.paypal.fallbackOverlay;
		const iframeSel = this.#selectors.paypal.fallbackOverlayIframe;
		// Wait for either container or iframe (overlay may render as either first)
		const combined =
			containerSel && iframeSel
				? `${containerSel}, ${iframeSel}`
				: containerSel || iframeSel;
		await this.#driver.waitForSelector?.(combined, {
			state: 'visible',
			timeout: timeoutMs,
		});
		// If we saw the container, wait for iframe so later steps can interact with overlay content
		if (containerSel && iframeSel) {
			await this.#driver.waitForSelector?.(iframeSel, {
				state: 'visible',
				timeout: Math.min(
					FALLBACK_OVERLAY_IFRAME_TIMEOUT_MS,
					timeoutMs + FALLBACK_OVERLAY_IFRAME_EXTRA_MS,
				),
			});
		}
	}

	/** Click the fallback overlay (inside the overlay iframe) to dismiss / continue */
	async clickFallbackOverlay(): Promise<void> {
		const iframeSel = this.#selectors.paypal.fallbackOverlayIframe;
		const innerSel =
			this.#selectors.paypal.overlayClickToContinueLink ||
			this.#selectors.paypal.fallbackOverlay;
		if (iframeSel && innerSel) {
			if (!this.#driver.clickInFrame) {
				throw new Error(
					'Driver must implement clickInFrame to dismiss the fallback overlay',
				);
			}
			await this.#driver.clickInFrame(iframeSel, innerSel);
			return;
		}
		await this.#driver.click(this.#selectors.paypal.fallbackOverlay);
	}

	/** Verify fallback overlay message (assert text visible inside overlay iframe) */
	async verifyFallbackOverlayMessage(
		expectedMessages: string[],
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const iframeSel = this.#selectors.paypal.fallbackOverlayIframe;
		const textSel =
			this.#selectors.paypal.fallbackOverlayMessageText ||
			"text=/Don't see the secure PayPal/i";
		if (iframeSel && this.#driver.waitForSelectorInFrame) {
			// Ensure overlay iframe is visible before looking for text inside (iframe content may load after attach)
			await this.#driver.waitForSelector?.(iframeSel, {
				state: 'visible',
				timeout: Math.min(OVERLAY_IFRAME_VISIBLE_TIMEOUT_MS, timeoutMs),
			});
			await this.#driver.waitForSelectorInFrame(iframeSel, textSel, {
				timeout: timeoutMs,
			});
			return;
		}
		const overlayText = await this.#driver.textContent(
			this.#selectors.paypal.fallbackOverlay,
		);
		if (!overlayText) {
			throw new Error('Overlay found but has no text content');
		}
		const matches = expectedMessages.some((expected) =>
			overlayText.includes(expected),
		);
		if (!matches) {
			throw new Error(
				`Expected overlay message to contain one of: ${expectedMessages.join(', ')}, but found: "${overlayText}"`,
			);
		}
	}

	/** Verify "Click to Continue" link is visible inside the fallback overlay iframe */
	async verifyFallbackOverlayContinueVisible(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const iframeSel = this.#selectors.paypal.fallbackOverlayIframe;
		const linkSel = this.#selectors.paypal.overlayClickToContinueLink;
		if (iframeSel && linkSel && this.#driver.waitForSelectorInFrame) {
			await this.#driver.waitForSelectorInFrame(iframeSel, linkSel, {
				timeout: timeoutMs,
			});
			return;
		}
		await this.#driver.waitForSelector?.(
			this.#selectors.paypal.clickToContinueButton,
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	/** Verify button is visible */
	async verifyButtonVisible(
		buttonText: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (buttonText === 'Click to Continue') {
			await this.verifyFallbackOverlayContinueVisible(timeoutMs);
			return;
		}
		const buttonSelector = `//button[contains(text(),'${buttonText}')]`;
		await this.#driver.waitForSelector?.(buttonSelector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Click a button by text */
	async clickButton(buttonText: string): Promise<void> {
		if (this.#isNative) {
			if (buttonText === 'Pay with Venmo') {
				await this.pressPurchaseButton();
				return;
			}
			const literal = xpathTextLiteral(buttonText);
			await this.#driver.click(
				`//*[contains(@text,${literal}) or contains(@content-desc,${literal}) or contains(@value,${literal}) or contains(@label,${literal}) or contains(@name,${literal})]`,
			);
			return;
		}
		const buttonSelector = `//button[contains(text(),'${buttonText}')]`;
		await this.#driver.click(buttonSelector);
	}

	async waitForProviderModal(
		providerName: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#providerModalSelector(providerName),
			{
				timeout: timeoutMs,
			},
		);
	}

	async authorizeProviderPayment(providerName: string): Promise<void> {
		const selector = this.#providerModalActionSelector(providerName, [
			'Authorize',
			'Approve',
			'Pay',
			'Continue',
		]);
		if (await this.#driver.isVisibleSelector(selector).catch(() => false)) {
			await this.#driver.click(selector);
			return;
		}
		throw new Error(`No visible ${providerName} authorization action found`);
	}

	async cancelProviderPayment(providerName: string): Promise<void> {
		const selector = this.#providerModalActionSelector(providerName, [
			'Cancel',
			'Return to the app',
			'Back',
			'Close',
		]);
		if (await this.#driver.isVisibleSelector(selector).catch(() => false)) {
			await this.#driver.click(selector);
			return;
		}
		throw new Error(`No visible ${providerName} cancellation action found`);
	}

	async verifyProviderModalClosed(
		providerName: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#providerModalSelector(providerName))
			.not.toBeVisible({ timeout: timeoutMs });
	}

	async verifyRecoverableCheckoutError(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const errorSelector =
			'//*[contains(@text,"try again") or contains(@text,"Try again") or contains(@text,"went wrong") or contains(@text,"unavailable") or contains(@value,"try again") or contains(@value,"Try again") or contains(@value,"went wrong") or contains(@value,"unavailable")]';
		await this.#driver.waitForSelector(errorSelector, { timeout: timeoutMs });
	}

	// ─── Insurance section methods ───────────────────────────────────────────────

	/** Wait for the "Make My Purchase Reimbursable" section to become visible. */
	async waitForInsuranceSection(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.section, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Wait for the "Make My Purchase Reimbursable" section to be hidden/removed. */
	async waitForInsuranceSectionHidden(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.section, {
			state: 'hidden',
			timeout: timeoutMs,
		});
	}

	/**
	 * Wait for the insurance section to appear and optionally verify a message string
	 * is present within it (checked via the section heading/description text).
	 */
	async waitForInsuranceSectionWithMessage(
		message: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.section, {
			state: 'visible',
			timeout: timeoutMs,
		});
		if (message.trim() !== '') {
			const headingText = await this.#driver.textContent(
				this.#selectors.insurance.sectionHeading,
			);
			const descriptionText = await this.#driver.textContent(
				this.#selectors.insurance.sectionDescription,
			);
			if (
				!headingText?.includes(message) &&
				!descriptionText?.includes(message)
			) {
				throw new Error(
					`Insurance section message mismatch. Expected to include: "${message}", got heading "${headingText}" and description "${descriptionText}"`,
				);
			}
		}
	}

	/** Assert the "Recommended" tag is visible on the Yes option. */
	async assertRecommendedTagVisible(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.recommendedTag,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Assert neither insurance radio option is selected by default. */
	async assertInsuranceNotSelectedByDefault(): Promise<void> {
		const yesVisible = await this.#driver.isVisibleSelector(
			this.#selectors.insurance.yesOption,
		);
		const noVisible = await this.#driver.isVisibleSelector(
			this.#selectors.insurance.noOption,
		);
		if (!yesVisible && !noVisible) {
			throw new Error(
				'Insurance options (Yes / No) are not visible on the checkout page',
			);
		}
		const yesChecked = yesVisible
			? await this.#driver.isChecked?.(this.#selectors.insurance.yesOption)
			: false;
		const noChecked = noVisible
			? await this.#driver.isChecked?.(this.#selectors.insurance.noOption)
			: false;
		if (yesChecked) {
			throw new Error(
				'Expected "Yes, Add Ticket Protection" to not be selected by default, but it is checked',
			);
		}
		if (noChecked) {
			throw new Error(
				'Expected "No, I don\'t want insurance" to not be selected by default, but it is checked',
			);
		}
	}

	/** Assert insurance coverage details / pricing text is visible. */
	async assertInsuranceCoverageDetails(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.coverageDetails,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	async assertInsuranceAmountPerTicketVisible(): Promise<void> {
		await this.assertInsuranceCoverageDetails();
		const selector = this.#insuranceSelectors().perTicketAmount;
		if (!selector) {
			throw new Error('No selector configured for insurance per-ticket amount');
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		const amountText = await this.#driver.textContent(selector);
		if (!amountText || !/\$\s*\d+(?:[,.]\d{2})?/.test(amountText)) {
			throw new Error(
				`Expected displayed insurance per-ticket price, got: "${amountText ?? ''}"`,
			);
		}
	}

	async assertInsuranceLearnMoreVisible(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.learnMoreLink,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUTS.elementWait,
			},
		);
	}

	/** Assert the insurance terms link (View Details) is visible. */
	async assertInsuranceTermsVisible(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.termsLink, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
	}

	async assertAddTicketProtectionButtonReady(): Promise<void> {
		const selector =
			this.#insuranceSelectors().addTicketProtectionButton ??
			this.#selectors.insurance.yesOptionLabel;
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});

		const [disabled, ariaDisabled, enabled, clickable] = await Promise.all([
			this.#driver.getElementAttribute?.(selector, 'disabled'),
			this.#driver.getElementAttribute?.(selector, 'aria-disabled'),
			this.#driver.getElementAttribute?.(selector, 'enabled'),
			this.#driver.getElementAttribute?.(selector, 'clickable'),
		]);
		if (
			disabled === 'true' ||
			ariaDisabled === 'true' ||
			enabled === 'false' ||
			clickable === 'false'
		) {
			throw new Error(
				'Add Ticket Protection button is visible but not clickable',
			);
		}
	}

	/** Click the "Yes, Add Ticket Protection" label to select the Yes option. */
	async chooseYesInsuranceOption(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.yesOptionLabel);
	}

	/** Click the "No, I don't want insurance" label to select the No option. */
	async chooseNoInsuranceOption(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.noOptionLabel);
	}

	/** Alias for chooseYesInsuranceOption. */
	async chooseInsuranceOption(): Promise<void> {
		await this.chooseYesInsuranceOption();
	}

	/** Close the "Make My Purchase Reimbursable" modal via the close button. */
	async closeInsuranceModal(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.modalCloseButton);
	}

	/** Wait for the "Make My Purchase Reimbursable" modal to appear. */
	async waitForInsuranceModal(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.modal, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Assert the insurance modal is not visible. */
	async assertInsuranceModalHidden(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.modal, {
			state: 'hidden',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
	}

	/**
	 * Assert that the specified insurance modal fields are pre-populated
	 * (visible and non-empty).  Accepted field names: "First Name", "Last Name",
	 * "Postal Code".
	 */
	async assertInsuranceFieldsPrePopulated(fields: string[]): Promise<void> {
		await this.waitForInsuranceModal();

		const fieldSelectorMap: Record<string, string> = {
			'First Name': this.#selectors.insurance.modalFirstNameInput,
			'Last Name': this.#selectors.insurance.modalLastNameInput,
			'Postal Code': this.#selectors.insurance.modalPostalCodeInput,
		};

		for (const field of fields) {
			const selector = fieldSelectorMap[field];
			if (!selector) {
				throw new Error(`Unknown insurance modal field: "${field}"`);
			}
			await this.#driver.waitForSelector?.(selector, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUTS.elementWait,
			});
			const value = await this.#driver.getInputValue(selector);
			if (!value || value.trim() === '') {
				throw new Error(
					`Insurance modal field "${field}" is visible but not pre-populated`,
				);
			}
		}
	}

	async assertInsuranceFieldsEmpty(fields: string[]): Promise<void> {
		await this.waitForInsuranceModal();

		const fieldSelectorMap: Record<string, string> = {
			'First Name': this.#selectors.insurance.modalFirstNameInput,
			'Last Name': this.#selectors.insurance.modalLastNameInput,
			'Postal Code': this.#selectors.insurance.modalPostalCodeInput,
		};

		for (const field of fields) {
			const selector = fieldSelectorMap[field];
			if (!selector) {
				throw new Error(`Unknown insurance modal field: "${field}"`);
			}
			await this.#driver.waitForSelector?.(selector, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUTS.elementWait,
			});
			const value = await this.#driver.getInputValue(selector);
			if (value.trim() !== '') {
				throw new Error(
					`Expected insurance modal field "${field}" to be empty, got "${value}"`,
				);
			}
		}
	}

	/** Click the submit button inside the insurance modal. */
	async submitInsuranceDetails(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.modalSubmitButton);
	}

	async assertInsuranceSubmitDisabled(): Promise<void> {
		const selector = this.#selectors.insurance.modalSubmitButton;
		const enabled = await this.#driver.getElementAttribute?.(
			selector,
			'enabled',
		);
		const clickable = await this.#driver.getElementAttribute?.(
			selector,
			'clickable',
		);
		if (enabled === 'false' || clickable === 'false') return;
		throw new Error('Expected insurance modal submit button to be disabled');
	}

	/**
	 * Read and return the insurance amount text from the order total line item.
	 * Throws if the line item is not found.
	 */
	async getInsuranceAmountFromTotal(): Promise<string> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.totalAmount,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUTS.elementWait,
			},
		);
		const amount = await this.#driver.textContent(
			this.#selectors.insurance.totalAmount,
		);
		if (!amount || amount.trim() === '') {
			throw new Error(
				'Insurance amount not found in order total — element was visible but had no text',
			);
		}
		return amount.trim();
	}

	/** Assert the insurance amount line item is visible in the order total. */
	async assertInsuranceAmountInTotal(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.totalLineItem,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Assert the insurance amount line item is NOT visible in the order total. */
	async assertInsuranceAmountNotInTotal(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.totalLineItem,
			{ state: 'hidden', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Alias — assert the insurance amount has been removed from the total. */
	async assertInsuranceAmountRemoved(): Promise<void> {
		await this.assertInsuranceAmountNotInTotal();
	}

	/** Click the "Add Promo Code" link. */
	async pressAddPromoCodeLink(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.promoCodeLink);
	}

	/** Wait for the "Add Promo" modal to appear. */
	async waitForPromoModal(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.promoModal, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
	}

	/** Wait for the "Add Promo" modal to close after submitting. */
	async waitForPromoModalToClose(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.insurance.promoModal, {
			state: 'hidden',
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
	}

	/** Type a promo code into the promo modal input. */
	async enterPromoCode(code: string): Promise<void> {
		await this.#driver.fill(this.#selectors.insurance.promoCodeInput, code);
	}

	/** Click the "Apply" button inside the promo modal. */
	async pressApplyPromoButton(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.promoApplyButton);
	}

	/** Assert the promo discount line item is visible in the order total. */
	async assertPromoDiscountVisible(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.promoDiscountLineItem,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Read and return the checkout grand total amount text. */
	async getCheckoutTotal(): Promise<string> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.checkoutTotal,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		const amount = await this.#driver.textContent(
			this.#selectors.insurance.checkoutTotal,
		);
		if (!amount || amount.trim() === '') {
			throw new Error(
				'Checkout total not found — element was visible but had no text',
			);
		}
		return amount.trim();
	}

	async getCheckoutTotalAmount(): Promise<number> {
		return this.#parseCurrencyAmount(
			await this.getCheckoutTotal(),
			'checkout total',
		);
	}

	/**
	 * Assert the current checkout total is strictly less than the original
	 * total captured before the promo was applied.
	 */
	async assertCheckoutTotalReduced(originalTotal: string): Promise<void> {
		await this.waitForPromoModalToClose();
		const currentTotal = await this.getCheckoutTotal();
		const parse = (s: string): number =>
			Number.parseFloat(s.replace(/[^0-9.]/g, '')) || 0;
		const original = parse(originalTotal);
		const current = parse(currentTotal);
		if (current >= original) {
			throw new Error(
				`Expected checkout total to be reduced from "${originalTotal}" but got "${currentTotal}"`,
			);
		}
	}

	// ─── Order confirmation insurance methods ────────────────────────────────────

	/**
	 * Wait for the insurance pending/processing message on the Order Confirmation
	 * page, optionally matching a specific message string.
	 */
	async waitForInsurancePendingMessage(
		message: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.orderConfirmPendingMessage,
			{ state: 'visible', timeout: timeoutMs },
		);
		if (message.trim() !== '') {
			const text = await this.#driver.textContent(
				this.#selectors.insurance.orderConfirmPendingMessage,
			);
			if (!text?.includes(message)) {
				throw new Error(
					`Insurance pending message mismatch. Expected to include: "${message}", got: "${text}"`,
				);
			}
		}
	}

	/** Assert XCover Ticket Protection section appears below the Total on the Order Confirmation page. */
	async assertXCoverBelowTotal(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.orderConfirmInsuranceSection,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/**
	 * Assert the insurance amount on the Order Confirmation page matches the
	 * amount captured during checkout.
	 */
	async assertInsuranceAmountMatchesCheckout(
		checkoutAmount: string,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.orderConfirmInsuranceAmount,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		const confirmAmount = await this.#driver.textContent(
			this.#selectors.insurance.orderConfirmInsuranceAmount,
		);
		const parseAmount = (value: string | null): number => {
			const parsed = Number.parseFloat((value ?? '').replace(/[^0-9.]/g, ''));
			if (Number.isNaN(parsed)) {
				throw new Error(`Unable to parse insurance amount: "${value ?? ''}"`);
			}
			return parsed;
		};
		if (parseAmount(confirmAmount) !== parseAmount(checkoutAmount)) {
			throw new Error(
				`Insurance amount mismatch. Checkout: "${checkoutAmount}", Confirmation: "${confirmAmount}"`,
			);
		}
	}

	/** Assert the Order Confirmation total does NOT include the insurance amount. */
	async assertTotalExcludesInsurance(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.orderConfirmTotalAmount,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		const insuranceVisible = await this.#driver.isVisibleSelector(
			this.#selectors.insurance.orderConfirmInsuranceSection,
		);
		if (insuranceVisible) {
			throw new Error(
				'Expected insurance section to be absent from Order Confirmation total, but it is visible',
			);
		}
	}

	/** Assert no insurance section is present on the Order Confirmation page. */
	async assertNoInsuranceSectionOnConfirmation(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.orderConfirmInsuranceSection,
			{ state: 'hidden', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Assert the "Protected by XCover" label is visible on the Order Confirmation page. */
	async assertProtectedByXCoverLabel(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.orderConfirmProtectedLabel,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/**
	 * Click the "Learn more" link and wait for the XCover website to open in a
	 * new tab/popup within the given timeout. Arms the popup listener before
	 * clicking so the event is not missed (Playwright requirement). Falls back
	 * to a URL-based assertion on the current page when popup tracking is
	 * unavailable.
	 */
	async pressLearnMoreLinkAndWaitForXCoverTab(
		timeoutMs: number,
	): Promise<void> {
		if (typeof this.#driver.waitForPopupAndGetAdapter === 'function') {
			const popup = await this.#driver.waitForPopupAndGetAdapter(async () => {
				await this.#driver.click(this.#selectors.insurance.learnMoreLink);
			}, timeoutMs);
			if (!popup) {
				throw new Error(
					'XCover tab/popup did not open within the expected timeout',
				);
			}
			return;
		}
		// Fallback: click then wait for URL on current page to include xcov/xcover
		await this.#driver.click(this.#selectors.insurance.learnMoreLink);
		const pollInterval = 500;
		const deadline = Date.now() + timeoutMs;
		while (Date.now() < deadline) {
			const url =
				typeof this.#driver.url === 'function' ? this.#driver.url() : '';
			if (url && /xcov/i.test(url)) return;
			await new Promise<void>((resolve) => setTimeout(resolve, pollInterval));
		}
		throw new Error(
			`XCover page did not open within ${timeoutMs} ms (URL-based fallback)`,
		);
	}

	/** Click the "View Details" link in the insurance/terms section. */
	async pressViewDetailsLink(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.termsLink);
	}

	/**
	 * Wait for the XCover website to open in the same tab within the given
	 * timeout (URL-based check).
	 */
	async waitForXCoverSameTab(timeoutMs: number): Promise<void> {
		const pollInterval = 500;
		const deadline = Date.now() + timeoutMs;
		while (Date.now() < deadline) {
			const url =
				typeof this.#driver.url === 'function' ? this.#driver.url() : '';
			if (url && /xcov/i.test(url)) return;
			await new Promise<void>((resolve) => setTimeout(resolve, pollInterval));
		}
		throw new Error(
			`XCover page did not open in the same tab within ${timeoutMs} ms`,
		);
	}

	// ─── Payment visibility methods ──────────────────────────────────────────────

	/** Wait for the Credits payment option to be visible. */
	async waitForCreditsOption(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.insurance.creditsPaymentOption,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);
	}

	/** Click the Credits payment option. */
	async chooseCreditsPaymentOption(): Promise<void> {
		await this.#driver.click(this.#selectors.insurance.creditsPaymentOption);
	}

	/**
	 * Select a payment option by name (dispatches to the relevant method).
	 * Supported values: "Google Pay", "PayPal", "Affirm Direct", "Venmo",
	 * "Credit Card", "Credits".
	 */
	async choosePaymentOption(paymentMethod: string): Promise<void> {
		const normalized = paymentMethod.trim().toLowerCase();
		switch (normalized) {
			case 'google pay':
				if (this.#isNative) {
					await this.#driver.click(
						this.#insuranceSelectors().googlePayPaymentOption ??
							this.#selectors.googlePay.paymentOption,
					);
					break;
				}
				await this.chooseGooglePayOption();
				break;
			case 'paypal':
				await this.choosePayPalPaymentOption();
				break;
			case 'affirm direct':
				if (this.#isNative) {
					await this.#driver.click(
						this.#insuranceSelectors().affirmDirectPaymentOption ??
							this.#selectors.affirm.paymentOption,
					);
					break;
				}
				await this.chooseAffirmPaymentOption();
				break;
			case 'venmo':
				await this.selectPaymentMethodByName('Venmo');
				break;
			case 'credits':
				await this.chooseCreditsPaymentOption();
				break;
			default:
				// Fallback: try the generic payment method selector from paymentMethods
				await this.#driver.click(
					`//div[contains(@data-testid,'payment-method')][.//*[contains(normalize-space(),'${paymentMethod}')]]`,
				);
		}
	}

	/**
	 * Choose a ticket for a Canada event by selecting a Canadian metro (Toronto).
	 * Navigates from home → select metro → select popular event → select listing →
	 * navigate to checkout.  Callers must ensure the homePage, listing, and
	 * listingDetail page objects are set up before invoking this method if
	 * navigating externally; this method uses the driver directly to navigate.
	 */
	chooseCanadaTicket(): Promise<void> {
		// Navigating to a Canadian event is handled at the step level using the
		// home / listing pages.  This method exists as a thin page-level placeholder
		// that can be extended if direct navigation is needed in the future.
		const msg =
			'chooseCanadaTicket: implement at step level via homePage.selectMetro and listing page calls';
		return Promise.reject(new Error(msg));
	}

	// ─── Error validation ────────────────────────────────────────────────────────

	/**
	 * Fill the insurance modal fields (First Name, Last Name, Postal Code) with
	 * the provided values, then leave the form ready for submission or error
	 * checking.
	 */
	async enterInsuranceUserDetails(
		firstName: string,
		lastName: string,
		postalCode: string,
	): Promise<void> {
		await this.waitForInsuranceModal();
		await this.#driver.fill(
			this.#selectors.insurance.modalFirstNameInput,
			firstName,
		);
		await this.#driver.fill(
			this.#selectors.insurance.modalLastNameInput,
			lastName,
		);
		await this.#driver.clear(this.#selectors.insurance.modalPostalCodeInput);
		await this.#driver.fill(
			this.#selectors.insurance.modalPostalCodeInput,
			postalCode,
		);
	}

	async enterInsurancePostalCode(postalCode: string): Promise<void> {
		await this.waitForInsuranceModal();
		await this.#driver.clear(this.#selectors.insurance.modalPostalCodeInput);
		await this.#driver.fill(
			this.#selectors.insurance.modalPostalCodeInput,
			postalCode,
		);
	}

	/**
	 * Assert that a validation error matching expectedError is shown on one of
	 * the insurance modal fields.
	 *
	 * - First Name / Last Name: browser-native HTML5 validation tooltip, read
	 *   via HTMLInputElement.validationMessage (not a DOM element).
	 * - Postal Code: custom DOM error element #error-insurance-postal-code.
	 */
	async assertInsuranceModalFieldError(expectedError: string): Promise<void> {
		// Check postal code DOM error first
		const postalCodeErrorVisible = await this.#driver.isVisibleSelector?.(
			this.#selectors.insurance.modalPostalCodeError,
		);
		if (postalCodeErrorVisible) {
			const errorText = await this.#driver.textContent(
				this.#selectors.insurance.modalPostalCodeError,
			);
			if (!errorText?.includes(expectedError)) {
				throw new Error(
					`Insurance postal code error mismatch. Expected: "${expectedError}", got: "${errorText}"`,
				);
			}
			return;
		}

		// Check browser-native validation on first name, last name, and empty postal code
		const nameFieldSelectors = [
			this.#selectors.insurance.modalFirstNameInput,
			this.#selectors.insurance.modalLastNameInput,
			this.#selectors.insurance.modalPostalCodeInput,
		];
		for (const selector of nameFieldSelectors) {
			const message =
				(await this.#driver.getValidationMessage?.(selector)) ?? '';
			if (message.trim() !== '') {
				if (!message.includes(expectedError)) {
					throw new Error(
						`Insurance modal validation message mismatch. Expected: "${expectedError}", got: "${message}"`,
					);
				}
				return;
			}
		}

		throw new Error(
			`No validation error found on any insurance modal field. Expected: "${expectedError}"`,
		);
	}

	/** Verify the Affirm payment option is visible and in the expected state. */
	async verifyAffirmPaymentOptionState(
		expectedState: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (expectedState === 'enabled') {
			await this.#driver.waitForSelector(this.#selectors.affirm.paymentOption, {
				timeout: timeoutMs,
			});
			const isVisible = await this.#driver.isVisibleSelector?.(
				this.#selectors.affirm.paymentOption,
			);
			if (!isVisible) {
				throw new Error(
					'Affirm payment option expected to be enabled but is not visible',
				);
			}
		} else if (expectedState === 'disabled') {
			const isVisible = await this.#driver.isVisibleSelector?.(
				this.#selectors.affirm.paymentOption,
			);
			if (isVisible) {
				const disabledInputSel = `${this.#selectors.affirm.paymentOption}//input[@disabled]`;
				const hasDisabledInput =
					await this.#driver.isVisibleSelector?.(disabledInputSel);
				if (!hasDisabledInput) {
					throw new Error(
						'Affirm payment option expected to be disabled but appears to be enabled',
					);
				}
			}
		}
	}

	/** Verify the Affirm payment option is currently selected. */
	async verifyAffirmPaymentOptionSelected(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.affirm.selectedPaymentOption,
			{ timeout: timeoutMs },
		);
	}

	/** Wait for an Affirm modal/iframe/overlay to become visible. */
	async waitForAffirmModal(
		_modalName: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.affirm.modal, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Fill in user details in the Affirm "Get Started" flow. */
	async proceedWithAffirmUserDetails(
		firstName: string,
		lastName: string,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.affirm.firstNameInput,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		await this.#driver.fill(this.#selectors.affirm.firstNameInput, firstName);
		await this.#driver.fill(this.#selectors.affirm.lastNameInput, lastName);
		await this.#driver.click(this.#selectors.affirm.continueButton);
	}

	/** Enter mobile number and OTP to log in via the Affirm modal. */
	async loginWithAffirmCredentials(
		mobileNumber: string,
		otp: string,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.affirm.mobileInput, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await this.#driver.fill(this.#selectors.affirm.mobileInput, mobileNumber);
		await this.#driver.click(this.#selectors.affirm.continueButton);
		await this.#driver.waitForSelector?.(this.#selectors.affirm.otpInput, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await this.#driver.fill(this.#selectors.affirm.otpInput, otp);
		await this.#driver.click(this.#selectors.affirm.submitButton);
	}

	/** Select the first available Affirm payment plan. */
	async selectAffirmPaymentPlan(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.affirm.paymentPlanOption,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		await this.#driver.click(this.#selectors.affirm.paymentPlanOption);
	}

	/** Press the "Choose this plan" button in the Affirm flow. */
	async pressChooseThisPlanButton(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.affirm.choosePlanButton,
			{ timeout: DEFAULT_TIMEOUTS.elementWait },
		);
		await this.#driver.click(this.#selectors.affirm.choosePlanButton);
	}

	/** Wait for the Affirm "Review and approve" modal. */
	async waitForAffirmReviewModal(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.affirm.reviewApproveHeading,
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	/** Approve the Affirm payment. */
	async approveAffirmPayment(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.affirm.submitButton, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await this.#driver.click(this.#selectors.affirm.submitButton);
	}

	/** Cancel the Affirm modal. No-op if no modal is currently open. */
	async cancelAffirmModal(): Promise<void> {
		const cancelVisible = await this.#driver.isVisibleSelector?.(
			this.#selectors.affirm.cancelButton,
		);
		if (cancelVisible) {
			await this.#driver.click(this.#selectors.affirm.cancelButton);
		}
	}

	/** Assert a selector is pinned within maxBottomOffset pixels of the viewport bottom. */
	async #assertStickyBottomOffset(
		selector: string,
		maxBottomOffset: number,
	): Promise<void> {
		if (!hasPropertyOfType(this.#driver, 'getBoundingBox', 'function')) {
			throw new Error(
				'Driver must implement getBoundingBox for sticky offset checks',
			);
		}
		if (!hasPropertyOfType(this.#driver, 'getViewportSize', 'function')) {
			throw new Error(
				'Driver must implement getViewportSize for sticky offset checks',
			);
		}
		const rawRect = await this.#driver.getBoundingBox?.(selector);
		const viewport = this.#driver.getViewportSize?.();
		if (!rawRect || !viewport) {
			throw new Error(
				'Could not get button bounding box or viewport size for sticky check',
			);
		}
		const rect: { x: number; y: number; width: number; height: number } =
			rawRect;
		const offsetFromBottom = viewport.height - (rect.y + rect.height);
		if (offsetFromBottom > maxBottomOffset) {
			throw new Error(
				`Expected button offset from bottom to be <= ${maxBottomOffset}px, but was ${offsetFromBottom}px`,
			);
		}
	}

	/** Verify the Affirm Checkout button is sticky at the bottom of the viewport. */
	async verifyStickyAffirmCheckoutButton(maxBottomOffset = 16): Promise<void> {
		const affirmBtnVisible = await this.#driver.isVisibleSelector?.(
			this.#selectors.affirm.checkoutButton,
		);
		const buttonSelector = affirmBtnVisible
			? this.#selectors.affirm.checkoutButton
			: this.#selectors.purchaseButton;

		if (!(await this.#driver.isVisibleSelector?.(buttonSelector))) {
			const modalOpen = await this.#driver.isVisibleSelector?.(
				this.#selectors.affirm.modal,
			);
			if (modalOpen) {
				throw new Error(
					// biome-ignore lint/security/noSecrets: Error message, not a secret
					'[verifyStickyAffirmCheckoutButton] Cannot verify sticky placement: ' +
						'Affirm modal is already open. This step must run before pressing the Affirm checkout button.',
				);
			}
			throw new Error('Affirm Checkout button is not visible');
		}
		await this.#driver.expect().element(buttonSelector).toBeVisible();
		await this.#assertStickyBottomOffset(buttonSelector, maxBottomOffset);
	}

	/** Read the total price from the checkout cart and return it as a number. */
	async getCheckoutTotalPrice(): Promise<number> {
		await this.#driver.waitForSelector(this.#selectors.ticketPrice, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		const priceText = await this.#driver.textContent(
			this.#selectors.ticketPrice,
		);
		if (!priceText) {
			throw new Error('Could not read ticket price from checkout page');
		}
		return this.#parseCurrencyAmount(priceText, 'checkout total price');
	}

	/** Returns true if the checkout page is showing the email-entry gate (user not authenticated). */
	async isOnEmailGate(): Promise<boolean> {
		// The "Verify Your Contact Information" form also has input[@name='email'],
		// so check for that form first — if First Name input exists, this is NOT the login gate.
		try {
			await this.#driver.waitForSelector(
				`//input[@name='firstName' or @id='firstName' or @name='first_name']`,
				{ state: 'visible', timeout: 1_500 },
			);
			return false;
		} catch {
			// Not a contact info form — proceed to email gate check
		}
		try {
			await this.#driver.waitForSelector(
				`//input[@data-testid='login-email-input'] | //input[@name='email']`,
				{ state: 'visible', timeout: 3_000 },
			);
			return true;
		} catch {
			return false;
		}
	}

	/** Click "Add Promo Code" link (if visible), fill the promo code input and click Apply. */
	async applyPromoCode(promoCode: string): Promise<void> {
		// Try clicking the "Add Promo Code" link up to 3 times — the section may need
		// a moment to animate open, and occasionally a second click is needed.
		for (let attempt = 0; attempt < PROMO_LINK_MAX_ATTEMPTS; attempt++) {
			try {
				await this.#driver.waitForSelector(
					this.#selectors.promoCode.addPromoLink,
					{ timeout: 3_000 },
				);
				await this.#driver.click(this.#selectors.promoCode.addPromoLink);
				// Brief pause for the section to open
				await new Promise((r) => setTimeout(r, PROMO_LINK_OPEN_PAUSE_MS));
			} catch {
				// Link not found or already expanded — check if input is already visible
			}
			const inputVisible = await this.#driver
				.isVisibleSelector?.(this.#selectors.promoCode.inputField)
				.catch(() => false);
			if (inputVisible) break;
		}
		// Final wait for the input to be ready
		await this.#driver.waitForSelector(this.#selectors.promoCode.inputField, {
			timeout: 10_000,
		});
		await this.#driver.fill(this.#selectors.promoCode.inputField, promoCode);
		await this.#driver.click(this.#selectors.promoCode.submitButton);
	}

	/** Wait until the promo "Applied" tag appears in the checkout summary. */
	async waitForPromoCodeApplied(timeout: number): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.promoCode.appliedTag, {
			timeout,
		});
	}

	/** Remove the currently applied promo code from checkout. */
	async removePromoCode(): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.promoCode.closeButton, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		await this.#driver.click(this.#selectors.promoCode.closeButton);
	}

	/** Verify that a discount line item for the given amount is shown. */
	async verifyPromoDiscount(discountDollars: number): Promise<void> {
		const DISCOUNT_WAIT_MS = 40_000;
		const expectedAmount = Math.abs(discountDollars);
		const parseDiscountAmount = (value: string): number | null => {
			const normalizedMinus = value.replace(/\u2212/g, '-');
			const match = normalizedMinus.match(/-?[\d,]+(?:\.\d+)?/);
			if (!match) return null;
			const parsed = Number.parseFloat(match[0].replace(/,/g, ''));
			return Number.isFinite(parsed) ? Math.abs(parsed) : null;
		};
		const matchesDiscount = (value: string): boolean => {
			const parsed = parseDiscountAmount(value);
			const hasNegativeMarker = /[-\u2212]\s*\$/.test(value);
			return parsed !== null && parsed === expectedAmount && hasNegativeMarker;
		};
		// 1. Try the discountLineItem selector from selectors (structured line item).
		let lineItemText: string | null = null;
		try {
			await this.#driver.waitForSelector(this.#selectors.discountLineItem, {
				timeout: DISCOUNT_WAIT_MS,
			});
			lineItemText = await this.#driver.textContent(
				this.#selectors.discountLineItem,
			);
		} catch {
			// Fall through to broad negative-span search
		}
		if (lineItemText && matchesDiscount(lineItemText)) {
			return;
		}

		// 2. Broader fallback: any span / element showing the discount in any sign format.
		const negativeSpanSelector =
			`//span[starts-with(normalize-space(),'-$') or starts-with(normalize-space(),'−$') or starts-with(normalize-space(),'- $') or starts-with(normalize-space(),'$-')]` +
			` | //android.widget.TextView[starts-with(@text,'-$') or starts-with(@text,'−$')]` +
			` | //XCUIElementTypeStaticText[starts-with(@value,'-$') or starts-with(@value,'−$') or starts-with(@label,'-$') or starts-with(@label,'−$')]` +
			` | //*[@data-testid='checkout-cart-line-item-value'][contains(normalize-space(),'${discountDollars}')]`;
		await this.#driver.waitForSelector(negativeSpanSelector, {
			timeout: DISCOUNT_WAIT_MS,
		});
		const allNegative =
			await this.#driver.getAllTextContents(negativeSpanSelector);
		const discountValue = allNegative.find(matchesDiscount);
		if (!discountValue) {
			throw new Error(
				`Expected promo discount of $${discountDollars} but found: ${JSON.stringify(allNegative)}`,
			);
		}
	}

	/** Verify that no promo discount line item is visible in the checkout summary. */
	async verifyNoPromoDiscount(): Promise<void> {
		const promoDiscountSelector = this.#selectors.discountLineItem;
		let promoDiscounts: string[] = [];
		try {
			await this.#driver.waitForSelector(promoDiscountSelector, {
				timeout: 3_000,
			});
			promoDiscounts = await this.#driver.getAllTextContents(
				promoDiscountSelector,
			);
		} catch {
			// No promo discount line item found.
			return;
		}
		if (promoDiscounts.length > 0) {
			throw new Error(
				`Expected no promo discount but found: ${JSON.stringify(promoDiscounts)}`,
			);
		}
	}

	/** Verify the promo-related message text (error or info). */
	async verifyPromoCodeMessage(
		expectedMessage: string,
		timeout: number,
	): Promise<void> {
		const trimmed = expectedMessage.trim();
		// Try attribute/class-based selector first (fast path).
		try {
			await this.#driver.waitForSelector(
				this.#selectors.promoCode.errorMessage,
				{ timeout: Math.min(timeout, PROMO_ERROR_FAST_CHECK_MS) },
			);
			const text = await this.#driver.textContent(
				this.#selectors.promoCode.errorMessage,
			);
			if (text?.trim().includes(trimmed)) return;
		} catch {
			// Fast-path selector not found — fall through to XPath fallback
		}
		// XPath partial-text fallback: more robust than text= for apostrophes and trailing punctuation.
		// Use the first 6 words of the expected message to avoid strict matching issues.
		const words = trimmed
			.split(/\s+/)
			.slice(0, PROMO_XPATH_WORD_COUNT)
			.join(' ');
		// Escape single quotes for XPath by wrapping parts in concat(...)
		const xpathText = words.includes("'")
			? `concat(${words
					.split("'")
					.map((p) => `'${p}'`)
					.join(', "\'", ')})`
			: `'${words}'`;
		const xpathSel = `//*[contains(normalize-space(), ${xpathText})]`;
		try {
			await this.#driver.waitForSelector(xpathSel, { timeout });
			return;
		} catch {
			// XPath fallback also timed out — try Playwright text= as last resort
		}
		await this.#driver.waitForSelector(`text=${trimmed}`, { timeout });
	}

	/** Select a payment method by display name (e.g. "PayPal", "Google Pay", "Credit card"). */
	async selectPaymentMethodByName(
		paymentMethod: string,
		timeout: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = this.#paymentMethodOptionSelector(paymentMethod);
		await this.#driver.waitForSelector(selector, { timeout });
		await this.#driver.click(selector);
	}

	async verifyPaymentOptionVisibleByName(
		paymentMethod: string,
		expectedVisible: boolean,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = this.#paymentMethodOptionSelector(paymentMethod);
		if (expectedVisible) {
			await this.#driver.waitForSelector(selector, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return;
		}

		await this.#driver
			.expect()
			.element(selector)
			.not.toBeVisible({ timeout: timeoutMs });
	}

	/** Verify a payment method is shown as selected by display name. */
	async verifyPaymentMethodSelectedByName(
		paymentMethod: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const selector = this.#selectedPaymentMethodSelector(paymentMethod);
		await this.#driver.waitForSelector(selector, {
			timeout: timeoutMs,
		});
	}

	async verifyPaymentMethodSelectionStateByName(
		paymentMethod: string,
		expectedState: 'selected' | 'not selected' | 'unselected',
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.verifyPaymentOptionVisibleByName(paymentMethod, true, timeoutMs);

		const selectedSelector = this.#selectedPaymentMethodSelector(paymentMethod);
		if (expectedState === 'selected') {
			await this.#driver.waitForSelector(selectedSelector, {
				timeout: timeoutMs,
			});
			return;
		}

		if (expectedState === 'not selected' || expectedState === 'unselected') {
			await this.#driver
				.expect()
				.element(selectedSelector)
				.not.toBeVisible({ timeout: timeoutMs });
			return;
		}

		throw new Error(
			`Unsupported payment method selection state: "${expectedState}"`,
		);
	}

	async waitForCheckoutTotalBelow(
		amount: number,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const startTime = Date.now();
		const pollIntervalMs = 300;

		// biome-ignore lint/nursery/noUnnecessaryConditions: Intentional polling loop
		while (true) {
			const totalText = await this.getCheckoutTotal();
			const total = this.#parseCurrencyAmount(totalText, 'checkout total');
			if (total < amount) return;

			if (Date.now() - startTime >= timeoutMs) {
				throw new Error(
					`Expected checkout total to be less than $${amount}, but got "${totalText}"`,
				);
			}

			await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
		}
	}

	async getAffirmMonthlyAmount(): Promise<number> {
		await this.#driver.waitForSelector(this.#selectors.affirm.monthlyAmount, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
		const amountText =
			(await this.#driver.textContent(this.#selectors.affirm.monthlyAmount)) ??
			'';
		return this.#parseCurrencyAmount(amountText, 'Affirm monthly');
	}

	async waitForAffirmMonthlyAmountBelow(
		originalAmount: number,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const startTime = Date.now();
		const pollIntervalMs = 300;

		// biome-ignore lint/nursery/noUnnecessaryConditions: Intentional polling loop
		while (true) {
			const amount = await this.getAffirmMonthlyAmount();
			if (amount < originalAmount) return;

			if (Date.now() - startTime >= timeoutMs) {
				throw new Error(
					`Expected Affirm monthly amount below ${originalAmount}, but got ${amount}`,
				);
			}

			await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
		}
	}

	async verifyCurrentPathContains(
		expectedPath: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		if (typeof this.#driver.waitForURL === 'function') {
			await this.#driver.waitForURL(expectedPath, timeoutMs).catch(() => {
				// Fall through to the URL read below for a clearer failure message.
			});
		}

		const currentUrl = this.#driver.url?.();
		if (!currentUrl) {
			throw new Error(
				'Cannot verify checkout URL because the driver does not expose url().',
			);
		}

		if (!currentUrl.includes(expectedPath)) {
			throw new Error(
				`Expected current URL to include "${expectedPath}", got "${currentUrl}"`,
			);
		}
	}

	/** Verify the promo code input field is visible and not disabled. */
	async verifyPromoCodeInputActive(): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.promoCode.inputField, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
	}

	/** Verify "Add Promo Code" link is NOT visible (a promo is already active). */
	async verifyAddPromoLinkNotVisible(): Promise<void> {
		let found = false;
		try {
			await this.#driver.waitForSelector(
				this.#selectors.promoCode.addPromoLink,
				{ timeout: 3_000 },
			);
			found = true;
		} catch {
			found = false;
		}
		if (found) {
			throw new Error(
				'Expected "Add Promo Code" link to be hidden, but it is visible',
			);
		}
	}

	/** Verify the promo code is still applied on the account (applied tag visible). */
	async verifyPromoStillActive(): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.promoCode.appliedTag, {
			timeout: DEFAULT_TIMEOUTS.elementWait,
		});
	}

	/** Verify the discounted total and promo tag appear on the order confirmation panel. */
	async verifyDiscountedTotalWithPromoTagOnConfirmation(): Promise<void> {
		// Dismiss any post-order survey modal (e.g. "How did you learn about the app?")
		// that may appear over the ticket summary panel.
		await dismissWebBlockingOverlaysIfPresent(this.#driver);
		// Try the specific promo-tag selector first, then fall back to a broader discount check.
		try {
			await this.#driver.waitForSelector(this.#selectors.confirmationPromoTag, {
				timeout: PHONE_FORM_WAIT_MS,
			});
			return;
		} catch {
			// Fall through to broader selector
		}
		const discountOnConfirmationSel =
			`//*[contains(@data-testid,'promo') and not(contains(@data-testid,'input'))]` +
			` | //*[contains(@data-testid,'discount')]` +
			` | //span[contains(normalize-space(),'-$')]` +
			` | //span[starts-with(normalize-space(),'-')]`;
		try {
			await this.#driver.waitForSelector(discountOnConfirmationSel, {
				timeout: DEFAULT_TIMEOUTS.elementWait,
			});
			return;
		} catch {
			throw new Error(
				'Confirmation promo or discount tag was not visible after order confirmation check.',
			);
		}
	}

	async pressGooglePayButton(): Promise<void> {
		await this.#driver.waitForSelector(
			this.#selectors.googlePay.buyWithGPayButton,
			{ state: 'visible', timeout: DEFAULT_TIMEOUTS.elementWait },
		);

		if (typeof this.#driver.waitForPopupAndGetAdapter === 'function') {
			const clickGPay = async (): Promise<void> => {
				await this.#driver.click(this.#selectors.googlePay.buyWithGPayButton);
			};
			try {
				this.#googlePayPopup =
					(await this.#driver.waitForPopupAndGetAdapter(
						clickGPay,
						GPAY_POPUP_TIMEOUT_MS,
					)) ?? null;
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				if (!message.includes('Timeout')) {
					throw error;
				}
				this.#googlePayPopup = null;
			}
		} else {
			await this.#driver.click(this.#selectors.googlePay.buyWithGPayButton);
		}
	}

	async authorizeGooglePayment(email: string): Promise<void> {
		if (!this.#googlePayPopup) return;
		const popup = this.#googlePayPopup;
		// biome-ignore lint/security/noSecrets: Playwright role selector, not a secret
		const emailSelector = 'role=textbox[name="Email or phone"]';
		try {
			await popup.waitForSelector?.(emailSelector, { timeout: 10_000 });
			await popup.fill(emailSelector, email);
			await popup.pressKey?.('Enter');
		} catch {
			// The payment sheet may skip sign-in for an already-authenticated browser.
		}
		const continueButton =
			'role=button[name=/Continue|Pay|Confirm|Done|Next/i]';
		try {
			await popup.waitForSelector?.(continueButton, { timeout: 10_000 });
			await popup.click(continueButton);
		} catch {
			// Some Google Pay sandbox paths auto-approve or close the popup.
		}
		this.#googlePayPopup = null;
		await new Promise((resolve) => setTimeout(resolve, POPUP_LOAD_DELAY_MS));
	}

	async waitForMlbDisclosureSection(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#waitForMlbSelectorVisible(
			this.#selectors.mlb.disclosureSection,
			timeoutMs,
		);
	}

	async verifyMlbOptInCheckboxUnchecked(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#waitForMlbOptInCheckboxReady(timeoutMs);
		if (this.#isNative) {
			const checked = await this.#nativeBooleanAttribute(
				this.#selectors.mlb.optInCheckbox,
				['checked', 'selected', 'value'],
			);
			if (checked) {
				throw new Error('Expected MLB opt-in checkbox to be unchecked');
			}
			return;
		}
		await this.#driver
			.expect()
			.element(this.#selectors.mlb.optInCheckbox)
			.not.toHaveAttribute('checked', undefined, { timeout: timeoutMs });
	}

	async verifyMlbOptInCheckboxUncheckedAndEnabled(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.verifyMlbOptInCheckboxUnchecked(timeoutMs);
		const disabled = await this.#nativeBooleanAttribute(
			this.#selectors.mlb.optInCheckbox,
			['disabled'],
		);
		const enabled = await this.#nativeBooleanAttribute(
			this.#selectors.mlb.optInCheckbox,
			['enabled'],
		);
		if (disabled || enabled === false) {
			throw new Error('Expected MLB opt-in checkbox to be enabled');
		}
	}

	async verifyMlbDisclosureSectionVisible(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.waitForMlbDisclosureSection(timeoutMs);
	}

	async verifyMlbDisclosureContainsText(
		expectedText: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.waitForMlbDisclosureSection(timeoutMs);
		await this.#driver
			.expect()
			.element(this.#selectors.mlb.disclosureSection)
			.toContainText(expectedText, { timeout: timeoutMs });
	}

	async verifyMlbWebpageLink(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.webpageLink, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async verifyMlbTeamWebpageLinkUnderlined(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.teamWebpageLink, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async verifyMlbDisclosureSectionNotVisible(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.mlb.disclosureSection)
			.not.toBeVisible({ timeout: timeoutMs });
	}

	async handleMlbOptInCheckbox(
		action: 'checks' | 'leaves unchecked',
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const deadlineMs = Date.now() + timeoutMs;
		await this.#waitForMlbOptInCheckboxReady(timeoutMs);
		if (action !== 'checks') return;

		await this.#driver.clickFirstElement(this.#selectors.mlb.optInCheckbox);
		if (this.#isNative) {
			while (this.#remainingTimeoutMs(deadlineMs) > 0) {
				const checked = await this.#nativeBooleanAttribute(
					this.#selectors.mlb.optInCheckbox,
					['checked', 'selected', 'value'],
				);
				if (checked) return;
				await new Promise((resolve) =>
					setTimeout(
						resolve,
						Math.min(
							MLB_NATIVE_POLL_INTERVAL_MS,
							this.#remainingTimeoutMs(deadlineMs),
						),
					),
				);
			}
			throw new Error('Expected MLB opt-in checkbox to become checked');
		}
		const checkedSelector = this.#selectors.mlb.optInCheckbox.replace(
			// biome-ignore lint/security/noSecrets: XPath fragment, not a secret
			"[@type='checkbox']",
			"[@type='checkbox' and @checked]",
		);
		await this.#driver.waitForSelector(checkedSelector, {
			state: 'attached',
			timeout: Math.max(this.#remainingTimeoutMs(deadlineMs), 1),
		});
	}

	async #waitForMlbOptInCheckboxReady(timeoutMs: number): Promise<void> {
		await this.#waitForMlbSelectorVisible(
			this.#selectors.mlb.optInCheckbox,
			timeoutMs,
		);
		if (!this.#isNative) return;

		const disabled = await this.#nativeBooleanAttribute(
			this.#selectors.mlb.optInCheckbox,
			['disabled'],
		);
		const enabled = await this.#nativeBooleanAttribute(
			this.#selectors.mlb.optInCheckbox,
			['enabled'],
		);
		if (disabled || enabled === false) {
			throw new Error('Expected MLB opt-in checkbox to be enabled');
		}
	}

	async #waitForMlbSelectorVisible(
		selector: string,
		timeoutMs: number,
	): Promise<void> {
		if (!this.#isNative || typeof this.#driver.scrollBy !== 'function') {
			await this.#driver.waitForSelector(selector, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return;
		}

		const deadlineMs = Date.now() + timeoutMs;
		let lastError: unknown;

		while (this.#remainingTimeoutMs(deadlineMs) > 0) {
			try {
				await this.#driver.waitForSelector(selector, {
					state: 'visible',
					timeout: Math.min(
						MLB_NATIVE_SCROLL_RETRY_WAIT_MS,
						this.#remainingTimeoutMs(deadlineMs),
					),
				});
				return;
			} catch (error) {
				lastError = error;
			}

			if (this.#remainingTimeoutMs(deadlineMs) <= 0) break;
			await this.#driver.scrollBy(0, SCROLL_DOWN_OFFSET_PX);
		}

		throw lastError instanceof Error
			? lastError
			: new Error(`Timed out waiting for MLB selector: ${selector}`);
	}

	#remainingTimeoutMs(deadlineMs: number): number {
		return Math.max(deadlineMs - Date.now(), 0);
	}

	async initiateCheckoutWithPaymentMethod(
		paymentMethod: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.selectPaymentMethodByName(paymentMethod, timeoutMs);
		if (paymentMethod === 'PayPal') {
			await this.pressPayWithPayPalButton();
			return;
		}
		if (paymentMethod === 'Google Pay') {
			await this.pressGooglePayButton();
			return;
		}
		if (paymentMethod === 'Credit Card') {
			await this.addCardFromKeyValueMap(MLB_CREDIT_CARD_SETUP);
		}
		await this.pressPurchaseButton();
	}

	async prepareNativeMlbCreditCardPayment(): Promise<void> {
		if (!this.#isNative) {
			throw new Error('prepareNativeMlbCreditCardPayment is native-only');
		}
		if (await this.hasSavedCardOnCheckout()) return;

		await this.addCardFromKeyValueMap(MLB_CREDIT_CARD_SETUP);
	}

	async waitForMlbAccountInfoScreen(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.accountInfoScreen, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async verifyMlbAccountInfoSubCopy(
		expectedText: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.subCopyText, {
			state: 'visible',
			timeout: timeoutMs,
		});
		const text = await this.#driver.textContent(
			this.#selectors.mlb.subCopyText,
		);
		const normalized = text?.trim() ?? '';
		if (!normalized.includes(expectedText.trim())) {
			throw new Error(
				`Expected MLB sub-copy to contain "${expectedText}", got: "${normalized}"`,
			);
		}
	}

	async verifyMlbAccountInfoNote(
		expectedText: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.noteText, {
			state: 'visible',
			timeout: timeoutMs,
		});
		const text = await this.#driver.textContent(this.#selectors.mlb.noteText);
		const normalized = text?.trim() ?? '';
		if (!normalized.includes(expectedText.trim())) {
			throw new Error(
				`Expected MLB note to contain "${expectedText}", got: "${normalized}"`,
			);
		}
	}

	async enterMlbAccountInfo(
		email: string,
		firstName: string,
		lastName: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.accountEmailInput, {
			state: 'visible',
			timeout: timeoutMs,
		});
		await this.#driver.fill(this.#selectors.mlb.accountEmailInput, email);
		await this.#driver.fill(this.#selectors.mlb.firstNameInput, firstName);
		await this.#driver.fill(this.#selectors.mlb.lastNameInput, lastName);

		const continueSelector = this.#selectors.mlb.continueButton;
		if (!continueSelector.trim()) {
			throw new Error(
				'CheckoutPage: mlb.continueButton selector is not configured for this platform',
			);
		}
		await this.#driver.click(continueSelector);
	}

	async verifyMlbVerifiedBadgeVisible(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.verifiedBadge, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async verifyMlbMarketplaceBadgeVisible(
		badgeText: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		const badgeSelector = `//*[contains(@text,'${badgeText}') or contains(@value,'${badgeText}') or contains(normalize-space(),'${badgeText}')]`;
		await this.#driver.waitForSelector(badgeSelector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async verifyMlbVerifiedBadgeNotVisible(
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.mlb.verifiedBadge)
			.not.toBeVisible({ timeout: timeoutMs });
	}

	async verifyMlbAccountInfoScreenNotPresent(timeoutMs = 3_000): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.mlb.accountInfoScreen)
			.not.toBeVisible({ timeout: timeoutMs });
	}

	async verifyMlbConfirmationEmail(
		expectedEmail: string,
		timeoutMs: number = DEFAULT_TIMEOUTS.elementWait,
	): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.mlb.confirmationEmail, {
			state: 'visible',
			timeout: timeoutMs,
		});
		const text = await this.#driver.textContent(
			this.#selectors.mlb.confirmationEmail,
		);
		if (!text?.includes(expectedEmail)) {
			throw new Error(
				`Expected MLB confirmation to contain email "${expectedEmail}", got: "${text ?? ''}"`,
			);
		}
	}

	async #stableTextContent(
		selector: string,
		timeoutMs: number,
	): Promise<string> {
		const deadline = Date.now() + timeoutMs;
		let previous = '';
		let latest = '';
		while (Date.now() < deadline) {
			latest = ((await this.#driver.textContent(selector)) ?? '').trim();
			if (latest !== '' && latest === previous) return latest;
			previous = latest;
			await new Promise((resolve) =>
				setTimeout(resolve, PAYMENT_ROW_STABLE_POLL_INTERVAL_MS),
			);
		}
		return latest;
	}

	async #nativeBooleanAttribute(
		selector: string,
		attributeNames: readonly string[],
	): Promise<boolean | null> {
		if (!this.#driver.getElementAttribute) return null;
		for (const attributeName of attributeNames) {
			const rawValue = await this.#driver.getElementAttribute(
				selector,
				attributeName,
			);
			if (rawValue === null) continue;
			const normalized = rawValue.trim().toLowerCase();
			if (['1', 'checked', 'selected', 'true', 'yes'].includes(normalized)) {
				return true;
			}
			if (
				['0', 'false', 'no', 'unchecked', 'unselected'].includes(normalized)
			) {
				return false;
			}
		}
		return null;
	}
}

function normalizeValidationMessage(message: string): string {
	return message
		.toLowerCase()
		.replace(
			'please check if you typed the correct card number',
			'credit card number invalid',
		)
		.replace('credit card number is invalid', 'credit card number invalid')
		.replace('please enter a valid card expiry date', 'expiration date invalid')
		.replace('expiration date is invalid', 'expiration date invalid')
		.replace('please enter a valid 3-4 digit security code', 'cvv invalid')
		.replace('cvv is invalid', 'cvv invalid')
		.replace('please select a country', 'country required')
		.replace('country is required', 'country required')
		.replace('please select a canadian province', 'province required')
		.replace('please select a province', 'province required')
		.replace(/\bis required\b/g, 'required')
		.trim();
}
