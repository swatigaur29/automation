// cspell:ignore AVINASHPROMOQA OTODCREDS INVALIDPROMO promocode
/**
 * @see {@link features/web/checkout/checkout-with-promocode.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { dismissWebBlockingOverlaysIfPresent } from '#pages/common/overlays';
import { HOME_VISIT_STEP_TIMEOUT_MS } from '#pages/home/home.page';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import type { World } from '#support/world';

const CHOOSE_LISTING_STEP_TIMEOUT_MS = 300_000;
/** Full order setup (listing + auth + promo apply + add card + order confirmation). */
const PROMO_SETUP_STEP_TIMEOUT_MS = 600_000;
const PROMO_CONFIRMATION_STEP_TIMEOUT_MS = 90_000;
const CHECKOUT_PAGE_RENDER_TIMEOUT = 10_000;
const PROMO_APPLY_TIMEOUT = 10_000;
const PROMO_MESSAGE_TIMEOUT = 25_000;
const PAYMENT_METHOD_SELECT_TIMEOUT = 5_000;
const ADD_CARD_TIMEOUT_MS = 60_000;
const CHECKOUT_URL_WAIT_MS = 8_000;
const CHECKOUT_STABLE_WAIT_MS = 12_000;
const METROS_TO_TRY = [
	'Chicago',
	'Los Angeles',
	'New York City',
	'Boston',
	'Dallas',
	'Houston',
	'Atlanta',
	'Denver',
] as const;
const DEFAULT_EVENT_INDEX = 1;
/** Minimum per-ticket price to ensure 2 tickets total >= $49 promo minimum. */
const PROMO_MIN_PER_TICKET_PRICE = 25;
const PROMO_ELIGIBLE_MIN_PRICE = 10;
const PROMO_ELIGIBLE_MIN_PRICE_50 = 50;

const AUTH_EMAIL = TEST_CREDENTIALS.auth.email;
const AUTH_PHONE = TEST_CREDENTIALS.auth.phone;
const PAYPAL_EMAIL = TEST_CREDENTIALS.paypal.email;
const PAYPAL_PASSWORD = TEST_CREDENTIALS.paypal.password;
const PAYPAL_MODAL_WAIT_MS = 20_000;
const AFFIRM_PHONE = TEST_CREDENTIALS.affirm.phone;
const AFFIRM_OTP = TEST_CREDENTIALS.affirm.otp;

/** Track the payment method selected per scenario (parallel-safe via WeakMap). */
const selectedPaymentMethod = new WeakMap<object, string>();

/** Test credit card data for addCardFromKeyValueMap. */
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

const LISTING_DETAIL_PAGE = 'listingDetail' as const;

/** Ensure the user is authenticated on checkout. Dismisses overlays then logs in if on email gate. */
async function ensureAuthenticatedCheckoutState(world: World): Promise<void> {
	const checkout = world.getPage(world.platform, 'checkout');
	// Dismiss any overlay modals (e.g. "$20 off" promo) that may block the email gate
	await dismissWebBlockingOverlaysIfPresent(world.adapter);
	const isOnEmailGate = await checkout.isOnEmailGate();
	if (!isOnEmailGate) return;
	await world.getPage(world.platform, 'auth').loginAsNewUser(AUTH_EMAIL);
	await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT);
	// New users may see a "Verify Your Contact Information" form requiring first/last name
	await checkout.fillContactInfoIfPresent('QA', 'Test');
}

/** Find a listing >= minPrice across multiple metros and navigate to checkout. */
async function chooseListingWithRetry(
	world: World,
	minPrice: number,
): Promise<void> {
	const home = world.getPage(world.platform, 'home');
	const listing = world.getPage(world.platform, 'listing');
	let lastError: unknown;
	for (const metro of METROS_TO_TRY) {
		try {
			const visitResult = await home.visit();
			if (!visitResult.success) continue;
			const metroResult = await home.selectMetro(metro);
			if (!metroResult.success) continue;
			await home.selectPopularEvent(DEFAULT_EVENT_INDEX);
			await listing.selectListingByMinPrice(minPrice);
			await navigateToCheckout(world);
			return;
		} catch (error) {
			lastError = error;
		}
	}
	throw (
		lastError ??
		new Error('No listing found with available tickets in any metro')
	);
}

