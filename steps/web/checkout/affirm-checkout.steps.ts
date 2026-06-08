/**
 * @see {@link features/web/checkout/affirm.feature}
 */

import type { DataTable } from '@cucumber/cucumber';
import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebCheckoutPage } from '#pages/checkout/checkout.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import { LISTING_SELECTORS_WEB } from '#selectors/listing.selectors';
import { AFFIRM } from '#support/config/affirm.config';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

const AFFIRM_MODAL_TIMEOUT = 10_000;
const AFFIRM_ELEMENT_TIMEOUT = 10_000;
const CHECKOUT_PAGE_RENDER_TIMEOUT = 30_000;
const AFFIRM_MIN_ELIGIBLE_PRICE = 50;
const AFFIRM_MAX_ELIGIBLE_PRICE = 30_000;
const AFFIRM_MAX_CAROUSEL_EVENTS = 8;
const APP_MOBILE_API = 'https://mobile.myapp.co';
/** Per-request timeout for mobile API event lookups. */
const AFFIRM_API_FETCH_TIMEOUT_MS = 5_000;
/** Max listing-card index to probe when searching for the most expensive listing. */
const AFFIRM_MAX_LISTING_PROBE = 30;
/** Max number of seat-quantity options to try when building an expensive order. */
const AFFIRM_MAX_QUANTITY_OPTIONS = 8;
/** Max pages to scan in the mobile API when searching events. */
const MOBILE_API_MAX_PAGES = 6;
/** Cents per dollar — the mobile API returns prices in cents. */
const CENTS_PER_DOLLAR = 100;
/** Number of attempts when looking for a cheap (<$50) ticket. */
const CHEAP_TICKET_ATTEMPTS = 3;
/** Smallest currency unit used to make "less than / greater than" bounds exclusive. */
const PRICE_EPSILON = 0.01;

interface MobileApiEventItem {
	event: {
		seo_url?: string;
		max_price?: { total?: number };
	};
}

/** Scan the the app mobile API (/v1/events) for events whose max_price exceeds
 *  minPriceCents (in cents, matching the API unit). Returns up to maxCandidates
 *  absolute event URLs sorted by max_price descending. */
async function findExpensiveEventUrls(
	webDomain: string,
	minPriceCents: number,
	maxCandidates = 10,
): Promise<string[]> {
	const allUrls: string[] = [];
	for (
		let page = 1;
		page <= MOBILE_API_MAX_PAGES && allUrls.length < maxCandidates;
		page++
	) {
		const controller = new AbortController();
		const fetchTimeout = setTimeout(
			() => controller.abort(),
			AFFIRM_API_FETCH_TIMEOUT_MS,
		);
		const res = await fetch(
			`${APP_MOBILE_API}/v1/events?per_page=100&page=${page}`,
			{ signal: controller.signal },
		).catch((err: unknown) => {
			clearTimeout(fetchTimeout);
			if (err instanceof Error && err.name === 'AbortError') return null;
			throw new Error(
				`[findExpensiveEventUrls] Network error on page ${page}: ${err instanceof Error ? err.message : String(err)}`,
			);
		});
		clearTimeout(fetchTimeout);
		// null = aborted (timeout) — treat as no more pages
		if (res === null || !res.ok) break;
		const body = (await res.json()) as { events?: MobileApiEventItem[] };
		const events = body.events ?? [];
		if (events.length === 0) break;

		const matching = events
			.filter(
				(e) =>
					(e.event.max_price?.total ?? 0) > minPriceCents && e.event.seo_url,
			)
			.sort(
				(a, b) =>
					(b.event.max_price?.total ?? 0) - (a.event.max_price?.total ?? 0),
			)
			.map((e) => {
				const raw = e.event.seo_url as string;
				const path = raw.startsWith('http') ? new URL(raw).pathname : raw;
				return `${webDomain}${path}`;
			});
		allUrls.push(...matching);
	}
	return allUrls.slice(0, maxCandidates);
}

