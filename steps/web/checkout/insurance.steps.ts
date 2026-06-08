/**
 * @see {@link features/web/checkout/insurance.feature}
 */

// Steps also used in this feature but implemented in other files:
// - "the user is on the checkout page" → steps/web/checkout/paypal-checkout.steps.ts

import { Before, type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import { RUNTIME } from '#support/config/runtime.config';
import { parseDocStringToEntries } from '#support/gherkin.utils';
import type { World } from '#support/world';
import { findFirstListingByDelivery } from '#utils/listing-fixtures';

const INSURANCE_SECTION_TIMEOUT = 5_000;
const LISTING_SCAN_MAX_PAGES = 5;
const POST_NAV_MODAL_DISMISS_TIMEOUT = 3_000;
const LISTING_CARD_RENDER_TIMEOUT = 30_000;
const DEFAULT_AUTH_EMAIL = 'qa+21020721@example.com';
const DEFAULT_AUTH_PHONE_NUMBER = '(747) 349-4115';

Before({ tags: '@insurance' }, async function (this: World): Promise<void> {
	if (!this.adapter) {
		await this.init();
	}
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

// ─── Navigation / setup ───────────────────────────────────────────────────────

Given(
	'the user selected a mobile delivery ticket for a USA event',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		const domain = RUNTIME.domain;
		if (!domain) {
			throw new Error(
				'RUNTIME.domain is not configured. Set the DOMAIN environment variable.',
			);
		}
		if (typeof this.adapter.goto !== 'function') {
			throw new Error('Adapter does not support goto()');
		}

		const fixture = await findFirstListingByDelivery(
			domain,
			LISTING_SCAN_MAX_PAGES,
		);

		if (!fixture.seo_url) {
			throw new Error('Fixture missing seo_url — cannot navigate to event');
		}

		// Visit home page first to establish session state (sets metro cookies
		// required for listing cards to render on the event page).
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').dismissBlockingModalIfPresent();
		await this.getPage(this.platform, 'home').selectMetro('Atlanta');

		await this.adapter.goto(fixture.seo_url);
		await this.getPage(this.platform, 'home').dismissBlockingModalIfPresent(
			POST_NAV_MODAL_DISMISS_TIMEOUT,
		);
		await this.getPage(this.platform, 'listing').selectListing(
			fixture.listing_index,
			LISTING_CARD_RENDER_TIMEOUT,
		);

		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
	},
);

Given(
	'the user chooses a ticket for a Canada event',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').dismissBlockingModalIfPresent();
		await this.getPage(this.platform, 'home').selectMetro('Toronto');
		await this.getPage(this.platform, 'home').selectPopularEvent(1);
		await this.getPage(this.platform, 'listing').selectListing(0);
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
	},
);

Given(
	'the user completes authentication with a new account',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'auth').loginAsNewUser(
			DEFAULT_AUTH_EMAIL,
		);
	},
);

Given(
	'the user completed authentication using an existing account',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'auth').loginAsExistingUserOnCheckoutPage(
			DEFAULT_AUTH_EMAIL,
			DEFAULT_AUTH_PHONE_NUMBER,
		);
	},
);

Given(
	'the user completes checkout with insurance',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').chooseYesInsuranceOption();
		await this.getPage(this.platform, 'checkout').waitForInsuranceModal();
		await this.getPage(this.platform, 'checkout').enterInsuranceUserDetails(
			'Test',
			'User',
			'95112',
		);
		await this.getPage(this.platform, 'checkout').submitInsuranceDetails();
		await this.getPage(
			this.platform,
			'checkout',
		).completeCheckoutWithCreditCard();
	},
);

// ─── Insurance section assertions ─────────────────────────────────────────────

Then(
	'the user sees a "Make My Purchase Reimbursable" section within {int} milliseconds with message:',
	async function (
		this: World,
		timeoutMs: number,
		docString: string,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForInsuranceSectionWithMessage(docString.trim(), timeoutMs);
	},
);

Then(
	'the user sees a "Make My Purchase Reimbursable" section',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForInsuranceSection(
			INSURANCE_SECTION_TIMEOUT,
		);
	},
);

Then(
	'the user sees the "Recommended" tag for the "Yes, Add Ticket Protection" option',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').assertRecommendedTagVisible();
	},
);

Then(
	"the user sees an insurance option that's not selected by default",
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceNotSelectedByDefault();
	},
);

Then(
	'the user sees insurance coverage details with pricing',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceCoverageDetails();
	},
);