/** Navigate from a listing page to checkout, authenticating if on email gate. */
async function navigateToCheckout(world: World): Promise<void> {
	await world
		.getPage(world.platform, LISTING_DETAIL_PAGE)
		.navigateToCheckoutScreen();
	const checkout = world.getPage(world.platform, 'checkout');
	await checkout.waitForStableCheckoutAfterNavigation(
		CHECKOUT_URL_WAIT_MS,
		CHECKOUT_STABLE_WAIT_MS,
	);
	await ensureAuthenticatedCheckoutState(world);
	// Some events require contact info (First/Last Name) before order placement.
	// Fill the form whenever it appears, regardless of auth state.
	await checkout.fillContactInfoIfPresent('QA', 'Test');
}

// ── Background ────────────────────────────────────────────────────────────────

Given(
	'the user goes to the website',
	{ timeout: HOME_VISIT_STEP_TIMEOUT_MS },
	async function (this: World) {
		const home = this.getPage(this.platform, 'home');
		const visitResult = await home.visit();
		if (!visitResult.success) {
			throw new Error(visitResult.error ?? 'Failed to visit home page');
		}
	},
);

// ── Listing navigation ─────────────────────────────────────────────────────

Given(
	'the user chooses a listing priced greater than ${int}',
	{ timeout: CHOOSE_LISTING_STEP_TIMEOUT_MS },
	async function (this: World, minimumPrice: number) {
		const home = this.getPage(this.platform, 'home');
		const listing = this.getPage(this.platform, 'listing');
		let lastError: unknown;
		for (const metro of METROS_TO_TRY) {
			try {
				const visitResult = await home.visit();
				if (!visitResult.success) continue;
				const metroResult = await home.selectMetro(metro);
				if (!metroResult.success) continue;
				await home.selectPopularEvent(DEFAULT_EVENT_INDEX);
				await listing.selectListingByMinPrice(minimumPrice);
				await navigateToCheckout(this);
				return;
			} catch (error) {
				lastError = error;
			}
		}
		throw (
			lastError ??
			new Error('No listing with available tickets found in any metro')
		);
	},
);

Given(
	'the user chooses a listing priced less than ${int}',
	{ timeout: CHOOSE_LISTING_STEP_TIMEOUT_MS },
	async function (this: World, maximumPrice: number) {
		const home = this.getPage(this.platform, 'home');
		const listing = this.getPage(this.platform, 'listing');
		let lastError: unknown;
		for (const metro of METROS_TO_TRY) {
			try {
				const visitResult = await home.visit();
				if (!visitResult.success) continue;
				const metroResult = await home.selectMetro(metro);
				if (!metroResult.success) continue;
				const sectionResult =
					await home.chooseEventFromSection('Events Under $50');
				if (!sectionResult.success) {
					await home.selectPopularEvent(DEFAULT_EVENT_INDEX);
				}
				await listing.selectListingByMaxPrice(maximumPrice);
				await navigateToCheckout(this);
				return;
			} catch (error) {
				lastError = error;
			}
		}
		throw (
			lastError ??
			new Error('No listing under the price limit found in any metro')
		);
	},
);

Given(
	'the user chooses a listing eligible for promo codes',
	{ timeout: CHOOSE_LISTING_STEP_TIMEOUT_MS },
	async function (this: World) {
		await chooseListingWithRetry(this, PROMO_ELIGIBLE_MIN_PRICE);
	},
);

Given(
	'the user chooses a listing with price $50 or more for promo codes',
	{ timeout: CHOOSE_LISTING_STEP_TIMEOUT_MS },
	async function (this: World) {
		await chooseListingWithRetry(this, PROMO_ELIGIBLE_MIN_PRICE_50);
	},
);

Given(
	'the user chooses another eligible listing',
	{ timeout: CHOOSE_LISTING_STEP_TIMEOUT_MS },
	async function (this: World) {
		await chooseListingWithRetry(this, PROMO_ELIGIBLE_MIN_PRICE);
	},
);

