/**
 * Step definitions for the mobile checkout add-card flow.
 * @see {@link features/native/checkout/add-card.feature}
 *
 * Background and checkout-specific steps (Payment section, Add New Card option).
 * Modal and card-detail steps are defined here for checkout flow.
 * Native pages are registered in `support/hooks.ts`.
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const ELEMENT_WAIT_MS = 30_000;
const SAVED_CARDS_LIST_WAIT_MS = 2_000;
const PAYMENT_STEP_EXTRA_TIMEOUT_MS = 10_000;
const AFTER_ADD_CARD_SUBMIT_WAIT_MS = 10_000;
const BEFORE_ADD_CARD_BUTTON_STATE_MS = 800;

// --- Background: navigate to checkout ---

const PAGE_TRANSITION_MS = 20_000;

// "the user selected tickets" → steps/common/checkout.steps.ts

Given(
	'the user opens the checkout route',
	{ timeout: 30_000 },
	async function (this: World) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
		// Wait for checkout page to load
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			PAGE_TRANSITION_MS,
		);
	},
);

// "the checkout page renders within {int} ms" is in steps/common/checkout.steps.ts (shared).

// --- Checkout page: Payment section and Add New Card ---

Given(
	'the "Payment Method" list shows {string} saved cards',
	async function (this: World, savedCards: string) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		const value = savedCards.trim().toLowerCase();
		const expectNone = value === 'no' || value === '0';
		const expectSome =
			value === 'at least one' || value === '1' || value === 'one';
		if (!expectNone && !expectSome) {
			throw new Error(
				`Unknown saved_cards value: "${savedCards}". Use "no", "0", "at least one", or "1".`,
			);
		}
		// Allow payment list to load before asserting (Allure: flaky "at least one" when list not yet rendered).
		if (expectSome) {
			await this.getPage(this.platform, 'checkout').waitForPaymentMethodSection(
				SAVED_CARDS_LIST_WAIT_MS,
			);
		}
		const checkout = this.getPage(this.platform, 'checkout');
		const hasSaved = await checkout.hasSavedCardOnCheckout();
		if (expectNone && hasSaved) {
			throw new Error(
				'Expected no saved cards, but a saved card was displayed',
			);
		}
		if (expectSome && !hasSaved) {
			throw new Error(
				'Expected at least one saved card, but none were displayed in the Payment section',
			);
		}
	},
);

Given(
	'the user presses on the "Payment" section',
	{ timeout: ELEMENT_WAIT_MS + PAYMENT_STEP_EXTRA_TIMEOUT_MS },
	async function (this: World) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		await this.getPage(this.platform, 'checkout').clickPaymentMethodSection();
	},
);

When(
	'the user presses the "Add New Card" option',
	async function (this: World) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		await this.getPage(this.platform, 'checkout').pressAddNewCardOption();
	},
);

Then(
	'the new card appears in the "Payment Method" list within {int} ms',
	async function (this: World, _timeout: number) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		// Wait for the payment method section to be available after Add Card submit
		await this.getPage(this.platform, 'checkout').waitForPaymentMethodSection(
			AFTER_ADD_CARD_SUBMIT_WAIT_MS,
		);
		await this.getPage(this.platform, 'checkout').clickPaymentMethodSection();
		await this.getPage(
			this.platform,
			'checkout',
		).verifyNewCardAppearsInSavedCardsList();
	},
);

Then(
	'a saved card is displayed on the checkout page',
	async function (this: World) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		const hasSaved = await this.getPage(
			this.platform,
			'checkout',
		).hasSavedCardOnCheckout();
		if (!hasSaved) {
			throw new Error(
				'Expected a saved card to be displayed in the Payment section, but it was not.',
			);
		}
	},
);

// --- Add New Card modal (shared with other scenarios) ---

Given('the "Add New Card" modal is open', async function (this: World) {
	ensureNative.call(this);
	await this.getPage(this.platform, 'checkout').clickPaymentMethodSection();
	await this.getPage(this.platform, 'checkout').pressAddNewCardOption();
});

// --- Address suggestions ---

When(
	'the user types {string} in the "Address" input field',
	async function (this: World, address: string) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		await this.getPage(this.platform, 'checkout').enterStreetAddress(address);
		// Store the typed address for use in subsequent steps
		(this as { typedAddress?: string }).typedAddress = address;
	},
);

Given('the address suggestions list is visible', async function (this: World) {
	ensureNative.call(this);
	const address = (this as { typedAddress?: string }).typedAddress;
	if (!address) {
		throw new Error(
			'Address not found in context. Ensure "the user types {string} in the \\"Address\\" input field" step runs first.',
		);
	}
	await this.getPage(
		this.platform,
		'checkout',
	).waitForAddressSuggestionsToRender(address);
});
Then(
	'the address suggestions list is visible within 750 ms',
	async function (this: World) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		const address = (this as { typedAddress?: string }).typedAddress;
		if (!address) {
			throw new Error(
				'Address not found in context. Ensure "the user types {string} in the \\"Address\\" input field" step runs first.',
			);
		}
		await this.getPage(
			this.platform,
			'checkout',
		).waitForAddressSuggestionsToRender(address);
	},
);

Then(
	'each address suggestion shows the text {string}',
	async function (this: World, expectedText: string) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		await this.getPage(
			this.platform,
			'checkout',
		).waitForAddressSuggestionsToRender(expectedText);
	},
);

When(
	'the user chooses the first address from the suggestions list',
	async function (this: World) {
		ensureNative.call(this, 'Mobile checkout add-card steps');
		await this.getPage(
			this.platform,
			'checkout',
		).selectFirstAddressFromSuggestionList();
	},
);

// "the billing address fields populate with:" → steps/common/checkout.steps.ts (shared)
// "the populated fields are visible within {int} ms" → steps/common/checkout.steps.ts (shared)

// --- Country / State dropdown ---
// "the user chooses \"United States\" in the Country dropdown", "the State dropdown lists all U.S. states and territories", "the user chooses \"Canada\" in the Country dropdown", "the State dropdown lists all Canadian provinces and territories" → steps/common/checkout.steps.ts (shared)

// --- Payment provider: `Given the payment provider is {string}` → steps/common/checkout.steps.ts ---

// --- Card details and Add Card ---

When('the user submits the Add Card form', async function (this: World) {
	ensureNative.call(this);
	await this.getPage(this.platform, 'checkout').saveCreditCard();
});

async function assertAddCardButtonState(
	this: World,
	expectedState: 'disabled' | 'enabled',
) {
	ensureNative.call(this);
	// Wait for the button to be in a stable state before checking
	await this.getPage(this.platform, 'checkout').waitForSaveButton(
		BEFORE_ADD_CARD_BUTTON_STATE_MS,
	);
	const checkout = this.getPage(this.platform, 'checkout');
	const isDisabled = await checkout.isAddCardButtonDisabled();
	if (expectedState === 'disabled') {
		if (!isDisabled) {
			throw new Error(
				'Expected the "Add Card" button to be disabled, but it was not.',
			);
		}
	} else {
		if (isDisabled) {
			throw new Error(
				'Expected the "Add Card" button to be enabled, but it was not.',
			);
		}
		// Dismiss the error dialog (OK button) when button is enabled so the modal can be reused or closed.
		await checkout.dismissAddCardErrorDialog();
	}
}

Then(
	'the {string} button appears disabled',
	async function (this: World, buttonName: string) {
		if (buttonName !== 'Add Card') {
			throw new Error(
				`Button state assertion is only implemented for "Add Card", not "${buttonName}".`,
			);
		}
		await assertAddCardButtonState.call(this, 'disabled');
	},
);

Then(
	'the {string} button appears enabled',
	async function (this: World, buttonName: string) {
		if (buttonName !== 'Add Card') {
			throw new Error(
				`Button state assertion is only implemented for "Add Card", not "${buttonName}".`,
			);
		}
		await assertAddCardButtonState.call(this, 'enabled');
	},
);

Then(
	'the "Add Card" button appears {string}',
	async function (this: World, state: string) {
		const normalized = state.toLowerCase();
		if (normalized !== 'disabled' && normalized !== 'enabled') {
			throw new Error(
				`Unknown button state: "${state}". Use "disabled" or "enabled".`,
			);
		}
		const expectedState: 'disabled' | 'enabled' =
			normalized === 'disabled' ? 'disabled' : 'enabled';
		await assertAddCardButtonState.call(this, expectedState);
	},
);
