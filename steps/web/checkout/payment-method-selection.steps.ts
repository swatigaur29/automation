// cspell:ignore AVINASHPROMOQA
/**
 * @see {@link features/web/checkout/payment-method-selection.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import type { World } from '#support/world';

const CHOOSE_TICKET_TIMEOUT_MS = 300_000;
const CHECKOUT_PAGE_RENDER_TIMEOUT_MS = 30_000;
const CHECKOUT_URL_WAIT_MS = 8_000;
const CHECKOUT_STABLE_WAIT_MS = 12_000;
const PAYMENT_METHOD_SELECT_TIMEOUT_MS = 5_000;
const ORDER_CONFIRMATION_TIMEOUT_MS = 120_000;
const PROMO_CODE = 'AVINASHPROMOQA2';
const AUTH_EMAIL = TEST_CREDENTIALS.auth.email;
const MIN_AFFIRM_TOTAL = 50;
const MAX_AFFIRM_TOTAL = 20_000;
const DEFAULT_EVENT_INDEX = 1;
const METROS_TO_TRY = [
	'Chicago',
	'Los Angeles',
	'New York City',
	'Boston',
	'Dallas',
] as const;

const TEST_CREDIT_CARD: Array<[string, string]> = [
	['Card Number', '4111111111111111'],
	['Expiry', '12/28'],
	['CVV', '111'],
	['First Name', 'QA'],
	['Last Name', 'Test'],
	['Street Address', '123 Main St'],
	['City', 'Chicago'],
	['Country', 'US'],
	['State', 'IL'],
	['Postal Code', '60601'],
	['Save', 'true'],
];

const selectedPaymentMethod = new WeakMap<object, string>();
const capturedAffirmAmounts = new WeakMap<object, Map<string, number>>();

async function ensureAuthenticatedCheckoutState(world: World): Promise<void> {
	const checkout = world.getPage(world.platform, 'checkout');
	const isOnEmailGate = await checkout.isOnEmailGate();
	if (!isOnEmailGate) return;

	await world.getPage(world.platform, 'auth').loginAsNewUser(AUTH_EMAIL);
	await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT_MS);
	await checkout.fillContactInfoIfPresent('QA', 'Test');
}

async function navigateToCheckout(world: World): Promise<void> {
	await world
		.getPage(world.platform, 'listingDetail')
		.navigateToCheckoutScreen();
	const checkout = world.getPage(world.platform, 'checkout');
	await checkout.waitForStableCheckoutAfterNavigation(
		CHECKOUT_URL_WAIT_MS,
		CHECKOUT_STABLE_WAIT_MS,
	);
	await ensureAuthenticatedCheckoutState(world);
	await checkout.fillContactInfoIfPresent('QA', 'Test');
}

async function chooseListing(
	world: World,
	selectListing: () => Promise<void>,
	validateCheckout?: () => Promise<void>,
): Promise<void> {
	const home = world.getPage(world.platform, 'home');
	let lastError: unknown;

	for (const metro of METROS_TO_TRY) {
		try {
			const visitResult = await home.visit();
			if (!visitResult.success) continue;
			const metroResult = await home.selectMetro(metro);
			if (!metroResult.success) continue;
			await home.selectPopularEvent(DEFAULT_EVENT_INDEX);
			await selectListing();
			await navigateToCheckout(world);
			await validateCheckout?.();
			return;
		} catch (error) {
			lastError = error;
		}
	}

	throw lastError ?? new Error('No listing found with available tickets');
}

async function chooseListingByMinimumPrice(
	world: World,
	minimumPrice: number,
	validateCheckout?: () => Promise<void>,
): Promise<void> {
	await chooseListing(
		world,
		async () => {
			await world
				.getPage(world.platform, 'listing')
				.selectListingByMinPrice(minimumPrice);
		},
		validateCheckout,
	);
}

async function chooseListingByMaximumPrice(
	world: World,
	maximumPrice: number,
	validateCheckout?: () => Promise<void>,
): Promise<void> {
	await chooseListing(
		world,
		async () => {
			await world
				.getPage(world.platform, 'listing')
				.selectListingByMaxPrice(maximumPrice);
		},
		validateCheckout,
	);
}

async function expectCheckoutTotal(
	world: World,
	matchesCondition: (total: number) => boolean,
	description: string,
): Promise<void> {
	const checkout = world.getPage(world.platform, 'checkout');
	const totalText = await checkout.getCheckoutTotal();
	const amount = await checkout.getCheckoutTotalAmount();
	if (!Number.isFinite(amount) || !matchesCondition(amount)) {
		throw new Error(
			`Checkout total ${totalText} does not satisfy ${description}`,
		);
	}
}

function getCapturedAffirmAmount(world: World, label: string): number {
	const amount = capturedAffirmAmounts.get(world)?.get(label);
	if (amount === undefined) {
		throw new Error(`No captured Affirm monthly amount for "${label}"`);
	}
	return amount;
}

Given(
	'the user chooses a ticket',
	{ timeout: CHOOSE_TICKET_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await chooseListing(this, async () => {
			await this.getPage(this.platform, 'listing').selectListing(0);
		});
	},
);

Given(
	/^the user completes checkout using (.+)$/,
	{ timeout: ORDER_CONFIRMATION_TIMEOUT_MS },
	async function (this: World, paymentMethod: string): Promise<void> {
		const checkout = this.getPage(this.platform, 'checkout');
		const normalizedPaymentMethod =
			checkout.normalizePaymentMethodName(paymentMethod);
		if (normalizedPaymentMethod !== 'Credit Card') {
			throw new Error(
				`Completing ${normalizedPaymentMethod} external wallet purchases is not supported by this step-writer phase.`,
			);
		}

		await checkout.addCardFromKeyValueMap(TEST_CREDIT_CARD);
		await checkout.pressPurchaseButton();
		await checkout.waitForOrderConfirmation(ORDER_CONFIRMATION_TIMEOUT_MS);
	},
);

Given('the user is on the same login session', function (): void {
	selectedPaymentMethod.delete(this);
});

When(
	'the user arrives at the checkout page',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT_MS,
		);
	},
);

Then(
	/^the user sees the (.+) payment option (selected|not selected) within (\d+) ms$/,
	async function (
		this: World,
		paymentMethod: string,
		expectedState: 'selected' | 'not selected',
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPaymentMethodSelectionStateByName(
			paymentMethod,
			expectedState,
			timeoutMs,
		);
		if (expectedState === 'selected') {
			selectedPaymentMethod.set(
				this,
				this.getPage(this.platform, 'checkout').normalizePaymentMethodName(
					paymentMethod,
				),
			);
		}
	},
);

Then(
	'the user sees all other payment options unselected',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyAllOtherPaymentMethodsUnselected(selectedPaymentMethod.get(this));
	},
);

Given(
	'the user logs out of the app',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		if (this.platform === 'native') {
			await this.getPage('native', 'account').clickLogoutButton();
			return;
		}

		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'auth').logout();
	},
);

Given(
	'the user logs into the app',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'auth').loginFromHomePage(AUTH_EMAIL);
	},
);

Given(
	'the user sees no payment method selected by default',
	async function (this: World): Promise<void> {
		selectedPaymentMethod.delete(this);
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNoDefaultPaymentMethodSelected(PAYMENT_METHOD_SELECT_TIMEOUT_MS);
	},
);

When(
	/^the user chooses the (?!PayPal payment option$)(?!Affirm payment option$)(.+) payment option$/,
	async function (this: World, paymentMethod: string): Promise<void> {
		const checkout = this.getPage(this.platform, 'checkout');
		const normalizedPaymentMethod =
			checkout.normalizePaymentMethodName(paymentMethod);
		selectedPaymentMethod.set(this, normalizedPaymentMethod);
		if (normalizedPaymentMethod === 'Credit Card') {
			await checkout.addCardFromKeyValueMap(TEST_CREDIT_CARD);
			return;
		}

		await checkout.selectPaymentMethodByName(
			normalizedPaymentMethod,
			PAYMENT_METHOD_SELECT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user remains on the checkout page at {string}',
	async function (this: World, expectedPath: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').verifyCurrentPathContains(
			expectedPath,
			CHECKOUT_PAGE_RENDER_TIMEOUT_MS,
		);
	},
);

Given(
	/^the order total is (less than \$50|\$50 or more|\$20,000 or more)$/,
	{ timeout: CHOOSE_TICKET_TIMEOUT_MS },
	async function (this: World, priceCondition: string): Promise<void> {
		if (priceCondition === 'less than $50') {
			await chooseListingByMaximumPrice(this, MIN_AFFIRM_TOTAL, async () => {
				await expectCheckoutTotal(
					this,
					(total) => total < MIN_AFFIRM_TOTAL,
					'a total less than $50',
				);
			});
			return;
		}

		if (priceCondition === '$50 or more') {
			await chooseListingByMinimumPrice(this, MIN_AFFIRM_TOTAL, async () => {
				await expectCheckoutTotal(
					this,
					(total) => total >= MIN_AFFIRM_TOTAL,
					'a total of $50 or more',
				);
			});
			return;
		}

		await chooseListingByMinimumPrice(this, MAX_AFFIRM_TOTAL, async () => {
			await expectCheckoutTotal(
				this,
				(total) => total >= MAX_AFFIRM_TOTAL,
				'a total of $20,000 or more',
			);
		});
	},
);

When('the checkout page renders', async function (this: World): Promise<void> {
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		CHECKOUT_PAGE_RENDER_TIMEOUT_MS,
	);
});

Then(
	/^the user (sees|doesn't see) Affirm as an available payment option within (\d+) ms$/,
	async function (
		this: World,
		affirmVisibility: 'sees' | "doesn't see",
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPaymentOptionVisibleByName(
			'Affirm',
			affirmVisibility === 'sees',
			timeoutMs,
		);
	},
);

Given(
	'the user chooses a listing of $50 or more',
	{ timeout: CHOOSE_TICKET_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await chooseListingByMinimumPrice(this, MIN_AFFIRM_TOTAL, async () => {
			await expectCheckoutTotal(
				this,
				(total) => total >= MIN_AFFIRM_TOTAL,
				'a total of $50 or more',
			);
		});
	},
);

When(
	'the user applies a promotional code',
	async function (this: World): Promise<void> {
		const checkout = this.getPage(this.platform, 'checkout');
		await checkout.applyPromoCode(PROMO_CODE);
		await checkout.waitForPromoCodeApplied(CHECKOUT_PAGE_RENDER_TIMEOUT_MS);
	},
);

Then(
	/^the order total is less than \$(\d+) within (\d+) ms$/,
	async function (
		this: World,
		maximumTotal: number,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForCheckoutTotalBelow(
			maximumTotal,
			timeoutMs,
		);
	},
);

Then(
	/^Affirm no longer appears as a payment option within (\d+) ms$/,
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPaymentOptionVisibleByName('Affirm', false, timeoutMs);
	},
);

Then(
	/^no payment method appears selected within (\d+) ms$/,
	async function (this: World, timeoutMs: number): Promise<void> {
		selectedPaymentMethod.delete(this);
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNoDefaultPaymentMethodSelected(timeoutMs);
	},
);

Given(
	/^the user notes the displayed "([^"]+)" monthly amount as \$(\w+)$/,
	async function (
		this: World,
		_label: string,
		amountKey: string,
	): Promise<void> {
		const checkout = this.getPage(this.platform, 'checkout');
		const amount = await checkout.getAffirmMonthlyAmount();
		const amounts =
			capturedAffirmAmounts.get(this) ?? new Map<string, number>();
		amounts.set(amountKey, amount);
		capturedAffirmAmounts.set(this, amounts);
	},
);

Then(
	/^the "([^"]+)" monthly amount is less than \$(\w+) within (\d+) ms$/,
	async function (
		this: World,
		_label: string,
		amountKey: string,
		timeoutMs: number,
	): Promise<void> {
		const originalAmount = getCapturedAffirmAmount(this, amountKey);
		await this.getPage(
			this.platform,
			'checkout',
		).waitForAffirmMonthlyAmountBelow(originalAmount, timeoutMs);
	},
);

Given('the user is a new user', function (this: World): void {
	selectedPaymentMethod.delete(this);
});

Given(
	'the user completes the authentication process',
	async function (this: World): Promise<void> {
		await ensureAuthenticatedCheckoutState(this);
	},
);

When(
	'the user views the available payment options on the checkout page',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForPaymentMethodSection(
			CHECKOUT_PAGE_RENDER_TIMEOUT_MS,
		);
	},
);