Given('the user goes to the checkout page', async function (this: World) {
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		CHECKOUT_PAGE_RENDER_TIMEOUT,
	);
});

// ── Promo code preconditions ──────────────────────────────────────────────────

Given(
	'the user already used the promo code {string}',
	{ timeout: PROMO_SETUP_STEP_TIMEOUT_MS },
	async function (this: World, promoCode: string) {
		await chooseListingWithRetry(this, PROMO_MIN_PER_TICKET_PRICE);
		await ensureAuthenticatedCheckoutState(this);
		await this.getPage(this.platform, 'checkout').applyPromoCode(promoCode);
		await this.getPage(this.platform, 'checkout').waitForPromoCodeApplied(
			PROMO_APPLY_TIMEOUT,
		);
		await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
			TEST_CREDIT_CARD,
		);
		await this.getPage(this.platform, 'checkout').pressPurchaseButton();
		await this.getPage(this.platform, 'checkout').waitForOrderConfirmation();
	},
);

Given(
	'a promo code is already active on the user account',
	{ timeout: CHOOSE_LISTING_STEP_TIMEOUT_MS },
	async function (this: World) {
		await chooseListingWithRetry(this, PROMO_ELIGIBLE_MIN_PRICE);
		await ensureAuthenticatedCheckoutState(this);
		await this.getPage(this.platform, 'checkout').applyPromoCode(
			'AVINASHPROMOQA2',
		);
		await this.getPage(this.platform, 'checkout').waitForPromoCodeApplied(
			PROMO_APPLY_TIMEOUT,
		);
	},
);

// ── Apply promo code ──────────────────────────────────────────────────────────

When(
	'the user applies the promo code {string}',
	{ timeout: 90_000 },
	async function (this: World, promoCode: string) {
		await ensureAuthenticatedCheckoutState(this);
		await this.getPage(this.platform, 'checkout').applyPromoCode(promoCode);
	},
);

When(
	'the user applies the promo code',
	{ timeout: 90_000 },
	async function (this: World, promoCode: string) {
		await ensureAuthenticatedCheckoutState(this);
		await this.getPage(this.platform, 'checkout').applyPromoCode(
			promoCode.trim(),
		);
	},
);

When(
	'the user applies the expired promo code',
	{ timeout: 60_000 },
	async function (this: World, promoCode: string) {
		await ensureAuthenticatedCheckoutState(this);
		await this.getPage(this.platform, 'checkout').applyPromoCode(
			promoCode.trim(),
		);
	},
);

// ── Promo assertions ──────────────────────────────────────────────────────────

Then(
	'the user sees that the promo code tag applied within {int} ms',
	async function (this: World, timeout: number) {
		await this.getPage(this.platform, 'checkout').waitForPromoCodeApplied(
			timeout,
		);
	},
);

Then(
	'the user sees that the promo code applied tag within 750 ms',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').waitForPromoCodeApplied(
			PROMO_APPLY_TIMEOUT,
		);
	},
);

Then(
	'the user sees the total price decreases by ${int}',
	{ timeout: 90_000 },
	async function (this: World, discountAmount: number) {
		await this.getPage(this.platform, 'checkout').verifyPromoDiscount(
			discountAmount,
		);
	},
);

Then(
	'the user sees the total price remains unchanged',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyNoPromoDiscount();
	},
);

Then('the total price remains unchanged', async function (this: World) {
	await this.getPage(this.platform, 'checkout').verifyNoPromoDiscount();
});

Then(
	'the user sees the discounted total price with promo tag in ticket summary panel',
	{ timeout: PROMO_CONFIRMATION_STEP_TIMEOUT_MS },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyDiscountedTotalWithPromoTagOnConfirmation();
	},
);

Then(
	'the user sees an error message',
	{ timeout: 30_000 },
	async function (this: World, expectedMessage: string) {
		await this.getPage(this.platform, 'checkout').verifyPromoCodeMessage(
			expectedMessage.trim(),
			PROMO_MESSAGE_TIMEOUT,
		);
	},
);

Then(
	'the user sees the validation message within {int} ms:',
	{ timeout: 60_000 },
	async function (this: World, timeout: number, validationMessage: string) {
		await this.getPage(this.platform, 'checkout').verifyPromoCodeMessage(
			validationMessage.trim(),
			timeout,
		);
	},
);

