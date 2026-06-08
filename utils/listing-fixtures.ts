// cspell:words mapless ndjson

import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { RUNTIME } from '#support/config/runtime.config';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ListingFixture = {
	category: string | null;
	delivery_group: string | null;
	delivery_type: string | null;
	event_datetime_local: string | null;
	event_datetime_utc: string | null;
	event_id: string;
	event_name: string | null;
	listing_id: string | null;
	listing_index: number;
	metro: string | null;
	row: string | null;
	seat_range: string | null;
	section: string | null;
	seo_url: string | null;
	source: string | null;
	ticket_type: string | null;
	transfer_type: string | null;
};

export type ListingFixtureFilters = {
	deliveryGroup?: string;
	deliveryType?: string;
	maxTotalDollars?: number;
	minQuantity?: number;
	ticketType?: string;
	totalDollars?: number;
	transferType?: string;
};

// ─── NDJSON file helpers (PR-96 approach for pre-generated fixtures) ──────────

function readStringField(
	entry: Record<string, unknown>,
	key: string,
): string | null {
	const value = entry[key];
	return typeof value === 'string' ? value : null;
}

function normalizeToken(value: string): string {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '');
}

function matchesToken(
	value: string | null | undefined,
	target: string | undefined,
): boolean {
	if (!target) return true;
	if (!value) return false;
	return normalizeToken(value).includes(normalizeToken(target));
}

function parseListingFixture(record: unknown): ListingFixture | null {
	if (!record || typeof record !== 'object') return null;

	const entry = record as Record<string, unknown>;
	if (!('event_id' in entry) || !('listing_id' in entry)) return null;

	const eventId = String(entry.event_id ?? '');
	const listingId = String(entry.listing_id ?? '');
	if (!eventId || !listingId) return null;

	return {
		category: readStringField(entry, 'category'),
		delivery_group: readStringField(entry, 'delivery_group'),
		delivery_type: readStringField(entry, 'delivery_type'),
		event_datetime_local: readStringField(entry, 'event_datetime_local'),
		event_datetime_utc: readStringField(entry, 'event_datetime_utc'),
		event_id: eventId,
		event_name: readStringField(entry, 'event_name'),
		listing_id: listingId,
		listing_index:
			typeof entry.listing_index === 'number' ? entry.listing_index : 0,
		metro: readStringField(entry, 'metro'),
		row: readStringField(entry, 'row'),
		seat_range: readStringField(entry, 'seat_range'),
		section: readStringField(entry, 'section'),
		seo_url: readStringField(entry, 'seo_url'),
		source: readStringField(entry, 'source'),
		ticket_type: readStringField(entry, 'ticket_type'),
		transfer_type: readStringField(entry, 'transfer_type'),
	};
}

function matchesFixture(
	fixture: ListingFixture,
	filters: ListingFixtureFilters,
): boolean {
	if (!matchesToken(fixture.delivery_group, filters.deliveryGroup))
		return false;
	if (!matchesToken(fixture.delivery_type, filters.deliveryType)) return false;
	if (!matchesToken(fixture.transfer_type, filters.transferType)) return false;
	if (!matchesToken(fixture.ticket_type, filters.ticketType)) return false;
	return true;
}

/**
 * Load listing fixtures from a pre-generated NDJSON file.
 * Use {@link selectListingFixture} to filter by delivery type.
 */
export async function loadListingFixtures(
	filePath: string,
): Promise<ListingFixture[]> {
	const fixtures: ListingFixture[] = [];
	const stream = createReadStream(filePath, { encoding: 'utf8' });
	const reader = createInterface({ crlfDelay: Infinity, input: stream });
	const streamError = new Promise<never>((_, reject) => {
		stream.once('error', (error) => {
			reader.close();
			reject(error);
		});
	});

	try {
		await Promise.race([
			(async () => {
				for await (const line of reader) {
					const trimmed = line.trim();
					if (!trimmed) continue;
					let parsed: unknown = null;
					try {
						parsed = JSON.parse(trimmed);
					} catch {
						continue;
					}
					const fixture = parseListingFixture(parsed);
					if (fixture) fixtures.push(fixture);
				}
			})(),
			streamError,
		]);
	} finally {
		reader.close();
		stream.destroy();
	}

	return fixtures;
}

/**
 * Pick the first fixture that matches the given filters.
 * Throws if none is found.
 */
