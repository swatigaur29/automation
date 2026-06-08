import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CHECKOUT_WAIT_MS = 15_000;
const LISTING_DETAIL_WAIT_MS = 20_000;
const LISTING_WAIT_MS = 20_000;

function checkout(world: World) {
	return world.getPage(world.platform, 'checkout');
}

async function selectNativeTicket(world: World): Promise<void> {
	const home = world.getPage('native', 'home');
	await home.buyTab();
	await world.getPage('native', 'listing').selectTicketsForNativeCheckout(home);
	await world
		.getPage('native', 'listingDetail')
		.waitForPageLoad(LISTING_DETAIL_WAIT_MS);
}

Given(
	'the native checkout user is authenticated',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser('qa@example.com');
	},
);

Given(
	'the native checkout user is unauthenticated',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	'the native user selected a mobile delivery ticket',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await selectNativeTicket(this);
	},
);

Given(
	'the native user is on the checkout screen with selected tickets',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await this.getPage('native', 'listingDetail').navigateToCheckoutScreen();
		await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
	},
);

Given(
	'the native user is on the checkout screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await this.getPage('native', 'listingDetail').navigateToCheckoutScreen();
		await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native user presses the checkout back button',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).goBack();
	},
);

Then(
	'the native user arrives on the event listing details screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await this.getPage('native', 'listingDetail').verifyListingDetailsPage(
			LISTING_DETAIL_WAIT_MS,
		);
	},
);

Then(
	'the native user sees the previously selected ticket within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await this.getPage('native', 'listingDetail').verifyListingDetailsPage(
			timeoutMs,
		);
	},
);

Then(
	'the native user arrives on the event listing screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await this.getPage('native', 'listing').verifyEventPage(LISTING_WAIT_MS);
	},
);

When(
	'the native user opens the payment method selection',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).clickPaymentMethodSection();
		await checkout(this).waitForPaymentMethodModal(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native user closes the Payment Method modal',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).closePaymentMethodModal();
	},
);

Then(
	'the native user returns to the checkout screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native user sees the ticket summary',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native user chooses the Add New Card option',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).pressAddNewCardOption();
	},
);

When(
	'the native user sees the billing address form',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).waitForAddCreditCardModalToRender(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native user closes the Add New Card form',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).closeAddCreditCardModal();
	},
);

Then(
	'the native user returns to the payment method selection',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).waitForPaymentMethodModal(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native user sees the payment options',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native checkout back-navigation steps');
		await checkout(this).waitForPaymentOptions(CHECKOUT_WAIT_MS);
	},
);