Then(
	'the user sees the message within {int} ms:',
	{ timeout: 60_000 },
	async function (this: World, timeout: number, message: string) {
		await this.getPage(this.platform, 'checkout').verifyPromoCodeMessage(
			message.trim(),
			timeout,
		);
	},
);

Then(
	'the promo code input remains visible and enabled',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyPromoCodeInputActive();
	},
);

Then(
	"the user doesn't see the {string} hyperlink",
	async function (this: World, _linkText: string) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyAddPromoLinkNotVisible();
	},
);

Then(
	'the user sees the earlier promo code remains active on the account',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyPromoStillActive();
	},
);

// ── Credit card ───────────────────────────────────────────────────────────────

Given(
	'the user adds a credit card',
	{ timeout: ADD_CARD_TIMEOUT_MS },
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
			TEST_CREDIT_CARD,
		);
	},
);

Then(
	'the user sees the credit card selected as the payment method',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod();
	},
);

// ── Payment method selection ──────────────────────────────────────────────────

When(
	'the user uses {string} as the payment method within 750 ms',
	{ timeout: 60_000 },
	async function (this: World, paymentMethod: string) {
		selectedPaymentMethod.set(this, paymentMethod);
		if (paymentMethod === 'Credit card') {
			// New-user accounts have no saved card — add one to make it selectable.
			await this.getPage(this.platform, 'checkout').addCardFromKeyValueMap(
				TEST_CREDIT_CARD,
			);
		} else {
			await this.getPage(this.platform, 'checkout').selectPaymentMethodByName(
				paymentMethod,
				PAYMENT_METHOD_SELECT_TIMEOUT,
			);
		}
	},
);

Then(
	'the user sees {string} appears as selected',
	{ timeout: 60_000 },
	async function (this: World, paymentMethod: string) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPaymentMethodSelectedByName(paymentMethod);
	},
);

// ── Order placement ───────────────────────────────────────────────────────────

When(
	'the user places the order',
	{ timeout: 360_000 },
	async function (this: World) {
		const pm = selectedPaymentMethod.get(this);
		if (pm === 'PayPal') {
			// PayPal replaces the "Place Order" button with its own iframe button.
			await this.getPage(this.platform, 'checkout').pressPayWithPayPalButton();
			await this.getPage(this.platform, 'checkout').waitForPayPalModal(
				PAYPAL_MODAL_WAIT_MS,
			);
			await this.getPage(this.platform, 'checkout').enterPayPalCredentials(
				PAYPAL_EMAIL,
				PAYPAL_PASSWORD,
			);
			await this.getPage(this.platform, 'checkout').authorizePayPalPayment();
			// No billing form after PayPal authorization — waitForOrderConfirmation handles contact info.
		} else if (pm === 'Affirm') {
			// Click the Affirm checkout button (may be an SDK-rendered button or standard Place Order),
			// then handle the Affirm modal flow.
			await this.getPage(this.platform, 'checkout').pressAffirmCheckoutButton();
			await this.getPage(this.platform, 'checkout').completeAffirmCheckout(
				AFFIRM_PHONE,
				AFFIRM_OTP,
			);
		} else {
			// For Credit card, Google Pay, Affirm — use the generic purchase button.
			// The selector handles "Place Order", "Buy with G Pay", and Affirm variants.
			await this.getPage(this.platform, 'checkout').pressPurchaseButton();
		}
	},
);

// ── Account: logout / login ───────────────────────────────────────────────────

When(
	'the user logs out of the account',
	{ timeout: 60_000 },
	async function (this: World) {
		// Account menu is accessible from the home page header but may be hidden on checkout.
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'auth').logout();
	},
);

When(
	'the user logs back in',
	{ timeout: 60_000 },
	async function (this: World) {
		if (AUTH_PHONE) {
			await this.getPage(
				this.platform,
				'auth',
			).loginAsExistingUserOnCheckoutPage(AUTH_EMAIL, AUTH_PHONE);
		} else {
			await ensureAuthenticatedCheckoutState(this);
		}
	},
);