export function selectListingFixture(
	fixtures: ListingFixture[],
	filters: ListingFixtureFilters,
): ListingFixture {
	for (const fixture of fixtures) {
		if (matchesFixture(fixture, filters)) return fixture;
	}
	throw new Error(
		`No listing fixture found for delivery_group=${filters.deliveryGroup ?? 'any'}, delivery_type=${filters.deliveryType ?? 'any'}, transfer=${filters.transferType ?? 'any'}, ticket=${filters.ticketType ?? 'any'}`,
	);
}

// ─── Live API scanner (PR-96 spirit, no pre-generated file needed) ────────────

const AUTOMATION_HEADERS: Record<string, string> = {
	accept: '*/*',
	'accept-language': 'en-US,en;q=0.9',
	'cache-control': 'no-cache',
	'content-type': 'application/json',
	pf: 'automation',
	platform_type: 'automation',
	pragma: 'no-cache',
	'user-agent': 'AutomationBot/1.0 (desktop_web)',
	'web-id': '00000000-0000-0000-0000-000000000000',
	'web-session-id': '00000000-0000-0000-0000-000000000000',
	'x-gt-enrollments': 'e30=',
};

const PROD_WEB_DOMAIN = 'https://www.junipersquare.com';
const MOBILE_API_BY_DOMAIN_TOKEN: Readonly<Record<string, string>> =
	Object.freeze({
		qa: 'https://qa.junipersquare.com',
		staging: 'https://staging.junipersquare.com',
	});

/**
 * Returns the mobile API base URL. Reads `MOBILE_API` from the environment
 * (via {@link RUNTIME}) first, then derives the non-production mobile API from
 * the configured web domain.
 */
function mobileApiBase(webDomain: string): string {
	if (RUNTIME.mobileApi) return RUNTIME.mobileApi.replace(/\/+$/, '');

	const derived = deriveMobileApiBase(webDomain);
	if (derived) return derived;

	throw new Error(
		`MOBILE_API is unset and DOMAIN="${webDomain}" does not identify a QA or staging web environment. Set MOBILE_API to a non-production mobile API base URL, or set DOMAIN to a QA/staging the app web domain.`,
	);
}

function deriveMobileApiBase(webDomain: string): string | null {
	let hostname: string;
	try {
		hostname = new URL(webDomain).hostname.toLowerCase();
	} catch {
		return null;
	}

	const tokens = hostname.split(/[.-]+/);
	for (const token of tokens) {
		const mobileApi = MOBILE_API_BY_DOMAIN_TOKEN[token];
		if (mobileApi) return mobileApi;
	}

	return null;
}

type ApiEvent = {
	category: string | null;
	datetime_local: string | null;
	datetime_utc: string | null;
	id: string;
	mapless: boolean;
	min_price: { total: number } | null;
	name: string | null;
	seo_url: string | null;
	venue?: { metro?: string };
};

type ApiListing = {
	all_in_price?: unknown;
	available_quantity?: unknown;
	delivery_group: string | null;
	delivery_type: string | null;
	id: string;
	max_quantity?: unknown;
	price?: unknown;
	quantity?: unknown;
	quantity_options?: unknown;
	row?: unknown;
	seat_range?: unknown;
	section?: unknown;
	seo_url: string | null;
	source: string | null;
	splits?: unknown;
	ticket_type: string | null;
	total?: unknown;
	total_price?: unknown;
	transfer_type: string | null;
};

function parseVenue(
	raw: Record<string, unknown>,
	ev: Record<string, unknown>,
): { metro?: string } | undefined {
	if (typeof raw.venue === 'object' && raw.venue !== null)
		return raw.venue as { metro?: string };
	if (typeof ev.venue === 'object' && ev.venue !== null)
		return ev.venue as { metro?: string };
	return undefined;
}

function parseMinPrice(ev: Record<string, unknown>): { total: number } | null {
	if (
		ev.min_price &&
		typeof ev.min_price === 'object' &&
		'total' in (ev.min_price as object)
	) {
		return ev.min_price as { total: number };
	}
	return null;
}

