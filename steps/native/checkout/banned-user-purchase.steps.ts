import { Given, Then, When } from '@cucumber/cucumber';
import {
	BANNED_USER,
	requireBannedUserEmail,
} from '#support/config/banned-user.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CHECKOUT_NAVIGATION_TIMEOUT_MS = 60_000;
const LISTING_DETAIL_LOAD_TIMEOUT_MS = 20_000;
const MY_TICKETS_TIMEOUT_MS = 10_000;
const EXISTING_REJECTION_CHECK_TIMEOUT_MS = 1_000;

Given(
	/^(?:test config identifies the banned user account|customer user tooling marks the account banned)$/,
	function (this: World): void {
		ensureNative.call(this, 'Native banned-user purchase steps');
		requireBannedUserEmail();
	},
);

Given(
	/^(?:the banned user|the test customer) completes authentication$/,
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		const email = requireBannedUserEmail();

		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		if (BANNED_USER.phone.trim() !== '') {
			await this.getPage('native', 'auth').loginAsExistingUserOnCheckoutPage(
				email,
				BANNED_USER.phone,
			);
		} else {
			await this.getPage('native', 'auth').loginWithExactEmail(email);
		}
	},
);

Given(
	/^(?:the banned user|the test customer) reaches checkout for an available listing$/,
	{ timeout: 180_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		const home = this.getPage('native', 'home');
		const listing = this.getPage('native', 'listing');

		await home.buyTab();
		await listing.selectTicketsForNativeCheckout(home);
		await this.getPage('native', 'listingDetail').waitForPageLoad(
			LISTING_DETAIL_LOAD_TIMEOUT_MS,
		);
		await this.getPage('native', 'listingDetail').navigateToCheckoutScreen();
		await this.getPage('native', 'checkout').waitForPageLoad(
			CHECKOUT_NAVIGATION_TIMEOUT_MS,
		);
	},
);

When(
	/^(?:the banned user submits purchase|the user submits the purchase)$/,
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').pressPurchaseButton();
	},
);

Given(
	/^(?:the banned user saw|the user sees) the purchase rejection message$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		const checkout = this.getPage('native', 'checkout');
		try {
			await checkout.waitForPurchaseRejectionMessage(
				EXISTING_REJECTION_CHECK_TIMEOUT_MS,
			);
			return;
		} catch {
			await checkout.pressPurchaseButton();
			await checkout.waitForPurchaseRejectionMessage(
				CHECKOUT_NAVIGATION_TIMEOUT_MS,
			);
		}
	},
);

Then(
	'the purchase rejection message appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').waitForPurchaseRejectionMessage(
			timeoutMs,
		);
	},
);

Then(
	/^the user remains on (?:checkout|the checkout screen) within (\d+) ms$/,
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').verifyCheckoutVisible(timeoutMs);
	},
);

Then(
	"the Order Confirmation screen doesn't appear",
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage(
			'native',
			'checkout',
		).verifyOrderConfirmationNotVisible();
	},
);

Then(
	'the attempted purchase creates no receipt',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').verifyNoReceiptCreated();
	},
);

Then(
	/^no (?:ticket|order) appears in My Tickets for the attempted purchase$/,
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'home').ticketsTab();
		await this.getPage('native', 'account').waitForMyTicketsPage(
			MY_TICKETS_TIMEOUT_MS,
		);
		await this.getPage('native', 'account').verifyNoTicketCard(
			MY_TICKETS_TIMEOUT_MS,
		);
	},
);

When(
	'the user dismisses the purchase rejection message',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').dismissPurchaseRejectionMessage();
	},
);

Then(
	'the checkout screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').verifyCheckoutVisible(timeoutMs);
	},
);

Then(
	'the selected listing remains in the checkout summary',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').verifySelectedListingSummary();
	},
);

Then(
	'the payment method remains editable',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').verifyPaymentMethodEditable();
	},
);

When(
	/^the user exits (?:checkout|the checkout screen)$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'checkout').exitCheckout();
	},
);

Then(
	'the event details screen appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native banned-user purchase steps');
		await this.getPage('native', 'listingDetail').waitForPageLoad(timeoutMs);
	},
);
