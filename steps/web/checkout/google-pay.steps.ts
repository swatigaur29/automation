/**
 * @see {@link features/web/checkout/google-pay.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

const DEFAULT_AUTH_EMAIL = 'qa@example.com';
// Playwright timeout for G Pay button — 5 s under the 60 s Cucumber step timeout.
const GPAY_BUTTON_WAIT_MS = 5_000;
const GPAY_OPTION_WAIT_MS = 55_000;

Before(async function (this: World): Promise<void> {
	// Ensure adapter is initialized (support/hooks.ts should handle this, but
	// we check here in case this hook runs first)
	if (!this.adapter) {
		await this.init();
	}
	// Pages are set up here; adapter is guaranteed to be initialized
	this.setPage('web', 'auth', createWebAuthPage(this.adapter));
	this.setPage('web', 'home', createWebHomePage(this.adapter));
	this.setPage('web', 'listing', createWebListingPage(this.adapter));
	this.setPage(
		'web',
		'listingDetail',
		createWebListingDetailPage(this.adapter),
	);
	this.setPage('web', 'checkout', createWebCheckoutPage(this.adapter));
});

Before({ tags: '@mobile-web' }, function () {
	if (RUNTIME.webFormFactor !== 'mobile') {
		throw new Error(
			'@mobile-web scenarios must run with WEB_FORM_FACTOR=mobile',
		);
	}
});

Given(
	'the user selected a mobile delivery ticket',
	{ timeout: 180_000 },
	async function (this: World) {
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').selectMetro('Chicago');
		await this.getPage(this.platform, 'home').selectPopularEvent(1);
		await this.getPage(this.platform, 'listing').selectListing(0);
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
	},
);

Given('the user completed authentication', async function (this: World) {
	await this.getPage(this.platform, 'auth').loginAsNewUser(DEFAULT_AUTH_EMAIL);
});

// 'the user is on the checkout page' — defined in steps/common/checkout.steps.ts

Given(
	'the user sees the Google Pay payment option as an available payment method',
	{ timeout: 60_000 },
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').waitForGooglePayOption(
			GPAY_OPTION_WAIT_MS,
		);
	},
);

Then(
	'the user sees the Google Pay payment option within {int} milliseconds',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'checkout').waitForGooglePayOption(
			timeoutMs,
		);
	},
);

// 'the user scrolls down the page' — defined in steps/web/checkout/paypal-checkout.steps.ts

When('the user activates Google Pay', async function (this: World) {
	await this.getPage(this.platform, 'checkout').chooseGooglePayOption();
});

Then(
	'the "Buy with G Pay" button sticks to the bottom of the viewport',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyStickyGPayButton();
	},
);

Then(
	'the user sees the Google Pay Express Checkout button',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyGooglePayExpressCheckoutButton(GPAY_BUTTON_WAIT_MS);
	},
);