function parseApiEvent(item: unknown): ApiEvent | null {
	if (!item || typeof item !== 'object') return null;
	const raw = item as Record<string, unknown>;
	const ev: Record<string, unknown> =
		typeof raw.event === 'object' && raw.event !== null
			? (raw.event as Record<string, unknown>)
			: raw;

	if (typeof ev.id !== 'string' || !ev.id) return null;
	return {
		category: typeof ev.category === 'string' ? ev.category : null,
		datetime_local:
			typeof ev.datetime_local === 'string' ? ev.datetime_local : null,
		datetime_utc: typeof ev.datetime_utc === 'string' ? ev.datetime_utc : null,
		id: ev.id,
		mapless: ev.mapless === true,
		min_price: parseMinPrice(ev),
		name: typeof ev.name === 'string' ? ev.name : null,
		seo_url: typeof ev.seo_url === 'string' ? ev.seo_url : null,
		venue: parseVenue(raw, ev),
	};
}

const FETCH_TIMEOUT_MS = 10_000;
const CENTS_PER_DOLLAR = 100;
const EXACT_PRICE_EPSILON = 0.01;

async function fetchEvents(apiBase: string, page = 1): Promise<ApiEvent[]> {
	const url = `${apiBase}/v1/events?per_page=50&page=${page}`;
	let res: Response;
	try {
		res = await fetch(url, {
			headers: { ...AUTOMATION_HEADERS, origin: PROD_WEB_DOMAIN },
			signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
		});
	} catch (error) {
		throw new Error(
			`Failed to fetch events from ${url}: ${error instanceof Error ? error.message : String(error)}`,
			{ cause: error },
		);
	}
	if (!res.ok) {
		throw new Error(
			`Events API returned ${res.status} ${res.statusText} for ${url}`,
		);
	}
	const data = (await res.json()) as Record<string, unknown>;
	const raw = Array.isArray(data.events) ? data.events : [];
	return raw.map(parseApiEvent).filter((e): e is ApiEvent => e !== null);
}

async function fetchListings(
	apiBase: string,
	eventId: string,
): Promise<ApiListing[]> {
	const url = `${apiBase}/v3/listings/${eventId}?all_in_pricing=true&quantity=2`;
	let res: Response;
	try {
		res = await fetch(url, {
			headers: { ...AUTOMATION_HEADERS, origin: PROD_WEB_DOMAIN },
			signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
		});
	} catch (error) {
		throw new Error(
			`Failed to fetch listings from ${url}: ${error instanceof Error ? error.message : String(error)}`,
			{ cause: error },
		);
	}
	// A non-ok response (e.g. 404) means this event has no active listings —
	// skip it and continue scanning rather than treating it as a fatal error.
	if (!res.ok) return [];
	const data = (await res.json()) as Record<string, unknown>;
	return Array.isArray(data.listings) ? (data.listings as ApiListing[]) : [];
}

function getListingSortOrder(listing: ApiListing): number {
	const dg = (listing as unknown as Record<string, unknown>).display_groups;
	if (dg && typeof dg === 'object') {
		const ll = (dg as Record<string, unknown>).listings_list;
		if (ll && typeof ll === 'object' && 'sort_order' in (ll as object)) {
			const so = (ll as Record<string, unknown>).sort_order;
			if (typeof so === 'number') return so;
		}
	}
	return Number.MAX_SAFE_INTEGER;
}

function parseNumericAmount(value: unknown): number | null {
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value !== 'string') return null;
	const amount = Number.parseFloat(value.replace(/[$,]/g, ''));
	return Number.isFinite(amount) ? amount : null;
}

function readFirstStringField(
	record: Record<string, unknown>,
	fields: readonly string[],
): string | null {
	for (const field of fields) {
		const value = record[field];
		if (typeof value === 'string' && value.trim()) return value;
		if (typeof value === 'number' && Number.isFinite(value))
			return String(value);
	}
	return null;
}

function readNestedTotalDollars(
	value: unknown,
	unit: 'cents' | 'dollars',
): number | null {
	if (!value || typeof value !== 'object') return null;
	const record = value as Record<string, unknown>;
	const amount =
		parseNumericAmount(record.total) ??
		parseNumericAmount(record.all_in_total) ??
		parseNumericAmount(record.amount);
	if (amount === null) return null;
	return unit === 'cents' ? amount / CENTS_PER_DOLLAR : amount;
}

function getListingTotalDollars(listing: ApiListing): number | null {
	const amount =
		readNestedTotalDollars(listing.all_in_price, 'cents') ??
		readNestedTotalDollars(listing.price, 'cents') ??
		parseNumericAmount(listing.total) ??
		parseNumericAmount(listing.total_price);
	return amount;
}

