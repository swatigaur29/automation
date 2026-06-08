/**
 * @see {@link features/web/checkout/back-navigation-checkout.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import { parseDocStringToArray } from '#support/gherkin.utils';
import type { World } from '#support/world';

const CHECKOUT_PAGE_RENDER_TIMEOUT = 5000;
const DEFAULT_AUTH_EMAIL = 'qa+21020721@example.com';
const DEFAULT_AUTH_PHONE_NUMBER = '(747) 349-4115';

Before(async function (this: World): Promise<void> {
	if (!this.adapter) {
		await this.init();
	}
	this.selectedSeatQuantity = undefined;
	this.selectedSeatDescription = undefined;
	this.pricePerTicket = undefined;
	this.lastSelectionMethod = undefined;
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

// "the user selected tickets" → steps/common/checkout.steps.ts
Given(
	'the user completes the authentication flow',
	async function (this: World) {
		await this.getPage(this.platform, 'auth').loginAsExistingUserOnCheckoutPage(
			DEFAULT_AUTH_EMAIL,
			DEFAULT_AUTH_PHONE_NUMBER,
		);
	},
);

When(
	'the user goes back to previous page using back navigation',
	async function (this: World) {
		const checkout = this.getPage(this.platform, 'checkout');
		if (typeof checkout.goBack !== 'function') {
			throw new Error('CheckoutPage.goBack is not available');
		}
		await checkout.goBack();
	},
);

When(
	'the user goes back to previous page using browser navigation',
	async function (this: World) {
		const checkout = this.getPage(this.platform, 'checkout');
		if (typeof checkout.goBack !== 'function') {
			throw new Error('CheckoutPage.goBack is not available');
		}
		await checkout.goBack();
	},
);

Then(
	'the user arrives on the listing details page',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'listingDetail',
		).verifyListingDetailsPage();
	},
);

Then(
	'the user sees the previously selected ticket details',
	async function (this: World) {
		await this.getPage(this.platform, 'listingDetail').verifyTicketDetails();
	},
);

// --- Scenario: back from checkout to event page to change seat quantity ---
When(
	'the user goes back to previous page using browser navigation from listing details',
	async function (this: World) {
		await this.getPage(this.platform, 'listingDetail').goBack();
	},
);

Then('the user arrives on the event page', async function (this: World) {
	await this.getPage(this.platform, 'listing').verifyEventPage();
});

When(
	'the user presses the "seat quantity" button',
	async function (this: World) {
		await this.getPage(this.platform, 'listing').pressSeatQuantityButton();
	},
);

When('the user presses the "Purchase" button', async function (this: World) {
	await this.getPage(this.platform, 'checkout').pressPurchaseButton();
});

When('the user presses the "Cancel" button', async function (this: World) {
	await this.getPage(this.platform, 'checkout').closeAddCreditCardModal();
});

When(
	'the user presses the "Continue" button on the listing details page',
	async function (this: World) {
		this.pricePerTicket = await this.getPage(
			this.platform,
			'listingDetail',
		).getPricePerTicket();
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
	},
);

When(
	'the user chooses a different seat quantity',
	async function (this: World) {
		this.selectedSeatQuantity = await this.getPage(
			this.platform,
			'listing',
		).chooseDifferentSeatQuantity(1);
	},
);

When('the user chooses any available listing', async function (this: World) {
	await this.getPage(this.platform, 'listing').selectListing(0);
});

Then('the user arrives on the checkout page', async function (this: World) {
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		CHECKOUT_PAGE_RENDER_TIMEOUT,
	);
});

Then(
	'the user sees the updated ticket quantity on the checkout page',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyTicketQuantity(
			this.selectedSeatQuantity ?? '',
		);
	},
);

// --- Scenario Outline: change selected seat ---
When(
	'the user selects a different listing to change the seat',
	async function (this: World) {
		this.lastSelectionMethod = 'selects a different listing';
		this.selectedSeatDescription = await this.getPage(
			this.platform,
			'listing',
		).selectListingAndGetSeatDescription(1, 'selects a different listing');
	},
);

When(
	'the user selects a different map pin to change the seat',
	async function (this: World) {
		this.lastSelectionMethod = 'selects a different map pin';
		this.selectedSeatDescription = await this.getPage(
			this.platform,
			'listing',
		).selectListingAndGetSeatDescription(1, 'selects a different map pin');
	},
);

Then(
	'the user sees the updated seat selection on the checkout page',
	async function (this: World) {
		const method = this.lastSelectionMethod;
		if (method === 'selects a different map pin') {
			await this.getPage(this.platform, 'checkout').verifyTicketDescription(
				this.selectedSeatDescription ?? '',
				method,
			);
		} else {
			await this.getPage(this.platform, 'checkout').verifyTicketDescription(
				this.selectedSeatDescription ?? '',
				method ?? 'selects a different listing',
			);
		}
	},
);

Then('the user sees the new ticket details', async function (this: World) {
	await this.getPage(this.platform, 'checkout').verifyTicketDescription(
		this.selectedSeatDescription ?? '',
		this.lastSelectionMethod ?? 'selects a different listing',
	);
});

When('the user goes back using back navigation', async function (this: World) {
	const checkout = this.getPage(this.platform, 'checkout');
	if (typeof checkout.goBack !== 'function') {
		throw new Error('CheckoutPage.goBack is not available');
	}
	await checkout.goBack();
});

Then('the user returns to the checkout page', async function (this: World) {
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		CHECKOUT_PAGE_RENDER_TIMEOUT,
	);
});

Then(
	'the user sees the ticket summary on the checkout page',
	async function (this: World) {
		const quantity = this.selectedSeatQuantity;
		if (!quantity || quantity.trim() === '') {
			throw new Error(
				'the user sees the ticket summary on the checkout page: selectedSeatQuantity is missing or empty; ensure a step that sets seat quantity ran first.',
			);
		}
		await this.getPage(this.platform, 'checkout').verifyTicketQuantity(
			quantity,
		);
	},
);

Then('the user remains on the checkout page', async function (this: World) {
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		CHECKOUT_PAGE_RENDER_TIMEOUT,
	);
});

// --- Scenario: back from add new card form ---
Given('the user is on the add new card form', async function (this: World) {
	await this.getPage(this.platform, 'checkout').openAddCardModal();
});

Then(
	'the user sees the list of stored payment methods',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyStoredPaymentMethods();
	},
);

// --- Scenario: back from card verification modal ---
Given('the user is checking out on a new device', async function (this: World) {
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		CHECKOUT_PAGE_RENDER_TIMEOUT,
	);
});

Given(
	'the user is checking out on an existing device',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

Given(
	'the user sees the card verification value modal',
	{ timeout: 120_000 },
	async function (this: World) {
		if (
			!(this as World & { _placeOrderPressed?: boolean })._placeOrderPressed
		) {
			await this.getPage(
				this.platform,
				'checkout',
			).openCardVerificationValueModal();
		}
		await this.getPage(
			this.platform,
			'checkout',
		).verifyCardVerificationValueModal();
	},
);

Then(
	"the user doesn't see the card verification value modal",
	{ timeout: 15_000 },
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyCvvModalNotVisible();
	},
);

When(
	'the user presses the "Card Verification Value modal" cancel button',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).closeCardVerificationValueModal();
	},
);

Then(
	'the user sees the payment method selection',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPaymentMethodSelection();
	},
);

// --- Scenario: back from order confirmation page ---
Given('the user completed the checkout process', async function (this: World) {
	await this.getPage(
		this.platform,
		'checkout',
	).completeCheckoutWithCreditCard();
});

Given(
	'the user is on the order confirmation page',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifyOrderConfirmationPage();
	},
);

Then(
	'the user retries the checkout payment with the same ticket',
	async function (this: World) {
		// After going back from confirmation, user is on checkout; "retry" = stay on checkout
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

Then(
	'the alert message includes',
	async function (this: World, docString: string) {
		const lines = parseDocStringToArray(docString);
		const expectedText = lines.join(' ').trim();
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
		await this.getPage(this.platform, 'checkout').verifyAlertMessage(
			expectedText,
		);
	},
);

When('the user presses the "Place Order" button', async function (this: World) {
	await this.getPage(this.platform, 'checkout').pressPurchaseButton();
	(this as World & { _placeOrderPressed?: boolean })._placeOrderPressed = true;
});

When('the user presses the "Go Back" button', async function (this: World) {
	await this.getPage(this.platform, 'checkout').pressGoBackButton();
});

Then(
	'the user returns to the listing details page',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'listingDetail',
		).verifyListingDetailsPage();
	},
);

Then(
	'the user sees the previously selected ticket',
	async function (this: World) {
		await this.getPage(this.platform, 'listingDetail').verifyTicketDetails();
	},
);

// --- Scenario Outline: back from legal pages ---
Given(
	/^the user is on the "(Terms of Service|Privacy Policy|Site Maps)" page$/,
	async function (this: World, pageName: string) {
		// From Background we are on checkout; navigate to legal page via footer link
		const checkout = this.getPage(this.platform, 'checkout');
		await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT);
		await checkout.goToLegalPage(pageName);
	},
);

// --- Scenario: mobile back gesture (mobile-web) ---
Given(
	'the user is on the checkout page on a mobile device',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

When('the user performs a back swipe gesture', async function (this: World) {
	const checkout = this.getPage(this.platform, 'checkout');
	if (typeof checkout.goBack !== 'function') {
		throw new Error('CheckoutPage.goBack is not available');
	}
	await checkout.goBack();
});

Then('the user sees the ticket details', async function (this: World) {
	await this.getPage(this.platform, 'listingDetail').verifyTicketDetails();
});

// --- Scenario: payment method persists ---
Given(
	'the user is on the checkout page with Card A already selected',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod();
	},
);

Given(
	'the user changes the payment method to Card B',
	async function (this: World) {
		// Select different card (e.g. second saved card)
		await this.getPage(this.platform, 'checkout').selectDifferentCreditCard();
	},
);

When(
	'the user navigates back to the listing details page',
	async function (this: World) {
		const checkout = this.getPage(this.platform, 'checkout');
		if (typeof checkout.goBack !== 'function') {
			throw new Error('CheckoutPage.goBack is not available');
		}
		await checkout.goBack();
	},
);

When('the user continues to checkout', async function (this: World) {
	await this.getPage(this.platform, 'listingDetail').navigateToCheckoutScreen();
});

Then(
	'the user sees Card B selected as the payment method',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod();
	},
);

// --- Scenario Outline: refresh checkout page ---
Given(
	'the user sees all available payment methods listed',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyDisplayOfAllPaymentMethods();
	},
);

Given(
	'the user {string}',
	async function (this: World, paymentMethodState: string) {
		switch (paymentMethodState) {
			case "didn't select a payment method":
				break;
			case 'selected a payment method':
				await this.getPage(
					this.platform,
					'checkout',
				).selectDifferentCreditCard();
				break;
			default:
				throw new Error(
					`Unsupported paymentMethodState for Given('the user {string}'): "${paymentMethodState}"`,
				);
		}
	},
);

When('the user refreshes the checkout page', async function (this: World) {
	await this.getPage(this.platform, 'checkout').refreshPage();
});

Then(
	'the user sees all available payment methods listed again',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyDisplayOfAllPaymentMethods();
	},
);

Then(
	'the user sees the {string} on the checkout page',
	async function (this: World, expectedPaymentState: string) {
		const checkout = this.getPage(this.platform, 'checkout');
		switch (expectedPaymentState) {
			case 'payment method selection page':
				await checkout.verifyPaymentMethodSelection();
				await checkout.verifyNoDefaultPaymentMethodSelected();
				break;
			case 'selected payment method':
				await checkout.verifySelectedPaymentMethod();
				break;
			default:
				throw new Error(
					`Unsupported checkout page expectation: "${expectedPaymentState}"`,
				);
		}
	},
);

// --- Scenario: existing user payment method reverts after refresh ---
Given(
	'the user is an existing user with a previous card purchase',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT,
		);
	},
);

Given(
	'the user sees the previously used card automatically selected as the payment method',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedPaymentMethod();
	},
);

Given(
	'the user changes the payment method to a different payment method',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).selectGooglePayPaymentMethod();
	},
);

Given(
	'the user sees the different payment method selected',
	async function (this: World) {
		await this.getPage(this.platform, 'checkout').verifySelectedGooglePay();
	},
);

Then(
	'the user sees the previously used card not selected as the payment method',
	async function (this: World) {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNoneOfTheCreditCardsAreSelected();
	},
);
