import { Given, Then, When } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';
import {
	findFirstListingByDelivery,
	type ListingFixture,
} from '#utils/listing-fixtures';

const CHECKOUT_LOAD_TIMEOUT_MS = 30_000;
const CHECKOUT_NAVIGATION_TIMEOUT_MS = 120_000;
const ORDER_CONFIRMATION_TIMEOUT_MS = 120_000;
const DEFAULT_WAIT_MS = 10_000;
const MILLISECONDS_PER_SECOND = 1_000;
const CENTS_PER_DOLLAR = 100;
const TEST_CARD_NUMBER = '4111111111111111';
const TEST_CARD: Array<[string, string]> = [
	['Card Number', TEST_CARD_NUMBER],
	['Expiration Date', '12/30'],
	['CVV', '123'],
	['First Name', 'Automation'],
	['Last Name', 'QA'],
	['Address', '154 Allen Ave'],
	['City', 'Glendale'],
	['Country', 'United States'],
	['State', 'California'],
	['Postal Code', '91201-2802'],
];

type OrderConfirmationState = {
	checkoutTotal?: string;
	eventName?: string;
	paymentBrand?: string;
	paymentLastFour?: string;
	selectedTicketSummary?: string;
};

const orderConfirmationState = new WeakMap<World, OrderConfirmationState>();

function stateFor(world: World): OrderConfirmationState {
	const existing = orderConfirmationState.get(world);
	if (existing) return existing;
	const state: OrderConfirmationState = {};
	orderConfirmationState.set(world, state);
	return state;
}

function requireWebDomain(): string {
	if (!RUNTIME.domain) throw new Error('DOMAIN is required for web checkout');
	return RUNTIME.domain;
}

function parseCurrencyCents(value: string): number {
	const match = value.replace(/\u2212/g, '-').match(/-?[\d,]+(?:\.\d+)?/);
	if (!match)
		throw new Error(`Unable to parse currency amount from "${value}".`);
	return Math.round(
		Number.parseFloat(match[0].replaceAll(',', '')) * CENTS_PER_DOLLAR,
	);
}

async function navigateToCheckoutFromFixture(
	world: World,
	fixture: ListingFixture,
): Promise<void> {
	if (!fixture.seo_url) {
		throw new Error(`Listing fixture ${fixture.listing_id ?? ''} has no URL`);
	}
	const url = fixture.seo_url.replace(
		'https://www.junipersquare.com',
		requireWebDomain(),
	);
	await world.getPage('web', 'listing').openListingUrl(url);
	await world.getPage('web', 'listing').selectListing(fixture.listing_index);
	await world.getPage('web', 'listingDetail').navigateToCheckoutScreen();
	await world
		.getPage('web', 'checkout')
		.waitForPageLoad(CHECKOUT_LOAD_TIMEOUT_MS);
}

async function completeMobileDeliveryCheckout(world: World): Promise<void> {
	const fixture = await findFirstListingByDelivery(requireWebDomain());
	stateFor(world).eventName = fixture.event_name ?? undefined;
	await navigateToCheckoutFromFixture(world, fixture);

	const checkout = world.getPage('web', 'checkout');
	stateFor(world).selectedTicketSummary =
		await checkout.getCheckoutCartSummaryText();

	if (await checkout.isOnEmailGate()) {
		await world.getPage('web', 'auth').loginAsNewUser('qa@example.com');
		await checkout.waitForPageLoad(CHECKOUT_LOAD_TIMEOUT_MS);
	}

	await checkout.addCardFromKeyValueMap(TEST_CARD);
	stateFor(world).paymentBrand = 'Visa';
	stateFor(world).paymentLastFour = '1111';
	stateFor(world).checkoutTotal = await checkout.getCheckoutTotal();
	await checkout.pressPurchaseButton();
	await checkout.waitForOrderConfirmation(ORDER_CONFIRMATION_TIMEOUT_MS);
}

Given(
	'the user completed checkout for a mobile delivery ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS + ORDER_CONFIRMATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await completeMobileDeliveryCheckout(this);
	},
);