// setPage calls below are intentional for standalone execution — World.setPage is
// idempotent (no-op when already registered by the global Before hook in support/hooks.ts).
Before(async function (this: World): Promise<void> {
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

Before({ tags: '@mobile-web' }, function () {
	if (RUNTIME.webFormFactor !== 'mobile') {
		throw new Error(
			'@mobile-web scenarios must run with WEB_FORM_FACTOR=mobile',
		);
	}
});

/** Parse a price range description into numeric min/max bounds. */
function parsePriceRange(priceRange: string): {
	minPrice: number | null;
	maxPrice: number | null;
} {
	const amounts = [...priceRange.matchAll(/\$?([\d,]+)/g)].map((m) => {
		const raw = m[1];
		if (!raw) throw new Error(`Unexpected match in price range: ${priceRange}`);
		return Number.parseFloat(raw.replaceAll(',', ''));
	});
	if (priceRange.toLowerCase().includes('less than')) {
		return {
			maxPrice: (amounts[0] ?? AFFIRM_MIN_ELIGIBLE_PRICE) - PRICE_EPSILON,
			minPrice: null,
		};
	}
	if (priceRange.toLowerCase().includes('greater than')) {
		return {
			maxPrice: null,
			minPrice: (amounts[0] ?? AFFIRM_MAX_ELIGIBLE_PRICE) + PRICE_EPSILON,
		};
	}
	if (priceRange.toLowerCase().includes('between') && amounts.length >= 2) {
		// biome-ignore lint/style/noNonNullAssertion: guarded by amounts.length >= 2
		return { maxPrice: amounts[1]!, minPrice: amounts[0]! };
	}
	return { maxPrice: null, minPrice: null };
}

/** Find the highest-indexed visible listing card on the current page, or null if none. */
async function findHighestListingIndex(
	adapter: World['adapter'],
): Promise<number | null> {
	for (let i = AFFIRM_MAX_LISTING_PROBE; i >= 0; i--) {
		const sel = `//div/div[@data-testid='listing-card-${i}']/a`;
		const visible = await adapter.isVisible?.(sel);
		if (visible) return i;
	}
	return null;
}

/** Navigate to checkout for the current event with the best available quantity.
 *  Opens the seat-quantity picker, scans options from high to low using instant
 *  isVisible() checks (no timeout waits), selects the highest available, then
 *  proceeds to checkout. Returns the checkout total, or null on failure. */
async function tryBestQuantityAndGetTotal(
	world: World,
): Promise<number | null> {
	const listing = world.getPage('web', 'listing');
	const checkout = world.getPage('web', 'checkout');

	// Open the seat-quantity picker if the button exists.
	const hasSeatQtyBtn =
		(await world.adapter.isVisible?.(
			LISTING_SELECTORS_WEB.seatQuantityButton,
		)) ?? false;
	if (hasSeatQtyBtn) {
		try {
			await listing.pressSeatQuantityButton();
		} catch {
			// Button click failed; proceed with default quantity
		}
	}

	// Use instant isVisible() to find the highest quantity option (avoids 10s waits).
	for (let q = AFFIRM_MAX_QUANTITY_OPTIONS; q >= 1; q--) {
		const optSel = LISTING_SELECTORS_WEB.seatQuantityOption(q);
		const visible = await world.adapter.isVisible?.(optSel);
		if (visible) {
			try {
				await listing.chooseDifferentSeatQuantity(q);
			} catch {
				// Fallthrough — proceed with listing selection
			}
			break;
		}
	}

	// Select the most expensive listing — null means no listings available (inventory miss).
	const listingIndex = await findHighestListingIndex(world.adapter);
	if (listingIndex === null) return null;

	try {
		await listing.selectListing(listingIndex);
	} catch {
		// Listing click failed (stale card) — treat as inventory miss.
		return null;
	}

	// Checkout navigation, load, and price read are automation milestones — throw with context.
	await world.getPage('web', 'listingDetail').navigateToCheckoutScreen();
	await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT);
	return await checkout.getCheckoutTotalPrice();
}

/** Navigate to a checkout with total > minPrice by selecting multiple seats on an expensive event. */
async function navigateToExpensiveTicketCheckout(
	world: World,
	minPrice: number,
): Promise<boolean> {
	// minPrice is in dollars; API max_price is in cents.
	// Find events where per-ticket × AFFIRM_MAX_QUANTITY_OPTIONS could exceed minPrice.
	const minPerTicketCents = Math.ceil(
		(minPrice * CENTS_PER_DOLLAR) / AFFIRM_MAX_QUANTITY_OPTIONS,
	);
	const eventUrls = await findExpensiveEventUrls(
		RUNTIME.domain ?? '',
		minPerTicketCents,
	);
	for (const eventUrl of eventUrls) {
		await world.adapter.goto?.(eventUrl);
		const hasListings = await world.adapter.isVisible?.(
			`//div/div[@data-testid='listing-card-0']/a`,
		);
		if (!hasListings) continue;

		const total = await tryBestQuantityAndGetTotal(world);
		if (total !== null && total > minPrice) return true;
	}
	return false;
}

/** Navigate to a checkout with a ticket priced below maxPrice using the "Events Under $50" carousel. */
async function navigateToCheapTicketCheckout(
	world: World,
	maxPrice: number,
): Promise<void> {
	const listing = world.getPage('web', 'listing');
	const checkout = world.getPage('web', 'checkout');
	const home = world.getPage('web', 'home');
	let lastError: unknown = new Error('No attempts made');
	for (let attempt = 0; attempt < CHEAP_TICKET_ATTEMPTS; attempt++) {
		await home.visit();
		await home.selectMetro('Chicago');
		try {
			await home.chooseEventFromSection('Events Under $50');
			await listing.selectListing(0);
			await world.getPage('web', 'listingDetail').navigateToCheckoutScreen();
			await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT);
			const price = await checkout.getCheckoutTotalPrice();
			if (price <= maxPrice) return;
			lastError = new Error(
				`price $${price} exceeds max $${maxPrice} (inventory miss)`,
			);
		} catch (err) {
			lastError = err;
		}
	}
	const reason =
		lastError instanceof Error ? lastError.message : String(lastError);
	throw new Error(
		`[navigateToCheapTicketCheckout] No ticket found with total < $${maxPrice} after ${CHEAP_TICKET_ATTEMPTS} attempts. Last failure: ${reason}`,
	);
}