function matchesListingTotal(
	listing: ApiListing,
	filters: ListingFixtureFilters,
): boolean {
	if (
		filters.maxTotalDollars === undefined &&
		filters.totalDollars === undefined
	)
		return true;
	const total = getListingTotalDollars(listing);
	if (total === null) return false;
	if (filters.maxTotalDollars !== undefined && total > filters.maxTotalDollars)
		return false;
	if (
		filters.totalDollars !== undefined &&
		Math.abs(total - filters.totalDollars) > EXACT_PRICE_EPSILON
	)
		return false;
	return true;
}

function readQuantityValues(value: unknown): number[] {
	if (typeof value === 'number' && Number.isFinite(value)) return [value];
	if (!Array.isArray(value)) return [];
	return value.filter(
		(item): item is number => typeof item === 'number' && Number.isFinite(item),
	);
}

function matchesListingQuantity(
	listing: ApiListing,
	filters: ListingFixtureFilters,
): boolean {
	const minQuantity = filters.minQuantity;
	if (minQuantity === undefined) return true;
	const quantities = [
		...readQuantityValues(listing.quantity),
		...readQuantityValues(listing.available_quantity),
		...readQuantityValues(listing.max_quantity),
		...readQuantityValues(listing.quantity_options),
		...readQuantityValues(listing.splits),
	];
	if (!quantities.length) return false;
	return quantities.some((quantity) => quantity >= minQuantity);
}

/**
 * Sort listings by the web UI's display order (`display_groups.listings_list.sort_order`)
 * and return the index of the first "Mobile Delivery" listing (delivery_type='direct',
 * empty transfer_type) in that sorted order.
 *
 * The returned index matches the `listing-card-{n}` position the user would
 * see on the event page.
 */
function findDirectDeliveryListingIndex(
	listings: ApiListing[],
	filters: ListingFixtureFilters = {},
): number {
	// "Mobile Delivery" tickets have delivery_type='direct' with an empty
	// transfer_type. These are delivered straight to the buyer's account and
	// trigger the insurance section on checkout. They are distinct from
	// "Mobile Transfer" tickets (delivery_type='mobile' + transfer_type='tm'/
	// 'mlb'/etc.) which go through a third-party transfer and don't trigger
	// insurance.
	const sorted = [...listings].sort(
		(a, b) => getListingSortOrder(a) - getListingSortOrder(b),
	);
	return sorted.findIndex(
		(l) =>
			l?.delivery_type === 'direct' &&
			!l?.transfer_type &&
			matchesListingTotal(l, filters),
	);
}

function findListingIndexByFilters(
	listings: ApiListing[],
	filters: ListingFixtureFilters,
): number {
	const matchesExactToken = (
		value: string | null | undefined,
		target: string | undefined,
	): boolean => {
		if (target === undefined) return true;
		const normalizedTarget = normalizeToken(target);
		if (!normalizedTarget) return true;
		if (!value) return false;
		return normalizeToken(value) === normalizedTarget;
	};
	const sorted = [...listings].sort(
		(a, b) => getListingSortOrder(a) - getListingSortOrder(b),
	);
	return sorted.findIndex(
		(listing) =>
			matchesExactToken(listing.delivery_group, filters.deliveryGroup) &&
			matchesExactToken(listing.delivery_type, filters.deliveryType) &&
			matchesExactToken(listing.transfer_type, filters.transferType) &&
			matchesExactToken(listing.ticket_type, filters.ticketType) &&
			matchesListingTotal(listing, filters) &&
			matchesListingQuantity(listing, filters),
	);
}