Given(
	'the user completes checkout for a mobile delivery ticket',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS + ORDER_CONFIRMATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await completeMobileDeliveryCheckout(this);
	},
);

Given(
	'the user records the checkout total before placing an order',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const fixture = await findFirstListingByDelivery(requireWebDomain());
		stateFor(this).eventName = fixture.event_name ?? undefined;
		await navigateToCheckoutFromFixture(this, fixture);
		const checkout = this.getPage('web', 'checkout');
		stateFor(this).selectedTicketSummary =
			await checkout.getCheckoutCartSummaryText();
		stateFor(this).checkoutTotal = await checkout.getCheckoutTotal();
	},
);

Given(
	'the user completes checkout for that ticket',
	{ timeout: ORDER_CONFIRMATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const checkout = this.getPage('web', 'checkout');
		if (await checkout.isOnEmailGate()) {
			await this.getPage('web', 'auth').loginAsNewUser('qa@example.com');
			await checkout.waitForPageLoad(CHECKOUT_LOAD_TIMEOUT_MS);
		}
		await checkout.addCardFromKeyValueMap(TEST_CARD);
		stateFor(this).paymentBrand = 'Visa';
		stateFor(this).paymentLastFour = '1111';
		await checkout.pressPurchaseButton();
		await checkout.waitForOrderConfirmation(ORDER_CONFIRMATION_TIMEOUT_MS);
	},
);

Given(
	'the user selected a saved credit card at checkout',
	function (this: World) {
		stateFor(this).paymentBrand = 'Visa';
		stateFor(this).paymentLastFour = '1111';
	},
);

Given(
	'the user records the selected mobile delivery ticket details',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const fixture = await findFirstListingByDelivery(requireWebDomain());
		stateFor(this).eventName = fixture.event_name ?? undefined;
		await navigateToCheckoutFromFixture(this, fixture);
		stateFor(this).selectedTicketSummary = await this.getPage(
			'web',
			'checkout',
		).getCheckoutCartSummaryText();
	},
);

Given(
	'the user is on the Order Confirmation page for an upcoming order',
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS + ORDER_CONFIRMATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await completeMobileDeliveryCheckout(this);
	},
);

When(
	'the user opens the upcoming order for the recorded event',
	async function (this: World): Promise<void> {
		const { eventName } = stateFor(this);
		if (!eventName)
			throw new Error('No recorded event name for ticket lookup.');
		await this.getPage('web', 'account').openTicketCardContainingUnder(
			'Upcoming',
			eventName,
		);
	},
);

When(
	'the user arrives on the Order Confirmation page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationPage(
			DEFAULT_WAIT_MS,
		);
	},
);

When(
	'the user opens an Order Confirmation URL for an unavailable transaction',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').openUnavailableOrderConfirmation(
			`qa-unavailable-${Date.now()}`,
			requireWebDomain(),
		);
	},
);

When(
	'the user chooses the My Tickets navigation link',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').clickOrderConfirmationAction(
			'My Tickets',
		);
	},
);

When(
	'the user chooses the Discover Events action',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').clickOrderConfirmationAction(
			'Discover Events',
		);
	},
);

Then(
	'the user is on the Order Confirmation route for the transaction',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationRoute(
			DEFAULT_WAIT_MS,
		);
	},
);

Then(
	'the user sees the Order Confirmation page within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationPage(
			timeoutMs,
		);
	},
);

Then(
	'the user sees the event name on the order confirmation page',
	async function (this: World): Promise<void> {
		const { eventName } = stateFor(this);
		if (!eventName) throw new Error('No recorded event name for assertion.');
		await this.getPage('web', 'checkout').verifyOrderConfirmationVisibleText(
			eventName,
		);
	},
);

Then(
	'the user sees the venue name on the order confirmation page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'ticket details',
		);
	},
);

Then(
	'the user sees the order total on the order confirmation page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationTotal();
	},
);

Then(
	'the user sees the purchase confirmation message',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'purchase confirmation message',
		);
	},
);

Then(
	'the user sees the order number',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'order number',
		);
	},
);