/** Navigate carousel events until checkout total is within [minPrice, maxPrice]. */
async function navigateToMidRangeTicketCheckout(
	world: World,
	minPrice: number,
	maxPrice: number,
): Promise<void> {
	const listing = world.getPage('web', 'listing');
	const checkout = world.getPage('web', 'checkout');
	const home = world.getPage('web', 'home');
	await home.visit();
	await home.selectMetro('Chicago');
	let lastError: unknown = new Error('No attempts made');
	for (let idx = 1; idx <= AFFIRM_MAX_CAROUSEL_EVENTS; idx++) {
		try {
			await home.selectPopularEvent(idx);
			await listing.selectListing(0);
			await world.getPage('web', 'listingDetail').navigateToCheckoutScreen();
			await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT);
			const price = await checkout.getCheckoutTotalPrice();
			if (price >= minPrice && price <= maxPrice) return;
			lastError = new Error(
				`price $${price} not in range [$${minPrice}, $${maxPrice}] (inventory miss)`,
			);
		} catch (err) {
			lastError = err;
		}
		await home.visit();
		await home.selectMetro('Chicago');
	}
	const reason =
		lastError instanceof Error ? lastError.message : String(lastError);
	throw new Error(
		`[navigateToMidRangeTicketCheckout] No ticket found with total between $${minPrice} and $${maxPrice} across ${AFFIRM_MAX_CAROUSEL_EVENTS} events. Last failure: ${reason}`,
	);
}

/** Dispatch to the correct navigation strategy based on parsed price bounds. */
async function navigateToTicketInPriceRange(
	world: World,
	minPrice: number | null,
	maxPrice: number | null,
	priceRange: string,
): Promise<void> {
	if (minPrice !== null && maxPrice === null) {
		const found = await navigateToExpensiveTicketCheckout(world, minPrice);
		if (!found) {
			throw new Error(
				`[chooseTicketWithPrice] Could not find a checkout with total > $${minPrice}. ` +
					`No qualifying events found via the mobile API within ${MOBILE_API_MAX_PAGES} pages.`,
			);
		}
		return;
	}

	if (minPrice === null && maxPrice !== null) {
		await navigateToCheapTicketCheckout(world, maxPrice);
		return;
	}

	if (
		minPrice !== null &&
		maxPrice !== null &&
		minPrice >= AFFIRM_MIN_ELIGIBLE_PRICE &&
		maxPrice <= AFFIRM_MAX_ELIGIBLE_PRICE
	) {
		await navigateToMidRangeTicketCheckout(world, minPrice, maxPrice);
		return;
	}

	throw new Error(
		`[chooseTicketWithPrice] Unhandled or invalid price range: "${priceRange}". ` +
			`Parsed as minPrice=${minPrice}, maxPrice=${maxPrice}. ` +
			`Expected a "less than", "greater than", or "between $${AFFIRM_MIN_ELIGIBLE_PRICE} and $${AFFIRM_MAX_ELIGIBLE_PRICE}" range.`,
	);
}

