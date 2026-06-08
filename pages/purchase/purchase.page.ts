import { strict as assert } from 'node:assert';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type { PurchaseSelectorsWeb } from '#selectors/purchase.selectors';
import { RUNTIME } from '#support/config/runtime.config';
import {
	findFirstListingByDelivery,
	findFirstListingByFilters,
	type ListingFixture,
	loadListingFixtures,
	selectListingFixture,
} from '#utils/listing-fixtures';

const LISTING_SCAN_MAX_PAGES = 5;
const MLB_FIXTURES_FILE = 'fixtures/mlb-ticket-listings.ndjson';
const DEFAULT_CONTACT_EMAIL = 'qa+purchase-handoff@example.com';
const DEFAULT_PHONE = '3125551234';
const DEFAULT_FIRST_NAME = 'Automation';
const DEFAULT_LAST_NAME = 'Buyer';
const DEFAULT_STREET = '154 Allen Ave';
const DEFAULT_CITY = 'Glendale';
const DEFAULT_STATE = 'California';
const DEFAULT_ZIP = '91201';
const INVALID_BUY_ROUTE =
	'/events/qa-invalid-event/listings/qa-invalid-listing/buy';

type ExpectedPurchase = {
	deliveryType: string;
	eventName: string;
	listingId: string;
	route: string;
};

export class PurchasePage {
	#driver: DriverAdapter;
	#expected: ExpectedPurchase | null = null;
	#selectors: PurchaseSelectorsWeb;

	constructor(driver: DriverAdapter, selectors: PurchaseSelectorsWeb) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async clearSession(): Promise<void> {
		await this.#driver.clearCookies?.();
	}

	async openValidBuyRoute(): Promise<void> {
		const fixture = await findFirstListingByDelivery(
			requireWebDomain(),
			LISTING_SCAN_MAX_PAGES,
		);
		await this.#openFixtureBuyRoute(fixture, 'mobile delivery ticket');
	}

	async openMobileTransferBuyRoute(): Promise<void> {
		const fixture = await findFirstListingByFilters(
			requireWebDomain(),
			{ deliveryType: 'mobile', transferType: 'tm' },
			LISTING_SCAN_MAX_PAGES,
		);
		await this.#openFixtureBuyRoute(fixture, 'mobile transfer ticket');
	}

	async openMailDeliveryBuyRoute(): Promise<void> {
		const fixture = await findFirstListingByFilters(
			requireWebDomain(),
			{ deliveryGroup: 'mail', deliveryType: 'mail' },
			LISTING_SCAN_MAX_PAGES,
		);
		await this.#openFixtureBuyRoute(fixture, 'mail delivery ticket');
	}

	async openMlbBuyRoute(): Promise<void> {
		const fixture = selectListingFixture(
			await loadListingFixtures(MLB_FIXTURES_FILE),
			{ transferType: 'mlb' },
		);
		await this.#openFixtureBuyRoute(fixture, 'MLB ticket');
	}

	async openInvalidBuyRoute(): Promise<void> {
		this.#expected = null;
		await this.#goto(toAbsoluteUrl(INVALID_BUY_ROUTE));
	}