Then(
	'the user sees insurance terms and conditions',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').assertInsuranceTermsVisible();
	},
);

Then(
	'the user sees insurance terms and conditions section',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').assertInsuranceTermsVisible();
	},
);

Then(
	'the user no longer sees a "Make My Purchase Reimbursable" section',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForInsuranceSectionHidden(
			INSURANCE_SECTION_TIMEOUT,
		);
	},
);

Then(
	'the user doesn\'t see a "Make My Purchase Reimbursable" section',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForInsuranceSectionHidden(
			INSURANCE_SECTION_TIMEOUT,
		);
	},
);

// ─── Insurance option selection ───────────────────────────────────────────────

When(
	'the user chooses to add ticket protection',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').chooseYesInsuranceOption();
	},
);

When(
	'the user chooses the {string} option',
	async function (this: World, option: string): Promise<void> {
		if (option === 'Yes, Add Ticket Protection') {
			await this.getPage(this.platform, 'checkout').chooseYesInsuranceOption();
		} else if (option === "No, I don't want insurance") {
			await this.getPage(this.platform, 'checkout').chooseNoInsuranceOption();
		} else {
			throw new Error(`Unknown insurance option: "${option}"`);
		}
	},
);

When(
	'the user chooses the insurance option',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').chooseInsuranceOption();
	},
);

When(
	'the user closes the "Make My Purchase Reimbursable" modal',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').closeInsuranceModal();
	},
);

Then(
	'the user sees the insurance option as deselected',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceNotSelectedByDefault();
	},
);

// ─── Insurance modal ──────────────────────────────────────────────────────────

Then(
	'the user sees the "Make My Purchase Reimbursable" modal',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForInsuranceModal();
	},
);

Then(
	'the user sees the "Make My Purchase Reimbursable" modal within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForInsuranceModal(
			timeoutMs,
		);
	},
);

Then(
	'the fields are pre-populated with the following details:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		const rows = dataTable.raw();
		// Skip header row, collect field names from remaining rows
		const fields = rows.slice(1).map((row) => (row[0] ?? '').trim());
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceFieldsPrePopulated(fields);
	},
);

When(
	'the user fills in the insurance details:',
	{ timeout: 60_000 },
	async function (this: World, dataTable: DataTable): Promise<void> {
		const getValue = (field: string): string =>
			dataTable.rowsHash()[field] ?? '';
		await this.getPage(this.platform, 'checkout').enterInsuranceUserDetails(
			getValue('First Name'),
			getValue('Last Name'),
			getValue('Postal Code'),
		);
	},
);

When(
	'the user submits the details',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').submitInsuranceDetails();
	},
);

Then(
	'the user doesn\'t see the "Make My Purchase Reimbursable" modal',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').assertInsuranceModalHidden();
	},
);

When(
	'the user enters the user details:',
	async function (this: World, docString: string): Promise<void> {
		const entries = parseDocStringToEntries(docString);
		const getValue = (key: string): string => {
			const entry = entries.find(([k]) => k.trim() === key);
			return entry ? entry[1].trim() : '';
		};
		const firstName = getValue('First Name');
		const lastName = getValue('Last Name');
		const postalCode = getValue('Postal Code');
		await this.getPage(this.platform, 'checkout').enterInsuranceUserDetails(
			firstName,
			lastName,
			postalCode,
		);
	},
);

Then(
	'the user sees the {string} error message in the "Make My Purchase Reimbursable" modal',
	async function (this: World, expectedError: string): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceModalFieldError(expectedError);
	},
);

// ─── Insurance totals ─────────────────────────────────────────────────────────

Then(
	'the user sees the insurance amount added to the total',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceAmountInTotal();
		this.insuranceAmount = await this.getPage(
			this.platform,
			'checkout',
		).getInsuranceAmountFromTotal();
	},
);

When(
	'the user records the checkout total',
	async function (this: World): Promise<void> {
		this.checkoutTotal = await this.getPage(
			this.platform,
			'checkout',
		).getCheckoutTotal();
	},
);

Then(
	"the user sees the insurance amount isn't added to the total amount",
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceAmountNotInTotal();
	},
);

Then(
	'the user sees the insurance amount removed from the total amount',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceAmountRemoved();
	},
);