function buildFixtureFromApiResult(
	event: ApiEvent,
	listing: ApiListing,
	listingIndex: number,
	webDomain: string,
): ListingFixture {
	// Use the event URL so the step navigates to the event listing page and
	// clicks listing-card-{listingIndex}. The listing URL (/listings/{id}) is
	// prod-only and does not work on QA/staging environments.
	const rawUrl = event.seo_url ?? null;
	const seo_url =
		rawUrl && webDomain !== PROD_WEB_DOMAIN
			? rawUrl.replace(PROD_WEB_DOMAIN, webDomain)
			: rawUrl;

	return {
		category: event.category,
		delivery_group: listing.delivery_group ?? 'mobile_delivery',
		delivery_type: listing.delivery_type,
		event_datetime_local: event.datetime_local,
		event_datetime_utc: event.datetime_utc,
		event_id: event.id,
		event_name: event.name,
		listing_id: listing.id,
		listing_index: listingIndex,
		metro: event.venue?.metro ?? null,
		row: readFirstStringField(listing as unknown as Record<string, unknown>, [
			'row',
			'row_name',
			'row_label',
		]),
		seat_range: readFirstStringField(
			listing as unknown as Record<string, unknown>,
			['seat_range', 'seats', 'seat_numbers'],
		),
		section: readFirstStringField(
			listing as unknown as Record<string, unknown>,
			['section', 'section_name', 'section_label'],
		),
		seo_url,
		source: listing.source,
		ticket_type: listing.ticket_type,
		transfer_type: listing.transfer_type,
	};
}

async function scanEventsPage(
	apiBase: string,
	page: number,
	webDomain: string,
	filters: ListingFixtureFilters = {},
): Promise<ListingFixture | null> {
	const events = await fetchEvents(apiBase, page);
	for (const event of events) {
		if (!event.min_price?.total) continue;
		const listings = await fetchListings(apiBase, event.id);
		if (listings.length === 0) continue;
		// findDirectDeliveryListingIndex returns the position in the web UI's
		// sorted order (by sort_order), which corresponds to listing-card-{n}.
		const sortedIndex = findDirectDeliveryListingIndex(listings, filters);
		if (sortedIndex < 0) continue;
		const sorted = [...listings].sort(
			(a, b) => getListingSortOrder(a) - getListingSortOrder(b),
		);
		return buildFixtureFromApiResult(
			event,
			sorted[sortedIndex] as ApiListing,
			sortedIndex,
			webDomain,
		);
	}
	return null;
}

async function scanEventsPageByFilters(
	apiBase: string,
	page: number,
	webDomain: string,
	filters: ListingFixtureFilters,
): Promise<ListingFixture | null> {
	const events = await fetchEvents(apiBase, page);
	for (const event of events) {
		if (!event.min_price?.total) continue;
		const listings = await fetchListings(apiBase, event.id);
		if (listings.length === 0) continue;
		const sortedIndex = findListingIndexByFilters(listings, filters);
		if (sortedIndex < 0) continue;
		const sorted = [...listings].sort(
			(a, b) => getListingSortOrder(a) - getListingSortOrder(b),
		);
		return buildFixtureFromApiResult(
			event,
			sorted[sortedIndex] as ApiListing,
			sortedIndex,
			webDomain,
		);
	}
	return null;
}

/**
 * Scan the the app mobile API to find the first event that has a "Mobile
 * Delivery" listing (`delivery_type=direct`, empty `transfer_type`). Scans up
 * to `maxPages` pages of events (50 events/page).
 *
 * Returns a {@link ListingFixture} whose `seo_url` points directly to the
 * listing detail page (`/events/{id}/listings/{listing_id}`), so the step can
 * navigate there without needing to click through a seating map.
 */
export async function findFirstListingByDelivery(
	webDomain: string,
	maxPages = 3,
	filters: ListingFixtureFilters = {},
): Promise<ListingFixture> {
	const apiBase = mobileApiBase(webDomain);

	for (let page = 1; page <= maxPages; page++) {
		const fixture = await scanEventsPage(apiBase, page, webDomain, filters);
		if (fixture) return fixture;
	}

	throw new Error(
		`No event with a "direct" (Mobile Delivery) listing found after scanning ${maxPages} pages of ${apiBase}`,
	);
}

export async function findFirstListingByFilters(
	webDomain: string,
	filters: ListingFixtureFilters,
	maxPages = 3,
): Promise<ListingFixture> {
	const apiBase = mobileApiBase(webDomain);

	for (let page = 1; page <= maxPages; page++) {
		const fixture = await scanEventsPageByFilters(
			apiBase,
			page,
			webDomain,
			filters,
		);
		if (fixture) return fixture;
	}

	throw new Error(
		`No listing found after scanning ${maxPages} pages of ${apiBase} for delivery_group=${filters.deliveryGroup ?? 'any'}, delivery_type=${filters.deliveryType ?? 'any'}, transfer=${filters.transferType ?? 'any'}, ticket=${filters.ticketType ?? 'any'}`,
	);
}