	async waitForHandoffPage(timeoutMs: number): Promise<void> {
		await this.#waitForSelector(this.#selectors.handoffRoot, {
			timeout: timeoutMs,
		});
	}

	async waitForLoginPage(timeoutMs: number): Promise<void> {
		await this.#waitForSelector(this.#selectors.continueAfterAuthentication, {
			timeout: timeoutMs,
		});
	}

	async waitForCheckoutPage(timeoutMs: number): Promise<void> {
		if (this.#driver.waitForURL) {
			await this.#driver.waitForURL(/\/checkout(?:[/?#]|$)/, timeoutMs);
			return;
		}
		await this.#waitForSelector(this.#selectors.securePurchaseLoading, {
			timeout: timeoutMs,
		});
	}

	async verifySelectedEventSummary(): Promise<void> {
		await this.#waitForSelector(
			this.#selectors.eventSummary(this.#requireExpected().eventName),
		);
	}

	async verifySelectedTicketSummary(): Promise<void> {
		const expected = this.#requireExpected();
		await this.#waitForSelector(
			this.#selectors.ticketSummary(expected.deliveryType),
		);
	}

	async verifyCheckoutSelectedEventSummary(): Promise<void> {
		await this.verifySelectedEventSummary();
	}

	async verifyCheckoutSelectedTicket(expectedType: string): Promise<void> {
		await this.#waitForSelector(this.#selectors.ticketSummary(expectedType));
	}

	async verifyCheckoutProtectedCopy(): Promise<void> {
		await this.#waitForSelector(this.#selectors.checkoutProtectedCopy);
	}

	async verifyAuthenticationContinuation(): Promise<void> {
		await this.#waitForSelector(this.#selectors.continueAfterAuthentication);
	}

	async verifyContactHandoffCopy(): Promise<void> {
		await this.#waitForSelector(this.#selectors.contactCopy);
	}

	async verifyDeliveryAddressHandoffCopy(): Promise<void> {
		await this.#waitForSelector(this.#selectors.deliveryAddressCopy);
	}

	async verifyInputField(label: string): Promise<void> {
		const selector =
			label.toLowerCase() === 'mlb account email'
				? this.#selectors.mlbAccountEmailInput
				: this.#selectors.field(label);
		await this.#waitForSelector(selector);
	}

	async verifyButton(label: string): Promise<void> {
		await this.#waitForSelector(this.#selectors.button(label));
	}

	async verifyAddressFields(): Promise<void> {
		for (const label of ['Street address', 'City', 'State', 'ZIP code']) {
			await this.verifyInputField(label);
		}
	}

	async enterValidContactHandoffDetails(): Promise<void> {
		await this.#driver.fill(
			this.#selectors.field('Email'),
			DEFAULT_CONTACT_EMAIL,
		);
		await this.#driver.fill(
			this.#selectors.field('Phone number'),
			DEFAULT_PHONE,
		);
	}

	async enterValidDeliveryAddressHandoffDetails(): Promise<void> {
		await this.#driver.fill(
			this.#selectors.field('Street address'),
			DEFAULT_STREET,
		);
		await this.#driver.fill(this.#selectors.field('City'), DEFAULT_CITY);
		await this.#driver.fill(this.#selectors.field('State'), DEFAULT_STATE);
		await this.#driver.fill(this.#selectors.field('ZIP code'), DEFAULT_ZIP);
	}

	async verifyMlbAccountInfoScreen(): Promise<void> {
		await this.#waitForSelector(this.#selectors.mlbAccountInfoScreen);
	}

	async verifyMlbBallparkNote(): Promise<void> {
		await this.#waitForSelector(this.#selectors.mlbBallparkNote);
	}

	async enterValidMlbAccountHandoffDetails(): Promise<void> {
		await this.#driver.fill(
			this.#selectors.mlbAccountEmailInput,
			DEFAULT_CONTACT_EMAIL,
		);
		await this.#driver.fill(
			this.#selectors.field('First Name'),
			DEFAULT_FIRST_NAME,
		);
		await this.#driver.fill(
			this.#selectors.field('Last Name'),
			DEFAULT_LAST_NAME,
		);
	}

	async submitHandoff(): Promise<void> {
		await this.#driver.click(this.#selectors.submitButton);
	}

	async verifyMlbVerifiedBadge(): Promise<void> {
		await this.#waitForSelector(this.#selectors.verifiedMlbBadge);
	}

	async verifySecurePurchaseLoadingCopy(timeoutMs: number): Promise<void> {
		await this.#waitForSelector(this.#selectors.securePurchaseLoading, {
			timeout: timeoutMs,
		});
	}

	async verifyUnavailableListingMessage(timeoutMs: number): Promise<void> {
		await this.#waitForSelector(this.#selectors.unavailableListingMessage, {
			timeout: timeoutMs,
		});
	}

	async verifyDiscoverEventsLink(timeoutMs: number): Promise<void> {
		await this.#waitForSelector(this.#selectors.discoverEventsLink, {
			timeout: timeoutMs,
		});
	}

	async verifyRelatedEventRecommendations(timeoutMs: number): Promise<void> {
		await this.#waitForSelector(this.#selectors.relatedRecommendations, {
			timeout: timeoutMs,
		});
	}

	async #openFixtureBuyRoute(
		fixture: ListingFixture,
		deliveryType: string,
	): Promise<void> {
		const route = buildBuyRoute(fixture);
		this.#expected = {
			deliveryType,
			eventName: fixture.event_name ?? fixture.event_id,
			listingId: fixture.listing_id ?? '',
			route,
		};
		await this.#goto(route);
	}

	async #goto(url: string): Promise<void> {
		assert.ok(this.#driver.goto, 'Driver must implement goto');
		await this.#driver.goto(url);
	}

	#requireExpected(): ExpectedPurchase {
		assert.ok(this.#expected, 'Expected purchase route context is missing.');
		return this.#expected;
	}

	async #waitForSelector(
		selector: string,
		options?: { state?: 'visible' | 'hidden' | 'attached'; timeout?: number },
	): Promise<void> {
		assert.ok(
			this.#driver.waitForSelector,
			'Driver must implement waitForSelector',
		);
		await this.#driver.waitForSelector(selector, options);
	}
}

function buildBuyRoute(fixture: ListingFixture): string {
	if (!fixture.event_id || !fixture.listing_id) {
		throw new Error('Purchase fixture requires event_id and listing_id.');
	}
	return toAbsoluteUrl(
		`/events/${fixture.event_id}/listings/${fixture.listing_id}/buy`,
	);
}

function toAbsoluteUrl(path: string): string {
	return new URL(path, requireWebDomain()).toString();
}

function requireWebDomain(): string {
	if (!RUNTIME.domain) throw new Error('DOMAIN is required for web purchase');
	return RUNTIME.domain;
}