Given(
	/^the user chooses a ticket with a total price of (.+)$/,
	{ timeout: 180_000 },
	async function (this: World, priceRange: string) {
		const { minPrice, maxPrice } = parsePriceRange(priceRange);
		const checkout = this.getPage('web', 'checkout');

		// Fast path: background ticket already in range
		try {
			const price = await checkout.getCheckoutTotalPrice();
			const inRange =
				(minPrice === null || price >= minPrice) &&
				(maxPrice === null || price <= maxPrice);
			if (inRange) return;
		} catch {
			// Not readable yet; try navigating
		}

		await navigateToTicketInPriceRange(this, minPrice, maxPrice, priceRange);
	},
);

Then(
	/^the user sees the Affirm payment is (enabled|disabled) within (\d+) milliseconds$/,
	async function (this: World, expectedState: string, timeoutMsStr: string) {
		const timeoutMs = Number.parseInt(timeoutMsStr, 10);
		await this.getPage('web', 'checkout').verifyAffirmPaymentOptionState(
			expectedState,
			timeoutMs,
		);
	},
);

Given(
	'the user opened the app application on mobile browser',
	function (this: World) {
		// State description — satisfied by the @mobile-web Before hook and runtime config
	},
);

Given(
	'the user selected an Affirm-eligible ticket',
	{ timeout: 180_000 },
	async function (this: World) {
		// Iterate through carousel events until we land on a checkout with a
		// ticket price in the Affirm-eligible range ($50–$30,000).
		const home = this.getPage('web', 'home');
		const listing = this.getPage('web', 'listing');
		const checkout = this.getPage('web', 'checkout');

		await home.visit();
		await home.selectMetro('Chicago');

		for (
			let eventIndex = 1;
			eventIndex <= AFFIRM_MAX_CAROUSEL_EVENTS;
			eventIndex++
		) {
			try {
				await home.selectPopularEvent(eventIndex);
				await listing.selectListing(0);
				await this.getPage('web', 'listingDetail').navigateToCheckoutScreen();
				await checkout.waitForPageLoad(CHECKOUT_PAGE_RENDER_TIMEOUT);

				const price = await checkout.getCheckoutTotalPrice();
				if (
					price >= AFFIRM_MIN_ELIGIBLE_PRICE &&
					price <= AFFIRM_MAX_ELIGIBLE_PRICE
				) {
					return; // Found an Affirm-eligible ticket
				}

				// Price out of range — go back home and try the next event
				await home.visit();
				await home.selectMetro('Chicago');
			} catch {
				// Navigation or price read failed; try next event
				await home.visit();
				await home.selectMetro('Chicago');
			}
		}

		throw new Error(
			`[selectedAffirmEligibleTicket] Could not find an Affirm-eligible ticket (price $${AFFIRM_MIN_ELIGIBLE_PRICE}–$${AFFIRM_MAX_ELIGIBLE_PRICE}) across ${AFFIRM_MAX_CAROUSEL_EVENTS} carousel events.`,
		);
	},
);

When(
	'the user chooses the Affirm payment option',
	async function (this: World) {
		await this.getPage('web', 'checkout').chooseAffirmPaymentOption();
	},
);

Then(
	'the user sees the {string} button stick to the bottom of the page',
	async function (this: World, buttonText: string) {
		if (
			buttonText === 'Affirm Checkout' ||
			buttonText === 'Check out with Affirm'
		) {
			await this.getPage('web', 'checkout').verifyStickyAffirmCheckoutButton();
		} else {
			await this.getPage('web', 'checkout').verifyButtonIsSticky(buttonText);
		}
	},
);

Then(
	'the user sees the "Place Order" button text change to:',
	async function (this: World, docString: string) {
		const expectedText = docString.trim();
		await this.getPage('web', 'checkout').verifyPlaceOrderButtonText(
			expectedText,
			AFFIRM_ELEMENT_TIMEOUT,
		);
	},
);

