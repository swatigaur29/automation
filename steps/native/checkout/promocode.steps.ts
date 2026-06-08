// cspell:ignore promocode
import { Given, Then, When } from '@cucumber/cucumber';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const AUTH_EMAIL = TEST_CREDENTIALS.auth.email;
const LISTING_DETAIL_LOAD_MS = 20_000;
const CHECKOUT_LOAD_MS = 15_000;

function checkout(world: World) {
	return world.getPage('native', 'checkout');
}

Given(
	'the native promo checkout user completed authentication',
	{ timeout: 90_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser(AUTH_EMAIL);
	},
);

Given(
	'the native promo checkout user selected tickets',
	{ timeout: 90_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		const home = this.getPage('native', 'home');
		await home.buyTab();
		await this.getPage('native', 'listing').selectTicketsForNativeCheckout(
			home,
		);
		await this.getPage('native', 'listingDetail').waitForPageLoad(
			LISTING_DETAIL_LOAD_MS,
		);
	},
);

Given(
	'the native promo checkout user is on checkout',
	{ timeout: 45_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await this.getPage('native', 'listingDetail').navigateToCheckoutScreen();
		await checkout(this).waitForPageLoad(CHECKOUT_LOAD_MS);
	},
);

When(
	'native checkout applies promo code {string}',
	{ timeout: 60_000 },
	async function (this: World, promoCode: string): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).applyPromoCode(promoCode);
	},
);

When(
	'native checkout removes the applied promo code',
	{ timeout: 30_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).removePromoCode();
	},
);

Then(
	'native checkout shows promo code applied within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).waitForPromoCodeApplied(timeoutMs);
	},
);

Then(
	'native checkout shows a ${int} promo discount',
	async function (this: World, discountAmount: number): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).verifyPromoDiscount(discountAmount);
	},
);

Then(
	'native checkout shows the promo applied tag',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).waitForPromoCodeApplied(CHECKOUT_LOAD_MS);
	},
);

Then(
	'native checkout shows promo message within {int} ms:',
	async function (
		this: World,
		timeoutMs: number,
		expectedMessage: string,
	): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).verifyPromoCodeMessage(expectedMessage, timeoutMs);
	},
);

Then(
	'native checkout shows the promo input enabled',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).verifyPromoCodeInputActive();
	},
);

Then(
	'native checkout no longer shows a promo discount',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native promo checkout steps');
		await checkout(this).verifyNoPromoDiscount();
	},
);