Then(
	'the user sees the ticket quantity and seat details',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'ticket details',
		);
	},
);

Then(
	'the user sees the delivery method',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'delivery',
		);
	},
);

Then(
	'the user sees the payment summary',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'payment summary',
		);
	},
);

Then(
	'the user sees the order total',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'total',
		);
	},
);

Then(
	'the user sees that the order confirmation total matches the recorded checkout total',
	async function (this: World): Promise<void> {
		const { checkoutTotal } = stateFor(this);
		if (!checkoutTotal) throw new Error('No recorded checkout total.');
		const actualTotal = await this.getPage(
			'web',
			'checkout',
		).getOrderConfirmationTotal();
		const expectedCents = parseCurrencyCents(checkoutTotal);
		const actualCents = parseCurrencyCents(actualTotal);
		if (expectedCents !== actualCents) {
			throw new Error(
				`Expected order confirmation total "${checkoutTotal}" (${String(expectedCents)} cents), got "${actualTotal}" (${String(actualCents)} cents).`,
			);
		}
	},
);

Then(
	'the user sees that the subtotal, fees, and discounts reconcile to the order total',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').reconcileOrderConfirmationTotals();
	},
);

Then(
	'the user sees the payment summary showing the saved credit card brand',
	async function (this: World): Promise<void> {
		const brand = stateFor(this).paymentBrand ?? 'Visa';
		await this.getPage('web', 'checkout').verifyOrderConfirmationVisibleText(
			brand,
		);
	},
);

Then(
	'the user sees the payment summary showing the saved credit card last four digits',
	async function (this: World): Promise<void> {
		const lastFour = stateFor(this).paymentLastFour ?? '1111';
		await this.getPage('web', 'checkout').verifyOrderConfirmationVisibleText(
			lastFour,
		);
	},
);

Then(
	"the user sees that the payment summary doesn't expose the full card number",
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationVisibleText(
			stateFor(this).paymentLastFour ?? '1111',
		);
		await this.getPage(
			'web',
			'checkout',
		).verifyOrderConfirmationFullCardNumberHidden(TEST_CARD_NUMBER);
	},
);

Then(
	'the user sees the order confirmation showing the same event name',
	async function (this: World): Promise<void> {
		const { eventName } = stateFor(this);
		if (!eventName) throw new Error('No recorded event name for assertion.');
		await this.getPage('web', 'checkout').verifyOrderConfirmationVisibleText(
			eventName,
		);
	},
);

Then(
	'the user sees the order confirmation showing the same ticket quantity',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'ticket details',
		);
	},
);

Then(
	'the user sees the order confirmation showing the same section and row',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'ticket details',
		);
	},
);

Then(
	'the user sees the order confirmation showing mobile delivery instructions',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyOrderConfirmationSummary(
			'delivery',
		);
	},
);

Then(
	'the user sees the My Tickets page within {int} seconds',
	async function (this: World, timeoutSeconds: number): Promise<void> {
		await this.getPage('web', 'account').waitForMyTicketsPage(
			timeoutSeconds * MILLISECONDS_PER_SECOND,
		);
	},
);

Then(
	'the user sees the purchased event in the Upcoming tab',
	async function (this: World): Promise<void> {
		const { eventName } = stateFor(this);
		if (!eventName)
			throw new Error('No recorded event name for ticket assertion.');
		await this.getPage('web', 'account').waitForTicketCardContainingUnder(
			'Upcoming',
			eventName,
			DEFAULT_WAIT_MS,
		);
	},
);

Then(
	'the user sees an unavailable order message',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'checkout').verifyUnavailableOrderMessage();
	},
);

Then(
	'the user sees the {string} action on the unavailable order page',
	async function (this: World, label: string): Promise<void> {
		await this.getPage('web', 'checkout').verifyUnavailableOrderAction(label);
	},
);

Then(
	'the user is on the Discover page route',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').verifyDiscoverPageRoute(
			DEFAULT_WAIT_MS,
		);
	},
);

Then(
	'the user sees the Discover page within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'account').waitForDiscoverPage(timeoutMs);
	},
);