When(
	/^the user presses on the "(Affirm Checkout|Check out with Affirm|Choose this plan)" button$/,
	async function (this: World, buttonText: string) {
		const checkout = this.getPage('web', 'checkout');
		if (
			buttonText === 'Affirm Checkout' ||
			buttonText === 'Check out with Affirm'
		) {
			await checkout.pressAffirmCheckoutButton();
		} else if (buttonText === 'Choose this plan') {
			await checkout.pressChooseThisPlanButton();
		} else {
			await checkout.clickButton(buttonText);
		}
	},
);

Then(
	/^the user sees the "(Get Started|Affirm Login)" modal within (\d+) milliseconds$/,
	async function (this: World, modalName: string, timeoutMsRaw: string) {
		await this.getPage('web', 'checkout').waitForAffirmModal(
			modalName,
			Number(timeoutMsRaw),
		);
	},
);

Then(
	/^the user sees the "(Review and approve|Affirm)" modal$/,
	async function (this: World, modalName: string) {
		const checkout = this.getPage('web', 'checkout');
		if (modalName === 'Review and approve') {
			await checkout.waitForAffirmReviewModal(AFFIRM_MODAL_TIMEOUT);
		} else {
			await checkout.waitForAffirmModal(modalName, AFFIRM_MODAL_TIMEOUT);
		}
	},
);

When(
	'the user proceeds with valid user details:',
	async function (this: World, dataTable: DataTable) {
		const rows = dataTable.hashes();
		const firstRow = rows[0];
		if (!firstRow) {
			throw new Error('User details table must have at least one data row.');
		}
		const firstName = firstRow.first_name ?? AFFIRM.testFirstName;
		const lastName = firstRow.last_name ?? AFFIRM.testLastName;
		await this.getPage('web', 'checkout').proceedWithAffirmUserDetails(
			firstName,
			lastName,
		);
	},
);

/** Extract and resolve Affirm test credentials from a Cucumber DataTable. */
function extractAffirmCredentials(dataTable: DataTable): {
	mobileNumber: string;
	otp: string;
} {
	const rows = dataTable.hashes();
	const firstRow = rows[0];
	if (!firstRow) {
		throw new Error(
			'Affirm credentials table must have at least one data row.',
		);
	}
	const mobileNumber =
		firstRow.mobile_number === '<affirm_test_mobile_number>'
			? AFFIRM.testMobile
			: (firstRow.mobile_number ?? AFFIRM.testMobile);
	const otp =
		firstRow.one_time_passcode === '<affirm_test_otp>'
			? AFFIRM.testOtp
			: (firstRow.one_time_passcode ?? AFFIRM.testOtp);
	return { mobileNumber, otp };
}

When(
	'the user login with valid Affirm test credentials:',
	async function (this: World, dataTable: DataTable) {
		const { mobileNumber, otp } = extractAffirmCredentials(dataTable);
		await this.getPage('web', 'checkout').loginWithAffirmCredentials(
			mobileNumber,
			otp,
		);
	},
);

When(
	'the user provides valid Affirm test credentials:',
	async function (this: World, dataTable: DataTable) {
		const { mobileNumber, otp } = extractAffirmCredentials(dataTable);
		await this.getPage('web', 'checkout').loginWithAffirmCredentials(
			mobileNumber,
			otp,
		);
	},
);

When('the user opts a payment plan', async function (this: World) {
	await this.getPage('web', 'checkout').selectAffirmPaymentPlan();
});

When('the user approves the payment', async function (this: World) {
	await this.getPage('web', 'checkout').approveAffirmPayment();
});

Then(
	'the user sees the "Order Confirmation" page within {int} milliseconds',
	async function (this: World, timeoutMs: number) {
		await this.getPage('web', 'checkout').waitForOrderConfirmation(timeoutMs);
	},
);

When(
	'the user cancels the payment in the "Affirm" modal',
	async function (this: World) {
		await this.getPage('web', 'checkout').cancelAffirmModal();
	},
);

Then('the user sees the "Checkout" page', async function (this: World) {
	await this.getPage('web', 'checkout').verifyOnCheckoutPage();
});

Then(
	'the "Affirm" payment option remains selected',
	async function (this: World) {
		await this.getPage('web', 'checkout').verifyAffirmPaymentOptionSelected(
			AFFIRM_ELEMENT_TIMEOUT,
		);
	},
);