Then(
	'the user sees the total amount reduced',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		if (!this.checkoutTotal) {
			throw new Error(
				'Checkout total was not captured. Run "the user records the checkout total" before this step.',
			);
		}
		await this.getPage(this.platform, 'checkout').assertCheckoutTotalReduced(
			this.checkoutTotal,
		);
	},
);

// ─── Promo code ───────────────────────────────────────────────────────────────

When(
	'the user presses the "Add Promo Code" link',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressAddPromoCodeLink();
	},
);

Then(
	'the user sees the "Add Promo" modal',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForPromoModal();
	},
);

When(
	'the user provides valid promo code {string}',
	async function (this: World, promoCode: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').enterPromoCode(promoCode);
	},
);

When(
	'the user presses on the "Apply" button',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressApplyPromoButton();
	},
);

Then(
	'the user sees the promo code discount amount',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').assertPromoDiscountVisible();
	},
);

// ─── Payment options ──────────────────────────────────────────────────────────

When(
	'the user chooses {string} payment option',
	{ timeout: 60_000 },
	async function (this: World, paymentMethod: string): Promise<void> {
		await this.getPage(this.platform, 'checkout').choosePaymentOption(
			paymentMethod,
		);
	},
);

async function completeCheckoutWithPaymentMethod(
	world: World,
	paymentMethod: string,
): Promise<void> {
	switch (paymentMethod) {
		case 'Credit Card':
			await world
				.getPage(world.platform, 'checkout')
				.completeCheckoutWithCreditCard();
			break;
		case 'PayPal':
			await world
				.getPage(world.platform, 'checkout')
				.choosePayPalPaymentOption();
			await world.getPage(world.platform, 'checkout').authorizePayPalPayment();
			break;
		case 'Affirm':
			await world
				.getPage(world.platform, 'checkout')
				.choosePaymentOption('Affirm');
			await world.getPage(world.platform, 'checkout').pressPurchaseButton();
			break;
		case 'Apple Pay':
			throw new Error('Apple Pay is not supported in automation');
		case 'Google Pay':
			await world.getPage(world.platform, 'checkout').chooseGooglePayOption();
			await world.getPage(world.platform, 'checkout').pressPurchaseButton();
			break;
		default:
			throw new Error(`Unknown payment method: "${paymentMethod}"`);
	}
}

When(
	'the user completes checkout with {string} payment option',
	{ timeout: 120_000 },
	async function (this: World, paymentMethod: string): Promise<void> {
		await completeCheckoutWithPaymentMethod(this, paymentMethod);
	},
);

When(
	/^the user completes checkout with (.+) payment option$/,
	{ timeout: 120_000 },
	async function (this: World, paymentMethod: string): Promise<void> {
		await completeCheckoutWithPaymentMethod(this, paymentMethod);
	},
);

// ─── Order Confirmation ───────────────────────────────────────────────────────

Then(
	'the user sees the "Order Confirmation" page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForOrderConfirmation();
	},
);

Then(
	'the user sees the insurance status as pending with the message:',
	async function (this: World, docString: string): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).waitForInsurancePendingMessage(
			docString.trim(),
			INSURANCE_SECTION_TIMEOUT,
		);
	},
);

Then(
	'the XCover Ticket Protection appears below the Total in the "Order Confirmation" page',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').assertXCoverBelowTotal();
	},
);

Then(
	'the user sees the insurance amount is same as the one displayed on the checkout page',
	async function (this: World): Promise<void> {
		if (!this.insuranceAmount) {
			throw new Error(
				'Insurance amount was not captured. Run "the user sees the insurance amount added to the total" before this step.',
			);
		}
		await this.getPage(
			this.platform,
			'checkout',
		).assertInsuranceAmountMatchesCheckout(this.insuranceAmount);
	},
);

Then(
	"the total amount doesn't include the insurance amount",
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertTotalExcludesInsurance();
	},
);

Then(
	'the user doesn\'t see insurance section on the "Order Confirmation" page',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertNoInsuranceSectionOnConfirmation();
	},
);

Then(
	'the user sees the "Protected by XCover" label on "Order Confirmation" page',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).assertProtectedByXCoverLabel();
	},
);

// ─── Learn more / View Details links ─────────────────────────────────────────

Then(
	'the user sees the XCover website in a new tab within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).pressLearnMoreLinkAndWaitForXCoverTab(timeoutMs);
	},
);

When(
	'the user presses on the "View Details" link',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressViewDetailsLink();
	},
);

Then(
	'the user sees the XCover website in the same tab within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForXCoverSameTab(
			timeoutMs,
		);
	},
);
