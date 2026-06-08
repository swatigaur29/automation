/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */
// cspell:words fulfilledmobiledelivery majorleaguebaseball maildelivery mobiletransfer pendingmobiledelivery printrequired seatgeek

import { Given } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';
import {
	findFirstListingByDelivery,
	findFirstListingByFilters,
	type ListingFixture,
	type ListingFixtureFilters,
	loadListingFixtures,
	selectListingFixture,
} from '#utils/listing-fixtures';

type TicketTypesWorld = World & {
	ticketTypesCartSummaryExpected?: {
		date: string[];
		seats: string[];
		time: string[];
	};
};

const CONTEXT = 'Native checkout ticket type navigation';
const CHECKOUT_NAVIGATION_TIMEOUT_MS = 120_000;
const LISTING_SCAN_MAX_PAGES = 5;
const MLB_FIXTURES_FILE = 'fixtures/mlb-ticket-listings.ndjson';
const JS_MONTH_OFFSET = 1;
const LOCAL_DATETIME_PATTERN =
	/^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})[T\s](?<hour>\d{2}):(?<minute>\d{2})/;

const TRANSFER_TYPE_FILTERS: Record<string, ListingFixtureFilters> = {
	majorleaguebaseball: { deliveryType: 'mobile', transferType: 'mlb' },
	paciolan: { deliveryType: 'mobile', transferType: 'paciolan' },
	seatgeek: { deliveryType: 'mobile', transferType: 'seatgeek' },
	ticketmaster: { deliveryType: 'mobile', transferType: 'tm' },
};

const TICKET_TYPE_FILTERS: Record<string, ListingFixtureFilters> = {
	fulfilledmobiledelivery: { deliveryType: 'mobile' },
	maildelivery: { deliveryGroup: 'mail', deliveryType: 'mail' },
	mobiletransfer: { deliveryType: 'mobile', transferType: 'tm' },
	pendingmobiledelivery: { deliveryType: 'mobile' },
	printrequired: { deliveryGroup: 'print', deliveryType: 'print' },
};

Given(
	/^the native user opens checkout for (?:a|an) (?!MLB TM ticket$)(?!MLB TDC ticket$)(.+) ticket$/,
	{ timeout: CHECKOUT_NAVIGATION_TIMEOUT_MS },
	async function (this: World, ticketType: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await navigateToNativeCheckout(
			this,
			await findTicketTypeFixture(ticketType),
		);
	},
);

async function findTicketTypeFixture(
	ticketType: string,
): Promise<ListingFixture> {
	const normalized = normalizeToken(ticketType);
	const transferType = normalized.replace(/transfer$/, '');
	if (TRANSFER_TYPE_FILTERS[transferType]) {
		return await findTransferFixture(transferType);
	}

	const filters = TICKET_TYPE_FILTERS[normalized];
	if (filters) {
		if (normalized === 'fulfilledmobiledelivery') {
			return await findFirstListingByDelivery(requireWebDomain());
		}
		return await findFirstListingByFilters(
			requireWebDomain(),
			filters,
			LISTING_SCAN_MAX_PAGES,
		);
	}

	throw new Error(`Unsupported native ticket type: ${ticketType}`);
}

async function findTransferFixture(
	transferType: string,
): Promise<ListingFixture> {
	if (transferType === 'majorleaguebaseball') {
		const fixtures = await loadListingFixtures(MLB_FIXTURES_FILE);
		return selectListingFixture(fixtures, { transferType: 'mlb' });
	}
	const filters = TRANSFER_TYPE_FILTERS[transferType];
	if (!filters) {
		throw new Error(`Unsupported native transfer type: ${transferType}`);
	}
	return findFirstListingByFilters(
		requireWebDomain(),
		filters,
		LISTING_SCAN_MAX_PAGES,
	);
}

async function navigateToNativeCheckout(
	world: TicketTypesWorld,
	fixture: ListingFixture,
): Promise<void> {
	if (!fixture.seo_url) {
		throw new Error(`Listing fixture ${fixture.listing_id ?? ''} has no URL`);
	}
	if (!world.adapter.goto) {
		throw new Error('Native adapter does not support URL navigation.');
	}

	await world.adapter.goto(resolveFixtureUrl(fixture.seo_url));
	await world
		.getPage('native', 'listing')
		.selectListing(fixture.listing_index, CHECKOUT_NAVIGATION_TIMEOUT_MS);
	await world
		.getPage('native', 'listingDetail')
		.waitForPageLoad(CHECKOUT_NAVIGATION_TIMEOUT_MS);
	await world.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await world
		.getPage('native', 'checkout')
		.waitForPageLoad(CHECKOUT_NAVIGATION_TIMEOUT_MS);
	world.ticketTypesCartSummaryExpected = buildCartSummaryExpectation(fixture);
}

function resolveFixtureUrl(seoUrl: string): string {
	const domain = RUNTIME.domain?.replace(/\/$/, '');
	if (!domain) return seoUrl;
	return seoUrl.replace(/^https?:\/\/[^/]+/, domain);
}

function normalizeToken(value: string): string {
	return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function requireWebDomain(): string {
	if (!RUNTIME.domain) throw new Error('DOMAIN is required for checkout');
	return RUNTIME.domain;
}

function buildCartSummaryExpectation(fixture: ListingFixture): {
	date: string[];
	seats: string[];
	time: string[];
} {
	return {
		date: buildDateTokens(fixture),
		seats: buildSeatTokens(fixture),
		time: buildTimeTokens(fixture),
	};
}

function buildDateTokens(fixture: ListingFixture): string[] {
	const eventDate = parseFixtureDate(fixture);
	if (!eventDate) return [];
	return [
		new Intl.DateTimeFormat('en-US', {
			day: 'numeric',
			month: 'short',
			timeZone: 'UTC',
		}).format(eventDate),
		new Intl.DateTimeFormat('en-US', {
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC',
		}).format(eventDate),
	];
}

function buildTimeTokens(fixture: ListingFixture): string[] {
	const eventDate = parseFixtureDate(fixture);
	if (!eventDate) return [];
	return [
		new Intl.DateTimeFormat('en-US', {
			hour: 'numeric',
			minute: '2-digit',
			timeZone: 'UTC',
		}).format(eventDate),
	];
}

function buildSeatTokens(fixture: ListingFixture): string[] {
	return [fixture.section, fixture.row, fixture.seat_range].filter(
		(token): token is string => Boolean(token?.trim()),
	);
}

function parseFixtureDate(fixture: ListingFixture): Date | null {
	if (fixture.event_datetime_local) {
		const localDate = parseLocalWallClockDate(fixture.event_datetime_local);
		if (localDate) return localDate;
	}
	if (!fixture.event_datetime_utc) return null;
	const parsedDate = new Date(fixture.event_datetime_utc);
	return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function parseLocalWallClockDate(value: string): Date | null {
	const groups = LOCAL_DATETIME_PATTERN.exec(value)?.groups;
	if (!groups) return null;
	const { day, hour, minute, month, year } = groups;
	if (!day || !hour || !minute || !month || !year) return null;
	const parsedDate = new Date(
		Date.UTC(
			Number(year),
			Number(month) - JS_MONTH_OFFSET,
			Number(day),
			Number(hour),
			Number(minute),
		),
	);
	return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}
