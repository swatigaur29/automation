import { Given, Then, When } from '@cucumber/cucumber';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const SELL_PAGE_WAIT_MS = 20_000;

Given(
	'the native resale fixture user completes authentication',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginWithEmail(
			TEST_CREDENTIALS.resale.sellerEmail,
		);
	},
);

Given(
	'the native user owns an active listing',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		if (!TEST_CREDENTIALS.resale.activeListingId) {
			throw new Error(
				'NATIVE_RESALE_ACTIVE_LISTING_ID is required for native resale automation. Seed it with myapp-cli create_customer_resale_listing, then set the active resale listing id for this fixture user.',
			);
		}
		await this.getPage('native', 'home').sellTab();
		await this.getPage('native', 'sell').waitForActiveListingById(
			TEST_CREDENTIALS.resale.activeListingId,
			SELL_PAGE_WAIT_MS,
		);
	},
);

Given(
	'the native user opens the adjust ticket price screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').openAdjustTicketPriceScreenForListing(
			TEST_CREDENTIALS.resale.activeListingId,
		);
	},
);

Then(
	'the user sees the current listing price in the price input',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForCurrentListingPriceInput(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the user sees the price guidance section',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForPriceGuidanceSection(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the user sees the {string} input field receive focus',
	async function (this: World, fieldName: string): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		if (fieldName !== 'Price Per Ticket') {
			throw new Error(`Unsupported native sell input field "${fieldName}".`);
		}
		await this.getPage('native', 'sell').waitForPriceInputFocused(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the user sees the minimum price in the price guidance range',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForMinimumPriceGuidance(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the user sees the maximum price in the price guidance range',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForMaximumPriceGuidance(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the user sees the recommended price in the price guidance section',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForRecommendedPriceGuidance(
			SELL_PAGE_WAIT_MS,
		);
	},
);

When(
	'the user clears the {string} input field',
	async function (this: World, fieldName: string): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		if (fieldName !== 'Price Per Ticket') {
			throw new Error(`Unsupported native sell input field "${fieldName}".`);
		}
		await this.getPage('native', 'sell').clearPricePerTicketInput();
	},
);

When(
	'the user enters {string} in the {string} input field',
	async function (
		this: World,
		price: string,
		fieldName: string,
	): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		if (fieldName !== 'Price Per Ticket') {
			throw new Error(`Unsupported native sell input field "${fieldName}".`);
		}
		await this.getPage('native', 'sell').enterPricePerTicket(price);
	},
);

Then(
	'the user sees the payout breakdown update',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForPayoutBreakdown(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the user sees the estimated payout amount reflect the new price',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForEstimatedPayoutAmount(
			SELL_PAGE_WAIT_MS,
		);
	},
);

When(
	'the native sell user presses the {string} button',
	async function (this: World, buttonName: string): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		if (buttonName !== 'Set') {
			throw new Error(`Unsupported native sell button "${buttonName}".`);
		}
		await this.getPage('native', 'sell').pressSetButton();
	},
);

Then(
	'the user sees the success message:',
	async function (this: World, docString: string): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		await this.getPage('native', 'sell').waitForPriceUpdateSuccess(
			docString.trim(),
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the native sell {string} button appears disabled',
	async function (this: World, buttonName: string): Promise<void> {
		ensureNative.call(this, 'Native adjust-price steps');
		if (buttonName !== 'Set') {
			throw new Error(`Unsupported native sell button "${buttonName}".`);
		}
		await this.getPage('native', 'sell').waitForSetButtonState(
			'disabled',
			SELL_PAGE_WAIT_MS,
		);
	},
);

When('the native pricing service becomes unavailable', function (): never {
	throw new Error(
		'Native pricing service failure simulation requires a service-mocking harness before this manual scenario can be automated.',
	);
});

Then(
	'the native sell user sees the error alert:',
	function (docString: string): never {
		throw new Error(
			`Native sell error alert validation is manual until pricing service failure can be forced deterministically. Expected: ${docString.trim()}`,
		);
	},
);
